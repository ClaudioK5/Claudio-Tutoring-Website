"use client";

import { useRef, useState } from "react";
import {
  RIPASSO_MAX_FILE_BYTES,
  RIPASSO_MAX_FILES,
  formatBytes,
  isAllowedRipassoFile,
} from "@/lib/ripasso/limits";
import { QuizPreview } from "./QuizPreview";

type Props = {
  onStart: (files: File[]) => void;
  busy?: boolean;
};

const ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.md,application/pdf,image/*";

const STEPS = [
  {
    n: "01",
    title: "Carichi",
    text: "PDF, dispense, appunti o foto del tuo corso.",
  },
  {
    n: "02",
    title: "Analizziamo",
    text: "L’AI individua definizioni, formule, teoremi e concetti chiave.",
  },
  {
    n: "03",
    title: "Generiamo il quiz",
    text: "Creiamo domande di teoria personalizzate sul tuo materiale.",
  },
  {
    n: "04",
    title: "Scopri le lacune",
    text: "Vedi cosa conosci bene e quali argomenti devi ripassare.",
  },
];

export function RipassoLanding({ onStart, busy }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);

  function addFiles(incoming: FileList | File[] | null) {
    if (!incoming) return;
    const list = Array.from(incoming);
    const next = [...files];
    let localError: string | null = null;

    for (const file of list) {
      if (next.length >= RIPASSO_MAX_FILES) {
        localError = `Massimo ${RIPASSO_MAX_FILES} file per sessione.`;
        break;
      }
      if (!isAllowedRipassoFile(file.name, file.type)) {
        localError = `Formato non supportato: ${file.name}`;
        continue;
      }
      if (file.size > RIPASSO_MAX_FILE_BYTES) {
        localError = `«${file.name}» supera i 100 MB.`;
        continue;
      }
      if (file.size <= 0) {
        localError = `File vuoto: ${file.name}`;
        continue;
      }
      const duplicate = next.some((f) => f.name === file.name && f.size === file.size);
      if (duplicate) continue;
      next.push(file);
    }

    setFiles(next);
    setError(localError);
    if (inputRef.current) inputRef.current.value = "";
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setError(null);
  }

  function submit() {
    if (files.length === 0) {
      setError("Carica almeno un file del materiale.");
      return;
    }
    onStart(files);
  }

  return (
    <div className="ripasso-enter">
      {/* Hero */}
      <div className="mx-auto max-w-3xl text-center">
        <span className="ripasso-badge">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--rp-cyan)]" aria-hidden />
          Quiz interattivi · AI powered
        </span>
        <h1 className="mt-5 font-display text-4xl leading-[1.1] text-[var(--rp-text)] sm:text-5xl md:text-[3.25rem]">
          Ripasso Interattivo
        </h1>
        <p className="mt-4 font-display text-xl text-[#c7d6ff] sm:text-2xl">
          Quanto conosci davvero la materia?
        </p>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[var(--rp-muted)] sm:text-lg">
          Carica i tuoi appunti e trasformali in un quiz interattivo di teoria. Verifica
          definizioni, teoremi, formule e concetti chiave, scopri le tue lacune e ripassa in modo
          più completo prima dell&apos;esame.
        </p>
      </div>

      {/* Preview */}
      <div className="mx-auto mt-12 max-w-xl">
        <p className="mb-3 text-center text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--rp-muted)]">
          Anteprima del quiz
        </p>
        <QuizPreview />
      </div>

      {/* Learning loop */}
      <div className="mx-auto mt-16 max-w-5xl">
        <h2 className="text-center font-display text-2xl text-[var(--rp-text)] sm:text-3xl">
          Il percorso di ripasso
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-sm text-[var(--rp-muted)]">
          Dal materiale al feedback sulle lacune, in un flusso chiaro.
        </p>
        <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <li
              key={step.n}
              className="ripasso-glass relative overflow-hidden p-5"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <p className="font-display text-2xl text-[rgba(79,124,255,0.55)]">{step.n}</p>
              <h3 className="mt-2 font-display text-xl text-[var(--rp-text)]">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--rp-muted)]">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>

      {/* Upload */}
      <div id="crea-ripasso" className="mx-auto mt-16 max-w-2xl scroll-mt-24">
        <div className="text-center">
          <h2 className="font-display text-3xl text-[var(--rp-text)]">Crea il tuo ripasso</h2>
          <p className="mt-3 text-sm text-[var(--rp-muted)] sm:text-base">
            Fino a {RIPASSO_MAX_FILES} file · max 100 MB ciascuno · upload sicuro
          </p>
        </div>

        <div
          role="button"
          tabIndex={0}
          aria-label="Carica i tuoi appunti"
          className={`ripasso-upload-zone mt-8 p-6 sm:p-8 ${dragOver ? "is-drag" : ""}`}
          onClick={() => {
            if (!busy && files.length < RIPASSO_MAX_FILES) inputRef.current?.click();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (!busy && files.length < RIPASSO_MAX_FILES) inputRef.current?.click();
            }
          }}
          onDragEnter={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragOver(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            addFiles(e.dataTransfer.files);
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            multiple
            className="sr-only"
            onChange={(e) => addFiles(e.target.files)}
            onClick={(e) => e.stopPropagation()}
          />

          <div className="flex w-full flex-col items-center text-center pointer-events-none">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-[rgba(79,124,255,0.45)] bg-[rgba(79,124,255,0.16)] text-[var(--rp-cyan)] shadow-[0_0_24px_rgba(79,124,255,0.25)]">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M12 16V4M12 4l-4 4M12 4l4 4M4 20h16"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <p className="mt-5 font-display text-2xl !text-[#f4f7ff]">
              {dragOver
                ? "Rilascia per analizzare"
                : files.length > 0
                  ? `${files.length} file selezionat${files.length === 1 ? "o" : "i"}`
                  : "Trascina qui i tuoi appunti"}
            </p>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-[#c5d0ea]">
              {dragOver
                ? "Lascia i file per aggiungerli al ripasso."
                : "Clicca o trascina PDF, immagini o testo dal dispositivo."}
            </p>
            <span className="mt-4 rounded-full border border-[rgba(79,124,255,0.35)] bg-[rgba(79,124,255,0.1)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9db4ff]">
              Clicca per caricare · PDF · PNG · JPG · WEBP · TXT · MD
            </span>
          </div>

          {files.length > 0 && (
            <ul className="mt-6 space-y-2" onClick={(e) => e.stopPropagation()}>
              {files.map((file, index) => (
                <li
                  key={`${file.name}-${file.size}-${index}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[rgba(148,163,255,0.14)] bg-[rgba(255,255,255,0.03)] px-3.5 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--rp-text)]">
                      {file.name}
                    </p>
                    <p className="text-xs text-[var(--rp-muted)]">{formatBytes(file.size)}</p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFile(index);
                    }}
                    className="shrink-0 text-xs font-semibold text-[var(--rp-muted)] hover:text-[var(--rp-text)]"
                  >
                    Rimuovi
                  </button>
                </li>
              ))}
            </ul>
          )}

          {error && (
            <p
              className="mt-5 rounded-xl border border-[rgba(244,63,122,0.35)] bg-[rgba(244,63,122,0.1)] px-4 py-3 text-sm font-medium text-[#fecdd3]"
              role="alert"
            >
              {error}
            </p>
          )}

          <div
            className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="ripasso-btn-primary min-w-[14rem] disabled:opacity-45"
              disabled={files.length === 0 || busy}
              onClick={submit}
            >
              Genera il mio quiz
            </button>
            {files.length > 0 && files.length < RIPASSO_MAX_FILES && (
              <button
                type="button"
                className="ripasso-btn-secondary"
                disabled={busy}
                onClick={() => inputRef.current?.click()}
              >
                Aggiungi file
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
