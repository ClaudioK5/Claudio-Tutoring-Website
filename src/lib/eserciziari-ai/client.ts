import type { EserciziarioConfig, EserciziarioDocumentMeta } from "./types";
import { EX_AI_MAX_FILES } from "./limits";

type StagedFile = {
  key: string;
  fileName: string;
  contentType: string;
};

async function stageFiles(
  files: File[],
  onStatus: (msg: string) => void,
): Promise<StagedFile[]> {
  if (files.length > EX_AI_MAX_FILES) {
    throw new Error(`Massimo ${EX_AI_MAX_FILES} file.`);
  }
  onStatus(
    files.length === 1
      ? "Carico il materiale…"
      : `Carico ${files.length} file…`,
  );
  const form = new FormData();
  for (const file of files) form.append("files", file);
  const res = await fetch("/api/eserciziari-ai/stage", {
    method: "POST",
    body: form,
  });
  const data = (await res.json().catch(() => ({}))) as {
    files?: StagedFile[];
    error?: string;
  };
  if (!res.ok || !data.files?.length) {
    throw new Error(data.error || "Upload non riuscito.");
  }
  return data.files;
}

export async function stageEserciziarioMaterial(input: {
  files: File[];
  onStatus: (msg: string) => void;
}): Promise<{ r2Keys: StagedFile[] }> {
  const r2Keys = await stageFiles(input.files, input.onStatus);
  return { r2Keys };
}

export async function requestEserciziarioGeneration(input: {
  files?: File[];
  r2Keys?: StagedFile[];
  config: EserciziarioConfig;
  onStatus: (msg: string) => void;
}): Promise<{
  documentId: string;
  meta: EserciziarioDocumentMeta;
  pageCount: number;
  pdfAvailable: boolean;
  isPreview: boolean;
}> {
  let r2Keys = input.r2Keys ?? [];
  if ((!r2Keys.length) && input.files?.length) {
    r2Keys = await stageFiles(input.files, input.onStatus);
  }

  input.onStatus("Avvio generazione…");
  const res = await fetch("/api/eserciziari-ai/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ config: input.config, r2Keys }),
  });

  if (!res.ok || !res.body) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || "Generazione non riuscita.");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let donePayload: {
    documentId: string;
    meta: EserciziarioDocumentMeta;
    pageCount: number;
    pdfAvailable: boolean;
    isPreview: boolean;
  } | null = null;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(trimmed) as Record<string, unknown>;
      } catch {
        continue;
      }
      if (msg.type === "progress" && typeof msg.message === "string") {
        input.onStatus(msg.message);
      } else if (msg.type === "error") {
        throw new Error(String(msg.error || "Generazione interrotta."));
      } else if (msg.type === "done") {
        donePayload = {
          documentId: String(msg.documentId),
          meta: msg.meta as EserciziarioDocumentMeta,
          pageCount: Number(msg.pageCount ?? 1),
          pdfAvailable: Boolean(msg.pdfAvailable),
          isPreview: Boolean(msg.isPreview),
        };
      }
    }
  }

  if (!donePayload) throw new Error("Generazione interrotta.");
  return donePayload;
}

export function downloadEserciziarioPdf(documentId: string, title?: string) {
  const a = document.createElement("a");
  a.href = `/api/eserciziari-ai/documents/${documentId}?format=pdf`;
  a.download = `${(title || "eserciziario").slice(0, 80)}.pdf`;
  a.click();
}
