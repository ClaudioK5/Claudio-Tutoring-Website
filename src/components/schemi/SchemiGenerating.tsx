type Props = { status: string };

const STEPS = [
  "Analisi del materiale",
  "Organizzazione degli argomenti",
  "Elaborazione delle formule",
  "Impaginazione del documento",
  "Preparazione del PDF",
];

export function SchemiGenerating({ status }: Props) {
  const activeIndex = Math.max(
    0,
    STEPS.findIndex((s) => status.toLowerCase().includes(s.split(" ")[0]!.toLowerCase())),
  );

  return (
    <div className="schemi-enter mx-auto max-w-lg py-16 text-center">
      <div className="schemi-spinner mx-auto" aria-hidden />
      <h2 className="mt-8 font-display text-3xl !text-[#F1F5F3]">
        Stiamo preparando il tuo documento
      </h2>
      <p className="mt-3 text-sm text-[#A6C4BA]">{status}</p>

      <ul className="mt-10 space-y-3 text-left">
        {STEPS.map((step, i) => (
          <li
            key={step}
            className={`schemi-card flex items-center gap-3 px-4 py-3 text-sm ${
              i <= activeIndex ? "text-[#6EE7B7]" : "text-[#A6C4BA]"
            }`}
          >
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                i <= activeIndex
                  ? "bg-[#087F5B] text-white"
                  : "border border-[#28483D] text-[#A6C4BA]"
              }`}
            >
              {i + 1}
            </span>
            {step}
          </li>
        ))}
      </ul>
      <p className="mt-8 text-xs text-[#A6C4BA]">
        Nessuna percentuale fittizia: aspettiamo la generazione reale.
      </p>
    </div>
  );
}
