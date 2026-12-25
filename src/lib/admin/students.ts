import {
  ADMIN_PRICING_PACKAGES,
  type AdminPackageId,
} from "@/lib/constants";

export type PackageId = AdminPackageId;

export const ITEM_ORDER: PackageId[] = [
  "single",
  "single-90",
  "pack-5",
  "pack-10",
];

export const ITEM_LABELS: Record<PackageId, { one: string; many: string }> = {
  single: { one: "individual lesson", many: "individual lessons" },
  "single-90": {
    one: "1.5-hour lesson",
    many: "1.5-hour lessons",
  },
  "pack-5": { one: "5-hour package", many: "5-hour packages" },
  "pack-10": { one: "10-hour package", many: "10-hour packages" },
};

export const MAX_ITEM_COUNT = 99;

export const SOURCES = [
  { id: "whatsapp", label: "WhatsApp" },
  { id: "google-ads", label: "Google Ads" },
  { id: "referral", label: "Referral" },
  { id: "other", label: "Other" },
] as const;

export type SourceId = (typeof SOURCES)[number]["id"];

/** Soft badge styles per funnel — visible on the card at a glance. */
export const SOURCE_BADGE_STYLES: Record<SourceId, string> = {
  whatsapp: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500/15",
  "google-ads": "bg-amber-50 text-amber-800 ring-1 ring-amber-500/20",
  referral: "bg-[#C9A45C]/15 text-[#8A6B2E] ring-1 ring-[#C9A45C]/25",
  other: "bg-slate-100 text-slate-600 ring-1 ring-slate-300/40",
};

/** Maps legacy `meta-ads` values (if any) to Google Ads. */
export function normalizeSource(value: unknown): SourceId | null {
  if (value === "meta-ads") return "google-ads";
  return isSourceId(value) ? value : null;
}

/** How many of each lesson type / package the student has bought. */
export type ItemCounts = Record<PackageId, number>;

export type LessonLog = {
  id: string;
  hours: number;
  createdAt: string;
  comment: string | null;
};

export const MAX_LESSON_COMMENT = 200;

export type Student = {
  id: string;
  name: string;
  subject: string;
  items: ItemCounts;
  totalLessons: number;
  /** Total value in euros of everything bought. */
  packageValue: number;
  lessonsCompleted: number;
  source: SourceId | null;
  createdAt: string;
  /** Newest first. Empty for lessons marked before history existed. */
  lessonHistory: LessonLog[];
};

export type StudentInput = {
  name: string;
  subject: string;
  items: ItemCounts;
  source: SourceId | null;
};

export function emptyItems(): ItemCounts {
  return { single: 0, "single-90": 0, "pack-5": 0, "pack-10": 0 };
}

/** Fills missing package keys (e.g. students saved before single-90 existed). */
export function normalizeItems(
  items: Partial<Record<string, number>> | null | undefined,
): ItemCounts {
  const base = emptyItems();
  if (!items) return base;
  for (const id of ITEM_ORDER) {
    const n = items[id];
    if (typeof n === "number" && Number.isFinite(n) && n > 0) {
      base[id] = Math.min(MAX_ITEM_COUNT, Math.floor(n));
    }
  }
  return base;
}

export function getPackage(id: PackageId) {
  const pkg = ADMIN_PRICING_PACKAGES.find((p) => p.id === id);
  if (!pkg) throw new Error(`Unknown package: ${id}`);
  return pkg;
}

export function isPackageId(value: unknown): value is PackageId {
  return ADMIN_PRICING_PACKAGES.some((p) => p.id === value);
}

export function isSourceId(value: unknown): value is SourceId {
  return typeof value === "string" && SOURCES.some((s) => s.id === value);
}

export function sourceLabel(id: SourceId | null) {
  return SOURCES.find((s) => s.id === id)?.label ?? null;
}

export function itemLabel(id: PackageId, count: number) {
  return count === 1 ? ITEM_LABELS[id].one : ITEM_LABELS[id].many;
}

export function summarizeItems(items: ItemCounts) {
  let lessons = 0;
  let value = 0;
  for (const id of ITEM_ORDER) {
    const pkg = getPackage(id);
    lessons += items[id] * pkg.hours;
    value += items[id] * pkg.value;
  }
  return { lessons, value };
}

export function earnedValue(student: Student) {
  if (student.totalLessons <= 0) return 0;
  return (student.lessonsCompleted * student.packageValue) / student.totalLessons;
}

/** Revenue and €/hour for Google Ads students only — useful for CAC. */
export function googleAdsMetrics(students: Student[]) {
  const ads = students.filter((s) => s.source === "google-ads");
  const revenue = ads.reduce((sum, s) => sum + earnedValue(s), 0);
  const lessons = ads.reduce((sum, s) => sum + s.lessonsCompleted, 0);
  return {
    studentCount: ads.length,
    lessons,
    revenue,
    hourlyRate: lessons > 0 ? revenue / lessons : null,
  };
}

export function clampLessons(value: number, total: number) {
  return Math.min(Math.max(value, 0), total);
}

/**
 * How much to add/remove when tapping +/- on the dashboard.
 * Prefer 1.5h steps when the student bought 90-min lessons, so one tap
 * can complete a full “lesson and a half” session.
 */
export function lessonAdjustStep(
  student: Pick<Student, "items" | "totalLessons" | "lessonsCompleted">,
  delta: number,
): number {
  if (delta === 0) return 0;
  const done = student.lessonsCompleted;
  const total = student.totalLessons;
  const rem = total - done;
  const has90 = (student.items["single-90"] ?? 0) > 0;

  if (delta > 0) {
    if (rem <= 0) return 0;
    if (has90 && rem >= 1.5) return 1.5;
    if (rem < 1) return rem;
    return 1;
  }

  if (done <= 0) return 0;
  if (has90 && done >= 1.5) return -1.5;
  if (done < 1) return -done;
  return -1;
}


export function formatEuro(value: number) {
  return `€${value.toLocaleString("it-IT", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatLessonWhen(iso: string) {
  return new Date(iso).toLocaleString("it-IT", {
    timeZone: "Europe/Rome",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatLessonHours(hours: number) {
  const label = hours === 1 ? "hour" : "hours";
  return `${hours} ${label}`;
}

function romeDayKey(value: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Rome",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);
}

export function isSameRomeDay(iso: string, now = new Date()) {
  return romeDayKey(new Date(iso)) === romeDayKey(now);
}

export function trimLessonHistory(history: LessonLog[], completed: number) {
  const next = [...history];
  let sum = next.reduce((total, entry) => total + entry.hours, 0);
  while (next.length > 0 && sum - completed > 0.001) {
    const removed = next.shift();
    if (!removed) break;
    sum -= removed.hours;
  }
  return next;
}
