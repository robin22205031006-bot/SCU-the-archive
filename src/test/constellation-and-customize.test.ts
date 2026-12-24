import { describe, expect, it } from "vitest";
import {
  curvedConstellationPath,
  generateConstellationStars,
  shouldAnimateConstellationEdge,
} from "@/lib/constellation-style";
import {
  announcementId,
  resolveStyleAccentHex,
  sanitizeSitePublic,
  splitTitle,
} from "@/lib/site-customize";

describe("constellation-style helpers", () => {
  it("generates deterministic stars inside the SVG viewBox bounds", () => {
    const first = generateConstellationStars(1000, 640, 32, 2026);
    const second = generateConstellationStars(1000, 640, 32, 2026);
    expect(first).toEqual(second);
    expect(first).toHaveLength(32);
    for (const s of first) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThanOrEqual(1000);
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThanOrEqual(640);
      expect(s.r).toBeGreaterThan(0);
    }
  });

  it("builds valid quadratic Bezier SVG paths and gates flowing animations safely", () => {
    expect(curvedConstellationPath(0, 0, 100, 0, 0.2)).toBe("M0,0 Q50,20 100,0");
    expect(
      shouldAnimateConstellationEdge({
        motionActive: false,
        isManga: false,
        active: true,
        hot: true,
      }),
    ).toBe(false);
    expect(
      shouldAnimateConstellationEdge({
        motionActive: true,
        isManga: true,
        active: true,
        hot: true,
      }),
    ).toBe(false);
    expect(
      shouldAnimateConstellationEdge({
        motionActive: true,
        isManga: false,
        active: true,
        totalEdges: 250,
      }),
    ).toBe(false);
    expect(
      shouldAnimateConstellationEdge({
        motionActive: true,
        isManga: false,
        active: true,
        hot: true,
        totalEdges: 250,
      }),
    ).toBe(true);
  });
});

describe("site-customize per-style defaults & accents", () => {
  it("sanitizes per-style accents, default mode/theme, and rejects unsafe announcement links", () => {
    const clean = sanitizeSitePublic({
      siteTitle: "Sentinels Universe",
      defaultUiMode: "codex",
      defaultTheme: "light",
      defaultsVersion: "v2",
      perStyleAccents: {
        nexus: "#38BDF8",
        manga: "red",
        unknown: "#123456",
      },
      announcement: {
        enabled: true,
        text: "New season released!",
        tone: "event",
        linkTo: "//evil.example/phish",
        linkLabel: "Read",
      },
    });
    expect(clean.defaultUiMode).toBe("codex");
    expect(clean.defaultTheme).toBe("light");
    expect(clean.perStyleAccents).toEqual({ nexus: "#38bdf8" });
    expect(clean.announcement.linkTo).toBe("");
    expect(splitTitle(clean.siteTitle)).toEqual(["Sentinels", "Universe"]);
    expect(announcementId("Hello")).toBe(announcementId("Hello"));
  });

  it("resolves validated hex accent for active UI mode only", () => {
    const settings = { perStyleAccents: { nexus: "#22D3EE", classic: "not-hex" } };
    expect(resolveStyleAccentHex(settings, "nexus")).toBe("#22d3ee");
    expect(resolveStyleAccentHex(settings, "classic")).toBeNull();
    expect(resolveStyleAccentHex(settings, "invalid")).toBeNull();
    expect(resolveStyleAccentHex(null, "nexus")).toBeNull();
  });
});
