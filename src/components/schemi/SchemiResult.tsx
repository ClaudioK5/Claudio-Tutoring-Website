"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  downloadSchemaPdfFromHtml,
  printSchemaPreviewIframe,
} from "@/lib/schemi/download-pdf";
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
  html,
  pageCount,
  onEdit,
  onNew,
  onRegenerate,
}: Props) {
  const srcDoc = useMemo(() => html, [html]);
  const previewRef = useRef<HTMLIFrameElement>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const date = new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(document.generatedAt));

  async function handleDownloadPdf() {
    setActionError(null);
    setBusy(true);
    try {
      // Prefer printing the live preview iframe → identical layout.
      try {
        printSchemaPreviewIframe(previewRef.current);
        return;
      } catch {
        // Fallback: open the same HTML in a new tab and print.
        await downloadSchemaPdfFromHtml({
          html,
          fileName: document.title,
        });
      }
    } catch (err) {
      console.error("[schemi/download]", err);
      setActionError(
        err instanceof Error
          ? err.message
          : "Impossibile aprire la stampa PDF. Riprova.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function openPrint() {
    setActionError(null);
    try {
      printSchemaPreviewIframe(previewRef.current);
    } catch {
      const w = window.open(
        `/api/schemi/documents/${documentId}?format=html`,
        "_blank",
      );
      if (!w) {
        setActionError("Popup bloccato dal browser.");
        return;
      }
      const timer = window.setInterval(() => {
        try {
          if (w.document.readyState === "complete") {
            window.clearInterval(timer);
            w.focus();
            w.print();
          }
        } catch {
          /* wait */
        }
      }, 400);
    }
  }

  return (
    <div className="schemi-enter">
      <div className="text-center">
        <span className="schemi-badge">Documento pronto</span>
        <h2 className="mt-4 font-display text-3xl !text-[#F1F5F3] sm:text-4xl">
          {document.title}
        </h2>
        <p className="mt-3 text-sm text-[#A6C4BA]">
          {document.subject} · {DOC_TYPE_LABELS[document.docType]} ·{" "}
          {DEPTH_LABELS[document.depth]} · ~{pageCount} pag. · {date}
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
        <iframe
          ref={previewRef}
          title="Anteprima documento"
          className="h-[70vh] w-full rounded-xl bg-white"
          srcDoc={srcDoc}
        />
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          className="schemi-btn-primary"
          disabled={busy}
          onClick={handleDownloadPdf}
        >
          {busy ? "Apro la stampa…" : "Scarica PDF"}
        </button>
        <button type="button" className="schemi-btn-secondary" onClick={openPrint}>
          Stampa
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
        In stampa scegli <strong className="text-[#6EE7B7]">Salva come PDF</strong> —
        il file sarà identico all&apos;anteprima (colonne, box e formule).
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
