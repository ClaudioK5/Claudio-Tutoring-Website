import "server-only";
import { randomUUID } from "node:crypto";
import { ensurePlatformSchema, getSql } from "./db";
import { getAiPackage, type AiPackageId } from "./packages";
import { addPaidQuizCredits } from "./users";

/**
 * Lava.top scaffold — live payments stay off until LAVA_PAYMENTS_ENABLED=true
 * and credentials/products are configured.
 */

export function isLavaConfigured() {
  return Boolean(
    process.env.LAVA_API_KEY?.trim() &&
      process.env.LAVA_QUIZ_OFFER_ID?.trim() &&
      process.env.LAVA_PAYMENTS_ENABLED === "true",
  );
}

export async function createLavaCheckoutDraft(input: {
  userId: string;
  email: string;
  packageId: AiPackageId;
}) {
  const pack = getAiPackage(input.packageId);
  if (!pack || !pack.available) {
    return { ok: false as const, error: "Pacchetto non disponibile." };
  }

  await ensurePlatformSchema();
  const sql = getSql();
  const orderId = randomUUID();

  await sql`
    INSERT INTO lava_orders (id, user_id, package_id, status, quiz_credits, amount_euro)
    VALUES (
      ${orderId},
      ${input.userId},
      ${pack.id},
      'pending',
      ${pack.quizCredits},
      ${pack.priceEuro}
    )
  `;

  if (!isLavaConfigured()) {
    return {
      ok: false as const,
      error:
        "Pagamenti Lava.top non ancora attivi. Contattaci o riprova quando l'acquisto sarà abilitato.",
      orderId,
    };
  }

  const origin =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

  const res = await fetch("https://gate.lava.top/api/v3/invoice", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-Api-Key": process.env.LAVA_API_KEY!.trim(),
    },
    body: JSON.stringify({
      email: input.email,
      offerId: process.env.LAVA_QUIZ_OFFER_ID!.trim(),
      currency: "EUR",
      amount: pack.priceEuro,
      successful_return_url: `${origin}/area-studente?pagamento=ok`,
      failure_return_url: `${origin}/area-studente?pagamento=errore`,
      cancel_return_url: `${origin}/area-studente#pacchetti`,
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error("[lava] invoice failed", res.status, detail);
    return { ok: false as const, error: "Impossibile avviare il pagamento. Riprova.", orderId };
  }

  const data = (await res.json()) as { id?: string; paymentUrl?: string; payment_url?: string };
  const invoiceId = data.id ?? null;
  const paymentUrl = data.paymentUrl || data.payment_url;

  if (invoiceId) {
    await sql`
      UPDATE lava_orders SET invoice_id = ${invoiceId} WHERE id = ${orderId}
    `;
  }

  if (!paymentUrl) {
    return { ok: false as const, error: "URL di pagamento mancante dalla risposta Lava.", orderId };
  }

  return { ok: true as const, paymentUrl, orderId };
}

/** Called from webhook after verified payment.success */
export async function markLavaOrderPaid(invoiceId: string) {
  await ensurePlatformSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT * FROM lava_orders WHERE invoice_id = ${invoiceId} LIMIT 1
  `) as {
    id: string;
    user_id: string;
    status: string;
    quiz_credits: number;
  }[];

  const order = rows[0];
  if (!order) return { ok: false as const, error: "Ordine non trovato" };
  if (order.status === "paid") return { ok: true as const, already: true };

  await sql`
    UPDATE lava_orders
    SET status = 'paid', paid_at = NOW()
    WHERE id = ${order.id} AND status <> 'paid'
  `;

  if (order.quiz_credits > 0) {
    await addPaidQuizCredits(order.user_id, Number(order.quiz_credits));
  }

  return { ok: true as const, already: false };
}
