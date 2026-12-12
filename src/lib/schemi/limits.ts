/** Limiti prodotto Schemi e Formulari. */
export const SCHEMI_MAX_FILES = 5;
export const SCHEMI_MAX_FILE_BYTES = 100 * 1024 * 1024;
export const SCHEMI_R2_PREFIX = "schemi-temp/";
export const SCHEMI_DOCS_PREFIX = "schemi-docs/";

/** Generazioni lifetime per utenti non-studente (demo). */
export const SCHEMI_FREE_STANDARD_LIMIT = 2;

/**
 * Generazioni lifetime per studenti.
 * Pipeline ibrida (DeepSeek brief → OpenAI PDF); ogni doc salvato conta 1.
 */
export const SCHEMI_STUDENT_LIFETIME_LIMIT = 3;

export function schemiLifetimeLimit(
  accessLevel: "student" | "standard" | string,
): number {
  return accessLevel === "student"
    ? SCHEMI_STUDENT_LIFETIME_LIMIT
    : SCHEMI_FREE_STANDARD_LIMIT;
}

export const SCHEMI_ACCEPT_EXT = [
  ".pdf",
  ".docx",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
] as const;

export function isAllowedSchemiFile(name: string, type: string): boolean {
  const lower = name.toLowerCase();
  const okExt = SCHEMI_ACCEPT_EXT.some((ext) => lower.endsWith(ext));
  return (
    okExt ||
    type === "application/pdf" ||
    type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    type.startsWith("image/")
  );
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
