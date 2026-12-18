import { createServerFn } from "@tanstack/react-start";
import {
  parseUsernameLink,
  parseUsernameLogin,
  runUsernameLink,
  runUsernameLogin,
  type UsernameLoginResult,
} from "./username-login";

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

async function requestOrigin(): Promise<string> {
  const { getRequest } = await import("@tanstack/react-start/server");
  return new URL(getRequest().url).origin;
}

/** Username + password sign-in. Returns session tokens only, never the account email. */
export const signInWithUsername = createServerFn({ method: "POST" })
  .inputValidator((d) => parseUsernameLogin(d))
  .handler(async ({ data }): Promise<UsernameLoginResult> =>
    runUsernameLogin(data, {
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
    }),
  );

/** Magic sign-in or password-reset link for a username; the server sends it. */
export const sendUsernameLink = createServerFn({ method: "POST" })
  .inputValidator((d) => parseUsernameLink(d))
  .handler(async ({ data }) =>
    runUsernameLink(data, {
      lookupEmail,
      send: async (email, kind, next) => {
        const origin = await requestOrigin();
        const back =
          new URL("/auth", origin).href + (next ? `?next=${encodeURIComponent(next)}` : "");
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
      },
    }),
  );
