import { describe, expect, it, vi } from "vitest";

const init = vi.fn();
vi.mock("@sentry/react", () => ({ init }));

import { initSentry, scrubEvent, sentryDsn, stripQuery } from "@/lib/sentry";

describe("optional Sentry error tracking", () => {
  it("is a no-op without a DSN", async () => {
    expect(sentryDsn({})).toBe("");
    expect(sentryDsn({ VITE_SENTRY_DSN: "  " })).toBe("");
    expect(await initSentry("")).toBe(false);
    expect(init).not.toHaveBeenCalled();
  });

  it("starts once with errors only and no personal data", async () => {
    expect(await initSentry("https://k@o0.ingest.sentry.io/1")).toBe(true);
    expect(await initSentry("https://k@o0.ingest.sentry.io/1")).toBe(true);
    expect(init).toHaveBeenCalledTimes(1);
    const opts = init.mock.calls[0]![0];
    expect(opts.sendDefaultPii).toBeUndefined();
    expect(opts.dataCollection).toMatchObject({
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      urlQueryParams: false,
    });
    expect(opts.tracesSampleRate).toBe(0);
  });

  it("strips query strings, users and headers from events", () => {
    expect(stripQuery("https://a.b/c?token=1#x")).toBe("https://a.b/c");
    const ev = scrubEvent({
      user: { email: "a@b.c" },
      request: { url: "https://a.b/auth?next=/x", query_string: "next=/x", headers: { a: "1" } },
      breadcrumbs: [{ data: { url: "/rest/v1/x?select=*", to: "/p?q=1" } }],
    });
    expect(ev.user).toBeUndefined();
    expect(ev.request).toEqual({ url: "https://a.b/auth" });
    expect(ev.breadcrumbs![0]!.data).toEqual({ url: "/rest/v1/x", to: "/p" });
  });
});
