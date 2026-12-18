/**
 * Upgrade chains for the Codex Power HUD panel (browser-safe, pure).
 *
 * Source: the FX upgrade lineages (src/lib/ability-fx.ts defaults, or the admin overrides in
 * app_settings `ability_fx_lineages`, already sanitized by useAbilityLineages). Steps there are
 * registry keys ("astrapo_electrokinesis"); the Codex wheel uses canon names, so each step is
 * sent with its display name (the Codex canon name when one resolves to the same ability, else
 * the registry label) and the match keys the bridge compares with (defaultKeyOf, the same
 * normalization as src/lib/ability-assign.ts).
 *
 * "not an upgrade" chains are dropped; "order unconfirmed" chains are kept with
 * confirmed: false so the Codex shows the label and no order arrows.
 */
import { lookupAbility } from "@/lib/abilities";
import { defaultKeyOf, type KeyOf, type UpgradeChain } from "@/lib/ability-assign";
import { resolveAbilityAliasPure } from "@/lib/ability-rank";

export interface CodexFeedChainStep {
  /** Display name. */
  n: string;
  /** defaultKeyOf match keys (registry key, label, canon names resolving to the same ability). */
  m: string[];
}
export interface CodexFeedChain {
  id: string;
  label: string;
  /** false for "order unconfirmed": shown with its label, no implied order. */
  confirmed: boolean;
  /** Lowest first, apex last. */
  steps: CodexFeedChainStep[];
}

const NOT_UPGRADE = /not an upgrade/i;
const UNCONFIRMED = /order unconfirmed/i;

/** Ability identity shared with the archive: registry key (aliases resolved), else the words. */
export const chainKeyOf: KeyOf = (name) => {
  const raw = String(name ?? "").replace(/\*$/, "");
  const hit = lookupAbility(raw) ?? lookupAbility(raw.replace(/[’`]/g, "'"));
  return resolveAbilityAliasPure(hit ? hit.key : defaultKeyOf(raw));
};

function labelOf(key: string): string {
  const def = lookupAbility(key);
  if (def?.label) return def.label;
  return key
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Chains for feed.chains. `canonNames` are the Codex ability and technique names (from
 * codex-canon.json); a step whose identity matches one is shown under that canon name.
 */
export function codexChains(
  lineages: readonly UpgradeChain[],
  canonNames: readonly string[] = [],
  keyOf: KeyOf = chainKeyOf,
): CodexFeedChain[] {
  const canonById = new Map<string, string[]>();
  for (const raw of canonNames) {
    const n = String(raw ?? "")
      .replace(/\*$/, "")
      .trim();
    if (!n) continue;
    let id: string;
    try {
      id = keyOf(n);
    } catch {
      continue;
    }
    if (!id) continue;
    const l = canonById.get(id) ?? [];
    if (!l.includes(n)) l.push(n);
    canonById.set(id, l);
  }
  const out: CodexFeedChain[] = [];
  for (const l of lineages.slice(0, 200)) {
    if (!l || typeof l.label !== "string" || !Array.isArray(l.steps)) continue;
    if (NOT_UPGRADE.test(l.label)) continue;
    const steps: CodexFeedChainStep[] = [];
    for (const s of l.steps) {
      if (typeof s !== "string" || !s.trim()) continue;
      let id: string;
      try {
        id = keyOf(s);
      } catch {
        id = defaultKeyOf(s);
      }
      const canon = canonById.get(id) ?? [];
      const n = canon[0] ?? labelOf(s);
      const m = [
        ...new Set([s, id, n, labelOf(s), ...canon].map(defaultKeyOf).filter(Boolean)),
      ].slice(0, 8);
      steps.push({ n: n.slice(0, 80), m });
    }
    if (steps.length < 2) continue;
    out.push({
      id: String(l.id).slice(0, 40),
      label: l.label.slice(0, 80),
      confirmed: !UNCONFIRMED.test(l.label),
      steps,
    });
  }
  return out;
}
