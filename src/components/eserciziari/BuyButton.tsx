"use client";

import { useState } from "react";
import type { EserciziarioProduct } from "@/lib/eserciziari";
import { ESERCIZIARI_CHECKOUT_ENABLED } from "@/lib/eserciziari";
import {
  requestEserciziarioCheckout,
  requestStudentFreeDownload,
} from "@/lib/eserciziari/actions";

export function BuyButton({
  product,
  isTutoringStudent = false,
}: {
  product: EserciziarioProduct;
  isTutoringStudent?: boolean;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const canBuy = ESERCIZIARI_CHECKOUT_ENABLED;

  async function handleBuy() {
    setPending(true);
    setMessage(null);

    if (isTutoringStudent) {
      const res = await requestStudentFreeDownload(product.slug);
      setPending(false);
      if (!res.ok) {
        if ("needAuth" in res && res.needAuth) {
          window.location.href = `/accedi?callbackUrl=${encodeURIComponent(`/eserciziari/${product.slug}`)}`;
          return;
        }
        setMessage(res.error);
        return;
      }
      window.location.href = res.downloadUrl;
      return;
    }

    if (!canBuy) {
      setPending(false);
      setMessage("Disponibile a breve: stiamo finalizzando i PDF e i pagamenti sicuri.");
      return;
    }
    const res = await requestEserciziarioCheckout(product.slug);
    setPending(false);
    if (!res.ok) {
      setMessage(res.error);
      return;
    }
    window.location.href = res.checkoutUrl;
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleBuy}
        disabled={pending || (!isTutoringStudent && !canBuy)}
        className="btn-primary w-full !rounded-2xl !py-3.5 !text-[0.95rem] disabled:opacity-70"
      >
        {pending
          ? isTutoringStudent
            ? "Preparo il download…"
            : "Reindirizzamento a Stripe…"
          : isTutoringStudent
            ? "Scarica gratis (incluso)"
            : "Acquista ora"}
      </button>
      {isTutoringStudent && (
        <p className="mt-2.5 text-center text-sm leading-snug text-emerald-800">
          Incluso nelle tue lezioni ClaudioTutoring.
        </p>
      )}
      {!isTutoringStudent && !canBuy && (
        <p className="mt-2.5 text-center text-sm leading-snug text-slate">
          <span className="font-semibold text-navy">Presto disponibile.</span> Acquisto e download
          in attivazione.
        </p>
      )}
      {!isTutoringStudent && canBuy && product.status === "draft" && (
        <p className="mt-2.5 text-center text-xs leading-snug text-slate">
          Pagamento in modalità test · download PDF in attivazione.
        </p>
      )}
      {message && (
        <p
          role="status"
          className="mt-3 rounded-xl bg-amber-50 px-3.5 py-2.5 text-center text-sm font-medium leading-snug text-amber-900"
        >
          {message}
        </p>
      )}
    </div>
  );
}
