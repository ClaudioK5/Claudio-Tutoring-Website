type Props = { status: string };

const STEPS = [
  "Analisi del materiale",
  "Creazione degli esercizi",
  "Elaborazione delle soluzioni",
  "Verifica matematica",
  "Generazione del PDF",
];

function activeStepIndex(status: string): number {
  const s = status.toLowerCase();
  if (s.includes("salvat") || s.includes("verifica") || s.includes("controllo"))
    return 3;
  if (s.includes("pdf") || s.includes("generazione del")) return 4;
  if (s.includes("soluz")) return 2;
  if (s.includes("eserciz") || s.includes("composizione") || s.includes("creo") || s.includes("creazione"))
    return 1;
  if (s.includes("analisi") || s.includes("materiale") || s.includes("prepar"))
    return 0;
  return 1;
}

export function EserciziarioGenerating({ status }: Props) {
  const activeIndex = Math.min(activeStepIndex(status), STEPS.length - 1);

  return (
    <div className="exai-enter mx-auto max-w-lg py-16 text-center">
      <div className="exai-spinner mx-auto" aria-hidden />
      <h2 className="mt-8 font-display text-3xl !text-[var(--ex-text)]">
        Generazione eserciziario
      </h2>
      <p className="mt-3 text-sm text-[var(--ex-muted)]">{status}</p>
      <ul className="mt-10 space-y-3 text-left">
        {STEPS.map((step, i) => (
          <li
            key={step}
            className={`exai-card flex items-center gap-3 px-4 py-3 text-sm ${
              i <= activeIndex
                ? "text-[var(--ex-bright)]"
                : "text-[var(--ex-muted)]"
            }`}
          >
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                i <= activeIndex
                  ? "bg-[var(--ex-accent)] text-white"
                  : "border border-[var(--ex-border)]"
              }`}
            >
              {i < activeIndex ? "✓" : i + 1}
            </span>
            {step}
          </li>
        ))}
      </ul>
      <p className="mt-8 text-xs leading-relaxed text-[var(--ex-muted)]">
        Creiamo esercizi originali e un PDF professionale stile ClaudioTutoring.
        Può richiedere alcuni minuti.
      </p>
    </div>
  );
}
