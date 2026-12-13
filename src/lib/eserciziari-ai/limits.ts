/** Limiti prodotto Crea il tuo eserciziario · AI */

export const EX_AI_MAX_FILES = 5;
export const EX_AI_MAX_FILE_BYTES = 100 * 1024 * 1024;
export const EX_AI_R2_PREFIX = "eserciziari-ai-temp/";
export const EX_AI_DOCS_PREFIX = "eserciziari-ai-docs/";

/** Crediti mensili per studenti attivi (configurabile via env). */
export function studentMonthlyLimit(): number {
  const n = Number(process.env.ESERCIZIARIO_AI_STUDENT_MONTHLY_LIMIT ?? "3");
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 3;
}

/** Preview gratuita one-shot per utenti non-studente (sempre 3 esercizi). */
export const EX_AI_PREVIEW_EXERCISES = 3;

export const EX_AI_ACCEPT_EXT = [".pdf", ".png", ".jpg", ".jpeg"] as const;

export function isAllowedExAiFile(name: string, type: string): boolean {
  const lower = name.toLowerCase();
  const okExt = EX_AI_ACCEPT_EXT.some((ext) => lower.endsWith(ext));
  return (
    okExt ||
    type === "application/pdf" ||
    type.startsWith("image/")
  );
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
