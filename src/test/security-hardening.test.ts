import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { findAuthUserByEmail } from "@/lib/roles";

const sql = fs.readFileSync("drizzle/migrations/0023_security_hardening.sql", "utf8");

describe("security hardening migration (0023)", () => {
  it("is in the journal", () => {
    const journal = JSON.parse(fs.readFileSync("drizzle/migrations/meta/_journal.json", "utf8"));
    expect(journal.entries.some((e: { tag: string }) => e.tag === "0023_security_hardening")).toBe(
      true,
    );
  });

  it("guards match_pdf_chunks with is_staff before returning vault text", () => {
    const fn = sql.slice(sql.indexOf("CREATE OR REPLACE FUNCTION public.match_pdf_chunks"));
    expect(fn).toContain("LANGUAGE plpgsql");
    const guard = fn.indexOf("NOT public.is_staff(auth.uid())");
    expect(guard).toBeGreaterThan(0);
    expect(fn.indexOf("RAISE EXCEPTION 'forbidden'")).toBeGreaterThan(guard);
    expect(fn.indexOf("RETURN QUERY")).toBeGreaterThan(guard);
  });

  it("lets members update only their display name", () => {
    expect(sql).toContain("REVOKE UPDATE ON public.profiles FROM anon, authenticated;");
    expect(sql).toContain("GRANT UPDATE (display_name) ON public.profiles TO authenticated;");
    expect(sql).not.toMatch(/GRANT UPDATE \([^)]*email/);
  });

  it("limits private vault documents to staff, idempotently", () => {
    expect(sql).toContain('DROP POLICY IF EXISTS "public read vault_documents"');
    expect(sql).toContain("USING (is_public = true OR public.is_staff(auth.uid()))");
    expect(sql).not.toContain("auth.role() = 'authenticated'");
  });
});

describe("role target lookup", () => {
  const users = [
    { id: "a", email: "Reader@Example.com" },
    { id: "b", email: "reader_example@example.com" },
    { id: "c", email: null },
  ];

  it("matches the Auth email exactly, ignoring case and spaces", () => {
    expect(findAuthUserByEmail(users, " reader@example.COM ")?.id).toBe("a");
  });

  it("never treats the email as a pattern", () => {
    expect(findAuthUserByEmail(users, "reader%@example.com")).toBeNull();
    expect(findAuthUserByEmail(users, "reader_example.com")).toBeNull();
    expect(findAuthUserByEmail(users, "")).toBeNull();
  });
});
