import "server-only";

import type { PlatformUser } from "@/lib/platform/types";
import {
  EX_AI_PREVIEW_EXERCISES,
  studentMonthlyLimit,
} from "./limits";
import {
  countEserciziarioAiInMonth,
  countEserciziarioAiPreviews,
} from "./store";

export type ExAiQuota = {
  accessLevel: string;
  isStudent: boolean;
  /** Full generations remaining this month (students). */
  remaining: number | null;
  limit: number | null;
  usedThisMonth: number;
  /** Non-students: whether free 3-exercise preview is still available. */
  previewAvailable: boolean;
  previewExercises: number;
};

export async function getEserciziarioAiQuota(
  user: PlatformUser,
): Promise<ExAiQuota> {
  const isStudent = user.accessLevel === "student";
  if (isStudent) {
    const limit = studentMonthlyLimit();
    const usedThisMonth = await countEserciziarioAiInMonth(user.id);
    return {
      accessLevel: user.accessLevel,
      isStudent: true,
      limit,
      usedThisMonth,
      remaining: Math.max(0, limit - usedThisMonth),
      previewAvailable: false,
      previewExercises: EX_AI_PREVIEW_EXERCISES,
    };
  }

  const previews = await countEserciziarioAiPreviews(user.id);
  return {
    accessLevel: user.accessLevel,
    isStudent: false,
    limit: null,
    usedThisMonth: 0,
    remaining: null,
    previewAvailable: previews < 1,
    previewExercises: EX_AI_PREVIEW_EXERCISES,
  };
}

export async function assertCanGenerate(
  user: PlatformUser,
): Promise<{ ok: true; isPreview: boolean } | { ok: false; error: string }> {
  const quota = await getEserciziarioAiQuota(user);
  if (quota.isStudent) {
    if ((quota.remaining ?? 0) <= 0) {
      return {
        ok: false,
        error: `Hai raggiunto il limite di ${quota.limit} eserciziari AI per questo mese. I PDF già creati restano scaricabili.`,
      };
    }
    return { ok: true, isPreview: false };
  }
  if (!quota.previewAvailable) {
    return {
      ok: false,
      error:
        "La preview gratuita è già stata usata. Attiva l'accesso studente dalle lezioni ClaudioTutoring per generare eserciziari completi.",
    };
  }
  return { ok: true, isPreview: true };
}
