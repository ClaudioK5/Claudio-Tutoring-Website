import { formatPrice, PRICING } from "@/lib/constants";
import { BookingButton } from "./BookingButton";
import { Reveal } from "./Reveal";

type FeatureState = "yes" | "no" | "soon";

type FeaturePair = {
  label: string;
  detail: string;
  left: FeatureState;
  right: FeatureState;
};

const FEATURES: FeaturePair[] = [
  {
    label: "Lezioni online 1:1",
    detail: "Preparazione mirata al tuo esame.",
    left: "yes",
    right: "yes",
  },
  {
    label: "Quiz AI illimitati",
    detail: "Quiz personalizzati sul tuo materiale universitario.",
    left: "no",
    right: "yes",
  },
  {
    label: "Accesso all'intero catalogo di eserciziari",
    detail: "Tutti gli eserciziari, con soluzioni dettagliate.",
    left: "no",
    right: "yes",
  },
  {
    label: "Eserciziari creati su misura",
    detail: "Esercizi e schemi preparati appositamente per te.",
    left: "no",
    right: "yes",
  },
  {
    label: "Simulazioni d'esame AI",
    detail: "Nuove prove basate sulle tracce del tuo professore.",
    left: "no",
    right: "soon",
  },
  {
    label: "Area Studente personale",
    detail: "Tutte le tue risorse in un unico spazio.",
    left: "no",
    right: "yes",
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

function SoonIcon() {
  return (
    <span
      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[9px] font-bold uppercase tracking-wide text-[#c5d0ea]"
      aria-hidden
    >
      ··
    </span>
  );
}

function StateIcon({ state }: { state: FeatureState }) {
  if (state === "yes") return <CheckIcon />;
  if (state === "no") return <CrossIcon />;
  return <SoonIcon />;
}

function FeatureLine({
  label,
  detail,
  state,
  showDetail,
  muted,
  compact,
}: {
  label: string;
  detail: string;
  state: FeatureState;
  showDetail: boolean;
  muted?: boolean;
  compact?: boolean;
}) {
  return (
    <li
      className={`flex items-start gap-3 border-b border-white/[0.06] last:border-0 last:pb-0 first:pt-0 ${
        compact ? "py-3.5 sm:py-4" : "py-4"
      } ${muted && state === "no" ? "opacity-75" : ""}`}
    >
      <StateIcon state={state} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p
            className={`text-sm font-semibold leading-snug sm:text-[0.95rem] ${
              state === "no"
                ? "text-[#9db0d4]"
                : muted
                  ? "text-[#e8eefc]"
                  : "text-[#f4f7ff]"
            }`}
          >
            {label}
          </p>
          {state === "soon" && (
            <span className="inline-flex rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#c5d0ea]">
              Prossimamente
            </span>
          )}
        </div>
        {showDetail && (
          <p className="mt-1.5 text-xs leading-relaxed text-[#a8b4d4] sm:text-[0.8rem]">
            {detail}
          </p>
        )}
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

        {/* Mobile: stacked full cards */}
        <div className="mx-auto mt-10 grid max-w-5xl gap-4 md:hidden">
          <Reveal delayMs={60}>
            <article className="rounded-[1.6rem] border border-white/10 bg-[rgba(16,24,42,0.45)] p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8fa0c4]">
                Ripetizioni tradizionali
              </p>
              <h3 className="mt-2 font-display text-2xl !text-[#c5d0ea]">La sola lezione</h3>
              <ul className="mt-5">
                {FEATURES.map((f) => (
                  <FeatureLine
                    key={f.label}
                    label={f.label}
                    detail={f.detail}
                    state={f.left}
                    showDetail={false}
                    muted
                    compact
                  />
                ))}
              </ul>
            </article>
          </Reveal>
          <Reveal delayMs={100}>
            <article className="relative overflow-hidden rounded-[1.6rem] border border-[rgba(79,124,255,0.55)] bg-[linear-gradient(165deg,rgba(79,124,255,0.22),rgba(16,24,42,0.92)_42%,rgba(12,18,34,0.96))] p-5 shadow-[0_0_0_1px_rgba(79,124,255,0.2),0_22px_60px_rgba(79,124,255,0.22)]">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold">
                ClaudioTutoring
              </p>
              <h3 className="mt-2 font-display text-2xl !text-white">La preparazione completa</h3>
              <ul className="mt-5">
                {FEATURES.map((f) => (
                  <FeatureLine
                    key={f.label}
                    label={f.label}
                    detail={f.detail}
                    state={f.right}
                    showDetail
                    compact
                  />
                ))}
              </ul>
            </article>
          </Reveal>
        </div>

        {/* Desktop: paired rows for perfect horizontal alignment */}
        <Reveal delayMs={80}>
          <div className="mx-auto mt-10 hidden max-w-5xl md:grid md:grid-cols-2 md:gap-x-6 lg:gap-x-7">
            <div className="rounded-t-[1.6rem] border border-b-0 border-white/10 bg-[rgba(16,24,42,0.45)] px-7 pb-3 pt-7">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8fa0c4]">
                Ripetizioni tradizionali
              </p>
              <h3 className="mt-2 font-display text-[1.65rem] !text-[#c5d0ea]">La sola lezione</h3>
            </div>
            <div className="relative overflow-hidden rounded-t-[1.6rem] border border-b-0 border-[rgba(79,124,255,0.55)] bg-[linear-gradient(165deg,rgba(79,124,255,0.22),rgba(16,24,42,0.92)_55%)] px-7 pb-3 pt-7 shadow-[0_0_0_1px_rgba(79,124,255,0.2)]">
              <div
                className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(79,124,255,0.45),transparent_70%)] blur-2xl"
                aria-hidden
              />
              <p className="relative text-[11px] font-bold uppercase tracking-[0.16em] text-gold">
                ClaudioTutoring
              </p>
              <h3 className="relative mt-2 font-display text-[1.65rem] !text-white">
                La preparazione completa
              </h3>
            </div>

            {FEATURES.map((feature, i) => {
              const isLast = i === FEATURES.length - 1;
              return (
                <div key={feature.label} className="contents">
                  <div
                    className={`border border-t-0 border-white/10 bg-[rgba(16,24,42,0.45)] px-7 ${
                      isLast ? "rounded-b-[1.6rem] border-b pb-5" : "border-b-0"
                    }`}
                  >
                    <FeatureLine
                      label={feature.label}
                      detail={feature.detail}
                      state={feature.left}
                      showDetail={false}
                      muted
                      compact
                    />
                  </div>
                  <div
                    className={`border border-t-0 border-[rgba(79,124,255,0.55)] bg-[rgba(12,18,34,0.85)] px-7 ${
                      isLast ? "rounded-b-[1.6rem] border-b pb-5" : "border-b-0"
                    }`}
                  >
                    <FeatureLine
                      label={feature.label}
                      detail={feature.detail}
                      state={feature.right}
                      showDetail
                      compact
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Reveal>

        <p className="mx-auto mt-4 max-w-5xl text-center text-xs leading-relaxed text-[#8fa0c4]">
          Confronto con un servizio che offre solo lezioni individuali, senza piattaforma o
          strumenti didattici aggiuntivi.
        </p>

        <Reveal delayMs={160}>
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
