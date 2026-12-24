import "server-only";

import { ensureEserciziarioAiTable } from "@/lib/eserciziari-ai/store";
import { ensureSchemaDocumentsTable } from "@/lib/schemi/store";
import { ensurePlatformSchema, getSql } from "./db";
import type {
  PlatformActivityEvent,
  PlatformActivityOverview,
  PlatformUserActivity,
  PlatformUserActivityDetail,
} from "./activity-types";

export type {
  ActivityKind,
  PlatformActivityEvent,
  PlatformActivityOverview,
  PlatformUserActivity,
  PlatformUserActivityDetail,
} from "./activity-types";

type UserRow = {
  id: string;
  email: string;
  name: string | null;
  access_level: string;
  created_at: string | Date;
};

type QuizRow = {
  id: string;
  user_id: string;
  subject_title: string | null;
  question_count: number;
  score_percent: number | null;
  created_at: string | Date;
};

type SchemaRow = {
  id: string;
  user_id: string;
  title: string;
  subject: string | null;
  doc_type: string | null;
  page_count: number | null;
  created_at: string | Date;
};

type EserciziarioRow = {
  id: string;
  user_id: string;
  title: string;
  subject: string | null;
  topic: string | null;
  exercise_count: number | null;
  is_preview: boolean;
  created_at: string | Date;
};

function toIso(value: string | Date) {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function isWithinDays(iso: string, days: number, now: number) {
  return now - new Date(iso).getTime() <= days * 24 * 60 * 60 * 1000;
}

function laterIso(a: string | null, b: string) {
  if (!a) return b;
  return new Date(b).getTime() > new Date(a).getTime() ? b : a;
}

async function ensureActivityTables() {
  await ensurePlatformSchema();
  await ensureSchemaDocumentsTable();
  await ensureEserciziarioAiTable();
}

function quizEvent(
  row: QuizRow,
  user: Pick<UserRow, "name" | "email">,
): PlatformActivityEvent {
  const score =
    row.score_percent == null ? "Generato" : `${Number(row.score_percent)}%`;
  return {
    id: row.id,
    kind: "quiz",
    userId: row.user_id,
    userName: user.name,
    userEmail: user.email,
    title: row.subject_title?.trim() || "Quiz di teoria",
    detail: `${Number(row.question_count)} domande · ${score}`,
    createdAt: toIso(row.created_at),
  };
}

function schemaEvent(
  row: SchemaRow,
  user: Pick<UserRow, "name" | "email">,
): PlatformActivityEvent {
  const bits = [row.doc_type, row.subject, row.page_count ? `${row.page_count} pag.` : null]
    .filter(Boolean)
    .join(" · ");
  return {
    id: row.id,
    kind: "schema",
    userId: row.user_id,
    userName: user.name,
    userEmail: user.email,
    title: row.title,
    detail: bits || null,
    createdAt: toIso(row.created_at),
  };
}

function eserciziarioEvent(
  row: EserciziarioRow,
  user: Pick<UserRow, "name" | "email">,
): PlatformActivityEvent {
  const bits = [
    row.is_preview ? "Anteprima" : "Completo",
    row.subject,
    row.topic,
    row.exercise_count ? `${row.exercise_count} esercizi` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    id: row.id,
    kind: "eserciziario",
    userId: row.user_id,
    userName: user.name,
    userEmail: user.email,
    title: row.title,
    detail: bits || null,
    createdAt: toIso(row.created_at),
  };
}

export async function getPlatformActivityOverview(): Promise<PlatformActivityOverview> {
  await ensureActivityTables();
  const sql = getSql();
  const now = Date.now();

  const users = (await sql`
    SELECT id, email, name, access_level, created_at
    FROM platform_users
    ORDER BY created_at DESC
  `) as UserRow[];
  const quizzes = (await sql`
    SELECT id, user_id, subject_title, question_count, score_percent, created_at
    FROM quiz_generations
    ORDER BY created_at DESC
  `) as QuizRow[];
  const schemi = (await sql`
    SELECT id, user_id, title, subject, doc_type, page_count, created_at
    FROM schema_documents
    ORDER BY created_at DESC
  `) as SchemaRow[];
  const eserciziari = (await sql`
    SELECT id, user_id, title, subject, topic, exercise_count, is_preview, created_at
    FROM eserciziario_ai_documents
    ORDER BY created_at DESC
  `) as EserciziarioRow[];

  const usersById = new Map(users.map((u) => [u.id, u]));
  const activity = new Map<string, PlatformUserActivity>(
    users.map((u) => [
      u.id,
      {
        userId: u.id,
        email: u.email,
        name: u.name,
        accessLevel: u.access_level === "student" ? "student" : "standard",
        createdAt: toIso(u.created_at),
        quizCount: 0,
        quizCount7d: 0,
        schemaCount: 0,
        schemaCount7d: 0,
        eserciziarioCount: 0,
        eserciziarioCount7d: 0,
        lastActivityAt: null,
      },
    ]),
  );

  const recent: PlatformActivityEvent[] = [];

  for (const row of quizzes) {
    const user = usersById.get(row.user_id);
    const stats = activity.get(row.user_id);
    if (!user || !stats) continue;
    const event = quizEvent(row, user);
    stats.quizCount += 1;
    if (isWithinDays(event.createdAt, 7, now)) stats.quizCount7d += 1;
    stats.lastActivityAt = laterIso(stats.lastActivityAt, event.createdAt);
    recent.push(event);
  }

  for (const row of schemi) {
    const user = usersById.get(row.user_id);
    const stats = activity.get(row.user_id);
    if (!user || !stats) continue;
    const event = schemaEvent(row, user);
    stats.schemaCount += 1;
    if (isWithinDays(event.createdAt, 7, now)) stats.schemaCount7d += 1;
    stats.lastActivityAt = laterIso(stats.lastActivityAt, event.createdAt);
    recent.push(event);
  }

  for (const row of eserciziari) {
    const user = usersById.get(row.user_id);
    const stats = activity.get(row.user_id);
    if (!user || !stats) continue;
    const event = eserciziarioEvent(row, user);
    stats.eserciziarioCount += 1;
    if (isWithinDays(event.createdAt, 7, now)) stats.eserciziarioCount7d += 1;
    stats.lastActivityAt = laterIso(stats.lastActivityAt, event.createdAt);
    recent.push(event);
  }

  recent.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  const userRows = [...activity.values()].sort((a, b) => {
    const aTime = a.lastActivityAt ? new Date(a.lastActivityAt).getTime() : 0;
    const bTime = b.lastActivityAt ? new Date(b.lastActivityAt).getTime() : 0;
    if (aTime !== bTime) return bTime - aTime;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return {
    userCount: users.length,
    activeUsers7d: userRows.filter(
      (u) => u.lastActivityAt && isWithinDays(u.lastActivityAt, 7, now),
    ).length,
    quizCount: quizzes.length,
    quizCount7d: quizzes.filter((q) => isWithinDays(toIso(q.created_at), 7, now)).length,
    schemaCount: schemi.length,
    schemaCount7d: schemi.filter((s) => isWithinDays(toIso(s.created_at), 7, now)).length,
    eserciziarioCount: eserciziari.length,
    eserciziarioCount7d: eserciziari.filter((e) =>
      isWithinDays(toIso(e.created_at), 7, now),
    ).length,
    users: userRows,
    recent: recent.slice(0, 25),
  };
}

export async function getPlatformUserActivityDetail(
  userId: string,
): Promise<PlatformUserActivityDetail | null> {
  await ensureActivityTables();
  const sql = getSql();

  const users = (await sql`
    SELECT id, email, name, access_level, created_at
    FROM platform_users
    WHERE id = ${userId}
    LIMIT 1
  `) as UserRow[];
  const user = users[0];
  if (!user) return null;

  const quizzes = (await sql`
    SELECT id, user_id, subject_title, question_count, score_percent, created_at
    FROM quiz_generations
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
    LIMIT 20
  `) as QuizRow[];
  const schemi = (await sql`
    SELECT id, user_id, title, subject, doc_type, page_count, created_at
    FROM schema_documents
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
    LIMIT 20
  `) as SchemaRow[];
  const eserciziari = (await sql`
    SELECT id, user_id, title, subject, topic, exercise_count, is_preview, created_at
    FROM eserciziario_ai_documents
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
    LIMIT 20
  `) as EserciziarioRow[];

  return {
    quizzes: quizzes.map((row) => quizEvent(row, user)),
    schemi: schemi.map((row) => schemaEvent(row, user)),
    eserciziari: eserciziari.map((row) => eserciziarioEvent(row, user)),
  };
}
