import "server-only";
import { randomUUID } from "node:crypto";
import { FREE_QUIZ_CREDITS_ON_SIGNUP } from "./packages";
import { ensurePlatformSchema, getSql } from "./db";
import type { AccessLevel, PlatformUser, QuizGenerationRow } from "./types";

type UserRow = {
  id: string;
  google_sub: string | null;
  email: string;
  name: string | null;
  image: string | null;
  access_level: string;
  free_quiz_credits: number;
  paid_quiz_credits: number;
  created_at: string | Date;
  updated_at: string | Date;
};

function rowToUser(row: UserRow): PlatformUser {
  return {
    id: row.id,
    googleSub: row.google_sub,
    email: row.email,
    name: row.name,
    image: row.image,
    accessLevel: row.access_level === "student" ? "student" : "standard",
    freeQuizCredits: Number(row.free_quiz_credits),
    paidQuizCredits: Number(row.paid_quiz_credits),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export async function upsertPlatformUser(input: {
  googleSub: string;
  email: string;
  name?: string | null;
  image?: string | null;
}): Promise<PlatformUser> {
  await ensurePlatformSchema();
  const sql = getSql();
  const email = input.email.trim().toLowerCase();

  const existing = (await sql`
    SELECT * FROM platform_users
    WHERE google_sub = ${input.googleSub} OR email = ${email}
    LIMIT 1
  `) as UserRow[];

  if (existing[0]) {
    const row = existing[0];
    const updated = (await sql`
      UPDATE platform_users SET
        google_sub = COALESCE(${input.googleSub}, google_sub),
        name = COALESCE(${input.name ?? null}, name),
        image = COALESCE(${input.image ?? null}, image),
        email = ${email},
        updated_at = NOW()
      WHERE id = ${row.id}
      RETURNING *
    `) as UserRow[];
    return rowToUser(updated[0]!);
  }

  const id = randomUUID();
  const created = (await sql`
    INSERT INTO platform_users (
      id, google_sub, email, name, image, access_level, free_quiz_credits, paid_quiz_credits
    ) VALUES (
      ${id},
      ${input.googleSub},
      ${email},
      ${input.name ?? null},
      ${input.image ?? null},
      'standard',
      ${FREE_QUIZ_CREDITS_ON_SIGNUP},
      0
    )
    RETURNING *
  `) as UserRow[];
  return rowToUser(created[0]!);
}

export async function getPlatformUserById(id: string): Promise<PlatformUser | null> {
  await ensurePlatformSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT * FROM platform_users WHERE id = ${id} LIMIT 1
  `) as UserRow[];
  return rows[0] ? rowToUser(rows[0]) : null;
}

export async function getPlatformUserByEmail(email: string): Promise<PlatformUser | null> {
  await ensurePlatformSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT * FROM platform_users WHERE email = ${email.trim().toLowerCase()} LIMIT 1
  `) as UserRow[];
  return rows[0] ? rowToUser(rows[0]) : null;
}

export async function listPlatformUsers(): Promise<PlatformUser[]> {
  await ensurePlatformSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT * FROM platform_users ORDER BY created_at DESC
  `) as UserRow[];
  return rows.map(rowToUser);
}

export async function setAccessLevel(userId: string, level: AccessLevel) {
  await ensurePlatformSchema();
  const sql = getSql();
  const rows = (await sql`
    UPDATE platform_users
    SET access_level = ${level}, updated_at = NOW()
    WHERE id = ${userId}
    RETURNING *
  `) as UserRow[];
  return rows[0] ? rowToUser(rows[0]) : null;
}

/**
 * Deduct one quiz credit for standard users.
 * Students are not charged. Returns null if no credits.
 */
export async function consumeQuizCredit(userId: string): Promise<PlatformUser | null> {
  await ensurePlatformSchema();
  const sql = getSql();
  const current = await getPlatformUserById(userId);
  if (!current) return null;
  if (current.accessLevel === "student") return current;

  if (current.freeQuizCredits > 0) {
    const rows = (await sql`
      UPDATE platform_users
      SET free_quiz_credits = free_quiz_credits - 1, updated_at = NOW()
      WHERE id = ${userId} AND free_quiz_credits > 0
      RETURNING *
    `) as UserRow[];
    return rows[0] ? rowToUser(rows[0]) : null;
  }

  if (current.paidQuizCredits > 0) {
    const rows = (await sql`
      UPDATE platform_users
      SET paid_quiz_credits = paid_quiz_credits - 1, updated_at = NOW()
      WHERE id = ${userId} AND paid_quiz_credits > 0
      RETURNING *
    `) as UserRow[];
    return rows[0] ? rowToUser(rows[0]) : null;
  }

  return null;
}

export async function addPaidQuizCredits(userId: string, amount: number) {
  await ensurePlatformSchema();
  const sql = getSql();
  const rows = (await sql`
    UPDATE platform_users
    SET paid_quiz_credits = paid_quiz_credits + ${amount}, updated_at = NOW()
    WHERE id = ${userId}
    RETURNING *
  `) as UserRow[];
  return rows[0] ? rowToUser(rows[0]) : null;
}

export async function saveQuizGeneration(input: {
  userId: string;
  subjectTitle?: string | null;
  mode?: string | null;
  questionCount: number;
  scorePercent?: number | null;
  correctCount?: number | null;
  summary?: unknown;
}) {
  await ensurePlatformSchema();
  const sql = getSql();
  const id = randomUUID();
  await sql`
    INSERT INTO quiz_generations (
      id, user_id, subject_title, mode, question_count, score_percent, correct_count, summary_json
    ) VALUES (
      ${id},
      ${input.userId},
      ${input.subjectTitle ?? null},
      ${input.mode ?? null},
      ${input.questionCount},
      ${input.scorePercent ?? null},
      ${input.correctCount ?? null},
      ${JSON.stringify(input.summary ?? null)}
    )
  `;
  return id;
}

export async function listQuizGenerations(userId: string, limit = 20): Promise<QuizGenerationRow[]> {
  await ensurePlatformSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT id, user_id, subject_title, mode, question_count, score_percent, correct_count, created_at
    FROM quiz_generations
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
    LIMIT ${limit}
  `) as {
    id: string;
    user_id: string;
    subject_title: string | null;
    mode: string | null;
    question_count: number;
    score_percent: number | null;
    correct_count: number | null;
    created_at: string | Date;
  }[];

  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    subjectTitle: r.subject_title,
    mode: r.mode,
    questionCount: Number(r.question_count),
    scorePercent: r.score_percent == null ? null : Number(r.score_percent),
    correctCount: r.correct_count == null ? null : Number(r.correct_count),
    createdAt: new Date(r.created_at).toISOString(),
  }));
}
