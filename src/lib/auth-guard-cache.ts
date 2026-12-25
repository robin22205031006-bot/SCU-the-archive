import type { User } from "@supabase/supabase-js";

export const AUTH_GUARD_USER_TTL_MS = 60_000;
export const AUTH_GUARD_BAN_TTL_MS = 120_000;

let lastVerifiedUser: { user: User; checkedAt: number } | null = null;
let lastBanCheck: { userId: string; checkedAt: number; banned: boolean } | null = null;

export function getCachedGuardUser(maxAgeMs = AUTH_GUARD_USER_TTL_MS): User | null {
  if (!lastVerifiedUser) return null;
  return Date.now() - lastVerifiedUser.checkedAt < maxAgeMs ? lastVerifiedUser.user : null;
}

export function getCachedBanResult(userId: string): boolean | null {
  if (!lastBanCheck || lastBanCheck.userId !== userId) return null;
  return Date.now() - lastBanCheck.checkedAt < AUTH_GUARD_BAN_TTL_MS ? lastBanCheck.banned : null;
}

export function setCachedBanResult(userId: string, banned: boolean) {
  lastBanCheck = { userId, checkedAt: Date.now(), banned };
}

export function seedAuthGuardUser(user: User | null) {
  if (!user) {
    clearAuthGuardCache();
    return;
  }
  const prevId = lastVerifiedUser?.user.id;
  lastVerifiedUser = { user, checkedAt: Date.now() };
  if (prevId && prevId !== user.id) {
    lastBanCheck = null;
  }
}

export function clearAuthGuardCache() {
  lastVerifiedUser = null;
  lastBanCheck = null;
}
