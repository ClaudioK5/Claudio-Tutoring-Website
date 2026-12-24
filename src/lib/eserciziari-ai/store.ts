import "server-only";

import { randomUUID } from "crypto";
import { ensurePlatformSchema, getSql } from "@/lib/platform/db";
import type {
  EserciziarioDocumentMeta,
  EserciziarioDocumentRow,
} from "./types";

export async function ensureEserciziarioAiTable() {
  await ensurePlatformSchema();
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS eserciziario_ai_documents (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES platform_users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      subject TEXT,
      topic TEXT,
      difficulty TEXT,
      exercise_count INTEGER,
      solution_mode TEXT,
      page_count INTEGER,
      content_json JSONB NOT NULL,
      pdf_key TEXT,
      is_preview BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS eserciziario_ai_documents_user_idx
    ON eserciziario_ai_documents (user_id, created_at DESC)
  `;
}

export async function countEserciziarioAiInMonth(
  userId: string,
): Promise<number> {
  await ensureEserciziarioAiTable();
  const sql = getSql();
  const rows = (await sql`
    SELECT COUNT(*)::int AS n
    FROM eserciziario_ai_documents
    WHERE user_id = ${userId}
      AND is_preview = FALSE
      AND created_at >= date_trunc('month', NOW())
  `) as { n: number }[];
  return Number(rows[0]?.n ?? 0);
}

export async function countEserciziarioAiPreviews(
  userId: string,
): Promise<number> {
  await ensureEserciziarioAiTable();
  const sql = getSql();
  const rows = (await sql`
    SELECT COUNT(*)::int AS n
    FROM eserciziario_ai_documents
    WHERE user_id = ${userId} AND is_preview = TRUE
  `) as { n: number }[];
  return Number(rows[0]?.n ?? 0);
}

export async function saveEserciziarioAiDocument(input: {
  userId: string;
  meta: EserciziarioDocumentMeta;
  pdfKey: string | null;
  pageCount: number;
  isPreview: boolean;
}): Promise<string> {
  await ensureEserciziarioAiTable();
  const sql = getSql();
  const id = randomUUID();
  const m = input.meta;
  await sql`
    INSERT INTO eserciziario_ai_documents (
      id, user_id, title, subject, topic, difficulty, exercise_count,
      solution_mode, page_count, content_json, pdf_key, is_preview
    ) VALUES (
      ${id},
      ${input.userId},
      ${m.title},
      ${m.subject},
      ${m.topic},
      ${m.difficulty},
      ${m.exerciseCount},
      ${m.solutionMode},
      ${input.pageCount},
      ${JSON.stringify(m)},
      ${input.pdfKey},
      ${input.isPreview}
    )
  `;
  return id;
}

export async function listEserciziarioAiDocuments(
  userId: string,
  limit = 30,
): Promise<EserciziarioDocumentRow[]> {
  await ensureEserciziarioAiTable();
  const sql = getSql();
  const rows = (await sql`
    SELECT id, user_id, title, subject, topic, difficulty, exercise_count,
           solution_mode, page_count, pdf_key, created_at
    FROM eserciziario_ai_documents
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
    LIMIT ${limit}
  `) as {
    id: string;
    user_id: string;
    title: string;
    subject: string | null;
    topic: string | null;
    difficulty: string | null;
    exercise_count: number | null;
    solution_mode: string | null;
    page_count: number | null;
    pdf_key: string | null;
    created_at: string | Date;
  }[];

  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    title: r.title,
    subject: r.subject,
    topic: r.topic,
    difficulty: r.difficulty,
    exerciseCount: r.exercise_count,
    solutionMode: r.solution_mode,
    pageCount: r.page_count,
    pdfKey: r.pdf_key,
    createdAt:
      typeof r.created_at === "string"
        ? r.created_at
        : r.created_at.toISOString(),
  }));
}

export async function getEserciziarioAiDocumentForUser(
  userId: string,
  id: string,
): Promise<{ row: EserciziarioDocumentRow; meta: EserciziarioDocumentMeta } | null> {
  await ensureEserciziarioAiTable();
  const sql = getSql();
  const rows = (await sql`
    SELECT id, user_id, title, subject, topic, difficulty, exercise_count,
           solution_mode, page_count, content_json, pdf_key, created_at
    FROM eserciziario_ai_documents
    WHERE id = ${id} AND user_id = ${userId}
    LIMIT 1
  `) as {
    id: string;
    user_id: string;
    title: string;
    subject: string | null;
    topic: string | null;
    difficulty: string | null;
    exercise_count: number | null;
    solution_mode: string | null;
    page_count: number | null;
    content_json: EserciziarioDocumentMeta | string;
    pdf_key: string | null;
    created_at: string | Date;
  }[];

  const r = rows[0];
  if (!r) return null;
  const meta =
    typeof r.content_json === "string"
      ? (JSON.parse(r.content_json) as EserciziarioDocumentMeta)
      : r.content_json;

  return {
    meta,
    row: {
      id: r.id,
      userId: r.user_id,
      title: r.title,
      subject: r.subject,
      topic: r.topic,
      difficulty: r.difficulty,
      exerciseCount: r.exercise_count,
      solutionMode: r.solution_mode,
      pageCount: r.page_count,
      pdfKey: r.pdf_key,
      createdAt:
        typeof r.created_at === "string"
          ? r.created_at
          : r.created_at.toISOString(),
    },
  };
}
