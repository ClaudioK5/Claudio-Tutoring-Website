"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { EserciziarioDocumentMeta } from "@/lib/eserciziari-ai/types";
import { DIFFICULTY_LABELS } from "@/lib/eserciziari-ai/types";

type Props = {
  meta: EserciziarioDocumentMeta;
  documentId: string;
  pageCount: number;
  onDownload: () => void;
  onNew: () => void;
  onEdit: () => void;
};

export function EserciziarioResult({
  meta,
  documentId,
  pageCount,
  onDownload,
  onNew,
  onEdit,
}: Props) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/eserciziari-ai/documents/${documentId}?format=pdf&inline=1`,
        );
        if (!res.ok || cancelled) return;
        const blob = await res.blob();
        objectUrl = URL.createObjectURL(blob);
        if (!cancelled) setPreviewUrl(objectUrl);
      } catch {
        /* preview optional */
      }
    })();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [documentId]);

  return (
    <div className="exai-enter mx-auto max-w-4xl py-8">
      <div className="text-center">
        <span className="exai-badge">
          <span className="exai-badge-dot" />
          PDF pronto · Anteprima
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
      </div>

      <div className="exai-card mt-8 overflow-hidden p-2 sm:p-3">
        {previewUrl ? (
          <iframe
            title="Anteprima eserciziario PDF"
            className="h-[70vh] w-full rounded-xl bg-white"
            src={previewUrl}
          />
        ) : (
          <div className="flex h-[40vh] items-center justify-center text-sm text-[var(--ex-muted)]">
            Carico anteprima PDF…
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button type="button" className="exai-btn-primary" onClick={onDownload}>
          Scarica PDF
        </button>
        <button type="button" className="exai-btn-ghost" onClick={onEdit}>
          Modifica impostazioni
        </button>
        <button type="button" className="exai-btn-ghost" onClick={onNew}>
          Nuovo eserciziario
        </button>
      </div>

      <p className="mt-8 text-center text-xs text-[var(--ex-muted)]">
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
