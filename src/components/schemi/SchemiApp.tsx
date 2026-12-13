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

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [step]);
  const [files, setFiles] = useState<File[]>([]);
  const [staged, setStaged] = useState<Staged[]>([]);
  const [config, setConfig] = useState<SchemaConfig>(defaultConfig);
  const [status, setStatus] = useState("Preparazione…");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const [document, setDocument] = useState<SchemaDocument | null>(null);
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [html, setHtml] = useState<string>("");
  const [pageCount, setPageCount] = useState(1);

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
    setUploadProgress(0);
    setStatus("Carico il materiale…");
    try {
      const result = await stageSchemiMaterial({
        files,
        onStatus: setStatus,
        onProgress: setUploadProgress,
      });
      setUploadProgress(100);
      setStaged(result.r2Keys);
      setStep("config");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload non riuscito.");
    } finally {
      setBusy(false);
      setUploadProgress(null);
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generazione non riuscita.");
      setStep("config");
    }
  }

  return (
    <div className="relative mx-auto max-w-5xl">
      {step === "landing" && (
        <SchemiLanding
          files={files}
          onFilesChange={setFiles}
          onContinue={continueFromLanding}
          continuing={busy}
          status={status}
          uploadProgress={uploadProgress}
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
          canGenerate={canGenerate}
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
