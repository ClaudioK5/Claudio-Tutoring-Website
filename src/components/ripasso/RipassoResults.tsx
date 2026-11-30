"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { QuizResults } from "@/lib/ripasso/types";
import { MathText } from "./MathText";

type Props = {
  results: QuizResults;
  onRetryWeak: () => void;
  onNewSession: () => void;
  weakAvailable: boolean;
};

export function RipassoResults({
  results,
  onRetryWeak,
  onNewSession,
  weakAvailable,
}: Props) {
  const {
    scorePercent,
    correctCount,
    incorrectCount,
    byTopic,
    weakest,
    strongest,
    reviewQuestions,
    feedback,
    session,
  } = results;

  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const duration = 1000;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayScore(Math.round(scorePercent * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [scorePercent]);

  const headline =
    scorePercent >= 85
      ? "Ottima preparazione"
      : scorePercent >= 65
        ? "Buona conoscenza"
        : "Da consolidare";

  const strong = byTopic.filter((t) => t.percent >= 70);
  const weak = byTopic.filter((t) => t.percent < 70);
  const circumference = 2 * Math.PI * 54;
  const offset = circumference - (displayScore / 100) * circumference;

  return (
    <div className="ripasso-enter mx-auto max-w-2xl">
      <div className="text-center">
        <p className="ripasso-badge">Risultati</p>
        <h2 className="mt-4 font-display text-3xl text-[var(--rp-text)] sm:text-4xl">
          Hai completato il ripasso
        </h2>
      </div>

      <div className="ripasso-glass mx-auto mt-8 flex max-w-sm flex-col items-center px-6 py-8">
        <div className="relative h-36 w-36">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120" aria-hidden>
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="8"
            />
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="url(#rpScoreGrad)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              style={{ transition: "stroke-dashoffset 200ms linear" }}
            />
            <defs>
              <linearGradient id="rpScoreGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#4f7cff" />
                <stop offset="50%" stopColor="#8b5cf6" />
                <stop offset="100%" stopColor="#22d3ee" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <p className="font-display text-4xl tabular-nums text-[var(--rp-text)]">
              {displayScore}%
            </p>
          </div>
        </div>
        <p className="mt-4 font-display text-2xl text-[#c7d6ff]">{headline}</p>
        <p className="mt-3 text-center text-sm leading-relaxed text-[var(--rp-muted)]">
          {feedback}
        </p>
        {session.subjectTitle && (
          <p className="mt-2 text-xs text-[var(--rp-muted)]">{session.subjectTitle}</p>
        )}
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <Stat label="Punteggio" value={`${displayScore}%`} />
        <Stat label="Corrette" value={String(correctCount)} />
        <Stat label="Da rivedere" value={String(incorrectCount)} />
      </div>

      {strong.length > 0 && (
        <TopicBlock title="Punti forti" topics={strong} tone="strong" />
      )}
      {weak.length > 0 && (
        <TopicBlock title="Da ripassare" topics={weak} tone="weak" />
      )}

      {weakest.length > 0 && (
        <p className="mt-6 text-sm text-[var(--rp-muted)]">
          Focus consigliato:{" "}
          <span className="font-semibold text-[var(--rp-text)]">
            {weakest.map((w) => w.topicTitle).join(", ")}
          </span>
        </p>
      )}

      {strongest.length > 0 && (
        <p className="mt-2 text-xs text-[var(--rp-muted)]">
          Solidi: {strongest.map((s) => s.topicTitle).join(", ")}
        </p>
      )}

      {reviewQuestions.length > 0 && (
        <div className="mt-10">
          <h3 className="font-display text-xl text-[var(--rp-text)]">Domande da rivedere</h3>
          <ul className="mt-4 space-y-3">
            {reviewQuestions.slice(0, 5).map(({ question }) => (
              <li
                key={question.id}
                className="rounded-2xl border border-[rgba(148,163,255,0.14)] bg-[rgba(255,255,255,0.03)] px-4 py-4"
              >
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--rp-cyan)]">
                  {question.topicTitle}
                </p>
                <div className="mt-1.5 text-sm font-medium leading-snug !text-[#f4f7ff]">
                  <MathText text={question.prompt} as="div" />
                </div>
                <div className="mt-2 text-xs leading-relaxed text-[#c5d0ea]">
                  <MathText text={question.explanation} as="div" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Extensible slot for future history / mastery */}
      <div
        className="mt-8 rounded-2xl border border-dashed border-[rgba(148,163,255,0.18)] px-4 py-4 text-center text-xs text-[var(--rp-muted)]"
        data-ripasso-progress-slot
      >
        Presto: storico ripassi e andamento nel tempo
      </div>

      <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          onClick={onRetryWeak}
          disabled={!weakAvailable}
          className="ripasso-btn-primary disabled:opacity-40"
        >
          Allenati sulle tue lacune
        </button>
        <button type="button" onClick={onNewSession} className="ripasso-btn-secondary">
          Nuovo ripasso
        </button>
        <Link
          href="/eserciziari"
          className="ripasso-btn-secondary text-center no-underline"
        >
          Vai agli eserciziari
        </Link>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[rgba(148,163,255,0.14)] bg-[rgba(255,255,255,0.03)] px-4 py-5 text-center">
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--rp-muted)]">
        {label}
      </p>
      <p className="mt-2 font-display text-3xl tabular-nums text-[var(--rp-text)]">{value}</p>
    </div>
  );
}

function TopicBlock({
  title,
  topics,
  tone,
}: {
  title: string;
  topics: { topicId: string; topicTitle: string; percent: number; correct: number; total: number }[];
  tone: "strong" | "weak";
}) {
  return (
    <div className="mt-10">
      <h3 className="font-display text-xl text-[var(--rp-text)]">{title}</h3>
      <ul className="mt-4 space-y-3">
        {topics.map((t) => (
          <li
            key={t.topicId}
            className={`rounded-2xl border px-4 py-4 ${
              tone === "weak"
                ? "border-[rgba(244,63,122,0.35)] bg-[rgba(244,63,122,0.08)]"
                : "border-[rgba(52,211,153,0.3)] bg-[rgba(52,211,153,0.08)]"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[var(--rp-text)]">{t.topicTitle}</p>
                <p className="mt-0.5 text-xs text-[var(--rp-muted)]">
                  {t.correct}/{t.total} corrette
                </p>
              </div>
              <p
                className={`font-display text-2xl tabular-nums ${
                  tone === "weak" ? "text-[var(--rp-rose)]" : "text-[var(--rp-emerald)]"
                }`}
              >
                {t.percent}%
              </p>
            </div>
            <div className="ripasso-progress mt-3">
              <span
                style={{
                  width: `${t.percent}%`,
                  background:
                    tone === "weak"
                      ? "linear-gradient(90deg,#f43f7a,#fb7185)"
                      : "linear-gradient(90deg,#34d399,#22d3ee)",
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
