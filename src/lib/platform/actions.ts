"use server";

import { auth, signIn, signOut } from "@/auth";
import { redeemActivationCode } from "./codes";
import { getPlatformUserById } from "./users";

export async function signInWithGoogle(callbackUrl = "/area-studente") {
  await signIn("google", { redirectTo: callbackUrl });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

export async function redeemStudentCodeAction(code: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false as const, error: "Accedi con Google per attivare il codice." };
  }
  const result = await redeemActivationCode(session.user.id, code);
  if (!result.ok) return result;
  const user = await getPlatformUserById(session.user.id);
  return { ok: true as const, accessLevel: user?.accessLevel ?? "student" };
}
