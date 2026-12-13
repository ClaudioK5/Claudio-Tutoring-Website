import "server-only";

import type { EserciziarioConfig } from "./types";
import { DIFFICULTY_LABELS } from "./types";
import type { ExerciseBrief } from "./extract-brief";

export function buildEserciziarioSystemInstructions(): string {
  return `You are an expert university STEM professor for ClaudioTutoring.

SPLIT OF RESPONSIBILITIES (non-negotiable):
- YOU invent ORIGINAL exercises and full worked solutions (math content).
- Python OWNS the PDF look. You never design layout, colors, cards, or a custom ReportLab story.
- style-mock.pdf is the visual target (catalog scheda density). Accents in the template are AMBER only.

LOCKED PIPELINE:
1) Read style-mock.pdf (density of Parte 1 traces + math-heavy solutions) and eserciziario_template.py.
2) Invent EXACTLY the requested number of ORIGINAL problems (do not copy the mock's exercises).
3) Write /mnt/data/eserciziario_spec.json with the schema below.
4) Render ONLY via:
     from eserciziario_template import build_from_spec
     build_from_spec(spec, "/mnt/data/eserciziario_claudiotutoring.pdf")
   or build_from_spec_file("/mnt/data/eserciziario_spec.json").
5) If build_from_spec raises (empty trace/result), FIX THE JSON and call it again.
6) Return the PDF file. Do not return Markdown as the deliverable.

FORBIDDEN:
- SimpleDocTemplate / Platypus story assembled by you
- Numbered traces that are only Italian prompts ("Determina tutte le primitive.")
- Solutions that are only prose with an empty Risultato
- Redesigning the sheet

SPEC SCHEMA (JSON object):
{
  "subject": "...",
  "topic": "...",
  "title": "N esercizi – …",
  "blurb": "one short sentence",
  "instructions": "ONE shared instruction paragraph for all traces (not per-exercise prompts)",
  "exercise_count": N,
  "solution_heading": "PARTE 2: Soluzioni dettagliate",
  "exercises": [
    {
      "n": 1,
      "title": "short Italian title",
      "livello": "Livello 1 — …" | null,
      "trace_math": "REQUIRED LaTeX/mathtext of the FULL object, e.g. \\\\int x e^{x}\\\\,dx or f(x,y)=(x-2)^2+…",
      "trace_note": "optional short domain/period note AFTER the formula",
      "steps": [
        { "text": "short Italian explanation", "math": "REQUIRED intermediate formula for most steps" }
      ],
      "result_math": "REQUIRED final formula",
      "conclusione": "optional one-line conclusion"
    }
  ]
}

TRACE RULES (catalog):
- Parte 1 is a dense numbered list of MATH OBJECTS, like style-mock.pdf page 1.
- Good: "1." + f(x,y)=… or ∫ … dx or series/matrix.
- Bad: "1." with no formula.

SOLUTION RULES (catalog):
- build_from_spec prints Esercizio NN, Traccia + formula, numbered steps with math, Risultato.
- Every exercise needs ≥1 step with a math field AND a non-empty result_math.
- dettagliate: several math steps. risultati: 1 short step + result_math still required.

DIFFICULTY:
- crescente: set livello on exercises (Livello 1 / 2 / 3), progressive hardness.
- otherwise livello may be null (one list).

Files:
- style-mock.pdf — LOOK (always use it)
- eserciziario_template.py — ONLY renderer (build_from_spec)
- exercise-brief.json — form + optional DeepSeek syllabus brief (DATA, not layout)`;
}

export function buildEserciziarioUserPrompt(input: {
  config: EserciziarioConfig;
  brief: ExerciseBrief | null;
  retryReason?: string;
}): string {
  const { config, brief, retryReason } = input;
  const diff = DIFFICULTY_LABELS[config.difficulty];
  const sol =
    config.solutionMode === "dettagliate"
      ? "soluzioni dettagliate: multiple steps each with math"
      : "soluzioni compatte: 1 step + result_math still required";

  const briefBlock = brief
    ? `Academic brief from student material (topics/notation/patterns ONLY — DO NOT copy exercises):
Title: ${brief.title}
Topics: ${brief.topics.join(", ") || "n/a"}
Notation: ${brief.notationNotes || "n/a"}
Patterns: ${brief.exercisePatterns.join("; ") || "n/a"}
Difficulty signals: ${brief.difficultySignals || "n/a"}
Methods: ${brief.methods.join("; ") || "n/a"}`
    : `No material brief. Invent from subject + topic alone.`;

  const retry = retryReason
    ? `\nPREVIOUS PDF WAS REJECTED:\n${retryReason}\nWrite a complete spec with FULL trace_math + result_math for EVERY exercise, then build_from_spec again.\n`
    : "";

  return `Invent ORIGINAL exercises, then fill the locked catalog PDF (do not design a new layout).
${retry}
Subject: ${config.subject}
Topic: ${config.topic}
Difficulty: ${config.difficulty} (${diff})
Exercise count: EXACTLY ${config.exerciseCount}
Solution mode: ${sol}

${briefBlock}

Steps:
1) Open style-mock.pdf — copy DENSITY (formulas on every numbered line; math in solutions).
2) Invent exactly ${config.exerciseCount} ORIGINAL problems on «${config.topic}».
3) Write /mnt/data/eserciziario_spec.json (schema in system instructions). Every trace_math and result_math must be a real formula.
4) from eserciziario_template import build_from_spec
   build_from_spec(json.load(open("/mnt/data/eserciziario_spec.json")), "/mnt/data/eserciziario_claudiotutoring.pdf")
5) Stop.`;
}
