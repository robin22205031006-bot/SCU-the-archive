/**
 * Username sign-in, resolved on the server so a display name can never be turned into an
 * email address by a visitor. Pure logic with injected dependencies (tested); the server
 * function in username-login.functions.ts wires in the service-role lookup and a fresh,
 * non-persisting Supabase auth client per request.
 */

export const USERNAME_LOGIN_ERROR = "Invalid username or password";
export const USERNAME_LINK_SENT =
  "If an account uses that username, a link has been sent to its email.";

export const MAX_USERNAME = 64;
export const MAX_PASSWORD = 256;

export type UsernameLoginInput = { username: string; password: string };
export type UsernameLinkInput = { username: string; kind: "magic" | "reset"; next: string };

export type UsernameLoginResult =
  { ok: true; access_token: string; refresh_token: string } | { ok: false; error: string };

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

export function parseUsernameLogin(raw: unknown): UsernameLoginInput {
  const r = (raw ?? {}) as { username?: unknown; password?: unknown };
  // Passwords are not trimmed (spaces can be part of them), only clipped.
  const password = typeof r.password === "string" ? r.password.slice(0, MAX_PASSWORD) : "";
  return { username: clip(r.username, MAX_USERNAME), password };
}

/** In-app return path only (same rule as oauth "next"): "/x", never "//host" or a URL. */
export function safeNextPath(v: unknown): string {
  const s = clip(v, 300);
  if (!s.startsWith("/") || s.startsWith("//") || s.includes("\\")) return "";
  return s;
}

export function parseUsernameLink(raw: unknown): UsernameLinkInput {
  const r = (raw ?? {}) as { username?: unknown; kind?: unknown; next?: unknown };
  return {
    username: clip(r.username, MAX_USERNAME),
    kind: r.kind === "reset" ? "reset" : "magic",
    next: safeNextPath(r.next),
  };
}

export type LoginDeps = {
  lookupEmail: (username: string) => Promise<string | null>;
  signIn: (
    email: string,
    password: string,
  ) => Promise<{ access_token: string; refresh_token: string } | null>;
};

/** Same generic error whether the username is unknown, the password wrong or anything fails. */
export async function runUsernameLogin(
  input: UsernameLoginInput,
  deps: LoginDeps,
): Promise<UsernameLoginResult> {
  const fail = { ok: false as const, error: USERNAME_LOGIN_ERROR };
  if (!input.username || input.username.includes("@") || !input.password) return fail;
  try {
    const email = await deps.lookupEmail(input.username);
    if (!email || !email.includes("@")) return fail;
    const session = await deps.signIn(email, input.password);
    if (!session?.access_token || !session.refresh_token) return fail;
    return { ok: true, access_token: session.access_token, refresh_token: session.refresh_token };
  } catch {
    return fail;
  }
}

export type LinkDeps = {
  lookupEmail: (username: string) => Promise<string | null>;
  send: (email: string, kind: "magic" | "reset", next: string) => Promise<void>;
};

/** Always answers with the same neutral message; the email never leaves the server. */
export async function runUsernameLink(
  input: UsernameLinkInput,
  deps: LinkDeps,
): Promise<{ message: string }> {
  const done = { message: USERNAME_LINK_SENT };
  if (!input.username || input.username.includes("@")) return done;
  try {
    const email = await deps.lookupEmail(input.username);
    if (email && email.includes("@")) await deps.send(email, input.kind, input.next);
  } catch {
    /* swallowed: the answer must not reveal whether the account exists */
  }
  return done;
}
