import "server-only";

import { randomUUID } from "node:crypto";
import { getProductBySlug } from "@/lib/eserciziari";
import { ensurePlatformSchema, getSql, isPlatformDbConfigured } from "@/lib/platform/db";
import { getPlatformUserByEmail, getPlatformUserById } from "@/lib/platform/users";

export type CatalogDownloadSource = "student" | "purchase";

let tableReady: Promise<void> | null = null;

export async function ensureCatalogDownloadsTable() {
  if (!tableReady) {
    tableReady = (async () => {
      await ensurePlatformSchema();
      const sql = getSql();
      await sql`
        CREATE TABLE IF NOT EXISTS catalog_downloads (
          id TEXT PRIMARY KEY,
          user_id TEXT REFERENCES platform_users(id) ON DELETE SET NULL,
          email TEXT,
          slug TEXT NOT NULL,
          title TEXT NOT NULL,
          source TEXT NOT NULL,
          stripe_session_id TEXT UNIQUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS catalog_downloads_user_idx
        ON catalog_downloads (user_id, created_at DESC)
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS catalog_downloads_created_idx
        ON catalog_downloads (created_at DESC)
      `;
    })().catch((err) => {
      tableReady = null;
      throw err;
    });
  }
  await tableReady;
}

export async function saveCatalogDownload(input: {
  userId?: string | null;
  email?: string | null;
  slug: string;
  title?: string | null;
  source: CatalogDownloadSource;
  stripeSessionId?: string | null;
}): Promise<string | null> {
  if (!isPlatformDbConfigured()) return null;

  await ensureCatalogDownloadsTable();
  const sql = getSql();
  const product = getProductBySlug(input.slug);
  const title = input.title?.trim() || product?.title || input.slug;
  const emailFromInput = input.email?.trim().toLowerCase() || null;

  let userId = input.userId ?? null;
  if (!userId && emailFromInput) {
    const matched = await getPlatformUserByEmail(emailFromInput);
    userId = matched?.id ?? null;
  }

  const resolvedEmail =
    emailFromInput ??
    (userId ? ((await getPlatformUserById(userId))?.email ?? null) : null);

  if (input.stripeSessionId) {
    const existing = (await sql`
      SELECT id FROM catalog_downloads
      WHERE stripe_session_id = ${input.stripeSessionId}
      LIMIT 1
    `) as { id: string }[];
    if (existing[0]) return existing[0].id;
  }

  const id = randomUUID();
  try {
    await sql`
      INSERT INTO catalog_downloads (
        id, user_id, email, slug, title, source, stripe_session_id
      ) VALUES (
        ${id},
        ${userId},
        ${resolvedEmail},
        ${input.slug},
        ${title},
        ${input.source},
        ${input.stripeSessionId ?? null}
      )
    `;
    return id;
  } catch (err) {
    if (input.stripeSessionId) {
      const existing = (await sql`
        SELECT id FROM catalog_downloads
        WHERE stripe_session_id = ${input.stripeSessionId}
        LIMIT 1
      `) as { id: string }[];
      if (existing[0]) return existing[0].id;
    }
    throw err;
  }
}
