import type { SchemaConfig, SchemaDocument } from "./types";
import { SCHEMI_MAX_FILES } from "./limits";

type StagedFile = {
  key: string;
  fileName: string;
  contentType: string;
};

type PresignUpload = {
  key: string;
  uploadUrl: string;
  fileName: string;
  contentType: string;
};

async function stageViaServer(files: File[]): Promise<StagedFile[]> {
  const form = new FormData();
  for (const file of files) form.append("files", file);

  const res = await fetch("/api/schemi/stage", { method: "POST", body: form });
  const data = (await res.json().catch(() => ({}))) as {
    files?: StagedFile[];
    error?: string;
  };

  if (res.status === 413) {
    const err = new Error("PAYLOAD_TOO_LARGE") as Error & { code?: string };
    err.code = "PAYLOAD_TOO_LARGE";
    throw err;
  }
  if (!res.ok || !data.files?.length) {
    throw new Error(data.error || "Upload sul server non riuscito.");
  }
  return data.files;
}

async function stageViaDirectR2(files: File[]): Promise<StagedFile[]> {
  const res = await fetch("/api/schemi/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      files: files.map((f) => ({ name: f.name, type: f.type, size: f.size })),
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    uploads?: PresignUpload[];
    error?: string;
  };
  if (!res.ok || !data.uploads?.length) {
    throw new Error(data.error || "Impossibile preparare l'upload diretto.");
  }

  for (let i = 0; i < files.length; i++) {
    const file = files[i]!;
    const upload = data.uploads[i]!;
    const putRes = await fetch(upload.uploadUrl, { method: "PUT", body: file });
    if (!putRes.ok) {
      throw new Error(`Upload diretto fallito per «${file.name}» (${putRes.status}).`);
    }
  }

  return data.uploads.map((u) => ({
    key: u.key,
    fileName: u.fileName,
    contentType: u.contentType,
  }));
}

async function stageFiles(
  files: File[],
  onStatus: (msg: string) => void,
): Promise<StagedFile[]> {
  if (files.length > SCHEMI_MAX_FILES) {
    throw new Error(`Massimo ${SCHEMI_MAX_FILES} file per sessione.`);
  }
  onStatus(
    files.length === 1
      ? "Carico il materiale in modo sicuro…"
      : `Carico ${files.length} file in modo sicuro…`,
  );
  try {
    return await stageViaServer(files);
  } catch (err) {
    const isTooLarge =
      err instanceof Error &&
      ((err as Error & { code?: string }).code === "PAYLOAD_TOO_LARGE" ||
        /413|too large|payload/i.test(err.message));
    onStatus(
      isTooLarge
        ? "File grandi: upload diretto su Cloudflare…"
        : "Provo upload diretto…",
    );
    try {
      return await stageViaDirectR2(files);
    } catch {
      throw err instanceof Error ? err : new Error("Upload non riuscito.");
    }
  }
}

/** Fast path: upload only (no AI). Used before config. */
export async function stageSchemiMaterial(input: {
  files: File[];
  onStatus?: (message: string) => void;
}): Promise<{ r2Keys: StagedFile[] }> {
  const onStatus = input.onStatus ?? (() => undefined);
  const r2Keys = await stageFiles(input.files, onStatus);
  return { r2Keys };
}

/** Optional topic detection — only when user asks. */
export async function analyzeSchemiMaterial(input: {
  files?: File[];
  r2Keys?: StagedFile[];
  onStatus?: (message: string) => void;
}): Promise<{ subject: string; topics: string[]; r2Keys: StagedFile[] }> {
  const onStatus = input.onStatus ?? (() => undefined);
  let r2Keys = input.r2Keys;
  if (!r2Keys?.length) {
    if (!input.files?.length) throw new Error("Nessun file da analizzare.");
    r2Keys = await stageFiles(input.files, onStatus);
  }
  onStatus("Rilevo materia e argomenti…");

  const res = await fetch("/api/schemi/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ r2Keys }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    subject?: string;
    topics?: string[];
    error?: string;
  };
  if (!res.ok) throw new Error(data.error || "Analisi non riuscita.");
  return {
    subject: data.subject ?? "",
    topics: data.topics ?? [],
    r2Keys,
  };
}

export async function requestSchemaGeneration(input: {
  files?: File[];
  r2Keys?: StagedFile[];
  config: SchemaConfig;
  onStatus?: (message: string) => void;
}): Promise<{
  document: SchemaDocument;
  documentId: string;
  html: string;
  pageCount: number;
  pdfAvailable: boolean;
}> {
  const onStatus = input.onStatus ?? (() => undefined);
  let r2Keys = input.r2Keys;

  if (!r2Keys?.length && input.files?.length) {
    r2Keys = await stageFiles(input.files, onStatus);
  }

  if (!r2Keys?.length && !input.config.subject.trim() && input.config.topics.length === 0) {
    throw new Error("Carica del materiale oppure indica materia e argomenti.");
  }

  onStatus("Genero il contenuto del documento…");
  const statuses = [
    "Organizzazione degli argomenti…",
    "Elaborazione delle formule…",
    "Impaginazione del documento…",
  ];
  let i = 0;
  const timer = setInterval(() => {
    onStatus(statuses[i % statuses.length]!);
    i += 1;
  }, 2200);

  try {
    const res = await fetch("/api/schemi/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        config: input.config,
        r2Keys: r2Keys ?? [],
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      document?: SchemaDocument;
      documentId?: string;
      html?: string;
      pageCount?: number;
      pdfAvailable?: boolean;
      error?: string;
    };
    if (!res.ok || !data.document || !data.documentId || !data.html) {
      const raw = data.error || "Generazione non riuscita.";
      if (/JSON|Unexpected|Expected ','|position \d+/i.test(raw)) {
        throw new Error(
          "La generazione del contenuto è risultata incompleta. Riprova: di solito al secondo tentativo funziona.",
        );
      }
      throw new Error(raw);
    }
    return {
      document: data.document,
      documentId: data.documentId,
      html: data.html,
      pageCount: data.pageCount ?? 1,
      pdfAvailable: Boolean(data.pdfAvailable),
    };
  } finally {
    clearInterval(timer);
  }
}
