"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { redeemStudentCodeAction } from "@/lib/platform/actions";

export function RedeemCodeForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    startTransition(async () => {
      const res = await redeemStudentCodeAction(code);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setMessage("Accesso studente attivato. Benvenuto.");
      setCode("");
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="mt-5 space-y-3">
      <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#9db0d4]">
        Codice di attivazione
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="CT-XXXX-XXXX"
          className="min-w-0 flex-1 rounded-2xl border border-[rgba(148,163,255,0.2)] bg-[rgba(7,10,18,0.55)] px-4 py-3.5 font-mono text-sm tracking-[0.12em] text-[#f4f7ff] outline-none transition placeholder:text-[#6b7a9a] focus:border-[rgba(79,124,255,0.55)] focus:ring-4 focus:ring-[rgba(79,124,255,0.12)]"
          autoComplete="off"
          spellCheck={false}
        />
        <button
          type="submit"
          disabled={pending || code.trim().length < 6}
          className="ripasso-btn-primary shrink-0 disabled:opacity-40"
        >
          {pending ? "Attivo…" : "Attiva accesso studente"}
        </button>
      </div>
      {error && (
        <p className="text-sm font-medium text-[#fecdd3]">{error}</p>
      )}
      {message && (
        <p className="text-sm font-medium text-[#a7f3d0]">{message}</p>
      )}
    </form>
  );
}
