"use client";

import { useEffect, useMemo, useState } from "react";
import {
  analyzeSchemiMaterial,
  requestSchemaGeneration,
  stageSchemiMaterial,
} from "@/lib/schemi/client";
import type { SchemaConfig, SchemaDocument } from "@/lib/schemi/types";
import { SchemiConfig } from "./SchemiConfig";
import { SchemiGenerating } from "./SchemiGenerating";
import { SchemiLanding } from "./SchemiLanding";
import { SchemiResult } from "./SchemiResult";

type Step = "landing" | "config" | "generating" | "result";

type Staged = { key: string; fileName: string; contentType: string };

type Quota = { used: number; limit: number; remaining: number };

const defaultConfig: SchemaConfig = {
  subject: "",
  topics: [],
  docType: "formulario",
  depth: "equilibrato",
  pageFormat: "a4-portrait",
  includeDiagrams: false,
  includeExamples: false,
};

export function SchemiApp() {
  const [step, setStep] = useState<Step>("landing");
  const [files, setFiles] = useState<File[]>([]);
  const [staged, setStaged] = useState<Staged[]>([]);
  const [config, setConfig] = useState<SchemaConfig>(defaultConfig);
  const [status, setStatus] = useState("Preparazione…");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [quota, setQuota] = useState<Quota | null>(null);

  const [document, setDocument] = useState<SchemaDocument | null>(null);
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [html, setHtml] = useState<string>("");
  const [pageCount, setPageCount] = useState(1);

  async function refreshQuota() {
    try {
      const res = await fetch("/api/schemi/quota");
      if (!res.ok) return;
      const data = (await res.json()) as Quota;
      setQuota({
        used: data.used,
        limit: data.limit,
        remaining: data.remaining,
      });
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    void refreshQuota();
  }, []);

  const canGenerate = useMemo(() => {
    return (
      files.length > 0 ||
      staged.length > 0 ||
      Boolean(config.subject.trim()) ||
      config.topics.length > 0
    );
  }, [files, staged, config]);

  async function continueFromLanding() {
    setError(null);
    if (files.length === 0) {
      setStep("config");
      return;
    }
    setBusy(true);
    setStatus("Carico il materiale…");
    try {
      // Fast: upload only — no AI analyze round-trip.
      const result = await stageSchemiMaterial({
        files,
        onStatus: setStatus,
      });
      setStaged(result.r2Keys);
      setStep("config");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload non riuscito.");
    } finally {
      setBusy(false);
    }
  }

  async function detectTopics() {
    setError(null);
    setBusy(true);
    try {
      const result = await analyzeSchemiMaterial({
        files: staged.length > 0 ? undefined : files,
        r2Keys: staged.length > 0 ? staged : undefined,
        onStatus: setStatus,
      });
      if (result.r2Keys.length) setStaged(result.r2Keys);
      setConfig((c) => ({
        ...c,
        subject: result.subject || c.subject,
        topics:
          result.topics.length > 0
            ? Array.from(new Set([...result.topics, ...c.topics]))
            : c.topics,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rilevamento non riuscito.");
    } finally {
      setBusy(false);
    }
  }

  async function generate(nextConfig: SchemaConfig) {
    if (quota && quota.remaining <= 0) {
      setError(
        `Hai raggiunto il limite di ${quota.limit} formulari. I documenti già creati restano scaricabili dall'Area Studente.`,
      );
      setStep("config");
      return;
    }
    setConfig(nextConfig);
    setError(null);
    setStep("generating");
    setStatus("Genero il contenuto del documento…");
    try {
      const result = await requestSchemaGeneration({
        files: staged.length > 0 ? undefined : files,
        r2Keys: staged.length > 0 ? staged : undefined,
        config: nextConfig,
        onStatus: setStatus,
      });
      setDocument(result.document);
      setDocumentId(result.documentId);
      setHtml(result.html);
      setPageCount(result.pageCount);
      setStep("result");
      void refreshQuota();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generazione non riuscita.");
      setStep("config");
      void refreshQuota();
    }
  }

  const quotaLabel =
    quota != null
      ? `Formulari rimanenti: ${quota.remaining} di ${quota.limit} (lifetime)`
      : null;

  return (
    <div className="relative mx-auto max-w-5xl">
      {quotaLabel && step !== "generating" && (
        <p className="mb-4 text-center text-xs font-medium text-[#A6C4BA]">
          {quotaLabel}
        </p>
      )}

      {step === "landing" && (
        <SchemiLanding
          files={files}
          onFilesChange={setFiles}
          onContinue={continueFromLanding}
          continuing={busy}
          status={status}
          error={error}
        />
      )}

      {step === "config" && (
        <SchemiConfig
          config={config}
          fileNames={
            staged.length > 0
              ? staged.map((s) => s.fileName)
              : files.map((f) => f.name)
          }
          canGenerate={canGenerate && (quota == null || quota.remaining > 0)}
          canDetectTopics={files.length > 0 || staged.length > 0}
          detecting={busy}
          error={error}
          onBack={() => {
            setError(null);
            setStep("landing");
          }}
          onDetectTopics={detectTopics}
          onGenerate={generate}
        />
      )}

      {step === "generating" && <SchemiGenerating status={status} />}

      {step === "result" && document && documentId && (
        <SchemiResult
          document={document}
          documentId={documentId}
          html={html}
          pageCount={pageCount}
          onEdit={() => setStep("config")}
          onNew={() => {
            setFiles([]);
            setStaged([]);
            setDocument(null);
            setDocumentId(null);
            setHtml("");
            setConfig(defaultConfig);
            setError(null);
            setStep("landing");
          }}
          onRegenerate={(partial) => generate({ ...config, ...partial })}
        />
      )}
    </div>
  );
}
