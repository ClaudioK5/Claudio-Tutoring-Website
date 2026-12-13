"use client";

import { useRef, useState } from "react";
import {
  formatBytes,
  SCHEMI_ACCEPT_EXT,
  SCHEMI_MAX_FILE_BYTES,
  SCHEMI_MAX_FILES,
  isAllowedSchemiFile,
} from "@/lib/schemi/limits";

type Props = {
  files: File[];
  onFilesChange: (files: File[]) => void;
  onContinue: () => void;
  continuing: boolean;
  status: string;
  uploadProgress?: number | null;
  error: string | null;
};

export function SchemiLanding({
  files,
  onFilesChange,
  onContinue,
  continuing,
  status,
  uploadProgress = null,
  error,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  function addFiles(list: FileList | File[]) {
    setLocalError(null);
    const incoming = Array.from(list);
    const next = [...files];
    for (const file of incoming) {
      if (!isAllowedSchemiFile(file.name, file.type)) {
        setLocalError(`Formato non supportato: ${file.name}`);
        continue;
      }
      if (file.size > SCHEMI_MAX_FILE_BYTES) {
        setLocalError(`«${file.name}» supera i 100 MB.`);
        continue;
      }
      if (next.length >= SCHEMI_MAX_FILES) {
        setLocalError(`Massimo ${SCHEMI_MAX_FILES} file.`);
        break;
      }
      if (!next.some((f) => f.name === file.name && f.size === file.size)) {
        next.push(file);
      }
    }
    onFilesChange(next);
  }

  function removeFile(index: number) {
    onFilesChange(files.filter((_, i) => i !== index));
  }

  const accept = SCHEMI_ACCEPT_EXT.join(",");
  const showError = localError || error;

  return (
    <div className="schemi-enter">
      <div className="text-center">
        <span className="schemi-badge">
          <span className="schemi-badge-dot" aria-hidden />
          CLAUDIOTUTORING · SCHEMI E FORMULARI
        </span>
        <h1 className="mt-5 font-display text-[clamp(2rem,5vw,3.15rem)] leading-[1.08] !text-[#F1F5F3]">
          Tutto ciò che ti serve.
          <br />
          <span className="text-[#6EE7B7]">In poche pagine.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#A6C4BA] sm:text-lg">
          Trasforma i tuoi appunti in schemi e formulari personalizzati, pronti da
          scaricare e stampare.
        </p>
      </div>

      <div className="mt-10 grid gap-3 sm:grid-cols-3">
        {[
          {
            title: "Studia a casa",
            body: "Organizza e sintetizza gli argomenti del tuo corso.",
          },
          {
            title: "Ripassa prima dell'esame",
            body: "Ritrova rapidamente formule, definizioni e concetti.",
          },
          {
            title: "Portalo all'esame",
            body: "Stampa il formulario se il docente lo consente.",
          },
        ].map((card) => (
          <div key={card.title} className="schemi-card px-4 py-4">
            <p className="text-sm font-semibold text-[#F1F5F3]">{card.title}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#A6C4BA]">{card.body}</p>
          </div>
        ))}
      </div>

      <div
        className={`schemi-upload mt-8 ${dragOver ? " schemi-upload-active" : ""}`}
        onDragEnter={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          accept={accept}
          multiple
          onChange={(e) => {
            if (e.target.files?.length) addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <p className="font-display text-xl !text-[#F1F5F3]">Carica il tuo materiale</p>
        <p className="mt-2 text-sm text-[#A6C4BA]">
          PDF, DOCX, JPG, PNG, WEBP · oppure continua solo con materia e argomenti
        </p>
        <button
          type="button"
          className="schemi-btn-secondary mt-5"
          onClick={() => inputRef.current?.click()}
        >
          Seleziona file
        </button>
      </div>

      {files.length > 0 && (
        <ul className="mt-4 space-y-2">
          {files.map((file, i) => (
            <li
              key={`${file.name}-${file.size}-${i}`}
              className="schemi-card flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#F1F5F3]">{file.name}</p>
                <p className="text-xs text-[#A6C4BA]">{formatBytes(file.size)}</p>
              </div>
              <button
                type="button"
                className="text-xs font-semibold text-[#6EE7B7] hover:underline disabled:opacity-40"
                disabled={continuing}
                onClick={() => removeFile(i)}
              >
                Rimuovi
              </button>
            </li>
          ))}
        </ul>
      )}

      {showError && (
        <p className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
          {showError}
        </p>
      )}

      {continuing && (
        <div
          className="schemi-card mt-6 px-5 py-5 text-center"
          role="status"
          aria-live="polite"
        >
          <div className="schemi-spinner mx-auto" aria-hidden />
          <p className="mt-4 text-sm font-semibold text-[#F1F5F3]">{status}</p>
          {uploadProgress != null && (
            <>
              <div className="schemi-progress mt-4">
                <span style={{ width: `${Math.max(2, uploadProgress)}%` }} />
              </div>
              <p className="mt-2 text-xs font-medium text-[#6EE7B7]">
                {uploadProgress}%
              </p>
            </>
          )}
          <p className="mt-3 text-xs leading-relaxed text-[#A6C4BA]">
            File grandi possono richiedere 1–2 minuti. Non chiudere questa
            pagina: l&apos;upload è in corso.
          </p>
        </div>
      )}

      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <button
          type="button"
          className="schemi-btn-primary"
          disabled={continuing}
          onClick={onContinue}
        >
          {continuing
            ? "Caricamento…"
            : files.length > 0
              ? "Continua"
              : "Continua senza file"}
        </button>
        <p className="text-center text-xs text-[#A6C4BA]">
          Incluso per gli studenti ClaudioTutoring · senza abbonamento extra
        </p>
      </div>
    </div>
  );
}
