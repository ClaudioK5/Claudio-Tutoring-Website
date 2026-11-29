"use client";

import { useRef, useState } from "react";

type Props = {
  onStart: (file: File) => void;
  busy?: boolean;
};

const ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.md,application/pdf,image/*";

export function RipassoLanding({ onStart, busy }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  function validate(next: File | null) {
    if (!next) {
      setFile(null);
      return;
    }
    const name = next.name.toLowerCase();
    const ok =
      next.type === "application/pdf" ||
      next.type.startsWith("image/") ||
      next.type.startsWith("text/") ||
      name.endsWith(".pdf") ||
      name.endsWith(".png") ||
      name.endsWith(".jpg") ||
      name.endsWith(".jpeg") ||
      name.endsWith(".webp") ||
      name.endsWith(".txt") ||
      name.endsWith(".md");

    if (!ok) {
      setError("Usa PDF, immagine (PNG/JPG/WEBP) o testo (.txt/.md).");
      setFile(null);
      return;
    }
    if (next.size > 12 * 1024 * 1024) {
      setError("File troppo grande (max 12 MB).");
      setFile(null);
      return;
    }
    setError(null);
    setFile(next);
  }

  function submit() {
    if (!file) {
      setError("Carica il materiale del corso per iniziare.");
      return;
    }
    onStart(file);
  }

  return (
    <div>
      <div className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">Teoria & concetti</p>
        <h1 className="mt-3 font-display text-3xl text-navy sm:text-4xl md:text-[2.65rem]">
          Ripasso Interattivo
        </h1>
        <p className="mt-4 text-lg font-medium leading-snug text-navy/80 sm:text-xl">
          Carica il materiale del tuo corso. Generiamo un quiz di teoria nuovo ogni volta.
        </p>
        <p className="mt-5 text-base leading-relaxed text-slate sm:text-lg">
          PDF, dispense o foto degli appunti: analizziamo il contenuto e creiamo domande su
          definizioni, teoremi e concetti chiave — per individuare le lacune prima dell&apos;esame.
        </p>
      </div>

      <div
        className={`ripasso-upload mx-auto mt-10 max-w-2xl rounded-[1.5rem] border border-dashed p-6 transition duration-300 sm:p-8 ${
          dragOver
            ? "border-blue/50 bg-blue/[0.06] shadow-[0_18px_40px_rgba(53,99,233,0.12)]"
            : "border-navy/15 bg-white/80"
        }`}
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
          validate(e.dataTransfer.files?.[0] ?? null);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          onChange={(e) => validate(e.target.files?.[0] ?? null)}
        />

        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center text-center"
        >
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-blue/10 text-blue">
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
          <p className="mt-5 font-display text-2xl text-navy">
            {file ? file.name : "Carica il tuo materiale"}
          </p>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate">
            Trascina qui il file oppure clicca per selezionarlo. PDF e immagini degli appunti
            sono supportati.
          </p>
          <span className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-blue">
            PDF · PNG · JPG · WEBP · TXT · MD · max 12 MB
          </span>
        </button>

        {error && (
          <p
            className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950"
            role="alert"
          >
            {error}
          </p>
        )}

        <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            className="btn-primary min-w-[12rem] disabled:opacity-45"
            disabled={!file || busy}
            onClick={submit}
          >
            Genera il ripasso
          </button>
          {file && (
            <button
              type="button"
              className="btn-secondary"
              disabled={busy}
              onClick={() => {
                setFile(null);
                setError(null);
                if (inputRef.current) inputRef.current.value = "";
              }}
            >
              Cambia file
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto mt-10 grid max-w-3xl gap-3 sm:grid-cols-3">
        {[
          { title: "1. Carichi", text: "Il materiale del tuo corso." },
          { title: "2. Analizziamo", text: "Argomenti, definizioni, teoremi." },
          { title: "3. Ripassi", text: "Quiz nuovo, feedback sulle lacune." },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-navy/8 bg-white/70 px-4 py-4 text-center"
          >
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue">
              {item.title}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate">{item.text}</p>
          </div>
        ))}
      </div>

      <p className="mx-auto mt-8 max-w-2xl text-center text-xs leading-relaxed text-slate">
        Diverso dagli eserciziari: qui non risolvi esercizi lunghi. Verifichi teoria e comprensione
        concettuale sul <em>tuo</em> materiale.
      </p>
    </div>
  );
}
