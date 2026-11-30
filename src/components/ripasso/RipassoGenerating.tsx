"use client";

import { useEffect, useState } from "react";
import type { QuizSession } from "@/lib/ripasso/types";

const ANALYSIS_ITEMS = [
  "Argomenti individuati",
  "Definizioni riconosciute",
  "Teoremi individuati",
  "Formule estratte",
  "Quiz pronto",
];

type Props = {
  fileName: string;
  message?: string | null;
  /** When set, generation finished — show ready CTA */
  session?: QuizSession | null;
  onStartQuiz?: () => void;
};

export function RipassoGenerating({
  fileName,
  message,
  session,
  onStartQuiz,
}: Props) {
  const [visibleCount, setVisibleCount] = useState(1);
  const ready = !!session;

  useEffect(() => {
    if (ready) {
      setVisibleCount(ANALYSIS_ITEMS.length);
      return;
    }
    setVisibleCount(1);
    const id = window.setInterval(() => {
      setVisibleCount((c) => Math.min(c + 1, ANALYSIS_ITEMS.length - 1));
    }, 1600);
    return () => window.clearInterval(id);
  }, [ready, fileName]);

  const minutes = session
    ? Math.max(3, Math.round(session.questions.length * 0.5))
    : null;

  if (ready && session) {
    return (
      <div className="ripasso-enter mx-auto max-w-lg text-center">
        <div className="ripasso-pulse mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[rgba(52,211,153,0.4)] bg-[rgba(52,211,153,0.12)] text-[var(--rp-emerald)]">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M5 13l4 4L19 7"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h2 className="mt-8 font-display text-3xl text-[var(--rp-text)] sm:text-4xl">
          Il tuo ripasso è pronto
        </h2>
        <p className="mt-4 text-sm text-[var(--rp-muted)] sm:text-base">
          {session.questions.length} domande
          {session.subjectTitle ? ` · ${session.subjectTitle}` : ""}
          {minutes ? ` · circa ${minutes} min` : ""}
        </p>
        <p className="mt-2 text-xs text-[var(--rp-muted)]">Materiale: {fileName}</p>

        <ul className="mx-auto mt-8 max-w-sm space-y-2 text-left">
          {ANALYSIS_ITEMS.map((item) => (
            <li
              key={item}
              className="flex items-center gap-3 rounded-xl border border-[rgba(52,211,153,0.2)] bg-[rgba(52,211,153,0.06)] px-4 py-2.5 text-sm text-[#b7f7d8]"
            >
              <span className="ripasso-check-in text-[var(--rp-emerald)]">✓</span>
              {item}
            </li>
          ))}
        </ul>

        <button
          type="button"
          className="ripasso-btn-primary mt-10 min-w-[12rem]"
          onClick={onStartQuiz}
        >
          Inizia il quiz
        </button>
      </div>
    );
  }

  return (
    <div className="ripasso-enter mx-auto max-w-lg text-center">
      <div className="ripasso-pulse mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[rgba(79,124,255,0.4)] bg-[rgba(79,124,255,0.12)] text-[var(--rp-cyan)]">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <p className="ripasso-badge mt-8">Analisi del materiale</p>
      <h2 className="mt-4 font-display text-3xl text-[var(--rp-text)]">
        Prepariamo il tuo ripasso
      </h2>
      <p className="mt-3 text-sm text-[var(--rp-muted)]">
        Materiale: <span className="text-[var(--rp-text)]">{fileName}</span>
      </p>

      <div className="ripasso-progress mx-auto mt-8 max-w-xs">
        <span className="ripasso-indeterminate block h-full rounded-full" />
      </div>

      <p className="mt-6 text-sm font-medium text-[#c7d6ff]" aria-live="polite">
        {message || "Analisi in corso…"}
      </p>

      <ul className="mx-auto mt-8 max-w-sm space-y-2 text-left">
        {ANALYSIS_ITEMS.map((item, i) => {
          const active = i < visibleCount;
          return (
            <li
              key={item}
              className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm transition ${
                active
                  ? "border-[rgba(79,124,255,0.3)] bg-[rgba(79,124,255,0.08)] text-[var(--rp-text)]"
                  : "border-transparent text-[rgba(147,160,191,0.45)]"
              }`}
            >
              <span className={active ? "text-[var(--rp-cyan)]" : ""}>
                {active ? "✓" : "·"}
              </span>
              {item}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
