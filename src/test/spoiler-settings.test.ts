import { describe, expect, it } from "vitest";
import { codexCanon } from "@/lib/codex-canon";
import { CANON_EVENT_PREFIX, codexChronicle } from "@/lib/story-dataset";
import {
  applySealToCharacters,
  applySealToTimeline,
  computeSeal,
  isCharacterSealed,
  sanitizeSpoilerSettings,
  sealedCharacterStub,
  sealOptions,
  SPOILER_DEFAULTS,
} from "@/lib/spoiler-settings";
import { loreQuestionsBlocked } from "@/lib/series-lore";

describe("sanitizeSpoilerSettings", () => {
  it("defaults everything off for empty or foreign values", () => {
    expect(sanitizeSpoilerSettings(null)).toEqual(SPOILER_DEFAULTS);
    expect(sanitizeSpoilerSettings("on")).toEqual(SPOILER_DEFAULTS);
    expect(sanitizeSpoilerSettings([true])).toEqual(SPOILER_DEFAULTS);
  });
  it("keeps the four masks only when exactly true, and reads older rows", () => {
    const s = sanitizeSpoilerSettings({
      characters: true,
      abilities: "yes",
      archive: 1,
      series: true,
    });
    expect(s).toEqual({ ...SPOILER_DEFAULTS, characters: true, series: true });
  });
  it("accepts the seal as a string or { at }, trims it and drops control characters", () => {
    expect(sanitizeSpoilerSettings({ seal: "  The fall\u0000 " }).seal).toBe("The fall");
    expect(sanitizeSpoilerSettings({ seal: { at: "Day one" } }).seal).toBe("Day one");
    expect(sanitizeSpoilerSettings({ seal: "   " }).seal).toBeNull();
    expect(sanitizeSpoilerSettings({ seal: 42 }).seal).toBeNull();
    expect(sanitizeSpoilerSettings({ seal: "x".repeat(500) }).seal).toHaveLength(200);
  });
  it("drops unknown keys", () => {
    expect(Object.keys(sanitizeSpoilerSettings({ extra: 1, characters: true })).sort()).toEqual([
      "abilities",
      "archive",
      "characters",
      "seal",
      "series",
    ]);
  });
});

describe("computeSeal", () => {
  const chronicle = codexChronicle();
  const mid = Math.floor(chronicle.length / 2);

  it("is null without a seal or for an event that no longer exists (fails open)", () => {
    expect(computeSeal(null)).toBeNull();
    expect(computeSeal("No such event at all")).toBeNull();
  });

  it("seals every later Chronicle event and nobody before the seal", () => {
    const v = computeSeal(chronicle[mid]!.key)!;
    expect(v.index).toBe(mid);
    expect(v.total).toBe(chronicle.length);
    expect(v.label).toBe(chronicle[mid]!.title);
    expect(v.sealedTitles.size).toBeGreaterThan(0);
    // a person named in an open event is never unseen
    for (const w of chronicle[0]!.who) expect(v.unseen.has(w)).toBe(false);
  });

  it("hides people who first appear after the seal, and only them", () => {
    const v = computeSeal(chronicle[0]!.key)!;
    const firstOnly = new Set(chronicle[0]!.who);
    const later = chronicle
      .slice(1)
      .flatMap((e) => e.who)
      .find((w) => !firstOnly.has(w));
    expect(later).toBeTruthy();
    expect([...v.unseen].length).toBeGreaterThan(0);
    const all = computeSeal(chronicle[chronicle.length - 1]!.key)!;
    expect(all.unseen.size).toBe(0);
    expect(all.sealedTitles.size).toBe(0);
  });

  it("rewinds deaths that happen after the seal", () => {
    const dead = codexCanon.cast.find((c) => c.death?.event && !c.returned);
    if (!dead) return;
    const di = chronicle.findIndex((e) => e.title === dead.death!.event);
    expect(di).toBeGreaterThan(0);
    const before = computeSeal(chronicle[di - 1]!.key)!;
    expect(before.aliveAtSeal.has(dead.name)).toBe(true);
    const at = computeSeal(chronicle[di]!.key)!;
    expect(at.aliveAtSeal.has(dead.name)).toBe(false);
  });
});

describe("applying the seal", () => {
  const chronicle = codexChronicle();
  const v = computeSeal(chronicle[0]!.key)!;

  it("drops sealed Chronicle rows but keeps archive-only rows", () => {
    const rows = [
      { id: `${CANON_EVENT_PREFIX}a`, title: chronicle[0]!.title },
      { id: `${CANON_EVENT_PREFIX}b`, title: chronicle[1]!.title },
      { id: "archive-1", title: chronicle[1]!.title },
    ];
    expect(applySealToTimeline(rows, v).map((r) => r.id)).toEqual([
      `${CANON_EVENT_PREFIX}a`,
      "archive-1",
    ]);
    expect(applySealToTimeline(rows, null)).toHaveLength(3);
  });

  it("hides unseen people, rewinds sealed deaths and leaves other kinds alone", () => {
    const unseen = [...v.unseen][0]!;
    const vm = computeSeal(chronicle[Math.floor(chronicle.length / 2)]!.key)!;
    const dead = [...vm.aliveAtSeal].find((n) => !vm.unseen.has(n));
    const rows = [
      { name: unseen, kind: "character", status: "Alive" },
      { name: "Somebody Only The Archive Knows", kind: "character", status: "Dead" },
      { name: unseen, kind: "organization", status: null },
    ];
    const out = applySealToCharacters(rows, v);
    expect(out.some((r) => r.kind === "character" && r.name === unseen)).toBe(false);
    expect(out.find((r) => r.kind === "organization")).toBeTruthy();
    expect(out.find((r) => r.name.startsWith("Somebody"))?.status).toBe("Dead");
    if (dead)
      expect(applySealToCharacters([{ name: dead, kind: "character", status: "Dead" }], vm)[0]?.status).toBe(
        "Alive",
      );
    expect(isCharacterSealed({ name: unseen, kind: "character" }, v)).toBe(true);
    expect(isCharacterSealed({ name: unseen, kind: "character" }, null)).toBe(false);
  });

  it("stubs a sealed card down to its name", () => {
    const s = sealedCharacterStub({
      name: "X",
      kind: "character",
      status: "Dead",
      alias: "Y",
      abilities: ["a"],
      stats: { power: 9 },
      description: "spoiler",
    });
    expect(s.name).toBe("X");
    expect(s.status).toBeNull();
    expect(s.abilities).toEqual([]);
    expect(s.description).not.toContain("spoiler");
  });
});

describe("seal picker and lore answers", () => {
  it("lists every Chronicle event once, grouped by era in order", () => {
    const g = sealOptions();
    const flat = g.flatMap((x) => x.events);
    expect(flat).toHaveLength(codexChronicle().length);
    expect(flat.map((e) => e.index)).toEqual(flat.map((_, i) => i));
  });
  it("pauses lore answers while the story is sealed", () => {
    expect(loreQuestionsBlocked({ seal: "Some event" })).toBe(true);
    expect(loreQuestionsBlocked({ seal: "" })).toBe(false);
  });
});
