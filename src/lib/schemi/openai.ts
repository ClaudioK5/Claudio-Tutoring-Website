import "server-only";

import { readFileSync } from "fs";
import path from "path";
import OpenAI from "openai";
import type { SchemaConfig, SchemaDocument } from "./types";
import {
  buildSchemiSystemInstructions,
  buildSchemiUserPrompt,
} from "./instructions";
import { validateFormularioPdf } from "./pdf-validate";
import { SCHEMI_MAX_FILE_BYTES } from "./limits";

/** Soft cap for OpenAI direct PDF input (cost/context). */
export const SCHEMI_OPENAI_MAX_FILE_BYTES = 40 * 1024 * 1024;

const DEFAULT_MODELS = [
  "gpt-6.3-astra",
  "gpt-6.2-sol",
  "gpt-6.2-astra",
  "gpt-5.4",
  "gpt-5.2",
  "gpt-4.1",
];

function getApiKey(): string {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) {
    throw new Error(
      "OPENAI_API_KEY non configurata. Aggiungila in .env.local e su Vercel.",
    );
  }
  return key;
}

function getClient() {
  return new OpenAI({ apiKey: getApiKey() });
}

function pickModels(): string[] {
  const preferred = process.env.SCHEMI_OPENAI_MODEL?.trim();
  const list = preferred
    ? [preferred, ...DEFAULT_MODELS.filter((m) => m !== preferred)]
    : DEFAULT_MODELS;
  return list;
}

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function loadTemplateAssets(): { templatePy: Buffer; styleMock: Buffer } {
  const dir = path.join(process.cwd(), "src", "lib", "schemi", "templates");
  const templatePy = readFileSync(path.join(dir, "formulario_template.py"));
  const styleMock = readFileSync(path.join(dir, "style-mock.pdf"));
  return { templatePy, styleMock };
}

export function classifyUpload(file: {
  name: string;
  type: string;
  size: number;
}): { kind: "document" | "image" } {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  if (file.size <= 0) throw new Error("File vuoto.");
  if (file.size > SCHEMI_MAX_FILE_BYTES) {
    throw new Error("File troppo grande (max 100 MB per file).");
  }
  if (file.size > SCHEMI_OPENAI_MAX_FILE_BYTES) {
    throw new Error(
      `File troppo grande per generazione OpenAI (max ${Math.round(SCHEMI_OPENAI_MAX_FILE_BYTES / (1024 * 1024))} MB). Seleziona un capitolo o riduci il PDF.`,
    );
  }
  const isPdf = type === "application/pdf" || name.endsWith(".pdf");
  const isDocx =
    name.endsWith(".docx") ||
    type.includes("wordprocessingml") ||
    type.includes("msword");
  const isImage =
    type.startsWith("image/") || /\.(png|jpe?g|webp)$/i.test(name);

  if (isPdf || isDocx) return { kind: "document" };
  if (isImage) return { kind: "image" };
  throw new Error("Formato non supportato. Usa PDF, DOCX, PNG, JPG o WEBP.");
}

async function uploadBuffer(
  client: OpenAI,
  buffer: Buffer,
  filename: string,
  mime = "application/octet-stream",
) {
  const file = await client.files.create({
    file: await OpenAI.toFile(buffer, filename, { type: mime }),
    purpose: "user_data",
  });
  return file.id;
}

type Citation = { containerId: string; fileId: string; filename: string };

function collectCitations(response: OpenAI.Responses.Response): Citation[] {
  const out: Citation[] = [];
  for (const item of response.output ?? []) {
    if (item.type !== "message") continue;
    for (const part of item.content ?? []) {
      if (part.type !== "output_text") continue;
      for (const ann of part.annotations ?? []) {
        if (ann.type === "container_file_citation") {
          out.push({
            containerId: ann.container_id,
            fileId: ann.file_id,
            filename: ann.filename || "formulario.pdf",
          });
        }
      }
    }
  }
  return out;
}

async function downloadContainerPdf(
  client: OpenAI,
  citation: Citation,
): Promise<Buffer> {
  const content = await client.containers.files.content.retrieve(citation.fileId, {
    container_id: citation.containerId,
  });
  const ab = await content.arrayBuffer();
  return Buffer.from(ab);
}

function pickPdfCitation(citations: Citation[]): Citation | null {
  const pdfs = citations.filter((c) =>
    /\.pdf$/i.test(c.filename) || c.filename.toLowerCase().includes("pdf"),
  );
  return pdfs[0] ?? citations[0] ?? null;
}

export type OpenAiSchemiResult = {
  pdf: Buffer;
  pageCount: number;
  document: SchemaDocument;
  metrics: {
    uploadMs: number;
    modelMs: number;
    downloadMs: number;
    totalMs: number;
    model: string;
    inputTokens?: number;
    outputTokens?: number;
  };
};

/**
 * Generate formulario PDF via OpenAI Responses API + Code Interpreter.
 * Returns validated PDF bytes (1–2 pages).
 */
export async function generateFormularioWithOpenAI(input: {
  config: SchemaConfig;
  files: { buffer: Buffer; fileName: string; contentType: string }[];
  onProgress?: (message: string) => void;
}): Promise<OpenAiSchemiResult> {
  const t0 = Date.now();
  const progress = input.onProgress ?? (() => undefined);
  const client = getClient();
  const { templatePy, styleMock } = loadTemplateAssets();

  progress("Upload su OpenAI…");
  const tUpload = Date.now();
  const sourceIds: string[] = [];
  for (const f of input.files) {
    classifyUpload({
      name: f.fileName,
      type: f.contentType,
      size: f.buffer.byteLength,
    });
    const id = await uploadBuffer(
      client,
      f.buffer,
      f.fileName,
      f.contentType || "application/pdf",
    );
    sourceIds.push(id);
  }
  const templateId = await uploadBuffer(
    client,
    templatePy,
    "formulario_template.py",
    "text/x-python",
  );
  const mockId = await uploadBuffer(
    client,
    styleMock,
    "style-mock.pdf",
    "application/pdf",
  );
  const uploadMs = Date.now() - tUpload;

  const fileIdsForContainer = [...sourceIds, templateId, mockId];

  const inputContent: OpenAI.Responses.ResponseInputContent[] = [
    ...sourceIds.map((file_id) => ({
      type: "input_file" as const,
      file_id,
      detail: "high" as const,
    })),
    {
      type: "input_file" as const,
      file_id: mockId,
      detail: "high" as const,
    },
    {
      type: "input_file" as const,
      file_id: templateId,
    },
    {
      type: "input_text" as const,
      text: buildSchemiUserPrompt(
        input.config,
        input.files.map((f) => f.fileName),
      ),
    },
  ];

  progress("Il modello analizza e genera il PDF…");
  const tModel = Date.now();
  const models = pickModels();
  let response: OpenAI.Responses.Response | null = null;
  let usedModel = models[0]!;
  let lastError: unknown;

  for (const model of models) {
    try {
      usedModel = model;
      response = await client.responses.create({
        model,
        instructions: buildSchemiSystemInstructions(),
        tools: [
          {
            type: "code_interpreter",
            container: {
              type: "auto",
              memory_limit: "4g",
              file_ids: fileIdsForContainer,
            },
          },
        ],
        tool_choice: "required",
        input: [
          {
            type: "message",
            role: "user",
            content: inputContent,
          },
        ],
      });
      break;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[schemi/openai] model failed", model, msg);
      if (/model|not found|invalid|does not exist|404/i.test(msg)) {
        continue;
      }
      throw err;
    }
  }

  if (!response) {
    throw new Error(
      lastError instanceof Error
        ? `OpenAI non disponibile: ${lastError.message}`
        : "Nessun modello OpenAI disponibile per Schemi.",
    );
  }
  const modelMs = Date.now() - tModel;

  progress("Scarico il PDF generato…");
  const tDl = Date.now();
  const citations = collectCitations(response);
  const citation = pickPdfCitation(citations);
  if (!citation) {
    const text = response.output_text?.slice(0, 400) || "";
    throw new Error(
      `OpenAI non ha restituito un file PDF. ${text ? `Dettaglio: ${text}` : "Riprova."}`,
    );
  }

  const pdf = await downloadContainerPdf(client, citation);
  const downloadMs = Date.now() - tDl;

  progress("Verifico il PDF…");
  const validation = await validateFormularioPdf(pdf);
  if (!validation.ok) {
    throw new Error(validation.error || "PDF non valido.");
  }

  const subject =
    input.config.subject.trim() ||
    inferSubjectFromFiles(input.files.map((f) => f.fileName)) ||
    "Formulario";
  const title = `${subject} — Formulario`;

  const document: SchemaDocument = {
    id: uid("schema"),
    title,
    subject,
    docType: input.config.docType,
    depth: input.config.depth,
    pageFormat: input.config.pageFormat,
    topics: input.config.topics,
    includeDiagrams: false,
    includeExamples: false,
    sections: [],
    generatedAt: new Date().toISOString(),
    pageEstimate: validation.pageCount,
    generationNotes: [
      `Generato con OpenAI Code Interpreter (${usedModel}).`,
    ],
  };

  const usage = response.usage;

  return {
    pdf,
    pageCount: validation.pageCount,
    document,
    metrics: {
      uploadMs,
      modelMs,
      downloadMs,
      totalMs: Date.now() - t0,
      model: usedModel,
      inputTokens: usage?.input_tokens,
      outputTokens: usage?.output_tokens,
    },
  };
}

function inferSubjectFromFiles(names: string[]): string {
  const base = names[0]?.replace(/\.[^.]+$/, "") ?? "";
  return base.replace(/[_-]+/g, " ").trim().slice(0, 80);
}

/** Light topic detection without Code Interpreter. */
export async function analyzeTopicsWithOpenAI(input: {
  files: { buffer: Buffer; fileName: string; contentType: string }[];
}): Promise<{ subject: string; topics: string[] }> {
  if (input.files.length === 0) return { subject: "", topics: [] };
  const client = getClient();
  const fileIds: string[] = [];
  for (const f of input.files.slice(0, 2)) {
    const id = await uploadBuffer(
      client,
      f.buffer,
      f.fileName,
      f.contentType || "application/pdf",
    );
    fileIds.push(id);
  }

  const models = pickModels();
  let lastError: unknown;
  for (const model of models) {
    try {
      const response = await client.responses.create({
        model,
        instructions:
          "Estrai materia universitaria e max 10 argomenti per un formulario. Rispondi SOLO JSON: {\"subject\":\"...\",\"topics\":[\"...\"]}",
        input: [
          {
            type: "message",
            role: "user",
            content: [
              ...fileIds.map((file_id) => ({
                type: "input_file" as const,
                file_id,
                detail: "low" as const,
              })),
              {
                type: "input_text" as const,
                text: "Analizza il materiale e restituisci subject + topics in JSON.",
              },
            ],
          },
        ],
      });
      const text = response.output_text || "";
      const start = text.indexOf("{");
      const end = text.lastIndexOf("}");
      if (start < 0 || end < 0) return { subject: "", topics: [] };
      const parsed = JSON.parse(text.slice(start, end + 1)) as {
        subject?: unknown;
        topics?: unknown;
      };
      return {
        subject: typeof parsed.subject === "string" ? parsed.subject.trim() : "",
        topics: Array.isArray(parsed.topics)
          ? parsed.topics.map((t) => String(t).trim()).filter(Boolean).slice(0, 10)
          : [],
      };
    } catch (err) {
      lastError = err;
      continue;
    }
  }
  console.error("[schemi/openai analyze]", lastError);
  return { subject: "", topics: [] };
}
