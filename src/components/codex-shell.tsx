import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLayoutMode } from "@/hooks/use-layout-mode";
import { parseLayoutMode, setLayoutMode, type LayoutMode } from "@/lib/layout-mode";
import { useLocation, useRouter } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { entitiesQuery, entityRelationsQuery, timelineQuery } from "@/lib/entities";
import { codexEditsQuery, saveCodexEdits } from "@/lib/codex-edits";
import { archiveOnlyEvents, isCanonOnlyId } from "@/lib/story-dataset";
import { ensureArchiveCard } from "@/lib/story-writes";
import { codexOrgKindToEntityKind } from "@/lib/codex-orgs";
import { mapLocationsQuery, parseSentinels } from "@/lib/map";
import { useSpoilerMask, useSpoilerSettings } from "@/lib/spoiler-mask";
import { supabase } from "@/integrations/supabase/client";
import { seriesQuery } from "@/lib/series";
import {
  renameArchiveSeries,
  allSeriesMembershipsQuery,
  setArchiveSeriesMember,
} from "@/lib/series-writes";
import {
  abilityDef,
  baseAbilityDef,
  getAbilityOverrides,
  getCustomAbilities,
  normalizeAbilityKey,
  removeAbilityOverride,
  removeCustomAbility,
  saveAbilityOverride,
  saveCustomAbility,
  setCustomAbilitiesCache,
  type AbilityDef,
  type AbilityGroup,
  type AbilityOverride,
  type AbilityTier,
} from "@/lib/abilities";
import {
  CODEX_BRANCH_OPTIONS,
  sectorForBranchId,
  type AbilitySector,
  type CodexBranchOption,
} from "@/lib/ability-branch";
import { EMBLEM_CATALOG, type EmblemCatalogEntry } from "@/lib/emblem-catalog";
import { useAllHubAbilities } from "@/hooks/use-ability-registry";
import type { Json } from "@/integrations/supabase/types";
import { clampDbAbilityLevel } from "@/lib/ability-rank";
import { useIsAdmin, useIsStaff } from "@/hooks/use-admin";
import { toast } from "sonner";
import { toastWithUndo } from "@/lib/undo-toast";
import { codexCardsQuery, saveCodexCards, type CodexCards } from "@/lib/codex-cards";
import {
  applyCharacterAbilityColorPatch,
  characterAbilityColorsQuery,
  saveCharacterAbilityColors,
  type CharacterAbilityColor,
  type CharacterAbilityColorsMap,
} from "@/lib/character-ability-colors";
import { useOptionalAuth } from "@/context/AuthContext";
import { useOptionalThemeContext, type PrimarySystem } from "@/context/ThemeContext";
import { useUiMode, VISUAL_UI_MODES, type VisualUiMode } from "@/hooks/use-ui-mode";
import { useAppMotion } from "@/hooks/use-app-motion";
import { abilityLineagesQuery } from "@/hooks/use-ability-lineages";
import { FX_LINEAGES } from "@/lib/ability-fx";
import { buildCodexFeed, codexTabForPath, safeCodexPath, type CodexFeed } from "@/lib/codex-feed";
import {
  ATLAS,
  ATLAS_WORLD_ROUTES,
  WORLD_IMAGE_HEIGHT,
  WORLD_IMAGE_WIDTH,
  WORLD_MAP,
  WORLD_TOP,
} from "@/lib/nexus-atlas";

/** Static Nexus atlas data (places, eras, landmarks, routes) that the Codex map redraws. */
const CODEX_ATLAS = {
  world: { image: WORLD_MAP, top: WORLD_TOP, width: WORLD_IMAGE_WIDTH, height: WORLD_IMAGE_HEIGHT },
  routes: ATLAS_WORLD_ROUTES,
  locations: ATLAS,
};
import { codexCastName } from "@/lib/codex-canon";
import { planCharacterPatch, planSeasonTitles } from "@/lib/codex-sync";
import { saveSeasonTitles } from "@/lib/series-lore.functions";
import { seriesSeasonNames } from "@/lib/series-seasons";
import { invalidateArchive } from "@/lib/archive-sync";
import { broadcastSync } from "@/lib/realtime-sync";
import { openAbilityAssign } from "@/lib/ability-assign-open";
import {
  buildCodexEditorCatalog,
  deleteCodexCharacter,
  loadCodexCharacterRecord,
  saveCodexCharacterAbility,
  saveCodexCharacterBond,
  saveCodexCharacterFull,
  saveCodexSeasonDossier,
  setCodexCharacterOrg,
  uploadCodexCharacterModel3d,
  type CodexCharacterFullPatch,
} from "@/lib/codex-character-editor";
import type { SeasonDossier } from "@/lib/nexus-season";
import type { Entity } from "@/lib/entities";
import type { Series } from "@/lib/series";

/**
 * Codex UI: the SCU Codex page (public/codex/index.html) runs full screen in a same-origin
 * frame. Its own pages (home, characters, abilities, timeline, ...) render there with its
 * own layout and story data; app-only pages (map, story, AI box, admin, ...) open as the
 * app's Classic-backed pages with a Back to Codex bar, and the frame stays mounted (hidden)
 * so the reader's place in the Codex is kept.
 */

type CodexHost = {
  navigate: (path: string) => void;
  route: (path: string) => void;
  setMode: (mode: string) => void;
  ready: () => void;
  motion: boolean;
  badge?: boolean;
  /** Device-local layout mode (src/lib/layout-mode.ts): auto, pc or phone. */
  layout?: LayoutMode;
  setLayout?: (mode: string) => void;
  reload?: () => void;
  /** Staff edits saved inside the Codex, written to the archive through checked paths. */
  saveSeasonTitles?: (
    seriesTitle: string,
    seasons: Array<{ n: number; name: string }>,
  ) => Promise<SyncResult>;
  saveCharacter?: (
    codexName: string,
    edit: { title?: string; abil?: string; real?: string; blood?: string },
  ) => Promise<SyncResult>;
  /** Staff: a series renamed in the Codex renames the matching archive series. */
  renameSeries?: (oldTitle: string, newTitle: string) => Promise<SyncResult>;
  /** Staff: a character added to / removed from a Codex series or season roster updates the archive immediately. */
  setSeriesMember?: (
    seriesTitle: string,
    codexName: string,
    on: boolean,
    season?: number | null,
  ) => Promise<SyncResult>;
  /** Staff: the Codex's shared story edits (events, deaths, rosters...) for every viewer. */
  saveCodexEdits?: (edits: unknown) => Promise<SyncResult>;
  /** Staff: whole-story status from the Codex status editor, written to the archive card. */
  saveStatus?: (codexName: string, status: "alive" | "dead" | "returned") => Promise<SyncResult>;
  /** Staff: a person added in the Codex gets an archive card (never a duplicate). */
  addCharacter?: (row: {
    name: string;
    real?: string;
    title?: string;
    blood?: string;
    abil?: string;
  }) => Promise<SyncResult>;
  /** Staff: an organization/clan/bloodline/faction created or edited in Codex saves to `entities`. */
  saveOrg?: (
    rec: { name: string; kind: string; aka?: string[]; desc?: string },
    prevName?: string,
  ) => Promise<SyncResult>;
  /** Admin card looks (codex_cards), read live by the Codex cards. */
  cards?: CodexCards;
  /** Real admin (not 'view as reader'): shows the pencil on cards. */
  admin?: boolean;
  saveCards?: (next: CodexCards) => Promise<SyncResult & { cards?: CodexCards }>;
  /** Admin: save or clear a per-character ability emblem color override across all emblem styles. */
  saveCharAbilityColor?: (
    charName: string,
    abilityName: string,
    color: CharacterAbilityColor | null,
  ) => Promise<SyncResult>;
  /** Staff: opens the shared ability-assignment dialog (seasons, ranks, tier, canon holders, downgrade check). */
  assignAbility?: (
    ability: string,
    opts?: { characterNames?: string[]; selectCanon?: boolean },
  ) => boolean;
  /** Staff: instantly toggle a character's base assignment for an ability across all 5 UIs (no push button). */
  toggleCharacterAbility?: (
    abilityName: string,
    codexName: string,
    on: boolean,
  ) => Promise<SyncResult>;
  /** Staff: sync canon holders for an ability directly into character_abilities across all 5 UIs. */
  syncCanonHolders?: (abilityName: string, codexNames: string[]) => Promise<SyncResult>;
  /** Real staff (effective roles: hidden in reader view): shows staff edit controls in Codex. */
  staff?: boolean;
  /** Admin: change a character's base ability rank (1..5) on an existing archive row. */
  saveAbilityRank?: (codexName: string, ability: string, rank: number) => Promise<SyncResult>;
  /** Shared rarity tiers used across Classic, Minimal, Nexus, Manga, and Codex. */
  abilityTiers?: AbilityTier[];
  /** Shared Codex branch/tab options for sorting abilities, skills, and roles. */
  branchOptions?: readonly CodexBranchOption[];
  /** Shared categorized emblem catalog (beasts, snakes/venoms, vampires, roles, extras) across all 5 UIs. */
  emblemOptions?: readonly EmblemCatalogEntry[];
  /** Admin: edit an ability's shared rarity tier, color, label, description, emblem, or branch/sector/sub-group for every style. */
  saveAbilityMeta?: (
    abilityName: string,
    patch: {
      tier?: AbilityTier;
      color?: string;
      label?: string;
      description?: string;
      branch?: string;
      sector?: AbilitySector;
      sub?: string;
      emblem?: string;
      group?: AbilityGroup;
    },
  ) => Promise<SyncResult>;
  /** Admin: create a new ability/skill/role shared across all 5 UIs (returns undo payload). */
  createAbility?: (input: {
    label: string;
    tier?: AbilityTier;
    branch?: string;
    sector?: AbilitySector;
    sub?: string;
    emblem?: string;
    color?: string;
    description?: string;
  }) => Promise<SyncResult & { undo?: AbilityUndoPayload }>;
  /** Admin: delete any ability/skill/role across all 5 UIs (returns full undo snapshot). */
  deleteAbility?: (abilityName: string) => Promise<SyncResult & { undo?: AbilityUndoPayload }>;
  /** Admin: undo a previous ability create or delete action across all 5 UIs. */
  undoAbility?: (payload: AbilityUndoPayload) => Promise<SyncResult>;
  /** Shared parent-level undo stack so Undo persists cleanly across Codex iframe reloads. */
  abUndoStack?: AbilityUndoPayload[];
  /** Shared catalog of options for the full Codex character folio editor. */
  editorCatalog?: ReturnType<typeof buildCodexEditorCatalog>;
  /** Staff: fetch full live archive record, relations, memberships, series & abilities for editing. */
  getCharacterRecord?: (
    codexName: string,
  ) => Promise<Awaited<ReturnType<typeof loadCodexCharacterRecord>>>;
  /** Staff: save any subset of character dossier fields, stats, story, media, presentation & locks. */
  saveCharacterFull?: (codexName: string, patch: CodexCharacterFullPatch) => Promise<SyncResult>;
  /** Staff: save or clear a season dossier entry (`seriesId:n` or `all`). */
  saveCharacterSeasonDossier?: (
    codexName: string,
    dossierKey: string,
    entry: SeasonDossier | null,
  ) => Promise<SyncResult>;
  /** Staff: add, remove, reorder, or rank (base/season) a character ability. */
  saveCharacterAbility?: (
    codexName: string,
    opts: {
      action: "add" | "remove" | "rank" | "reorder";
      abilityName?: string;
      rank?: number;
      seriesId?: string | null;
      seasonNumber?: number | null;
      orderedAbilities?: string[];
    },
  ) => Promise<SyncResult>;
  /** Staff: add, update label, or delete a non-canon bond in entity_relations. */
  saveCharacterBond?: (
    codexName: string,
    opts: {
      action: "add" | "label" | "remove";
      relationId?: string;
      targetId?: string;
      choice?: string;
      label?: string;
    },
  ) => Promise<SyncResult>;
  /** Staff: toggle organization/clan/faction membership in entity_memberships. */
  setCharacterOrg?: (codexName: string, orgId: string, on: boolean) => Promise<SyncResult>;
  /** Staff: upload a .glb/.gltf 3D avatar file directly from Codex. */
  uploadCharacterModel3d?: (
    file: File,
    nameHint: string,
  ) => Promise<{ ok: boolean; url?: string; message: string }>;
  /** Admin: delete a character's archive card. */
  deleteCharacter?: (codexName: string) => Promise<SyncResult>;
};

type DeletedAbilityHolderRow = {
  entity_id: string;
  ability_key: string;
  level: number;
  series_id: string | null;
  season_number: number | null;
};

type AbilityUndoPayload =
  | {
      kind: "create";
      key: string;
      label: string;
      hadOverride: boolean;
      prevOverride: AbilityOverride | null;
    }
  | {
      kind: "delete";
      key: string;
      label: string;
      customDef: Record<string, unknown> | null;
      hadOverride: boolean;
      prevOverride: AbilityOverride | null;
      removedHolders: DeletedAbilityHolderRow[];
    };

type SyncResult = { ok: boolean; changed: boolean; message: string };

const SHARED_ABILITY_TIERS: AbilityTier[] = [
  "Mythic",
  "Legendary",
  "Rare",
  "Exceptional",
  "Unique",
  "Ancient",
  "Standard",
  "Role",
];
const OVERRIDES_SETTINGS_KEY = "ability_overrides";
const CUSTOM_SETTINGS_KEY = "ability_registry";

declare global {
  interface Window {
    __SCU_CODEX_FEED__?: CodexFeed;
    __SCU_CODEX_HOST__?: CodexHost;
  }
}

type CodexFrameWindow = Window & {
  __codexGoto?: (tab: string) => void;
  __codexFeedUpdate?: (feed: CodexFeed) => void;
};

const GROUP_KINDS = ["organization", "clan", "bloodline", "faction"];
/** Same key as the Nexus constellation's membership query, so the cache is shared. */
const membershipsQuery = {
  queryKey: ["graph-memberships"],
  staleTime: 30_000,
  queryFn: async () => {
    const { data, error } = await supabase.from("entity_memberships").select("*");
    if (error) {
      if (/entity_memberships|schema cache|does not exist/i.test(error.message)) return [];
      throw error;
    }
    return data ?? [];
  },
};

/** Every character's ability ranks (Nexus reads the same rows per character). */
const abilityRanksQuery = {
  queryKey: ["codex-ability-ranks"],
  staleTime: 60_000,
  queryFn: async () => {
    const { data, error } = await supabase
      .from("character_abilities")
      .select("entity_id,ability_key,level,series_id,season_number");
    if (error) {
      if (/character_abilities|schema cache|does not exist/i.test(error.message)) return [];
      throw error;
    }
    return data ?? [];
  },
};

function imgFingerprint(img: string | undefined): string {
  if (!img) return "0";
  return `${img.length}:${img.slice(0, 24)}:${img.slice(-24)}`;
}

/** What the Codex merges at boot: any change here means the frame should refresh automatically. */
function bootSignature(f: CodexFeed): string {
  const parts: string[] = [];
  for (const c of f.characters)
    parts.push(
      `${c.name}|${c.codex ?? ""}|${c.realName ?? ""}|${c.bloodline ?? ""}|${c.aliases.join(",")}|${c.desc ?? ""}|${c.title ?? ""}|${c.text ?? ""}|${c.status ?? ""}|${c.tier?.label ?? ""}|${imgFingerprint(c.image)}|${(c.abilities ?? []).join(",")}|${(c.locked ?? []).join(",")}`,
    );
  for (const ev of f.events ?? [])
    parts.push(`ev|${ev.title}|${ev.era ?? ""}|${ev.series ?? ""}|${ev.desc ?? ""}`);
  for (const a of f.abilities)
    parts.push(
      `${a.name}|${a.tier ?? ""}|${a.color ?? ""}|${a.desc ?? ""}|${a.holders.join(",")}|${a.group ?? ""}|${a.branch ?? ""}|${a.sector ?? ""}|${a.sub ?? ""}|${a.emblem ?? ""}|${a.sorted ? 1 : 0}`,
    );
  for (const hk of f.hiddenAbilities ?? []) parts.push(`hab|${hk}`);
  for (const s of f.series)
    parts.push(
      `${s.title}|${s.desc ?? ""}|${s.seasons.join(",")}|${(s.members ?? []).join(",")}|${JSON.stringify(s.seasonMembers ?? {})}|${JSON.stringify(s.seasonExcluded ?? {})}`,
    );
  for (const g of f.groups ?? [])
    parts.push(
      `g|${g.name}|${g.kind}|${(g.aka ?? []).join(",")}|${g.desc ?? ""}|${g.status ?? ""}|${g.members.join(",")}|${(g.named ?? []).join(",")}|${(g.locked ?? []).join(",")}`,
    );
  for (const b of f.bonds ?? []) parts.push(`b|${b.a}|${b.rel}|${b.b}|${b.label ?? ""}`);
  for (const p of f.atlas?.pins ?? [])
    parts.push(`pin|${p.id}|${p.name}|${p.era ?? ""}|${p.report ?? ""}`);
  for (const [n, rk] of Object.entries(f.ranks ?? {}))
    parts.push(`rk|${n}|${JSON.stringify(rk.base)}|${JSON.stringify(rk.seasons)}`);
  for (const t of f.ties ?? []) parts.push(`tie|${t.a}|${t.c}|${t.s}|${t.n ?? ""}|${t.l}`);
  if (f.chains) parts.push(`ch|${JSON.stringify(f.chains)}`);
  if (f.masked) parts.push(`mk|${JSON.stringify(f.masked)}`);
  if (f.seal) parts.push(`sl|${f.seal.at ?? ""}|${f.seal.applies ? 1 : 0}`);
  let h = 5381;
  const str = parts.join("\n");
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return `${parts.length}:${h}`;
}

/** Structural signature (cast, events, series, groups, bonds, new/moved/hidden abilities): requires a clean frame reload. */
function structuralSignature(f: CodexFeed): string {
  const parts: string[] = [];
  for (const c of f.characters)
    parts.push(
      `${c.name}|${c.codex ?? ""}|${c.realName ?? ""}|${c.bloodline ?? ""}|${c.title ?? ""}|${c.text ?? ""}|${c.status ?? ""}|${imgFingerprint(c.image)}|${(c.abilities ?? []).join(",")}|${(c.locked ?? []).join(",")}`,
    );
  for (const ev of f.events ?? [])
    parts.push(`ev|${ev.title}|${ev.era ?? ""}|${ev.series ?? ""}|${ev.desc ?? ""}`);
  for (const a of f.abilities)
    parts.push(
      `ab|${a.name}|${a.holders.join(",")}|${a.branch ?? ""}|${a.sector ?? ""}|${a.sub ?? ""}|${a.emblem ?? ""}|${a.sorted ? 1 : 0}`,
    );
  for (const hk of f.hiddenAbilities ?? []) parts.push(`hab|${hk}`);
  for (const s of f.series)
    parts.push(
      `sr|${s.title}|${s.desc ?? ""}|${s.seasons.join(",")}|${(s.members ?? []).join(",")}|${JSON.stringify(s.seasonMembers ?? {})}|${JSON.stringify(s.seasonExcluded ?? {})}`,
    );
  for (const g of f.groups ?? [])
    parts.push(
      `g|${g.name}|${g.kind}|${(g.aka ?? []).join(",")}|${g.desc ?? ""}|${g.status ?? ""}|${g.members.join(",")}|${(g.named ?? []).join(",")}|${(g.locked ?? []).join(",")}`,
    );
  for (const b of f.bonds ?? []) parts.push(`b|${b.a}|${b.rel}|${b.b}|${b.label ?? ""}`);
  if (f.masked) parts.push(`mk|${JSON.stringify(f.masked)}`);
  if (f.seal) parts.push(`sl|${f.seal.at ?? ""}|${f.seal.applies ? 1 : 0}`);
  let h = 5381;
  const str = parts.join("\n");
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return `${parts.length}:${h}`;
}

const LAST_TAB_KEY = "scu-codex-last-path";

/** Full text of cards whose description staff locked (summary rows leave descriptions out). */
const lockedTextQuery = {
  queryKey: ["entities", "codex-locked-text"],
  staleTime: 60_000,
  refetchOnWindowFocus: false,
  queryFn: async (): Promise<Record<string, string>> => {
    const { data, error } = await supabase
      .from("entities")
      .select("id,description")
      .eq("kind", "character")
      .contains("locked_fields", ["description"]);
    if (error) return {};
    const out: Record<string, string> = {};
    for (const r of data ?? []) out[r.id] = r.description ?? "";
    return out;
  },
};

const groupTextQuery = {
  queryKey: ["entities", "codex-group-text"],
  staleTime: 60_000,
  refetchOnWindowFocus: false,
  queryFn: async (): Promise<Record<string, string>> => {
    const { data, error } = await supabase
      .from("entities")
      .select("id,description")
      .in("kind", GROUP_KINDS as Entity["kind"][]);
    if (error) return {};
    const out: Record<string, string> = {};
    for (const r of data ?? []) out[r.id] = r.description ?? "";
    return out;
  },
};

function useCodexFeed(enabled: boolean): { feed: CodexFeed | null; settled: boolean } {
  const staff = useIsStaff();
  const { mode } = useUiMode();
  const ents = useQuery({ ...entitiesQuery(["character"]), enabled });
  const ser = useQuery({ ...seriesQuery, enabled });
  const serMem = useQuery({ ...allSeriesMembershipsQuery, enabled });
  const rel = useQuery({ ...entityRelationsQuery, enabled });
  const grp = useQuery({ ...entitiesQuery(GROUP_KINDS), enabled });
  const grpText = useQuery({ ...groupTextQuery, enabled });
  const mem = useQuery({ ...membershipsQuery, enabled });
  const rk = useQuery({ ...abilityRanksQuery, enabled });
  const tl = useQuery({ ...timelineQuery, enabled });
  const eds = useQuery({ ...codexEditsQuery, enabled });
  const lockedText = useQuery({ ...lockedTextQuery, enabled });
  const mapPins = useQuery({ ...mapLocationsQuery, enabled });
  const maskChars = useSpoilerMask("characters");
  const maskAbil = useSpoilerMask("abilities");
  const maskArch = useSpoilerMask("archive");
  const maskSeries = useSpoilerMask("series");
  const sealAt = useSpoilerSettings().seal;
  const lineagesQ = useQuery({ ...abilityLineagesQuery, enabled });
  const charColorsQ = useQuery({ ...characterAbilityColorsQuery, enabled });
  const hubAbilities = useAllHubAbilities();
  // Admin-saved upgrade chains, else the defaults (same rule as useAbilityLineages).
  const lineages = lineagesQ.data ?? FX_LINEAGES;
  const feed = useMemo(() => {
    if (!enabled) return null;
    const abilities = hubAbilities.map((a) => ({
      key: a.key,
      label: a.label,
      tier: a.tier,
      color: a.color,
      description: a.description,
      group: a.group,
    }));
    const texts = lockedText.data ?? {};
    const gTexts = grpText.data ?? {};
    const built = buildCodexFeed({
      entities: (ents.data ?? []).map((e) =>
        e.id in texts ? { ...e, description: texts[e.id] ?? "" } : e,
      ),
      events: archiveOnlyEvents(tl.data ?? [], eds.data ?? null),
      edits: eds.data ?? null,
      series: ser.data ?? [],
      seriesMembers: serMem.data ?? [],
      chains: lineages,
      charAbilityColors: charColorsQ.data ?? {},
      relations: rel.data ?? [],
      groups: (grp.data ?? []).map((g) =>
        g.id in gTexts && !g.description ? { ...g, description: gTexts[g.id] ?? "" } : g,
      ),
      memberships: mem.data ?? [],
      abilityRows: rk.data ?? [],
      masked: {
        characters: maskChars,
        abilities: maskAbil,
        archive: maskArch,
        series: maskSeries,
      },
      abilities,
      staff,
      seal: { at: sealAt, applies: !staff },
      mode,
      modes: VISUAL_UI_MODES.map((m) => ({
        id: m.id,
        label: m.label,
        desc: m.desc,
        signature: !!m.signature,
      })),
    });
    const pins = maskArch
      ? []
      : (mapPins.data ?? []).map((p) => ({
          id: p.id,
          name: p.name,
          era: p.era || undefined,
          faction: p.faction || undefined,
          report: p.report || undefined,
          battles: p.battles || undefined,
          sentinels: parseSentinels(p.sentinels),
          posX: p.pos_x,
          posY: p.pos_y,
        }));
    return { ...built, atlas: { ...CODEX_ATLAS, pins } };
  }, [
    enabled,
    ents.data,
    ser.data,
    serMem.data,
    rel.data,
    grp.data,
    grpText.data,
    mem.data,
    rk.data,
    tl.data,
    eds.data,
    lockedText.data,
    mapPins.data,
    hubAbilities,
    maskChars,
    maskAbil,
    maskArch,
    maskSeries,
    sealAt,
    lineages,
    charColorsQ.data,
    staff,
    mode,
  ]);
  const settled =
    !enabled || ((!ents.isPending || ents.isError) && (!ser.isPending || ser.isError));
  return { feed, settled };
}

export function CodexStage() {
  const { mode, setMode } = useUiMode();
  const themeCtx = useOptionalThemeContext();
  const auth = useOptionalAuth();
  const { pathname } = useLocation();
  const router = useRouter();
  const { motionActive } = useAppMotion();
  const layoutMode = useLayoutMode();
  const enabled = mode === "codex" && !!auth?.user;
  const tab = codexTabForPath(pathname);
  const visible = enabled && tab !== null;
  const { feed, settled } = useCodexFeed(enabled);
  const isAdmin = useIsAdmin();
  const isStaff = useIsStaff();
  const cardsQ = useQuery({ ...codexCardsQuery, enabled });
  const cards = cardsQ.data;
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [mounted, setMounted] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [bootTab, setBootTab] = useState("home");
  const [frameKey, setFrameKey] = useState(0);
  /** What the frame merged at boot; more archive data later triggers an automatic sync. */
  const bootSig = useRef<string | null>(null);
  const structSig = useRef<string | null>(null);
  /** Shared Codex edits the frame booted with; another staff member's save syncs automatically. */
  const bootEdits = useRef<string | null>(null);
  const pathRef = useRef(pathname);
  pathRef.current = pathname;
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const feedRef = useRef<CodexFeed | null>(feed);
  feedRef.current = feed;
  const reloadFrame = useCallback((nextFeed?: CodexFeed | null) => {
    let hashTab = tabRef.current ?? "home";
    try {
      const h = frameRef.current?.contentWindow?.location.hash ?? "";
      const m = /^#\/(\w+)/.exec(h);
      if (m?.[1]) hashTab = m[1];
    } catch {
      /* same-origin frame; ignore if unavailable */
    }
    const f = nextFeed ?? feedRef.current ?? window.__SCU_CODEX_FEED__;
    if (f) window.__SCU_CODEX_FEED__ = f;
    bootSig.current = f ? bootSignature(f) : "";
    structSig.current = f ? structuralSignature(f) : "";
    bootEdits.current = JSON.stringify(f?.edits ?? null);
    setLoaded(false);
    setBootTab(hashTab);
    setFrameKey((k) => k + 1);
  }, []);

  // Remember the last Codex page so "Back to Codex" returns to it.
  useEffect(() => {
    if (!visible) return;
    try {
      sessionStorage.setItem(LAST_TAB_KEY, pathname);
    } catch {
      /* storage optional */
    }
  }, [visible, pathname]);

  const switchMode = useCallback(
    (next: string) => {
      const id = next as VisualUiMode;
      if (!VISUAL_UI_MODES.some((m) => m.id === id)) return;
      if (themeCtx) themeCtx.setPrimarySystem(id as PrimarySystem);
      else setMode(id);
    },
    [themeCtx, setMode],
  );

  // Publish feed + host before the frame boots; the Codex reads them synchronously.
  useEffect(() => {
    if (!enabled || !feed) return;
    window.__SCU_CODEX_FEED__ = feed;
    const win = frameRef.current?.contentWindow as CodexFrameWindow | null | undefined;
    try {
      win?.__codexFeedUpdate?.(feed);
    } catch {
      /* frame not ready */
    }
  }, [enabled, feed]);

  const qc = useQueryClient();
  const norm = (t: string) =>
    t
      .toLowerCase()
      .replace(/^the\s+/, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const ensureSeriesRow = useCallback(
    async (title: string): Promise<Series | null> => {
      const cleanTitle = title.trim().slice(0, 120);
      if (!cleanTitle) return null;
      const list = qc.getQueryData<Series[]>(seriesQuery.queryKey) ?? [];
      const found = list.find((x) => norm(x.title) === norm(cleanTitle));
      if (found) return found;
      const { data: existing } = await supabase.from("series").select("*").limit(200);
      const dbHit = ((existing ?? []) as Series[]).find((x) => norm(x.title) === norm(cleanTitle));
      if (dbHit) return dbHit;
      const { data: created, error } = await supabase
        .from("series")
        .insert({ title: cleanTitle, description: "", season_count: 1, season_names: [] })
        .select("*")
        .single();
      if (error || !created) return null;
      return created as Series;
    },
    [qc],
  );
  const syncSeasonTitles = useCallback(
    async (
      seriesTitle: string,
      seasons: Array<{ n: number; name: string }>,
    ): Promise<SyncResult> => {
      try {
        const sr = await ensureSeriesRow(seriesTitle);
        if (!sr) return { ok: false, changed: false, message: "Only staff can add series." };
        const titles = planSeasonTitles(seriesSeasonNames(sr), seasons);
        if (!titles) return { ok: true, changed: false, message: "" };
        await saveSeasonTitles({ data: { seriesId: sr.id, titles } });
        await invalidateArchive(qc);
        broadcastSync("entities");
        return {
          ok: true,
          changed: true,
          message: "Season titles saved to the archive for every style.",
        };
      } catch (e) {
        return {
          ok: false,
          changed: false,
          message: e instanceof Error ? e.message : "Could not save to the archive.",
        };
      }
    },
    [qc, ensureSeriesRow],
  );
  const syncCharacter = useCallback(
    async (
      codexName: string,
      edit: { title?: string; abil?: string; real?: string; blood?: string },
    ): Promise<SyncResult> => {
      const cleanName = codexName.trim().slice(0, 120);
      if (!cleanName) return { ok: true, changed: false, message: "" };
      const people = qc.getQueryData<Entity[]>(entitiesQuery(["character"]).queryKey) ?? [];
      const card = people.find(
        (e) => e.name === cleanName || codexCastName(e.name, e.alias ?? null) === cleanName,
      );
      if (!card) {
        try {
          const stats: Record<string, string> = {};
          if (edit.real?.trim()) stats["real_name"] = edit.real.trim().slice(0, 200);
          if (edit.blood?.trim()) stats["bloodline"] = edit.blood.trim().slice(0, 400);
          const { error } = await supabase.from("entities").insert({
            kind: "character",
            name: cleanName,
            alias: edit.title?.trim().slice(0, 400) || null,
            description: edit.abil?.trim().slice(0, 8000) ?? "",
            stats,
            locked_fields: Object.keys(stats).length
              ? ["alias", "description", "stats"]
              : ["alias", "description"],
          });
          if (error) throw error;
          await invalidateArchive(qc);
          broadcastSync("entities");
          return {
            ok: true,
            changed: true,
            message: `${cleanName} added to the archive for every style.`,
          };
        } catch {
          return { ok: false, changed: false, message: "Only staff can add archive cards." };
        }
      }
      let cardId = card.id;
      try {
        cardId = await ensureArchiveCard(card.id);
      } catch {
        return { ok: false, changed: false, message: "Only staff can change archive cards." };
      }
      const { data: fresh, error: readError } = await supabase
        .from("entities")
        .select("id, alias, description, stats, locked_fields")
        .eq("id", cardId)
        .single();
      if (readError || !fresh)
        return { ok: false, changed: false, message: "Could not read the archive card." };
      const patch = planCharacterPatch(fresh, edit);
      if (!patch) return { ok: true, changed: false, message: "" };
      const { error } = await supabase
        .from("entities")
        .update(patch as never)
        .eq("id", cardId);
      if (error)
        return { ok: false, changed: false, message: "Only staff can change archive cards." };
      await invalidateArchive(qc);
      broadcastSync("entities");
      return {
        ok: true,
        changed: true,
        message: `${card.name} saved to the archive for every style.`,
      };
    },
    [qc],
  );

  /** The Codex edit layer that this client saved last (so its own save never asks to refresh). */
  const ownEdits = useRef<string | null>(null);
  const syncCodexEdits = useCallback(
    async (edits: unknown): Promise<SyncResult> => {
      if (!isAdmin) {
        return {
          ok: false,
          changed: false,
          message: "Only admins can save shared Codex story edits.",
        };
      }
      try {
        const stored = await saveCodexEdits(edits);
        ownEdits.current = JSON.stringify(stored);
        qc.setQueryData(codexEditsQuery.queryKey, stored);
        await invalidateArchive(qc);
        broadcastSync("settings");
        return { ok: true, changed: true, message: "Codex edits saved for every style." };
      } catch (e) {
        return {
          ok: false,
          changed: false,
          message: e instanceof Error ? e.message : "Only admins can save Codex edits.",
        };
      }
    },
    [isAdmin, qc],
  );
  const findCard = useCallback(
    (codexName: string) => {
      const people = qc.getQueryData<Entity[]>(entitiesQuery(["character"]).queryKey) ?? [];
      return people.find(
        (e) => e.name === codexName || codexCastName(e.name, e.alias ?? null) === codexName,
      );
    },
    [qc],
  );
  const syncStatus = useCallback(
    async (codexName: string, status: "alive" | "dead" | "returned"): Promise<SyncResult> => {
      const card = findCard(codexName);
      if (!card) return { ok: true, changed: false, message: "" };
      const next = status === "dead" ? "Dead" : "Alive";
      try {
        const id = await ensureArchiveCard(card.id);
        const { data: fresh, error: readError } = await supabase
          .from("entities")
          .select("status, locked_fields")
          .eq("id", id)
          .single();
        if (readError || !fresh) throw readError ?? new Error("Could not read the archive card.");
        if (fresh.status === next) return { ok: true, changed: false, message: "" };
        const { error } = await supabase
          .from("entities")
          .update({
            status: next,
            locked_fields: [...new Set([...(fresh.locked_fields ?? []), "status"])],
          })
          .eq("id", id);
        if (error) throw error;
        await invalidateArchive(qc);
        broadcastSync("entities");
        return { ok: true, changed: true, message: `${card.name} is now ${next} in every style.` };
      } catch {
        return { ok: false, changed: false, message: "Only staff can change archive cards." };
      }
    },
    [qc, findCard],
  );
  const archiveSeriesFor = useCallback(
    (title: string) => {
      const list = qc.getQueryData<Series[]>(seriesQuery.queryKey) ?? [];
      return list.find((x) => norm(x.title) === norm(title));
    },
    [qc],
  );
  const syncSeriesName = useCallback(
    async (oldTitle: string, newTitle: string): Promise<SyncResult> => {
      const sr = archiveSeriesFor(oldTitle);
      if (!sr || !newTitle.trim() || sr.title === newTitle.trim())
        return { ok: true, changed: false, message: "" };
      try {
        await renameArchiveSeries(sr.id, newTitle);
        await invalidateArchive(qc);
        broadcastSync("entities");
        return {
          ok: true,
          changed: true,
          message: `Renamed to ${newTitle.trim()} in every style.`,
        };
      } catch (e) {
        return {
          ok: false,
          changed: false,
          message: e instanceof Error ? e.message : "Could not rename the series.",
        };
      }
    },
    [qc, archiveSeriesFor],
  );
  const syncSeriesMember = useCallback(
    async (
      seriesTitle: string,
      codexName: string,
      on: boolean,
      season?: number | null,
    ): Promise<SyncResult> => {
      try {
        const sr = await ensureSeriesRow(seriesTitle);
        if (!sr) return { ok: false, changed: false, message: "Only staff can add series." };
        const cleanName = codexName.trim().slice(0, 120);
        if (!cleanName) return { ok: true, changed: false, message: "" };
        const card = findCard(cleanName);
        let id: string;
        let displayName = cleanName;
        if (card) {
          id = await ensureArchiveCard(card.id);
          displayName = card.name;
        } else {
          if (!on) return { ok: true, changed: false, message: "" };
          const { data: created, error } = await supabase
            .from("entities")
            .insert({ kind: "character", name: cleanName, description: "" })
            .select("id")
            .single();
          if (error || !created) throw error ?? new Error("Only staff can add archive cards.");
          id = created.id;
        }
        const isSeason = season != null && Number.isInteger(season) && season > 0;
        let changed = false;
        if (isSeason) {
          const { data: fresh, error: readErr } = await supabase
            .from("entities")
            .select("stats, locked_fields")
            .eq("id", id)
            .single();
          if (readErr || !fresh) throw readErr ?? new Error("Could not read archive card.");
          const dKey = `${sr.id}:${season}`;
          const statsObj =
            fresh.stats && typeof fresh.stats === "object" && !Array.isArray(fresh.stats)
              ? ({ ...(fresh.stats as Record<string, unknown>) } as Record<string, unknown>)
              : {};
          const dossierObj =
            statsObj["dossier"] &&
            typeof statsObj["dossier"] === "object" &&
            !Array.isArray(statsObj["dossier"])
              ? ({ ...(statsObj["dossier"] as Record<string, unknown>) } as Record<string, unknown>)
              : {};
          const prevEntry =
            dossierObj[dKey] &&
            typeof dossierObj[dKey] === "object" &&
            !Array.isArray(dossierObj[dKey])
              ? ({ ...(dossierObj[dKey] as Record<string, unknown>) } as Record<string, unknown>)
              : {};
          if (prevEntry["roster"] !== on) {
            dossierObj[dKey] = { ...prevEntry, roster: on };
            statsObj["dossier"] = dossierObj;
            const { error: upErr } = await supabase
              .from("entities")
              .update({
                stats: statsObj as never,
                locked_fields: [...new Set([...(fresh.locked_fields ?? []), "stats"])],
              })
              .eq("id", id);
            if (upErr) throw upErr;
            changed = true;
          }
          if (on) {
            const scChanged = await setArchiveSeriesMember(sr.id, id, true);
            if (scChanged) changed = true;
          }
        } else {
          changed = await setArchiveSeriesMember(sr.id, id, on);
          if (!on) {
            const { data: fresh, error: readErr } = await supabase
              .from("entities")
              .select("stats, locked_fields")
              .eq("id", id)
              .single();
            if (!readErr && fresh) {
              const prefix = `${sr.id}:`;
              const statsObj =
                fresh.stats && typeof fresh.stats === "object" && !Array.isArray(fresh.stats)
                  ? ({ ...(fresh.stats as Record<string, unknown>) } as Record<string, unknown>)
                  : {};
              const dossierObj =
                statsObj["dossier"] &&
                typeof statsObj["dossier"] === "object" &&
                !Array.isArray(statsObj["dossier"])
                  ? ({ ...(statsObj["dossier"] as Record<string, unknown>) } as Record<
                      string,
                      unknown
                    >)
                  : {};
              let dChanged = false;
              for (const k of Object.keys(dossierObj)) {
                if (!k.startsWith(prefix)) continue;
                const entry =
                  dossierObj[k] &&
                  typeof dossierObj[k] === "object" &&
                  !Array.isArray(dossierObj[k])
                    ? ({ ...(dossierObj[k] as Record<string, unknown>) } as Record<string, unknown>)
                    : null;
                if (entry && entry["roster"] === true) {
                  dossierObj[k] = { ...entry, roster: false };
                  dChanged = true;
                }
              }
              if (dChanged) {
                statsObj["dossier"] = dossierObj;
                const { error: upErr } = await supabase
                  .from("entities")
                  .update({
                    stats: statsObj as never,
                    locked_fields: [...new Set([...(fresh.locked_fields ?? []), "stats"])],
                  })
                  .eq("id", id);
                if (upErr) throw upErr;
                changed = true;
              }
            }
          }
        }
        if (changed) {
          await invalidateArchive(qc);
          broadcastSync("entities");
        }
        const where = isSeason ? `${sr.title} · Season ${season}` : sr.title;
        return {
          ok: true,
          changed,
          message: `${displayName} ${on ? "added to" : "removed from"} ${where} in every style.`,
        };
      } catch (e) {
        return {
          ok: false,
          changed: false,
          message: e instanceof Error ? e.message : "Only staff can change series members.",
        };
      }
    },
    [qc, ensureSeriesRow, findCard],
  );
  const addCharacter = useCallback(
    async (row: {
      name: string;
      real?: string;
      title?: string;
      blood?: string;
      abil?: string;
    }): Promise<SyncResult> => {
      const name = (row.name ?? "").trim().slice(0, 120);
      if (!name) return { ok: true, changed: false, message: "" };
      const have = findCard(name);
      if (have && !isCanonOnlyId(have.id)) return { ok: true, changed: false, message: "" };
      try {
        if (have) await ensureArchiveCard(have.id);
        else {
          const stats: Record<string, string> = {};
          if (row.real?.trim()) stats["real_name"] = row.real.trim().slice(0, 200);
          if (row.blood?.trim()) stats["bloodline"] = row.blood.trim().slice(0, 400);
          const { error } = await supabase.from("entities").insert({
            kind: "character",
            name,
            alias: row.title?.trim().slice(0, 400) || null,
            description: row.abil?.trim().slice(0, 8000) ?? "",
            stats,
            locked_fields: ["alias", "description"],
          });
          if (error) throw error;
        }
        await invalidateArchive(qc);
        broadcastSync("entities");
        return {
          ok: true,
          changed: true,
          message: `${name} added to the archive for every style.`,
        };
      } catch (e) {
        return {
          ok: false,
          changed: false,
          message: e instanceof Error ? e.message : "Could not add the character to the archive.",
        };
      }
    },
    [qc, findCard],
  );

  const saveOrg = useCallback(
    async (
      rec: { name: string; kind: string; aka?: string[]; desc?: string },
      prevName?: string,
    ): Promise<SyncResult> => {
      const name = (rec.name ?? "").trim().slice(0, 120);
      if (!name) return { ok: true, changed: false, message: "" };
      const kind = codexOrgKindToEntityKind(rec.kind);
      const alias = (rec.aka ?? [])
        .map((s) => s.trim())
        .filter((s) => s && s.toLowerCase() !== name.toLowerCase())
        .join(" · ");
      const desc = (rec.desc ?? "").trim().slice(0, 8000);
      const wantNames = [prevName, name, ...(rec.aka ?? [])]
        .filter((s): s is string => !!s && !!s.trim())
        .map((s) => norm(s));
      try {
        const { data: existing, error: readErr } = await supabase
          .from("entities")
          .select("id,name,alias,kind,description,locked_fields")
          .in("kind", GROUP_KINDS as Entity["kind"][]);
        if (readErr) throw readErr;
        const splitAliases = (s: string | null | undefined) =>
          (s ?? "")
            .split(/\s*[·,/]\s*/)
            .map((a) => a.trim())
            .filter(Boolean);
        const hit = (existing ?? []).find((e) => {
          const cands = [e.name, ...splitAliases(e.alias)].map((c) => norm(c));
          return wantNames.some((w) => cands.includes(w));
        });
        if (hit) {
          const locks = new Set(hit.locked_fields ?? []);
          const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
          let changed = false;
          const renamed = hit.name !== name;
          if (renamed) {
            patch["name"] = name;
            locks.add("name");
            changed = true;
          }
          if (hit.kind !== kind) {
            patch["kind"] = kind;
            changed = true;
          }
          const aliasPool = [...(rec.aka ?? []), ...splitAliases(hit.alias)];
          if (renamed) aliasPool.push(hit.name);
          const seenAlias = new Set<string>();
          const mergedAlias = aliasPool
            .map((s) => s.trim())
            .filter((s) => {
              const k = norm(s);
              if (!s || !k || k === norm(name) || seenAlias.has(k)) return false;
              seenAlias.add(k);
              return true;
            })
            .join(" · ");
          if (mergedAlias && mergedAlias !== (hit.alias ?? "")) {
            patch["alias"] = mergedAlias;
            locks.add("alias");
            changed = true;
          }
          if (desc && desc !== (hit.description ?? "")) {
            patch["description"] = desc;
            locks.add("description");
            changed = true;
          }
          if (!changed) return { ok: true, changed: false, message: "" };
          patch["locked_fields"] = [...locks];
          const { error } = await supabase
            .from("entities")
            .update(patch as never)
            .eq("id", hit.id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from("entities").insert({
            kind,
            name,
            alias: alias || null,
            description: desc,
            status: "Active",
            locked_fields: ["name", ...(alias ? ["alias"] : []), ...(desc ? ["description"] : [])],
          });
          if (error) throw error;
        }
        await invalidateArchive(qc);
        broadcastSync("entities");
        return {
          ok: true,
          changed: true,
          message: `${name} saved for every style.`,
        };
      } catch (e) {
        return {
          ok: false,
          changed: false,
          message: e instanceof Error ? e.message : "Only staff can change organizations.",
        };
      }
    },
    [qc],
  );

  const saveCards = useCallback(
    async (next: CodexCards): Promise<SyncResult & { cards?: CodexCards }> => {
      if (!isAdmin)
        return { ok: false, changed: false, message: "Only admins can change card looks." };
      try {
        const previous = qc.getQueryData(codexCardsQuery.queryKey) as CodexCards | undefined;
        const stored = await saveCodexCards(next);
        qc.setQueryData(codexCardsQuery.queryKey, stored);
        await invalidateArchive(qc);
        if (previous) {
          // the frame repaints from the cards query, so restoring the query restores the cards
          toastWithUndo(
            "Card look saved for everyone",
            async () => {
              const back = await saveCodexCards(previous);
              qc.setQueryData(codexCardsQuery.queryKey, back);
              await invalidateArchive(qc);
            },
            { undone: "Card look restored" },
          );
        }
        return { ok: true, changed: true, message: "Card look saved for everyone.", cards: stored };
      } catch (e) {
        return {
          ok: false,
          changed: false,
          message: e instanceof Error ? e.message : "Could not save the card look.",
        };
      }
    },
    [isAdmin, qc],
  );

  const saveCharAbilityColor = useCallback(
    async (
      charName: string,
      abilityName: string,
      color: CharacterAbilityColor | null,
    ): Promise<SyncResult> => {
      if (!isAdmin) {
        return { ok: false, changed: false, message: "Only admins can change ability colors." };
      }
      if (!charName.trim() || !abilityName.trim()) {
        return { ok: false, changed: false, message: "Missing character or ability name." };
      }
      try {
        const previous =
          (qc.getQueryData(characterAbilityColorsQuery.queryKey) as
            CharacterAbilityColorsMap | undefined) ?? {};
        const nextMap = applyCharacterAbilityColorPatch(previous, [
          { charName, abilityKey: abilityName, color },
        ]);
        qc.setQueryData(characterAbilityColorsQuery.queryKey, nextMap);
        const res = await saveCharacterAbilityColors(nextMap);
        if (!res.ok) {
          qc.setQueryData(characterAbilityColorsQuery.queryKey, previous);
          return {
            ok: false,
            changed: false,
            message: res.error || "Could not save ability color.",
          };
        }
        qc.setQueryData(characterAbilityColorsQuery.queryKey, res.value);
        await invalidateArchive(qc);
        return {
          ok: true,
          changed: true,
          message: color
            ? `Saved custom color for ${charName}'s ${abilityName}.`
            : `Reset ${charName}'s ${abilityName} color to default.`,
        };
      } catch (e) {
        return {
          ok: false,
          changed: false,
          message: e instanceof Error ? e.message : "Could not save ability color.",
        };
      }
    },
    [isAdmin, qc],
  );

  const saveAbilityRank = useCallback(
    async (codexName: string, ability: string, rank: number): Promise<SyncResult> => {
      if (!isAdmin) return { ok: false, changed: false, message: "Only admins can change ranks." };
      const people = qc.getQueryData<Entity[]>(entitiesQuery(["character"]).queryKey) ?? [];
      const card = people.find(
        (e) => e.name === codexName || codexCastName(e.name, e.alias ?? null) === codexName,
      );
      if (!card || isCanonOnlyId(card.id))
        return {
          ok: false,
          changed: false,
          message:
            "This character has no archive abilities yet. Assign them in the admin panel first.",
        };
      const norm = (x: string) =>
        x
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, " ")
          .trim();
      const want = norm(ability);
      const { data: rows, error: readError } = await supabase
        .from("character_abilities")
        .select("id, ability_key, level, series_id, season_number")
        .eq("entity_id", card.id);
      if (readError) return { ok: false, changed: false, message: "Could not read the ranks." };
      // Base rank only (no season): season ranks stay in the season dossier editor.
      const row = (rows ?? []).find(
        (r) =>
          !r.series_id &&
          r.season_number == null &&
          (norm(r.ability_key) === want || norm(abilityDef(r.ability_key).label) === want),
      );
      if (!row)
        return {
          ok: false,
          changed: false,
          message: `${ability} is not assigned to ${card.name} in the archive yet. Assign it in the admin panel first.`,
        };
      const level = clampDbAbilityLevel(rank);
      if (level === clampDbAbilityLevel(row.level))
        return { ok: true, changed: false, message: "" };
      const { error } = await supabase
        .from("character_abilities")
        .update({ level })
        .eq("id", row.id);
      if (error) return { ok: false, changed: false, message: error.message };
      await invalidateArchive(qc);
      broadcastSync("abilities");
      return { ok: true, changed: true, message: `${ability} rank saved for every style.` };
    },
    [isAdmin, qc],
  );

  const saveAbilityMeta = useCallback(
    async (
      abilityName: string,
      patch: {
        tier?: AbilityTier;
        color?: string;
        label?: string;
        description?: string;
        branch?: string;
        sector?: AbilitySector;
        sub?: string;
        emblem?: string;
        group?: AbilityGroup;
      },
    ): Promise<SyncResult> => {
      if (!isAdmin)
        return { ok: false, changed: false, message: "Only admins can change ability settings." };
      const cleanName = abilityName.trim();
      if (!cleanName) return { ok: false, changed: false, message: "Missing ability name." };
      try {
        const def = abilityDef(cleanName);
        const base = baseAbilityDef(def.key);
        const existing = getAbilityOverrides()[def.key] ?? {};
        const nextLabel = patch.label !== undefined ? patch.label.trim() : existing.label;
        const nextTier = patch.tier !== undefined ? patch.tier : existing.tier;
        const nextColor = patch.color !== undefined ? patch.color : existing.color;
        const nextDesc =
          patch.description !== undefined ? patch.description.trim() : existing.description;
        const nextBranch =
          patch.branch !== undefined ? patch.branch.trim() || undefined : existing.branch;
        const nextSector =
          patch.sector !== undefined
            ? patch.sector
            : patch.branch !== undefined && nextBranch
              ? sectorForBranchId(nextBranch)
              : existing.sector;
        const nextSub = patch.sub !== undefined ? patch.sub.trim() || undefined : existing.sub;
        const nextEmblem =
          patch.emblem !== undefined ? patch.emblem.trim() || undefined : existing.emblem;
        const nextGroup = patch.group !== undefined ? patch.group : existing.group;
        const override: AbilityOverride = {
          ...(nextLabel && nextLabel !== base.label ? { label: nextLabel } : {}),
          ...(nextTier && nextTier !== base.tier ? { tier: nextTier } : {}),
          ...(nextColor && nextColor !== base.color ? { color: nextColor } : {}),
          ...(nextDesc !== undefined && nextDesc !== (base.description ?? "")
            ? { description: nextDesc }
            : {}),
          ...(nextBranch ? { branch: nextBranch } : {}),
          ...(nextSector ? { sector: nextSector } : {}),
          ...(nextSub !== undefined ? { sub: nextSub } : {}),
          ...(nextEmblem ? { emblem: nextEmblem } : {}),
          ...(nextGroup && nextGroup !== base.group ? { group: nextGroup } : {}),
          ...(existing.hidden ? { hidden: true } : {}),
        };
        if (Object.keys(override).length === 0) removeAbilityOverride(def.key);
        else saveAbilityOverride(def.key, override);
        const all = getAbilityOverrides();
        const { error } = await supabase.from("app_settings").upsert({
          key: OVERRIDES_SETTINGS_KEY,
          value: all as unknown as NonNullable<Json>,
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        await invalidateArchive(qc);
        broadcastSync("abilities");
        return {
          ok: true,
          changed: true,
          message: `${cleanName} updated for every style.`,
        };
      } catch (e) {
        return {
          ok: false,
          changed: false,
          message: e instanceof Error ? e.message : "Could not save ability settings.",
        };
      }
    },
    [isAdmin, qc],
  );

  const persistAbilityRegistry = useCallback(
    async (customList: AbilityDef[], overrides: Record<string, AbilityOverride>) => {
      const now = new Date().toISOString();
      const { error: e1 } = await supabase.from("app_settings").upsert({
        key: CUSTOM_SETTINGS_KEY,
        value: customList as unknown as NonNullable<Json>,
        updated_at: now,
      });
      if (e1) throw e1;
      const { error: e2 } = await supabase.from("app_settings").upsert({
        key: OVERRIDES_SETTINGS_KEY,
        value: overrides as unknown as NonNullable<Json>,
        updated_at: now,
      });
      if (e2) throw e2;
    },
    [],
  );

  const abUndoStackRef = useRef<AbilityUndoPayload[]>([]);

  const pushAbUndoHost = useCallback((entry: AbilityUndoPayload) => {
    abUndoStackRef.current.push(entry);
    if (abUndoStackRef.current.length > 20) abUndoStackRef.current.shift();
    if (window.__SCU_CODEX_HOST__) {
      window.__SCU_CODEX_HOST__.abUndoStack = abUndoStackRef.current;
    }
  }, []);

  const removeAbUndoHost = useCallback((entry: AbilityUndoPayload) => {
    const idx = abUndoStackRef.current.findIndex(
      (x) => x.kind === entry.kind && x.key === entry.key && x.label === entry.label,
    );
    if (idx >= 0) abUndoStackRef.current.splice(idx, 1);
    if (window.__SCU_CODEX_HOST__) {
      window.__SCU_CODEX_HOST__.abUndoStack = abUndoStackRef.current;
    }
  }, []);

  const undoAbility = useCallback(
    async (payload: AbilityUndoPayload): Promise<SyncResult> => {
      if (!isAdmin)
        return { ok: false, changed: false, message: "Only admins can undo ability changes." };
      try {
        const key = normalizeAbilityKey(payload.key);
        if (payload.kind === "create") {
          removeCustomAbility(key);
          if (payload.hadOverride && payload.prevOverride) {
            saveAbilityOverride(key, payload.prevOverride);
          } else {
            removeAbilityOverride(key);
          }
          await persistAbilityRegistry(getCustomAbilities(), getAbilityOverrides());
          removeAbUndoHost(payload);
          await invalidateArchive(qc);
          broadcastSync("abilities");
          return {
            ok: true,
            changed: true,
            message: `Undid creation of ${payload.label} across all 5 UIs.`,
          };
        }
        if (payload.customDef) {
          saveCustomAbility(payload.customDef as unknown as AbilityDef);
        }
        if (payload.hadOverride && payload.prevOverride) {
          saveAbilityOverride(key, payload.prevOverride);
        } else {
          removeAbilityOverride(key);
        }
        await persistAbilityRegistry(getCustomAbilities(), getAbilityOverrides());
        if (payload.removedHolders.length) {
          const { error: insErr } = await supabase
            .from("character_abilities")
            .insert(payload.removedHolders);
          if (insErr && !/duplicate|unique/i.test(insErr.message)) {
            throw insErr;
          }
        }
        removeAbUndoHost(payload);
        await invalidateArchive(qc);
        broadcastSync("abilities");
        return {
          ok: true,
          changed: true,
          message: `Restored ${payload.label} across all 5 UIs.`,
        };
      } catch (e) {
        return {
          ok: false,
          changed: false,
          message: e instanceof Error ? e.message : "Could not undo ability action.",
        };
      }
    },
    [isAdmin, persistAbilityRegistry, qc, removeAbUndoHost],
  );

  const createAbility = useCallback(
    async (input: {
      label: string;
      tier?: AbilityTier;
      branch?: string;
      sector?: AbilitySector;
      sub?: string;
      color?: string;
      description?: string;
      emblem?: string;
    }): Promise<SyncResult & { undo?: AbilityUndoPayload }> => {
      if (!isAdmin)
        return { ok: false, changed: false, message: "Only admins can create abilities." };
      const label = (input.label ?? "").trim();
      if (!label) return { ok: false, changed: false, message: "Enter a name first." };
      const key = normalizeAbilityKey(label);
      if (!key) return { ok: false, changed: false, message: "Enter a valid name." };
      try {
        const allOv = getAbilityOverrides();
        const hadOverride = Object.prototype.hasOwnProperty.call(allOv, key);
        const prevOverride = hadOverride ? { ...allOv[key] } : null;
        const branch = input.branch?.trim() || undefined;
        const branchMeta = branch ? CODEX_BRANCH_OPTIONS.find((b) => b.id === branch) : undefined;
        const sector: AbilitySector =
          input.sector ?? (branch ? sectorForBranchId(branch) : "ability");
        const group: AbilityGroup =
          sector === "role"
            ? "role"
            : branch === "beast"
              ? "beast"
              : sector === "skill"
                ? "art"
                : branch &&
                    ["fire", "water", "earth", "air", "lightning", "light", "shadow"].includes(
                      branch,
                    )
                  ? "element"
                  : "power";
        const tier: AbilityTier =
          input.tier ?? (sector === "role" ? "Role" : sector === "skill" ? "Standard" : "Rare");
        const color = input.color?.trim() || branchMeta?.color || "#93B6FF";
        const description = input.description?.trim() || "";
        const sub = input.sub?.trim() || undefined;
        const emblem = input.emblem?.trim() || undefined;
        const customDef = {
          key,
          label,
          tier,
          group,
          color,
          ...(description ? { description } : {}),
          custom: true,
        } as unknown as AbilityDef;
        saveCustomAbility(customDef);
        const override: AbilityOverride = {
          ...(branch ? { branch } : {}),
          sector,
          ...(sub ? { sub } : {}),
          ...(color ? { color } : {}),
          ...(tier ? { tier } : {}),
          ...(description ? { description } : {}),
          ...(emblem ? { emblem } : {}),
        };
        saveAbilityOverride(key, override);
        await persistAbilityRegistry(getCustomAbilities(), getAbilityOverrides());
        await invalidateArchive(qc);
        broadcastSync("abilities");
        const undo: AbilityUndoPayload = { kind: "create", key, label, hadOverride, prevOverride };
        pushAbUndoHost(undo);
        toastWithUndo(
          `Created ${label} across all 5 UIs`,
          async () => {
            const r = await undoAbility(undo);
            if (!r.ok) throw new Error(r.message);
          },
          { undone: `Undid creation of ${label}` },
        );
        return {
          ok: true,
          changed: true,
          message: `Created ${label} across all 5 UIs.`,
          undo,
        };
      } catch (e) {
        return {
          ok: false,
          changed: false,
          message: e instanceof Error ? e.message : "Could not create ability.",
        };
      }
    },
    [isAdmin, persistAbilityRegistry, qc, pushAbUndoHost, undoAbility],
  );

  const deleteAbility = useCallback(
    async (abilityName: string): Promise<SyncResult & { undo?: AbilityUndoPayload }> => {
      if (!isAdmin)
        return { ok: false, changed: false, message: "Only admins can delete abilities." };
      const cleanName = abilityName.trim();
      if (!cleanName) return { ok: false, changed: false, message: "Missing ability name." };
      try {
        const def = abilityDef(cleanName);
        const key = normalizeAbilityKey(def.key || cleanName);
        const label = def.label || cleanName;
        const prevCustom = getCustomAbilities();
        const foundCustom = prevCustom.find((a) => normalizeAbilityKey(a.key) === key) ?? null;
        const customDefSnapshot: Record<string, unknown> | null = foundCustom
          ? {
              key: foundCustom.key,
              label: foundCustom.label,
              tier: foundCustom.tier,
              group: foundCustom.group,
              color: foundCustom.color,
              ...(foundCustom.description ? { description: foundCustom.description } : {}),
              custom: true,
            }
          : null;
        const allOv = getAbilityOverrides();
        const hadOverride = Object.prototype.hasOwnProperty.call(allOv, key);
        const prevOverride = hadOverride ? { ...allOv[key] } : null;

        // Snapshot and clean up character_abilities rows matching this ability.
        const { data: rows, error: readErr } = await supabase
          .from("character_abilities")
          .select("id, entity_id, ability_key, level, series_id, season_number");
        if (readErr) throw readErr;
        const want = norm(cleanName);
        const matched = (rows ?? []).filter(
          (r) =>
            normalizeAbilityKey(r.ability_key) === key ||
            norm(r.ability_key) === want ||
            norm(abilityDef(r.ability_key).label) === want,
        );
        const removedHolders: DeletedAbilityHolderRow[] = matched.map((r) => ({
          entity_id: r.entity_id,
          ability_key: r.ability_key,
          level: r.level,
          series_id: r.series_id,
          season_number: r.season_number,
        }));
        if (matched.length) {
          const { error: delErr } = await supabase
            .from("character_abilities")
            .delete()
            .in(
              "id",
              matched.map((r) => r.id),
            );
          if (delErr) throw delErr;
        }

        if (foundCustom) {
          setCustomAbilitiesCache(prevCustom.filter((a) => normalizeAbilityKey(a.key) !== key));
        }
        saveAbilityOverride(key, {
          ...(prevOverride ?? {}),
          hidden: true,
        });
        await persistAbilityRegistry(getCustomAbilities(), getAbilityOverrides());
        await invalidateArchive(qc);
        broadcastSync("abilities");
        const undo: AbilityUndoPayload = {
          kind: "delete",
          key,
          label,
          customDef: customDefSnapshot,
          hadOverride,
          prevOverride,
          removedHolders,
        };
        pushAbUndoHost(undo);
        toastWithUndo(
          `Deleted ${label} from all 5 UIs`,
          async () => {
            const r = await undoAbility(undo);
            if (!r.ok) throw new Error(r.message);
          },
          { undone: `Restored ${label}` },
        );
        return {
          ok: true,
          changed: true,
          message: `Deleted ${label} from all 5 UIs.`,
          undo,
        };
      } catch (e) {
        return {
          ok: false,
          changed: false,
          message: e instanceof Error ? e.message : "Could not delete ability.",
        };
      }
    },
    [isAdmin, persistAbilityRegistry, qc, pushAbUndoHost, undoAbility],
  );

  const toggleCharacterAbility = useCallback(
    async (abilityName: string, codexName: string, on: boolean): Promise<SyncResult> => {
      if (!isStaff)
        return { ok: false, changed: false, message: "Only staff can edit ability assignments." };
      const cleanAbility = abilityName.trim();
      const cleanName = codexName.trim();
      if (!cleanAbility || !cleanName) return { ok: true, changed: false, message: "" };
      try {
        const def = abilityDef(cleanAbility);
        const abKey = def.key || cleanAbility;
        const card = findCard(cleanName);
        if (!card) {
          return {
            ok: false,
            changed: false,
            message: `${cleanName} was not found in the archive.`,
          };
        }
        const entityId = await ensureArchiveCard(card.id);
        const { data: rows, error: readErr } = await supabase
          .from("character_abilities")
          .select("id, ability_key, series_id, season_number")
          .eq("entity_id", entityId)
          .is("series_id", null)
          .is("season_number", null);
        if (readErr) throw readErr;
        const want = norm(cleanAbility);
        const match = (rows ?? []).filter(
          (r) =>
            r.ability_key === abKey ||
            norm(r.ability_key) === want ||
            norm(abilityDef(r.ability_key).label) === want,
        );
        let changed = false;
        if (on) {
          if (!match.length) {
            const { error: insErr } = await supabase.from("character_abilities").insert({
              entity_id: entityId,
              ability_key: abKey,
              level: 1,
              series_id: null,
              season_number: null,
            });
            if (insErr) throw insErr;
            changed = true;
          }
        } else if (match.length) {
          const { error: delErr } = await supabase
            .from("character_abilities")
            .delete()
            .in(
              "id",
              match.map((r) => r.id),
            );
          if (delErr) throw delErr;
          changed = true;
        }
        if (changed) {
          await invalidateArchive(qc);
          broadcastSync("abilities");
          toast.success(
            `${card.name} ${on ? "granted" : "removed"} ${cleanAbility} in every style`,
          );
        }
        return {
          ok: true,
          changed,
          message: changed
            ? `${card.name} ${on ? "assigned" : "removed"} across all 5 UIs.`
            : "Already synced.",
        };
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Could not update assignment.";
        return { ok: false, changed: false, message: msg };
      }
    },
    [isStaff, qc, findCard],
  );

  const syncCanonHolders = useCallback(
    async (abilityName: string, codexNames: string[]): Promise<SyncResult> => {
      if (!isStaff)
        return { ok: false, changed: false, message: "Only staff can edit ability assignments." };
      const unique = [...new Set(codexNames.map((n) => n.trim()).filter(Boolean))];
      if (!unique.length) return { ok: true, changed: false, message: "No canon holders listed." };
      let changedCount = 0;
      let failMsg = "";
      for (const nm of unique) {
        const r = await toggleCharacterAbility(abilityName, nm, true);
        if (!r.ok && !failMsg) failMsg = r.message;
        if (r.changed) changedCount++;
      }
      if (failMsg && changedCount === 0) return { ok: false, changed: false, message: failMsg };
      return {
        ok: true,
        changed: changedCount > 0,
        message:
          changedCount > 0
            ? `Synced ${changedCount} canon holder${changedCount === 1 ? "" : "s"} across all 5 UIs.`
            : "All canon holders are already synced.",
      };
    },
    [isStaff, toggleCharacterAbility],
  );

  const editorCatalog = useMemo(() => buildCodexEditorCatalog(), []);
  const getCharacterRecord = useCallback(
    async (codexName: string) => {
      const people = qc.getQueryData<Entity[]>(entitiesQuery(["character"]).queryKey) ?? [];
      return loadCodexCharacterRecord(codexName, people);
    },
    [qc],
  );
  const saveCharacterFullCb = useCallback(
    async (codexName: string, patch: CodexCharacterFullPatch): Promise<SyncResult> => {
      const people = qc.getQueryData<Entity[]>(entitiesQuery(["character"]).queryKey) ?? [];
      const res = await saveCodexCharacterFull({
        codexName,
        patch,
        cachedPeople: people,
        isStaff,
        isAdmin,
      });
      if (res.ok && res.changed) {
        await invalidateArchive(qc);
        broadcastSync("entities");
      }
      return res;
    },
    [qc, isStaff, isAdmin],
  );
  const saveCharacterSeasonDossierCb = useCallback(
    async (
      codexName: string,
      dossierKey: string,
      entry: SeasonDossier | null,
    ): Promise<SyncResult> => {
      const people = qc.getQueryData<Entity[]>(entitiesQuery(["character"]).queryKey) ?? [];
      const res = await saveCodexSeasonDossier({
        codexName,
        dossierKey,
        entry,
        cachedPeople: people,
        isStaff,
      });
      if (res.ok && res.changed) {
        await invalidateArchive(qc);
        broadcastSync("entities");
      }
      return res;
    },
    [qc, isStaff],
  );
  const saveCharacterAbilityCb = useCallback(
    async (
      codexName: string,
      opts: {
        action: "add" | "remove" | "rank" | "reorder";
        abilityName?: string;
        rank?: number;
        seriesId?: string | null;
        seasonNumber?: number | null;
        orderedAbilities?: string[];
      },
    ): Promise<SyncResult> => {
      const people = qc.getQueryData<Entity[]>(entitiesQuery(["character"]).queryKey) ?? [];
      const res = await saveCodexCharacterAbility({
        codexName,
        ...opts,
        cachedPeople: people,
        isStaff,
      });
      if (res.ok && res.changed) {
        await invalidateArchive(qc);
        broadcastSync("abilities");
      }
      return res;
    },
    [qc, isStaff],
  );
  const saveCharacterBondCb = useCallback(
    async (
      codexName: string,
      opts: {
        action: "add" | "label" | "remove";
        relationId?: string;
        targetId?: string;
        choice?: string;
        label?: string;
      },
    ): Promise<SyncResult> => {
      const people = qc.getQueryData<Entity[]>(entitiesQuery(["character"]).queryKey) ?? [];
      const res = await saveCodexCharacterBond({
        codexName,
        ...opts,
        cachedPeople: people,
        isStaff,
        isAdmin,
      });
      if (res.ok && res.changed) {
        await invalidateArchive(qc);
        broadcastSync("entities");
      }
      return res;
    },
    [qc, isStaff, isAdmin],
  );
  const setCharacterOrgCb = useCallback(
    async (codexName: string, orgId: string, on: boolean): Promise<SyncResult> => {
      const people = qc.getQueryData<Entity[]>(entitiesQuery(["character"]).queryKey) ?? [];
      const res = await setCodexCharacterOrg({
        codexName,
        orgId,
        on,
        cachedPeople: people,
        isStaff,
      });
      if (res.ok && res.changed) {
        await invalidateArchive(qc);
        broadcastSync("entities");
      }
      return res;
    },
    [qc, isStaff],
  );
  const uploadCharacterModel3dCb = useCallback(
    (file: File, nameHint: string) => uploadCodexCharacterModel3d(file, nameHint, isStaff),
    [isStaff],
  );
  const deleteCharacterCb = useCallback(
    async (codexName: string): Promise<SyncResult> => {
      const people = qc.getQueryData<Entity[]>(entitiesQuery(["character"]).queryKey) ?? [];
      const res = await deleteCodexCharacter({
        codexName,
        cachedPeople: people,
        isAdmin,
      });
      if (res.ok && res.changed) {
        await invalidateArchive(qc);
        broadcastSync("entities");
      }
      return res;
    },
    [qc, isAdmin],
  );

  useEffect(() => {
    if (!enabled) return;
    window.__SCU_CODEX_HOST__ = {
      motion: motionActive,
      layout: layoutMode,
      setLayout: (next) => setLayoutMode(parseLayoutMode(next)),
      navigate: (path) => {
        const safe = safeCodexPath(path);
        if (safe) void router.navigate({ to: safe });
      },
      route: (path) => {
        const safe = safeCodexPath(path);
        if (safe && safe !== pathRef.current && codexTabForPath(safe)) {
          void router.navigate({ to: safe, replace: true });
        }
      },
      setMode: switchMode,
      ready: () => setLoaded(true),
      reload: () => reloadFrame(),
      saveSeasonTitles: syncSeasonTitles,
      saveCharacter: syncCharacter,
      saveCodexEdits: syncCodexEdits,
      renameSeries: syncSeriesName,
      setSeriesMember: syncSeriesMember,
      saveStatus: syncStatus,
      addCharacter,
      saveOrg,
      cards: cards ?? { chars: {}, abilities: {}, tiers: {} },
      admin: isAdmin,
      saveCards,
      saveCharAbilityColor,
      saveAbilityRank,
      abilityTiers: SHARED_ABILITY_TIERS,
      branchOptions: CODEX_BRANCH_OPTIONS,
      emblemOptions: EMBLEM_CATALOG,
      saveAbilityMeta,
      createAbility,
      deleteAbility,
      undoAbility,
      abUndoStack: abUndoStackRef.current,
      toggleCharacterAbility,
      syncCanonHolders,
      editorCatalog,
      getCharacterRecord,
      saveCharacterFull: saveCharacterFullCb,
      saveCharacterSeasonDossier: saveCharacterSeasonDossierCb,
      saveCharacterAbility: saveCharacterAbilityCb,
      saveCharacterBond: saveCharacterBondCb,
      setCharacterOrg: setCharacterOrgCb,
      uploadCharacterModel3d: uploadCharacterModel3dCb,
      deleteCharacter: deleteCharacterCb,
      staff: isStaff,
      assignAbility: (
        ability: string,
        opts?: { characterNames?: string[]; selectCanon?: boolean },
      ) => {
        if (!isStaff || typeof ability !== "string" || !ability.trim()) return false;
        openAbilityAssign({
          ability,
          characterNames: opts?.characterNames?.filter((n) => typeof n === "string" && n.trim()),
          selectCanon: opts?.selectCanon,
        });
        return true;
      },
      // Published Lovable addresses overlay an "Edit with Lovable" badge at the bottom right.
      // The editor preview (embedded, or an id-preview/preview host) has no badge, so the
      // dock stays at the bottom there instead of floating above an empty gap.
      badge:
        window.self === window.top &&
        /(^|\.)(lovable\.app|lovableproject\.com)$/.test(window.location.hostname) &&
        !/^(id-)?preview--/.test(window.location.hostname),
    };
  }, [
    enabled,
    motionActive,
    router,
    switchMode,
    reloadFrame,
    syncSeasonTitles,
    syncCharacter,
    syncCodexEdits,
    syncSeriesName,
    syncSeriesMember,
    syncStatus,
    addCharacter,
    saveOrg,
    cards,
    isAdmin,
    saveCards,
    saveCharAbilityColor,
    saveAbilityRank,
    saveAbilityMeta,
    createAbility,
    deleteAbility,
    undoAbility,
    toggleCharacterAbility,
    syncCanonHolders,
    editorCatalog,
    getCharacterRecord,
    saveCharacterFullCb,
    saveCharacterSeasonDossierCb,
    saveCharacterAbilityCb,
    saveCharacterBondCb,
    setCharacterOrgCb,
    uploadCharacterModel3dCb,
    deleteCharacterCb,
    isStaff,
    layoutMode,
  ]);
  // The Codex mirrors the layout mode (html[data-layout] and its settings control).
  useEffect(() => {
    if (!enabled) return;
    const win = frameRef.current?.contentWindow as
      (Window & { __codexLayoutUpdate?: (mode: string) => void }) | null | undefined;
    try {
      win?.__codexLayoutUpdate?.(layoutMode);
    } catch {
      /* frame not ready */
    }
  }, [enabled, layoutMode]);
  // Tell the frame when card looks or admin rights change, so cards repaint in place.
  useEffect(() => {
    if (!enabled) return;
    if (window.__SCU_CODEX_HOST__) {
      window.__SCU_CODEX_HOST__.cards = cards ?? { chars: {}, abilities: {}, tiers: {} };
      window.__SCU_CODEX_HOST__.admin = isAdmin;
    }
    const win = frameRef.current?.contentWindow as
      (Window & { __codexCardsUpdate?: () => void }) | null | undefined;
    try {
      win?.__codexCardsUpdate?.();
    } catch {
      /* frame not ready */
    }
  }, [enabled, cards, isAdmin]);
  // Live-refresh Codex emblems when per-character ability colors change.
  const charAbilityColors = feed?.charAbilityColors;
  useEffect(() => {
    if (!enabled) return;
    const win = frameRef.current?.contentWindow as
      | (Window & {
          __codexFeed?: CodexFeed;
          __codexClearEmblemCache?: () => void;
          __codexSigil?: { refresh?: () => void };
          __codexCardsUpdate?: () => void;
          __codexApi?: { render?: () => void };
        })
      | null
      | undefined;
    try {
      if (win?.__codexFeed) {
        win.__codexFeed.charAbilityColors = charAbilityColors ?? {};
      }
      win?.__codexClearEmblemCache?.();
      win?.__codexSigil?.refresh?.();
      win?.__codexCardsUpdate?.();
      win?.__codexApi?.render?.();
    } catch {
      /* frame not ready */
    }
  }, [enabled, charAbilityColors]);

  useEffect(() => {
    if (!enabled) {
      setMounted(false);
      setLoaded(false);
      delete window.__SCU_CODEX_HOST__;
      delete window.__SCU_CODEX_FEED__;
      return;
    }
    if (mounted) return;
    const boot = () => {
      const f = window.__SCU_CODEX_FEED__;
      bootSig.current = f ? bootSignature(f) : "";
      structSig.current = f ? structuralSignature(f) : "";
      bootEdits.current = JSON.stringify(f?.edits ?? null);
      setBootTab(tabRef.current ?? "home");
      setMounted(true);
    };
    if (settled && feed) {
      boot();
      return;
    }
    // Wait briefly for the archive so extra characters/abilities merge at boot; a slow
    // archive still opens the Codex quickly, and late data syncs automatically (below).
    const t = window.setTimeout(boot, 2000);
    return () => window.clearTimeout(t);
  }, [enabled, settled, feed, mounted]);

  // Live automatic sync with zero manual Refresh button:
  // - Ability tiers/colors/descriptions and ranks repaint immediately via __codexFeedUpdate.
  // - Structural changes (characters, series, events, another staff member's edits) reload
  //   the frame automatically at the same tab as soon as no editor/input is active.
  useEffect(() => {
    if (!mounted || !loaded || !feed || bootSig.current === null) return;
    const nextSig = bootSignature(feed);
    const nextStruct = structuralSignature(feed);
    const editsNow = JSON.stringify(feed.edits ?? null);
    const editsMoved =
      bootEdits.current !== null && editsNow !== bootEdits.current && editsNow !== ownEdits.current;
    if (nextSig === bootSig.current && !editsMoved) return;
    bootSig.current = nextSig;
    const win = frameRef.current?.contentWindow as
      (CodexFrameWindow & { __codexHasActiveEdit?: () => boolean }) | null | undefined;
    try {
      win?.__codexFeedUpdate?.(feed);
    } catch {
      /* frame navigating */
    }
    const needsReload = nextStruct !== structSig.current || editsMoved;
    if (editsMoved) bootEdits.current = editsNow;
    structSig.current = nextStruct;
    if (!needsReload) return;
    if (!visible) {
      reloadFrame(feed);
      return;
    }
    let editing = false;
    try {
      editing = !!win?.__codexHasActiveEdit?.();
    } catch {
      editing = false;
    }
    if (!editing) {
      reloadFrame(feed);
      return;
    }
    // Wait until the active dialog/input closes, then sync automatically.
    const t = window.setInterval(() => {
      try {
        if (!win?.__codexHasActiveEdit?.()) {
          window.clearInterval(t);
          reloadFrame(feedRef.current);
        }
      } catch {
        window.clearInterval(t);
      }
    }, 600);
    return () => window.clearInterval(t);
  }, [mounted, loaded, feed, visible, reloadFrame]);

  // App URL changed (back button, links) -> move the Codex to the matching tab.
  useEffect(() => {
    if (!mounted || !loaded || !tab) return;
    const win = frameRef.current?.contentWindow as CodexFrameWindow | null | undefined;
    try {
      win?.__codexGoto?.(tab);
    } catch {
      /* frame navigating */
    }
  }, [mounted, loaded, tab]);

  // Pause hidden Codex WebGL/weather work and unlock background page scroll cleanly.
  useEffect(() => {
    const win = frameRef.current?.contentWindow as
      (Window & { __codexSetVisible?: (v: boolean) => void }) | null | undefined;
    try {
      win?.__codexSetVisible?.(visible);
    } catch {
      /* frame not ready */
    }
    if (!visible) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, [visible, loaded]);

  if (!enabled) return null;
  return (
    <div
      className="codex-stage"
      data-visible={visible ? "true" : "false"}
      data-loaded={loaded ? "true" : "false"}
      aria-hidden={visible ? undefined : true}
      data-testid="codex-stage"
    >
      {mounted && (
        <iframe
          key={frameKey}
          ref={frameRef}
          title="SCU Codex"
          // the Codex HUD's "Rotate / full screen" asks for real full screen + landscape lock
          allow="fullscreen"
          allowFullScreen
          src={`/codex/index.html#/${bootTab}`}
          className="codex-frame"
          onLoad={() => setLoaded(true)}
          tabIndex={visible ? 0 : -1}
        />
      )}
      <div className="codex-veil" aria-hidden="true">
        <span className="codex-veil-orb" />
        <span className="codex-veil-label">Opening the Codex</span>
      </div>
    </div>
  );
}

/** Shown on app-only pages while the Codex style is active. */
export function CodexReturnBar() {
  const { mode } = useUiMode();
  const auth = useOptionalAuth();
  const { pathname } = useLocation();
  const router = useRouter();
  if (mode !== "codex" || !auth?.user || codexTabForPath(pathname) !== null) return null;
  const back = () => {
    let to = "/";
    try {
      to = safeCodexPath(sessionStorage.getItem(LAST_TAB_KEY)) ?? "/";
    } catch {
      to = "/";
    }
    void router.navigate({ to });
  };
  return (
    <button type="button" className="codex-return" onClick={back} data-testid="codex-return">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3 L20 12 L12 21 L4 12 Z" />
      </svg>
      <span>Back to Codex</span>
    </button>
  );
}
