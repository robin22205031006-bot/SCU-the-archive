import { abilityDef } from "@/lib/abilities";
import { resolveAbilityAliasPure } from "@/lib/ability-rank";

export const ABILITY_USAGE_STORAGE_KEY = "scu-ability-usage-counts";
export const ABILITY_USAGE_EVENT = "scu-ability-usage-change";

export function canonicalAbilityUsageKey(key: string): string {
  const def = abilityDef(key);
  return resolveAbilityAliasPure(def.key);
}

export function getAllAbilityUsageCounts(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(ABILITY_USAGE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "number" && Number.isFinite(v) && v > 0) {
        const canon = canonicalAbilityUsageKey(k);
        out[canon] = (out[canon] ?? 0) + Math.floor(v);
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function getAbilityUsageCount(key: string): number {
  const canon = canonicalAbilityUsageKey(key);
  const all = getAllAbilityUsageCounts();
  return all[canon] ?? 0;
}

export function recordAbilityUsage(key: string, amount = 1): number {
  if (!key || !key.trim()) return 0;
  const canon = canonicalAbilityUsageKey(key);
  const step = Number.isFinite(amount) ? Math.max(1, Math.floor(amount)) : 1;
  const all = getAllAbilityUsageCounts();
  const nextCount = (all[canon] ?? 0) + step;
  all[canon] = nextCount;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(ABILITY_USAGE_STORAGE_KEY, JSON.stringify(all));
    } catch {
      // ignore storage write failures in restricted environments
    }
    try {
      window.dispatchEvent(
        new CustomEvent(ABILITY_USAGE_EVENT, {
          detail: { key: canon, count: nextCount, counts: all },
        }),
      );
    } catch {
      // ignore event dispatch errors
    }
  }
  return nextCount;
}

export function resetAbilityUsageCounts(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(ABILITY_USAGE_STORAGE_KEY);
    window.dispatchEvent(
      new CustomEvent(ABILITY_USAGE_EVENT, {
        detail: { key: null, count: 0, counts: {} },
      }),
    );
  } catch {
    // ignore storage errors
  }
}

export function getTotalAbilityUsageCount(countsMap?: Record<string, number>): number {
  const map = countsMap ?? getAllAbilityUsageCounts();
  let total = 0;
  for (const val of Object.values(map)) {
    if (typeof val === "number" && Number.isFinite(val) && val > 0) {
      total += val;
    }
  }
  return total;
}
