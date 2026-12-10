import { formatPrice, PRICING } from "@/lib/constants";
import { BookingButton } from "./BookingButton";
import { Reveal } from "./Reveal";

type FeatureState = "yes" | "no" | "soon";

type Feature = {
  label: string;
  detail: string;
  state: FeatureState;
};

const TRADITIONAL: Feature[] = [
  {
    label: "Lezioni online 1:1",
    detail: "Spiegazioni personalizzate sul tuo programma universitario e sui tuoi esami.",
    state: "yes",
  },
  {
    label: "Quiz AI illimitati",
    detail: "Genera quiz personalizzati sul tuo materiale universitario ogni volta che vuoi allenarti.",
    state: "no",
  },
  {
    label: "Accesso all'intero catalogo di eserciziari",
    detail:
      "Scarica gratuitamente tutti gli eserciziari del catalogo, con soluzioni dettagliate passo dopo passo.",
    state: "no",
  },
  {
    label: "Eserciziari creati su misura",
    detail:
      "Ricevi esercizi, schemi e materiale didattico preparati appositamente per le tue esigenze.",
    state: "no",
  },
  {
    label: "Simulazioni d'esame AI",
    detail:
      "Genera nuove prove d'esame personalizzate a partire dalle tracce del tuo professore.",
    state: "no",
  },
  {
    label: "Area Studente personale",
    detail: "Il tuo spazio con quiz, crediti e strumenti didattici sempre disponibili.",
    state: "no",
  },
];

const CLAUDIO: Feature[] = [
  {
    label: "Lezioni online 1:1",
    detail: "Spiegazioni personalizzate sul tuo programma universitario e sui tuoi esami.",
    state: "yes",
  },
  {
    label: "Quiz AI illimitati",
    detail: "Genera quiz personalizzati sul tuo materiale universitario ogni volta che vuoi allenarti.",
    state: "yes",
  },
  {
    label: "Accesso all'intero catalogo di eserciziari",
    detail:
      "Scarica gratuitamente tutti gli eserciziari del catalogo, con soluzioni dettagliate passo dopo passo.",
    state: "yes",
  },
  {
    label: "Eserciziari creati su misura",
    detail:
      "Ricevi esercizi, schemi e materiale didattico preparati appositamente per le tue esigenze.",
    state: "yes",
  },
  {
    label: "Simulazioni d'esame AI",
    detail:
      "Genera nuove prove d'esame personalizzate a partire dalle tracce del tuo professore.",
    state: "soon",
  },
  {
    label: "Area Studente personale",
    detail: "Il tuo spazio con quiz, crediti e strumenti didattici sempre disponibili.",
    state: "yes",
  },
];

function CheckIcon() {
  return (
    <span
      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300"
      aria-hidden
    >
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
        <path
          d="M2.5 6.2l2.4 2.4 4.6-5"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function CrossIcon() {
  return (
    <span
      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-400/10 text-rose-300/80"
      aria-hidden
    >
      <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
        <path
          d="M3 3l6 6M9 3L3 9"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

function FeatureRow({ feature, muted }: { feature: Feature; muted?: boolean }) {
  return (
    <li
      className={`flex items-start gap-3 border-b border-white/[0.06] py-3.5 last:border-0 last:pb-0 first:pt-0 ${
        muted && feature.state === "no" ? "opacity-75" : ""
      }`}
    >
      {feature.state === "yes" && <CheckIcon />}
      {feature.state === "no" && <CrossIcon />}
      {feature.state === "soon" && (
        <span
          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[9px] font-bold uppercase tracking-wide text-[#c5d0ea]"
          aria-hidden
        >
          ··
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p
            className={`text-sm font-semibold leading-snug sm:text-[0.95rem] ${
              feature.state === "no"
                ? "text-[#9db0d4]"
                : muted
                  ? "text-[#e8eefc]"
                  : "text-[#f4f7ff]"
            }`}
          >
            {feature.label}
          </p>
          {feature.state === "soon" && (
            <span className="inline-flex rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#c5d0ea]">
              Prossimamente
            </span>
          )}
        </div>
        <p
          className={`mt-1 text-xs leading-relaxed sm:text-[0.8rem] ${
            feature.state === "no" ? "text-[#7a8aab]" : "text-[#a8b4d4]"
          }`}
        >
          {feature.detail}
        </p>
      </div>
    </li>
  );
}

/**
 * Two-card comparison: traditional tutoring vs ClaudioTutoring — before Pricing.
 */
export function LessonPerks() {
  return (
    <section id="con-le-lezioni" className="ripasso-mode relative overflow-hidden py-14 sm:py-16 md:py-18">
      <div
        className="pointer-events-none absolute -left-20 top-0 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(79,124,255,0.28),transparent_70%)] blur-2xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-16 bottom-10 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(201,164,92,0.16),transparent_70%)] blur-2xl"
        aria-hidden
      />

      <div className="container-page relative">
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="font-display text-[clamp(1.9rem,4.5vw,3rem)] leading-[1.12] !text-[#f7f9ff]">
              Perché vale la pena
              <span className="mt-1 block">fare lezione con me?</span>
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#b7c3e0] sm:text-lg">
              Oltre alle lezioni individuali, hai accesso a strumenti esclusivi per la tua
              preparazione universitaria, senza alcun costo aggiuntivo.
            </p>
          </div>
        </Reveal>

        <div className="mx-auto mt-10 grid max-w-5xl gap-4 md:grid-cols-2 md:gap-6 lg:gap-7">
          <Reveal delayMs={60}>
            <article className="flex h-full flex-col rounded-[1.6rem] border border-white/10 bg-[rgba(16,24,42,0.45)] p-5 sm:p-7">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8fa0c4]">
                Ripetizioni tradizionali
              </p>
              <h3 className="mt-2 font-display text-2xl !text-[#c5d0ea] sm:text-[1.65rem]">
                La sola lezione
              </h3>
              <ul className="mt-6 flex-1">
                {TRADITIONAL.map((f) => (
                  <FeatureRow key={f.label} feature={f} muted />
                ))}
              </ul>
            </article>
          </Reveal>

          <Reveal delayMs={120}>
            <article className="relative flex h-full flex-col overflow-hidden rounded-[1.6rem] border border-[rgba(79,124,255,0.55)] bg-[linear-gradient(165deg,rgba(79,124,255,0.22),rgba(16,24,42,0.92)_42%,rgba(12,18,34,0.96))] p-5 shadow-[0_0_0_1px_rgba(79,124,255,0.2),0_22px_60px_rgba(79,124,255,0.22)] sm:p-7">
              <div
                className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-[radial-gradient(circle,rgba(79,124,255,0.45),transparent_70%)] blur-2xl"
                aria-hidden
              />
              <div
                className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(201,164,92,0.2),transparent_70%)] blur-2xl"
                aria-hidden
              />
              <p className="relative text-[11px] font-bold uppercase tracking-[0.16em] text-gold">
                ClaudioTutoring
              </p>
              <h3 className="relative mt-2 font-display text-2xl !text-white sm:text-[1.65rem]">
                La preparazione completa
              </h3>
              <ul className="relative mt-6 flex-1">
                {CLAUDIO.map((f) => (
                  <FeatureRow key={f.label} feature={f} />
                ))}
              </ul>
            </article>
          </Reveal>
        </div>

        <p className="mx-auto mt-4 max-w-5xl text-center text-xs leading-relaxed text-[#8fa0c4]">
          Confronto con un servizio che offre solo lezioni individuali, senza piattaforma o
          strumenti didattici aggiuntivi.
        </p>

        <Reveal delayMs={180}>
          <div className="mx-auto mt-8 flex max-w-5xl flex-col items-center gap-5 rounded-[1.5rem] border border-[rgba(79,124,255,0.3)] bg-[linear-gradient(135deg,rgba(79,124,255,0.16),rgba(16,24,42,0.9)_50%,rgba(201,164,92,0.1))] px-5 py-7 text-center sm:flex-row sm:justify-between sm:px-8 sm:text-left">
            <div>
              <p className="font-display text-2xl !text-white sm:text-3xl">
                Tutti questi vantaggi. Un unico prezzo.
              </p>
              <p className="mt-2 font-display text-xl text-gold sm:text-2xl">
                {formatPrice()}/{PRICING.unit}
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
