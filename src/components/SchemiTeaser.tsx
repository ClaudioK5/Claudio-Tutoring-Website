import Link from "next/link";
import { Reveal } from "./Reveal";

export function SchemiTeaser() {
  return (
    <section id="schemi-e-formulari" className="schemi-mode py-8 sm:py-10">
      <div className="container-page relative">
        <Reveal>
          <div className="schemi-card relative overflow-hidden px-5 py-6 sm:px-8 sm:py-7">
            <div
              className="pointer-events-none absolute -left-16 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(8,127,91,0.4),transparent_70%)] blur-2xl"
              aria-hidden
            />
            <div
              className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-[radial-gradient(circle,rgba(110,231,183,0.22),transparent_70%)] blur-2xl"
              aria-hidden
            />

            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
              <div className="min-w-0 max-w-xl">
                <span className="schemi-badge">
                  <span className="schemi-badge-dot" aria-hidden />
                  Schemi e Formulari · AI
                </span>
                <h2 className="mt-3.5 font-display text-[1.65rem] leading-tight !text-[#F1F5F3] sm:text-[2rem]">
                  Tutto ciò che ti serve. In poche pagine.
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#A6C4BA] sm:text-[0.95rem]">
                  Trasforma appunti e dispense in PDF premium da studiare, ripassare e
                  stampare — con formule in LaTeX e layout ClaudioTutoring.
                </p>
                <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7fa898]">
                  Formulario · Schema · Riassunto · Completo
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link href="/schemi-e-formulari" className="schemi-btn-primary no-underline">
                    Crea il tuo formulario
                  </Link>
                  <span className="text-[11px] font-medium text-[#A6C4BA]">
                    Incluso per gli studenti ClaudioTutoring
                  </span>
                </div>
              </div>

              <div className="w-full shrink-0 lg:max-w-[18rem]">
                <div className="rounded-2xl border border-[#28483D] bg-[#0d241d] p-4 shadow-[0_18px_40px_rgba(0,0,0,0.25)]">
                  <div className="rounded-lg border border-[#087F5B]/40 bg-[#fcfdfc] px-3 py-3 text-[#14241e]">
                    <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#087F5B]">
                      Formulario · Analisi 1
                    </p>
                    <p className="mt-2 font-serif text-sm font-bold leading-snug">
                      Limiti e derivate
                    </p>
                    <div className="mt-3 space-y-1.5 text-[10px] leading-snug text-[#3d5a4e]">
                      <p>lim sin x / x = 1</p>
                      <p>(f·g)′ = f′g + fg′</p>
                      <p>Teorema di Rolle · condizioni</p>
                    </div>
                  </div>
                  <p className="mt-3 text-center text-[10px] font-medium text-[#A6C4BA]">
                    Anteprima layout stampa
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
