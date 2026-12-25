/**
 * Pure elemental & branch relationship cluster graph builder for D3.js force layouts.
 * Derives nodes and edges strictly from real SCU branch profiles and ability metadata
 * — never invents fake canon matchups or win probabilities.
 */
import type { AbilityInsights } from "@/lib/ability-insights";
import { branchForAbility } from "@/lib/ability-branch";
import type { AbilityDef } from "@/lib/abilities";

export type ClusterNodeKind = "entity" | "branch" | "ability";
export type ClusterSide = "left" | "right" | "shared" | "related";
export type ClusterLinkKind = "membership" | "shared" | "opposition" | "affinity";

export interface ElementalClusterNode {
  id: string;
  label: string;
  kind: ClusterNodeKind;
  side: ClusterSide;
  branchId?: string;
  color: string;
  radius: number;
  weight: number;
  detail: string;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface ElementalClusterLink {
  id: string;
  source: string | ElementalClusterNode;
  target: string | ElementalClusterNode;
  kind: ClusterLinkKind;
  label: string;
  note: string;
  strength: number;
}

export interface ElementalClusterGraphData {
  nodes: ElementalClusterNode[];
  links: ElementalClusterLink[];
  hasRelationships: boolean;
}

export const ELEMENT_BRANCH_COLORS: Record<string, string> = {
  aether: "#b79cff",
  judgement: "#ffc93d",
  sun: "#ff9f1c",
  moon: "#9db4ff",
  balance: "#7dd3fc",
  time: "#22d3ee",
  order: "#a5f3fc",
  chaos: "#fb7185",
  mind: "#c084fc",
  space: "#818cf8",
  curse: "#d946ef",
  reality: "#f472b6",
  domain: "#e879f9",
  guardian: "#4ade80",
  fire: "#f97316",
  water: "#38bdf8",
  earth: "#d97706",
  air: "#6ee7b7",
  lightning: "#60a5fa",
  light: "#fde047",
  shadow: "#94a3b8",
  life: "#4ade80",
  beast: "#fbbf24",
  venom: "#a3e635",
  blood: "#f43f5e",
  arcane: "#60a5fa",
  energy: "#38bdf8",
  resonance: "#fb923c",
  assassin: "#a78bfa",
  soldier: "#cbd5e1",
  blade: "#ef4444",
  seal: "#c084fc",
  tech: "#22d3ee",
  archive: "#94a3b8",
};

export function branchColor(id?: string): string {
  if (!id) return "#94a3b8";
  return ELEMENT_BRANCH_COLORS[id] ?? "#60a5fa";
}

interface RelationPair {
  a: string;
  b: string;
  kind: "opposition" | "affinity";
  label: string;
  note: string;
}

export const ELEMENTAL_RELATION_PAIRS: ReadonlyArray<RelationPair> = [
  // Canonical oppositions
  {
    a: "order",
    b: "chaos",
    kind: "opposition",
    label: "Order vs Chaos",
    note: "Structured rule-setting collides with disruptive entropy.",
  },
  {
    a: "light",
    b: "shadow",
    kind: "opposition",
    label: "Light vs Shadow",
    note: "Radiant visibility contests concealment and ambush control.",
  },
  {
    a: "sun",
    b: "moon",
    kind: "opposition",
    label: "Sun vs Moon",
    note: "Solar output meets lunar rhythm and defensive ebb.",
  },
  {
    a: "fire",
    b: "water",
    kind: "opposition",
    label: "Fire vs Water",
    note: "Thermal pressure trades directly with flow and suppression.",
  },
  {
    a: "earth",
    b: "air",
    kind: "opposition",
    label: "Earth vs Air",
    note: "Grounded fortification faces aerial mobility and range.",
  },
  {
    a: "time",
    b: "space",
    kind: "opposition",
    label: "Time vs Space",
    note: "Tempo manipulation challenges positional control.",
  },
  {
    a: "aether",
    b: "blood",
    kind: "opposition",
    label: "Aether vs Blood",
    note: "Soul-layer phasing contrasts visceral vitality arts.",
  },
  {
    a: "judgement",
    b: "curse",
    kind: "opposition",
    label: "Judgement vs Curse",
    note: "Absolute verdict authority pushes back against hex pressure.",
  },
  // Harmonic elemental & law affinities
  {
    a: "fire",
    b: "lightning",
    kind: "affinity",
    label: "Combustion & Storm",
    note: "High-energy thermal output pairs naturally with arc speed.",
  },
  {
    a: "air",
    b: "lightning",
    kind: "affinity",
    label: "Tempest Conduit",
    note: "Atmospheric currents carry and amplify electrical discharge.",
  },
  {
    a: "water",
    b: "life",
    kind: "affinity",
    label: "Tidal Renewal",
    note: "Flowing energy reinforces recovery and adaptive defense.",
  },
  {
    a: "sun",
    b: "light",
    kind: "affinity",
    label: "Solar Radiance",
    note: "Sunlight channels directly into revealing and searing light.",
  },
  {
    a: "light",
    b: "judgement",
    kind: "affinity",
    label: "Radiant Verdict",
    note: "Absolute revelation underpins Judgement authority.",
  },
  {
    a: "moon",
    b: "shadow",
    kind: "affinity",
    label: "Lunar Veil",
    note: "Protective darkness resonates with lunar ebb and concealment.",
  },
  {
    a: "moon",
    b: "aether",
    kind: "affinity",
    label: "Veil of Aether",
    note: "Primordial darkness bridges toward the soul-matter layer.",
  },
  {
    a: "earth",
    b: "life",
    kind: "affinity",
    label: "Rooted Growth",
    note: "Terrain stability anchors organic and restorative kits.",
  },
  {
    a: "space",
    b: "aether",
    kind: "affinity",
    label: "Folded Layer",
    note: "Spatial geometry aligns with phase-shifting aether paths.",
  },
  {
    a: "blood",
    b: "curse",
    kind: "affinity",
    label: "Crimson Hex",
    note: "Vitality contracts frequently overlap with cursed bindings.",
  },
  {
    a: "mind",
    b: "arcane",
    kind: "affinity",
    label: "Focus & Sigil",
    note: "Mental precision sharpens layered arcane casting.",
  },
  {
    a: "energy",
    b: "lightning",
    kind: "affinity",
    label: "Live Current",
    note: "Stored charge converts cleanly into kinetic bursts.",
  },
  {
    a: "balance",
    b: "order",
    kind: "affinity",
    label: "Harmonic Law",
    note: "Equilibrium stabilizes systemic rule enforcement.",
  },
  {
    a: "venom",
    b: "blood",
    kind: "affinity",
    label: "Toxin Vector",
    note: "Bloodstream pressure accelerates venomous attrition.",
  },
  {
    a: "beast",
    b: "life",
    kind: "affinity",
    label: "Primal Vitality",
    note: "Totemic instincts draw on raw biological endurance.",
  },
  {
    a: "blade",
    b: "assassin",
    kind: "affinity",
    label: "Precision Strike",
    note: "Edged mastery amplifies stealth and lethal openings.",
  },
  {
    a: "seal",
    b: "arcane",
    kind: "affinity",
    label: "Warded Glyph",
    note: "Binding seals anchor complex ritual circles.",
  },
];

/** Builds a D3 force-directed elemental cluster graph from two fighters' AbilityInsights. */
export function buildCharacterElementalCluster(
  leftName: string,
  rightName: string,
  insights: AbilityInsights,
  leftColor?: string,
  rightColor?: string,
): ElementalClusterGraphData {
  const nodes: ElementalClusterNode[] = [];
  const links: ElementalClusterLink[] = [];
  const linkSeen = new Set<string>();

  const addLink = (link: ElementalClusterLink) => {
    const s = typeof link.source === "string" ? link.source : link.source.id;
    const t = typeof link.target === "string" ? link.target : link.target.id;
    const key = [s, t].sort().join("<>") + ":" + link.kind;
    if (linkSeen.has(key)) return;
    linkSeen.add(key);
    links.push(link);
  };

  const leftId = "entity:left";
  const rightId = "entity:right";

  nodes.push({
    id: leftId,
    label: leftName,
    kind: "entity",
    side: "left",
    color: leftColor || "#38bdf8",
    radius: 26,
    weight: Math.max(
      1,
      insights.left.branches.reduce((acc, b) => acc + b.count, 0),
    ),
    detail: insights.left.peakTier ? `Peak tier: ${insights.left.peakTier}` : "Combatant kit",
  });
  nodes.push({
    id: rightId,
    label: rightName,
    kind: "entity",
    side: "right",
    color: rightColor || "#f472b6",
    radius: 26,
    weight: Math.max(
      1,
      insights.right.branches.reduce((acc, b) => acc + b.count, 0),
    ),
    detail: insights.right.peakTier ? `Peak tier: ${insights.right.peakTier}` : "Combatant kit",
  });

  const sharedSet = new Set(insights.sharedBranches.map((b) => b.id));
  const branchNodeIds = new Map<string, string[]>();

  const registerBranch = (brId: string, nodeId: string) => {
    const list = branchNodeIds.get(brId) ?? [];
    if (!list.includes(nodeId)) list.push(nodeId);
    branchNodeIds.set(brId, list);
  };

  const leftBranches = insights.left.branches.slice(0, 7);
  const rightBranches = insights.right.branches.slice(0, 7);

  // Shared branches sit as glowing bridge nodes between both fighters
  for (const br of insights.sharedBranches.slice(0, 6)) {
    const nid = `br:shared:${br.id}`;
    const lCount = insights.left.branches.find((b) => b.id === br.id)?.count ?? 1;
    const rCount = insights.right.branches.find((b) => b.id === br.id)?.count ?? 1;
    nodes.push({
      id: nid,
      label: br.label,
      kind: "branch",
      side: "shared",
      branchId: br.id,
      color: branchColor(br.id),
      radius: Math.min(22, 13 + (lCount + rCount) * 1.4),
      weight: lCount + rCount,
      detail: `Shared branch (${leftName}: ${lCount}, ${rightName}: ${rCount})`,
    });
    registerBranch(br.id, nid);
    addLink({
      id: `lnk:l:${br.id}`,
      source: leftId,
      target: nid,
      kind: "shared",
      label: `Shared ${br.label}`,
      note: `Both wielders draw on ${br.label}.`,
      strength: 0.72,
    });
    addLink({
      id: `lnk:r:${br.id}`,
      source: rightId,
      target: nid,
      kind: "shared",
      label: `Shared ${br.label}`,
      note: `Both wielders draw on ${br.label}.`,
      strength: 0.72,
    });
  }

  for (const br of leftBranches) {
    if (sharedSet.has(br.id)) continue;
    const nid = `br:l:${br.id}`;
    nodes.push({
      id: nid,
      label: br.label,
      kind: "branch",
      side: "left",
      branchId: br.id,
      color: branchColor(br.id),
      radius: Math.min(20, 11 + br.count * 2),
      weight: br.count,
      detail: `${leftName} · ${br.count} ${br.count === 1 ? "ability" : "abilities"} (${br.branchTier})`,
    });
    registerBranch(br.id, nid);
    addLink({
      id: `mem:l:${br.id}`,
      source: leftId,
      target: nid,
      kind: "membership",
      label: br.label,
      note: `${leftName} channels ${br.label}.`,
      strength: 0.65,
    });
  }

  for (const br of rightBranches) {
    if (sharedSet.has(br.id)) continue;
    const nid = `br:r:${br.id}`;
    nodes.push({
      id: nid,
      label: br.label,
      kind: "branch",
      side: "right",
      branchId: br.id,
      color: branchColor(br.id),
      radius: Math.min(20, 11 + br.count * 2),
      weight: br.count,
      detail: `${rightName} · ${br.count} ${br.count === 1 ? "ability" : "abilities"} (${br.branchTier})`,
    });
    registerBranch(br.id, nid);
    addLink({
      id: `mem:r:${br.id}`,
      source: rightId,
      target: nid,
      kind: "membership",
      label: br.label,
      note: `${rightName} channels ${br.label}.`,
      strength: 0.65,
    });
  }

  let hasRelationships = insights.sharedBranches.length > 0;
  for (const pair of ELEMENTAL_RELATION_PAIRS) {
    const aNodes = branchNodeIds.get(pair.a);
    const bNodes = branchNodeIds.get(pair.b);
    if (!aNodes?.length || !bNodes?.length) continue;
    for (const aId of aNodes) {
      for (const bId of bNodes) {
        if (aId === bId) continue;
        addLink({
          id: `rel:${pair.kind}:${aId}:${bId}`,
          source: aId,
          target: bId,
          kind: pair.kind,
          label: pair.label,
          note: pair.note,
          strength: pair.kind === "opposition" ? 0.25 : 0.42,
        });
        hasRelationships = true;
      }
    }
  }

  return { nodes, links, hasRelationships };
}

/** Builds a D3 force-directed elemental cluster graph comparing two individual abilities. */
export function buildPowerElementalCluster(
  left: Pick<AbilityDef, "key" | "label" | "description" | "group" | "tier">,
  right: Pick<AbilityDef, "key" | "label" | "description" | "group" | "tier">,
  sharedHoldersCount = 0,
): ElementalClusterGraphData {
  const lBr = branchForAbility(left.label, left.description, left.group, left.key);
  const rBr = branchForAbility(right.label, right.description, right.group, right.key);

  const nodes: ElementalClusterNode[] = [];
  const links: ElementalClusterLink[] = [];
  const nodeIds = new Set<string>();
  const linkSeen = new Set<string>();

  const addNode = (n: ElementalClusterNode) => {
    if (nodeIds.has(n.id)) return;
    nodeIds.add(n.id);
    nodes.push(n);
  };
  const addLink = (l: ElementalClusterLink) => {
    const s = typeof l.source === "string" ? l.source : l.source.id;
    const t = typeof l.target === "string" ? l.target : l.target.id;
    const key = [s, t].sort().join("<>") + ":" + l.kind;
    if (linkSeen.has(key)) return;
    linkSeen.add(key);
    links.push(l);
  };

  addNode({
    id: "ab:left",
    label: left.label,
    kind: "ability",
    side: "left",
    branchId: lBr.id,
    color: branchColor(lBr.id),
    radius: 24,
    weight: 4,
    detail: `${left.tier} · ${lBr.label}`,
  });
  addNode({
    id: "ab:right",
    label: right.label,
    kind: "ability",
    side: "right",
    branchId: rBr.id,
    color: branchColor(rBr.id),
    radius: 24,
    weight: 4,
    detail: `${right.tier} · ${rBr.label}`,
  });

  const sameBranch = lBr.id === rBr.id;
  if (sameBranch) {
    const bid = `br:shared:${lBr.id}`;
    addNode({
      id: bid,
      label: lBr.label,
      kind: "branch",
      side: "shared",
      branchId: lBr.id,
      color: branchColor(lBr.id),
      radius: 19,
      weight: 3,
      detail: `Shared branch (${lBr.branchTier})`,
    });
    addLink({
      id: "ab:l:shared",
      source: "ab:left",
      target: bid,
      kind: "shared",
      label: `Same branch: ${lBr.label}`,
      note: `Both abilities belong to the ${lBr.label} tree.`,
      strength: 0.72,
    });
    addLink({
      id: "ab:r:shared",
      source: "ab:right",
      target: bid,
      kind: "shared",
      label: `Same branch: ${rBr.label}`,
      note: `Both abilities belong to the ${rBr.label} tree.`,
      strength: 0.72,
    });
  } else {
    const lbId = `br:l:${lBr.id}`;
    const rbId = `br:r:${rBr.id}`;
    addNode({
      id: lbId,
      label: lBr.label,
      kind: "branch",
      side: "left",
      branchId: lBr.id,
      color: branchColor(lBr.id),
      radius: 17,
      weight: 2,
      detail: `${lBr.branchTier} branch`,
    });
    addNode({
      id: rbId,
      label: rBr.label,
      kind: "branch",
      side: "right",
      branchId: rBr.id,
      color: branchColor(rBr.id),
      radius: 17,
      weight: 2,
      detail: `${rBr.branchTier} branch`,
    });
    addLink({
      id: "ab:l:br",
      source: "ab:left",
      target: lbId,
      kind: "membership",
      label: lBr.label,
      note: `${left.label} belongs to ${lBr.label}.`,
      strength: 0.7,
    });
    addLink({
      id: "ab:r:br",
      source: "ab:right",
      target: rbId,
      kind: "membership",
      label: rBr.label,
      note: `${right.label} belongs to ${rBr.label}.`,
      strength: 0.7,
    });
  }

  if (sharedHoldersCount > 0) {
    addLink({
      id: "ab:holders",
      source: "ab:left",
      target: "ab:right",
      kind: "shared",
      label: `${sharedHoldersCount} shared ${sharedHoldersCount === 1 ? "wielder" : "wielders"}`,
      note: "Characters in the archive wield both powers together.",
      strength: 0.38,
    });
  }

  let hasRelationships = sameBranch || sharedHoldersCount > 0;
  // Direct & neighboring elemental relationships around either branch
  const present = new Set([lBr.id, rBr.id]);
  for (const pair of ELEMENTAL_RELATION_PAIRS) {
    const hasA = present.has(pair.a);
    const hasB = present.has(pair.b);
    if (!hasA && !hasB) continue;

    if (hasA && hasB && !sameBranch) {
      addLink({
        id: `ab:rel:${pair.a}:${pair.b}`,
        source: pair.a === lBr.id ? `br:l:${lBr.id}` : `br:r:${rBr.id}`,
        target: pair.b === rBr.id ? `br:r:${rBr.id}` : `br:l:${lBr.id}`,
        kind: pair.kind,
        label: pair.label,
        note: pair.note,
        strength: pair.kind === "opposition" ? 0.3 : 0.45,
      });
      hasRelationships = true;
    } else if (hasA !== hasB) {
      // Surface up to 2 related neighbor branches per side so the cluster reveals wider elemental ties
      const other = hasA ? pair.b : pair.a;
      const anchor = hasA ? pair.a : pair.b;
      const neighborId = `br:rel:${other}`;
      if (nodes.filter((n) => n.side === "related").length >= 4 && !nodeIds.has(neighborId)) {
        continue;
      }
      addNode({
        id: neighborId,
        label: other.charAt(0).toUpperCase() + other.slice(1),
        kind: "branch",
        side: "related",
        branchId: other,
        color: branchColor(other),
        radius: 12,
        weight: 1,
        detail: `${pair.kind === "opposition" ? "Opposes" : "Resonates with"} ${anchor.charAt(0).toUpperCase() + anchor.slice(1)}`,
      });
      const sourceId = sameBranch
        ? `br:shared:${anchor}`
        : anchor === lBr.id
          ? `br:l:${lBr.id}`
          : `br:r:${rBr.id}`;
      addLink({
        id: `ab:n:${pair.kind}:${sourceId}:${neighborId}`,
        source: sourceId,
        target: neighborId,
        kind: pair.kind,
        label: pair.label,
        note: pair.note,
        strength: 0.25,
      });
      hasRelationships = true;
    }
  }

  return { nodes, links, hasRelationships };
}
