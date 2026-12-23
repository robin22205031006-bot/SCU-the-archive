import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { activeSealView } from "@/lib/spoiler-runtime";
import {
  applySealToCharacters,
  applySealToTimeline,
  isCharacterSealed,
  sealedCharacterStub,
  sealStatus,
} from "@/lib/spoiler-settings";
import type { Tables } from "@/integrations/supabase/types";

export type Entity = Tables<"entities">;
export type LoreNote = Tables<"lore_notes">;
export type TimelineEvent = Tables<"timeline_events">;
export type EntityMembership = Tables<"entity_memberships">;
export type EntityRelation = Tables<"entity_relations">;
export type CharacterRelationship = Tables<"character_relationships">;

/** Typed kinship/social bonds between two characters. */
export const RELATIONSHIP_TYPES = [
  "father_son",
  "mother_daughter",
  "parent_child",
  "brother_sister",
  "brother_brother",
  "sister_sister",
  "siblings",
  "lovers",
  "spouses",
  "best_friends",
  "rivals",
  "mentor_student",
  "ally",
  "enemy",
] as const;
export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number];

export const RELATIONSHIP_LABELS: Record<string, string> = {
  father_son: "Father / Son",
  mother_daughter: "Mother / Daughter",
  parent_child: "Parent / Child",
  brother_sister: "Brother / Sister",
  brother_brother: "Brother / Brother",
  sister_sister: "Sister / Sister",
  siblings: "Siblings",
  lovers: "Lovers",
  spouses: "Spouses",
  best_friends: "Best Friends",
  rivals: "Rivals",
  mentor_student: "Mentor / Student",
  ally: "Allies",
  enemy: "Enemies",
};

/** Directed relation kinds used by the clan/lineage graph. */
export const REL_TYPES = ["commands", "ally", "rival", "mentor", "kin"] as const;
export type RelType = (typeof REL_TYPES)[number];

/** Canonical directional/symmetric relation choices stored in `entity_relations`. */
export const ENTITY_RELATION_OPTIONS = [
  { value: "parent:out", label: "is Parent of", rel: "parent", direction: "out" },
  { value: "parent:in", label: "is Child of", rel: "parent", direction: "in" },
  { value: "mentor:out", label: "is Mentor of", rel: "mentor", direction: "out" },
  { value: "mentor:in", label: "is Student of", rel: "mentor", direction: "in" },
  { value: "ancestor:out", label: "is Ancestor of", rel: "ancestor", direction: "out" },
  { value: "ancestor:in", label: "is Descendant of", rel: "ancestor", direction: "in" },
  { value: "sibling", label: "Sibling", rel: "sibling", direction: "sym" },
  { value: "spouse", label: "Spouse", rel: "spouse", direction: "sym" },
  { value: "lover", label: "Lover", rel: "lover", direction: "sym" },
  { value: "ally", label: "Ally", rel: "ally", direction: "sym" },
  { value: "best_friend", label: "Best Friend", rel: "best_friend", direction: "sym" },
  { value: "rival", label: "Rival", rel: "rival", direction: "sym" },
  { value: "enemy", label: "Enemy", rel: "enemy", direction: "sym" },
] as const;
export type EntityRelationOptionValue = (typeof ENTITY_RELATION_OPTIONS)[number]["value"];

/** Convert a directional UI choice into the canonical `(source_id, target_id, rel)` row. */
export function resolveEntityRelationEdge(
  selfId: string,
  targetId: string,
  choice: string,
): { source_id: string; target_id: string; rel: string } {
  const opt = ENTITY_RELATION_OPTIONS.find((o) => o.value === choice);
  if (!opt) return { source_id: selfId, target_id: targetId, rel: choice };
  if (opt.direction === "in") return { source_id: targetId, target_id: selfId, rel: opt.rel };
  return { source_id: selfId, target_id: targetId, rel: opt.rel };
}

const SYMMETRIC_REL_LABELS: Record<string, { single: string; group: string }> = {
  sibling: { single: "Sibling", group: "Siblings" },
  spouse: { single: "Spouse", group: "Spouses" },
  lover: { single: "Lover", group: "Lovers" },
  ally: { single: "Ally", group: "Allies" },
  best_friend: { single: "Best Friend", group: "Best Friends" },
  rival: { single: "Rival", group: "Rivals" },
  enemy: { single: "Enemy", group: "Enemies" },
  kin: { single: "Kin", group: "Kin" },
  contract: { single: "Contract", group: "Contracts" },
};

/** Describe an `entity_relations` edge relative to `selfId` with consistent direction labels. */
export function describeEntityRelation(
  row: Pick<EntityRelation, "source_id" | "target_id" | "rel" | "label">,
  selfId: string,
): { otherId: string; directionLabel: string; groupLabel: string; detailLabel: string | null } {
  const isSource = row.source_id === selfId;
  const otherId = isSource ? row.target_id : row.source_id;
  const rel = row.rel.trim().toLowerCase();
  const detailLabel = row.label?.trim() || null;

  if (rel === "parent") {
    return isSource
      ? { otherId, directionLabel: "is Parent of", groupLabel: "Children", detailLabel }
      : { otherId, directionLabel: "is Child of", groupLabel: "Parents", detailLabel };
  }
  if (rel === "mentor") {
    return isSource
      ? { otherId, directionLabel: "is Mentor of", groupLabel: "Students", detailLabel }
      : { otherId, directionLabel: "is Student of", groupLabel: "Mentors", detailLabel };
  }
  if (rel === "ancestor") {
    return isSource
      ? { otherId, directionLabel: "is Ancestor of", groupLabel: "Descendants", detailLabel }
      : { otherId, directionLabel: "is Descendant of", groupLabel: "Ancestors", detailLabel };
  }
  if (rel === "commands") {
    return isSource
      ? { otherId, directionLabel: "Commands", groupLabel: "Commands", detailLabel }
      : { otherId, directionLabel: "Serves under", groupLabel: "Serves under", detailLabel };
  }
  const sym = SYMMETRIC_REL_LABELS[rel];
  if (sym) {
    return { otherId, directionLabel: sym.single, groupLabel: sym.group, detailLabel };
  }
  const fallback = RELATIONSHIP_LABELS[rel] ?? rel.replace(/_/g, " ");
  return { otherId, directionLabel: fallback, groupLabel: fallback, detailLabel };
}

/** Kinds that can act as the "group" side of a membership link. */
export const GROUP_LINK_KINDS: Entity["kind"][] = ["organization", "clan", "bloodline", "faction"];

import { CHARACTER_CATEGORIES, GROUP_CATEGORIES } from "./lore-merge";

export const CHARACTER_STATUSES = [
  "Alive",
  "Dead",
  "Presumed Dead",
  "Sealed",
  "Retired",
  "Missing",
  "Legend",
];
export const GROUP_STATUSES = ["Active", "Inactive"];
export { CHARACTER_CATEGORIES, GROUP_CATEGORIES };

import {
  mergeCharacterCards,
  resolveEntityId,
  getMergedSecondaryIds,
} from "./character-card-merge";
import { canonicalCharacterName } from "./adminLoreSync";
import { CANON_CHARACTER_ABILITIES } from "./abilities";
import { codexAbilitiesFor, mergeAbilitiesWithCodex, mergeRelationsWithCodex } from "./codex-canon";
import { abilityRulingFor, canonFirstAbilities } from "./sync-fixes";
import { readCodexEdits } from "./codex-edits";
import {
  canonOnlyCharacterById,
  canonOnlyStubs,
  hydrateStoryCharacter,
  isCanonOnlyId,
  mergeTimelineWithCodex,
  storyCharacterKey,
  unifyStoryCharacters,
} from "./story-dataset";
import { canonOnlyOrgById, hydrateGroupWithCodex, mergeGroupsWithCodex } from "./codex-orgs";

export { mergeCharacterCards, resolveEntityId, getMergedSecondaryIds };

/** Summary columns for card/list grids — omits heavy description, sketches, and theme_song_url until opened. */
export const ENTITY_SUMMARY_COLUMNS =
  "id,kind,name,alias,role,status,category,image_url,abilities,beast_traits,character_tier,animation_style,theme_color,accent_glow,card_theme,stats,parent_id,locked_fields,created_at,updated_at";

const CACHE_STALE_MS = 1000 * 60 * 15; // 15 minutes
const CACHE_GC_MS = 1000 * 60 * 60 * 24; // 24 hours

export function withEntitySummaryDefaults(row: Partial<Entity>): Entity {
  return {
    description: "",
    sketches: null,
    theme_song_url: null,
    ...row,
  } as Entity;
}

/**
 * Ability list shared by every UI style. The SCU Codex is the most accurate source: where it
 * lists a character's abilities, those come first and archive abilities it gives to other
 * characters are dropped; archive-only abilities stay. Staff-locked lists are left exactly as
 * staff set them, and characters the Codex does not cover keep the archive list.
 */
function hydrateCanonAbilities<T extends Entity>(entity: T): T {
  if (entity.kind !== "character") return entity;
  if (entity.locked_fields?.includes("abilities")) {
    // Robin's 0021 ruling: these locked lists read canon-first, own extras kept.
    if (!abilityRulingFor(entity.name)) return entity;
    const canon = codexAbilitiesFor(entity.name, entity.alias ?? null);
    const own = entity.abilities ?? [];
    const next = canonFirstAbilities(canon, own);
    return next.length === own.length && next.every((a, i) => a === own[i])
      ? entity
      : { ...entity, abilities: next };
  }
  const own = entity.abilities ?? [];
  const archive = own.length
    ? own
    : (CANON_CHARACTER_ABILITIES[canonicalCharacterName(entity.name)] ?? []);
  const merged = mergeAbilitiesWithCodex(entity.name, entity.alias ?? null, archive);
  if (!merged.length) return entity;
  if (merged.length === own.length && merged.every((a, i) => a === own[i])) return entity;
  return { ...entity, abilities: merged };
}

/**
 * The shared story dataset (src/lib/story-dataset.ts): archive cards the Codex counts as one
 * person are folded, the canon merge rule is applied, and canon characters without a card are
 * added, so every UI style lists the same characters with the same titles and status.
 */
export function unifiedEntities(raw: Entity[], kinds: string[]): Entity[] {
  if (!kinds.includes("character")) return raw.map((e) => hydrateCanonAbilities(e));
  const merged = mergeCharacterCards(raw, storyCharacterKey);
  return unifyStoryCharacters(merged).map((e) => hydrateCanonAbilities(e));
}

export const entitiesQuery = (kinds: string[]) =>
  queryOptions({
    queryKey: ["entities", kinds],
    staleTime: CACHE_STALE_MS,
    gcTime: CACHE_GC_MS,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const hasGroup = kinds.some((k) => GROUP_LINK_KINDS.includes(k as Entity["kind"]));
      const [{ data, error }, seal, edits] = await Promise.all([
        supabase
          .from("entities")
          .select(ENTITY_SUMMARY_COLUMNS)
          .in("kind", kinds as Entity["kind"][])
          .order("name"),
        kinds.includes("character") ? activeSealView() : Promise.resolve(null),
        hasGroup ? readCodexEdits() : Promise.resolve(null),
      ]);
      if (error) throw error;
      const raw = ((data ?? []) as Partial<Entity>[]).map(withEntitySummaryDefaults);
      const unified = hasGroup
        ? mergeGroupsWithCodex(unifiedEntities(raw, kinds), kinds, edits)
        : unifiedEntities(raw, kinds);
      // Shared spoiler seal (Admin panel): readers never get people or deaths past it.
      return applySealToCharacters(unified, seal);
    },
  });

export const entityByIdQuery = (id: string) => {
  const targetId = resolveEntityId(id) || id;
  return queryOptions({
    queryKey: ["entity", targetId],
    enabled: !!targetId,
    staleTime: CACHE_STALE_MS,
    gcTime: CACHE_GC_MS,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const seal = await activeSealView();
      const sealed = (e: Entity | null): Entity | null =>
        !e ? e : isCharacterSealed(e, seal) ? sealedCharacterStub(e) : sealStatus(e, seal);
      const canonOnly = canonOnlyCharacterById(targetId);
      if (canonOnly) return sealed(hydrateCanonAbilities(canonOnly));
      if (targetId.startsWith("codex:org:")) {
        const edits = await readCodexEdits();
        return canonOnlyOrgById(targetId, edits);
      }
      if (isCanonOnlyId(targetId)) return null;
      const [{ data, error }, edits] = await Promise.all([
        supabase.from("entities").select("*").eq("id", targetId).maybeSingle(),
        readCodexEdits(),
      ]);
      if (error) {
        if (
          (error as { code?: string }).code === "PGRST205" ||
          /entities|schema cache|does not exist/i.test(error.message)
        ) {
          return null;
        }
        throw error;
      }
      if (!data) return null;
      if (data.kind === "character")
        return sealed(hydrateCanonAbilities(hydrateStoryCharacter(data, true)));
      return hydrateGroupWithCodex(data, edits, true);
    },
  });
};

/** Memberships where this entity is the character side. */
export const characterLinksQuery = (characterId: string) =>
  queryOptions({
    queryKey: ["entity-links", "character", characterId],
    enabled: !!characterId,
    staleTime: CACHE_STALE_MS,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      if (isCanonOnlyId(characterId)) return [] as EntityMembership[];
      const { data, error } = await supabase
        .from("entity_memberships")
        .select("*")
        .eq("character_id", characterId);
      if (error) {
        // Table may not exist yet if the SQL migration hasn't been applied.
        if (
          (error as { code?: string }).code === "PGRST205" ||
          /entity_memberships|schema cache|does not exist/i.test(error.message)
        )
          return [] as EntityMembership[];
        throw error;
      }
      return data;
    },
  });

/** Memberships where this entity is the group side. */
export const groupLinksQuery = (groupId: string) =>
  queryOptions({
    queryKey: ["entity-links", "group", groupId],
    enabled: !!groupId,
    staleTime: CACHE_STALE_MS,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      if (isCanonOnlyId(groupId)) return [] as EntityMembership[];
      const { data, error } = await supabase
        .from("entity_memberships")
        .select("*")
        .eq("group_id", groupId);
      if (error) {
        if (
          (error as { code?: string }).code === "PGRST205" ||
          /entity_memberships|schema cache|does not exist/i.test(error.message)
        )
          return [] as EntityMembership[];
        throw error;
      }
      return data;
    },
  });

export const entityRelationsQuery = queryOptions({
  queryKey: ["entity-relations"],
  staleTime: CACHE_STALE_MS,
  refetchOnWindowFocus: false,
  queryFn: async () => {
    const [{ data, error }, chars] = await Promise.all([
      supabase.from("entity_relations").select("*"),
      supabase.from("entities").select("id,name,alias,kind").eq("kind", "character"),
    ]);
    let rows: EntityRelation[] = [];
    if (error) {
      if (!(
        (error as { code?: string }).code === "PGRST205" ||
        /entity_relations|schema cache|does not exist/i.test(error.message)
      ))
        throw error;
    } else rows = data ?? [];
    // Codex ties win for every pair it covers, in every style (see src/lib/codex-canon.ts).
    const people = mergeCharacterCards(
      (chars.data ?? []) as Array<Pick<Entity, "id" | "name" | "alias" | "kind">>,
      storyCharacterKey,
    );
    // canon characters without an archive card still get their Codex ties
    return mergeRelationsWithCodex(rows, [
      ...people,
      ...canonOnlyStubs(people),
    ]) as EntityRelation[];
  },
});

/** All typed relationships touching an entity (either side). */
export const characterRelationshipsQuery = (entityId: string) =>
  queryOptions({
    queryKey: ["char-relationships", entityId],
    enabled: !!entityId,
    staleTime: CACHE_STALE_MS,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      if (isCanonOnlyId(entityId)) return [] as CharacterRelationship[];
      const { data, error } = await supabase
        .from("character_relationships")
        .select("*")
        .or(`character_id_1.eq.${entityId},character_id_2.eq.${entityId}`);
      if (error) {
        if (
          (error as { code?: string }).code === "PGRST205" ||
          /character_relationships|schema cache|does not exist/i.test(error.message)
        )
          return [] as CharacterRelationship[];
        throw error;
      }
      return data;
    },
  });

/** Branch entities whose parent_id points at this entity. */
export const childEntitiesQuery = (parentId: string) =>
  queryOptions({
    queryKey: ["entity-children", parentId],
    enabled: !!parentId,
    staleTime: CACHE_STALE_MS,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      if (isCanonOnlyId(parentId)) return [] as Entity[];
      const { data, error } = await supabase
        .from("entities")
        .select(ENTITY_SUMMARY_COLUMNS)
        .eq("parent_id", parentId)
        .order("name");
      if (error) {
        if (
          (error as { code?: string }).code === "PGRST205" ||
          /parent_id|schema cache|does not exist/i.test(error.message)
        )
          return [] as Entity[];
        throw error;
      }
      return ((data ?? []) as Partial<Entity>[]).map(withEntitySummaryDefaults);
    },
  });

export const notesQuery = (entityId: string) =>
  queryOptions({
    queryKey: ["notes", entityId],
    staleTime: CACHE_STALE_MS,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      if (isCanonOnlyId(entityId)) return [] as LoreNote[];
      const allIds = [entityId, ...getMergedSecondaryIds(entityId)];
      const { data, error } = await supabase
        .from("lore_notes")
        .select("*")
        .in("entity_id", allIds)
        .order("created_at");
      if (error) {
        if (
          (error as { code?: string }).code === "PGRST205" ||
          /lore_notes|schema cache|does not exist/i.test(error.message)
        )
          return [];
        throw error;
      }
      return data;
    },
  });

export const timelineQuery = queryOptions({
  queryKey: ["timeline"],
  staleTime: CACHE_STALE_MS,
  gcTime: CACHE_GC_MS,
  refetchOnWindowFocus: false,
  queryFn: async () => {
    const [{ data, error }, edits, seal, catalogue] = await Promise.all([
      supabase.from("timeline_events").select("*").order("sort_order"),
      readCodexEdits(),
      activeSealView(),
      // Series names for events placed in archive-only series (shared placement).
      supabase
        .from("series")
        .select("title, description, season_names, season_count")
        .then((r) => r.data ?? []),
    ]);
    if (error) {
      if (
        (error as { code?: string }).code === "PGRST205" ||
        /timeline_events|schema cache|does not exist/i.test(error.message)
      )
        return [] as TimelineEvent[];
      throw error;
    }
    // One timeline for every style: the Codex Chronicle (with shared staff edits), then the
    // archive's own events. Only readers who can read the archive timeline get either.
    if (!data?.length && !edits) return [] as TimelineEvent[];
    return applySealToTimeline(
      mergeTimelineWithCodex(data ?? [], edits, catalogue),
      seal,
    ) as TimelineEvent[];
  },
});

/** Resize an image file to a small data URL so it can be stored with the entry. */
export async function fileToDataUrl(file: File, max = 640): Promise<string> {
  const bmp = await createImageBitmap(file);
  try {
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * scale));
    c.height = Math.max(1, Math.round(bmp.height * scale));
    const context = c.getContext("2d");
    if (!context) throw new Error("This image could not be processed.");
    context.drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.82);
  } finally {
    bmp.close();
  }
}

/** Case-insensitive match on name, alias, role or category. */
export function matchesSearch(
  e: Pick<Entity, "name" | "alias" | "role" | "category">,
  q: string,
): boolean {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  return [e.name, e.alias, e.role, e.category].some((v) => v?.toLowerCase().includes(s));
}
