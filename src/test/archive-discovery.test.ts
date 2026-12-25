import { beforeEach, describe, expect, it } from "vitest";
import {
  buildPresetLabel,
  deleteSearchPreset,
  readSearchPresets,
  sanitizeSearchPresets,
  saveSearchPreset,
} from "@/lib/search-presets";
import {
  collectBloodlineBuckets,
  extractBloodlineIds,
  matchesBloodline,
} from "@/lib/bloodline-filter";
import { computeAbilityInsights } from "@/lib/ability-insights";
import { groupEventsByEra, matchCharacterTimelineEvents } from "@/lib/character-chronicle";
import type { TimelineEvent } from "@/lib/entities";

describe("search-presets", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("saves, deduplicates, reads, and deletes presets cleanly", () => {
    const first = saveSearchPreset({ filter: "characters", query: "Ethan" });
    expect(first).toHaveLength(1);
    expect(first[0]?.label).toBe("Characters: Ethan");

    const deduped = saveSearchPreset({ filter: "characters", query: "ethan" }, first);
    expect(deduped).toHaveLength(1);

    const second = saveSearchPreset({ filter: "saved", query: "" }, deduped);
    expect(second).toHaveLength(2);
    expect(readSearchPresets()).toHaveLength(2);

    const afterDelete = deleteSearchPreset(second[0]!.id);
    expect(afterDelete).toHaveLength(1);
  });

  it("sanitizes invalid entries and ignores empty presets", () => {
    expect(buildPresetLabel("all", "   ")).toBe("Preset");
    const cleaned = sanitizeSearchPresets([
      { id: "bad", label: "All empty", filter: "all", query: "" },
      { id: "ok", label: "Orgs", filter: "orgs", query: "kara" },
    ]);
    expect(cleaned).toHaveLength(1);
    expect(cleaned[0]?.id).toBe("ok");
  });
});

describe("bloodline-filter", () => {
  it("extracts bloodline ids from cast metadata and dossier entries", () => {
    const zayn = { name: "Zayn Hayes", kind: "character", stats: {} };
    const custom = {
      name: "Original Hero",
      kind: "character",
      stats: { dossier: { all: { bloodline: "The Nezha royal branch" } } },
    };

    expect(extractBloodlineIds(zayn)).toContain("el-mansur");
    expect(matchesBloodline(custom, "nezha")).toBe(true);
    expect(matchesBloodline(custom, "el-mansur")).toBe(false);

    const buckets = collectBloodlineBuckets([zayn, custom]);
    expect(buckets.some((b) => b.id === "el-mansur")).toBe(true);
    expect(buckets.some((b) => b.id === "nezha")).toBe(true);
  });
});

describe("ability-insights", () => {
  it("detects shared branches, opposing contrasts, and tier edges", () => {
    const defs: Record<
      string,
      {
        key: string;
        label: string;
        tier: "Mythic" | "Rare" | "Standard";
        group: "power" | "element";
        description: string;
      }
    > = {
      aether_dominion: {
        key: "aether_dominion",
        label: "Aether Dominion",
        tier: "Mythic",
        group: "power",
        description: "Control of Aether between matter and soul.",
      },
      pyro: {
        key: "pyro",
        label: "Pyrokinesis",
        tier: "Rare",
        group: "element",
        description: "Fire and flame control.",
      },
      hydro: {
        key: "hydro",
        label: "Hydrokinesis",
        tier: "Rare",
        group: "element",
        description: "Water flow manipulation.",
      },
      ember: {
        key: "ember",
        label: "Ember Step",
        tier: "Standard",
        group: "element",
        description: "Short fire dash.",
      },
    };

    const res = computeAbilityInsights(
      ["aether_dominion", "pyro"],
      ["hydro", "ember"],
      (k) => defs[k] ?? { key: k, label: k, tier: "Standard", group: "power", description: "" },
    );

    expect(res.tierEdge).toBe("left");
    expect(res.sharedBranches.some((b) => b.id === "fire")).toBe(true);
    expect(res.contrasts.some((c) => c.id === "fire-water")).toBe(true);
  });
});

describe("character-chronicle", () => {
  const mkEvent = (
    id: string,
    title: string,
    description: string,
    era: string,
    sort_order: number,
  ): TimelineEvent => ({
    id,
    title,
    description,
    era,
    series: era,
    sort_order,
    impact: 2,
    source: null,
    created_at: "2026-01-01T00:00:00Z",
  });

  it("matches character names safely and respects allowAlias flag", () => {
    const events = [
      mkEvent("1", "Shelter Founding", "Ethan opens the shelter.", "Pre-Sentinels", 1),
      mkEvent("2", "Gale Warden Emerges", "The Gale Warden stops the raid.", "Sentinels S1", 2),
      mkEvent("3", "Unrelated Summit", "A council meets in silence.", "Sentinels S1", 3),
    ];

    const withAlias = matchCharacterTimelineEvents(
      { name: "Ethan", alias: "Gale Warden" },
      events,
      { allowAlias: true },
    );
    expect(withAlias.map((e) => e.id)).toEqual(["1", "2"]);

    const withoutAlias = matchCharacterTimelineEvents(
      { name: "Ethan", alias: "Gale Warden" },
      events,
      { allowAlias: false },
    );
    expect(withoutAlias.map((e) => e.id)).toEqual(["1"]);

    const grouped = groupEventsByEra(withAlias);
    expect(grouped).toHaveLength(2);
    expect(grouped[0]?.era).toBe("Pre-Sentinels");
  });
});
