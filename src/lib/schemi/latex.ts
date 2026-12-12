import "server-only";

import katex from "katex";

const NL = "\n";
const TAB = "\t";
const FF = "\f";
const CR = "\r";
const BS = "\b";

/**
 * Repair LaTeX damaged by under-escaped JSON
 * (e.g. "\nabla" → newline + "abla") and normalize unicode operators.
 */
export function repairLatex(raw: string): string {
  let s = raw.trim();
  if (!s) return s;

  s = s.replace(/^\$\$([\s\S]*)\$\$$/, "$1").replace(/^\$([\s\S]*)\$$/, "$1");

  // JSON single-escape damage (valid JSON escapes ate the backslash)
  s = s
    .replace(new RegExp(`${NL}abl[aA]?`, "g"), "\\nabla")
    .replace(new RegExp(`${TAB}imes`, "g"), "\\times")
    .replace(new RegExp(`${TAB}heta`, "g"), "\\theta")
    .replace(new RegExp(`${TAB}au(?![a-zA-Z])`, "g"), "\\tau")
    .replace(new RegExp(`${FF}rac`, "g"), "\\frac")
    .replace(new RegExp(`${CR}ho(?![a-zA-Z])`, "g"), "\\rho")
    .replace(new RegExp(`${NL}eq(?![a-zA-Z])`, "g"), "\\neq")
    .replace(new RegExp(`${NL}u(?![a-zA-Z])`, "g"), "\\nu")
    .replace(new RegExp(`${BS}eta`, "g"), "\\beta");

  // Unicode → LaTeX
  const unicode: Array<[string, string]> = [
    ["∇", "\\nabla"],
    ["∂", "\\partial"],
    ["·", "\\cdot"],
    ["×", "\\times"],
    ["÷", "\\div"],
    ["∫", "\\int"],
    ["∬", "\\iint"],
    ["∭", "\\iiint"],
    ["∮", "\\oint"],
    ["∑", "\\sum"],
    ["∏", "\\prod"],
    ["√", "\\sqrt"],
    ["∞", "\\infty"],
    ["≈", "\\approx"],
    ["≠", "\\neq"],
    ["≤", "\\leq"],
    ["≥", "\\geq"],
    ["±", "\\pm"],
    ["∓", "\\mp"],
    ["→", "\\rightarrow"],
    ["←", "\\leftarrow"],
    ["⇒", "\\Rightarrow"],
    ["∈", "\\in"],
    ["⊂", "\\subset"],
    ["∪", "\\cup"],
    ["∩", "\\cap"],
    ["⊥", "\\perp"],
    ["∥", "\\parallel"],
    ["∘", "\\circ"],
    ["⋯", "\\cdots"],
    ["ℏ", "\\hbar"],
    ["ℓ", "\\ell"],
    ["α", "\\alpha"],
    ["β", "\\beta"],
    ["γ", "\\gamma"],
    ["δ", "\\delta"],
    ["ε", "\\varepsilon"],
    ["θ", "\\theta"],
    ["λ", "\\lambda"],
    ["μ", "\\mu"],
    ["π", "\\pi"],
    ["ρ", "\\rho"],
    ["σ", "\\sigma"],
    ["τ", "\\tau"],
    ["φ", "\\varphi"],
    ["ω", "\\omega"],
    ["Δ", "\\Delta"],
    ["Γ", "\\Gamma"],
    ["Ω", "\\Omega"],
    ["Σ", "\\Sigma"],
    ["Φ", "\\Phi"],
    ["Ψ", "\\Psi"],
  ];
  for (const [u, cmd] of unicode) {
    if (s.includes(u)) s = s.split(u).join(cmd);
  }

  // Collapse over-escaped commands: \\\\frac → \\frac
  while (/\\\\[a-zA-Z]/.test(s)) {
    s = s.replace(/\\\\([a-zA-Z]+)/g, "\\$1");
  }

  s = s
    .replace(/\bdiv\s*\(/gi, "\\nabla\\cdot(")
    .replace(/\brot\s*\(/gi, "\\nabla\\times(")
    .replace(/\bcurl\s*\(/gi, "\\nabla\\times(")
    .replace(/\bgrad\s*\(/gi, "\\nabla(");

  s = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
  return s.trim();
}

export function latexRenders(latex: string): boolean {
  try {
    katex.renderToString(latex, {
      displayMode: true,
      throwOnError: true,
      strict: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

export function sanitizeLatex(raw: string): {
  latex: string;
  ok: boolean;
  error?: string;
} {
  const repaired = repairLatex(raw);
  if (!repaired) return { latex: "", ok: false, error: "empty" };
  try {
    katex.renderToString(repaired, {
      displayMode: true,
      throwOnError: true,
      strict: "ignore",
    });
    return { latex: repaired, ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "KaTeX error";
    // Still return repaired so we can show best-effort / code fallback
    return { latex: repaired, ok: false, error: msg };
  }
}

export function repairMixedMathText(text: string): string {
  if (!text) return text;
  return text.replace(
    /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g,
    (_full, display: string | undefined, inline: string | undefined) => {
      const raw = display != null ? display : inline ?? "";
      const { latex } = sanitizeLatex(String(raw));
      if (display != null) return `$$${latex}$$`;
      return `$${latex}$`;
    },
  );
}
