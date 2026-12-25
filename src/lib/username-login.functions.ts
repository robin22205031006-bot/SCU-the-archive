import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  USERNAME_LINK_SENT,
  parseUsernameLink,
  parseUsernameLogin,
  runUsernameLink,
  runUsernameLogin,
  safeNextPath,
  type UsernameLoginResult,
} from "./username-login";

const rateWindow = new Map<string, number[]>();
const RATE_WINDOW_MS = 10 * 60_000;
const LINK_COOLDOWN_MS = 60_000;
const MAX_LINK_PER_CLIENT = 5;
const MAX_LINK_GLOBAL = 60;
const MAX_LOGIN_PER_CLIENT = 15;
const MAX_LOGIN_GLOBAL = 200;

function allowRequest(bucketKey: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const prev = (rateWindow.get(bucketKey) ?? []).filter((t) => now - t < windowMs);
  if (prev.length >= limit) {
    rateWindow.set(bucketKey, prev);
    return false;
  }
  prev.push(now);
  rateWindow.set(bucketKey, prev);
  if (rateWindow.size > 5000) {
    for (const [k, times] of rateWindow) {
      if (!times.some((t) => now - t < RATE_WINDOW_MS)) rateWindow.delete(k);
    }
  }
  return true;
}

async function getRequestMeta(): Promise<{
  origin: string;
  clientKey: string;
  sameOrigin: boolean;
}> {
  const { getRequest } = await import("@tanstack/react-start/server");
  const req = getRequest();
  const urlOrigin = new URL(req.url).origin;
  const originHeader = req.headers.get("origin");
  const refererHeader = req.headers.get("referer");
  const hostHeader = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  const xffParts = req.headers
    .get("x-forwarded-for")
    ?.split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  // Prefer platform-set edge IP or rightmost proxy hop so client-supplied headers cannot spoof limits.
  const clientKey = cfIp || xffParts?.[xffParts.length - 1] || "unknown";

  const allowedHosts = new Set([new URL(urlOrigin).host.toLowerCase()]);
  if (hostHeader) allowedHosts.add(hostHeader.split(",")[0]!.trim().toLowerCase());

  let sameOrigin = false;
  const checkHeader = originHeader || refererHeader;
  if (checkHeader) {
    try {
      sameOrigin = allowedHosts.has(new URL(checkHeader).host.toLowerCase());
    } catch {
      sameOrigin = false;
    }
  }

  return { origin: urlOrigin, clientKey, sameOrigin };
}

/** Service-role lookup; lookup_login_email is no longer executable by anon/authenticated (0024). */
async function lookupEmail(username: string): Promise<string | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("lookup_login_email", { p_username: username });
  if (error) return null;
  return typeof data === "string" ? data : null;
}

/** A fresh auth client per request that never stores a session on the server. */
async function freshAuthClient() {
  const { createClient } = await import("@supabase/supabase-js");
  const { resolveArchiveBackend } = await import("../../archive-backend");
  const { url, key } = resolveArchiveBackend({
    VITE_SUPABASE_URL: process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"],
    VITE_SUPABASE_PUBLISHABLE_KEY:
      process.env["SUPABASE_PUBLISHABLE_KEY"] || process.env["VITE_SUPABASE_PUBLISHABLE_KEY"],
    VITE_SUPABASE_PROJECT_ID: process.env["VITE_SUPABASE_PROJECT_ID"],
  });
  const opaque = key.startsWith("sb_publishable_") || key.startsWith("sb_secret_");
  const fetchWithKey: typeof fetch = (input, init) => {
    const headers = new Headers(init?.headers);
    // New Supabase API keys are opaque strings, not bearer JWTs.
    if (opaque && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
    headers.set("apikey", key);
    return fetch(input, { ...init, headers });
  };
  return createClient(url, key, {
    global: { fetch: fetchWithKey },
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

async function sendAuthEmail(email: string, kind: "magic" | "reset", next: string, origin: string) {
  const back = new URL("/auth", origin).href + (next ? `?next=${encodeURIComponent(next)}` : "");
  const client = await freshAuthClient();
  if (kind === "reset") {
    await client.auth.resetPasswordForEmail(email, {
      redirectTo: new URL("/auth", origin).href,
    });
  } else {
    await client.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: back, shouldCreateUser: false },
    });
  }
}

/** Username + password sign-in. Returns session tokens only, never the account email. */
export const signInWithUsername = createServerFn({ method: "POST" })
  .inputValidator((d) => parseUsernameLogin(d))
  .handler(async ({ data }): Promise<UsernameLoginResult> => {
    const meta = await getRequestMeta();
    if (
      !meta.sameOrigin ||
      !allowRequest(`login:${meta.clientKey}`, MAX_LOGIN_PER_CLIENT, RATE_WINDOW_MS) ||
      !allowRequest("login:global", MAX_LOGIN_GLOBAL, RATE_WINDOW_MS)
    ) {
      return { ok: false, error: "Too many sign-in attempts. Please wait a few minutes." };
    }
    return runUsernameLogin(data, {
      lookupEmail,
      signIn: async (email, password) => {
        const client = await freshAuthClient();
        const { data: res, error } = await client.auth.signInWithPassword({ email, password });
        if (error || !res.session) return null;
        return {
          access_token: res.session.access_token,
          refresh_token: res.session.refresh_token,
        };
      },
    });
  });

/** Magic sign-in or password-reset link for a username; rate-limited and Origin-checked. */
export const sendUsernameLink = createServerFn({ method: "POST" })
  .inputValidator((d) => parseUsernameLink(d))
  .handler(async ({ data }) => {
    const meta = await getRequestMeta();
    const targetKey = `link-target:${data.username.toLowerCase()}`;
    if (
      !meta.sameOrigin ||
      !allowRequest(`link-ip:${meta.clientKey}`, MAX_LINK_PER_CLIENT, RATE_WINDOW_MS) ||
      !allowRequest("link:global", MAX_LINK_GLOBAL, RATE_WINDOW_MS) ||
      !allowRequest(targetKey, 1, LINK_COOLDOWN_MS)
    ) {
      return { message: USERNAME_LINK_SENT };
    }
    return runUsernameLink(data, {
      lookupEmail,
      send: (email, kind, next) => sendAuthEmail(email, kind, next, meta.origin),
    });
  });

const emailLinkSchema = z.object({
  email: z.string().trim().email().max(254),
  kind: z.enum(["magic", "reset"]),
  next: z.string().optional().default(""),
});

/** Magic sign-in or password-reset link for an email address; rate-limited, Origin-checked, neutral response. */
export const sendEmailAuthLink = createServerFn({ method: "POST" })
  .inputValidator((d) => emailLinkSchema.parse(d))
  .handler(async ({ data }) => {
    const meta = await getRequestMeta();
    const emailNorm = data.email.toLowerCase();
    const next = safeNextPath(data.next);
    if (
      !meta.sameOrigin ||
      !allowRequest(`link-ip:${meta.clientKey}`, MAX_LINK_PER_CLIENT, RATE_WINDOW_MS) ||
      !allowRequest("link:global", MAX_LINK_GLOBAL, RATE_WINDOW_MS) ||
      !allowRequest(`link-email:${emailNorm}`, 1, LINK_COOLDOWN_MS)
    ) {
      return { message: "If an account uses that email, a link has been sent." };
    }
    try {
      await sendAuthEmail(emailNorm, data.kind, next, meta.origin);
    } catch {
      // Never disclose account existence or provider internals.
    }
    return { message: "If an account uses that email, a link has been sent." };
  });
