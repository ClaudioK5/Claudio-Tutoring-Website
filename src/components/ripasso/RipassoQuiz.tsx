"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { gradeAnswer } from "@/lib/ripasso/engine";
import type { QuizQuestion, QuizSession, StudentAnswer } from "@/lib/ripasso/types";
import { MathText } from "./MathText";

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
  const [hintOpen, setHintOpen] = useState(false);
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
    setHintOpen(false);
    const id = window.requestAnimationFrame(() => setEnter(true));
    return () => window.cancelAnimationFrame(id);
  }, [index]);

  if (!question) {
    return (
      <div className="mx-auto max-w-xl text-center">
        <p className="text-[var(--rp-text)]">Nessuna domanda disponibile.</p>
        <button type="button" className="ripasso-btn-secondary mt-6" onClick={onAbort}>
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
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--rp-muted)]">
          Domanda {index + 1} di {total}
        </p>
        <button
          type="button"
          onClick={onAbort}
          className="text-xs font-semibold text-[var(--rp-muted)] transition hover:text-[var(--rp-text)]"
        >
          Esci
        </button>
      </div>

      <div className="ripasso-progress mt-3">
        <span style={{ width: `${Math.min(100, Math.max(progress, (index / total) * 100))}%` }} />
      </div>

      <div
        className={`ripasso-glass mt-6 p-5 sm:p-8 ${enter ? "ripasso-enter" : "opacity-0"}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-[rgba(79,124,255,0.35)] bg-[rgba(79,124,255,0.12)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#c7d6ff]">
            {question.topicTitle}
          </span>
          <span className="rounded-full border border-[rgba(139,92,246,0.3)] bg-[rgba(139,92,246,0.12)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#ddd6fe]">
            {labelForType(question.type)}
          </span>
        </div>

        <h2 className="mt-5 font-display text-[1.35rem] leading-snug !text-[#f4f7ff] sm:text-[1.75rem]">
          <MathText text={question.prompt} />
        </h2>

        {isMulti && (
          <p className="mt-3 text-sm font-medium text-[var(--rp-cyan)]">
            Seleziona tutte le risposte corrette
          </p>
        )}

        {(question.type === "formula" || question.type === "theorem") && (
          <div className="mt-5 rounded-2xl border border-[rgba(34,211,238,0.2)] bg-[rgba(34,211,238,0.06)] px-4 py-3 text-sm text-[#a5f3fc]">
            Focus: {question.type === "formula" ? "interpretazione della formula" : "ipotesi e tesi del teorema"}
          </div>
        )}

        {question.type === "short_numeric" ? (
          <input
            type="text"
            value={textAnswer}
            disabled={revealed}
            onChange={(e) => setTextAnswer(e.target.value)}
            placeholder="Scrivi la risposta breve"
            className="mt-7 w-full rounded-2xl border border-[rgba(148,163,255,0.2)] bg-[rgba(0,0,0,0.25)] px-5 py-4 text-base text-[var(--rp-text)] outline-none transition focus:border-[rgba(79,124,255,0.55)] focus:ring-4 focus:ring-[rgba(79,124,255,0.15)] disabled:opacity-60"
          />
        ) : isTrueFalse ? (
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            {question.options?.map((opt, i) => (
              <AnswerOption
                key={opt}
                label={opt}
                large
                selected={selected.includes(i)}
                revealed={revealed}
                correct={question.correctIndexes.includes(i)}
                onClick={() => toggleOption(i)}
                marker={opt.toLowerCase().startsWith("v") ? "V" : "F"}
              />
            ))}
          </div>
        ) : (
          <ul className="mt-7 space-y-3">
            {question.options?.map((opt, i) => (
              <li key={`${opt}-${i}`}>
                <AnswerOption
                  label={opt}
                  selected={selected.includes(i)}
                  revealed={revealed}
                  correct={question.correctIndexes.includes(i)}
                  onClick={() => toggleOption(i)}
                  marker={
                    isMulti
                      ? selected.includes(i)
                        ? "✓"
                        : ""
                      : String.fromCharCode(65 + i)
                  }
                  checkbox={isMulti}
                />
              </li>
            ))}
          </ul>
        )}

        {/* Hint placeholder (collapsed) */}
        <div className="mt-5">
          <button
            type="button"
            onClick={() => setHintOpen((v) => !v)}
            className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--rp-muted)] hover:text-[var(--rp-cyan)]"
          >
            {hintOpen ? "Nascondi suggerimento" : "Suggerimento"}
          </button>
          {hintOpen && (
            <p className="mt-2 rounded-xl border border-[rgba(148,163,255,0.14)] bg-[rgba(255,255,255,0.03)] px-4 py-3 text-sm text-[var(--rp-muted)]">
              Rileggi definizioni e ipotesi nel materiale caricato prima di rispondere. (Presto:
              suggerimenti mirati sull&apos;argomento.)
            </p>
          )}
        </div>

        {revealed && lastAnswer && (
          <div
            className={`ripasso-feedback mt-7 rounded-2xl px-5 py-4 ${
              lastAnswer.isCorrect
                ? "border border-[rgba(52,211,153,0.35)] bg-[rgba(52,211,153,0.1)]"
                : "border border-[rgba(244,63,122,0.35)] bg-[rgba(244,63,122,0.1)]"
            }`}
          >
            <p
              className={`font-display text-xl ${
                lastAnswer.isCorrect ? "text-[var(--rp-emerald)]" : "text-[var(--rp-rose)]"
              }`}
            >
              {lastAnswer.isCorrect ? "Corretto ✓" : "Da rivedere"}
            </p>
            {!lastAnswer.isCorrect && correctLabels && (
              <p className="mt-2 text-sm font-semibold !text-[#f4f7ff]">
                Risposta corretta:{" "}
                <span className="font-medium text-[#fecdd3]">
                  <MathText text={correctLabels} />
                </span>
              </p>
            )}
            <div className="mt-2 text-sm leading-relaxed text-[#c5d0ea]">
              <MathText text={question.explanation} as="div" />
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          {!revealed ? (
            <button
              type="button"
              onClick={check}
              disabled={!canCheck}
              className="ripasso-btn-primary disabled:opacity-40"
            >
              Verifica
            </button>
          ) : (
            <button type="button" onClick={next} className="ripasso-btn-primary">
              {index >= total - 1 ? "Vedi risultati" : "Continua"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function AnswerOption({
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
  let state = "ripasso-answer";
  if (revealed) {
    if (correct) state += " is-correct";
    else if (selected) state += " is-wrong";
  } else if (selected) {
    state += " is-selected";
  }

  return (
    <button
      type="button"
      disabled={revealed}
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-2xl px-4 text-left ${
        large ? "min-h-[5.5rem] items-center justify-center py-5 text-center" : "py-3.5"
      } ${state}`}
    >
      {!large && (
        <span
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center border text-[11px] font-bold ${
            checkbox ? "rounded-md" : "rounded-lg"
          } ${
            selected
              ? "border-[var(--rp-blue)] bg-[var(--rp-blue)] text-white"
              : "border-[rgba(148,163,255,0.3)] text-[var(--rp-muted)]"
          }`}
        >
          {marker}
        </span>
      )}
      <span
        className={`!text-[#f4f7ff] ${
          large ? "font-display text-2xl" : "text-[0.95rem] leading-snug"
        }`}
      >
        <MathText text={label} />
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
