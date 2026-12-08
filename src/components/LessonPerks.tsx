import { formatPrice, PRICING } from "@/lib/constants";
import { BookingButton } from "./BookingButton";
import { Reveal } from "./Reveal";

const OTHERS = [
  "Un’ora di spiegazione",
  "Poi sparisce",
  "Niente piattaforma",
  "Niente ripasso strutturato",
  "Materiale? Arrangiati",
];

const OURS = [
  "Lezione 1:1 sul tuo esame",
  "Quiz AI illimitati in Area Studente",
  "Eserciziari inclusi",
  "Materiale dopo l’ora",
  "Un sistema che resta tra una lezione e l’altra",
];

/**
 * Aggressive marketing contrast: bare hourly tutors vs ClaudioTutoring system.
 */
export function LessonPerks() {
  return (
    <section id="con-le-lezioni" className="relative overflow-hidden section-pad">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse 70% 50% at 0% 0%, rgba(53,99,233,0.07), transparent 55%), radial-gradient(ellipse 50% 40% at 100% 100%, rgba(16,27,54,0.06), transparent 50%)",
        }}
        aria-hidden
      />

      <div className="container-page">
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <p className="eyebrow">La differenza</p>
            <h2 className="mt-3 font-display text-3xl leading-tight text-navy sm:text-4xl md:text-[2.65rem]">
              Altri fanno l&apos;ora.
              <span className="mt-1 block text-blue">Tu resti con un sistema.</span>
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate sm:text-lg">
              Non compri solo tempo in call. Compri lezione + strumenti che continui a usare quando
              il tutor non c&apos;è: Quiz AI, eserciziari, materiale sul tuo esame.
            </p>
          </div>
        </Reveal>

        <div className="mx-auto mt-10 grid max-w-5xl gap-4 md:grid-cols-2 md:gap-5">
          <Reveal delayMs={60}>
            <div className="flex h-full flex-col rounded-[1.5rem] border border-navy/10 bg-white/70 p-6 sm:p-7">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate">
                Tipico tutor
              </p>
              <p className="mt-2 font-display text-2xl text-navy/55">L&apos;ora e via</p>
              <ul className="mt-6 flex-1 space-y-3.5">
                {OTHERS.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-slate sm:text-[0.95rem]">
                    <span
                      className="mt-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy/8 text-navy/40"
                      aria-hidden
                    >
                      <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                        <path
                          d="M3 3l6 6M9 3L3 9"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delayMs={120}>
            <div className="relative flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-blue/25 bg-navy p-6 text-white shadow-[0_22px_50px_rgba(16,27,54,0.22)] sm:p-7">
              <div
                className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue/25 blur-2xl"
                aria-hidden
              />
              <div
                className="pointer-events-none absolute -bottom-12 -left-8 h-36 w-36 rounded-full bg-gold/15 blur-2xl"
                aria-hidden
              />
              <p className="relative text-[11px] font-bold uppercase tracking-[0.16em] text-gold">
                ClaudioTutoring
              </p>
              <p className="relative mt-2 font-display text-2xl text-white">
                Lezione + ecosistema
              </p>
              <ul className="relative mt-6 flex-1 space-y-3.5">
                {OURS.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 text-sm text-white/90 sm:text-[0.95rem]"
                  >
                    <span
                      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300"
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

        <Reveal delayMs={160}>
          <div className="mx-auto mt-9 flex max-w-5xl flex-col items-center justify-between gap-4 rounded-[1.35rem] border border-navy/10 bg-white/80 px-5 py-5 text-center shadow-[0_12px_36px_rgba(16,27,54,0.05)] sm:flex-row sm:px-7 sm:text-left">
            <div>
              <p className="font-display text-xl text-navy sm:text-2xl">
                {formatPrice()}/{PRICING.unit}
                <span className="ml-2 font-sans text-sm font-medium text-slate">
                  · tutto incluso per gli studenti attivi
                </span>
              </p>
              <p className="mt-1 text-sm text-slate">
                Stesso ordine di prezzo di un&apos;ora qualunque. Sistema diverso.
              </p>
            </div>
            <BookingButton className="!px-6 !py-3 !text-sm shrink-0">
              Prenota la tua prima lezione
            </BookingButton>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
