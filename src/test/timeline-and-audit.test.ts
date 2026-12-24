import { describe, expect, it } from "vitest";
import { escapeRegExp, filterTimelineEvents, matchCharactersInText } from "@/lib/timeline-utils";
import {
  computeAuditIntegrity,
  csvCell,
  hasStoryText,
  isValidImageUrl,
} from "@/lib/admin-audit-utils";

describe("timeline-utils", () => {
  const roster = [
    { id: "c1", name: "Ethan" },
    { id: "c2", name: "Ethan Thorne" },
    { id: "c3", name: "Zayn" },
    { id: "c4", name: "Al" },
    { id: "c5", name: "Grace" },
    { id: "c6", name: "Lucan" },
    { id: "c7", name: "Elizah" },
    { id: "c8", name: "Azwar" },
  ];

  it("escapes regex metacharacters safely", () => {
    expect(escapeRegExp("A+B (v1.0)?")).toBe("A\\+B \\(v1\\.0\\)\\?");
  });

  it("matches characters using word boundaries, longest-first, skipping <3 char names and capping results", () => {
    const text = "Ethan Thorne fought Zayn, Grace, Lucan, Elizah, Azwar and Ethan with Al.";
    const hits = matchCharactersInText(text, roster, 4);
    expect(hits.length).toBe(4);
    expect(hits[0]?.id).toBe("c2");
    expect(hits.some((h) => h.id === "c4")).toBe(false);

    const partial = matchCharactersInText("Zaynish energy surged.", roster);
    expect(partial).toEqual([]);
  });

  it("filters events by series, era, clan aliases, character, minImpact, and query", () => {
    const events = [
      {
        title: "Diablo War II",
        series: "Core",
        era: "Era IV",
        impact: 10,
        description: "Ethan Thorne led the Thorne Clan against Diablo.",
        source: "Chronicle",
      },
      {
        title: "Training Day",
        series: "Side",
        era: "Era I",
        impact: 4,
        description: "Zayn sparred calmly.",
        source: "Notes",
      },
    ];
    expect(filterTimelineEvents(events, { minImpact: 7 })).toHaveLength(1);
    expect(filterTimelineEvents(events, { series: "Side" })[0]?.title).toBe("Training Day");
    expect(filterTimelineEvents(events, { clanNeedles: ["thorne clan"] })).toHaveLength(1);
    expect(filterTimelineEvents(events, { charNeedle: "zayn" })[0]?.title).toBe("Training Day");
    expect(filterTimelineEvents(events, { query: "chronicle" })[0]?.title).toBe("Diablo War II");
    expect(filterTimelineEvents(events, { era: "Era II" })).toHaveLength(0);
  });
});

describe("admin-audit-utils", () => {
  it("validates image URLs strictly", () => {
    expect(isValidImageUrl(null)).toBe(true);
    expect(isValidImageUrl("")).toBe(true);
    expect(isValidImageUrl("data:image/png;base64,abc")).toBe(true);
    expect(isValidImageUrl("https://example.com/art.webp")).toBe(true);
    expect(isValidImageUrl("/assets/hero.png")).toBe(true);
    expect(isValidImageUrl("javascript:alert(1)")).toBe(false);
    expect(isValidImageUrl("ftp://example.com/a.png")).toBe(false);
  });

  it("detects story dossier presence and escapes CSV cells", () => {
    expect(hasStoryText({ dossier: { all: { story: "Origin: Born in..." } } })).toBe(true);
    expect(hasStoryText({ dossier: { all: { story: "   " } } })).toBe(false);
    expect(hasStoryText({})).toBe(false);
    expect(csvCell('He said "hi"')).toBe('"He said ""hi"""');
  });

  it("detects duplicate archive names and dangling relation/membership IDs", () => {
    const res = computeAuditIntegrity({
      entities: [
        { id: "a", kind: "character", name: "Ethan" },
        { id: "b", kind: "character", name: " ethan " },
        { id: "g", kind: "clan", name: "Thorne" },
        { id: "codex:char:ethan", kind: "character", name: "Ethan" },
      ],
      relations: [
        { source_id: "a", target_id: "missing-id" },
        { source_id: "a", target_id: "b" },
      ],
      memberships: [
        { character_id: "a", group_id: "missing-group" },
        { character_id: "missing-char", group_id: "g" },
      ],
    });
    expect(res.duplicateKeys.has("character:ethan")).toBe(true);
    expect(res.duplicateKeys.has("clan:thorne")).toBe(false);
    expect(res.brokenLinkCounts.get("a")).toBe(2);
    expect(res.brokenLinkCounts.get("g")).toBe(1);
    expect(res.brokenLinkCounts.get("b")).toBeUndefined();
  });
});
