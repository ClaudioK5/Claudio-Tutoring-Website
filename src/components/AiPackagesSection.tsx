import { Reveal } from "./Reveal";
import { AiPackagesGrid } from "./platform/AiPackagesGrid";

export function AiPackagesSection() {
  return (
    <section id="pacchetti-ai" className="ripasso-mode section-pad">
      <div className="container-page relative">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="ripasso-badge">Preparazione Esame AI</p>
            <h2 className="mt-5 font-display text-3xl !text-[#f4f7ff] sm:text-4xl">
              Pacchetti per chi non fa lezioni con noi
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#c5d0ea]">
              Se sei già studente ClaudioTutoring, Quiz AI ed eserciziari sono inclusi nelle
              lezioni. Per tutti gli altri: pacchetti una tantum, senza abbonamento.
            </p>
          </div>
        </Reveal>
        <div className="mt-10">
          <AiPackagesGrid />
        </div>
      </div>
    </section>
  );
}
