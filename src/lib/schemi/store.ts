import "server-only";

import { randomUUID } from "crypto";
import { ensurePlatformSchema, getSql } from "@/lib/platform/db";
import type { SchemaDocType, SchemaDocument, SchemaDocumentRow } from "./types";

export type { SchemaDocumentRow };

export async function ensureSchemaDocumentsTable() {
  await ensurePlatformSchema();
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS schema_documents (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES platform_users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      subject TEXT,
      doc_type TEXT,
      depth TEXT,
      page_format TEXT,
      page_count INTEGER,
      topics_json JSONB,
      content_json JSONB NOT NULL,
      html_key TEXT,
      pdf_key TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS schema_documents_user_idx
    ON schema_documents (user_id, created_at DESC)
  `;
}

export async function countSchemaDocuments(userId: string): Promise<number> {
  await ensureSchemaDocumentsTable();
  const sql = getSql();
  const rows = (await sql`
    SELECT COUNT(*)::int AS n FROM schema_documents WHERE user_id = ${userId}
  `) as { n: number }[];
  return Number(rows[0]?.n ?? 0);
}

export async function saveSchemaDocument(input: {
  userId: string;
  document: SchemaDocument;
  htmlKey?: string | null;
  pdfKey?: string | null;
  pageCount?: number;
}): Promise<string> {
  await ensureSchemaDocumentsTable();
  const sql = getSql();
  const id = randomUUID();
  const doc = input.document;
  await sql`
    INSERT INTO schema_documents (
      id, user_id, title, subject, doc_type, depth, page_format, page_count,
      topics_json, content_json, html_key, pdf_key
    ) VALUES (
      ${id},
      ${input.userId},
      ${doc.title},
      ${doc.subject},
      ${doc.docType},
      ${doc.depth},
      ${doc.pageFormat},
      ${input.pageCount ?? doc.pageEstimate ?? null},
      ${JSON.stringify(doc.topics)},
      ${JSON.stringify(doc)},
      ${input.htmlKey ?? null},
      ${input.pdfKey ?? null}
    )
  `;
  return id;
}

export async function listSchemaDocuments(
  userId: string,
  limit = 30,
): Promise<SchemaDocumentRow[]> {
  await ensureSchemaDocumentsTable();
  const sql = getSql();
  const rows = (await sql`
    SELECT id, user_id, title, subject, doc_type, depth, page_format, page_count,
           topics_json, html_key, pdf_key, created_at
    FROM schema_documents
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
    LIMIT ${limit}
  `) as {
    id: string;
    user_id: string;
    title: string;
    subject: string | null;
    doc_type: string | null;
    depth: string | null;
    page_format: string | null;
    page_count: number | null;
    topics_json: unknown;
    html_key: string | null;
    pdf_key: string | null;
    created_at: string | Date;
  }[];

  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    title: r.title,
    subject: r.subject,
    docType: r.doc_type,
    depth: r.depth,
    pageFormat: r.page_format,
    pageCount: r.page_count,
    topics: Array.isArray(r.topics_json)
      ? (r.topics_json as string[])
      : typeof r.topics_json === "string"
        ? (JSON.parse(r.topics_json) as string[])
        : [],
    htmlKey: r.html_key,
    pdfKey: r.pdf_key,
    createdAt:
      typeof r.created_at === "string"
        ? r.created_at
        : r.created_at.toISOString(),
  }));
}

export async function getSchemaDocumentForUser(
  userId: string,
  id: string,
): Promise<{
  row: SchemaDocumentRow;
  document: SchemaDocument;
} | null> {
  await ensureSchemaDocumentsTable();
  const sql = getSql();
  const rows = (await sql`
    SELECT id, user_id, title, subject, doc_type, depth, page_format, page_count,
           topics_json, content_json, html_key, pdf_key, created_at
    FROM schema_documents
    WHERE id = ${id} AND user_id = ${userId}
    LIMIT 1
  `) as {
    id: string;
    user_id: string;
    title: string;
    subject: string | null;
    doc_type: SchemaDocType | string | null;
    depth: string | null;
    page_format: string | null;
    page_count: number | null;
    topics_json: unknown;
    content_json: SchemaDocument | string;
    html_key: string | null;
    pdf_key: string | null;
    created_at: string | Date;
  }[];

  const r = rows[0];
  if (!r) return null;

  const document =
    typeof r.content_json === "string"
      ? (JSON.parse(r.content_json) as SchemaDocument)
      : r.content_json;

  return {
    document,
    row: {
      id: r.id,
      userId: r.user_id,
      title: r.title,
      subject: r.subject,
      docType: r.doc_type,
      depth: r.depth,
      pageFormat: r.page_format,
      pageCount: r.page_count,
      topics: Array.isArray(r.topics_json)
        ? (r.topics_json as string[])
        : [],
      htmlKey: r.html_key,
      pdfKey: r.pdf_key,
      createdAt:
        typeof r.created_at === "string"
          ? r.created_at
          : r.created_at.toISOString(),
    },
  };
}

export async function renameSchemaDocument(
  userId: string,
  id: string,
  title: string,
): Promise<boolean> {
  await ensureSchemaDocumentsTable();
  const sql = getSql();
  const rows = (await sql`
    UPDATE schema_documents
    SET title = ${title.trim().slice(0, 160)}, updated_at = NOW()
    WHERE id = ${id} AND user_id = ${userId}
    RETURNING id
  `) as { id: string }[];
  return rows.length > 0;
}

export async function updateSchemaDocumentPdfKey(
  userId: string,
  id: string,
  pdfKey: string,
): Promise<void> {
  await ensureSchemaDocumentsTable();
  const sql = getSql();
  await sql`
    UPDATE schema_documents
    SET pdf_key = ${pdfKey}, updated_at = NOW()
    WHERE id = ${id} AND user_id = ${userId}
  `;
}

export async function deleteSchemaDocument(
  userId: string,
  id: string,
): Promise<{ htmlKey: string | null; pdfKey: string | null } | null> {
  await ensureSchemaDocumentsTable();
  const sql = getSql();
  const rows = (await sql`
    DELETE FROM schema_documents
    WHERE id = ${id} AND user_id = ${userId}
    RETURNING html_key, pdf_key
  `) as { html_key: string | null; pdf_key: string | null }[];
  const row = rows[0];
  if (!row) return null;
  return { htmlKey: row.html_key, pdfKey: row.pdf_key };
}
