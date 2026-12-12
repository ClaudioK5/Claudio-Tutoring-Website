type Props = { status: string };

const STEPS = [
  "Upload materiale",
  "Analisi delle formule",
  "Composizione del PDF",
  "Verifica 1–2 pagine",
];

function activeStepIndex(status: string): number {
  const s = status.toLowerCase();
  if (s.includes("verific") || s.includes("salvat")) return 3;
  if (
    s.includes("composizione") ||
    s.includes("genera") ||
    s.includes("pdf") ||
    s.includes("scarico") ||
    s.includes("template") ||
    s.includes("preparo")
  ) {
    return 2;
  }
  if (
    s.includes("analisi") ||
    s.includes("formule") ||
    s.includes("estr") ||
    s.includes("materiale")
  ) {
    return 1;
  }
  return 0;
}

export function SchemiGenerating({ status }: Props) {
  const activeIndex = activeStepIndex(status);

  return (
    <div className="schemi-enter mx-auto max-w-lg py-16 text-center">
      <div className="schemi-spinner mx-auto" aria-hidden />
      <h2 className="mt-8 font-display text-3xl !text-[#F1F5F3]">
        Generazione formulario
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
        Analizziamo il tuo materiale e componiamo un formulario stampabile
        stile ClaudioTutoring, pronto in poche pagine.
      </p>
    </div>
  );
}
