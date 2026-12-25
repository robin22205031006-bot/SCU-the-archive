import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { computeAbilityInsights } from "@/lib/ability-insights";
import {
  buildCharacterElementalCluster,
  buildPowerElementalCluster,
} from "@/lib/elemental-cluster";
import { ElementalClusterGraph } from "@/components/elemental-cluster-graph";
import { abilityDef } from "@/lib/abilities";

describe("elemental-cluster", () => {
  it("builds shared bridge nodes, oppositions, and affinities for character matchups", () => {
    const insights = computeAbilityInsights(
      ["pyrokinesis", "lightning_manipulation", "wind_guardian"],
      ["hydrokinesis", "wind_guardian"],
      (k) => abilityDef(k),
    );
    const graph = buildCharacterElementalCluster("Ethan", "Velonda", insights);
    const nodeIds = new Set(graph.nodes.map((n) => n.id));

    expect(graph.nodes.some((n) => n.id === "entity:left" && n.label === "Ethan")).toBe(true);
    expect(graph.nodes.some((n) => n.id === "entity:right" && n.label === "Velonda")).toBe(true);
    expect(graph.hasRelationships).toBe(true);

    // Every link references valid node ids
    for (const link of graph.links) {
      const s = typeof link.source === "string" ? link.source : link.source.id;
      const t = typeof link.target === "string" ? link.target : link.target.id;
      expect(nodeIds.has(s), `missing source ${s}`).toBe(true);
      expect(nodeIds.has(t), `missing target ${t}`).toBe(true);
    }

    // Fire vs Water opposition and Fire/Lightning affinity detected
    expect(graph.links.some((l) => l.kind === "opposition")).toBe(true);
    expect(graph.links.some((l) => l.kind === "affinity")).toBe(true);
  });

  it("builds ability-to-ability elemental clusters including shared branch bridges", () => {
    const same = buildPowerElementalCluster(abilityDef("pyrokinesis"), abilityDef("ember_shot"), 2);
    expect(same.hasRelationships).toBe(true);
    expect(same.nodes.some((n) => n.side === "shared")).toBe(true);
    expect(same.links.some((l) => l.label.includes("shared wielder"))).toBe(true);

    const opposed = buildPowerElementalCluster(
      abilityDef("pyrokinesis"),
      abilityDef("hydrokinesis"),
      0,
    );
    expect(opposed.links.some((l) => l.kind === "opposition" && l.label === "Fire vs Water")).toBe(
      true,
    );
  });

  it("renders ElementalClusterGraph cleanly and cleans up on unmount", () => {
    const data = buildPowerElementalCluster(
      abilityDef("pyrokinesis"),
      abilityDef("hydrokinesis"),
      1,
    );
    const { container, unmount } = render(<ElementalClusterGraph data={data} />);
    expect(container.querySelector('[data-testid="elemental-cluster-graph"]')).toBeTruthy();
    expect(container.querySelectorAll("svg line").length).toBeGreaterThanOrEqual(2);
    expect(container.querySelectorAll("svg g.ec-node").length).toBe(data.nodes.length);
    expect(() => unmount()).not.toThrow();
  });
});
