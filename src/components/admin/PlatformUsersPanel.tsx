"use client";

import { useCallback, useState, useTransition } from "react";
import {
  adminCreateCode,
  adminRevokeCode,
  adminSetAccessLevel,
} from "@/lib/platform/admin-actions";
import type { ActivationCode, PlatformUser } from "@/lib/platform/types";

type Props = {
  initialUsers: PlatformUser[];
  initialCodes: ActivationCode[];
};

export function PlatformUsersPanel({ initialUsers, initialCodes }: Props) {
  const [users, setUsers] = useState(initialUsers);
  const [codes, setCodes] = useState(initialCodes);
  const [toast, setToast] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  }, []);

  function createCode() {
    startTransition(async () => {
      try {
        const code = await adminCreateCode();
        setCodes((prev) => [code, ...prev]);
        await navigator.clipboard.writeText(code.code);
        showToast(`Codice ${code.code} creato e copiato`);
      } catch {
        showToast("Errore nella creazione del codice");
      }
    });
  }

  function revoke(id: string) {
    startTransition(async () => {
      const updated = await adminRevokeCode(id);
      if (updated) {
        setCodes((prev) => prev.map((c) => (c.id === id ? updated : c)));
        showToast("Codice revocato");
      }
    });
  }

  function toggleAccess(user: PlatformUser) {
    const next = user.accessLevel === "student" ? "standard" : "student";
    startTransition(async () => {
      const updated = await adminSetAccessLevel(user.id, next);
      if (updated) {
        setUsers((prev) => prev.map((u) => (u.id === user.id ? updated : u)));
        showToast(
          next === "student"
            ? `${user.email} → Studente Claudio`
            : `${user.email} → Utente Standard`,
        );
      }
    });
  }

  return (
    <section className="mt-10 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate">
            Gestione Studenti
          </p>
          <h2 className="mt-1 font-display text-2xl text-navy">Account Google & codici</h2>
        </div>
        <button
          type="button"
          onClick={createCode}
          disabled={pending}
          className="rounded-full bg-navy px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          Genera codice attivazione
        </button>
      </div>

      {toast && (
        <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-900">
          {toast}
        </p>
      )}

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-navy/10 text-xs uppercase tracking-wide text-slate">
              <th className="pb-2 pr-3 font-semibold">Utente</th>
              <th className="pb-2 pr-3 font-semibold">Livello</th>
              <th className="pb-2 pr-3 font-semibold">Crediti</th>
              <th className="pb-2 font-semibold">Azione</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 && (
              <tr>
                <td colSpan={4} className="py-6 text-slate">
                  Nessun account Google registrato ancora.
                </td>
              </tr>
            )}
            {users.map((u) => (
              <tr key={u.id} className="border-b border-navy/5">
                <td className="py-3 pr-3">
                  <p className="font-medium text-navy">{u.name || "—"}</p>
                  <p className="text-xs text-slate">{u.email}</p>
                </td>
                <td className="py-3 pr-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                      u.accessLevel === "student"
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-navy/5 text-navy"
                    }`}
                  >
                    {u.accessLevel === "student" ? "Studente" : "Standard"}
                  </span>
                </td>
                <td className="py-3 pr-3 text-slate">
                  {u.freeQuizCredits} free · {u.paidQuizCredits} paid
                </td>
                <td className="py-3">
                  <button
                    type="button"
                    onClick={() => toggleAccess(u)}
                    disabled={pending}
                    className="text-sm font-semibold text-blue hover:underline disabled:opacity-50"
                  >
                    {u.accessLevel === "student" ? "Torna Standard" : "Attiva Studente"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="mt-8 font-display text-lg text-navy">Codici di attivazione</h3>
      <ul className="mt-3 divide-y divide-navy/5">
        {codes.length === 0 && (
          <li className="py-4 text-sm text-slate">Nessun codice generato.</li>
        )}
        {codes.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p className="font-mono text-sm font-semibold tracking-wide text-navy">{c.code}</p>
              <p className="text-xs text-slate">
                {c.redeemedAt
                  ? `Riscattato · ${new Date(c.redeemedAt).toLocaleString("it-IT")}`
                  : c.revokedAt
                    ? "Revocato"
                    : "Disponibile"}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                className="rounded-full border border-navy/10 px-3 py-1.5 text-xs font-semibold text-navy"
                onClick={() => navigator.clipboard.writeText(c.code)}
              >
                Copia
              </button>
              {!c.redeemedAt && !c.revokedAt && (
                <button
                  type="button"
                  onClick={() => revoke(c.id)}
                  disabled={pending}
                  className="rounded-full border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700"
                >
                  Revoca
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
