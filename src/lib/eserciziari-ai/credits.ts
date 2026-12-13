import "server-only";

import type { PlatformUser } from "@/lib/platform/types";

export type ExAiQuota = {
  accessLevel: string;
  isStudent: boolean;
  unlimited: true;
  remaining: null;
  limit: null;
};

export async function getEserciziarioAiQuota(
  user: PlatformUser,
): Promise<ExAiQuota> {
  return {
    accessLevel: user.accessLevel,
    isStudent: user.accessLevel === "student",
    unlimited: true,
    remaining: null,
    limit: null,
  };
}

export async function assertCanGenerate(
  _user: PlatformUser,
): Promise<{ ok: true; isPreview: boolean } | { ok: false; error: string }> {
  return { ok: true, isPreview: false };
}
