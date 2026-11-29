"use client";

import { useEffect, useState } from "react";

const STEPS = [
  "Carico il materiale…",
  "Estraggo argomenti e definizioni…",
  "Genero domande di teoria…",
  "Preparo feedback e spiegazioni…",
];

type Props = {
  fileName: string;
  message?: string | null;
};

export function RipassoGenerating({ fileName, message }: Props) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setStep((s) => (s + 1) % STEPS.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="mx-auto max-w-lg text-center">
      <div className="ripasso-pulse mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue/10 text-blue">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <p className="eyebrow mt-8">Analisi in corso</p>
      <h2 className="mt-3 font-display text-3xl text-navy">Prepariamo il tuo ripasso</h2>
      <p className="mt-3 text-sm text-slate sm:text-base">
        Materiale: <span className="font-semibold text-navy">{fileName}</span>
      </p>

      <div className="mx-auto mt-8 h-1.5 max-w-xs overflow-hidden rounded-full bg-navy/10">
        <div className="ripasso-indeterminate h-full rounded-full bg-blue" />
      </div>

      <p className="mt-6 text-sm font-medium text-navy" aria-live="polite">
        {message || STEPS[step]}
      </p>
      <p className="mt-3 text-xs leading-relaxed text-slate">
        Ogni sessione genera domande nuove dal contenuto che hai caricato.
      </p>
    </div>
  );
}
