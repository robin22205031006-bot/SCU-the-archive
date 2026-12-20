import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { isClientAbortError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { supabase } from "@/integrations/supabase/client";

// Replaces the generated attacher: refreshes an expired/near-expiry session
// before sending it, so stale tokens on reopened phones are never sent.
const attachFreshAuth = createMiddleware({ type: "function" }).client(async ({ next }) => {
  let { data } = await supabase.auth.getSession();
  const exp = data.session?.expires_at ?? 0;
  if (data.session && exp * 1000 - Date.now() < 60_000) {
    const r = await supabase.auth.refreshSession();
    data = { session: r.data.session } as typeof data;
  }
  const token = data.session?.access_token;
  return next({ headers: token ? { Authorization: `Bearer ${token}` } : {} });
});

const INDEX_ALIAS_PATHS = new Set(["/index", "/index/", "/index.html"]);

const indexRedirectMiddleware = createMiddleware().server(async ({ next, request }) => {
  if (request.method === "GET" || request.method === "HEAD") {
    const url = new URL(request.url);
    if (INDEX_ALIAS_PATHS.has(url.pathname)) {
      return new Response(null, {
        status: 302,
        headers: { Location: `/${url.search}` },
      });
    }
  }
  return next();
});

const errorMiddleware = createMiddleware().server(async ({ next, request }) => {
  try {
    return await next();
  } catch (error) {
    if (request.signal?.aborted || isClientAbortError(error)) {
      return new Response(null, { status: 499, statusText: "Client Closed Request" });
    }
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

export const startInstance = createStart(() => ({
  defaultSsr: false,
  functionMiddleware: [attachFreshAuth],
  requestMiddleware: [indexRedirectMiddleware, errorMiddleware, csrfMiddleware],
}));
