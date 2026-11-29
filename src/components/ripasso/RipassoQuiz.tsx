"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { gradeAnswer } from "@/lib/ripasso/engine";
import type { QuizQuestion, QuizSession, StudentAnswer } from "@/lib/ripasso/types";

type Props = {
  session: QuizSession;
  onComplete: (answers: StudentAnswer[]) => void;
  onAbort: () => void;
};

export function RipassoQuiz({ session, onComplete, onAbort }: Props) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [textAnswer, setTextAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [answers, setAnswers] = useState<StudentAnswer[]>([]);
  const [enter, setEnter] = useState(true);
  const answersRef = useRef<StudentAnswer[]>([]);

  const question = session.questions[index] as QuizQuestion | undefined;
  const total = session.questions.length;
  const progress = total === 0 ? 0 : ((index + (revealed ? 1 : 0)) / total) * 100;
  const isMulti = question?.type === "multiple_correct";
  const isTrueFalse = question?.type === "true_false";

  const canCheck = useMemo(() => {
    if (!question) return false;
    if (question.type === "short_numeric") return textAnswer.trim().length > 0;
    return selected.length > 0;
  }, [question, selected, textAnswer]);

  useEffect(() => {
    setEnter(false);
    const id = window.requestAnimationFrame(() => setEnter(true));
    return () => window.cancelAnimationFrame(id);
  }, [index]);

  if (!question) {
    return (
      <div className="mx-auto max-w-xl text-center">
        <p className="text-navy">Nessuna domanda disponibile.</p>
        <button type="button" className="btn-secondary mt-6" onClick={onAbort}>
          Torna indietro
        </button>
      </div>
    );
  }

  function toggleOption(i: number) {
    if (revealed) return;
    if (isMulti) {
      setSelected((prev) =>
        prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i],
      );
      return;
    }
    setSelected([i]);
  }

  function check() {
    if (!question || !canCheck) return;
    const isCorrect = gradeAnswer(question, selected, textAnswer);
    const answer: StudentAnswer = {
      questionId: question.id,
      selectedIndexes: selected,
      textAnswer: textAnswer || undefined,
      isCorrect,
    };
    const nextAnswers = [
      ...answersRef.current.filter((a) => a.questionId !== question.id),
      answer,
    ];
    answersRef.current = nextAnswers;
    setAnswers(nextAnswers);
    setRevealed(true);
  }

  function next() {
    if (index >= total - 1) {
      onComplete(answersRef.current);
      return;
    }
    setIndex((i) => i + 1);
    setSelected([]);
    setTextAnswer("");
    setRevealed(false);
  }

  const lastAnswer = answers.find((a) => a.questionId === question.id);
  const correctLabels =
    question.options
      ?.filter((_, i) => question.correctIndexes.includes(i))
      .join(" · ") ?? question.correctText;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate">
          Domanda {index + 1} di {total}
        </p>
        <button
          type="button"
          onClick={onAbort}
          className="text-xs font-semibold text-slate transition hover:text-navy"
        >
          Esci
        </button>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-navy/10">
        <div
          className="h-full rounded-full bg-blue transition-[width] duration-500 ease-out"
          style={{ width: `${Math.min(100, Math.max(progress, (index / total) * 100))}%` }}
        />
      </div>

      {session.subjectTitle && (
        <p className="mt-4 text-center text-xs font-medium text-slate">
          {session.subjectTitle}
          {session.uploadedFileName ? ` · ${session.uploadedFileName}` : ""}
        </p>
      )}

      <div
        className={`ripasso-qcard mt-6 rounded-[1.5rem] border border-navy/8 bg-white p-5 shadow-[0_16px_48px_rgba(16,27,54,0.07)] sm:p-8 ${
          enter ? "ripasso-enter" : "opacity-0"
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-navy/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-navy">
            {question.topicTitle}
          </span>
          <span className="rounded-full bg-blue/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-blue">
            {labelForType(question.type)}
          </span>
          {isMulti && (
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate">
              Più risposte possibili
            </span>
          )}
        </div>

        <h2 className="mt-5 font-display text-[1.35rem] leading-snug text-navy sm:text-[1.75rem]">
          {question.prompt}
        </h2>

        {question.type === "short_numeric" ? (
          <input
            type="text"
            value={textAnswer}
            disabled={revealed}
            onChange={(e) => setTextAnswer(e.target.value)}
            placeholder="Scrivi la risposta breve"
            className="mt-7 w-full rounded-2xl border border-navy/10 bg-ivory px-5 py-4 text-base text-navy outline-none transition focus:border-blue/40 focus:ring-4 focus:ring-blue/10 disabled:bg-navy/[0.03]"
          />
        ) : isTrueFalse ? (
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            {question.options?.map((opt, i) => (
              <OptionButton
                key={opt}
                label={opt}
                large
                selected={selected.includes(i)}
                revealed={revealed}
                correct={question.correctIndexes.includes(i)}
                onClick={() => toggleOption(i)}
                marker={opt === "Vero" ? "V" : "F"}
              />
            ))}
          </div>
        ) : (
          <ul className="mt-7 space-y-3">
            {question.options?.map((opt, i) => (
              <li key={`${opt}-${i}`}>
                <OptionButton
                  label={opt}
                  selected={selected.includes(i)}
                  revealed={revealed}
                  correct={question.correctIndexes.includes(i)}
                  onClick={() => toggleOption(i)}
                  marker={isMulti ? (selected.includes(i) ? "✓" : "") : String.fromCharCode(65 + i)}
                  checkbox={isMulti}
                />
              </li>
            ))}
          </ul>
        )}

        {revealed && lastAnswer && (
          <div
            className={`ripasso-feedback mt-7 rounded-2xl px-5 py-4 ${
              lastAnswer.isCorrect
                ? "bg-emerald-50 text-emerald-950"
                : "bg-rose-50 text-rose-950"
            }`}
          >
            <p className="font-display text-xl">
              {lastAnswer.isCorrect ? "Corretto ✓" : "Da rivedere"}
            </p>
            {!lastAnswer.isCorrect && correctLabels && (
              <p className="mt-2 text-sm font-semibold">
                Risposta corretta: <span className="font-medium">{correctLabels}</span>
              </p>
            )}
            <p className="mt-2 text-sm leading-relaxed opacity-95">{question.explanation}</p>
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          {!revealed ? (
            <button
              type="button"
              onClick={check}
              disabled={!canCheck}
              className="btn-primary disabled:opacity-40"
            >
              Verifica
            </button>
          ) : (
            <button type="button" onClick={next} className="btn-primary">
              {index >= total - 1 ? "Vedi risultati" : "Continua"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function OptionButton({
  label,
  selected,
  revealed,
  correct,
  onClick,
  marker,
  large,
  checkbox,
}: {
  label: string;
  selected: boolean;
  revealed: boolean;
  correct: boolean;
  onClick: () => void;
  marker: string;
  large?: boolean;
  checkbox?: boolean;
}) {
  let stateClass = "border-navy/10 bg-white hover:border-navy/25 hover:bg-ivory";
  if (revealed) {
    if (correct) stateClass = "border-emerald-500/45 bg-emerald-50";
    else if (selected) stateClass = "border-rose-400/45 bg-rose-50";
    else stateClass = "border-navy/8 bg-navy/[0.02] opacity-65";
  } else if (selected) {
    stateClass = "border-blue/45 bg-blue/[0.07] shadow-[0_10px_28px_rgba(53,99,233,0.12)]";
  }

  return (
    <button
      type="button"
      disabled={revealed}
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-2xl border px-4 text-left transition duration-200 ${
        large ? "min-h-[5.5rem] items-center justify-center py-5 text-center" : "py-3.5"
      } ${stateClass}`}
    >
      {!large && (
        <span
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-[11px] font-bold ${
            selected ? "border-blue bg-blue text-white" : "border-navy/20 text-slate"
          } ${checkbox ? "rounded-md" : ""}`}
        >
          {marker}
        </span>
      )}
      <span
        className={`text-navy ${large ? "font-display text-2xl" : "text-[0.95rem] leading-snug"}`}
      >
        {label}
      </span>
    </button>
  );
}

function labelForType(type: QuizQuestion["type"]) {
  switch (type) {
    case "true_false":
      return "Vero / Falso";
    case "multiple_correct":
      return "Più risposte";
    case "definition":
      return "Definizione";
    case "theorem":
      return "Teorema";
    case "formula":
      return "Formula";
    case "conceptual":
      return "Concettuale";
    case "short_numeric":
      return "Risposta breve";
    default:
      return "Scelta multipla";
  }
}
