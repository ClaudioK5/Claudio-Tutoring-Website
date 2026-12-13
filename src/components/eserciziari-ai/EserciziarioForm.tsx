"use client";

import { useState } from "react";
import type {
  EserciziarioConfig,
  EserciziarioDifficulty,
  EserciziarioExerciseCount,
  EserciziarioSolutionMode,
} from "@/lib/eserciziari-ai/types";
import {
  DIFFICULTY_LABELS,
  ESERCIZIARIO_SUBJECTS,
} from "@/lib/eserciziari-ai/types";

type Props = {
  config: EserciziarioConfig;
  fileNames: string[];
  canGenerate: boolean;
  error: string | null;
  isPreviewForced: boolean;
  onBack: () => void;
  onGenerate: (config: EserciziarioConfig) => void;
};

const DIFFICULTIES: {
  id: EserciziarioDifficulty;
  desc: string;
  icon: string;
}[] = [
  { id: "base", desc: "Consolida le conoscenze fondamentali.", icon: "1" },
  {
    id: "esame",
    desc: "Preparati agli esercizi universitari.",
    icon: "★",
  },
  { id: "difficile", desc: "Affronta problemi più avanzati.", icon: "↑" },
  {
    id: "crescente",
    desc: "Parti dalle basi e aumenta progressivamente.",
    icon: "↗",
  },
];

const COUNTS: EserciziarioExerciseCount[] = [5, 10, 15];

export function EserciziarioForm({
  config,
  fileNames,
  canGenerate,
  error,
  isPreviewForced,
  onBack,
  onGenerate,
}: Props) {
  const [draft, setDraft] = useState<EserciziarioConfig>(config);

  const summaryCount = isPreviewForced ? 3 : draft.exerciseCount;

  return (
    <div className="exai-enter mx-auto max-w-3xl py-6">
      <button
        type="button"
        onClick={onBack}
        className="text-sm font-semibold text-[var(--ex-bright)] hover:underline"
      >
        ← Indietro
      </button>
      <h2 className="mt-4 font-display text-3xl !text-[var(--ex-text)]">
        Configura l&apos;eserciziario
      </h2>
      {fileNames.length > 0 && (
        <p className="mt-2 text-sm text-[var(--ex-muted)]">
          Materiale: {fileNames.join(", ")}
        </p>
      )}

      <div className="mt-8 space-y-7">
        <label className="block">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ex-bright)]">
            Materia
          </span>
          <select
            className="exai-input mt-2 w-full"
            value={draft.subject}
            onChange={(e) =>
              setDraft((d) => ({ ...d, subject: e.target.value }))
            }
          >
            {ESERCIZIARIO_SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ex-bright)]">
            Argomento specifico
          </span>
          <input
            className="exai-input mt-2 w-full"
            value={draft.topic}
            placeholder="Es. Serie di Fourier · Circuiti RC · Moltiplicatori di Lagrange"
            maxLength={120}
            onChange={(e) =>
              setDraft((d) => ({ ...d, topic: e.target.value }))
            }
          />
        </label>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ex-bright)]">
            Difficoltà
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {DIFFICULTIES.map((d) => {
              const on = draft.difficulty === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() =>
                    setDraft((c) => ({ ...c, difficulty: d.id }))
                  }
                  className={`exai-card px-4 py-3 text-left transition ${
                    on ? "exai-card-on" : ""
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--ex-accent)]/20 text-sm font-bold text-[var(--ex-bright)]">
                      {d.icon}
                    </span>
                    <span className="font-semibold text-[var(--ex-text)]">
                      {DIFFICULTY_LABELS[d.id]}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[var(--ex-muted)]">{d.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ex-bright)]">
            Numero di esercizi
          </p>
          {isPreviewForced ? (
            <p className="mt-2 text-sm text-[var(--ex-muted)]">
              Preview gratuita: 3 esercizi con soluzioni.
            </p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {COUNTS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() =>
                    setDraft((d) => ({ ...d, exerciseCount: n }))
                  }
                  className={`exai-pill ${
                    draft.exerciseCount === n ? "exai-pill-on" : ""
                  }`}
                >
                  {n} esercizi
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ex-bright)]">
            Tipologia di soluzioni
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {(
              [
                {
                  id: "dettagliate" as EserciziarioSolutionMode,
                  title: "Soluzioni dettagliate passo per passo",
                  desc: "Calcoli intermedi, spiegazioni e risultato finale.",
                },
                {
                  id: "risultati" as EserciziarioSolutionMode,
                  title: "Solo risultati finali",
                  desc: "Traccia + risposta finale numerata.",
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  setDraft((d) => ({ ...d, solutionMode: opt.id }))
                }
                className={`exai-card px-4 py-3 text-left ${
                  draft.solutionMode === opt.id ? "exai-card-on" : ""
                }`}
              >
                <p className="font-semibold text-[var(--ex-text)]">{opt.title}</p>
                <p className="mt-1 text-xs text-[var(--ex-muted)]">{opt.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="exai-card px-4 py-4 text-sm text-[var(--ex-muted)]">
          <p className="font-semibold text-[var(--ex-text)]">Riepilogo</p>
          <p className="mt-2">
            {draft.subject} · {draft.topic || "—"} ·{" "}
            {DIFFICULTY_LABELS[draft.difficulty]} · {summaryCount} esercizi ·{" "}
            {draft.solutionMode === "dettagliate"
              ? "soluzioni dettagliate"
              : "solo risultati"}
          </p>
        </div>

        {error && <p className="text-sm text-rose-300">{error}</p>}

        <button
          type="button"
          className="exai-btn-primary w-full sm:w-auto"
          disabled={!canGenerate || !draft.topic.trim()}
          onClick={() =>
            onGenerate({
              ...draft,
              exerciseCount: isPreviewForced ? 3 : draft.exerciseCount,
              preview: isPreviewForced,
            })
          }
        >
          Genera il tuo eserciziario
        </button>
      </div>
    </div>
  );
}
