"use client";

import Link from "next/link";
import type { EserciziarioDocumentMeta } from "@/lib/eserciziari-ai/types";
import { DIFFICULTY_LABELS } from "@/lib/eserciziari-ai/types";

type Props = {
  meta: EserciziarioDocumentMeta;
  documentId: string;
  pageCount: number;
  isPreview: boolean;
  onDownload: () => void;
  onNew: () => void;
  onEdit: () => void;
};

export function EserciziarioResult({
  meta,
  pageCount,
  isPreview,
  onDownload,
  onNew,
  onEdit,
}: Props) {
  return (
    <div className="exai-enter mx-auto max-w-2xl py-10 text-center">
      <span className="exai-badge">
        <span className="exai-badge-dot" />
        PDF pronto
      </span>
      <h2 className="mt-5 font-display text-3xl !text-[var(--ex-text)]">
        {meta.title}
      </h2>
      <p className="mt-3 text-sm text-[var(--ex-muted)]">
        {DIFFICULTY_LABELS[meta.difficulty]} · {meta.exerciseCount} esercizi ·{" "}
        {pageCount} pag. ·{" "}
        {meta.solutionMode === "dettagliate"
          ? "soluzioni dettagliate"
          : "solo risultati"}
      </p>
      {isPreview && (
        <p className="mx-auto mt-3 max-w-md text-xs text-[var(--ex-bright)]">
          Preview gratuita. Con l&apos;accesso studente puoi generare
          eserciziari completi ogni mese.
        </p>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button type="button" className="exai-btn-primary" onClick={onDownload}>
          Scarica PDF
        </button>
        <button
          type="button"
          className="exai-btn-ghost"
          onClick={onEdit}
        >
          Modifica impostazioni
        </button>
        <button type="button" className="exai-btn-ghost" onClick={onNew}>
          Nuovo eserciziario
        </button>
      </div>

      <p className="mt-8 text-xs text-[var(--ex-muted)]">
        Salvato nella tua{" "}
        <Link
          href="/area-studente"
          className="font-semibold text-[var(--ex-bright)] no-underline"
        >
          Area Studente
        </Link>
        . Puoi riscaricarlo quando vuoi.
      </p>
    </div>
  );
}
