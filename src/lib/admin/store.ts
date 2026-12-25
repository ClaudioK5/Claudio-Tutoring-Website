import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import {
  clampLessons,
  emptyItems,
  isPackageId,
  lessonAdjustStep,
  normalizeItems,
  normalizeSource,
  summarizeItems,
  trimLessonHistory,
  type ItemCounts,
  type LessonLog,
  type Student,
  type StudentInput,
} from "./students";

export type StorageMode = "neon" | "file" | "none";

/** The local JSON file only works in development: Vercel's filesystem is not persistent. */
export function getStorageMode(): StorageMode {
  if (process.env.DATABASE_URL) return "neon";
  if (process.env.NODE_ENV !== "production") return "file";
  return "none";
}

export class StorageUnavailableError extends Error {
  constructor() {
    super("Database not connected");
  }
}

interface StudentStore {
  list(): Promise<Student[]>;
  create(input: StudentInput): Promise<Student>;
  update(id: string, input: StudentInput): Promise<Student | null>;
  remove(id: string): Promise<boolean>;
  adjustLessons(id: string, delta: number): Promise<Student | null>;
  saveLessonComment(studentId: string, logId: string, comment: string | null): Promise<Student | null>;
}

/* ----------------------------- Neon (Postgres) ---------------------------- */

type StudentRow = {
  id: string;
  name: string;
  subject: string;
  single_count: number;
  single90_count: number;
  pack5_count: number;
  pack10_count: number;
  total_lessons: number;
  package_value_cents: number;
  lessons_completed: number;
  source: string | null;
  created_at: string | Date;
};

type LessonLogRow = {
  id: string;
  student_id: string;
  hours: number;
  comment: string | null;
  created_at: string | Date;
};

function rowToLog(row: LessonLogRow): LessonLog {
  const comment = row.comment?.trim() || null;
  return {
    id: row.id,
    hours: Number(row.hours),
    createdAt: new Date(row.created_at).toISOString(),
    comment,
  };
}

function rowToStudent(row: StudentRow, lessonHistory: LessonLog[] = []): Student {
  return {
    id: row.id,
    name: row.name,
    subject: row.subject,
    items: normalizeItems({
      single: Number(row.single_count ?? 0),
      "single-90": Number(row.single90_count ?? 0),
      "pack-5": Number(row.pack5_count ?? 0),
      "pack-10": Number(row.pack10_count ?? 0),
    }),
    totalLessons: Number(row.total_lessons),
    packageValue: Number(row.package_value_cents) / 100,
    lessonsCompleted: Number(row.lessons_completed),
    source: normalizeSource(row.source),
    createdAt: new Date(row.created_at).toISOString(),
    lessonHistory,
  };
}

let schemaReady: Promise<void> | null = null;
let lessonLogsReady: Promise<void> | null = null;

function neonStore(url: string): StudentStore {
  const sql = neon(url);

  async function migrate() {
    await sql`
      CREATE TABLE IF NOT EXISTS students (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        subject TEXT NOT NULL,
        package_id TEXT,
        single_count INTEGER NOT NULL DEFAULT 0,
        single90_count INTEGER NOT NULL DEFAULT 0,
        pack5_count INTEGER NOT NULL DEFAULT 0,
        pack10_count INTEGER NOT NULL DEFAULT 0,
        total_lessons DOUBLE PRECISION NOT NULL,
        package_value_cents INTEGER NOT NULL,
        lessons_completed DOUBLE PRECISION NOT NULL DEFAULT 0,
        source TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `;
    // Tables created before quantities existed: add the counters and convert the old single package.
    await sql`ALTER TABLE students ADD COLUMN IF NOT EXISTS single_count INTEGER NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE students ADD COLUMN IF NOT EXISTS single90_count INTEGER NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE students ADD COLUMN IF NOT EXISTS pack5_count INTEGER NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE students ADD COLUMN IF NOT EXISTS pack10_count INTEGER NOT NULL DEFAULT 0`;
    // Allow 1.5h lessons in totals / completed (e.g. individual lesson + half).
    await sql`ALTER TABLE students ALTER COLUMN total_lessons TYPE DOUBLE PRECISION USING total_lessons::double precision`;
    await sql`ALTER TABLE students ALTER COLUMN lessons_completed TYPE DOUBLE PRECISION USING lessons_completed::double precision`;
    await sql`ALTER TABLE students ALTER COLUMN package_id DROP NOT NULL`;
    await sql`
      UPDATE students SET
        single_count = CASE WHEN package_id = 'single' THEN 1 ELSE 0 END,
        pack5_count = CASE WHEN package_id = 'pack-5' THEN 1 ELSE 0 END,
        pack10_count = CASE WHEN package_id = 'pack-10' THEN 1 ELSE 0 END,
        package_id = NULL
      WHERE package_id IS NOT NULL
    `;
  }

  function ready() {
    if (!schemaReady) {
      schemaReady = migrate().catch((err) => {
        schemaReady = null;
        throw err;
      });
    }
    return schemaReady;
  }

  async function ensureLessonLogs() {
    await ready();
    if (!lessonLogsReady) {
      lessonLogsReady = (async () => {
        await sql`
          CREATE TABLE IF NOT EXISTS lesson_logs (
            id TEXT PRIMARY KEY,
            student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
            hours DOUBLE PRECISION NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;
        await sql`
          CREATE INDEX IF NOT EXISTS lesson_logs_student_idx
          ON lesson_logs (student_id, created_at DESC)
        `;
      })().catch((err) => {
        lessonLogsReady = null;
        throw err;
      });
    }
    await lessonLogsReady;
    await sql`ALTER TABLE lesson_logs ADD COLUMN IF NOT EXISTS comment TEXT`;
  }

  async function historyFor(studentId: string) {
    const rows = (await sql`
      SELECT id, student_id, hours, comment, created_at
      FROM lesson_logs
      WHERE student_id = ${studentId}
      ORDER BY created_at DESC
    `) as LessonLogRow[];
    return rows.map(rowToLog);
  }

  async function historyByStudent() {
    const rows = (await sql`
      SELECT id, student_id, hours, comment, created_at
      FROM lesson_logs
      ORDER BY created_at DESC
    `) as LessonLogRow[];
    const map = new Map<string, LessonLog[]>();
    for (const row of rows) {
      const list = map.get(row.student_id) ?? [];
      list.push(rowToLog(row));
      map.set(row.student_id, list);
    }
    return map;
  }

  return {
    async list() {
      await ensureLessonLogs();
      const rows = (await sql`SELECT * FROM students ORDER BY created_at ASC`) as StudentRow[];
      const histories = await historyByStudent();
      return rows.map((row) => rowToStudent(row, histories.get(row.id) ?? []));
    },

    async create(input) {
      await ensureLessonLogs();
      const { lessons, value } = summarizeItems(input.items);
      const rows = (await sql`
        INSERT INTO students (
          id, name, subject, single_count, single90_count, pack5_count, pack10_count,
          total_lessons, package_value_cents, source
        )
        VALUES (
          ${randomUUID()}, ${input.name}, ${input.subject},
          ${input.items.single}, ${input.items["single-90"]}, ${input.items["pack-5"]}, ${input.items["pack-10"]},
          ${lessons}, ${Math.round(value * 100)}, ${input.source}
        )
        RETURNING *
      `) as StudentRow[];
      return rowToStudent(rows[0], []);
    },

    async update(id, input) {
      await ensureLessonLogs();
      const { lessons, value } = summarizeItems(input.items);
      const rows = (await sql`
        UPDATE students SET
          name = ${input.name},
          subject = ${input.subject},
          source = ${input.source},
          single_count = ${input.items.single},
          single90_count = ${input.items["single-90"]},
          pack5_count = ${input.items["pack-5"]},
          pack10_count = ${input.items["pack-10"]},
          total_lessons = ${lessons},
          package_value_cents = ${Math.round(value * 100)},
          lessons_completed = LEAST(lessons_completed, ${lessons}),
          updated_at = now()
        WHERE id = ${id}
        RETURNING *
      `) as StudentRow[];
      if (!rows[0]) return null;
      const history = trimLessonHistory(
        await historyFor(id),
        Number(rows[0].lessons_completed),
      );
      const keepIds = new Set(history.map((entry) => entry.id));
      const existing = await historyFor(id);
      for (const entry of existing) {
        if (!keepIds.has(entry.id)) {
          await sql`DELETE FROM lesson_logs WHERE id = ${entry.id}`;
        }
      }
      return rowToStudent(rows[0], history);
    },

    async remove(id) {
      await ensureLessonLogs();
      const rows = (await sql`DELETE FROM students WHERE id = ${id} RETURNING id`) as { id: string }[];
      return rows.length > 0;
    },

    async adjustLessons(id, delta) {
      await ensureLessonLogs();
      const existing = (await sql`SELECT * FROM students WHERE id = ${id} LIMIT 1`) as StudentRow[];
      if (!existing[0]) return null;
      const history = await historyFor(id);
      const student = rowToStudent(existing[0], history);
      const step = lessonAdjustStep(student, delta);
      if (step === 0) return student;
      const rows = (await sql`
        UPDATE students SET
          lessons_completed = LEAST(GREATEST(lessons_completed + ${step}, 0), total_lessons),
          updated_at = now()
        WHERE id = ${id}
        RETURNING *
      `) as StudentRow[];
      if (!rows[0]) return null;

      if (step > 0) {
        const logId = randomUUID();
        try {
          await sql`
            INSERT INTO lesson_logs (id, student_id, hours)
            VALUES (${logId}, ${id}, ${step})
          `;
        } catch (err) {
          await sql`
            UPDATE students SET
              lessons_completed = ${student.lessonsCompleted},
              updated_at = now()
            WHERE id = ${id}
          `;
          throw err;
        }
      } else if (history[0]) {
        await sql`DELETE FROM lesson_logs WHERE id = ${history[0].id}`;
      }

      return rowToStudent(rows[0], await historyFor(id));
    },

    async saveLessonComment(studentId, logId, comment) {
      await ensureLessonLogs();
      const existing = (await sql`SELECT * FROM students WHERE id = ${studentId} LIMIT 1`) as StudentRow[];
      if (!existing[0]) return null;
      const updated = (await sql`
        UPDATE lesson_logs
        SET comment = ${comment}
        WHERE id = ${logId} AND student_id = ${studentId}
        RETURNING id
      `) as { id: string }[];
      if (!updated[0]) return null;
      return rowToStudent(existing[0], await historyFor(studentId));
    },
  };
}

/* ------------------------- Local JSON file (dev only) ------------------------ */

const DATA_FILE = path.join(process.cwd(), ".data", "students.json");
let fileQueue: Promise<unknown> = Promise.resolve();

type StoredStudent = Omit<Student, "items" | "lessonHistory"> & {
  items?: ItemCounts;
  packageId?: string;
  lessonHistory?: LessonLog[];
};

/** Records saved before quantities existed have a single `packageId` instead of `items`. */
function normalize(record: StoredStudent): Student {
  const { packageId, items, source, lessonHistory, ...rest } = record;
  const normalizedSource = normalizeSource(source);
  const history = Array.isArray(lessonHistory)
    ? lessonHistory.map((entry) => ({
        ...entry,
        comment: entry.comment?.trim() || null,
      }))
    : [];
  if (items) {
    return {
      ...rest,
      items: normalizeItems(items),
      source: normalizedSource,
      lessonHistory: history,
    };
  }
  const converted = emptyItems();
  if (isPackageId(packageId)) converted[packageId] = 1;
  return {
    ...rest,
    items: converted,
    source: normalizedSource,
    lessonHistory: history,
  };
}

async function readFile(): Promise<Student[]> {
  try {
    const raw = JSON.parse(await fs.readFile(DATA_FILE, "utf8")) as StoredStudent[];
    return raw.map(normalize);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
}

async function writeFile(students: Student[]) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(students, null, 2), "utf8");
}

/** Serializes read-modify-write cycles so quick +/- clicks don't overwrite each other. */
function withFile<T>(fn: (students: Student[]) => Promise<T> | T): Promise<T> {
  const run = fileQueue.then(async () => fn(await readFile()));
  fileQueue = run.catch(() => undefined);
  return run;
}

const fileStore: StudentStore = {
  list: () => withFile((students) => students),

  create: (input) =>
    withFile(async (students) => {
      const { lessons, value } = summarizeItems(input.items);
      const student: Student = {
        id: randomUUID(),
        name: input.name,
        subject: input.subject,
        items: input.items,
        totalLessons: lessons,
        packageValue: value,
        lessonsCompleted: 0,
        source: input.source,
        createdAt: new Date().toISOString(),
        lessonHistory: [],
      };
      await writeFile([...students, student]);
      return student;
    }),

  update: (id, input) =>
    withFile(async (students) => {
      const current = students.find((s) => s.id === id);
      if (!current) return null;
      const { lessons, value } = summarizeItems(input.items);
      const updated: Student = {
        ...current,
        name: input.name,
        subject: input.subject,
        source: input.source,
        items: input.items,
        totalLessons: lessons,
        packageValue: value,
        lessonsCompleted: Math.min(current.lessonsCompleted, lessons),
        lessonHistory: trimLessonHistory(
          current.lessonHistory,
          Math.min(current.lessonsCompleted, lessons),
        ),
      };
      await writeFile(students.map((s) => (s.id === id ? updated : s)));
      return updated;
    }),

  remove: (id) =>
    withFile(async (students) => {
      const next = students.filter((s) => s.id !== id);
      if (next.length === students.length) return false;
      await writeFile(next);
      return true;
    }),

  adjustLessons: (id, delta) =>
    withFile(async (students) => {
      const current = students.find((s) => s.id === id);
      if (!current) return null;
      const step = lessonAdjustStep(current, delta);
      const history = [...current.lessonHistory];
      if (step > 0) {
        history.unshift({
          id: randomUUID(),
          hours: step,
          createdAt: new Date().toISOString(),
          comment: null,
        });
      } else if (step < 0 && history[0]) {
        history.shift();
      }
      const updated = {
        ...current,
        lessonsCompleted: clampLessons(current.lessonsCompleted + step, current.totalLessons),
        lessonHistory: history,
      };
      await writeFile(students.map((s) => (s.id === id ? updated : s)));
      return updated;
    }),

  saveLessonComment: (studentId, logId, comment) =>
    withFile(async (students) => {
      const current = students.find((s) => s.id === studentId);
      if (!current) return null;
      if (!current.lessonHistory.some((entry) => entry.id === logId)) return null;
      const updated = {
        ...current,
        lessonHistory: current.lessonHistory.map((entry) =>
          entry.id === logId ? { ...entry, comment } : entry,
        ),
      };
      await writeFile(students.map((s) => (s.id === studentId ? updated : s)));
      return updated;
    }),
};

export function getStore(): StudentStore {
  const mode = getStorageMode();
  if (mode === "neon") return neonStore(process.env.DATABASE_URL!);
  if (mode === "file") return fileStore;
  throw new StorageUnavailableError();
}
