import Link from "next/link";
import { Reveal } from "./Reveal";
import { QuizPreview } from "./ripasso/QuizPreview";

export function RipassoTeaser() {
  return (
    <section id="ripasso" className="ripasso-mode py-8 sm:py-10">
      <div className="container-page relative">
        <Reveal>
          <div className="ripasso-glass relative overflow-hidden px-5 py-6 sm:px-8 sm:py-7">
            <div
              className="pointer-events-none absolute -left-16 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(79,124,255,0.35),transparent_70%)] blur-2xl"
              aria-hidden
            />
            <div
              className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.32),transparent_70%)] blur-2xl ripasso-float"
              aria-hidden
            />
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[rgba(99,140,255,0.55)] to-transparent"
              aria-hidden
            />

            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
              <div className="min-w-0 max-w-xl">
                <span className="ripasso-badge">
                  <span
                    className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--rp-cyan)] shadow-[0_0_10px_rgba(34,211,238,0.9)]"
                    aria-hidden
                  />
                  Quiz interattivi · AI
                </span>
                <h2 className="mt-3.5 font-display text-[1.65rem] leading-tight !text-[#f4f7ff] sm:text-[2rem]">
                  Quanto sei pronto per il prossimo esame?
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#c5d0ea] sm:text-[0.95rem]">
                  Carica il tuo materiale universitario e genera quiz personalizzati per verificare
                  la tua preparazione e individuare le tue lacune.
                </p>
                <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8fa0c4]">
                  15 domande · Suggerimenti · Correzioni
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link href="/ripasso-interattivo" className="ripasso-btn-primary no-underline">
                    Genera il tuo quiz gratuito
                  </Link>
                  <span className="text-[11px] font-medium text-[#9db0d4]">
                    Nessuna registrazione richiesta
                  </span>
                </div>
              </div>

              <div className="w-full shrink-0 lg:max-w-[22rem]">
                <QuizPreview variant="compact" />
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
