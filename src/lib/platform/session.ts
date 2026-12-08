import "server-only";
import { auth } from "@/auth";
import { getPlatformUserById } from "./users";
import type { PlatformUser } from "./types";

export async function requirePlatformUser(): Promise<PlatformUser | null> {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  return getPlatformUserById(id);
}

export async function getOptionalPlatformUser(): Promise<PlatformUser | null> {
  return requirePlatformUser();
}
