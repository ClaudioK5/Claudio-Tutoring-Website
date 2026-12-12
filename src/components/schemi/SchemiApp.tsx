"use client";

import { useMemo, useState } from "react";
import {
  analyzeSchemiMaterial,
  requestSchemaGeneration,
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
  includeDiagrams: true,
  includeExamples: false,
};

export function SchemiApp() {
  const [step, setStep] = useState<Step>("landing");
  const [files, setFiles] = useState<File[]>([]);
  const [staged, setStaged] = useState<Staged[]>([]);
  const [config, setConfig] = useState<SchemaConfig>(defaultConfig);
  const [status, setStatus] = useState("Preparazione…");
  const [error, setError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const [document, setDocument] = useState<SchemaDocument | null>(null);
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [html, setHtml] = useState<string>("");
  const [pageCount, setPageCount] = useState(1);
  const [pdfAvailable, setPdfAvailable] = useState(false);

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
    setAnalyzing(true);
    setStatus("Carico e analizzo il materiale…");
    try {
      const result = await analyzeSchemiMaterial({
        files,
        onStatus: setStatus,
      });
      setStaged(result.r2Keys);
      setConfig((c) => ({
        ...c,
        subject: result.subject || c.subject,
        topics:
          result.topics.length > 0
            ? Array.from(new Set([...result.topics, ...c.topics]))
            : c.topics,
      }));
      setStep("config");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analisi non riuscita.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function generate(nextConfig: SchemaConfig) {
    setConfig(nextConfig);
    setError(null);
    setStep("generating");
    setStatus("Analisi del materiale…");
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
      setPdfAvailable(result.pdfAvailable);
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
          continuing={analyzing}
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
          canGenerate={canGenerate}
          error={error}
          onBack={() => {
            setError(null);
            setStep("landing");
          }}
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
          pdfAvailable={pdfAvailable}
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
