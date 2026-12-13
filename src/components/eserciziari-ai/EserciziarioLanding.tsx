"use client";

import {
  EX_AI_ACCEPT_EXT,
  EX_AI_MAX_FILE_BYTES,
  EX_AI_MAX_FILES,
  formatBytes,
} from "@/lib/eserciziari-ai/limits";
import { isAllowedExAiFile } from "@/lib/eserciziari-ai/limits";

type Props = {
  files: File[];
  onFilesChange: (files: File[]) => void;
  onContinue: () => void;
  continuing: boolean;
  status: string;
  error: string | null;
};

export function EserciziarioLanding({
  files,
  onFilesChange,
  onContinue,
  continuing,
  status,
  error,
}: Props) {
  function addFiles(list: FileList | null) {
    if (!list) return;
    const next = [...files];
    for (const file of Array.from(list)) {
      if (!isAllowedExAiFile(file.name, file.type)) continue;
      if (file.size > EX_AI_MAX_FILE_BYTES) continue;
      if (next.length >= EX_AI_MAX_FILES) break;
      if (!next.some((f) => f.name === file.name && f.size === file.size)) {
        next.push(file);
      }
    }
    onFilesChange(next);
  }

  return (
    <div className="exai-enter mx-auto max-w-3xl py-6 text-center sm:py-10">
      <span className="exai-badge">
        <span className="exai-badge-dot" />
        Crea il tuo eserciziario · AI
      </span>
      <h1 className="mt-6 font-display text-4xl leading-tight !text-[var(--ex-text)] sm:text-5xl">
        Il tuo esame. I tuoi argomenti.{" "}
        <span className="text-[var(--ex-accent)]">Il tuo eserciziario.</span>
      </h1>
      <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[var(--ex-muted)] sm:text-base">
        Crea eserciziari universitari personalizzati sui tuoi argomenti,
        adattati al tuo livello e allo stile delle tracce d&apos;esame.
        Esercizi originali, soluzioni passo per passo e PDF pronti da stampare.
      </p>

      <ul className="mx-auto mt-8 grid max-w-2xl gap-2 text-left text-sm text-[var(--ex-muted)] sm:grid-cols-2">
        {[
          "Esercizi personalizzati",
          "Difficoltà su misura",
          "Soluzioni passo per passo",
          "Qualità matematica LaTeX",
          "PDF pronti da stampare",
          "Adattamento alle tracce d'esame",
        ].map((b) => (
          <li key={b} className="exai-card flex items-center gap-2 px-3 py-2">
            <span className="text-[var(--ex-bright)]">✓</span>
            {b}
          </li>
        ))}
      </ul>

      <div className="exai-card mx-auto mt-10 max-w-xl p-5 text-left">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ex-bright)]">
          Materiale di riferimento — Facoltativo
        </p>
        <p className="mt-2 text-sm text-[var(--ex-muted)]">
          Carica prove d&apos;esame, dispense o schede (PDF/PNG/JPG). Funziona
          anche senza file.
        </p>
        <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--ex-border)] bg-black/20 px-4 py-8 transition hover:border-[var(--ex-accent)]">
          <span className="text-sm font-semibold text-[var(--ex-text)]">
            Trascina o seleziona i file
          </span>
          <span className="mt-1 text-xs text-[var(--ex-muted)]">
            Max {EX_AI_MAX_FILES} file · {formatBytes(EX_AI_MAX_FILE_BYTES)} cad.
          </span>
          <input
            type="file"
            className="hidden"
            accept={EX_AI_ACCEPT_EXT.join(",")}
            multiple
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        {files.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm text-[var(--ex-muted)]">
            {files.map((f) => (
              <li key={`${f.name}-${f.size}`} className="flex justify-between gap-2">
                <span className="truncate text-[var(--ex-text)]">{f.name}</span>
                <button
                  type="button"
                  className="text-[var(--ex-bright)] hover:underline"
                  onClick={() =>
                    onFilesChange(files.filter((x) => x !== f))
                  }
                >
                  Rimuovi
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && (
        <p className="mx-auto mt-4 max-w-xl text-sm text-rose-300">{error}</p>
      )}
      {continuing && (
        <p className="mt-3 text-sm text-[var(--ex-muted)]">{status}</p>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          className="exai-btn-primary"
          disabled={continuing}
          onClick={onContinue}
        >
          {files.length > 0 ? "Continua con il materiale" : "Continua senza file"}
        </button>
      </div>
    </div>
  );
}
