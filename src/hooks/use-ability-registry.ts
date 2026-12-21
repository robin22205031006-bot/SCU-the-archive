import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { entitiesQuery, getMergedSecondaryIds, type Entity } from "@/lib/entities";
import {
  CANON_CHARACTER_ABILITIES,
  abilityDef,
  allAbilityDefs,
  getAbilityOverrides,
  getAbilityRegistryVersion,
  normalizeAbilityKey,
  setAbilityOverridesCache,
  setCustomAbilitiesCache,
  subscribeAbilityRegistry,
  type AbilityDef,
  type AbilityGroup,
  type AbilityOverride,
  type AbilityTier,
} from "@/lib/abilities";
import { resolveAbilityAliasPure } from "@/lib/ability-rank";
import { codexCanon, type CodexCanonGroup } from "@/lib/codex-canon";
import { resolveEntityEmblemRoles, roleKeyForEmblem } from "@/lib/role-emblems";

const CUSTOM_SETTINGS_KEY = "ability_registry";
const OVERRIDES_SETTINGS_KEY = "ability_overrides";
const HUB_ENTITY_KINDS = ["character", "organization", "clan", "bloodline", "faction"] as const;

type HolderAbilityRow = {
  entity_id: string;
  ability_key: string;
  level: number;
  series_id: string | null;
  season_number: number | null;
};

const allHolderAbilityRowsQuery = {
  queryKey: ["character-abilities", "all-holders"] as const,
  staleTime: 1000 * 60 * 5,
  queryFn: async (): Promise<HolderAbilityRow[]> => {
    const { data, error } = await supabase
      .from("character_abilities")
      .select("entity_id, ability_key, level, series_id, season_number");
    if (error) return [];
    return (data ?? []) as HolderAbilityRow[];
  },
};

let hydrated = false;
let inflight: Promise<void> | null = null;

function formatCanonName(raw: string): string {
  return raw.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/** Hydrate admin-defined abilities and overrides from app_settings once per session (or when forced). */
export async function hydrateAbilityRegistry(force = false): Promise<void> {
  if (hydrated && !force) return;
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const { data, error } = await supabase
        .from("app_settings")
        .select("key,value")
        .in("key", [CUSTOM_SETTINGS_KEY, OVERRIDES_SETTINGS_KEY]);
      if (error) return;
      hydrated = true;
      const registry = data?.find((row) => row.key === CUSTOM_SETTINGS_KEY)?.value;
      const list = Array.isArray(registry) ? (registry as unknown as AbilityDef[]) : [];
      setCustomAbilitiesCache(list);
      const overrides = data?.find((row) => row.key === OVERRIDES_SETTINGS_KEY)?.value;
      const overrideMap =
        overrides && typeof overrides === "object" && !Array.isArray(overrides)
          ? (overrides as unknown as Record<string, AbilityOverride>)
          : {};
      setAbilityOverridesCache(overrideMap);
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

/** Subscribe a component to ability registry/override changes and ensure server overrides are hydrated. */
export function useAbilityRegistryVersion(): number {
  const version = useSyncExternalStore(
    subscribeAbilityRegistry,
    getAbilityRegistryVersion,
    getAbilityRegistryVersion,
  );
  useEffect(() => {
    void hydrateAbilityRegistry();
  }, []);
  return version;
}

function canonicalAbilityIndexKey(raw: string): string {
  const cleaned = raw.replace(/[’`]/g, "'").replace(/\*+$/, "").trim();
  if (!cleaned) return "";
  const resolved = resolveAbilityAliasPure(cleaned);
  return normalizeAbilityKey(resolved || cleaned);
}

function mapCodexTier(raw: string): AbilityTier {
  const t = raw.trim().toLowerCase();
  if (t === "godly") return "Mythic";
  if (t === "laws") return "Ancient";
  if (t === "exceptional") return "Exceptional";
  if (t === "primary") return "Rare";
  if (t === "skills") return "Standard";
  return "Unique";
}

function mapCodexBranchGroup(branch: string): AbilityGroup {
  const b = branch.trim().toLowerCase();
  if (b === "beast") return "beast";
  if (b === "guardians") return "role";
  if (b.includes("art") || b.includes("tech")) return "art";
  if (["fire", "water", "earth", "air", "lightning", "light", "shadow"].includes(b)) {
    return "element";
  }
  return "power";
}

function codexBranchColor(branch: string, tier: AbilityTier): string {
  const b = branch.trim().toLowerCase();
  if (b === "fire") return "#f97316";
  if (b === "water") return "#38bdf8";
  if (b === "earth") return "#a16207";
  if (b === "air") return "#6ee7b7";
  if (b === "lightning") return "#facc15";
  if (b === "light") return "#fde68a";
  if (b === "shadow" || b === "curse") return "#a855f7";
  if (b === "life") return "#4ade80";
  if (b === "blood") return "#ef4444";
  if (b === "venom") return "#84cc16";
  if (b === "beast") return "#f97316";
  if (b === "guardians") return "#d4af37";
  if (b.includes("art") || b.includes("tech")) return "#cbd5e1";
  if (tier === "Mythic") return "#ff2d2d";
  if (tier === "Ancient") return "#c084fc";
  if (tier === "Exceptional") return "#f59e0b";
  if (tier === "Rare") return "#38bdf8";
  return "#94a3b8";
}

const CODEX_GROUPS_BY_KEY: Map<string, CodexCanonGroup> = (() => {
  const map = new Map<string, CodexCanonGroup>();
  for (const g of codexCanon.groups) {
    const ck = canonicalAbilityIndexKey(g.name);
    if (ck && !map.has(ck)) map.set(ck, g);
    const pk = normalizeAbilityKey(g.name);
    if (pk && !map.has(pk)) map.set(pk, g);
  }
  return map;
})();

/**
 * Complete deduplicated ability list matching the Abilities Hub:
 * registry + admin custom/overrides + Codex canon groups + canon roster + ad-hoc entity abilities/beast traits + seasonal character_abilities.
 */
export function useAllHubAbilities(): AbilityDef[] {
  const registryVersion = useAbilityRegistryVersion();
  const { data: entities } = useQuery(entitiesQuery([...HUB_ENTITY_KINDS]));
  const { data: charAbilityRows } = useQuery(allHolderAbilityRowsQuery);

  return useMemo(() => {
    const overrides = getAbilityOverrides();
    const base = allAbilityDefs().map((d) => {
      const ck = canonicalAbilityIndexKey(d.key);
      const nk = normalizeAbilityKey(d.key);
      const hasOverrideDesc = Boolean(
        overrides[d.key]?.description || overrides[nk]?.description || overrides[ck]?.description,
      );
      if (hasOverrideDesc) return d;
      const g = CODEX_GROUPS_BY_KEY.get(ck) ?? CODEX_GROUPS_BY_KEY.get(nk);
      if (g?.desc && g.desc !== d.description) {
        return { ...d, description: g.desc };
      }
      return d;
    });
    const known = new Set<string>();
    for (const d of base) {
      const nk = normalizeAbilityKey(d.key);
      const ck = canonicalAbilityIndexKey(d.key);
      if (nk) known.add(nk);
      if (ck) known.add(ck);
    }
    const merged: AbilityDef[] = [...base];

    const addIfMissing = (rawName: string, codexGroup?: CodexCanonGroup) => {
      const d = abilityDef(rawName);
      const nk = normalizeAbilityKey(d.key);
      const ck = canonicalAbilityIndexKey(rawName);
      if ((!nk && !ck) || (nk && known.has(nk)) || (ck && known.has(ck))) return;
      if (nk) known.add(nk);
      if (ck) known.add(ck);
      if (codexGroup) {
        const tier = mapCodexTier(codexGroup.tier);
        const ov = overrides[d.key] ?? overrides[nk] ?? overrides[ck];
        const nextTier = ov?.tier ?? tier;
        merged.push({
          ...d,
          label: ov?.label ?? codexGroup.name,
          tier: nextTier,
          group: ov?.group ?? mapCodexBranchGroup(codexGroup.branch),
          color: ov?.color ?? codexBranchColor(codexGroup.branch, nextTier),
          description: ov?.description ?? (codexGroup.desc || d.description),
        });
        return;
      }
      merged.push(d);
    };

    for (const g of codexCanon.groups) {
      addIfMissing(g.name, g);
    }

    for (const list of Object.values(CANON_CHARACTER_ABILITIES)) {
      for (const name of list) addIfMissing(name);
    }

    for (const e of entities ?? []) {
      for (const n of [...(e.abilities ?? []), ...(e.beast_traits ?? [])]) {
        addIfMissing(n);
      }
    }

    for (const row of charAbilityRows ?? []) {
      addIfMissing(row.ability_key);
    }

    return merged.filter((d) => {
      const nk = normalizeAbilityKey(d.key);
      const ck = canonicalAbilityIndexKey(d.key);
      const ov = overrides[d.key] ?? overrides[nk] ?? overrides[ck];
      return !ov?.hidden;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entities, charAbilityRows, registryVersion]);
}

export interface AbilityHoldersIndex {
  /** DB entity holders keyed by normalized ability key. */
  holdersMap: Map<string, Entity[]>;
  /** Canon wielder names (Codex canon first, then CANON_CHARACTER_ABILITIES) keyed by normalized ability key. */
  canonNamesMap: Map<string, string[]>;
  isLoading: boolean;
}

const CANON_HOLDERS_BY_KEY: Map<string, string[]> = (() => {
  const map = new Map<string, string[]>();
  const push = (rawKey: string, holder: string) => {
    const keys = [normalizeAbilityKey(abilityDef(rawKey).key), canonicalAbilityIndexKey(rawKey)];
    for (const k of keys) {
      if (!k) continue;
      const arr = map.get(k) ?? [];
      if (!arr.includes(holder)) arr.push(holder);
      map.set(k, arr);
    }
  };
  for (const g of codexCanon.groups) {
    for (const h of g.holders) {
      push(g.name, h);
      for (const leaf of g.leaves ?? []) push(leaf, h);
    }
  }
  for (const [charName, abilities] of Object.entries(CANON_CHARACTER_ABILITIES)) {
    const displayName = formatCanonName(charName);
    for (const raw of abilities) push(raw, displayName);
  }
  return map;
})();

/**
 * Shared reverse index from normalized ability key -> live entity wielders + canon character names.
 * Combines base entity arrays with seasonal/per-series rows in `character_abilities`.
 * Used across Abilities Hub catalog, Ability FX cards/showcase/simulator, and Ability in Action.
 */
export function useAbilityHolders(): AbilityHoldersIndex {
  const registryVersion = useAbilityRegistryVersion();
  const { data: entities, isLoading: entitiesLoading } = useQuery(
    entitiesQuery([...HUB_ENTITY_KINDS]),
  );
  const { data: charAbilityRows, isLoading: abilitiesLoading } =
    useQuery(allHolderAbilityRowsQuery);

  const holdersMap = useMemo(() => {
    const map = new Map<string, Entity[]>();
    const entityById = new Map<string, Entity>();
    const seenByAbility = new Map<string, Set<string>>();

    const addHolder = (rawAbility: string, entity: Entity) => {
      const nk = normalizeAbilityKey(abilityDef(rawAbility).key);
      if (!nk) return;
      let seen = seenByAbility.get(nk);
      if (!seen) {
        seen = new Set<string>();
        seenByAbility.set(nk, seen);
      }
      if (seen.has(entity.id)) return;
      seen.add(entity.id);
      const arr = map.get(nk) ?? [];
      arr.push(entity);
      map.set(nk, arr);
    };

    for (const e of entities ?? []) {
      entityById.set(e.id, e);
      for (const secId of getMergedSecondaryIds(e.id)) {
        if (!entityById.has(secId)) entityById.set(secId, e);
      }
      for (const n of [...(e.abilities ?? []), ...(e.beast_traits ?? [])]) {
        addHolder(n, e);
      }
      for (const r of resolveEntityEmblemRoles(e)) {
        addHolder(roleKeyForEmblem(r), e);
      }
    }

    for (const row of charAbilityRows ?? []) {
      const entity = entityById.get(row.entity_id);
      if (entity) addHolder(row.ability_key, entity);
    }

    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entities, charAbilityRows, registryVersion]);

  return {
    holdersMap,
    canonNamesMap: CANON_HOLDERS_BY_KEY,
    isLoading: entitiesLoading || abilitiesLoading,
  };
}
