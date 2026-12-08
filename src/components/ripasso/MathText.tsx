"use client";

import katex from "katex";
import { useMemo } from "react";
import "katex/dist/katex.min.css";

type Props = {
  text: string;
  className?: string;
  as?: "span" | "div" | "p";
};

/**
 * Renders text with KaTeX for $inline$ and $$block$$ math.
 * Also lightly wraps common bare formulas so older AI answers still look decent.
 */
export function MathText({ text, className = "", as = "span" }: Props) {
  const html = useMemo(() => renderMathHtml(text), [text]);
  const Tag = as;

  return (
    <Tag
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderKatex(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: "ignore",
      trust: false,
    });
  } catch {
    return escapeHtml(tex);
  }
}

/** If the model forgot $, wrap likely formula-only snippets. */
function softWrapBareMath(input: string): string {
  if (/\$/.test(input)) return input;

  // Whole-string formula (typical answer option)
  const trimmed = input.trim();
  if (
    /^[|$\\()[\]{}0-9a-zA-Zàèéìòù^=+\-*/<>≤≥≠∈∉∀∃·×÷√∞ℝℕℤℚ\s.,;:]+$/.test(trimmed) &&
    /[|$\\≤≥≠∈√∞^=]/.test(trimmed)
  ) {
    const tex = unicodeToLatex(trimmed);
    return `$${tex}$`;
  }

  return input;
}

function unicodeToLatex(s: string): string {
  return s
    .replace(/≤/g, "\\le ")
    .replace(/≥/g, "\\ge ")
    .replace(/≠/g, "\\ne ")
    .replace(/∈/g, "\\in ")
    .replace(/∉/g, "\\notin ")
    .replace(/∀/g, "\\forall ")
    .replace(/∃/g, "\\exists ")
    .replace(/∞/g, "\\infty ")
    .replace(/√/g, "\\sqrt")
    .replace(/·/g, "\\cdot ")
    .replace(/×/g, "\\times ")
    .replace(/÷/g, "\\div ")
    .replace(/ℝ/g, "\\mathbb{R}")
    .replace(/ℕ/g, "\\mathbb{N}")
    .replace(/ℤ/g, "\\mathbb{Z}")
    .replace(/ℚ/g, "\\mathbb{Q}")
    .replace(/\|([^|]+)\|/g, "\\left|$1\\right|");
}

function renderMathHtml(raw: string): string {
  const prepared = softWrapBareMath(raw);
  const parts: string[] = [];
  // $$...$$ then $...$
  const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  let last = 0;
  let match: RegExpExecArray | null;

  while ((match = re.exec(prepared)) !== null) {
    if (match.index > last) {
      parts.push(escapeHtml(prepared.slice(last, match.index)));
    }
    if (match[1] != null) {
      parts.push(renderKatex(match[1].trim(), true));
    } else if (match[2] != null) {
      parts.push(renderKatex(unicodeToLatex(match[2].trim()), false));
    }
    last = match.index + match[0].length;
  }

  if (last < prepared.length) {
    parts.push(escapeHtml(prepared.slice(last)));
  }

  return parts.join("") || escapeHtml(raw);
}
