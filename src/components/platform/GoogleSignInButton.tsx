import { signInWithGoogle } from "@/lib/platform/actions";

export function GoogleSignInButton({
  callbackUrl = "/area-studente",
  label = "Continua con Google",
  variant = "light",
}: {
  callbackUrl?: string;
  label?: string;
  variant?: "light" | "dark";
}) {
  const className =
    variant === "dark"
      ? "group flex w-full items-center justify-center gap-3 rounded-2xl border border-white/15 bg-white px-5 py-3.5 text-sm font-semibold text-navy shadow-[0_14px_40px_rgba(3,8,22,0.35)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_48px_rgba(79,124,255,0.25)]"
      : "group flex w-full items-center justify-center gap-3 rounded-2xl border border-navy/10 bg-white px-5 py-3.5 text-sm font-semibold text-navy shadow-[0_10px_30px_rgba(16,27,54,0.06)] transition hover:-translate-y-0.5 hover:border-navy/20 hover:shadow-[0_16px_36px_rgba(16,27,54,0.1)]";

  return (
    <form action={signInWithGoogle.bind(null, callbackUrl)}>
      <button type="submit" className={className}>
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
          <path
            fill="#FFC107"
            d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z"
          />
          <path
            fill="#FF3D00"
            d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c3 0 5.8 1.1 7.9 3l5.7-5.7C34.2 6.1 29.4 4 24 4 16.1 4 9.2 8.5 6.3 14.7z"
          />
          <path
            fill="#4CAF50"
            d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.3 35.9 26.8 37 24 37c-5.3 0-9.7-3.1-11.3-7.5l-6.5 5C9.1 39.5 16 44 24 44z"
          />
          <path
            fill="#1976D2"
            d="M43.6 20.5H42V20H24v8h11.3c-1.1 3.2-3.5 5.7-6.5 7.1l.1.1 6.2 5.2C36.8 39.2 44 34 44 24c0-1.2-.1-2.3-.4-3.5z"
          />
        </svg>
        <span>{label}</span>
      </button>
    </form>
  );
}
