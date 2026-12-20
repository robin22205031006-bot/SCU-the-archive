import "./lib/error-capture";

import { consumeLastCapturedError, isClientAbortError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

function abortedResponse(): Response {
  return new Response(null, { status: 499, statusText: "Client Closed Request" });
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  let body: string;
  try {
    body = await response.clone().text();
  } catch (err) {
    if (isClientAbortError(err)) return abortedResponse();
    throw err;
  }
  if (!isH3SwallowedErrorBody(body)) return response;

  const captured = consumeLastCapturedError();
  if (isClientAbortError(captured)) {
    return abortedResponse();
  }
  console.error(captured ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

const INDEX_ALIAS_PATHS = new Set(["/index", "/index/", "/index.html"]);

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    if (request.signal?.aborted) {
      return abortedResponse();
    }
    if (request.method === "GET" || request.method === "HEAD") {
      const url = new URL(request.url);
      if (INDEX_ALIAS_PATHS.has(url.pathname)) {
        return new Response(null, {
          status: 302,
          headers: { Location: `/${url.search}` },
        });
      }
    }
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      if (request.signal?.aborted || isClientAbortError(error)) {
        return abortedResponse();
      }
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
