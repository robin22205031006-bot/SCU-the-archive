import fs from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  MAX_PASSWORD,
  MAX_USERNAME,
  USERNAME_LINK_SENT,
  USERNAME_LOGIN_ERROR,
  parseUsernameLink,
  parseUsernameLogin,
  runUsernameLink,
  runUsernameLogin,
} from "@/lib/username-login";

const tokens = { access_token: "a", refresh_token: "r" };

describe("username sign-in on the server", () => {
  it("returns only tokens on success, never the email", async () => {
    const res = await runUsernameLogin(
      { username: "Robin", password: "pw" },
      { lookupEmail: async () => "robin@example.com", signIn: async () => tokens },
    );
    expect(res).toEqual({ ok: true, ...tokens });
    expect(JSON.stringify(res)).not.toContain("@");
  });

  it("gives the same generic error for unknown users, wrong passwords and failures", async () => {
    const unknown = await runUsernameLogin(
      { username: "nobody", password: "pw" },
      { lookupEmail: async () => null, signIn: async () => tokens },
    );
    const wrong = await runUsernameLogin(
      { username: "Robin", password: "bad" },
      { lookupEmail: async () => "robin@example.com", signIn: async () => null },
    );
    const broken = await runUsernameLogin(
      { username: "Robin", password: "pw" },
      {
        lookupEmail: async () => {
          throw new Error("robin@example.com db down");
        },
        signIn: async () => tokens,
      },
    );
    for (const r of [unknown, wrong, broken]) {
      expect(r).toEqual({ ok: false, error: USERNAME_LOGIN_ERROR });
    }
  });

  it("does not look anything up for empty input or emails", async () => {
    const lookupEmail = vi.fn(async () => "x@y.z");
    await runUsernameLogin(
      { username: "", password: "pw" },
      { lookupEmail, signIn: async () => tokens },
    );
    await runUsernameLogin(
      { username: "a@b.c", password: "pw" },
      { lookupEmail, signIn: async () => tokens },
    );
    expect(lookupEmail).not.toHaveBeenCalled();
  });

  it("clips input lengths", () => {
    const p = parseUsernameLogin({ username: " " + "u".repeat(500), password: "p".repeat(5000) });
    expect(p.username.length).toBe(MAX_USERNAME);
    expect(p.password.length).toBe(MAX_PASSWORD);
    expect(parseUsernameLogin(null)).toEqual({ username: "", password: "" });
  });

  it("answers link requests with one neutral message and keeps next in-app", async () => {
    const send = vi.fn(async () => {});
    const hit = await runUsernameLink(
      { username: "Robin", kind: "reset", next: "" },
      { lookupEmail: async () => "robin@example.com", send },
    );
    const miss = await runUsernameLink(
      { username: "nobody", kind: "magic", next: "" },
      { lookupEmail: async () => null, send },
    );
    expect(hit).toEqual({ message: USERNAME_LINK_SENT });
    expect(miss).toEqual(hit);
    expect(send).toHaveBeenCalledTimes(1);
    expect(parseUsernameLink({ username: "a", next: "//evil.example" }).next).toBe("");
    expect(parseUsernameLink({ username: "a", next: "https://evil.example" }).next).toBe("");
    expect(parseUsernameLink({ username: "a", next: "/characters" }).next).toBe("/characters");
  });
});

describe("migration 0024 locks lookup_login_email to the server", () => {
  const sql = fs.readFileSync("drizzle/migrations/0024_username_login_server.sql", "utf8");
  it("revokes anon/authenticated and keeps service_role", () => {
    expect(sql).toContain(
      "REVOKE EXECUTE ON FUNCTION public.lookup_login_email(text) FROM anon, authenticated;",
    );
    expect(sql).toContain(
      "GRANT EXECUTE ON FUNCTION public.lookup_login_email(text) TO service_role;",
    );
    expect(sql).not.toMatch(/GRANT EXECUTE[^;]*lookup_login_email[^;]*(anon|authenticated)/);
    const journal = JSON.parse(fs.readFileSync("drizzle/migrations/meta/_journal.json", "utf8"));
    const tags = journal.entries.map((e: { tag: string }) => e.tag);
    const idx = tags.indexOf("0024_username_login_server");
    expect(idx).toBeGreaterThanOrEqual(0);
    for (const tag of tags.slice(idx + 1)) {
      const laterSql = fs.readFileSync(`drizzle/migrations/${tag}.sql`, "utf8");
      expect(laterSql, tag).not.toMatch(
        /GRANT EXECUTE[^;]*lookup_login_email[^;]*(anon|authenticated)/,
      );
    }
  });

  it("the browser no longer calls the lookup RPC", () => {
    const auth = fs.readFileSync("src/routes/auth.tsx", "utf8");
    expect(auth).not.toContain("lookup_login_email");
  });
});
