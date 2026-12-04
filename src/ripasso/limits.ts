/** Limiti prodotto Ripasso (upload via R2, non via body Vercel). */
export const RIPASSO_MAX_FILES = 5;
export const RIPASSO_MAX_FILE_BYTES = 100 * 1024 * 1024; // 100 MB per file
export const RIPASSO_R2_PREFIX = "ripasso-temp/";

/** Quiz length defaults (DeepSeek generation). */
export const RIPASSO_DEFAULT_QUESTION_COUNT = 15;
export const RIPASSO_MIN_QUESTION_COUNT = 5;
export const RIPASSO_MAX_QUESTION_COUNT = 20;

export function clampRipassoQuestionCount(raw: unknown): number {
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n)) return RIPASSO_DEFAULT_QUESTION_COUNT;
  return Math.min(
    Math.max(Math.round(n), RIPASSO_MIN_QUESTION_COUNT),
    RIPASSO_MAX_QUESTION_COUNT,
  );
}

export const RIPASSO_ACCEPT_EXT = [
  ".pdf",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".txt",
  ".md",
] as const;

export function isAllowedRipassoFile(name: string, type: string): boolean {
  const lower = name.toLowerCase();
  const okExt = RIPASSO_ACCEPT_EXT.some((ext) => lower.endsWith(ext));
  return (
    okExt ||
    type === "application/pdf" ||
    type.startsWith("image/") ||
    type.startsWith("text/")
  );
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
