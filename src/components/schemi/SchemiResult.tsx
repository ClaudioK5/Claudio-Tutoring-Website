"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { downloadSchemaPdfDirect } from "@/lib/schemi/download-pdf";
import type { SchemaDepth, SchemaDocument } from "@/lib/schemi/types";
import { DEPTH_LABELS, DOC_TYPE_LABELS } from "@/lib/schemi/types";

type Props = {
  document: SchemaDocument;
  documentId: string;
  html: string;
  pageCount: number;
  onEdit: () => void;
  onNew: () => void;
  onRegenerate: (partial: { depth: SchemaDepth }) => void;
};

export function SchemiResult({
  document,
  documentId,
  pageCount,
  onEdit,
  onNew,
  onRegenerate,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const date = new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(document.generatedAt));

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/schemi/documents/${documentId}?format=pdf&inline=1`,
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

  async function handleDownloadPdf() {
    setActionError(null);
    setBusy(true);
    try {
      await downloadSchemaPdfDirect({
        documentId,
        fileName: document.title,
      });
    } catch (err) {
      console.error("[schemi/download]", err);
      setActionError(
        err instanceof Error
          ? err.message
          : "Download PDF non riuscito. Riprova.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="schemi-enter">
      <div className="text-center">
        <span className="schemi-badge">Formulario pronto</span>
        <h2 className="mt-4 font-display text-3xl !text-[#F1F5F3] sm:text-4xl">
          {document.title}
        </h2>
        <p className="mt-3 text-sm text-[#A6C4BA]">
          {document.subject} · {DOC_TYPE_LABELS[document.docType]} ·{" "}
          {DEPTH_LABELS[document.depth]} · {pageCount} pag. · {date}
        </p>
        {document.topics.length > 0 && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {document.topics.slice(0, 8).map((t) => (
              <span key={t} className="schemi-chip">
                {t}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="schemi-card mt-8 overflow-hidden p-2 sm:p-3">
        {previewUrl ? (
          <iframe
            title="Anteprima PDF"
            className="h-[70vh] w-full rounded-xl bg-white"
            src={previewUrl}
          />
        ) : (
          <div className="flex h-[40vh] items-center justify-center text-sm text-[#A6C4BA]">
            Carico anteprima PDF…
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          className="schemi-btn-primary"
          disabled={busy}
          onClick={handleDownloadPdf}
        >
          {busy ? "Download…" : "Scarica PDF"}
        </button>
        <button type="button" className="schemi-btn-secondary" onClick={onEdit}>
          Modifica impostazioni
        </button>
        <button
          type="button"
          className="schemi-btn-secondary"
          onClick={() =>
            onRegenerate({
              depth: document.depth === "compatto" ? "dettagliato" : "compatto",
            })
          }
        >
          Genera una nuova versione
        </button>
      </div>

      <p className="mx-auto mt-4 max-w-xl text-center text-xs leading-relaxed text-[#A6C4BA]">
        PDF generato direttamente da OpenAI (max 2 pagine), stile ClaudioTutoring.
      </p>

      {actionError && (
        <p className="mx-auto mt-3 max-w-lg text-center text-sm text-rose-200">
          {actionError}
        </p>
      )}

      <p className="mt-5 text-center text-xs text-[#A6C4BA]">
        Salvato nella tua Area Studente.{" "}
        <Link
          href="/area-studente"
          className="font-semibold text-[#6EE7B7] no-underline"
        >
          Apri Area Studente
        </Link>
      </p>

      <div className="mt-8 flex justify-center">
        <button
          type="button"
          className="text-sm text-[#A6C4BA] hover:text-[#6EE7B7]"
          onClick={onNew}
        >
          Crea un altro documento
        </button>
      </div>
    </div>
  );
}
