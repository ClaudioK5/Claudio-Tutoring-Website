"use server";

import { isAuthenticated } from "@/lib/admin/session";
import {
  createActivationCode,
  listActivationCodes,
  revokeActivationCode,
} from "./codes";
import { getPlatformUserActivityDetail } from "./activity";
import { listPlatformUsers, setAccessLevel } from "./users";
import type { AccessLevel } from "./types";

async function requireAdmin() {
  if (!(await isAuthenticated())) {
    throw new Error("Non autorizzato");
  }
}

export async function adminListPlatformUsers() {
  await requireAdmin();
  return listPlatformUsers();
}

export async function adminListCodes() {
  await requireAdmin();
  return listActivationCodes();
}

export async function adminCreateCode() {
  await requireAdmin();
  return createActivationCode();
}

export async function adminRevokeCode(id: string) {
  await requireAdmin();
  return revokeActivationCode(id);
}

export async function adminSetAccessLevel(userId: string, level: AccessLevel) {
  await requireAdmin();
  return setAccessLevel(userId, level);
}

export async function adminGetUserActivity(userId: string) {
  await requireAdmin();
  return getPlatformUserActivityDetail(userId);
}
