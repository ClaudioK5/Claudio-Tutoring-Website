import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { ensurePlatformSchema, getSql } from "./db";
import { setAccessLevel } from "./users";
import type { ActivationCode } from "./types";

type CodeRow = {
  id: string;
  code: string;
  created_at: string | Date;
  revoked_at: string | Date | null;
  redeemed_at: string | Date | null;
  redeemed_by: string | null;
};

function rowToCode(row: CodeRow): ActivationCode {
  return {
    id: row.id,
    code: row.code,
    createdAt: new Date(row.created_at).toISOString(),
    revokedAt: row.revoked_at ? new Date(row.revoked_at).toISOString() : null,
    redeemedAt: row.redeemed_at ? new Date(row.redeemed_at).toISOString() : null,
    redeemedBy: row.redeemed_by,
  };
}

function generateCodeString() {
  // e.g. CT-A7K9-M2QX
  const raw = randomBytes(4).toString("hex").toUpperCase();
  return `CT-${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

export async function createActivationCode(): Promise<ActivationCode> {
  await ensurePlatformSchema();
  const sql = getSql();
  for (let i = 0; i < 5; i += 1) {
    const id = randomUUID();
    const code = generateCodeString();
    try {
      const rows = (await sql`
        INSERT INTO activation_codes (id, code)
        VALUES (${id}, ${code})
        RETURNING *
      `) as CodeRow[];
      return rowToCode(rows[0]!);
    } catch {
      // collision — retry
    }
  }
  throw new Error("Impossibile generare il codice. Riprova.");
}

export async function listActivationCodes(): Promise<ActivationCode[]> {
  await ensurePlatformSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT * FROM activation_codes ORDER BY created_at DESC LIMIT 100
  `) as CodeRow[];
  return rows.map(rowToCode);
}

export async function revokeActivationCode(id: string) {
  await ensurePlatformSchema();
  const sql = getSql();
  const rows = (await sql`
    UPDATE activation_codes
    SET revoked_at = NOW()
    WHERE id = ${id} AND redeemed_at IS NULL AND revoked_at IS NULL
    RETURNING *
  `) as CodeRow[];
  return rows[0] ? rowToCode(rows[0]) : null;
}

export async function redeemActivationCode(userId: string, rawCode: string) {
  await ensurePlatformSchema();
  const sql = getSql();
  const code = rawCode.trim().toUpperCase();
  if (!code) return { ok: false as const, error: "Inserisci un codice valido." };

  const rows = (await sql`
    SELECT * FROM activation_codes WHERE code = ${code} LIMIT 1
  `) as CodeRow[];
  const found = rows[0];
  if (!found) return { ok: false as const, error: "Codice non valido." };
  if (found.revoked_at) return { ok: false as const, error: "Questo codice è stato revocato." };
  if (found.redeemed_at) {
    return { ok: false as const, error: "Questo codice è già stato utilizzato." };
  }

  const updated = (await sql`
    UPDATE activation_codes
    SET redeemed_at = NOW(), redeemed_by = ${userId}
    WHERE id = ${found.id} AND redeemed_at IS NULL AND revoked_at IS NULL
    RETURNING *
  `) as CodeRow[];

  if (!updated[0]) {
    return { ok: false as const, error: "Questo codice è già stato utilizzato." };
  }

  await setAccessLevel(userId, "student");
  return { ok: true as const, code: rowToCode(updated[0]) };
}
