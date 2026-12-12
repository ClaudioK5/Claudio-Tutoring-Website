"use client";

import Link from "next/link";
import { useState } from "react";
import { downloadSchemaPdfFromHtml } from "@/lib/schemi/download-pdf";
import {
  DOC_TYPE_LABELS,
  type SchemaDocType,
  type SchemaDocumentRow,
} from "@/lib/schemi/types";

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

function docTypeLabel(raw: string | null) {
  if (!raw) return "Documento";
  return DOC_TYPE_LABELS[raw as SchemaDocType] ?? raw;
}

export function SchemiHistory({ initial }: { initial: SchemaDocumentRow[] }) {
  const [items, setItems] = useState(initial);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function rename(id: string, current: string) {
    const title = window.prompt("Nuovo titolo", current)?.trim();
    if (!title) return;
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/schemi/documents/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Rinomina non riuscita.");
      }
      setItems((list) => list.map((d) => (d.id === id ? { ...d, title } : d)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore.");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Eliminare questo documento?")) return;
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/schemi/documents/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Eliminazione non riuscita.");
      }
      setItems((list) => list.filter((d) => d.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore.");
    } finally {
      setBusyId(null);
    }
  }

  async function downloadPdf(doc: SchemaDocumentRow) {
    setBusyId(doc.id);
    setError(null);
    try {
      const res = await fetch(`/api/schemi/documents/${doc.id}?format=html`);
      if (!res.ok) throw new Error("Impossibile caricare il documento.");
      const html = await res.text();
      // Same HTML as preview → browser print → Salva come PDF (1:1 layout).
      await downloadSchemaPdfFromHtml({ html, fileName: doc.title });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download non riuscito.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="container-page py-8 sm:py-10">
      <div className="as-panel as-enter overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-5 sm:px-7">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#6EE7B7]">
              I miei Schemi e Formulari
            </p>
            <h2 className="mt-1 font-display text-xl !text-[#f4f7ff] sm:text-2xl">
              Documenti generati
            </h2>
          </div>
          <Link
            href="/schemi-e-formulari"
            className="text-sm font-semibold text-[#6EE7B7] transition hover:text-white"
          >
            Nuovo documento →
          </Link>
        </div>

        {error && (
          <p className="border-b border-rose-400/20 bg-rose-500/10 px-5 py-3 text-sm text-rose-100 sm:px-7">
            {error}
          </p>
        )}

        {items.length === 0 ? (
          <div className="px-5 py-14 text-center sm:px-7">
            <p className="font-display text-2xl !text-[#f4f7ff]">Nessun documento ancora</p>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#a8b4d4]">
              Carica i tuoi appunti e genera un formulario o uno schema personalizzato.
            </p>
            <Link
              href="/schemi-e-formulari"
              className="ripasso-btn-primary mt-7 inline-flex no-underline"
            >
              Crea il primo schema
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.05]">
            {items.map((doc) => (
              <li
                key={doc.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium !text-[#f4f7ff]">{doc.title}</p>
                  <p className="mt-0.5 text-xs text-[#8fa0c4]">
                    {formatDate(doc.createdAt)}
                    {doc.subject ? ` · ${doc.subject}` : ""}
                    {` · ${docTypeLabel(doc.docType)}`}
                    {doc.pageCount ? ` · ${doc.pageCount} pag.` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyId === doc.id}
                    onClick={() => downloadPdf(doc)}
                    className="rounded-full border border-white/12 px-3 py-1.5 text-xs font-semibold text-[#c7d6ff] hover:border-white/25 hover:text-white disabled:opacity-50"
                  >
                    PDF
                  </button>
                  <a
                    href={`/api/schemi/documents/${doc.id}?format=html`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-white/12 px-3 py-1.5 text-xs font-semibold text-[#c7d6ff] no-underline hover:border-white/25 hover:text-white"
                  >
                    Anteprima
                  </a>
                  <button
                    type="button"
                    disabled={busyId === doc.id}
                    onClick={() => rename(doc.id, doc.title)}
                    className="rounded-full border border-white/12 px-3 py-1.5 text-xs font-semibold text-[#c7d6ff] hover:border-white/25 hover:text-white disabled:opacity-50"
                  >
                    Rinomina
                  </button>
                  <button
                    type="button"
                    disabled={busyId === doc.id}
                    onClick={() => remove(doc.id)}
                    className="rounded-full border border-rose-400/25 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:border-rose-300/40 disabled:opacity-50"
                  >
                    Elimina
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
