/** Limiti prodotto Crea il tuo eserciziario (eserciziario personalizzato) */

export const EX_AI_MAX_FILES = 5;
export const EX_AI_MAX_FILE_BYTES = 100 * 1024 * 1024;
export const EX_AI_R2_PREFIX = "eserciziari-ai-temp/";
export const EX_AI_DOCS_PREFIX = "eserciziari-ai-docs/";

/** Generazioni illimitate. */
export const EX_AI_UNLIMITED = true;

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
