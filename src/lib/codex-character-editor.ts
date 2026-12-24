import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { abilityDef, normalizeAbilityKey } from "@/lib/abilities";
import { ABILITY_RANKS, ABILITY_RANK_META, clampDbAbilityLevel } from "@/lib/ability-rank";
import { CARD_THEMES } from "@/components/ability-canvas";
import { ANIMATION_LABELS, ANIMATION_STYLES, CHARACTER_TIERS } from "@/lib/character-tier";
import { isCodexRelation, codexCastName } from "@/lib/codex-canon";
import { COMBAT_STATS, getCombatStats, splitStats } from "@/lib/combat-stats";
import {
  CHARACTER_STATUSES,
  ENTITY_RELATION_OPTIONS,
  GROUP_LINK_KINDS,
  describeEntityRelation,
  resolveEntityRelationEdge,
  type Entity,
} from "@/lib/entities";
import { mergeLocks } from "@/lib/lore-merge";
import { readCharacter3dAvatars, uploadModel3d, type Avatar3dEntry } from "@/lib/models-3d";
import {
  DOSSIER_GENDERS,
  DOSSIER_ROLES,
  DOSSIER_STATUSES,
  NEXUS_STATS,
  clampStat,
  readDossier,
  type SeasonDossier,
} from "@/lib/nexus-season";
import { isCanonOnlyId } from "@/lib/story-dataset";
import { storyDossierSource } from "@/lib/story-dossier";
import { ensureArchiveCard } from "@/lib/story-writes";

export const CODEX_EDITOR_LOCKABLE_FIELDS = [
  { key: "name", label: "Story name" },
  { key: "alias", label: "Title / Alias" },
  { key: "role", label: "Faction / Role" },
  { key: "status", label: "Status" },
  { key: "category", label: "Sector" },
  { key: "description", label: "Bio" },
  { key: "stats", label: "Stats & Dossier" },
  { key: "abilities", label: "Abilities" },
  { key: "image_url", label: "Portrait" },
  { key: "sketches", label: "Sketches" },
  { key: "model_3d_url", label: "3D Model" },
  { key: "character_tier", label: "Tier" },
  { key: "animation_style", label: "Animation" },
  { key: "theme_color", label: "Theme color" },
  { key: "accent_glow", label: "Accent glow" },
  { key: "card_theme", label: "Card theme" },
  { key: "theme_song_url", label: "Theme song" },
] as const;

export const CODEX_RELATION_OPTIONS = [
  ...ENTITY_RELATION_OPTIONS,
  { value: "commands:out", label: "Commands", rel: "commands", direction: "out" as const },
  { value: "commands:in", label: "Commanded by", rel: "commands", direction: "in" as const },
  { value: "kin", label: "Kin", rel: "kin", direction: "sym" as const },
  { value: "contract", label: "Contract / Pact", rel: "contract", direction: "sym" as const },
] as const;

const ALLOWED_RELS = new Set([
  "commands",
  "ally",
  "rival",
  "mentor",
  "kin",
  "parent",
  "sibling",
  "spouse",
  "ancestor",
  "lover",
  "best_friend",
  "enemy",
  "contract",
]);

export type CodexEditorSyncResult = { ok: boolean; changed: boolean; message: string };

export function buildCodexEditorCatalog() {
  return {
    tiers: [...CHARACTER_TIERS],
    animationStyles: ANIMATION_STYLES.map((value) => ({
      value,
      label: ANIMATION_LABELS[value] ?? (value || "Default"),
    })),
    cardThemes: CARD_THEMES.map((t) => ({ key: t.key, label: t.label })),
    statuses: [...CHARACTER_STATUSES],
    relationOptions: CODEX_RELATION_OPTIONS.map((o) => ({
      value: o.value,
      label: o.label,
      rel: o.rel,
      direction: o.direction,
    })),
    dossierRoles: [...DOSSIER_ROLES],
    dossierStatuses: [...DOSSIER_STATUSES],
    dossierGenders: [...DOSSIER_GENDERS],
    combatStats: COMBAT_STATS.map((s) => ({ key: s.key, label: s.label })),
    nexusStats: NEXUS_STATS.map((s) => ({ key: s.key, label: s.label })),
    ranks: ABILITY_RANKS.map((rank) => ({
      rank,
      roman: ABILITY_RANK_META[rank].roman,
      title: ABILITY_RANK_META[rank].shortTitle,
    })),
    lockableFields: CODEX_EDITOR_LOCKABLE_FIELDS.map((f) => ({ key: f.key, label: f.label })),
  };
}

export function safeMediaUrl(raw: unknown, allowDataPrefixes: string[] = []): string {
  if (typeof raw !== "string") return "";
  const v = raw.trim();
  if (!v) return "";
  if (v.startsWith("/")) return v.startsWith("//") ? "" : v;
  if (/^https?:\/\//i.test(v)) return v;
  for (const prefix of allowDataPrefixes) {
    if (v.toLowerCase().startsWith(prefix.toLowerCase())) return v;
  }
  return "";
}

export function safeColor(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const v = raw.trim();
  return /^#[0-9a-f]{3,8}$/i.test(v) ? v : "";
}

function asObj(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function findCard(people: readonly Entity[], codexName: string): Entity | undefined {
  const clean = codexName.trim();
  return people.find((e) => e.name === clean || codexCastName(e.name, e.alias ?? null) === clean);
}

function normKey(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export async function loadCodexCharacterRecord(codexName: string, cachedPeople: readonly Entity[]) {
  const card = findCard(cachedPeople, codexName);
  const [seriesRes, orgsRes, charsRes] = await Promise.all([
    supabase.from("series").select("id,title,season_count,season_names").order("title"),
    supabase
      .from("entities")
      .select("id,name,kind,alias")
      .in("kind", GROUP_LINK_KINDS as Entity["kind"][])
      .order("name"),
    supabase.from("entities").select("id,name,alias").eq("kind", "character").order("name"),
  ]);

  const series = (seriesRes.data ?? []).map((s) => ({
    id: s.id,
    title: s.title,
    season_count: s.season_count ?? 1,
    season_names: Array.isArray(s.season_names) ? s.season_names : [],
  }));
  const orgs = (orgsRes.data ?? []).map((o) => ({
    id: o.id,
    name: o.name,
    kind: o.kind,
    alias: o.alias ?? "",
  }));
  const characters = (charsRes.data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    alias: c.alias ?? "",
  }));

  if (!card) {
    return {
      ok: true,
      isNew: true,
      isCanonOnly: false,
      entity: null,
      story: "",
      customStats: {},
      combatStats: { power: 0, agility: 0, tactical_iq: 0, clan_mastery: 0, weapon_proficiency: 0 },
      avatars3d: [] as Avatar3dEntry[],
      dossier: {} as Record<string, SeasonDossier>,
      relations: [] as Array<{
        id: string;
        otherId: string;
        otherName: string;
        rel: string;
        directionLabel: string;
        groupLabel: string;
        detailLabel: string | null;
        canon: boolean;
      }>,
      memberships: [] as string[],
      seriesIds: [] as string[],
      abilityRows: [] as Array<{
        id: string;
        ability_key: string;
        label: string;
        level: number;
        series_id: string | null;
        season_number: number | null;
      }>,
      series,
      orgs,
      characters,
    };
  }

  const canonOnly = isCanonOnlyId(card.id);
  let full: Entity = card;
  const relations: Array<{
    id: string;
    otherId: string;
    otherName: string;
    rel: string;
    directionLabel: string;
    groupLabel: string;
    detailLabel: string | null;
    canon: boolean;
  }> = [];
  let memberships: string[] = [];
  let seriesIds: string[] = [];
  let abilityRows: Array<{
    id: string;
    ability_key: string;
    label: string;
    level: number;
    series_id: string | null;
    season_number: number | null;
  }> = [];

  if (!canonOnly) {
    const [freshRes, relOutRes, relInRes, memRes, scRes, abRes] = await Promise.all([
      supabase.from("entities").select("*").eq("id", card.id).maybeSingle(),
      supabase.from("entity_relations").select("*").eq("source_id", card.id),
      supabase.from("entity_relations").select("*").eq("target_id", card.id),
      supabase.from("entity_memberships").select("group_id").eq("character_id", card.id),
      supabase.from("series_characters").select("series_id").eq("character_id", card.id),
      supabase
        .from("character_abilities")
        .select("id,ability_key,level,series_id,season_number")
        .eq("entity_id", card.id),
    ]);
    if (freshRes.data) full = freshRes.data as Entity;
    const nameById = new Map<string, string>();
    for (const c of characters) nameById.set(c.id, c.name);
    for (const o of orgs) nameById.set(o.id, o.name);
    const seenRel = new Set<string>();
    for (const r of [...(relOutRes.data ?? []), ...(relInRes.data ?? [])]) {
      if (seenRel.has(r.id)) continue;
      seenRel.add(r.id);
      const d = describeEntityRelation(r, full.id);
      relations.push({
        id: r.id,
        otherId: d.otherId,
        otherName: nameById.get(d.otherId) ?? "Unknown",
        rel: r.rel,
        directionLabel: d.directionLabel,
        groupLabel: d.groupLabel,
        detailLabel: d.detailLabel,
        canon: isCodexRelation({ id: r.id }),
      });
    }
    memberships = (memRes.data ?? []).map((m) => m.group_id);
    seriesIds = (scRes.data ?? []).map((s) => s.series_id);
    abilityRows = (abRes.data ?? []).map((a) => ({
      id: a.id,
      ability_key: a.ability_key,
      label: abilityDef(a.ability_key).label,
      level: clampDbAbilityLevel(a.level),
      series_id: a.series_id ?? null,
      season_number: a.season_number ?? null,
    }));
  }

  const rawStats = asObj(full.stats);
  const { custom } = splitStats(
    Object.fromEntries(
      Object.entries(rawStats).filter(
        ([k]) => k !== "real_name" && k !== "bloodline" && k !== "dossier" && k !== "avatars_3d",
      ),
    ),
  );
  const combat = getCombatStats(full.stats) ?? {
    power: 0,
    agility: 0,
    tactical_iq: 0,
    clan_mastery: 0,
    weapon_proficiency: 0,
  };
  const dossier = readDossier(full.stats);
  const storySrc = storyDossierSource(full);

  return {
    ok: true,
    isNew: false,
    isCanonOnly: canonOnly,
    entity: {
      id: full.id,
      name: full.name,
      alias: full.alias ?? "",
      role: full.role ?? "",
      status: full.status ?? "Alive",
      category: full.category ?? "",
      description: full.description ?? "",
      image_url: full.image_url ?? "",
      model_3d_url: full.model_3d_url ?? "",
      sketches: Array.isArray(full.sketches) ? full.sketches : [],
      abilities: Array.isArray(full.abilities) ? full.abilities : [],
      character_tier: full.character_tier ?? "",
      animation_style: full.animation_style ?? "",
      theme_color: full.theme_color ?? "",
      accent_glow: full.accent_glow ?? "",
      theme_song_url: full.theme_song_url ?? "",
      card_theme: full.card_theme ?? "",
      locked_fields: Array.isArray(full.locked_fields) ? full.locked_fields : [],
      real_name: typeof rawStats["real_name"] === "string" ? (rawStats["real_name"] as string) : "",
      bloodline: typeof rawStats["bloodline"] === "string" ? (rawStats["bloodline"] as string) : "",
    },
    story: storySrc.story ?? "",
    customStats: custom,
    combatStats: combat,
    avatars3d: readCharacter3dAvatars(full),
    dossier,
    relations,
    memberships,
    seriesIds,
    abilityRows,
    series,
    orgs,
    characters,
  };
}

export type CodexCharacterFullPatch = {
  name?: string;
  alias?: string | null;
  role?: string | null;
  status?: string;
  category?: string | null;
  description?: string;
  real_name?: string;
  bloodline?: string;
  story?: string;
  combatStats?: Record<string, number>;
  customStats?: Record<string, string>;
  image_url?: string | null;
  sketches?: string[];
  model_3d_url?: string | null;
  avatars3d?: Array<{ id?: string; label?: string; url: string }>;
  character_tier?: string | null;
  animation_style?: string | null;
  theme_color?: string | null;
  accent_glow?: string | null;
  card_theme?: string | null;
  theme_song_url?: string | null;
  locked_fields?: string[];
};

export async function saveCodexCharacterFull(opts: {
  codexName: string;
  patch: CodexCharacterFullPatch;
  cachedPeople: readonly Entity[];
  isStaff: boolean;
  isAdmin: boolean;
}): Promise<CodexEditorSyncResult> {
  if (!opts.isStaff)
    return { ok: false, changed: false, message: "Only staff can edit character dossiers." };
  const p = opts.patch ?? {};
  const card = findCard(opts.cachedPeople, opts.codexName);
  try {
    let targetId: string;
    let existingLocks: string[] = [];
    let existingStats: Record<string, unknown> = {};
    let existingName = opts.codexName.trim();

    if (!card) {
      const cleanName = (p.name ?? opts.codexName).trim().slice(0, 120);
      if (!cleanName) return { ok: false, changed: false, message: "Story name is required." };
      const { data: created, error: cErr } = await supabase
        .from("entities")
        .insert({
          kind: "character",
          name: cleanName,
          alias: p.alias?.trim() || null,
          role: p.role?.trim() || null,
          status: p.status?.trim() || "Alive",
          category: p.category?.trim() || null,
          description: p.description ?? "",
        })
        .select("id,name,stats,locked_fields")
        .single();
      if (cErr || !created) throw cErr ?? new Error("Could not create the character card.");
      targetId = created.id;
      existingName = created.name;
      existingStats = asObj(created.stats);
      existingLocks = created.locked_fields ?? [];
    } else {
      targetId = await ensureArchiveCard(card.id);
      const { data: fresh, error: rErr } = await supabase
        .from("entities")
        .select("id,name,stats,locked_fields")
        .eq("id", targetId)
        .single();
      if (rErr || !fresh) throw rErr ?? new Error("Could not read the archive card.");
      existingName = fresh.name;
      existingStats = asObj(fresh.stats);
      existingLocks = fresh.locked_fields ?? [];
    }

    const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
    const changedFields: string[] = [];

    if (p.name !== undefined) {
      const nm = p.name.trim().slice(0, 120);
      if (!nm) return { ok: false, changed: false, message: "Story name is required." };
      update["name"] = nm;
      changedFields.push("name");
    }
    if (p.alias !== undefined) {
      update["alias"] = (p.alias ?? "").trim().slice(0, 400) || null;
      changedFields.push("alias");
    }
    if (p.role !== undefined) {
      update["role"] = (p.role ?? "").trim().slice(0, 200) || null;
      changedFields.push("role");
    }
    if (p.status !== undefined) {
      update["status"] = p.status.trim().slice(0, 80) || "Alive";
      changedFields.push("status");
    }
    if (p.category !== undefined) {
      update["category"] = (p.category ?? "").trim().slice(0, 120) || null;
      changedFields.push("category");
    }
    if (p.description !== undefined) {
      update["description"] = p.description.slice(0, 20_000);
      changedFields.push("description");
    }
    if (p.image_url !== undefined) {
      update["image_url"] = safeMediaUrl(p.image_url, ["data:image/"]) || null;
      changedFields.push("image_url");
    }
    if (p.sketches !== undefined) {
      update["sketches"] = p.sketches
        .map((s) => safeMediaUrl(s, ["data:image/"]))
        .filter(Boolean)
        .slice(0, 30);
      changedFields.push("sketches");
    }
    if (p.model_3d_url !== undefined) {
      update["model_3d_url"] = safeMediaUrl(p.model_3d_url) || null;
      changedFields.push("model_3d_url");
    }

    // Admin-only presentation & tier fields
    if (opts.isAdmin) {
      if (p.character_tier !== undefined) {
        const tier = (p.character_tier ?? "").trim();
        if (!tier || (CHARACTER_TIERS as readonly string[]).includes(tier)) {
          update["character_tier"] = tier || null;
          changedFields.push("character_tier");
        }
      }
      if (p.animation_style !== undefined) {
        const st = (p.animation_style ?? "").trim();
        if ((ANIMATION_STYLES as readonly string[]).includes(st)) {
          update["animation_style"] = st || null;
          changedFields.push("animation_style");
        }
      }
      if (p.theme_color !== undefined) {
        update["theme_color"] = safeColor(p.theme_color) || null;
        changedFields.push("theme_color");
      }
      if (p.accent_glow !== undefined) {
        update["accent_glow"] = safeColor(p.accent_glow) || null;
        changedFields.push("accent_glow");
      }
      if (p.card_theme !== undefined) {
        const ct = (p.card_theme ?? "").trim();
        if (!ct || CARD_THEMES.some((t) => t.key === ct)) {
          update["card_theme"] = ct || null;
          changedFields.push("card_theme");
        }
      }
      if (p.theme_song_url !== undefined) {
        update["theme_song_url"] = safeMediaUrl(p.theme_song_url, ["data:audio/"]) || null;
        changedFields.push("theme_song_url");
      }
    }

    const touchStats =
      p.real_name !== undefined ||
      p.bloodline !== undefined ||
      p.story !== undefined ||
      p.combatStats !== undefined ||
      p.customStats !== undefined ||
      p.avatars3d !== undefined;

    if (touchStats) {
      const nextStats: Record<string, unknown> = { ...existingStats };
      if (p.customStats !== undefined) {
        // Remove previous non-reserved custom keys before applying the edited map.
        const reserved = new Set([
          "real_name",
          "bloodline",
          "dossier",
          "avatars_3d",
          ...COMBAT_STATS.map((c) => c.key),
        ]);
        for (const k of Object.keys(nextStats)) {
          if (!reserved.has(k)) delete nextStats[k];
        }
        for (const [k, v] of Object.entries(p.customStats)) {
          const cleanK = k.trim().slice(0, 80);
          if (!cleanK || reserved.has(cleanK)) continue;
          const cleanV = String(v ?? "")
            .trim()
            .slice(0, 500);
          if (cleanV) nextStats[cleanK] = cleanV;
        }
      }
      if (p.combatStats !== undefined) {
        for (const { key } of COMBAT_STATS) {
          const n = clampStat(p.combatStats[key]);
          if (n > 0) nextStats[key] = Math.round(n);
          else delete nextStats[key];
        }
      }
      if (p.real_name !== undefined) {
        const rn = p.real_name.trim().slice(0, 200);
        if (rn) nextStats["real_name"] = rn;
        else delete nextStats["real_name"];
      }
      if (p.bloodline !== undefined) {
        const bl = p.bloodline.trim().slice(0, 400);
        if (bl) nextStats["bloodline"] = bl;
        else delete nextStats["bloodline"];
      }
      if (p.avatars3d !== undefined) {
        const cleanAvatars = p.avatars3d
          .map((a, idx) => {
            const url = safeMediaUrl(a.url);
            if (!url) return null;
            return {
              id: (a.id ?? "").trim() || `avatar-${idx + 1}`,
              label: (a.label ?? "").trim().slice(0, 80) || `Avatar ${idx + 1}`,
              url,
            };
          })
          .filter((a): a is Avatar3dEntry => a !== null)
          .slice(0, 12);
        if (cleanAvatars.length > 0) {
          nextStats["avatars_3d"] = cleanAvatars;
          if (!update["model_3d_url"] && p.model_3d_url === undefined) {
            update["model_3d_url"] = cleanAvatars[0]!.url;
          }
        } else {
          delete nextStats["avatars_3d"];
        }
      }
      if (p.story !== undefined) {
        const dossierObj = { ...asObj(nextStats["dossier"]) };
        const allObj = { ...asObj(dossierObj["all"]) };
        const storyText = p.story.trim().slice(0, 60_000);
        if (storyText) allObj["story"] = storyText;
        else delete allObj["story"];
        dossierObj["all"] = allObj;
        nextStats["dossier"] = dossierObj;
      }
      update["stats"] = nextStats as Json;
      changedFields.push("stats");
    }

    if (opts.isAdmin && Array.isArray(p.locked_fields)) {
      const validKeys = new Set<string>(CODEX_EDITOR_LOCKABLE_FIELDS.map((f) => f.key));
      update["locked_fields"] = [...new Set(p.locked_fields.filter((k) => validKeys.has(k)))];
    } else if (changedFields.length > 0) {
      update["locked_fields"] = mergeLocks(existingLocks, changedFields);
    }

    if (changedFields.length === 0 && !Array.isArray(p.locked_fields)) {
      return { ok: true, changed: false, message: "" };
    }
    const { error } = await supabase
      .from("entities")
      .update(update as never)
      .eq("id", targetId);
    if (error) throw error;
    return {
      ok: true,
      changed: true,
      message: `${(update["name"] as string) || existingName} saved for every style.`,
    };
  } catch (e) {
    return {
      ok: false,
      changed: false,
      message: e instanceof Error ? e.message : "Could not save character dossier.",
    };
  }
}

export async function saveCodexSeasonDossier(opts: {
  codexName: string;
  dossierKey: string;
  entry: SeasonDossier | null;
  cachedPeople: readonly Entity[];
  isStaff: boolean;
}): Promise<CodexEditorSyncResult> {
  if (!opts.isStaff)
    return { ok: false, changed: false, message: "Only staff can edit season dossiers." };
  const key = opts.dossierKey.trim();
  if (!key || (key !== "all" && !/^[0-9a-zA-Z_-]+:\d+$/.test(key))) {
    return { ok: false, changed: false, message: "Invalid season key." };
  }
  const card = findCard(opts.cachedPeople, opts.codexName);
  if (!card) return { ok: false, changed: false, message: "Character not found in archive." };
  try {
    const targetId = await ensureArchiveCard(card.id);
    const { data: fresh, error: rErr } = await supabase
      .from("entities")
      .select("name,stats,locked_fields")
      .eq("id", targetId)
      .single();
    if (rErr || !fresh) throw rErr ?? new Error("Could not read archive card.");
    const nextStats = { ...asObj(fresh.stats) };
    const nextDossier = { ...asObj(nextStats["dossier"]) };

    if (opts.entry === null) {
      if (key === "all") {
        const allObj = { ...asObj(nextDossier["all"]) };
        for (const k of Object.keys(allObj)) {
          if (k !== "story") delete allObj[k];
        }
        nextDossier["all"] = allObj;
      } else {
        delete nextDossier[key];
      }
    } else {
      const prevEntry = asObj(nextDossier[key]);
      const src = opts.entry;
      const cleaned: Record<string, unknown> = key === "all" ? { ...prevEntry } : {};
      if (src.codename?.trim()) cleaned["codename"] = src.codename.trim().slice(0, 160);
      else delete cleaned["codename"];
      if (src.status?.trim()) cleaned["status"] = src.status.trim().slice(0, 80);
      else delete cleaned["status"];
      if (src.gender?.trim()) cleaned["gender"] = src.gender.trim().slice(0, 40);
      else delete cleaned["gender"];
      if (src.bloodline?.trim()) cleaned["bloodline"] = src.bloodline.trim().slice(0, 400);
      else delete cleaned["bloodline"];
      if (src.philosophy?.trim()) cleaned["philosophy"] = src.philosophy.trim().slice(0, 1000);
      else delete cleaned["philosophy"];
      if (src.impact?.trim()) cleaned["impact"] = src.impact.trim().slice(0, 1000);
      else delete cleaned["impact"];
      if (src.story?.trim()) cleaned["story"] = src.story.trim().slice(0, 40_000);
      else if (key !== "all") delete cleaned["story"];
      if (typeof src.roster === "boolean") cleaned["roster"] = src.roster;
      if (Array.isArray(src.roles) && src.roles.length) {
        const cleanRoles = [...new Set(src.roles.map((r) => r.trim()).filter(Boolean))];
        cleaned["roles"] = cleanRoles;
        cleaned["role"] = cleanRoles[0];
      } else if (src.role?.trim()) {
        cleaned["role"] = src.role.trim();
        cleaned["roles"] = [src.role.trim()];
      } else {
        delete cleaned["role"];
        delete cleaned["roles"];
      }
      if (Array.isArray(src.weapons)) {
        const w = src.weapons
          .map((x) => x.trim())
          .filter(Boolean)
          .slice(0, 30);
        if (w.length) cleaned["weapons"] = w;
        else delete cleaned["weapons"];
      }
      if (Array.isArray(src.organizations)) {
        const o = src.organizations
          .map((x) => x.trim())
          .filter(Boolean)
          .slice(0, 30);
        if (o.length) cleaned["organizations"] = o;
        else delete cleaned["organizations"];
      }
      if (Array.isArray(src.abilityKeys)) {
        const a = src.abilityKeys
          .map((x) => x.trim())
          .filter(Boolean)
          .slice(0, 40);
        if (a.length) cleaned["abilityKeys"] = a;
        else delete cleaned["abilityKeys"];
      }
      if (src.stats && typeof src.stats === "object") {
        const st: Record<string, number> = {};
        for (const { key: sk } of NEXUS_STATS) {
          const val = clampStat(src.stats[sk]);
          if (val > 0) st[sk] = Math.round(val);
        }
        if (Object.keys(st).length) cleaned["stats"] = st;
        else delete cleaned["stats"];
      }
      if (src.abilityStats && typeof src.abilityStats === "object") {
        const map: Record<string, Record<string, number>> = {};
        for (const [ab, vals] of Object.entries(src.abilityStats)) {
          if (!ab.trim() || !vals || typeof vals !== "object") continue;
          const st: Record<string, number> = {};
          for (const { key: sk } of NEXUS_STATS) {
            const val = clampStat(vals[sk]);
            if (val > 0) st[sk] = Math.round(val);
          }
          if (Object.keys(st).length) map[ab.trim()] = st;
        }
        if (Object.keys(map).length) cleaned["abilityStats"] = map;
        else delete cleaned["abilityStats"];
      }
      nextDossier[key] = cleaned;
    }

    nextStats["dossier"] = nextDossier;
    const { error } = await supabase
      .from("entities")
      .update({
        stats: nextStats as NonNullable<Json>,
        locked_fields: mergeLocks(fresh.locked_fields, ["stats"]),
        updated_at: new Date().toISOString(),
      })
      .eq("id", targetId);
    if (error) throw error;
    return {
      ok: true,
      changed: true,
      message: `${fresh.name} season dossier ${opts.entry === null ? "cleared" : "saved"} for every style.`,
    };
  } catch (e) {
    return {
      ok: false,
      changed: false,
      message: e instanceof Error ? e.message : "Could not save season dossier.",
    };
  }
}

export async function saveCodexCharacterAbility(opts: {
  codexName: string;
  action: "add" | "remove" | "rank" | "reorder";
  abilityName?: string;
  rank?: number;
  seriesId?: string | null;
  seasonNumber?: number | null;
  orderedAbilities?: string[];
  cachedPeople: readonly Entity[];
  isStaff: boolean;
}): Promise<CodexEditorSyncResult> {
  if (!opts.isStaff)
    return { ok: false, changed: false, message: "Only staff can edit character abilities." };
  const card = findCard(opts.cachedPeople, opts.codexName);
  if (!card) return { ok: false, changed: false, message: "Character not found in archive." };
  try {
    const targetId = await ensureArchiveCard(card.id);
    const { data: fresh, error: rErr } = await supabase
      .from("entities")
      .select("name,abilities,locked_fields")
      .eq("id", targetId)
      .single();
    if (rErr || !fresh) throw rErr ?? new Error("Could not read archive card.");
    const current = Array.isArray(fresh.abilities) ? [...fresh.abilities] : [];

    if (opts.action === "reorder" && Array.isArray(opts.orderedAbilities)) {
      const cleaned = [
        ...new Set(opts.orderedAbilities.map((x) => x.trim()).filter(Boolean)),
      ].slice(0, 60);
      const { error } = await supabase
        .from("entities")
        .update({
          abilities: cleaned,
          locked_fields: mergeLocks(fresh.locked_fields, ["abilities"]),
          updated_at: new Date().toISOString(),
        })
        .eq("id", targetId);
      if (error) throw error;
      return { ok: true, changed: true, message: "Ability order saved for every style." };
    }

    const abName = (opts.abilityName ?? "").trim();
    if (!abName) return { ok: false, changed: false, message: "Missing ability name." };
    const def = abilityDef(abName);
    const wantNorm = normKey(abName);
    const wantKey = normalizeAbilityKey(def.key);

    if (opts.action === "add") {
      const exists = current.some(
        (x) => normKey(x) === wantNorm || normKey(abilityDef(x).label) === normKey(def.label),
      );
      if (!exists) {
        const nextList = [...current, def.label];
        const { error: uErr } = await supabase
          .from("entities")
          .update({
            abilities: nextList,
            locked_fields: mergeLocks(fresh.locked_fields, ["abilities"]),
            updated_at: new Date().toISOString(),
          })
          .eq("id", targetId);
        if (uErr) throw uErr;
      }
      const { data: rows } = await supabase
        .from("character_abilities")
        .select("id,ability_key,series_id,season_number")
        .eq("entity_id", targetId);
      const baseRow = (rows ?? []).find(
        (r) =>
          !r.series_id &&
          r.season_number == null &&
          (normKey(r.ability_key) === wantNorm || r.ability_key === wantKey),
      );
      if (!baseRow) {
        const { error: iErr } = await supabase.from("character_abilities").insert({
          entity_id: targetId,
          ability_key: wantKey,
          level: clampDbAbilityLevel(opts.rank ?? 1),
          series_id: null,
          season_number: null,
        });
        if (iErr) throw iErr;
      }
      return {
        ok: true,
        changed: true,
        message: `${def.label} added to ${fresh.name} across every style.`,
      };
    }

    if (opts.action === "remove") {
      const nextList = current.filter(
        (x) => normKey(x) !== wantNorm && normKey(abilityDef(x).label) !== normKey(def.label),
      );
      if (nextList.length !== current.length) {
        const { error: uErr } = await supabase
          .from("entities")
          .update({
            abilities: nextList,
            locked_fields: mergeLocks(fresh.locked_fields, ["abilities"]),
            updated_at: new Date().toISOString(),
          })
          .eq("id", targetId);
        if (uErr) throw uErr;
      }
      const { data: rows } = await supabase
        .from("character_abilities")
        .select("id,ability_key")
        .eq("entity_id", targetId);
      const matchIds = (rows ?? [])
        .filter(
          (r) =>
            normKey(r.ability_key) === wantNorm ||
            normKey(abilityDef(r.ability_key).label) === normKey(def.label) ||
            r.ability_key === wantKey,
        )
        .map((r) => r.id);
      if (matchIds.length > 0) {
        const { error: dErr } = await supabase
          .from("character_abilities")
          .delete()
          .in("id", matchIds);
        if (dErr) throw dErr;
      }
      return {
        ok: true,
        changed: true,
        message: `${def.label} removed from ${fresh.name} across every style.`,
      };
    }

    if (opts.action === "rank") {
      const level = clampDbAbilityLevel(opts.rank ?? 1);
      const sid = opts.seriesId || null;
      const sn = sid && opts.seasonNumber && opts.seasonNumber > 0 ? opts.seasonNumber : null;
      const { data: rows } = await supabase
        .from("character_abilities")
        .select("id,ability_key,level,series_id,season_number")
        .eq("entity_id", targetId);
      const hit = (rows ?? []).find(
        (r) =>
          (r.series_id ?? null) === sid &&
          (r.season_number ?? null) === sn &&
          (normKey(r.ability_key) === wantNorm ||
            normKey(abilityDef(r.ability_key).label) === normKey(def.label) ||
            r.ability_key === wantKey),
      );
      if (hit) {
        const { error: uErr } = await supabase
          .from("character_abilities")
          .update({ level })
          .eq("id", hit.id);
        if (uErr) throw uErr;
      } else {
        const { error: iErr } = await supabase.from("character_abilities").insert({
          entity_id: targetId,
          ability_key: wantKey,
          level,
          series_id: sid,
          season_number: sn,
        });
        if (iErr) throw iErr;
      }
      return {
        ok: true,
        changed: true,
        message: `${def.label} rank saved for every style.`,
      };
    }

    return { ok: false, changed: false, message: "Unknown ability action." };
  } catch (e) {
    return {
      ok: false,
      changed: false,
      message: e instanceof Error ? e.message : "Could not update ability.",
    };
  }
}

export async function saveCodexCharacterBond(opts: {
  codexName: string;
  action: "add" | "label" | "remove";
  relationId?: string;
  targetId?: string;
  choice?: string;
  label?: string;
  cachedPeople: readonly Entity[];
  isStaff: boolean;
  isAdmin: boolean;
}): Promise<CodexEditorSyncResult> {
  if (!opts.isStaff)
    return { ok: false, changed: false, message: "Only staff can edit character bonds." };
  try {
    if (opts.action === "remove") {
      if (!opts.isAdmin)
        return { ok: false, changed: false, message: "Only admins can remove bonds." };
      if (!opts.relationId) return { ok: false, changed: false, message: "Missing bond id." };
      if (isCodexRelation({ id: opts.relationId })) {
        return {
          ok: false,
          changed: false,
          message: "Codex canon ties cannot be deleted from here.",
        };
      }
      const { error } = await supabase.from("entity_relations").delete().eq("id", opts.relationId);
      if (error) throw error;
      return { ok: true, changed: true, message: "Bond removed across every style." };
    }
    if (opts.action === "label") {
      if (!opts.relationId) return { ok: false, changed: false, message: "Missing bond id." };
      if (isCodexRelation({ id: opts.relationId })) {
        return { ok: false, changed: false, message: "Codex canon ties are read-only." };
      }
      const { error } = await supabase
        .from("entity_relations")
        .update({ label: (opts.label ?? "").trim().slice(0, 200) || null })
        .eq("id", opts.relationId);
      if (error) throw error;
      return { ok: true, changed: true, message: "Bond label updated." };
    }
    if (opts.action === "add") {
      const card = findCard(opts.cachedPeople, opts.codexName);
      if (!card) return { ok: false, changed: false, message: "Character not found in archive." };
      if (!opts.targetId || !opts.choice) {
        return { ok: false, changed: false, message: "Choose a character and relation type." };
      }
      const selfId = await ensureArchiveCard(card.id);
      const otherId = isCanonOnlyId(opts.targetId)
        ? await ensureArchiveCard(opts.targetId)
        : opts.targetId;
      if (selfId === otherId) {
        return { ok: false, changed: false, message: "Choose a different character." };
      }
      const customOpt = CODEX_RELATION_OPTIONS.find((o) => o.value === opts.choice);
      const edge = customOpt
        ? customOpt.direction === "in"
          ? { source_id: otherId, target_id: selfId, rel: customOpt.rel }
          : { source_id: selfId, target_id: otherId, rel: customOpt.rel }
        : resolveEntityRelationEdge(selfId, otherId, opts.choice);
      if (!ALLOWED_RELS.has(edge.rel)) {
        return { ok: false, changed: false, message: "Unsupported relation type." };
      }
      const { error } = await supabase.from("entity_relations").upsert(
        {
          source_id: edge.source_id,
          target_id: edge.target_id,
          rel: edge.rel,
          label: (opts.label ?? "").trim().slice(0, 200) || null,
        },
        { onConflict: "source_id,target_id,rel" },
      );
      if (error) throw error;
      return { ok: true, changed: true, message: "Bond saved across every style." };
    }
    return { ok: false, changed: false, message: "Unknown bond action." };
  } catch (e) {
    return {
      ok: false,
      changed: false,
      message: e instanceof Error ? e.message : "Could not update bond.",
    };
  }
}

export async function setCodexCharacterOrg(opts: {
  codexName: string;
  orgId: string;
  on: boolean;
  cachedPeople: readonly Entity[];
  isStaff: boolean;
}): Promise<CodexEditorSyncResult> {
  if (!opts.isStaff)
    return { ok: false, changed: false, message: "Only staff can edit memberships." };
  const card = findCard(opts.cachedPeople, opts.codexName);
  if (!card) return { ok: false, changed: false, message: "Character not found in archive." };
  try {
    const selfId = await ensureArchiveCard(card.id);
    const groupId = isCanonOnlyId(opts.orgId) ? await ensureArchiveCard(opts.orgId) : opts.orgId;
    if (opts.on) {
      const { error } = await supabase
        .from("entity_memberships")
        .upsert(
          { character_id: selfId, group_id: groupId },
          { onConflict: "character_id,group_id" },
        );
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("entity_memberships")
        .delete()
        .eq("character_id", selfId)
        .eq("group_id", groupId);
      if (error) throw error;
    }
    return {
      ok: true,
      changed: true,
      message: `Membership ${opts.on ? "added" : "removed"} across every style.`,
    };
  } catch (e) {
    return {
      ok: false,
      changed: false,
      message: e instanceof Error ? e.message : "Could not update membership.",
    };
  }
}

export async function uploadCodexCharacterModel3d(
  file: File,
  nameHint: string,
  isStaff: boolean,
): Promise<{ ok: boolean; url?: string; message: string }> {
  if (!isStaff) return { ok: false, message: "Only staff can upload 3D models." };
  try {
    const url = await uploadModel3d(file, "characters", nameHint);
    return { ok: true, url, message: "3D model uploaded." };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Could not upload 3D model." };
  }
}

export async function deleteCodexCharacter(opts: {
  codexName: string;
  cachedPeople: readonly Entity[];
  isAdmin: boolean;
}): Promise<CodexEditorSyncResult> {
  if (!opts.isAdmin)
    return { ok: false, changed: false, message: "Only admins can delete character cards." };
  const card = findCard(opts.cachedPeople, opts.codexName);
  if (!card || isCanonOnlyId(card.id)) {
    return {
      ok: false,
      changed: false,
      message: "This character has no removable archive card yet.",
    };
  }
  try {
    const { error } = await supabase.from("entities").delete().eq("id", card.id);
    if (error) throw error;
    return {
      ok: true,
      changed: true,
      message: `${card.name} deleted from the archive.`,
    };
  } catch (e) {
    return {
      ok: false,
      changed: false,
      message: e instanceof Error ? e.message : "Could not delete character card.",
    };
  }
}
