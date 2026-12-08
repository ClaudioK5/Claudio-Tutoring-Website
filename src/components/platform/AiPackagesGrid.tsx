import Link from "next/link";
import {
  AI_PACKAGES,
  formatEuroPrice,
} from "@/lib/platform/packages";

type Props = {
  /** When true, show included-for-students messaging instead of buy CTAs */
  isStudent?: boolean;
  compact?: boolean;
};

export function AiPackagesGrid({ isStudent = false, compact = false }: Props) {
  return (
    <div className={`grid gap-4 ${compact ? "md:grid-cols-3" : "lg:grid-cols-3"}`}>
      {AI_PACKAGES.map((pack) => {
        const locked = !pack.available;
        return (
          <article
            key={pack.id}
            className={`relative flex flex-col overflow-hidden rounded-[1.6rem] border p-5 sm:p-6 ${
              pack.featured
                ? "border-[rgba(79,124,255,0.45)] bg-[linear-gradient(180deg,rgba(79,124,255,0.18),rgba(16,24,42,0.78))] shadow-[0_18px_50px_rgba(79,124,255,0.16)]"
                : "border-[rgba(148,163,255,0.14)] bg-[rgba(16,24,42,0.58)]"
            }`}
          >
            {pack.badge && (
              <span
                className={`absolute right-4 top-4 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${
                  locked
                    ? "border border-white/15 bg-white/5 text-[#c5d0ea]"
                    : "border border-[rgba(52,211,153,0.35)] bg-[rgba(52,211,153,0.12)] text-[#a7f3d0]"
                }`}
              >
                {pack.badge}
              </span>
            )}
            <h3 className="pr-24 font-display text-xl !text-[#f4f7ff]">{pack.name}</h3>
            <p className="mt-3 font-display text-3xl !text-white">
              {isStudent ? "Incluso" : formatEuroPrice(pack.priceEuro)}
            </p>
            <ul className="mt-5 flex-1 space-y-2.5">
              {pack.bullets.map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-sm text-[#c5d0ea]">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--rp-cyan)]" />
                  {b}
                </li>
              ))}
            </ul>
            <div className="mt-6">
              {isStudent ? (
                <p className="rounded-2xl border border-[rgba(52,211,153,0.25)] bg-[rgba(52,211,153,0.08)] px-4 py-3 text-sm text-[#a7f3d0]">
                  Già incluso nelle tue lezioni.
                </p>
              ) : locked ? (
                <button
                  type="button"
                  disabled
                  className="w-full rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-[#9db0d4]"
                >
                  Prossimamente
                </button>
              ) : (
                <Link
                  href="/area-studente#pacchetti"
                  className="ripasso-btn-primary w-full no-underline"
                >
                  Disponibile a breve
                </Link>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
