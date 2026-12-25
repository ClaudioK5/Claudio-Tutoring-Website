"use server";

import { auth } from "@/auth";
import { getPlatformUserById } from "@/lib/platform/users";
import {
  createTimedDownloadUrlForSlug,
  startEserciziarioCheckout,
} from "./checkout";
import { saveCatalogDownload } from "./downloads";

export async function requestEserciziarioCheckout(slug: string) {
  return startEserciziarioCheckout(slug);
}

/** Studente ClaudioTutoring: download gratuito senza Stripe. */
export async function requestStudentFreeDownload(slug: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false as const,
      error: "Accedi con Google per scaricare gli eserciziari inclusi.",
      needAuth: true,
    };
  }
  const user = await getPlatformUserById(session.user.id);
  if (!user || user.accessLevel !== "student") {
    return {
      ok: false as const,
      error: "Il download gratuito è riservato agli studenti ClaudioTutoring.",
      needAuth: false,
    };
  }
  const url = await createTimedDownloadUrlForSlug(slug);
  if (!url) {
    return {
      ok: false as const,
      error: "Impossibile generare il link. Riprova o contatta Claudio.",
      needAuth: false,
    };
  }
  try {
    await saveCatalogDownload({
      userId: user.id,
      email: user.email,
      slug,
      source: "student",
    });
  } catch (err) {
    console.error("[eserciziari/download-log]", err);
  }
  return { ok: true as const, downloadUrl: url };
}
