"use client";

import { useEffect, useMemo, useState } from "react";
import {
  downloadEserciziarioPdf,
  requestEserciziarioGeneration,
  stageEserciziarioMaterial,
} from "@/lib/eserciziari-ai/client";
import type {
  EserciziarioConfig,
  EserciziarioDocumentMeta,
} from "@/lib/eserciziari-ai/types";
import { EserciziarioForm } from "./EserciziarioForm";
import { EserciziarioGenerating } from "./EserciziarioGenerating";
import { EserciziarioLanding } from "./EserciziarioLanding";
import { EserciziarioResult } from "./EserciziarioResult";

type Step = "landing" | "form" | "generating" | "result";
type Staged = { key: string; fileName: string; contentType: string };
type Quota = {
  isStudent: boolean;
  remaining: number | null;
  limit: number | null;
  previewAvailable: boolean;
  previewExercises: number;
};

const defaultConfig: EserciziarioConfig = {
  subject: "Analisi Matematica 1",
  topic: "",
  difficulty: "esame",
  exerciseCount: 10,
  solutionMode: "dettagliate",
};

export function EserciziarioApp() {
  const [step, setStep] = useState<Step>("landing");
  const [files, setFiles] = useState<File[]>([]);
  const [staged, setStaged] = useState<Staged[]>([]);
  const [config, setConfig] = useState<EserciziarioConfig>(defaultConfig);
  const [status, setStatus] = useState("Preparazione…");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [quota, setQuota] = useState<Quota | null>(null);
  const [meta, setMeta] = useState<EserciziarioDocumentMeta | null>(null);
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState(1);
  const [isPreview, setIsPreview] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/eserciziari-ai/quota");
        if (!res.ok) return;
        const data = (await res.json()) as Quota;
        setQuota(data);
      } catch {
        /* ignore */
      }
    })();
  }, []);

  const canGenerate = useMemo(() => {
    if (!config.topic.trim()) return false;
    if (!quota) return true;
    if (quota.isStudent) return (quota.remaining ?? 0) > 0;
    return quota.previewAvailable;
  }, [config.topic, quota]);

  async function continueFromLanding() {
    setError(null);
    if (files.length === 0) {
      setStep("form");
      return;
    }
    setBusy(true);
    setStatus("Carico il materiale…");
    try {
      const result = await stageEserciziarioMaterial({
        files,
        onStatus: setStatus,
      });
      setStaged(result.r2Keys);
      setStep("form");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload non riuscito.");
    } finally {
      setBusy(false);
    }
  }

  async function generate(next: EserciziarioConfig) {
    setConfig(next);
    setError(null);
    setStep("generating");
    setStatus("Avvio generazione…");
    try {
      const result = await requestEserciziarioGeneration({
        files: staged.length > 0 ? undefined : files,
        r2Keys: staged.length > 0 ? staged : undefined,
        config: next,
        onStatus: setStatus,
      });
      setMeta(result.meta);
      setDocumentId(result.documentId);
      setPageCount(result.pageCount);
      setIsPreview(result.isPreview);
      setStep("result");
      // refresh quota
      try {
        const res = await fetch("/api/eserciziari-ai/quota");
        if (res.ok) setQuota((await res.json()) as Quota);
      } catch {
        /* ignore */
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generazione non riuscita.");
      setStep("form");
    }
  }

  return (
    <div className="relative mx-auto max-w-5xl">
      {quota && step !== "generating" && (
        <p className="mb-4 text-center text-xs font-medium text-[var(--ex-muted)]">
          {quota.isStudent
            ? `Crediti questo mese: ${quota.remaining ?? 0} di ${quota.limit ?? 0}`
            : quota.previewAvailable
              ? `Preview gratuita disponibile (${quota.previewExercises} esercizi)`
              : "Preview gratuita già utilizzata"}
        </p>
      )}

      {step === "landing" && (
        <EserciziarioLanding
          files={files}
          onFilesChange={setFiles}
          onContinue={continueFromLanding}
          continuing={busy}
          status={status}
          error={error}
        />
      )}

      {step === "form" && (
        <EserciziarioForm
          config={config}
          fileNames={
            staged.length > 0
              ? staged.map((s) => s.fileName)
              : files.map((f) => f.name)
          }
          canGenerate={canGenerate}
          error={error}
          isPreviewForced={Boolean(quota && !quota.isStudent)}
          onBack={() => {
            setError(null);
            setStep("landing");
          }}
          onGenerate={generate}
        />
      )}

      {step === "generating" && <EserciziarioGenerating status={status} />}

      {step === "result" && meta && documentId && (
        <EserciziarioResult
          meta={meta}
          documentId={documentId}
          pageCount={pageCount}
          isPreview={isPreview}
          onDownload={() => downloadEserciziarioPdf(documentId, meta.title)}
          onNew={() => {
            setFiles([]);
            setStaged([]);
            setMeta(null);
            setDocumentId(null);
            setConfig(defaultConfig);
            setError(null);
            setStep("landing");
          }}
          onEdit={() => setStep("form")}
        />
      )}
    </div>
  );
}
