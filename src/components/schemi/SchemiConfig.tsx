"use client";

import { useState } from "react";
import type {
  SchemaConfig,
  SchemaDepth,
  SchemaDocType,
  SchemaPageFormat,
} from "@/lib/schemi/types";

type Props = {
  config: SchemaConfig;
  fileNames: string[];
  canGenerate: boolean;
  canDetectTopics: boolean;
  detecting: boolean;
  error: string | null;
  onBack: () => void;
  onDetectTopics: () => void;
  onGenerate: (config: SchemaConfig) => void;
};

const DOC_TYPES: {
  id: SchemaDocType;
  title: string;
  body: string;
}[] = [
  {
    id: "formulario",
    title: "Formulario",
    body: "Formule, relazioni, costanti, unità e condizioni di applicabilità.",
  },
  {
    id: "schema",
    title: "Schema teorico",
    body: "Definizioni, teoremi, concetti e relazioni essenziali.",
  },
  {
    id: "riassunto",
    title: "Riassunto",
    body: "Sintesi strutturata e concisa del materiale caricato.",
  },
  {
    id: "completo",
    title: "Completo",
    body: "Formule, teoria, tabelle e spiegazioni essenziali insieme.",
  },
];

const DEPTHS: { id: SchemaDepth; label: string; hint: string }[] = [
  {
    id: "compatto",
    label: "Essenziale",
    hint: "Formule chiave di ogni macro-argomento",
  },
  {
    id: "equilibrato",
    label: "Equilibrato",
    hint: "Fondamentali + casi particolari + condizioni",
  },
  {
    id: "dettagliato",
    label: "Completo",
    hint: "Approfondito: derivate, tabelle, osservazioni",
  },
];

export function SchemiConfig({
  config,
  fileNames,
  canGenerate,
  canDetectTopics,
  detecting,
  error,
  onBack,
  onDetectTopics,
  onGenerate,
}: Props) {
  const [draft, setDraft] = useState<SchemaConfig>(config);
  const [topicInput, setTopicInput] = useState("");

  function toggleTopic(topic: string) {
    setDraft((c) => ({
      ...c,
      topics: c.topics.includes(topic)
        ? c.topics.filter((t) => t !== topic)
        : [...c.topics, topic],
    }));
  }

  function addTopic() {
    const t = topicInput.trim();
    if (!t) return;
    setDraft((c) => ({
      ...c,
      topics: c.topics.includes(t) ? c.topics : [...c.topics, t],
    }));
    setTopicInput("");
  }

  return (
    <div className="schemi-enter mx-auto max-w-3xl">
      <button
        type="button"
        onClick={onBack}
        className="text-sm font-medium text-[#A6C4BA] transition hover:text-[#6EE7B7]"
      >
        ← Indietro
      </button>

      <h2 className="mt-4 font-display text-3xl !text-[#F1F5F3]">
        Configura il documento
      </h2>
      <p className="mt-2 text-sm text-[#A6C4BA]">
        {fileNames.length > 0
          ? `Materiale: ${fileNames.join(", ")}`
          : "Nessun file — genereremo dagli argomenti indicati."}
      </p>

      <label className="mt-8 block">
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6EE7B7]">
          Materia
        </span>
        <input
          className="schemi-input mt-2"
          value={draft.subject}
          onChange={(e) => setDraft((c) => ({ ...c, subject: e.target.value }))}
          placeholder="Es. Analisi Matematica 1"
        />
      </label>

      <div className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6EE7B7]">
            Argomenti da includere
          </p>
          {canDetectTopics && (
            <button
              type="button"
              className="text-xs font-semibold text-[#6EE7B7] hover:underline disabled:opacity-50"
              disabled={detecting}
              onClick={onDetectTopics}
            >
              {detecting ? "Rilevamento…" : "Rileva dal materiale"}
            </button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {draft.topics.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => toggleTopic(topic)}
              className="schemi-chip schemi-chip-on"
            >
              {topic} ×
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <input
            className="schemi-input flex-1"
            value={topicInput}
            onChange={(e) => setTopicInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addTopic();
              }
            }}
            placeholder="Aggiungi un argomento"
          />
          <button type="button" className="schemi-btn-secondary !px-4" onClick={addTopic}>
            Aggiungi
          </button>
        </div>
      </div>

      <div className="mt-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6EE7B7]">
          Tipologia di documento
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {DOC_TYPES.map((type) => {
            const selected = draft.docType === type.id;
            return (
              <button
                key={type.id}
                type="button"
                onClick={() => setDraft((c) => ({ ...c, docType: type.id }))}
                className={`schemi-card px-4 py-4 text-left transition ${
                  selected ? "schemi-card-selected" : ""
                }`}
              >
                <p className="text-sm font-semibold text-[#F1F5F3]">{type.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#A6C4BA]">{type.body}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6EE7B7]">
          Livello di approfondimento
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {DEPTHS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDraft((c) => ({ ...c, depth: d.id }))}
              className={`schemi-chip ${draft.depth === d.id ? "schemi-chip-on" : ""}`}
              title={d.hint}
            >
              {d.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-[#A6C4BA]">
          {DEPTHS.find((d) => d.id === draft.depth)?.hint}
          . La modalità cambia la profondità, non i capitoli analizzati.
        </p>
      </div>

      <div className="mt-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6EE7B7]">
          Formato di stampa
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(
            [
              { id: "a4-portrait", label: "A4 verticale" },
              { id: "a4-landscape", label: "A4 orizzontale" },
            ] as { id: SchemaPageFormat; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setDraft((c) => ({ ...c, pageFormat: f.id }))}
              className={`schemi-chip ${draft.pageFormat === f.id ? "schemi-chip-on" : ""}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 space-y-3">
        <label className="schemi-card flex cursor-pointer items-center gap-3 px-4 py-3">
          <input
            type="checkbox"
            checked={draft.includeDiagrams}
            onChange={(e) =>
              setDraft((c) => ({ ...c, includeDiagrams: e.target.checked }))
            }
            className="h-4 w-4 accent-[#087F5B]"
          />
          <span className="text-sm text-[#F1F5F3]">Includi grafici e schemi visivi</span>
        </label>
        <label className="schemi-card flex cursor-pointer items-center gap-3 px-4 py-3">
          <input
            type="checkbox"
            checked={draft.includeExamples}
            onChange={(e) =>
              setDraft((c) => ({ ...c, includeExamples: e.target.checked }))
            }
            className="h-4 w-4 accent-[#087F5B]"
          />
          <span className="text-sm text-[#F1F5F3]">Includi brevi esempi applicativi</span>
        </label>
      </div>

      {error && (
        <p className="mt-6 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
          {error}
        </p>
      )}

      <div className="mt-8 flex justify-center">
        <button
          type="button"
          className="schemi-btn-primary"
          disabled={!canGenerate}
          onClick={() => onGenerate(draft)}
        >
          Genera il tuo PDF
        </button>
      </div>
    </div>
  );
}
