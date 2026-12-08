"use client";

import { MathText } from "./MathText";

const OPTIONS = [
  {
    label: "$f$ continua su $[a,b]$ e derivabile su $(a,b)$",
    state: "correct" as const,
  },
  {
    label: "$f$ solo derivabile in $a$ e in $b$",
    state: "idle" as const,
  },
  {
    label: "$f$ crescente su tutto $\\mathbb{R}$",
    state: "idle" as const,
  },
  {
    label: "$f'(a)=f'(b)$",
    state: "idle" as const,
  },
];

type Props = {
  /** compact = homepage banner (2 options); full = Ripasso landing */
  variant?: "full" | "compact";
};

export function QuizPreview({ variant = "full" }: Props) {
  const compact = variant === "compact";
  const options = compact ? OPTIONS.slice(0, 3) : OPTIONS;

  return (
    <div
      className={`ripasso-glass relative overflow-hidden ${
        compact ? "p-4 sm:p-5" : "ripasso-float p-5 sm:p-7"
      }`}
    >
      <div
        className={`pointer-events-none absolute rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.28),transparent_70%)] ${
          compact ? "-right-8 -top-8 h-28 w-28" : "-right-10 -top-10 h-36 w-36"
        }`}
        aria-hidden
      />
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full border border-[rgba(79,124,255,0.35)] bg-[rgba(79,124,255,0.12)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#c7d6ff]">
          Esempio · Analisi 1
        </span>
        <span className="rounded-full border border-[rgba(139,92,246,0.3)] bg-[rgba(139,92,246,0.12)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#ddd6fe]">
          Teorema
        </span>
      </div>

      <h2
        className={`font-display leading-snug !text-[#f4f7ff] ${
          compact ? "mt-3.5 text-base sm:text-lg" : "mt-5 text-xl sm:text-2xl"
        }`}
      >
        <MathText text="Quale ipotesi è necessaria per applicare il teorema di Rolle?" />
      </h2>

      <ul className={compact ? "mt-3.5 space-y-2" : "mt-6 space-y-2.5"}>
        {options.map((opt) => (
          <li
            key={opt.label}
            className={`rounded-2xl border leading-snug ${
              compact ? "px-3 py-2.5 text-xs sm:text-[0.8rem]" : "px-4 py-3.5 text-sm"
            } ${
              opt.state === "correct"
                ? "border-[rgba(52,211,153,0.5)] bg-[rgba(52,211,153,0.12)] !text-[#d1fae5]"
                : "border-[rgba(148,163,255,0.12)] bg-[rgba(255,255,255,0.03)] !text-[#f4f7ff]"
            }`}
          >
            <span className="flex items-start gap-3">
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold ${
                  opt.state === "correct"
                    ? "bg-[var(--rp-emerald)] text-[#06281c]"
                    : "border border-[rgba(148,163,255,0.25)]"
                }`}
              >
                {opt.state === "correct" ? "✓" : ""}
              </span>
              <MathText text={opt.label} />
            </span>
          </li>
        ))}
      </ul>

      <div
        className={`ripasso-feedback rounded-2xl border border-[rgba(52,211,153,0.25)] bg-[rgba(52,211,153,0.08)] ${
          compact ? "mt-3.5 px-3 py-2.5" : "mt-5 px-4 py-3"
        }`}
      >
        <p
          className={`font-display text-[var(--rp-emerald)] ${
            compact ? "text-base" : "text-lg"
          }`}
        >
          Corretto ✓
        </p>
        {!compact && (
          <div className="mt-1.5 text-sm leading-relaxed text-[#b7f7d8]">
            <MathText text="Serve continuità su $[a,b]$ e derivabilità su $(a,b)$, con $f(a)=f(b)$." />
          </div>
        )}
      </div>
    </div>
  );
}
