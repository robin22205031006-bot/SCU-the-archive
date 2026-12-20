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
  removeAbilityOverride,
  saveAbilityOverride,
  type AbilityOverride,
  type AbilityTier,
} from "@/lib/abilities";
import { useAllHubAbilities } from "@/hooks/use-ability-registry";
import type { Json } from "@/integrations/supabase/types";
import { clampDbAbilityLevel } from "@/lib/ability-rank";
import { useIsAdmin, useIsStaff } from "@/hooks/use-admin";
import { toastWithUndo } from "@/lib/undo-toast";
import { codexCardsQuery, saveCodexCards, type CodexCards } from "@/lib/codex-cards";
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
  /** Staff: a character added to / removed from a Codex series roster joins / leaves the archive series. */
  setSeriesMember?: (seriesTitle: string, codexName: string, on: boolean) => Promise<SyncResult>;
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
  /** Staff: opens the shared ability-assignment dialog (seasons, ranks, tier, canon holders, downgrade check). */
  assignAbility?: (
    ability: string,
    opts?: { characterNames?: string[]; selectCanon?: boolean },
  ) => boolean;
  /** Real staff (effective roles: hidden in reader view): shows the Codex's archive assign button. */
  staff?: boolean;
  /** Admin: change a character's base ability rank (1..5) on an existing archive row. */
  saveAbilityRank?: (codexName: string, ability: string, rank: number) => Promise<SyncResult>;
  /** Shared rarity tiers used across Classic, Minimal, Nexus, Manga, and Codex. */
  abilityTiers?: AbilityTier[];
  /** Admin: edit an ability's shared rarity tier, color, label, or description for every style. */
  saveAbilityMeta?: (
    abilityName: string,
    patch: { tier?: AbilityTier; color?: string; label?: string; description?: string },
  ) => Promise<SyncResult>;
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

/** What the Codex merges at boot: any change here means the frame should refresh automatically. */
function bootSignature(f: CodexFeed): string {
  const parts: string[] = [];
  for (const c of f.characters)
    parts.push(
      `${c.name}|${c.codex ?? ""}|${c.realName ?? ""}|${c.bloodline ?? ""}|${c.aliases.join(",")}|${c.desc ?? ""}|${c.title ?? ""}|${c.text ?? ""}|${c.status ?? ""}|${c.tier?.label ?? ""}|${c.image ? c.image.length : 0}|${(c.abilities ?? []).join(",")}`,
    );
  for (const ev of f.events ?? []) parts.push(`ev|${ev.title}|${ev.era ?? ""}|${ev.desc ?? ""}`);
  for (const a of f.abilities)
    parts.push(
      `${a.name}|${a.tier ?? ""}|${a.color ?? ""}|${a.desc ?? ""}|${a.holders.join(",")}|${a.group ?? ""}`,
    );
  for (const s of f.series)
    parts.push(`${s.title}|${s.desc ?? ""}|${s.seasons.join(",")}|${(s.members ?? []).join(",")}`);
  for (const g of f.groups ?? [])
    parts.push(
      `g|${g.name}|${g.kind}|${(g.aka ?? []).join(",")}|${g.desc ?? ""}|${g.status ?? ""}|${g.members.join(",")}|${(g.named ?? []).join(",")}`,
    );
  for (const b of f.bonds ?? []) parts.push(`b|${b.a}|${b.rel}|${b.b}|${b.label ?? ""}`);
  for (const p of f.atlas?.pins ?? [])
    parts.push(`pin|${p.id}|${p.name}|${p.era ?? ""}|${p.report ?? ""}`);
  for (const [n, rk] of Object.entries(f.ranks ?? {}))
    parts.push(`rk|${n}|${JSON.stringify(rk.base)}`);
  let h = 5381;
  const str = parts.join("\n");
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return `${parts.length}:${h}`;
}

/** Structural signature (cast, events, series, groups, bonds, new ability names): requires a clean frame reload. */
function structuralSignature(f: CodexFeed): string {
  const parts: string[] = [];
  for (const c of f.characters)
    parts.push(
      `${c.name}|${c.codex ?? ""}|${c.realName ?? ""}|${c.bloodline ?? ""}|${c.title ?? ""}|${c.text ?? ""}|${c.status ?? ""}|${c.image ? c.image.length : 0}|${(c.abilities ?? []).join(",")}`,
    );
  for (const ev of f.events ?? []) parts.push(`ev|${ev.title}|${ev.era ?? ""}|${ev.desc ?? ""}`);
  for (const a of f.abilities) parts.push(`ab|${a.name}|${a.holders.join(",")}`);
  for (const s of f.series)
    parts.push(
      `sr|${s.title}|${s.desc ?? ""}|${s.seasons.join(",")}|${(s.members ?? []).join(",")}`,
    );
  for (const g of f.groups ?? [])
    parts.push(
      `g|${g.name}|${g.kind}|${(g.aka ?? []).join(",")}|${g.desc ?? ""}|${g.status ?? ""}|${g.members.join(",")}|${(g.named ?? []).join(",")}`,
    );
  for (const b of f.bonds ?? []) parts.push(`b|${b.a}|${b.rel}|${b.b}|${b.label ?? ""}`);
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
            locked_fields: ["alias", "description"],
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
      try {
        const stored = await saveCodexEdits(edits);
        ownEdits.current = JSON.stringify(stored);
        qc.setQueryData(codexEditsQuery.queryKey, stored);
        await Promise.all([
          qc.invalidateQueries({ queryKey: ["timeline"] }),
          qc.invalidateQueries({ queryKey: ["entities"] }),
          qc.invalidateQueries({ queryKey: ["entity"] }),
          qc.invalidateQueries({ queryKey: ["series"] }),
          qc.invalidateQueries({ queryKey: ["series-characters"] }),
          qc.invalidateQueries({ queryKey: ["entity-links"] }),
          qc.invalidateQueries({ queryKey: ["search-index"] }),
          qc.invalidateQueries({ queryKey: ["nexus-series-abilities"] }),
        ]);
        return { ok: true, changed: true, message: "Codex edits saved for every style." };
      } catch (e) {
        return {
          ok: false,
          changed: false,
          message: e instanceof Error ? e.message : "Only staff can save Codex edits.",
        };
      }
    },
    [qc],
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
    async (seriesTitle: string, codexName: string, on: boolean): Promise<SyncResult> => {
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
        const changed = await setArchiveSeriesMember(sr.id, id, on);
        if (changed) {
          await invalidateArchive(qc);
          broadcastSync("entities");
        }
        return {
          ok: true,
          changed,
          message: `${displayName} ${on ? "added to" : "removed from"} ${sr.title} in every style.`,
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
        const hit = (existing ?? []).find((e) => wantNames.includes(norm(e.name)));
        if (hit) {
          const locks = new Set(hit.locked_fields ?? []);
          const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
          let changed = false;
          if (hit.name !== name) {
            patch["name"] = name;
            locks.add("name");
            changed = true;
          }
          if (hit.kind !== kind) {
            patch["kind"] = kind;
            changed = true;
          }
          if (alias && alias !== (hit.alias ?? "")) {
            patch["alias"] = alias;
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
        void qc.invalidateQueries({ queryKey: codexCardsQuery.queryKey });
        if (previous) {
          // the frame repaints from the cards query, so restoring the query restores the cards
          toastWithUndo(
            "Card look saved for everyone",
            async () => {
              const back = await saveCodexCards(previous);
              qc.setQueryData(codexCardsQuery.queryKey, back);
              void qc.invalidateQueries({ queryKey: codexCardsQuery.queryKey });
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
      patch: { tier?: AbilityTier; color?: string; label?: string; description?: string },
    ): Promise<SyncResult> => {
      if (!isAdmin)
        return { ok: false, changed: false, message: "Only admins can change ability tiers." };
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
        const override: AbilityOverride = {
          ...(nextLabel && nextLabel !== base.label ? { label: nextLabel } : {}),
          ...(nextTier && nextTier !== base.tier ? { tier: nextTier } : {}),
          ...(nextColor && nextColor !== base.color ? { color: nextColor } : {}),
          ...(nextDesc !== undefined && nextDesc !== (base.description ?? "")
            ? { description: nextDesc }
            : {}),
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
          message: e instanceof Error ? e.message : "Could not save ability tier.",
        };
      }
    },
    [isAdmin, qc],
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
      saveAbilityRank,
      abilityTiers: SHARED_ABILITY_TIERS,
      saveAbilityMeta,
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
    saveAbilityRank,
    saveAbilityMeta,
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
    // Wait for the archive so its extra characters and abilities are merged at boot; a very
    // slow archive still opens the Codex, and the late data syncs automatically (below).
    const t = window.setTimeout(boot, 8000);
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

  // The page underneath must not scroll while the Codex covers it.
  useEffect(() => {
    if (!visible) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, [visible]);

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
