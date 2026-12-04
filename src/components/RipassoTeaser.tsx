import Link from "next/link";
import { Reveal } from "./Reveal";
import { QuizPreview } from "./ripasso/QuizPreview";

export function RipassoTeaser() {
  return (
    <section id="ripasso" className="ripasso-mode section-pad">
      <div className="container-page relative">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-12">
          <Reveal>
            <div>
              <span className="ripasso-badge">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--rp-cyan)]" aria-hidden />
                Quiz AI · dai tuoi appunti
              </span>
              <h2 className="mt-5 font-display text-3xl !text-[#f4f7ff] sm:text-4xl lg:text-[2.75rem] lg:leading-tight">
                Ripasso Interattivo
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-[#c5d0ea] sm:text-lg">
                Carica PDF → domande di teoria → vedi le lacune. Un quiz generato sul tuo
                materiale, prima dell&apos;esame.
              </p>
              <div className="mt-8">
                <Link href="/ripasso-interattivo" className="ripasso-btn-primary no-underline">
                  Prova un quiz
                </Link>
              </div>
            </div>
          </Reveal>

          <Reveal delayMs={120}>
            <div className="relative">
              <div className="mb-3 flex items-center justify-between gap-3 px-1">
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9db0d4]">
                  Domanda 2 / 15
                </span>
                <div className="ripasso-progress h-1.5 max-w-[9rem] flex-1">
                  <span style={{ width: "25%" }} />
                </div>
              </div>
              <QuizPreview />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
