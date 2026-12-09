import { formatPrice, PRICING } from "@/lib/constants";
import { BookingButton } from "./BookingButton";
import { Reveal } from "./Reveal";

const BENEFITS = [
  {
    title: "Lezioni individuali 1:1",
    text: "Spiegazioni personalizzate sul tuo programma universitario e sui tuoi esami.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.7" />
        <path
          d="M4 18c1.2-2.4 3-3.6 5-3.6s3.8 1.2 5 3.6"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M16 9h4M18 7v4"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    title: "Quiz AI illimitati",
    text: "Genera quiz personalizzati sul tuo materiale universitario ogni volta che vuoi allenarti.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <rect x="4" y="4" width="16" height="16" rx="3" stroke="currentColor" strokeWidth="1.7" />
        <path d="M8 9h8M8 12.5h6M8 16h4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "Accesso completo agli eserciziari",
    text: "Scarica gratuitamente tutti gli eserciziari del catalogo, con soluzioni dettagliate passo dopo passo.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M7 4h7l4 4v12a1 1 0 01-1 1H7a1 1 0 01-1-1V5a1 1 0 011-1z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M14 4v4h4M9 12h6M9 15h6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "Eserciziari creati su misura",
    text: "Ricevi esercizi, schemi e materiale didattico preparati appositamente per le tue esigenze.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M12 4l1.8 4.6L19 10.5l-3.8 3.2 1.2 4.8L12 16.2 7.6 18.5l1.2-4.8L5 10.5l5.2-1.9L12 4z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    title: "Simulazioni d'esame AI",
    text: "Genera nuove prove d'esame personalizzate a partire dalle tracce del tuo professore.",
    soon: true,
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M8 4h8a2 2 0 012 2v14l-6-2.5L6 20V6a2 2 0 012-2z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M9.5 10.5h5M9.5 13.5h3.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    ),
  },
] as const;

/**
 * Positive lesson benefits — conversion block immediately before Pricing.
 */
export function LessonPerks() {
  return (
    <section id="con-le-lezioni" className="ripasso-mode relative overflow-hidden py-14 sm:py-16 md:py-18">
      <div
        className="pointer-events-none absolute -left-20 top-0 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(79,124,255,0.28),transparent_70%)] blur-2xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-16 bottom-10 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(201,164,92,0.18),transparent_70%)] blur-2xl"
        aria-hidden
      />

      <div className="container-page relative">
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <p className="ripasso-badge mx-auto">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden />
              I VANTAGGI DELLE LEZIONI
            </p>
            <h2 className="mt-5 font-display text-[clamp(1.9rem,4.5vw,3rem)] leading-[1.12] !text-[#f7f9ff]">
              Perché fare lezione con me?
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#b7c3e0] sm:text-lg">
              Tutti gli strumenti per la tua preparazione universitaria, inclusi nelle tue lezioni
              senza costi aggiuntivi.
            </p>
          </div>
        </Reveal>

        <div className="mx-auto mt-10 max-w-4xl space-y-3 sm:space-y-3.5">
          {BENEFITS.map((benefit, i) => (
            <Reveal key={benefit.title} delayMs={50 + i * 45}>
              <article className="group relative flex gap-4 overflow-hidden rounded-[1.35rem] border border-[rgba(148,163,255,0.14)] bg-[rgba(16,24,42,0.72)] px-4 py-4 transition duration-300 hover:border-[rgba(99,140,255,0.4)] hover:bg-[rgba(20,30,54,0.88)] sm:gap-5 sm:px-6 sm:py-5">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[rgba(79,124,255,0.35)] bg-[rgba(79,124,255,0.14)] text-[#c7d6ff] transition group-hover:border-gold/40 group-hover:text-gold"
                  aria-hidden
                >
                  {benefit.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-display text-xl !text-[#f4f7ff] sm:text-2xl">
                      {benefit.title}
                    </h3>
                    {"soon" in benefit && benefit.soon && (
                      <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#c5d0ea]">
                        Prossimamente
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#a8b4d4] sm:text-[0.95rem]">
                    {benefit.text}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal delayMs={280}>
          <div className="mx-auto mt-10 flex max-w-4xl flex-col items-center gap-5 rounded-[1.5rem] border border-[rgba(79,124,255,0.3)] bg-[linear-gradient(135deg,rgba(79,124,255,0.16),rgba(16,24,42,0.9)_50%,rgba(201,164,92,0.1))] px-5 py-7 text-center sm:flex-row sm:justify-between sm:px-8 sm:text-left">
            <div>
              <p className="font-display text-2xl !text-white sm:text-3xl">
                Tutto incluso nelle tue lezioni.
              </p>
              <p className="mt-2 font-display text-xl text-gold">
                {formatPrice()}/{PRICING.unit}
                <span className="ml-2 font-sans text-sm font-medium text-[#c5d0ea]">
                  — Lezione singola
                </span>
              </p>
              <p className="mt-2 text-sm text-[#a8b4d4]">
                Nessun abbonamento. Nessun costo aggiuntivo per gli studenti attivi.
              </p>
            </div>
            <BookingButton className="!px-6 !py-3.5 !text-sm shrink-0">
              Prenota la tua prima lezione
            </BookingButton>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
