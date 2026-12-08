import Image from "next/image";
import { ESERCIZIARI_PRODUCTS } from "@/lib/eserciziari";
import { formatPrice, PRICING } from "@/lib/constants";
import { BookingButton } from "./BookingButton";
import { Reveal } from "./Reveal";
import { QuizPreview } from "./ripasso/QuizPreview";

const COVER_SLUGS = [
  "serie-di-fourier",
  "100-limiti",
  "sistemi-lineari-rouche-capelli",
  "studi-di-funzione",
] as const;

/**
 * Premium educational ecosystem — primary differentiator near top of homepage.
 */
export function LessonPerks() {
  const covers = COVER_SLUGS.map((slug) =>
    ESERCIZIARI_PRODUCTS.find((p) => p.slug === slug),
  ).filter(Boolean);

  return (
    <section id="con-le-lezioni" className="ripasso-mode relative overflow-hidden py-14 sm:py-16 md:py-20">
      <div
        className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(79,124,255,0.28),transparent_70%)] blur-2xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-16 bottom-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.22),transparent_70%)] blur-2xl"
        aria-hidden
      />

      <div className="container-page relative">
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <p className="ripasso-badge mx-auto">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--rp-cyan)]" aria-hidden />
              AI-POWERED EDUCATION
            </p>
            <h2 className="mt-5 font-display text-[clamp(1.85rem,4.5vw,3rem)] leading-[1.12] !text-[#f7f9ff]">
              Molto più di una lezione.
              <span className="mt-1 block text-[#9db4ff]">
                Un intero ecosistema per il tuo esame.
              </span>
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#b7c3e0] sm:text-lg">
              L&apos;esperienza di un tutor specializzato, la potenza dell&apos;intelligenza
              artificiale e tutti gli strumenti per la tua preparazione universitaria. Tutto
              incluso nelle tue lezioni.
            </p>
          </div>
        </Reveal>

        {/* Bento */}
        <div className="mt-10 grid gap-4 md:grid-cols-12 md:gap-5">
          {/* Quiz AI — wide */}
          <Reveal delayMs={60} className="md:col-span-7">
            <article className="eco-tile group relative flex h-full flex-col overflow-hidden p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9db4ff]">
                    Quiz AI
                  </p>
                  <h3 className="mt-2 font-display text-2xl !text-[#f4f7ff]">
                    Allenati quando vuoi
                  </h3>
                  <p className="mt-1.5 text-sm text-[#a8b4d4]">
                    Quiz illimitati dal tuo materiale, in Area Studente.
                  </p>
                </div>
                <span className="rounded-full border border-[rgba(52,211,153,0.35)] bg-[rgba(52,211,153,0.12)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#a7f3d0]">
                  Incluso
                </span>
              </div>
              <div className="mt-5 origin-top scale-[0.98] transition duration-300 group-hover:scale-100">
                <QuizPreview variant="compact" />
              </div>
            </article>
          </Reveal>

          {/* Lezioni 1:1 */}
          <Reveal delayMs={100} className="md:col-span-5">
            <article className="eco-tile group relative flex h-full flex-col overflow-hidden p-5 sm:p-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9db4ff]">
                Lezioni 1:1
              </p>
              <h3 className="mt-2 font-display text-2xl !text-[#f4f7ff]">
                Il tuo esame, in diretta
              </h3>
              <p className="mt-1.5 text-sm text-[#a8b4d4]">
                Percorso personalizzato, lavagna digitale, focus sullo scritto.
              </p>
              <div className="relative mt-5 flex-1 overflow-hidden rounded-2xl border border-white/10 bg-black/20">
                <Image
                  src="/images/lavagna-digitale.png"
                  alt="Lavagna digitale durante una lezione"
                  width={640}
                  height={400}
                  className="h-full min-h-[11rem] w-full object-cover object-left transition duration-500 group-hover:scale-[1.03]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070a12]/80 via-transparent to-transparent" />
              </div>
            </article>
          </Reveal>

          {/* Eserciziari covers */}
          <Reveal delayMs={120} className="md:col-span-5">
            <article className="eco-tile group relative overflow-hidden p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9db4ff]">
                    Eserciziari
                  </p>
                  <h3 className="mt-2 font-display text-2xl !text-[#f4f7ff]">
                    Libreria in crescita
                  </h3>
                  <p className="mt-1.5 text-sm text-[#a8b4d4]">
                    Accesso completo incluso per gli studenti attivi.
                  </p>
                </div>
              </div>
              <div className="relative mx-auto mt-6 flex h-44 max-w-[17rem] items-end justify-center sm:h-48">
                {covers.map((product, i) => {
                  if (!product?.coverImage) return null;
                  const offsets = [
                    "-rotate-12 -translate-x-10 translate-y-3",
                    "rotate-0 z-10 -translate-y-1",
                    "rotate-10 translate-x-10 translate-y-3",
                    "hidden",
                  ];
                  return (
                    <div
                      key={product.slug}
                      className={`absolute bottom-0 w-[6.5rem] overflow-hidden rounded-lg shadow-[0_18px_40px_rgba(0,0,0,0.45)] ring-1 ring-white/15 transition duration-400 group-hover:-translate-y-2 sm:w-28 ${offsets[i] ?? ""}`}
                    >
                      <Image
                        src={product.coverImage}
                        alt={product.title}
                        width={140}
                        height={186}
                        className="aspect-[3/4] w-full object-cover"
                      />
                    </div>
                  );
                })}
              </div>
            </article>
          </Reveal>

          {/* Simulazioni */}
          <Reveal delayMs={150} className="md:col-span-3">
            <article className="eco-tile relative flex h-full min-h-[14rem] flex-col overflow-hidden p-5">
              <span className="absolute right-4 top-4 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#c5d0ea]">
                Prossimamente
              </span>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9db4ff]">
                Simulazioni AI
              </p>
              <h3 className="mt-2 font-display text-xl !text-[#f4f7ff]">
                Prove in stile esame
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#a8b4d4]">
                Dai tuoi esami universitari a nuove tracce personalizzate.
              </p>
              <div className="mt-4 space-y-2">
                <div className="h-2 rounded-full bg-white/10">
                  <div className="h-full w-[72%] rounded-full bg-gradient-to-r from-[var(--rp-blue)] to-[var(--rp-violet)]" />
                </div>
                <p className="text-[11px] font-medium text-[#8fa0c4]">Generazione mock exam…</p>
              </div>
            </article>
          </Reveal>

          {/* Materiale su misura */}
          <Reveal delayMs={180} className="md:col-span-4">
            <article className="eco-tile group relative flex h-full flex-col overflow-hidden p-5 sm:p-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9db4ff]">
                Materiale su misura
              </p>
              <h3 className="mt-2 font-display text-xl !text-[#f4f7ff] sm:text-2xl">
                Dopo l&apos;ora, continui
              </h3>
              <p className="mt-1.5 text-sm text-[#a8b4d4]">
                Esercizi e soluzioni pensati sul tuo punto debole.
              </p>
              <div className="relative mt-5 overflow-hidden rounded-2xl border border-white/10 bg-[linear-gradient(160deg,#121a2e,#0a1020)] p-4 shadow-inner transition group-hover:border-[rgba(79,124,255,0.35)]">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-[#c7d6ff]">
                    Esercizi_personalizzati.pdf
                  </p>
                  <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-[#8fa0c4]">
                    PDF
                  </span>
                </div>
                <p className="mt-3 font-display text-lg !text-[#f4f7ff]">
                  ∫₀¹ x² dx = ⅓
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#a8b4d4]">
                  Soluzione passo dopo passo · schemi e formulari utili in sede d&apos;esame.
                </p>
              </div>
            </article>
          </Reveal>
        </div>

        {/* CTA band */}
        <Reveal delayMs={200}>
          <div className="eco-cta mt-8 flex flex-col items-center gap-5 px-5 py-7 text-center sm:px-8 sm:py-8 md:flex-row md:items-center md:justify-between md:text-left">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--rp-cyan)]">
                Tutto incluso per gli studenti attivi
              </p>
              <p className="mt-2 font-display text-3xl !text-white sm:text-4xl">
                {formatPrice()}/{PRICING.unit}
              </p>
              <p className="mt-2 text-sm text-[#a8b4d4]">
                Nessun abbonamento. Nessun costo aggiuntivo per Quiz AI ed eserciziari.
              </p>
            </div>
            <BookingButton className="!px-7 !py-3.5 !text-[0.95rem] shrink-0">
              Prenota la tua prima lezione
            </BookingButton>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
