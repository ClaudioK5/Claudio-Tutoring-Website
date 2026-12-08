import { NextResponse } from "next/server";
import { markLavaOrderPaid } from "@/lib/platform/lava";

export const runtime = "nodejs";

/**
 * Lava.top webhook receiver.
 * Configure in Lava dashboard → Integrations → webhook URL:
 *   https://your-domain/api/lava/webhook
 * Auth: X-Api-Key must match LAVA_WEBHOOK_API_KEY.
 * Only grant credits on payment.success — never trust return URL status.
 */
export async function POST(request: Request) {
  const expected = process.env.LAVA_WEBHOOK_API_KEY?.trim();
  if (expected) {
    const got = request.headers.get("x-api-key")?.trim();
    if (got !== expected) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const eventType =
    (typeof body.eventType === "string" && body.eventType) ||
    (typeof body.event_type === "string" && body.event_type) ||
    "";

  // Always 2xx for unknown events (Lava retry policy).
  if (eventType !== "payment.success") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const invoiceId =
    (typeof body.contractId === "string" && body.contractId) ||
    (typeof body.id === "string" && body.id) ||
    (typeof body.invoiceId === "string" && body.invoiceId) ||
    null;

  if (!invoiceId) {
    console.error("[lava/webhook] missing invoice id", body);
    return NextResponse.json({ ok: true, warning: "no invoice id" });
  }

  try {
    const result = await markLavaOrderPaid(invoiceId);
    return NextResponse.json(result);
  } catch (err) {
    console.error("[lava/webhook]", err);
    return NextResponse.json({ error: "handler failed" }, { status: 500 });
  }
}
