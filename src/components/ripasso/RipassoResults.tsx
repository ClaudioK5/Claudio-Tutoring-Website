"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { QuizResults } from "@/lib/ripasso/types";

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
    reviewQuestions,
    feedback,
    session,
  } = results;

  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const duration = 900;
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
      ? "Ottimo lavoro"
      : scorePercent >= 65
        ? "Buon ripasso"
        : "Da consolidare";

  return (
    <div className="mx-auto max-w-2xl">
      <div className="text-center">
        <p className="eyebrow">Risultati</p>
        <h2 className="mt-3 font-display text-3xl text-navy sm:text-4xl">
          {headline} —{" "}
          <span className="tabular-nums text-blue">{displayScore}%</span>
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-slate sm:text-base">
          {feedback}
        </p>
        {session.subjectTitle && (
          <p className="mt-2 text-xs font-medium text-slate">{session.subjectTitle}</p>
        )}
      </div>

      <div className="mt-10 grid gap-3 sm:grid-cols-3">
        <Stat label="Punteggio" value={`${displayScore}%`} accent />
        <Stat label="Corrette" value={String(correctCount)} />
        <Stat label="Da rivedere" value={String(incorrectCount)} />
      </div>

      <div className="mt-10">
        <h3 className="font-display text-xl text-navy">Performance per argomento</h3>
        <ul className="mt-5 space-y-3">
          {byTopic.map((t) => {
            const weak = t.percent < 70;
            return (
              <li
                key={t.topicId}
                className={`rounded-2xl border px-4 py-4 transition ${
                  weak
                    ? "border-rose-300/70 bg-rose-50/80"
                    : "border-navy/8 bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-navy">{t.topicTitle}</p>
                    <p className="mt-0.5 text-xs text-slate">
                      {t.correct}/{t.total} corrette
                      {weak ? " · area da rafforzare" : " · solido"}
                    </p>
                  </div>
                  <p
                    className={`font-display text-2xl tabular-nums ${
                      weak ? "text-rose-700" : "text-navy"
                    }`}
                  >
                    {t.percent}%
                  </p>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-navy/10">
                  <div
                    className={`h-full rounded-full transition-[width] duration-700 ${
                      weak ? "bg-rose-500" : "bg-blue"
                    }`}
                    style={{ width: `${t.percent}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {weakest.length > 0 && (
        <p className="mt-6 text-sm text-slate">
          Aree più deboli:{" "}
          <span className="font-semibold text-navy">
            {weakest.map((w) => w.topicTitle).join(", ")}
          </span>
        </p>
      )}

      {reviewQuestions.length > 0 && (
        <div className="mt-10">
          <h3 className="font-display text-xl text-navy">Domande da rivedere</h3>
          <ul className="mt-4 space-y-3">
            {reviewQuestions.slice(0, 5).map(({ question }) => (
              <li
                key={question.id}
                className="rounded-2xl border border-navy/8 bg-white px-4 py-4"
              >
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-blue">
                  {question.topicTitle}
                </p>
                <p className="mt-1.5 text-sm font-medium leading-snug text-navy">
                  {question.prompt}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate">
                  {question.explanation}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          onClick={onRetryWeak}
          disabled={!weakAvailable}
          className="btn-primary disabled:opacity-40"
        >
          Allenati sulle tue lacune
        </button>
        <button type="button" onClick={onNewSession} className="btn-secondary">
          Nuovo ripasso
        </button>
        <Link href="/eserciziari" className="btn-secondary text-center">
          Vai agli eserciziari
        </Link>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-navy/8 bg-white px-4 py-5 text-center">
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate">{label}</p>
      <p
        className={`mt-2 font-display text-3xl tabular-nums ${
          accent ? "text-blue" : "text-navy"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
