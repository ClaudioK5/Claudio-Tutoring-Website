import { BookingButton } from "./BookingButton";
import { Reveal } from "./Reveal";

const perks = [
  {
    title: "Lezione 1:1 sul tuo esame",
    text: "Lavoriamo sul punto in cui ti blocchi, non su un programma generico.",
  },
  {
    title: "Quiz AI illimitati",
    text: "In Area Studente generi ripassi dal tuo materiale, quando vuoi.",
  },
  {
    title: "Eserciziari inclusi",
    text: "Raccolte PDF con soluzioni passo dopo passo — senza pagarle a parte.",
  },
  {
    title: "Materiale dopo l’ora",
    text: "Non resti a mani vuote: schemi, esercizi e pezzi da ripassare da solo.",
  },
  {
    title: "Simulazioni d’esame AI",
    text: "In arrivo nel percorso: prove complete in stile esame, non solo teoria sparsa.",
  },
];

/**
 * Homepage differentiator: lessons come with serious perks —
 * not a bare €25/h call that disappears.
 */
export function LessonPerks() {
  return (
    <section id="con-le-lezioni" className="relative overflow-hidden section-pad">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse 80% 55% at 10% 0%, rgba(53,99,233,0.08), transparent 55%), radial-gradient(ellipse 60% 45% at 95% 100%, rgba(201,164,92,0.1), transparent 50%), linear-gradient(180deg, #f7f5ef 0%, #eef2f8 100%)",
        }}
        aria-hidden
      />

      <div className="container-page">
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16">
          <Reveal>
            <div>
              <p className="eyebrow">Con le lezioni</p>
              <h2 className="mt-3 font-display text-3xl leading-tight text-navy sm:text-4xl md:text-[2.55rem]">
                Non paghi solo un&apos;ora.
                <span className="mt-1 block text-blue">Ti porti dietro tutto il resto.</span>
              </h2>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate sm:text-lg">
                Un tutor da venti-e-passa euro fa la call e sparisce. Con ClaudioTutoring la lezione
                è il centro di un sistema: AI, eserciziari e strumenti che restano tuoi tra un incontro
                e l&apos;altro.
              </p>

              <div className="mt-8 rounded-2xl border border-navy/10 bg-white/70 px-5 py-4 shadow-[0_12px_36px_rgba(16,27,54,0.05)] backdrop-blur-sm">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate">
                  Altri tutor
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate">
                  Un&apos;ora. Poi silenzio. Niente piattaforma, niente ripasso strutturato, niente
                  materiale che cresce con te.
                </p>
              </div>

              <div className="mt-8">
                <BookingButton className="!px-6 !py-3 !text-sm">Prenota una lezione</BookingButton>
              </div>
            </div>
          </Reveal>

          <div className="space-y-0">
            {perks.map((perk, i) => (
              <Reveal key={perk.title} delayMs={60 + i * 55}>
                <div
                  className={`flex gap-4 border-navy/10 py-5 ${
                    i === 0 ? "border-t" : ""
                  } border-b`}
                >
                  <span
                    className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy font-display text-sm text-white"
                    aria-hidden
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="font-display text-xl text-navy">{perk.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate sm:text-[0.95rem]">
                      {perk.text}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
