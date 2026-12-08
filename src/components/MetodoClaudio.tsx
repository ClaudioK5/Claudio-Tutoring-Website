import Image from "next/image";
import { ESERCIZIARI_PRODUCTS } from "@/lib/eserciziari";
import { formatPrice, PRICING } from "@/lib/constants";
import { BookingButton } from "./BookingButton";
import { Reveal } from "./Reveal";

const COVER_SLUGS = [
  "serie-di-fourier",
  "100-limiti",
  "studi-di-funzione",
] as const;

/**
 * Premium “Il metodo” — lesson at the center of the educational ecosystem.
 * Placed with the conversion block (before Perché scegliere → Prezzi).
 */
export function MetodoClaudio() {
  const covers = COVER_SLUGS.map((slug) =>
    ESERCIZIARI_PRODUCTS.find((p) => p.slug === slug),
  ).filter(Boolean);

  return (
    <section id="metodo" className="ripasso-mode relative overflow-hidden py-14 sm:py-16 md:py-20">
      <div
        className="pointer-events-none absolute left-1/2 top-1/3 h-[28rem] w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(79,124,255,0.22),transparent_68%)] blur-2xl"
        aria-hidden
      />

      <div className="container-page relative">
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <p className="ripasso-badge mx-auto">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--rp-cyan)]" aria-hidden />
              IL METODO CLAUDIOTUTORING
            </p>
            <h2 className="mt-5 font-display text-[clamp(1.9rem,4.5vw,3rem)] leading-[1.12] !text-[#f7f9ff]">
              La lezione è solo l&apos;inizio.
              <span className="mt-1 block text-[#9db4ff]">La tua preparazione continua.</span>
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#b7c3e0] sm:text-lg">
              Lezioni personalizzate, intelligenza artificiale e risorse didattiche. Un unico
              percorso verso il tuo prossimo esame — tutto incluso per gli studenti attivi.
            </p>
          </div>
        </Reveal>

        {/* Ecosystem diagram */}
        <Reveal delayMs={80}>
          <div className="relative mx-auto mt-12 max-w-4xl">
            {/* Desktop constellation */}
            <div className="relative mx-auto hidden min-h-[28rem] md:block">
              <div className="metodo-orbit" aria-hidden />
              <div className="metodo-orbit metodo-orbit-delayed" aria-hidden />

              {/* Center: lezione */}
              <div className="absolute left-1/2 top-1/2 z-20 w-[13.5rem] -translate-x-1/2 -translate-y-1/2">
                <div className="metodo-node metodo-node-center text-center">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9db4ff]">
                    Centro
                  </p>
                  <p className="mt-2 font-display text-xl !text-white">Lezione 1:1</p>
                  <p className="mt-1.5 text-xs leading-snug text-[#a8b4d4]">
                    Sul tuo esame, in diretta
                  </p>
                  <div className="relative mx-auto mt-3 h-16 w-full overflow-hidden rounded-xl border border-white/10">
                    <Image
                      src="/images/lavagna-digitale.png"
                      alt=""
                      fill
                      className="object-cover object-left"
                      sizes="220px"
                    />
                  </div>
                </div>
              </div>

              {/* Quiz AI — top */}
              <div className="absolute left-1/2 top-0 z-10 w-[13rem] -translate-x-1/2">
                <div className="metodo-node">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9db4ff]">
                    Quiz AI
                  </p>
                  <p className="mt-1 font-display text-base !text-[#f4f7ff]">Illimitati</p>
                  <p className="mt-2 rounded-lg border border-[rgba(52,211,153,0.3)] bg-[rgba(52,211,153,0.1)] px-2 py-1.5 text-[11px] text-[#a7f3d0]">
                    Analisi 1 · 12/15 ✓
                  </p>
                </div>
              </div>

              {/* Eserciziari — left */}
              <div className="absolute left-0 top-[38%] z-10 w-[12.5rem]">
                <div className="metodo-node">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9db4ff]">
                    Eserciziari
                  </p>
                  <p className="mt-1 font-display text-base !text-[#f4f7ff]">Libreria inclusa</p>
                  <div className="relative mt-3 flex h-16 justify-center">
                    {covers.slice(0, 3).map((p, i) =>
                      p?.coverImage ? (
                        <div
                          key={p.slug}
                          className="absolute bottom-0 w-10 overflow-hidden rounded shadow-lg ring-1 ring-white/20"
                          style={{
                            transform: `translateX(${(i - 1) * 18}px) rotate(${(i - 1) * 8}deg)`,
                            zIndex: i === 1 ? 3 : 1,
                          }}
                        >
                          <Image
                            src={p.coverImage}
                            alt=""
                            width={48}
                            height={64}
                            className="aspect-[3/4] w-full object-cover"
                          />
                        </div>
                      ) : null,
                    )}
                  </div>
                </div>
              </div>

              {/* Materiale — right */}
              <div className="absolute right-0 top-[38%] z-10 w-[12.5rem]">
                <div className="metodo-node">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9db4ff]">
                    Materiale
                  </p>
                  <p className="mt-1 font-display text-base !text-[#f4f7ff]">Su misura</p>
                  <p className="mt-2 truncate rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-[10px] text-[#c5d0ea]">
                    Esercizi_personalizzati.pdf
                  </p>
                </div>
              </div>

              {/* Simulazioni — bottom */}
              <div className="absolute bottom-0 left-1/2 z-10 w-[13rem] -translate-x-1/2">
                <div className="metodo-node relative">
                  <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-[#c5d0ea]">
                    Presto
                  </span>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9db4ff]">
                    Simulazioni AI
                  </p>
                  <p className="mt-1 font-display text-base !text-[#f4f7ff]">In stile esame</p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="metodo-bar h-full w-2/3 rounded-full bg-gradient-to-r from-[var(--rp-blue)] to-[var(--rp-violet)]" />
                  </div>
                </div>
              </div>
            </div>

            {/* Mobile stack */}
            <div className="grid gap-3 md:hidden">
              <div className="metodo-node metodo-node-center text-center">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9db4ff]">
                  Centro · Lezione 1:1
                </p>
                <p className="mt-1 text-sm text-[#a8b4d4]">Sul tuo esame, in diretta</p>
              </div>
              {[
                { k: "Quiz AI", v: "Illimitati tra una lezione e l’altra" },
                { k: "Eserciziari", v: "Accesso completo alla libreria" },
                { k: "Materiale", v: "PDF e schemi sul tuo punto debole" },
                { k: "Simulazioni AI", v: "Prossimamente · stile esame" },
              ].map((row) => (
                <div key={row.k} className="metodo-node flex items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-base !text-[#f4f7ff]">{row.k}</p>
                    <p className="text-xs text-[#a8b4d4]">{row.v}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        <Reveal delayMs={140}>
          <div className="mx-auto mt-10 flex max-w-3xl flex-col items-center gap-4 text-center sm:flex-row sm:justify-between sm:text-left">
            <div>
              <p className="text-sm font-medium text-[#c5d0ea]">
                Tutto incluso nelle tue lezioni ·{" "}
                <span className="text-white">
                  {formatPrice()}/{PRICING.unit}
                </span>
              </p>
              <p className="mt-1 text-xs text-[#8fa0c4]">
                Nessun costo aggiuntivo per gli studenti attivi.
              </p>
            </div>
            <BookingButton className="!px-6 !py-3 !text-sm shrink-0">
              Inizia la tua preparazione
            </BookingButton>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
