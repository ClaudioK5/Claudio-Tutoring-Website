"use client";

import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";

/**
 * Top-right account control: stylized user → /accedi, avatar → /area-studente.
 */
export function NavAccount({ className = "" }: { className?: string }) {
  const { data: session, status } = useSession();
  const user = session?.user;
  const loading = status === "loading";

  if (user?.id) {
    const initial = (user.name || user.email || "S").slice(0, 1).toUpperCase();
    return (
      <Link
        href="/area-studente"
        className={`group relative inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-navy text-white shadow-[0_6px_16px_rgba(16,27,54,0.18)] ring-2 ring-white transition hover:scale-[1.04] ${className}`}
        aria-label="Area Studente"
        title="Area Studente"
      >
        {user.image ? (
          <Image
            src={user.image}
            alt=""
            width={40}
            height={40}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="font-display text-sm font-semibold">{initial}</span>
        )}
      </Link>
    );
  }

  return (
    <Link
      href="/accedi"
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-navy/15 bg-white text-navy shadow-[0_4px_14px_rgba(16,27,54,0.08)] transition hover:border-navy/30 hover:bg-navy hover:text-white hover:shadow-[0_8px_20px_rgba(16,27,54,0.16)] ${
        loading ? "opacity-70" : ""
      } ${className}`}
      aria-label="Accedi"
      title="Accedi"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
        <circle cx="12" cy="8.25" r="3.35" stroke="currentColor" strokeWidth="1.85" />
        <path
          d="M5.25 18.5c1.65-2.75 3.95-4.1 6.75-4.1s5.1 1.35 6.75 4.1"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
        />
      </svg>
    </Link>
  );
}
