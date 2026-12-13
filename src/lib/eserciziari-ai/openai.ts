import "server-only";

import { readFileSync } from "fs";
import path from "path";
import OpenAI from "openai";
import type { EserciziarioConfig, EserciziarioDocumentMeta } from "./types";
import type { ExerciseBrief } from "./extract-brief";
import {
  buildEserciziarioSystemInstructions,
  buildEserciziarioUserPrompt,
} from "./instructions";
import { validateEserciziarioPdf } from "./pdf-validate";
import { DIFFICULTY_LABELS } from "./types";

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
  if (!key) throw new Error("Servizio di generazione non configurato.");
  return key;
}

function getClient() {
  return new OpenAI({ apiKey: getApiKey() });
}

function pickModels(): string[] {
  const preferred = process.env.SCHEMI_OPENAI_MODEL?.trim()
    || process.env.ESERCIZIARIO_AI_OPENAI_MODEL?.trim();
  const list = preferred
    ? [preferred, ...DEFAULT_MODELS.filter((m) => m !== preferred)]
    : DEFAULT_MODELS;
  return list;
}

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function loadTemplateAssets(): { templatePy: Buffer; styleMock: Buffer } {
  const dir = path.join(process.cwd(), "src", "lib", "eserciziari-ai", "templates");
  return {
    templatePy: readFileSync(path.join(dir, "eserciziario_template.py")),
    styleMock: readFileSync(path.join(dir, "style-mock.pdf")),
  };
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
            filename: ann.filename || "eserciziario.pdf",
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
  return Buffer.from(await content.arrayBuffer());
}

function pickPdfCitation(citations: Citation[]): Citation | null {
  const pdfs = citations.filter((c) => /\.pdf$/i.test(c.filename));
  return pdfs[0] ?? citations[0] ?? null;
}

export type OpenAiEserciziarioResult = {
  pdf: Buffer;
  pageCount: number;
  meta: EserciziarioDocumentMeta;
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

export async function generateEserciziarioWithOpenAI(input: {
  config: EserciziarioConfig;
  brief: ExerciseBrief | null;
  onProgress?: (message: string) => void;
}): Promise<OpenAiEserciziarioResult> {
  const t0 = Date.now();
  const progress = input.onProgress ?? (() => undefined);
  const client = getClient();
  const { templatePy, styleMock } = loadTemplateAssets();

  progress("Preparo template e contenuto…");
  const tUpload = Date.now();

  const configPayload = {
    config: input.config,
    brief: input.brief,
  };
  const briefId = await uploadBuffer(
    client,
    Buffer.from(JSON.stringify(configPayload, null, 2), "utf8"),
    "exercise-brief.json",
    "application/json",
  );
  const templateId = await uploadBuffer(
    client,
    templatePy,
    "eserciziario_template.py",
    "text/x-python",
  );
  const mockId = await uploadBuffer(
    client,
    styleMock,
    "style-mock.pdf",
    "application/pdf",
  );
  const uploadMs = Date.now() - tUpload;
  const fileIdsForContainer = [briefId, templateId, mockId];

  progress("Creazione degli esercizi e delle soluzioni…");
  const tModel = Date.now();

  const runOnce = async (retryReason?: string) => {
    const inputContent: OpenAI.Responses.ResponseInputContent[] = [
      { type: "input_file", file_id: briefId },
      { type: "input_file", file_id: mockId, detail: "high" },
      { type: "input_file", file_id: templateId },
      {
        type: "input_text",
        text: buildEserciziarioUserPrompt({
          config: input.config,
          brief: input.brief,
          retryReason,
        }),
      },
    ];

    const models = pickModels();
    let response: OpenAI.Responses.Response | null = null;
    let usedModel = models[0]!;
    let lastError: unknown;

    for (const model of models) {
      try {
        usedModel = model;
        response = await client.responses.create({
          model,
          instructions: buildEserciziarioSystemInstructions(),
          tools: [
            {
              type: "code_interpreter",
              container: {
                type: "auto",
                memory_limit: "1g",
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
        console.error("[eserciziari-ai/openai] model failed", model, msg);
        if (/model|not found|invalid|does not exist|404/i.test(msg)) continue;
        throw err;
      }
    }

    if (!response) {
      throw new Error(
        lastError instanceof Error
          ? `Generazione non disponibile: ${lastError.message}`
          : "Servizio di generazione non disponibile. Riprova tra poco.",
      );
    }

    const citation = pickPdfCitation(collectCitations(response));
    if (!citation) {
      const text = response.output_text?.slice(0, 400) || "";
      throw new Error(
        `Non è stato possibile creare il PDF. ${text ? `Dettaglio: ${text}` : "Riprova."}`,
      );
    }
    const tDl = Date.now();
    const pdf = await downloadContainerPdf(client, citation);
    return { response, pdf, usedModel, downloadMs: Date.now() - tDl };
  };

  let { response, pdf, usedModel, downloadMs } = await runOnce();
  progress("Verifica formato catalogo…");
  let validation = await validateEserciziarioPdf(pdf, {
    exerciseCount: input.config.exerciseCount,
  });
  if (!validation.ok) {
    console.warn("[eserciziari-ai/openai] catalog check failed, retrying", validation.error);
    progress("Ricompongo le formule nel formato della scheda…");
    const retry = await runOnce(validation.error);
    response = retry.response;
    pdf = retry.pdf;
    usedModel = retry.usedModel;
    downloadMs += retry.downloadMs;
    validation = await validateEserciziarioPdf(pdf, {
      exerciseCount: input.config.exerciseCount,
    });
  }
  const modelMs = Date.now() - tModel;

  if (!validation.ok) {
    throw new Error(validation.error || "PDF non valido.");
  }

  const title = `${input.config.subject} — ${input.config.topic}`.slice(0, 160);
  const meta: EserciziarioDocumentMeta = {
    id: uid("exai"),
    title,
    subject: input.config.subject,
    topic: input.config.topic,
    difficulty: input.config.difficulty,
    exerciseCount: input.config.exerciseCount,
    solutionMode: input.config.solutionMode,
    pageCount: validation.pageCount,
    generatedAt: new Date().toISOString(),
    generationNotes: [
      `${DIFFICULTY_LABELS[input.config.difficulty]} · ${input.config.exerciseCount} esercizi (${usedModel})`,
    ],
  };

  return {
    pdf,
    pageCount: validation.pageCount,
    meta,
    metrics: {
      uploadMs,
      modelMs,
      downloadMs,
      totalMs: Date.now() - t0,
      model: usedModel,
      inputTokens: response.usage?.input_tokens,
      outputTokens: response.usage?.output_tokens,
    },
  };
}
