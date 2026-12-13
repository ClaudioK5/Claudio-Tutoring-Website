import Image from "next/image";
import Link from "next/link";
import { AiPackagesGrid } from "./AiPackagesGrid";
import { RedeemCodeForm } from "./RedeemCodeForm";
import { EserciziarioAiHistory } from "./EserciziarioAiHistory";
import { SchemiHistory } from "./SchemiHistory";
import { SignOutButton } from "./SignOutButton";
import type { PlatformUser, QuizGenerationRow } from "@/lib/platform/types";
import { isStudent, totalQuizCredits } from "@/lib/platform/types";
import type { EserciziarioDocumentRow } from "@/lib/eserciziari-ai/types";
import type { SchemaDocumentRow } from "@/lib/schemi/types";

type Props = {
  user: PlatformUser;
  quizzes: QuizGenerationRow[];
  schemi: SchemaDocumentRow[];
  eserciziariAi: EserciziarioDocumentRow[];
};

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("it-IT", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function firstName(user: PlatformUser) {
  return user.name?.split(" ")[0] || "studente";
}

export function AreaStudenteDashboard({
  user,
  quizzes,
  schemi,
  eserciziariAi,
}: Props) {
  const student = isStudent(user);
  const credits = totalQuizCredits(user);
  const avgScore =
    quizzes.filter((q) => q.scorePercent != null).length > 0
      ? Math.round(
          quizzes
            .filter((q) => q.scorePercent != null)
            .reduce((sum, q) => sum + (q.scorePercent ?? 0), 0) /
            quizzes.filter((q) => q.scorePercent != null).length,
        )
      : null;

  return (
    <div className="ripasso-mode as-shell min-h-[78vh]">
      {/* Immersive welcome */}
      <section className="relative overflow-hidden">
        <div className="as-hero-mesh" aria-hidden />
        <div className="as-hero-sheen" aria-hidden />

        <div className="container-page relative pb-12 pt-10 sm:pb-16 sm:pt-14">
          <div className="as-enter flex flex-wrap items-center justify-between gap-4">
            <p className="font-display text-[clamp(1.65rem,4vw,2.35rem)] tracking-tight !text-[#f4f7ff]">
              ClaudioTutoring
            </p>
            <SignOutButton className="rounded-full border border-white/12 bg-white/[0.04] px-4 py-2 text-sm font-medium text-[#c5d0ea] transition hover:border-white/25 hover:bg-white/[0.08] hover:text-white" />
          </div>

          <div className="mt-10 grid items-end gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-14">
            <div className="as-enter as-enter-delay-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#9db4ff]">
                Area Studente
              </p>
              <h1 className="mt-4 font-display text-[clamp(2.4rem,6vw,3.75rem)] leading-[1.05] !text-[#f7f9ff]">
                Ciao, {firstName(user)}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#b7c3e0] sm:text-lg">
                {student
                  ? "Il tuo atelier di preparazione: quiz, schemi, eserciziari e strumenti inclusi nelle lezioni."
                  : "Il tuo spazio di preparazione agli esami. Genera quiz e schemi, gestisci i crediti e sblocca l’accesso studente."}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                {student ? (
                  <span className="as-badge-student">
                    <span className="as-badge-dot" />
                    Studente ClaudioTutoring
                  </span>
                ) : (
                  <span className="as-badge-standard">Utente Standard</span>
                )}
                <span className="text-sm text-[#8fa0c4]">{user.email}</span>
              </div>

              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/ripasso-interattivo" className="ripasso-btn-primary no-underline">
                  Genera un quiz
                </Link>
                <Link href="/schemi-e-formulari" className="ripasso-btn-secondary no-underline">
                  Crea uno schema
                </Link>
                <Link href="/eserciziari" className="ripasso-btn-secondary no-underline">
                  Sfoglia eserciziari
                </Link>
                {!student && (
                  <a href="#attivazione" className="ripasso-btn-secondary no-underline">
                    Ho un codice
                  </a>
                )}
              </div>
            </div>

            {/* Membership / credits portrait */}
            <div className="as-enter as-enter-delay-2 as-portrait">
              <div className="flex items-center gap-4">
                <div className="relative h-[4.5rem] w-[4.5rem] shrink-0 overflow-hidden rounded-[1.35rem] ring-1 ring-white/20 sm:h-20 sm:w-20">
                  {user.image ? (
                    <Image
                      src={user.image}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="80px"
                      priority
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[rgba(79,124,255,0.22)] font-display text-3xl text-white">
                      {(user.name || user.email).slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9db4ff]">
                    Accesso Quiz AI
                  </p>
                  {student ? (
                    <>
                      <p className="mt-1 font-display text-3xl !text-white sm:text-4xl">
                        Illimitato
                      </p>
                      <p className="mt-1 text-sm text-[#a8b4d4]">Incluso nelle tue lezioni</p>
                    </>
                  ) : (
                    <>
                      <p className="mt-1 font-display text-3xl !text-white sm:text-4xl">
                        {Number.isFinite(credits) ? credits : 0}
                        <span className="ml-2 text-base font-sans font-medium text-[#9db0d4]">
                          quiz
                        </span>
                      </p>
                      <p className="mt-1 text-sm text-[#a8b4d4]">crediti rimanenti</p>
                    </>
                  )}
                </div>
              </div>

              {!student && (
                <dl className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5">
                  <div>
                    <dt className="text-[11px] uppercase tracking-[0.14em] text-[#8fa0c4]">
                      Gratuiti
                    </dt>
                    <dd className="mt-1 font-display text-2xl !text-[#f4f7ff]">
                      {user.freeQuizCredits}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-[0.14em] text-[#8fa0c4]">
                      Acquistati
                    </dt>
                    <dd className="mt-1 font-display text-2xl !text-[#f4f7ff]">
                      {user.paidQuizCredits}
                    </dd>
                  </div>
                </dl>
              )}

              {student && (
                <p className="mt-6 border-t border-white/10 pt-5 text-sm leading-relaxed text-[#c5d0ea]">
                  Quiz, schemi e formulari, eserciziari: tutto incluso, senza costi aggiuntivi.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Tools */}
      <section className="container-page pb-4 pt-2 sm:pb-6">
        <div className="as-enter as-enter-delay-3 mb-5 flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9db4ff]">
              Strumenti
            </p>
            <h2 className="mt-2 font-display text-2xl !text-[#f4f7ff] sm:text-3xl">
              Continua a prepararti
            </h2>
          </div>
          {avgScore != null && (
            <p className="hidden text-sm text-[#8fa0c4] sm:block">
              Media recente{" "}
              <span className="font-semibold text-[#c7d6ff]">{avgScore}%</span>
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <ToolTile
            href="/ripasso-interattivo"
            eyebrow="Quiz"
            title="Ripasso interattivo"
            body={
              student
                ? "Genera quiz illimitati dal tuo materiale, quando vuoi."
                : "Carica le dispense e ricevi un quiz mirato in pochi minuti."
            }
            cta="Apri Quiz"
            delay="as-enter-delay-3"
            featured
          />
          <ToolTile
            href="/crea-eserciziario"
            eyebrow="Personalizzato"
            title="Eserciziario personalizzato"
            body={
              student
                ? "Esercizi originali sul tuo argomento — generazioni illimitate."
                : "Crea eserciziari personalizzati con soluzioni e PDF stampabile."
            }
            cta="Crea eserciziario"
            delay="as-enter-delay-4"
          />
          <ToolTile
            href="/schemi-e-formulari"
            eyebrow="PDF"
            title="Schemi e Formulari"
            body={
              student
                ? "PDF stampabili dal tuo materiale — generazioni illimitate."
                : "Crea formulari dal tuo materiale. Accedi con Google per salvare i PDF."
            }
            cta="Crea documento"
            delay="as-enter-delay-5"
          />
          <ToolTile
            href="/eserciziari"
            eyebrow="Catalogo"
            title="Eserciziari"
            body={
              student
                ? "Scarica gratis tutte le raccolte incluse nelle lezioni."
                : "Esercizi a difficoltà crescente con soluzioni passo dopo passo."
            }
            cta={student ? "Scarica incluso" : "Vai al catalogo"}
            delay="as-enter-delay-5"
          />
        </div>
      </section>

      <EserciziarioAiHistory initial={eserciziariAi} />
      <SchemiHistory initial={schemi} />

      {/* History */}
      <section className="container-page py-8 sm:py-10">
        <div className="as-panel as-enter as-enter-delay-4 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-5 sm:px-7">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9db4ff]">
                Attività
              </p>
              <h2 className="mt-1 font-display text-xl !text-[#f4f7ff] sm:text-2xl">
                Quiz recenti
              </h2>
            </div>
            <Link
              href="/ripasso-interattivo"
              className="text-sm font-semibold text-[var(--rp-cyan)] transition hover:text-white"
            >
              Nuovo quiz →
            </Link>
          </div>

          {quizzes.length === 0 ? (
            <div className="px-5 py-14 text-center sm:px-7">
              <p className="font-display text-2xl !text-[#f4f7ff]">Il tuo primo quiz ti aspetta</p>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#a8b4d4]">
                Carica il materiale dell’esame e genera un ripasso personalizzato. Lo ritroverai
                qui.
              </p>
              <Link
                href="/ripasso-interattivo"
                className="ripasso-btn-primary mt-7 inline-flex no-underline"
              >
                Inizia ora
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.05]">
              {quizzes.map((q) => (
                <li
                  key={q.id}
                  className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-white/[0.025] sm:px-7"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium !text-[#f4f7ff]">
                      {q.subjectTitle || "Quiz di teoria"}
                    </p>
                    <p className="mt-0.5 text-xs text-[#8fa0c4]">
                      {formatDate(q.createdAt)} · {q.questionCount} domande
                    </p>
                  </div>
                  {q.scorePercent != null ? (
                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold tabular-nums ${
                        q.scorePercent >= 70
                          ? "border border-[rgba(52,211,153,0.35)] bg-[rgba(52,211,153,0.1)] text-[#a7f3d0]"
                          : "border border-[rgba(148,163,255,0.28)] bg-[rgba(79,124,255,0.1)] text-[#c7d6ff]"
                      }`}
                    >
                      {q.scorePercent}%
                    </span>
                  ) : (
                    <span className="shrink-0 text-xs text-[#8fa0c4]">Generato</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Activation */}
      {!student && (
        <section id="attivazione" className="container-page pb-8 sm:pb-10">
          <div className="as-invite as-enter as-enter-delay-5 relative overflow-hidden px-5 py-8 sm:px-8 sm:py-10">
            <div className="as-invite-glow" aria-hidden />
            <div className="relative max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--rp-cyan)]">
                Invito privato
              </p>
              <h2 className="mt-3 font-display text-3xl !text-[#f4f7ff] sm:text-4xl">
                Sei già uno studente ClaudioTutoring?
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#c5d0ea] sm:text-base">
                Inserisci il codice ricevuto dal tuo tutor. Attivi all’istante quiz illimitati e
                eserciziari inclusi nelle lezioni — senza pagamenti aggiuntivi.
              </p>
              <RedeemCodeForm />
            </div>
          </div>
        </section>
      )}

      {/* Packages */}
      <section id="pacchetti" className="container-page pb-16 sm:pb-20">
        <div className="mb-6 max-w-2xl as-enter">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9db4ff]">
            Pacchetti Preparazione Esame AI
          </p>
          <h2 className="mt-2 font-display text-2xl !text-[#f4f7ff] sm:text-3xl">
            {student ? "Già incluso per te" : "Continua a prepararti"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#a8b4d4]">
            {student
              ? "Come studente attivo non ti serve acquistare pacchetti aggiuntivi."
              : "Quando i crediti gratuiti finiscono, aggiungi Quiz AI con un pagamento unico."}
          </p>
        </div>
        <AiPackagesGrid isStudent={student} />
        {!student && (
          <p className="mt-5 text-center text-xs text-[#8fa0c4]">
            I pagamenti Lava.top saranno attivati a breve. Per ora usa i crediti gratuiti o
            contattaci.
          </p>
        )}
      </section>
    </div>
  );
}

function ToolTile({
  href,
  eyebrow,
  title,
  body,
  cta,
  delay,
  featured,
  muted,
}: {
  href: string;
  eyebrow: string;
  title: string;
  body: string;
  cta: string;
  delay?: string;
  featured?: boolean;
  muted?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`as-tool as-enter group block no-underline ${delay ?? ""} ${
        featured ? "as-tool-featured" : ""
      } ${muted ? "as-tool-muted" : ""}`}
    >
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9db4ff]">
        {eyebrow}
      </p>
      <h3 className="mt-3 font-display text-xl !text-[#f4f7ff] sm:text-2xl">{title}</h3>
      <p className="mt-3 flex-1 text-sm leading-relaxed text-[#a8b4d4]">{body}</p>
      <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#c7d6ff] transition group-hover:gap-3 group-hover:text-white">
        {cta}
        <span aria-hidden>→</span>
      </span>
    </Link>
  );
}
