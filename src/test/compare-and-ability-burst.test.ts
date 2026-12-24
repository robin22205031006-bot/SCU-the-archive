import { describe, expect, it } from "vitest";
import {
  ABILITY_BURST_MAX_PARTICLES,
  ABILITY_BURST_STRIDE,
  generateAbilityBurstAttributes,
} from "@/lib/ability-burst-gl";
import { resolveBurstDiscipline } from "@/components/dossier-ability-actions";
import {
  computeCompareRadarMetrics,
  computeMatchupSummary,
  resolveFeaturedRivalries,
} from "@/lib/compare-matchup";
import type { Entity } from "@/lib/entities";

function makeRng(seed = 42) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function makeChar(id: string, name: string, abilities: string[] = []): Entity {
  return {
    id,
    name,
    kind: "character",
    abilities,
  } as Entity;
}

describe("expanded ability WebGL burst engine", () => {
  it("generates bounded GPU attributes for each discipline", () => {
    for (const discipline of ["lightning", "nature", "wind", "flame", "aether"] as const) {
      const data = generateAbilityBurstAttributes({
        discipline,
        count: 16,
        originX: 0.5,
        originY: 0.4,
        birthTime: 1.25,
        rng: makeRng(7),
      });
      expect(data.length).toBe(16 * ABILITY_BURST_STRIDE);
      for (let i = 0; i < 16; i++) {
        const base = i * ABILITY_BURST_STRIDE;
        expect(data[base + 0]).toBeGreaterThanOrEqual(0.02);
        expect(data[base + 0]).toBeLessThanOrEqual(0.98);
        expect(data[base + 4]).toBeCloseTo(1.25, 5);
        expect(data[base + 5]).toBeGreaterThan(0);
        expect(data[base + 6]).toBeGreaterThan(0);
      }
    }
  });

  it("clamps oversized particle requests to ABILITY_BURST_MAX_PARTICLES", () => {
    const data = generateAbilityBurstAttributes({
      discipline: "lightning",
      count: 9999,
      originX: 0.5,
      originY: 0.5,
      birthTime: 0,
      rng: makeRng(3),
    });
    expect(data.length).toBe(ABILITY_BURST_MAX_PARTICLES * ABILITY_BURST_STRIDE);
  });

  it("maps signature SCU characters and physics families to the right burst engine", () => {
    expect(resolveBurstDiscipline("Elizah")).toBe("blood");
    expect(resolveBurstDiscipline("Xinea")).toBe("aether");
    expect(resolveBurstDiscipline("Zayn")).toBe("lightning");
    expect(resolveBurstDiscipline("Alt Zayn", "red-lightning")).toBe("lightning");
    expect(resolveBurstDiscipline("Nytheris")).toBe("nature");
    expect(resolveBurstDiscipline("Ethan Thorne")).toBe("wind");
    expect(resolveBurstDiscipline("Azwar")).toBe("flame");
    expect(resolveBurstDiscipline("Diablo", "draconic-flame")).toBe("flame");
    expect(resolveBurstDiscipline("Unknown Civilian", "martial")).toBeNull();
  });
});

describe("compare matchup analytics & rivalries", () => {
  it("computes stat leads, total delta, and ability overlap percentage", () => {
    const summary = computeMatchupSummary(
      ["gale", "strike", "step"],
      ["strike", "blood"],
      [
        { l: 90, r: 80 },
        { l: 70, r: 85 },
        { l: 75, r: 75 },
        { l: 88, r: 60 },
      ],
    );
    expect(summary.totalLeft).toBe(323);
    expect(summary.totalRight).toBe(300);
    expect(summary.delta).toBe(23);
    expect(summary.leadSide).toBe("left");
    expect(summary.winsLeft).toBe(2);
    expect(summary.winsRight).toBe(1);
    expect(summary.ties).toBe(1);
    expect(summary.sharedCount).toBe(1);
    expect(summary.uniqueLeft).toBe(2);
    expect(summary.uniqueRight).toBe(1);
    expect(summary.overlapPct).toBe(25);
  });

  it("resolves featured rivalries against the visible character roster", () => {
    const roster = [
      makeChar("1", "Ethan Thorne"),
      makeChar("2", "Elizah"),
      makeChar("3", "Zayn"),
      makeChar("4", "Alt Zayn"),
      makeChar("5", "Xinea"),
    ];
    const resolved = resolveFeaturedRivalries(roster);
    expect(resolved.map((r) => r.id)).toEqual(["ethan-elizah", "zayn-alt"]);
  });

  it("computes ability overlap, lethality, speed, and versatility radar points", () => {
    const points = computeCompareRadarMetrics(
      ["gale", "strike", "step", "barrage"],
      ["gale", "blood"],
      { power: 80, agility: 92, tactical_iq: 85, clan_mastery: 70, weapon_proficiency: 60 },
      { power: 90, agility: 74, tactical_iq: 65, clan_mastery: 80, weapon_proficiency: 85 },
    );
    expect(points.map((p) => p.metric)).toEqual([
      "Ability Overlap",
      "Lethality",
      "Speed",
      "Versatility",
    ]);
    // 1 shared ability out of 4 vs 2
    expect(points[0]).toMatchObject({ left: 25, right: 50 });
    // Lethality: 80*.55 + 60*.3 + 70*.15 = 72.5 -> 73; 90*.55 + 85*.3 + 80*.15 = 87
    expect(points[1]).toMatchObject({ left: 73, right: 87 });
    expect(points[2]).toMatchObject({ left: 92, right: 74 });
    for (const pt of points) {
      expect(pt.left).toBeGreaterThanOrEqual(0);
      expect(pt.left).toBeLessThanOrEqual(100);
      expect(pt.right).toBeGreaterThanOrEqual(0);
      expect(pt.right).toBeLessThanOrEqual(100);
    }
  });
});
