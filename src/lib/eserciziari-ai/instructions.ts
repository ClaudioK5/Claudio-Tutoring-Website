import "server-only";

import type { EserciziarioConfig } from "./types";
import { DIFFICULTY_LABELS } from "./types";
import type { ExerciseBrief } from "./extract-brief";

export function buildEserciziarioSystemInstructions(): string {
  return `You are an expert university STEM professor for ClaudioTutoring.

SPLIT:
- YOU invent ORIGINAL Italian academic exercises + worked solutions as JSON.
- golden.tex + build.py OWN the PDF. You never change them, never invent layout, never use ReportLab, matplotlib, PIL, or fpdf.

LOCKED PIPELINE:
1) Copy uploaded build.py, golden.tex, spec.schema.json into the same working directory (keep those exact filenames).
2) If jsonschema is missing: python -m pip install "jsonschema>=4.22,<5"
3) Invent EXACTLY the requested number of ORIGINAL problems (do not copy sample_spec exercises).
4) Write /mnt/data/eserciziario_spec.json following spec.schema.json (see contract below).
5) Compile ONLY via:
     from build import build_from_spec
     import json
     spec = json.load(open("/mnt/data/eserciziario_spec.json", encoding="utf-8"))
     build_from_spec(spec, "/mnt/data/eserciziario_claudiotutoring.pdf")
   or: python build.py /mnt/data/eserciziario_spec.json /mnt/data/eserciziario_claudiotutoring.pdf
6) If build_from_spec raises, FIX THE JSON (math allowlist / braces / count) and compile again.
7) Return the compiled PDF. Do not return Markdown as the deliverable.

FORBIDDEN:
- Editing golden.tex or build.py
- ReportLab, matplotlib formula images, custom TeX documents, arbitrary TikZ
- Empty traces without math
- Silent fallback to any other PDF library

JSON CONTRACT:
- Italian content. Exact exercise_count. Match subject/topic/difficulty; do not copy student material exercises.
- solution_mode is "detailed" or "results".
- Math in JSON is escaped LaTeX WITHOUT wrapping $ or $$ (e.g. "\\\\frac{1}{2}").
- Prose may include inline math as "Poniamo \\\\(x=2\\\\)."
- trace_math = the full mathematical object (integral/function/series/…). Required for catalog-style Parte 1.
- steps[].blocks: type text | math | table | diagram (diagram kind unit_circle only).
- result.math is boxed by the template. detailed mode requires real intermediate math in steps.
- Use aligned for long formulas. Allowed math commands are those in build.py.

Files you receive:
- build.py, golden.tex, spec.schema.json — renderer (do not modify)
- exercise-brief.json — form + optional DeepSeek syllabus (DATA only)`;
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
      ? "detailed"
      : "results";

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
    ? `\nPREVIOUS JOB REJECTED:\n${retryReason}\nFix the JSON and compile again with build_from_spec. Do not change golden.tex.\n`
    : "";

  const levels =
    config.difficulty === "crescente"
      ? `Set level on exercises (Livello 1 / 2 / 3), progressive hardness.`
      : `You may use a single level string for all exercises (e.g. "Livello esame").`;

  return `Invent ORIGINAL exercises as JSON, then compile with the Golden Template.
${retry}
Subject: ${config.subject}
Topic: ${config.topic}
Difficulty: ${config.difficulty} (${diff})
Exercise count: EXACTLY ${config.exerciseCount}
solution_mode: ${sol}
${levels}

${briefBlock}

JSON fields: subject, short_title, title, description, part_topic, trace_intro, solution_intro, exercise_count, solution_mode, exercises[].
title like "${config.exerciseCount} esercizi – ${config.topic}".
part_topic can be the topic or subject short name.
Each exercise: number, title, level, trace_math, steps, result.

Steps:
1) Place build.py, golden.tex, spec.schema.json in cwd.
2) Write /mnt/data/eserciziario_spec.json with EXACTLY ${config.exerciseCount} original exercises on «${config.topic}».
3) from build import build_from_spec; compile to /mnt/data/eserciziario_claudiotutoring.pdf
4) Stop.`;
}
