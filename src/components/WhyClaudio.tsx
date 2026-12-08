import { formatPrice, PRICING } from "@/lib/constants";
import { BookingButton } from "./BookingButton";
import { Reveal } from "./Reveal";

const TRADITIONAL = [
  "Lezione individuale",
  "Supporto durante l’incontro",
  "Materiale variabile",
  "Studio autonomo tra le lezioni",
];

const CLAUDIO = [
  "Lezioni individuali 1:1",
  "Quiz AI illimitati",
  "Intera libreria di eserciziari",
  "Materiale creato su misura",
  "Simulazioni AI — in arrivo",
  "Area Studente personale",
];

/**
 * Compact, professional comparison — conversion block before Pricing.
 */
export function WhyClaudio() {
  return (
    <section id="perche-claudio" className="relative overflow-hidden section-pad">
      <div className="container-page">
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <p className="eyebrow">La differenza ClaudioTutoring</p>
            <h2 className="mt-3 font-display text-3xl leading-tight text-navy sm:text-4xl">
              Non solo ripetizioni.
              <span className="mt-1 block text-blue">Un investimento nella tua preparazione.</span>
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate sm:text-lg">
              Non acquisti semplicemente un&apos;ora di lezione, ma l&apos;accesso a strumenti e
              risorse che ti accompagnano durante tutto il percorso di studio.
            </p>
          </div>
        </Reveal>

        <div className="mx-auto mt-10 grid max-w-5xl gap-4 md:grid-cols-2 md:gap-5">
          <Reveal delayMs={60}>
            <div className="flex h-full flex-col rounded-[1.5rem] border border-navy/10 bg-white/80 p-6 sm:p-7">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate">
                Ripetizioni tradizionali
              </p>
              <p className="mt-2 font-display text-2xl text-navy/60">La singola lezione</p>
              <ul className="mt-6 flex-1 space-y-3">
                {TRADITIONAL.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-slate">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-navy/25" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delayMs={110}>
            <div className="relative flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-blue/20 bg-navy p-6 text-white shadow-[0_20px_48px_rgba(16,27,54,0.2)] sm:p-7">
              <div
                className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-blue/20 blur-2xl"
                aria-hidden
              />
              <p className="relative text-[11px] font-bold uppercase tracking-[0.16em] text-gold">
                ClaudioTutoring
              </p>
              <p className="relative mt-2 font-display text-2xl text-white">L&apos;esperienza completa</p>
              <ul className="relative mt-6 flex-1 space-y-3">
                {CLAUDIO.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-white/90">
                    <span
                      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300"
                      aria-hidden
                    >
                      <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                        <path
                          d="M2.5 6.2l2.4 2.4 4.6-5"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <Reveal delayMs={150}>
          <div className="mx-auto mt-9 flex max-w-5xl flex-col items-center justify-between gap-4 rounded-[1.35rem] border border-navy/10 bg-white px-5 py-5 text-center shadow-[0_10px_32px_rgba(16,27,54,0.05)] sm:flex-row sm:px-7 sm:text-left">
            <div>
              <p className="font-display text-xl text-navy sm:text-2xl">
                Una lezione. Molto più valore.
              </p>
              <p className="mt-1 text-sm text-slate">
                Prezzi a partire da {formatPrice()} per la lezione singola · strumenti inclusi per
                gli studenti attivi.
              </p>
            </div>
            <BookingButton className="!px-6 !py-3 !text-sm shrink-0">
              Prenota la tua prima lezione
            </BookingButton>
          </div>
        </Reveal>

        {/* Keep pricing anchor nearby for scanners */}
        <p className="sr-only">
          {PRICING.label} {formatPrice()}/{PRICING.unit}
        </p>
      </div>
    </section>
  );
}
