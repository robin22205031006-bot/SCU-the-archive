/**
 * Pure side-by-side ability synergy & tactical contrast analyzer.
 * Derives insights strictly from real ability registry tiers and Codex branches
 * — never invents fake canon outcomes or win probabilities.
 */
import { branchForAbility, type CodexBranchMeta } from "@/lib/ability-branch";
import type { AbilityDef, AbilityTier } from "@/lib/abilities";

export interface BranchCounterPair {
  id: string;
  label: string;
  leftBranch: string;
  rightBranch: string;
  note: string;
}

const OPPOSITION_PAIRS: ReadonlyArray<{
  id: string;
  a: string;
  b: string;
  label: string;
  note: string;
}> = [
  {
    id: "order-chaos",
    a: "order",
    b: "chaos",
    label: "Order vs Chaos",
    note: "Structured rule-setting collides with disruptive entropy.",
  },
  {
    id: "light-shadow",
    a: "light",
    b: "shadow",
    label: "Light vs Shadow",
    note: "Radiant visibility contests concealment and ambush control.",
  },
  {
    id: "sun-moon",
    a: "sun",
    b: "moon",
    label: "Sun vs Moon",
    note: "Solar output meets lunar rhythm and defensive ebb.",
  },
  {
    id: "fire-water",
    a: "fire",
    b: "water",
    label: "Fire vs Water",
    note: "Thermal pressure trades directly with flow and suppression.",
  },
  {
    id: "earth-air",
    a: "earth",
    b: "air",
    label: "Earth vs Air",
    note: "Grounded fortification faces aerial mobility and range.",
  },
  {
    id: "time-space",
    a: "time",
    b: "space",
    label: "Time vs Space",
    note: "Tempo manipulation challenges positional control.",
  },
  {
    id: "aether-blood",
    a: "aether",
    b: "blood",
    label: "Aether vs Blood",
    note: "Soul-layer phasing contrasts visceral vitality arts.",
  },
  {
    id: "judgement-curse",
    a: "judgement",
    b: "curse",
    label: "Judgement vs Curse",
    note: "Absolute verdict authority pushes back against hex pressure.",
  },
];

const TIER_WEIGHT: Record<AbilityTier, number> = {
  Mythic: 6,
  Legendary: 5,
  Ancient: 4,
  Unique: 4,
  Rare: 3,
  Exceptional: 3,
  Standard: 2,
  Role: 1,
};

export interface SideBranchProfile {
  branches: Array<{
    id: string;
    label: string;
    branchTier: CodexBranchMeta["branchTier"];
    count: number;
  }>;
  peakTier: AbilityTier | null;
  peakWeight: number;
  highTierCount: number;
  skillCount: number;
}

export interface AbilityInsights {
  left: SideBranchProfile;
  right: SideBranchProfile;
  sharedBranches: Array<{ id: string; label: string }>;
  contrasts: BranchCounterPair[];
  synergyNotes: string[];
  tierEdge: "left" | "right" | "even";
}

function profileSide(
  abilities: readonly string[],
  resolveDef: (key: string) => Pick<AbilityDef, "key" | "label" | "tier" | "group" | "description">,
): { profile: SideBranchProfile; branchIds: Set<string>; branchLabels: Map<string, string> } {
  const counts = new Map<string, { meta: CodexBranchMeta; count: number }>();
  const branchIds = new Set<string>();
  const branchLabels = new Map<string, string>();
  let peakTier: AbilityTier | null = null;
  let peakWeight = 0;
  let highTierCount = 0;
  let skillCount = 0;

  for (const ab of abilities) {
    const def = resolveDef(ab);
    const meta = branchForAbility(def.label || ab, def.description, def.group, def.key || ab);
    branchIds.add(meta.id);
    branchLabels.set(meta.id, meta.label);
    const prev = counts.get(meta.id);
    if (prev) prev.count += 1;
    else counts.set(meta.id, { meta, count: 1 });

    const w = TIER_WEIGHT[def.tier] ?? 1;
    if (w > peakWeight) {
      peakWeight = w;
      peakTier = def.tier;
    }
    if (def.tier === "Mythic" || def.tier === "Legendary") highTierCount += 1;
    if (meta.branchTier === "Skills" || meta.branchTier === "Roles") skillCount += 1;
  }

  const branches = [...counts.values()]
    .map(({ meta, count }) => ({
      id: meta.id,
      label: meta.label,
      branchTier: meta.branchTier,
      count,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  return {
    profile: { branches, peakTier, peakWeight, highTierCount, skillCount },
    branchIds,
    branchLabels,
  };
}

/** Computes shared branches, elemental/law oppositions, and tier balance for two fighters. */
export function computeAbilityInsights(
  leftAbilities: readonly string[],
  rightAbilities: readonly string[],
  resolveDef: (key: string) => Pick<AbilityDef, "key" | "label" | "tier" | "group" | "description">,
): AbilityInsights {
  const L = profileSide(leftAbilities, resolveDef);
  const R = profileSide(rightAbilities, resolveDef);

  const sharedBranches: Array<{ id: string; label: string }> = [];
  for (const id of L.branchIds) {
    if (R.branchIds.has(id) && id !== "archive") {
      sharedBranches.push({ id, label: L.branchLabels.get(id) ?? id });
    }
  }

  const contrasts: BranchCounterPair[] = [];
  for (const pair of OPPOSITION_PAIRS) {
    if (L.branchIds.has(pair.a) && R.branchIds.has(pair.b)) {
      contrasts.push({
        id: pair.id,
        label: pair.label,
        leftBranch: L.branchLabels.get(pair.a) ?? pair.a,
        rightBranch: R.branchLabels.get(pair.b) ?? pair.b,
        note: pair.note,
      });
    } else if (L.branchIds.has(pair.b) && R.branchIds.has(pair.a)) {
      contrasts.push({
        id: `${pair.id}-rev`,
        label: pair.label,
        leftBranch: L.branchLabels.get(pair.b) ?? pair.b,
        rightBranch: R.branchLabels.get(pair.a) ?? pair.a,
        note: pair.note,
      });
    }
  }

  const synergyNotes: string[] = [];
  if (sharedBranches.length > 0) {
    synergyNotes.push(
      `Shared branch mastery in ${sharedBranches
        .map((b) => b.label)
        .slice(0, 3)
        .join(", ")}.`,
    );
  }
  if (L.profile.highTierCount > 0 && R.profile.highTierCount > 0) {
    synergyNotes.push("Both carry Mythic or Legendary tier kits capable of high-stakes clashes.");
  } else if (L.profile.highTierCount !== R.profile.highTierCount) {
    synergyNotes.push(
      "One side leans on apex-tier output while the other relies on tactical breadth.",
    );
  }
  if (L.profile.skillCount >= 2 && R.profile.skillCount >= 2) {
    synergyNotes.push("Strong martial/tactical training overlaps on both sides.");
  }

  const lScore = L.profile.peakWeight * 10 + L.profile.highTierCount * 3;
  const rScore = R.profile.peakWeight * 10 + R.profile.highTierCount * 3;
  const tierEdge: "left" | "right" | "even" =
    lScore > rScore ? "left" : rScore > lScore ? "right" : "even";

  return {
    left: L.profile,
    right: R.profile,
    sharedBranches,
    contrasts,
    synergyNotes,
    tierEdge,
  };
}
