import "server-only";

import { uploadToDeepSeek } from "@/lib/ripasso/deepseek";
import type { SchemaConfig } from "./types";
import { extractJsonObject } from "./validate";

const DEEPSEEK_BASE = "https://api.deepseek.com";
const MODEL = "deepseek-flash";

/** Hard floors so a Fisica-2-style course cannot collapse to 4 formulas. */
const DEPTH_BUDGET: Record<
  SchemaConfig["depth"],
  { minFormulas: number; targetFormulas: string; preferPages: 1 | 2; maxSections: number }
> = {
  compatto: {
    minFormulas: 12,
    targetFormulas: "12–20",
    preferPages: 1,
    maxSections: 8,
  },
  equilibrato: {
    minFormulas: 22,
    targetFormulas: "22–35",
    preferPages: 2,
    maxSections: 12,
  },
  dettagliato: {
    minFormulas: 30,
    targetFormulas: "30–45",
    preferPages: 2,
    maxSections: 14,
  },
};

export type FormulaBriefItem = {
  title: string;
  /** Prefer simple LaTeX (\\frac, \\vec, \\int…); Unicode accepted as fallback */
  formula: string;
  conditions?: string;
};

export type FormulaBriefSection = {
  title: string;
  formulas: FormulaBriefItem[];
  definitions?: { title: string; body: string }[];
  notes?: string[];
  constants?: {
    symbol: string;
    meaning: string;
    value?: string;
    unit?: string;
  }[];
};

export type FormulaBrief = {
  title: string;
  subject: string;
  topics: string[];
  pageTarget: 1 | 2;
  sections: FormulaBriefSection[];
};

function getApiKey(): string {
  const key = process.env.DEEPSEEK_API_KEY?.trim();
  if (!key) {
    throw new Error(
      "DEEPSEEK_API_KEY non configurata. Aggiungila in .env.local e su Vercel.",
    );
  }
  return key;
}

function countFormulas(brief: FormulaBrief): number {
  return brief.sections.reduce((n, s) => n + s.formulas.length, 0);
}

function depthHint(depth: SchemaConfig["depth"]): string {
  const b = DEPTH_BUDGET[depth];
  return `${depth.toUpperCase()}: target ${b.targetFormulas} formule, minimo assoluto ${b.minFormulas}, pageTarget preferito ${b.preferPages} (mai oltre 2).`;
}

function buildExtractPrompt(
  config: SchemaConfig,
  fileNames: string[],
  opts?: { expand?: boolean },
): string {
  const budget = DEPTH_BUDGET[config.depth];
  const topics =
    config.topics.length > 0
      ? `Focus argomenti (NON limitarti solo a questi se il materiale ne ha altri essenziali): ${config.topics.join(", ")}.`
      : "Nessun topic scelto: mappa TUTTO il corso/capitoli del materiale (syllabus completo d'esame).";

  const expandBlock = opts?.expand
    ? `
RETRY — IL BRIEF PRECEDENTE ERA TROPPO POVERO.
Devi ESPANDERE drasticamente: più sezioni, più formule d'esame.
Copri ogni macro-argomento del materiale (es. per Fisica 2: elettrostatica, dielettrici, magnetostatica, induzione, Maxwell, circuiti AC, onde EM, ottica…).
NON ripetere solo Coulomb/potenziale. Minimo ${budget.minFormulas} formule.`
    : "";

  return `Sei un docente universitario. Analizza il materiale (${fileNames.join(", ") || "conoscenza STEM"}) e prepara un BRIEF COMPLETO per un FORMULARIO D'ESAME stampabile (cheat sheet denso).

Materia hint: ${config.subject || "rileva dal materiale"}
Tipo: ${config.docType}
${depthHint(config.depth)}
${topics}
${expandBlock}

OBIETTIVO:
Elenca TUTTE le formule necessarie per affrontare esercizi/esame su quel materiale, in densità da cheat sheet 1–2 pagine A4.
Deve essere un formulario USABILE in prova, non un teaser di 3–4 formule.

COPERTURA OBBLIGATORIA:
- Percorri il materiale dall'inizio alla fine (o tutti i capitoli principali).
- Una sezione per ogni macro-argomento d'esame (tipicamente 5–12 sezioni).
- Includi: leggi fondamentali, forme locali/integrali, casi particolari utili, condizioni di validità brevi, costanti/unità se servono.
- Se il PDF è enorme, PRIORITIZZA densità e completezza del formulario — NON fermarti al primo capitolo.

MINIMI HARD (non negoziabili):
- Almeno ${budget.minFormulas} formule (campo "formulas").
- Target ${budget.targetFormulas}.
- Almeno 4 sezioni con formule (salvo materiale davvero monotematico).
- pageTarget = ${budget.preferPages} se superi ~18 formule, altrimenti 1 (mai >2).

ESCLUDI: dimostrazioni, esempi lunghi, teoria discorsiva, duplicati, prerequisiti banali.

Per ogni formula: titolo descrittivo breve + formula in LaTeX semplice preferito
(es. F=\\frac{1}{4\\pi\\varepsilon_0}\\frac{q_1 q_2}{r^2}, \\vec{E}, \\oint, \\sum, \\partial, \\nabla)
oppure Unicode se necessario. Preferisci \\frac a barre /. Mantieni conditions essenziali.
Priorità: formule utili agli esercizi + casi particolari fondamentali (tutte le materie).

Restituisci SOLO JSON:
{
  "title": "Formulario di …",
  "subject": "…",
  "topics": ["…"],
  "pageTarget": ${budget.preferPages},
  "sections": [
    {
      "title": "…",
      "formulas": [
        { "title": "…", "formula": "F=\\frac{1}{4\\pi\\varepsilon_0}\\frac{q_1q_2}{r^2}", "conditions": "…" }
      ],
      "definitions": [{ "title": "…", "body": "…" }],
      "notes": ["…"],
      "constants": [
        { "symbol": "ε₀", "meaning": "…", "value": "…", "unit": "…" }
      ]
    }
  ]
}`;
}

function normalizeBrief(raw: unknown, config: SchemaConfig): FormulaBrief {
  if (!raw || typeof raw !== "object") {
    throw new Error("Brief DeepSeek non valido.");
  }
  const budget = DEPTH_BUDGET[config.depth];
  const o = raw as Record<string, unknown>;
  const sectionsRaw = Array.isArray(o.sections) ? o.sections : [];
  const sections: FormulaBriefSection[] = [];

  for (const s of sectionsRaw) {
    if (!s || typeof s !== "object") continue;
    const sec = s as Record<string, unknown>;
    const title = String(sec.title ?? "").trim();
    if (!title) continue;

    const formulas: FormulaBriefItem[] = [];
    const formulasRaw = Array.isArray(sec.formulas) ? sec.formulas : [];
    for (const f of formulasRaw) {
      if (!f || typeof f !== "object") continue;
      const row = f as Record<string, unknown>;
      const ft = String(row.title ?? "").trim();
      const formula = String(
        row.formula ?? row.latex ?? row.latex_or_unicode ?? "",
      ).trim();
      if (!ft || !formula) continue;
      const conditions = String(row.conditions ?? "").trim();
      formulas.push({
        title: ft,
        formula,
        ...(conditions ? { conditions } : {}),
      });
    }

    const definitions: { title: string; body: string }[] = [];
    if (Array.isArray(sec.definitions)) {
      for (const d of sec.definitions) {
        if (!d || typeof d !== "object") continue;
        const row = d as Record<string, unknown>;
        const dt = String(row.title ?? "").trim();
        const body = String(row.body ?? "").trim();
        if (dt && body) definitions.push({ title: dt, body });
      }
    }

    const notes = Array.isArray(sec.notes)
      ? sec.notes.map((n) => String(n).trim()).filter(Boolean)
      : [];

    const constants: FormulaBriefSection["constants"] = [];
    if (Array.isArray(sec.constants)) {
      for (const c of sec.constants) {
        if (!c || typeof c !== "object") continue;
        const row = c as Record<string, unknown>;
        const symbol = String(row.symbol ?? "").trim();
        const meaning = String(row.meaning ?? "").trim();
        if (!symbol || !meaning) continue;
        constants.push({
          symbol,
          meaning,
          ...(String(row.value ?? "").trim()
            ? { value: String(row.value).trim() }
            : {}),
          ...(String(row.unit ?? "").trim()
            ? { unit: String(row.unit).trim() }
            : {}),
        });
      }
    }

    if (formulas.length === 0 && definitions.length === 0 && !constants?.length) {
      continue;
    }
    sections.push({
      title,
      formulas,
      ...(definitions.length ? { definitions } : {}),
      ...(notes.length ? { notes } : {}),
      ...(constants && constants.length ? { constants } : {}),
    });
  }

  if (sections.length === 0) {
    throw new Error("DeepSeek non ha estratto sezioni utili. Riprova.");
  }

  const trimmed = sections.slice(0, budget.maxSections);
  const formulaCount = trimmed.reduce((n, s) => n + s.formulas.length, 0);
  let pageTarget: 1 | 2 =
    Number(o.pageTarget) === 2 || formulaCount >= 18 || budget.preferPages === 2
      ? 2
      : 1;
  if (formulaCount < 14 && budget.preferPages === 1) pageTarget = 1;

  const topics = Array.isArray(o.topics)
    ? o.topics.map((t) => String(t).trim()).filter(Boolean).slice(0, 16)
    : config.topics;

  return {
    title:
      String(o.title ?? "").trim() ||
      `Formulario — ${config.subject || "STEM"}`,
    subject: String(o.subject ?? "").trim() || config.subject || "Materia",
    topics,
    pageTarget,
    sections: trimmed,
  };
}

function assertBriefDensity(brief: FormulaBrief, config: SchemaConfig): void {
  const budget = DEPTH_BUDGET[config.depth];
  const n = countFormulas(brief);
  if (n < budget.minFormulas) {
    throw new Error(
      `Brief troppo povero: ${n} formule (minimo ${budget.minFormulas}).`,
    );
  }
  if (brief.sections.length < 3 && n < budget.minFormulas + 5) {
    throw new Error(
      `Brief troppo monotematico: ${brief.sections.length} sezioni / ${n} formule.`,
    );
  }
}

async function deepSeekChatJson(input: {
  system: string;
  userParts: Array<
    { type: "file"; file_id: string } | { type: "text"; text: string }
  >;
  maxTokens?: number;
  temperature?: number;
}): Promise<unknown> {
  const key = getApiKey();
  const body: Record<string, unknown> = {
    model: MODEL,
    temperature: input.temperature ?? 0.2,
    max_tokens: input.maxTokens ?? 4000,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: input.system },
      { role: "user", content: input.userParts },
    ],
  };

  let res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    if (/response_format|json_object/i.test(detail)) {
      delete body.response_format;
      res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
    }
    if (!res.ok) {
      const detail2 = await res.text().catch(() => "");
      throw new Error(
        `DeepSeek fallito (${res.status}). ${(detail2 || detail).slice(0, 200)}`,
      );
    }
  }

  const completion = (await res.json()) as {
    choices?: { message?: { content?: string | null } }[];
  };
  const content = completion.choices?.[0]?.message?.content;
  if (!content) throw new Error("DeepSeek ha restituito una risposta vuota.");
  return extractJsonObject(content);
}

async function uploadSourceFiles(
  files: { buffer: Buffer; fileName: string; contentType: string }[],
): Promise<string[]> {
  const fileIds: string[] = [];
  for (const f of files) {
    const name = f.fileName.toLowerCase();
    const isPdf =
      f.contentType === "application/pdf" || name.endsWith(".pdf");
    const purpose = isPdf ? "rich_layout_recognition" : "user_data";
    const blob = new Blob([new Uint8Array(f.buffer)], {
      type: f.contentType || "application/octet-stream",
    });
    const id = await uploadToDeepSeek(blob, f.fileName, purpose);
    fileIds.push(id);
  }
  return fileIds;
}

/** Light topic scan for the Schemi config step (DeepSeek only — cheap). */
export async function analyzeTopicsWithDeepSeek(input: {
  files: { buffer: Buffer; fileName: string; contentType: string }[];
}): Promise<{ subject: string; topics: string[] }> {
  if (input.files.length === 0) return { subject: "", topics: [] };

  const fileIds = await uploadSourceFiles(input.files.slice(0, 2));
  const raw = await deepSeekChatJson({
    system:
      "Estrai materia universitaria e max 12 argomenti d'esame per un formulario completo. Solo JSON.",
    maxTokens: 1000,
    userParts: [
      ...fileIds.map((file_id) => ({ type: "file" as const, file_id })),
      {
        type: "text",
        text: 'Analizza il materiale e restituisci JSON con TUTTI i macro-argomenti del corso: {"subject":"...","topics":["..."]}',
      },
    ],
  });

  if (!raw || typeof raw !== "object") return { subject: "", topics: [] };
  const o = raw as Record<string, unknown>;
  return {
    subject: typeof o.subject === "string" ? o.subject.trim() : "",
    topics: Array.isArray(o.topics)
      ? o.topics.map((t) => String(t).trim()).filter(Boolean).slice(0, 12)
      : [],
  };
}

/**
 * DeepSeek scans source material and returns a dense exam-ready formula brief
 * for OpenAI Code Interpreter (no need to send the full PDF to OpenAI).
 */
export async function extractFormulaBriefWithDeepSeek(input: {
  config: SchemaConfig;
  files: { buffer: Buffer; fileName: string; contentType: string }[];
}): Promise<FormulaBrief> {
  const fileIds = await uploadSourceFiles(input.files);
  const fileNames = input.files.map((f) => f.fileName);

  const baseParts: Array<
    { type: "file"; file_id: string } | { type: "text"; text: string }
  > = [
    ...fileIds.map((file_id) => ({ type: "file" as const, file_id })),
  ];

  if (fileIds.length === 0) {
    baseParts.push({
      type: "text",
      text: `Nessun file: costruisci un brief d'esame completo su «${input.config.subject || "STEM"}» con tutte le formule tipiche del corso.`,
    });
  }

  const system =
    "Estrattore di formulari d'esame. JSON denso e completo (tutte le formule necessarie agli esercizi). Preferisci LaTeX semplice nelle formule (\\frac, \\vec, \\int). Niente markdown. Non fermarti al primo capitolo.";

  async function runOnce(expand: boolean): Promise<FormulaBrief> {
    const raw = await deepSeekChatJson({
      system,
      temperature: expand ? 0.35 : 0.25,
      maxTokens: 12000,
      userParts: [
        ...baseParts,
        {
          type: "text",
          text: buildExtractPrompt(input.config, fileNames, { expand }),
        },
      ],
    });
    return normalizeBrief(raw, input.config);
  }

  try {
    let brief = await runOnce(false);
    try {
      assertBriefDensity(brief, input.config);
    } catch (densityErr) {
      console.warn(
        "[schemi/extract-brief] sparse brief, retry expand",
        densityErr instanceof Error ? densityErr.message : densityErr,
        { formulas: countFormulas(brief), sections: brief.sections.length },
      );
      brief = await runOnce(true);
      assertBriefDensity(brief, input.config);
    }

    console.info("[schemi/brief density]", {
      formulas: countFormulas(brief),
      sections: brief.sections.length,
      pageTarget: brief.pageTarget,
      depth: input.config.depth,
    });
    return brief;
  } catch (err) {
    console.error("[schemi/extract-brief] failed", err);
    if (
      err instanceof Error &&
      (/DeepSeek fallito|risposta vuota|troppo povero|troppo monotematico/i.test(
        err.message,
      ))
    ) {
      throw err;
    }
    throw new Error(
      "Impossibile leggere il brief delle formule da DeepSeek. Riprova.",
    );
  }
}
