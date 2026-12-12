import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isPlatformDbConfigured } from "@/lib/platform/db";
import { getPlatformUserById } from "@/lib/platform/users";
import { schemiLifetimeLimit } from "@/lib/schemi/limits";
import { countSchemaDocuments } from "@/lib/schemi/store";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Non autenticato." }, { status: 401 });
    }
    if (!isPlatformDbConfigured()) {
      return NextResponse.json({ error: "Database non configurato." }, { status: 503 });
    }

    const user = await getPlatformUserById(session.user.id);
    if (!user) {
      return NextResponse.json({ error: "Profilo non trovato." }, { status: 401 });
    }

    const used = await countSchemaDocuments(user.id);
    const limit = schemiLifetimeLimit(user.accessLevel);
    const remaining = Math.max(0, limit - used);

    return NextResponse.json({
      used,
      limit,
      remaining,
      accessLevel: user.accessLevel,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Errore.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
