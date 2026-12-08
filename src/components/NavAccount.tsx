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
        className={`group relative inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-navy/5 ring-1 ring-navy/10 transition hover:ring-navy/25 hover:shadow-[0_8px_20px_rgba(16,27,54,0.12)] ${className}`}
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
          <span className="font-display text-sm font-semibold text-navy">{initial}</span>
        )}
      </Link>
    );
  }

  return (
    <Link
      href="/accedi"
      className={`inline-flex h-10 w-10 items-center justify-center rounded-full border border-navy/10 bg-white text-navy transition hover:border-navy/20 hover:bg-navy/[0.03] hover:shadow-[0_8px_20px_rgba(16,27,54,0.08)] ${
        loading ? "opacity-70" : ""
      } ${className}`}
      aria-label="Accedi"
      title="Accedi"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
        <circle cx="12" cy="8.5" r="3.25" stroke="currentColor" strokeWidth="1.75" />
        <path
          d="M5.5 18.25c1.6-2.6 3.85-3.9 6.5-3.9s4.9 1.3 6.5 3.9"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
    </Link>
  );
}
