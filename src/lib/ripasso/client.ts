import type { QuizMode, QuizSession } from "./types";
import { RIPASSO_DEFAULT_QUESTION_COUNT, RIPASSO_MAX_FILES } from "./limits";

export type GenerateInput = {
  files?: File[];
  deepseekFileIds?: string[];
  fileNames?: string[];
  mode?: QuizMode;
  questionCount?: number;
  focusTopics?: string[];
  onStatus?: (message: string) => void;
};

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
  for (const file of files) {
    form.append("files", file);
  }

  const res = await fetch("/api/ripasso/stage", {
    method: "POST",
    body: form,
  });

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
  const res = await fetch("/api/ripasso/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      files: files.map((f) => ({
        name: f.name,
        type: f.type,
        size: f.size,
      })),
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
    let putRes: Response;
    try {
      // No Content-Type header — URL is signed without it.
      putRes = await fetch(upload.uploadUrl, {
        method: "PUT",
        body: file,
      });
    } catch {
      throw new Error(
        `Upload diretto R2 bloccato per «${file.name}». Controlla CORS e riprova.`,
      );
    }
    if (!putRes.ok) {
      throw new Error(
        `Upload diretto R2 fallito per «${file.name}» (${putRes.status}).`,
      );
    }
  }

  return data.uploads.map((u) => ({
    key: u.key,
    fileName: u.fileName,
    contentType: u.contentType,
  }));
}

export async function requestQuizGeneration(
  input: GenerateInput,
): Promise<QuizSession> {
  const onStatus = input.onStatus ?? (() => undefined);

  let r2Keys: StagedFile[] | undefined;
  let fileNames = input.fileNames ?? [];

  if (input.deepseekFileIds?.length) {
    onStatus("Genero il quiz sulle tue lacune…");
  } else {
    const files = input.files ?? [];
    if (files.length === 0) throw new Error("Nessun materiale da analizzare.");
    if (files.length > RIPASSO_MAX_FILES) {
      throw new Error(`Massimo ${RIPASSO_MAX_FILES} file per sessione.`);
    }

    onStatus(
      files.length === 1
        ? "Carico il materiale in modo sicuro…"
        : `Carico ${files.length} file in modo sicuro…`,
    );

    try {
      // Preferred: browser → Next → R2 (no CORS). Works on localhost for large files.
      r2Keys = await stageViaServer(files);
    } catch (err) {
      const isTooLarge =
        err instanceof Error &&
        ((err as Error & { code?: string }).code === "PAYLOAD_TOO_LARGE" ||
          /413|too large|payload/i.test(err.message));

      if (!isTooLarge) {
        // Still try direct as last resort (e.g. transient server error)
        onStatus("Provo upload diretto su Cloudflare…");
        try {
          r2Keys = await stageViaDirectR2(files);
        } catch {
          throw err instanceof Error ? err : new Error("Upload non riuscito.");
        }
      } else {
        onStatus("File grandi: upload diretto su Cloudflare…");
        r2Keys = await stageViaDirectR2(files);
      }
    }

    fileNames = r2Keys.map((f) => f.fileName);
    onStatus("Analizzo il materiale e genero il quiz…");
  }

  const res = await fetch("/api/ripasso/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mode: input.mode ?? "completo",
      questionCount: input.questionCount ?? RIPASSO_DEFAULT_QUESTION_COUNT,
      focusTopics: input.focusTopics,
      r2Keys,
      deepseekFileIds: input.deepseekFileIds,
      fileNames,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    session?: QuizSession;
    error?: string;
  };

  if (!res.ok || !data.session) {
    throw new Error(data.error || "Generazione quiz non riuscita.");
  }

  return data.session;
}
