"use client";

import Link from "next/link";
import type { EserciziarioDocumentRow } from "@/lib/eserciziari-ai/types";
import { DIFFICULTY_LABELS } from "@/lib/eserciziari-ai/types";
import type { EserciziarioDifficulty } from "@/lib/eserciziari-ai/types";

type Props = { initial: EserciziarioDocumentRow[] };

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("it-IT", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function difficultyLabel(d: string | null) {
  if (!d) return "—";
  return DIFFICULTY_LABELS[d as EserciziarioDifficulty] || d;
}

export function EserciziarioAiHistory({ initial }: Props) {
  if (initial.length === 0) {
    return (
      <section className="container-page py-6 sm:py-8">
        <div className="as-panel as-enter overflow-hidden px-5 py-6 sm:px-7">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#FCD34D]">
            Eserciziari AI
          </p>
          <h2 className="mt-1 font-display text-xl !text-[#f4f7ff]">
            Nessun eserciziario ancora
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[#8fa0c4]">
            Genera esercizi personalizzati sul tuo argomento, con soluzioni e PDF
            stampabile.
          </p>
          <Link
            href="/crea-eserciziario"
            className="mt-4 inline-flex text-sm font-semibold text-[#FBBF24] hover:underline"
          >
            Crea il tuo eserciziario →
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="container-page py-6 sm:py-8">
      <div className="as-panel as-enter overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-5 sm:px-7">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#FCD34D]">
              Libreria
            </p>
            <h2 className="mt-1 font-display text-xl !text-[#f4f7ff] sm:text-2xl">
              I miei eserciziari AI
            </h2>
          </div>
          <Link
            href="/crea-eserciziario"
            className="text-sm font-semibold text-[#FBBF24] hover:underline"
          >
            Nuovo →
          </Link>
        </div>
        <ul className="divide-y divide-white/[0.06]">
          {initial.map((doc) => (
            <li
              key={doc.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-7"
            >
              <div className="min-w-0 text-left">
                <p className="truncate font-semibold text-[#f4f7ff]">{doc.title}</p>
                <p className="mt-1 text-xs text-[#8fa0c4]">
                  {doc.subject || "—"}
                  {doc.topic ? ` · ${doc.topic}` : ""} ·{" "}
                  {difficultyLabel(doc.difficulty)} ·{" "}
                  {doc.exerciseCount ?? "—"} esercizi · {formatDate(doc.createdAt)}
                </p>
              </div>
              {doc.pdfKey ? (
                <a
                  href={`/api/eserciziari-ai/documents/${doc.id}?format=pdf`}
                  className="shrink-0 rounded-full bg-[#D97706] px-4 py-2 text-sm font-semibold text-white"
                >
                  Scarica PDF
                </a>
              ) : (
                <span className="text-xs text-[#8fa0c4]">PDF non disponibile</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
