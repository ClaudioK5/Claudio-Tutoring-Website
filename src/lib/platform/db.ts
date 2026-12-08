import "server-only";
import { neon } from "@neondatabase/serverless";

export function getSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error("DATABASE_URL non configurata.");
  return neon(url);
}

export function isPlatformDbConfigured() {
  return Boolean(process.env.DATABASE_URL?.trim());
}

let schemaReady: Promise<void> | null = null;

export async function ensurePlatformSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const sql = getSql();
      await sql`
        CREATE TABLE IF NOT EXISTS platform_users (
          id TEXT PRIMARY KEY,
          google_sub TEXT UNIQUE,
          email TEXT NOT NULL UNIQUE,
          name TEXT,
          image TEXT,
          access_level TEXT NOT NULL DEFAULT 'standard',
          free_quiz_credits INTEGER NOT NULL DEFAULT 2,
          paid_quiz_credits INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS activation_codes (
          id TEXT PRIMARY KEY,
          code TEXT NOT NULL UNIQUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          revoked_at TIMESTAMPTZ,
          redeemed_at TIMESTAMPTZ,
          redeemed_by TEXT REFERENCES platform_users(id)
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS quiz_generations (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES platform_users(id) ON DELETE CASCADE,
          subject_title TEXT,
          mode TEXT,
          question_count INTEGER NOT NULL DEFAULT 15,
          score_percent INTEGER,
          correct_count INTEGER,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          summary_json JSONB
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS quiz_generations_user_idx
        ON quiz_generations (user_id, created_at DESC)
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS lava_orders (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES platform_users(id) ON DELETE CASCADE,
          package_id TEXT NOT NULL,
          invoice_id TEXT UNIQUE,
          status TEXT NOT NULL DEFAULT 'pending',
          quiz_credits INTEGER NOT NULL DEFAULT 0,
          amount_euro NUMERIC(10,2),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          paid_at TIMESTAMPTZ
        )
      `;
    })().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  await schemaReady;
}
