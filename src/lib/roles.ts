export const SUPERADMIN_EMAIL = "zananrobin@gmail.com";

export function isSuperadminEmail(email?: string | null): boolean {
  return !!email && email.trim().toLowerCase() === SUPERADMIN_EMAIL;
}

export function isVerifiedSuperadmin(
  user:
    | {
        email?: string | null;
        email_confirmed_at?: string | null;
      }
    | null
    | undefined,
): boolean {
  return !!user?.email_confirmed_at && isSuperadminEmail(user.email);
}

/** Normalizes an email for exact, case-insensitive comparison (no wildcards). */
export function normalizeEmail(email?: string | null): string {
  return (email ?? "").trim().toLowerCase();
}

/**
 * Finds the Auth user whose own (Auth-owned) email exactly matches `email`,
 * ignoring case. Role targets are resolved through Auth, never through
 * profiles.email, which members can edit.
 */
export function findAuthUserByEmail<T extends { id: string; email?: string | null }>(
  users: readonly T[],
  email: string,
): T | null {
  const target = normalizeEmail(email);
  if (!target) return null;
  return users.find((u) => normalizeEmail(u.email) === target) ?? null;
}
