import { describe, expect, it } from "vitest";
import { FX_LINEAGES } from "@/lib/ability-fx";
import { defaultKeyOf } from "@/lib/ability-assign";
import { codexChains } from "@/lib/codex-chains";
import { buildCodexFeed } from "@/lib/codex-feed";

const base = {
  entities: [],
  series: [],
  abilities: [],
  staff: false,
  mode: "codex",
  modes: [],
};

describe("Codex feed upgrade chains", () => {
  it("exports confirmed and unconfirmed chains, never 'not an upgrade' ones", () => {
    const chains = codexChains(FX_LINEAGES);
    const ids = chains.map((c) => c.id);
    expect(ids).toContain("lightning");
    expect(ids).toContain("arcane");
    expect(ids).not.toContain("duskmoor");
    expect(chains.find((c) => c.id === "lightning")?.confirmed).toBe(true);
    expect(chains.find((c) => c.id === "arcane")?.confirmed).toBe(false);
  });

  it("keeps the lowest-first order and sends defaultKeyOf match keys", () => {
    const l = codexChains(FX_LINEAGES).find((c) => c.id === "lightning")!;
    expect(l.steps).toHaveLength(4);
    expect(l.steps[0]!.m).toContain("lightning");
    expect(l.steps[3]!.m).toContain("red_lightning");
    for (const s of l.steps) {
      expect(s.n.length).toBeGreaterThan(0);
      for (const k of s.m) expect(k).toBe(defaultKeyOf(k));
    }
  });

  it("shows a step under its Codex canon name when one resolves to it", () => {
    const [c] = codexChains(
      [{ id: "x", label: "Test", steps: ["purple_lightning", "red_lightning"] }],
      ["Purple Lightning*"],
    );
    expect(c!.steps[0]!.n).toBe("Purple Lightning");
  });

  it("uses admin overrides when given and drops chains under the abilities mask", () => {
    const custom = [{ id: "c", label: "Custom", steps: ["wind", "wind_guardian"] }];
    const feed = buildCodexFeed({ ...base, chains: custom });
    expect(feed.chains?.map((c) => c.id)).toEqual(["c"]);
    const masked = buildCodexFeed({
      ...base,
      chains: custom,
      masked: { characters: false, abilities: true, archive: false, series: false },
    });
    expect(masked.chains).toEqual([]);
  });
});
