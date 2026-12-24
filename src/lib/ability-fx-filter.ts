import {
  ABILITY_GROUP_LABELS,
  TIER_ORDER,
  normalizeAbilityKey,
  type AbilityDef,
  type AbilityGroup,
  type AbilityTier,
} from "@/lib/abilities";
import type { FxMotif, FxRecipe } from "@/lib/ability-fx";

export type FxSortMode = "tier" | "power" | "name";

export function formatMotifLabel(motif: FxMotif): string {
  return motif.charAt(0).toUpperCase() + motif.slice(1);
}

/** Collect sorted unique FX motifs present in the given ability definitions. */
export function collectAvailableMotifs(
  defs: readonly AbilityDef[],
  getRecipe: (key: string) => Pick<FxRecipe, "motif">,
): FxMotif[] {
  const seen = new Set<FxMotif>();
  for (const d of defs) {
    seen.add(getRecipe(d.key).motif);
  }
  return [...seen].sort((a, b) => a.localeCompare(b));
}

export interface FxFilterOptions {
  query: string;
  tier: "all" | AbilityTier;
  group: "all" | AbilityGroup;
  motif: "all" | FxMotif;
  sort: FxSortMode;
  holdersMasked: boolean;
  getRecipe: (key: string) => Pick<FxRecipe, "motif" | "power" | "note">;
  getWielderNames?: (normalizedKey: string) => string[];
}

/** Pure filter + sort pipeline for the Ability FX Library. */
export function filterAndSortFxAbilities(
  defs: readonly AbilityDef[],
  opts: FxFilterOptions,
): AbilityDef[] {
  const needle = opts.query.trim().toLowerCase();

  const filtered = defs.filter((d) => {
    if (opts.tier !== "all" && d.tier !== opts.tier) return false;
    if (opts.group !== "all" && d.group !== opts.group) return false;

    const recipe = opts.getRecipe(d.key);
    if (opts.motif !== "all" && recipe.motif !== opts.motif) return false;

    if (!needle) return true;

    if (
      d.label.toLowerCase().includes(needle) ||
      d.tier.toLowerCase().includes(needle) ||
      (ABILITY_GROUP_LABELS[d.group] ?? "").toLowerCase().includes(needle) ||
      recipe.motif.toLowerCase().includes(needle) ||
      (d.description ?? "").toLowerCase().includes(needle) ||
      recipe.note.toLowerCase().includes(needle)
    ) {
      return true;
    }

    if (!opts.holdersMasked && opts.getWielderNames) {
      const names = opts.getWielderNames(normalizeAbilityKey(d.key));
      if (names.some((n) => n.toLowerCase().includes(needle))) return true;
    }

    return false;
  });

  return filtered.sort((a, b) => {
    if (opts.sort === "name") {
      return a.label.localeCompare(b.label);
    }
    if (opts.sort === "power") {
      return (
        opts.getRecipe(b.key).power - opts.getRecipe(a.key).power ||
        TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier) ||
        a.label.localeCompare(b.label)
      );
    }
    return TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier) || a.label.localeCompare(b.label);
  });
}
