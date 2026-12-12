type Props = { status: string };

const STEPS = [
  "Analisi del documento",
  "Identificazione degli argomenti",
  "Estrazione delle formule",
  "Revisione del formulario",
  "Impaginazione",
  "Generazione del PDF",
];

function activeStepIndex(status: string): number {
  const s = status.toLowerCase();
  if (s.includes("pdf") || s.includes("preparazione del pdf")) return 5;
  if (s.includes("impagin")) return 4;
  if (s.includes("revision") || s.includes("integraz")) return 3;
  if (s.includes("estrazione") || s.includes("formule") || s.includes("capitolo") || s.includes("/"))
    return 2;
  if (s.includes("argoment") || s.includes("identific")) return 1;
  if (s.includes("analis") || s.includes("carico") || s.includes("upload")) return 0;
  return 2;
}

export function SchemiGenerating({ status }: Props) {
  const activeIndex = activeStepIndex(status);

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
              {i < activeIndex ? "✓" : i + 1}
            </span>
            {step}
          </li>
        ))}
      </ul>
      <p className="mt-8 text-xs leading-relaxed text-[#A6C4BA]">
        Per dispense molto lunghe l&apos;estrazione procede capitolo per capitolo.
        Nessuna percentuale inventata: lo stato riflette la fase reale.
      </p>
    </div>
  );
}
