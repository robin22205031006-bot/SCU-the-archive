/**
 * Optional browser error tracking. Nothing runs until the owner sets VITE_SENTRY_DSN: without it
 * this is a no-op and @sentry/react is never downloaded (it is a lazy chunk, so the root entry
 * bundle stays light). Errors only (no tracing, no replay) and no personal data: data collection off,
 * no user, and URLs lose their query string and hash before an event leaves the browser.
 */

type Env = Record<string, unknown>;

export function sentryDsn(env: Env = import.meta.env as unknown as Env): string {
  const v = env["VITE_SENTRY_DSN"];
  return typeof v === "string" ? v.trim() : "";
}

/** "https://x/y?token=1#a" → "https://x/y". Non-URL strings keep only the part before ? and #. */
export function stripQuery(url: string): string {
  return url.split(/[?#]/, 1)[0] ?? "";
}

type ScrubbableEvent = {
  user?: unknown;
  request?: { url?: string; query_string?: unknown; cookies?: unknown; headers?: unknown };
  breadcrumbs?: { data?: Record<string, unknown> }[];
};

/** Drops user data and query strings from an outgoing event (also used for transactions). */
export function scrubEvent<T extends ScrubbableEvent>(event: T): T {
  delete event.user;
  if (event.request) {
    if (event.request.url) event.request.url = stripQuery(event.request.url);
    delete event.request.query_string;
    delete event.request.cookies;
    delete event.request.headers;
  }
  for (const b of event.breadcrumbs ?? []) {
    if (!b.data) continue;
    for (const k of ["url", "from", "to"]) {
      const v = b.data[k];
      if (typeof v === "string") b.data[k] = stripQuery(v);
    }
  }
  return event;
}

let started: Promise<boolean> | null = null;

/** Starts Sentry once, in the browser, only when a DSN is configured. Resolves true if started. */
export function initSentry(dsn: string = sentryDsn()): Promise<boolean> {
  if (typeof window === "undefined" || !dsn) return Promise.resolve(false);
  if (started) return started;
  started = import("@sentry/react")
    .then((Sentry) => {
      Sentry.init({
        dsn,
        // SDK 11 replaced `sendDefaultPii` with per-category switches: collect no personal data.
        dataCollection: {
          userInfo: false,
          cookies: false,
          httpHeaders: false,
          httpBodies: [],
          urlQueryParams: false,
          stackFrameVariables: false,
        },
        tracesSampleRate: 0,
        environment: import.meta.env.MODE,
        beforeSend: (event) => scrubEvent(event),
        beforeBreadcrumb: (crumb) => scrubEvent({ breadcrumbs: [crumb] }).breadcrumbs![0]!,
      });
      return true;
    })
    .catch(() => false);
  return started;
}
