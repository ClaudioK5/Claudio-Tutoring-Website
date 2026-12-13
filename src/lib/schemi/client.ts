import type { SchemaConfig, SchemaDocument } from "./types";
import { SCHEMI_DIRECT_UPLOAD_BYTES, SCHEMI_MAX_FILES } from "./limits";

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

function putFileWithProgress(
  uploadUrl: string,
  file: File,
  onFileProgress: (loaded: number, total: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl);
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) onFileProgress(ev.loaded, ev.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`Upload diretto fallito (${xhr.status}).`));
    };
    xhr.onerror = () => reject(new Error("Upload diretto interrotto."));
    xhr.onabort = () => reject(new Error("Upload annullato."));
    // No Content-Type — R2 URL is signed without it.
    xhr.send(file);
  });
}

async function stageViaDirectR2(
  files: File[],
  onProgress?: (percent: number) => void,
): Promise<StagedFile[]> {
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

  const grandTotal = totalBytes(files) || 1;
  let completedBefore = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i]!;
    const upload = data.uploads[i]!;
    await putFileWithProgress(upload.uploadUrl, file, (loaded, total) => {
      const overall = completedBefore + loaded;
      const denom = grandTotal || total || 1;
      onProgress?.(Math.min(99, Math.round((100 * overall) / denom)));
    });
    completedBefore += file.size || 0;
    onProgress?.(
      Math.min(100, Math.round((100 * completedBefore) / grandTotal)),
    );
  }

  return data.uploads.map((u) => ({
    key: u.key,
    fileName: u.fileName,
    contentType: u.contentType,
  }));
}

function totalBytes(files: File[]): number {
  return files.reduce((n, f) => n + (f.size || 0), 0);
}

async function stageFiles(
  files: File[],
  onStatus: (msg: string) => void,
  onProgress?: (percent: number) => void,
): Promise<StagedFile[]> {
  if (files.length > SCHEMI_MAX_FILES) {
    throw new Error(`Massimo ${SCHEMI_MAX_FILES} file per sessione.`);
  }

  const preferDirect =
    files.some((f) => f.size >= SCHEMI_DIRECT_UPLOAD_BYTES) ||
    totalBytes(files) >= SCHEMI_DIRECT_UPLOAD_BYTES;

  if (preferDirect) {
    onStatus(
      files.length === 1
        ? "Carico il file grande…"
        : "Carico i file grandi…",
    );
    try {
      const staged = await stageViaDirectR2(files, onProgress);
      onProgress?.(100);
      return staged;
    } catch (directErr) {
      onStatus("Riprovo tramite server…");
      try {
        return await stageViaServer(files);
      } catch {
        throw directErr instanceof Error
          ? directErr
          : new Error("Upload non riuscito.");
      }
    }
  }

  onStatus(
    files.length === 1
      ? "Carico il materiale…"
      : `Carico ${files.length} file…`,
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
        ? "File grandi: upload diretto…"
        : "Provo upload diretto…",
    );
    try {
      const staged = await stageViaDirectR2(files, onProgress);
      onProgress?.(100);
      return staged;
    } catch {
      throw err instanceof Error ? err : new Error("Upload non riuscito.");
    }
  }
}

/** Fast path: upload only (no AI). Used before config. */
export async function stageSchemiMaterial(input: {
  files: File[];
  onStatus?: (message: string) => void;
  onProgress?: (percent: number) => void;
}): Promise<{ r2Keys: StagedFile[] }> {
  const onStatus = input.onStatus ?? (() => undefined);
  const r2Keys = await stageFiles(input.files, onStatus, input.onProgress);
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

  onStatus("Analisi del documento…");

  const res = await fetch("/api/schemi/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      config: input.config,
      r2Keys: r2Keys ?? [],
    }),
  });

  if (!res.ok || !res.body) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || "Generazione non riuscita.");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let result: {
    document: SchemaDocument;
    documentId: string;
    html: string;
    pageCount: number;
    pdfAvailable: boolean;
  } | null = null;

  const handleLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let event: {
      type?: string;
      message?: string;
      error?: string;
      document?: SchemaDocument;
      documentId?: string;
      html?: string;
      pageCount?: number;
      pdfAvailable?: boolean;
    };
    try {
      event = JSON.parse(trimmed) as typeof event;
    } catch {
      return;
    }
    if (event.type === "progress" && event.message) {
      onStatus(event.message);
    } else if (event.type === "error") {
      throw new Error(event.error || "Generazione non riuscita.");
    } else if (event.type === "done") {
      if (!event.document || !event.documentId || !event.html) {
        throw new Error("Risposta di generazione incompleta.");
      }
      result = {
        document: event.document,
        documentId: event.documentId,
        html: event.html,
        pageCount: event.pageCount ?? 1,
        pdfAvailable: Boolean(event.pdfAvailable),
      };
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) handleLine(line);
  }
  // Flush final NDJSON line (may lack trailing newline).
  buffer += decoder.decode();
  if (buffer.trim()) handleLine(buffer);

  if (!result) {
    throw new Error(
      "Generazione interrotta (timeout o connessione). Su dispense lunghe riprova, oppure seleziona meno argomenti.",
    );
  }
  onStatus("Preparazione del PDF…");
  return result;
}
