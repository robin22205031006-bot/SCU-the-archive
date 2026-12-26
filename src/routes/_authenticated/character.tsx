import { seasonJourneyRows } from "@/lib/journey";
import { JourneyLine } from "@/components/journey-line";
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { stripMerged } from "@/lib/sanitize-lore";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useIsStaff } from "@/hooks/use-admin";
import { invalidateArchive } from "@/lib/archive-sync";
import { resolveCharacterSeasonAbilities, resolveDossierMeta } from "@/lib/nexus-season";
import { seriesSeasonNames } from "@/lib/series-seasons";
import { ArrowLeft, Heart, Pencil, Sparkles, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { characterSeriesQuery, seriesQuery } from "@/lib/series";
import dossierFallbackPlate from "@/assets/images/dossier_fallback_plate_1798182289486.jpg";
import {
  entityByIdQuery,
  notesQuery,
  getMergedSecondaryIds,
  resolveEntityId,
  mergeCharacterCards,
  type Entity,
} from "@/lib/entities";
import { AbilityCardCanvas } from "@/components/ability-canvas";
import { AbilityBadge } from "@/components/ability-badge";
import { CharacterAbilityColorPicker } from "@/components/character-ability-color-picker";
import { AbilityRankPips } from "@/components/ability-rank-pips";
import { abilityDef } from "@/lib/abilities";
import {
  ABILITY_SECTOR_LABELS,
  ABILITY_SECTOR_ORDER,
  partitionByAbilitySector,
} from "@/lib/ability-branch";
import {
  abilityRankMeta,
  groupCharacterAbilityProgression,
  tierToIntrinsicRank,
} from "@/lib/ability-rank";
import { useOptionalAbilityContext } from "@/context/AbilityContext";
import {
  ElementalWallpaper,
  ELEMENT_LABEL,
  resolveElement,
} from "@/components/elemental-wallpaper";
import { KineticText } from "@/components/kinetic-text";
import { isFavorite, toggleFavorite, onFavoritesChange } from "@/lib/favorites";
import { useUiToggles } from "@/lib/ui-toggles";
import { useAnimationsEnabled, setAnimationsEnabled } from "@/lib/animations";
import { sfx } from "@/lib/scu-audio";
import { toast } from "sonner";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { useUiStyle } from "@/lib/ui-style";
import { useAppMotion } from "@/hooks/use-app-motion";
import { NexusDossier, SeasonEditor } from "@/components/nexus-dossier";
import { SeasonStatCharts } from "@/components/season-stat-charts";
import { SeasonStatComparison } from "@/components/season-stat-comparison";
import { StatusTooltip } from "@/components/status-tooltip";
import { StatusHistoryTimeline } from "@/components/status-history-timeline";
import { RoleEmblemStrip, RoleMultiPicker } from "@/components/role-emblem";
import { resolveEntityEmblemRoles } from "@/lib/role-emblems";
import { syncEntityRoles } from "@/lib/role-sync";
import { useSpoilerMask } from "@/lib/spoiler-mask";
import { HeaderUiModeSelect } from "@/components/header-ui-mode-select";
import { LoreBreadcrumb } from "@/components/lore-breadcrumb";
import { useIsManga } from "@/hooks/use-ui-mode";
import { ArchiveSkeleton, CharacterProfileSkeleton } from "@/components/archive-skeleton";
import { StoryDossierPanel } from "@/components/story-dossier-panel";
import { CodexNotesPanel } from "@/components/codex-notes-panel";
import { useDossierVariant } from "@/hooks/use-dossier-variant";
import { NexusAbilitySymbol } from "@/components/nexus-ability-symbol";
import {
  getCardLookForCharacter,
  getMainAbilityForCharacter,
  orderWithMainAbility,
  resolveMainAbilityKey,
  useCodexCards,
} from "@/lib/codex-cards";
import { resolveDossierTheme } from "@/lib/dossier-theme";
import type { AetherState } from "@/lib/dossier-presets";
import { ReadingTrackerControl } from "@/components/reading-tracker-control";
import {
  DossierAbilityActions,
  DossierBloodBurstOverlay,
  resolveAetherPalette,
  resolveBurstDiscipline,
} from "@/components/dossier-ability-actions";

// Manga-only dossier layout (~200 KB); other styles never download it.
const MangaCharacterSpread = lazy(() =>
  import("@/components/manga-view").then((m) => ({ default: m.MangaCharacterSpread })),
);
// The spreads render their own <main>, so the placeholder keeps that landmark while loading.
function MangaSpreadFallback() {
  return (
    <main>
      <ArchiveSkeleton />
    </main>
  );
}

export const Route = createFileRoute("/_authenticated/character")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { e?: string; series?: string | undefined; season?: number | undefined } => ({
    ...(typeof s["e"] === "string" ? { e: s["e"] } : {}),
    ...(typeof s["series"] === "string" ? { series: s["series"] } : {}),
    ...(Number.isInteger(Number(s["season"])) && Number(s["season"]) > 0
      ? { season: Number(s["season"]) }
      : {}),
  }),
  head: () => ({
    meta: [
      { title: "Character Dossier — SCU" },
      {
        name: "description",
        content:
          "Explore SCU character stories, season identities, abilities and stats in Classic or Nexus.",
      },
      { property: "og:title", content: "Character Dossier — SCU" },
      {
        property: "og:description",
        content:
          "Character stories, identities and season dossiers from the Sentinels Cinematic Universe.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: ({ error }) => (
    <div className="grid min-h-screen place-items-center bg-background p-8 text-center">
      <div>
        <p className="font-display text-xl text-accent">Dossier failed to load</p>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          {error instanceof Error ? error.message : String(error)}
        </p>
        <Link
          to="/characters"
          className="mt-4 inline-block text-xs uppercase tracking-widest text-accent hover:underline"
        >
          ← Back to characters
        </Link>
      </div>
    </div>
  ),
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center bg-background p-8 text-center">
      <div>
        <p className="font-display text-xl text-accent">Character not found</p>
        <Link
          to="/characters"
          className="mt-4 inline-block text-xs uppercase tracking-widest text-accent hover:underline"
        >
          ← Back to characters
        </Link>
      </div>
    </div>
  ),
  component: CharacterDossier,
});

const SEASON_HUES = [262, 200, 150, 20, 340, 90, 180];
const TABS = [
  ["powers", "Abilities and Role"],
  ["lore", "Story / Lore"],
  ["bonds", "Bonds / Connection"],
  ["progress", "Journey / Progress"],
] as const;
type Tab = (typeof TABS)[number][0];

const SERIES_GROUPS: Array<{ key: string; title: string; match: RegExp; seasons: string[] }> = [
  {
    key: "sentinels",
    title: "The Sentinels",
    match: /sentinel/i,
    seasons: ["S1", "S2", "S3", "S4", "S5"],
  },
  { key: "redline", title: "Redline", match: /redline/i, seasons: ["S1", "S2"] },
  { key: "bloodlines", title: "Bloodline", match: /bloodline/i, seasons: ["S1"] },
  { key: "divine", title: "Divine Beast", match: /divine|beast/i, seasons: ["S1"] },
  {
    key: "standalone",
    title: "Standalone Epics",
    match: /standalone|epic|zaan|khalid|alister/i,
    seasons: ["Zaan", "Khalid", "Alister"],
  },
];

const SANITIZE = /^\[(conflict|merge|Auto-Merged|Auto-Stub|scope|resolved|Merged Info)/i;

const COMPARE_COLORS = [
  "hsl(190 85% 60%)",
  "hsl(30 90% 60%)",
  "hsl(300 75% 65%)",
  "hsl(120 65% 55%)",
];

type JRow = {
  id: string;
  series?: { title?: string | null } | null;
  arc_role?: string | null;
  status?: string | null;
  role_in_series?: string | null;
};

function CompareRowsLoader({
  id,
  stats,
  onRows,
}: {
  id: string;
  stats?: unknown;
  onRows: (id: string, rows: JRow[]) => void;
}) {
  const { data } = useQuery(characterSeriesQuery(id));
  useEffect(() => {
    if (data)
      onRows(
        id,
        seasonJourneyRows(
          (data as JRow[]).filter((r) => r.series),
          stats,
        ) as JRow[],
      );
  }, [data, id, onRows, stats]);
  return null;
}

function CompareJourney({
  baseName,
  baseRows,
  others,
}: {
  baseName: string;
  baseRows: JRow[];
  others: Array<{ id: string; name: string; stats?: unknown }>;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const [rowsBy, setRowsBy] = useState<Record<string, JRow[]>>({});
  const onRows = useCallback((cid: string, rows: JRow[]) => {
    setRowsBy((p) => {
      const prev = p[cid];
      if (
        prev &&
        prev.length === rows.length &&
        prev.every(
          (r, i) =>
            r.id === rows[i]?.id &&
            r.status === rows[i]?.status &&
            r.arc_role === rows[i]?.arc_role &&
            r.role_in_series === rows[i]?.role_in_series &&
            r.series?.title === rows[i]?.series?.title,
        )
      ) {
        return p;
      }
      return { ...p, [cid]: rows };
    });
  }, []);
  const lines = [
    { name: baseName, rows: baseRows },
    ...picked.map((p) => ({
      name: others.find((o) => o.id === p)?.name ?? "?",
      rows: rowsBy[p] ?? [],
    })),
  ];
  return (
    <div className="mb-4 rounded-lg border border-border/70 bg-card/60 p-3">
      {picked.map((p) => (
        <CompareRowsLoader
          key={p}
          id={p}
          stats={others.find((o) => o.id === p)?.stats}
          onRows={onRows}
        />
      ))}
      <div className="mb-2 flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-widest">
        <span className="text-accent">Compare Journey</span>
        {picked.length < 3 && (
          <select
            aria-label="Add a character to the journey comparison"
            value=""
            onChange={(ev) => ev.target.value && setPicked((p) => [...p, ev.target.value])}
            className="rounded border border-border bg-background/80 px-2 py-1 text-[11px] normal-case tracking-normal"
          >
            <option value="">+ Add character</option>
            {others
              .filter((o) => !picked.includes(o.id))
              .map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
          </select>
        )}
      </div>
      <div className="mb-2 flex flex-wrap gap-2 text-[11px]">
        {lines.map((l, i) => (
          <span
            key={l.name + i}
            className="flex items-center gap-1 rounded-full bg-secondary/70 px-2 py-0.5"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{
                background:
                  i === 0 ? "var(--accent)" : COMPARE_COLORS[(i - 1) % COMPARE_COLORS.length],
              }}
            />
            {l.name}
            {i > 0 && (
              <button
                aria-label={`Remove ${l.name}`}
                onClick={() => setPicked((p) => p.filter((_, j) => j !== i - 1))}
                className="ml-1 text-muted-foreground hover:text-foreground"
              >
                ×
              </button>
            )}
          </span>
        ))}
      </div>
      <JourneyLine
        title="Compare journey"
        lines={lines.map((l, i) => ({
          name: l.name,
          rows: l.rows,
          color: i === 0 ? "var(--accent)" : COMPARE_COLORS[(i - 1) % COMPARE_COLORS.length]!,
        }))}
      />
    </div>
  );
}

function JourneyBars({ rows }: { rows: JRow[] }) {
  return <JourneyLine lines={[{ name: "Journey", rows }]} />;
}

function MangaDossierRedirect() {
  const nav = useNavigate();
  const { data: firstChar } = useQuery({
    queryKey: ["first-character"],
    staleTime: 300_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("entities")
        .select("id")
        .eq("kind", "character")
        .order("name")
        .limit(1)
        .maybeSingle();
      return data;
    },
  });
  useEffect(() => {
    if (firstChar?.id) {
      void nav({ to: "/character", search: { e: firstChar.id }, replace: true });
    }
  }, [firstChar?.id, nav]);
  return (
    <main className="mx-auto max-w-4xl px-4 py-20 text-center font-mono text-xs uppercase tracking-widest text-muted-foreground">
      Opening first dossier plate…
    </main>
  );
}

function CharacterDossier() {
  const isManga = useIsManga();
  const style = useUiStyle();
  const nexus = !isManga && style === "nexus";
  const { e: rawId, series, season } = Route.useSearch();
  const id = resolveEntityId(rawId) || rawId;
  const { data } = useQuery({ ...entityByIdQuery(id ?? ""), enabled: !!id && nexus });
  if (isManga) {
    if (!id) return <MangaDossierRedirect />;
    return (
      <Suspense fallback={<MangaSpreadFallback />}>
        <MangaCharacterSpread
          key={`${id}:${series ?? ""}:${season ?? ""}`}
          id={id}
          initialSeries={series}
          initialSeason={season}
        />
      </Suspense>
    );
  }
  if (nexus && data && data.kind === "character")
    return (
      <NexusDossier
        key={`${data.id}:${series ?? ""}:${season ?? ""}`}
        e={data}
        initialSeason={series && season ? { seriesId: series, n: season } : null}
      />
    );
  return <ClassicDossier />;
}

function ClassicDossier() {
  const { e: rawId, series: initialSeriesParam, season: initialSeasonParam } = Route.useSearch();
  const id = resolveEntityId(rawId) || rawId;
  const nav = useNavigate();
  const qc = useQueryClient();
  const isStaff = useIsStaff();
  const ui = useUiToggles();
  const { motionActive: animOn } = useAppMotion();
  const dossierVariant = useDossierVariant();
  const abilityCtx = useOptionalAbilityContext();
  const [tab, setTab] = useState<Tab>("powers");
  const [openSeries, setOpenSeries] = useState<string | null>(null);
  const [ctxSeason, setCtxSeason] = useState<string | null>(null);
  const [seasonIdx, setSeasonIdx] = useState(-1);
  const [seasonNum, setSeasonNum] = useState<number | null>(initialSeasonParam ?? null);
  const [editingSeason, setEditingSeason] = useState(false);
  const [comparingSeasons, setComparingSeasons] = useState(false);
  const [descOpen, setDescOpen] = useState(false);
  const [silkAura, setSilkAura] = useState<boolean>(() => {
    try {
      return localStorage.getItem("scu-nexus-silk") === "1";
    } catch {
      return false;
    }
  });
  const toggleSilkAura = () => {
    setSilkAura((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("scu-nexus-silk", next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  };
  const [aetherState, setAetherState] = useState<AetherState>("true");
  const [bloodBurstSignal, setBloodBurstSignal] = useState(0);
  const [bloodOverlayOn, setBloodOverlayOn] = useState(false);
  useEffect(() => {
    setAetherState("true");
    setBloodOverlayOn(false);
  }, [id]);
  const [, setFavTick] = useState(0);
  useEffect(() => onFavoritesChange(() => setFavTick((t) => t + 1)), []);
  const stepChar = (dir: 1 | -1) => {
    const list = allChars ?? [];
    if (!list.length) return;
    const i = list.findIndex((c) => c.id === id);
    const next = list[(i + dir + list.length) % list.length]!;
    sfx.pop();
    void nav({ to: "/character", search: { e: next.id } });
  };

  const {
    data: e,
    isError: entityError,
    error: entityErr,
    isSuccess: entityLoaded,
  } = useQuery({ ...entityByIdQuery(id ?? ""), enabled: !!id });
  // Auto-select first character when no ?e param — never show an empty dossier.
  const { data: firstChar } = useQuery({
    queryKey: ["first-character"],
    enabled: !id,
    staleTime: 300_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("entities")
        .select("id")
        .eq("kind", "character")
        .order("name")
        .limit(1)
        .maybeSingle();
      return data;
    },
  });
  const { data: allChars } = useQuery({
    queryKey: ["all-characters-short"],
    enabled: !!id && e?.kind === "character",
    staleTime: 300_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("entities")
        .select("id, name, kind")
        .eq("kind", "character")
        .order("name");
      const list = (data ?? []) as Entity[];
      return mergeCharacterCards(list);
    },
  });
  useEffect(() => {
    if (!id && firstChar?.id)
      void nav({ to: "/character", search: { e: firstChar.id }, replace: true });
  }, [id, firstChar?.id, nav]);
  const { data: notes } = useQuery({ ...notesQuery(id ?? ""), enabled: !!id });
  const { data: memberships } = useQuery({
    ...characterSeriesQuery(id ?? ""),
    enabled: !!id && e?.kind === "character",
  });
  const { data: allSeries } = useQuery({ ...seriesQuery, enabled: e?.kind === "character" });
  const { data: charAbilities } = useQuery({
    queryKey: ["character-abilities", id],
    enabled: !!id,
    queryFn: async () => {
      const allIds = [id!, ...getMergedSecondaryIds(id!)];
      const { data } = await supabase
        .from("character_abilities")
        .select("*")
        .in("entity_id", allIds);
      return data ?? [];
    },
  });

  const seasons = useMemo(() => (memberships ?? []).filter((r) => r.series), [memberships]);
  useEffect(() => {
    if (initialSeriesParam && seasons.length > 0 && seasonIdx === -1) {
      const idx = seasons.findIndex((s) => s.series_id === initialSeriesParam);
      if (idx >= 0) {
        setSeasonIdx(idx);
        const targetTitle = seasons[idx]?.series?.title;
        if (targetTitle && initialSeasonParam) {
          setCtxSeason(`${targetTitle} S${initialSeasonParam}`);
          setSeasonNum(initialSeasonParam);
        }
      }
    }
  }, [initialSeriesParam, initialSeasonParam, seasons, seasonIdx]);

  const journeyRows = useMemo(
    () =>
      seasonJourneyRows(
        seasons,
        e?.stats,
        Object.fromEntries((allSeries ?? []).map((x) => [x.id, x.title])),
      ) as typeof seasons,
    [seasons, e?.stats, allSeries],
  );
  const cleanNotes = useMemo(() => {
    const seen = new Set<string>();
    const descText = (e?.description ?? "").toLowerCase();
    return (notes ?? []).filter((n) => {
      if (SANITIZE.test(n.text)) return false;
      const key = n.text
        .replace(/^\[[^\]]*\]\s*/, "")
        .trim()
        .toLowerCase();
      if (!key || seen.has(key) || descText.includes(key)) return false;
      seen.add(key);
      return true;
    });
  }, [notes, e?.description]);
  const activeSeason = seasonIdx >= 0 ? seasons[seasonIdx] : null;
  const seriesTitleMap = useMemo(
    () => new Map((allSeries ?? []).map((x) => [x.id, x.title])),
    [allSeries],
  );
  const seasonNamesMap = useMemo(
    () => new Map((allSeries ?? []).map((x) => [x.id, x.season_names ?? []])),
    [allSeries],
  );
  const abilityProgression = useMemo(
    () => groupCharacterAbilityProgression(charAbilities ?? [], seriesTitleMap, seasonNamesMap),
    [charAbilities, seriesTitleMap, seasonNamesMap],
  );
  const matchedCtxSeriesId = useMemo(() => {
    if (!ctxSeason || !allSeries?.length) return null;
    const found = allSeries.find((s) => ctxSeason.toLowerCase().startsWith(s.title.toLowerCase()));
    return found?.id ?? null;
  }, [ctxSeason, allSeries]);
  const activeSeriesId =
    activeSeason?.series_id ?? matchedCtxSeriesId ?? initialSeriesParam ?? null;
  const resolvedMeta = useMemo(
    () => (e ? resolveDossierMeta(e, activeSeriesId, seasonNum, activeSeason) : null),
    [e, activeSeriesId, seasonNum, activeSeason],
  );
  const masked = useSpoilerMask("characters");
  const [editingRoles, setEditingRoles] = useState(false);
  const [savingRoles, setSavingRoles] = useState(false);
  const resolvedRoles = useMemo(
    () =>
      e
        ? resolveEntityEmblemRoles(e, {
            seriesId: activeSeriesId,
            seasonNumber: seasonNum,
            membership: activeSeason ?? null,
          })
        : [],
    [e, activeSeriesId, seasonNum, activeSeason],
  );
  const codexCards = useCodexCards();
  const customLook = useMemo(
    () => (e ? getCardLookForCharacter(codexCards, e) : null),
    [codexCards, e],
  );
  const chosenMainAbility = useMemo(
    () => (e ? getMainAbilityForCharacter(codexCards, e) : null),
    [codexCards, e],
  );
  const mainAbilityIconKey = useMemo(
    () => (e ? resolveMainAbilityKey(codexCards, e, e.abilities ?? []) : null),
    [codexCards, e],
  );
  const seasonHue = seasonIdx >= 0 ? SEASON_HUES[seasonIdx % SEASON_HUES.length] : null;
  const accent = seasonHue ? `hsl(${seasonHue} 85% 60%)` : customLook?.c1 || "var(--accent)";
  const silkTheme = useMemo(
    () =>
      e
        ? resolveDossierTheme({
            name: e.name,
            role: e.role,
            title: e.alias,
            status: e.status,
            element: chosenMainAbility ?? undefined,
            themeColor: e.theme_color,
            accentGlow: e.accent_glow,
          })
        : null,
    [e, chosenMainAbility],
  );
  const activeSilkTheme = useMemo(
    () => (silkTheme ? resolveAetherPalette(silkTheme, aetherState) : null),
    [silkTheme, aetherState],
  );

  if (entityError) {
    return (
      <div className="grid min-h-screen place-items-center bg-background p-8 text-center">
        <div>
          <p className="font-display text-xl text-accent">Dossier failed to load</p>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            {entityErr instanceof Error ? entityErr.message : "Unknown error"}
          </p>
          <Link
            to="/characters"
            className="mt-4 inline-block text-xs uppercase tracking-widest text-accent hover:underline"
          >
            ← Back to characters
          </Link>
        </div>
      </div>
    );
  }
  if (!e) {
    if (!id)
      return (
        <div className="grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">
          No character selected.
        </div>
      );
    if (entityLoaded)
      return (
        <div className="grid min-h-screen place-items-center bg-background p-8 text-center">
          <div>
            <p className="font-display text-xl text-accent">Character not found</p>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              This card may have been merged into another character.
            </p>
            <Link
              to="/characters"
              className="mt-4 inline-block text-xs uppercase tracking-widest text-accent hover:underline"
            >
              ← Back to characters
            </Link>
          </div>
        </div>
      );
    return <CharacterProfileSkeleton />;
  }

  const element = resolveElement(e.abilities, activeSeason?.card_theme ?? e.card_theme);

  const scopedNotes = activeSeason?.series?.title
    ? cleanNotes.filter((n) => n.text.includes(activeSeason.series!.title))
    : cleanNotes;

  return (
    // Full viewport height (not `fixed`): the page-transition wrapper's transform would collapse a fixed box to zero height.
    <div className="relative grid h-dvh w-full grid-rows-[auto_1fr] overflow-hidden bg-background text-foreground">
      <ElementalWallpaper element={element} enabled={animOn} />
      {silkAura && activeSilkTheme && (
        <motion.div
          aria-hidden
          initial={{ opacity: 0 }}
          animate={animOn ? { opacity: [0.42, 0.62, 0.42] } : { opacity: 0.48 }}
          transition={
            animOn ? { duration: 9, repeat: Infinity, ease: "easeInOut" } : { duration: 0 }
          }
          className="pointer-events-none fixed inset-0 z-[1] transition-all duration-[1200ms] ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none"
          style={{
            background: `radial-gradient(54% 44% at 18% 20%, ${activeSilkTheme.primary}44, transparent 72%), radial-gradient(48% 40% at 84% 26%, ${activeSilkTheme.secondary}33, transparent 72%), radial-gradient(60% 38% at 50% 88%, ${activeSilkTheme.glow}2e, transparent 76%)`,
          }}
        />
      )}
      {(() => {
        const burstKind = resolveBurstDiscipline(e.name, activeSilkTheme?.physics);
        return (
          <DossierBloodBurstOverlay
            active={Boolean(burstKind && (silkAura || bloodOverlayOn))}
            discipline={burstKind ?? "blood"}
            burstSignal={bloodBurstSignal}
            primary={activeSilkTheme?.primary ?? "#8c1728"}
            secondary={activeSilkTheme?.secondary ?? "#e8c4ca"}
            glow={activeSilkTheme?.glow ?? "#d92b4b"}
            reducedMotion={!animOn}
          />
        );
      })()}
      {/* TOP HEADER */}
      <header className="scu-hdr relative z-20 flex items-center justify-between gap-2 border-b border-border/60 bg-background/75 px-3 py-2 backdrop-blur-md sm:px-4">
        <Link to="/" className="shrink-0 font-display text-sm tracking-[0.3em] text-accent">
          SCU
        </Link>
        <nav className="hidden items-center gap-6 text-[11px] uppercase tracking-widest text-muted-foreground md:flex">
          <Link to="/graph" className="text-accent hover:text-foreground">
            Character stats across all seasons
          </Link>
        </nav>
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <Link
            to="/graph"
            className="inline-flex min-h-9 items-center px-1 text-[10px] uppercase tracking-widest text-accent md:hidden"
          >
            Graph
          </Link>
          <HeaderUiModeSelect />
          <button
            type="button"
            aria-pressed={silkAura}
            onClick={toggleSilkAura}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border/70 bg-secondary/60 px-2.5 text-[10px] uppercase tracking-wider text-muted-foreground hover:text-foreground"
            style={
              silkAura && activeSilkTheme
                ? { borderColor: `${activeSilkTheme.glow}99`, color: activeSilkTheme.secondary }
                : undefined
            }
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{silkAura ? "Silk On" : "Silk Aura"}</span>
          </button>
          <button
            role="switch"
            aria-checked={animOn}
            onClick={() => setAnimationsEnabled(!animOn)}
            className="flex items-center gap-2 rounded-full border border-border/70 bg-secondary/60 px-2.5 py-1 text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground"
          >
            <span className="hidden sm:inline">Cinematic Animations</span>
            <span className="sm:hidden">FX</span>
            <span
              className={`relative h-3.5 w-7 rounded-full transition-colors ${animOn ? "bg-accent" : "bg-muted-foreground/30"}`}
            >
              <span
                className={`absolute top-0.5 h-2.5 w-2.5 rounded-full bg-background transition-all ${animOn ? "left-4" : "left-0.5"}`}
              />
            </span>
          </button>
          {isStaff && (
            <button
              aria-label="Edit season dossier"
              onClick={() => setEditingSeason(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border/70 bg-secondary/60 px-2.5 text-[10px] uppercase tracking-wider text-accent hover:bg-accent/15"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Edit</span>
            </button>
          )}
          <button
            aria-label="Favorite"
            onClick={() => {
              toggleFavorite({ id: e.id, name: e.name, kind: e.kind });
              sfx.pop();
              qc.invalidateQueries({ queryKey: ["favorites"] });
            }}
            className={`grid h-8 w-8 place-items-center rounded-full ${isFavorite(e.id) ? "bg-accent/20 text-accent" : "bg-secondary text-muted-foreground"}`}
          >
            <Heart className={`h-4 w-4 ${isFavorite(e.id) ? "fill-current" : ""}`} />
          </button>
          <Link
            to="/characters"
            className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-muted-foreground hover:text-foreground"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      </header>
      <div className="relative z-20 border-b border-border/50 bg-background/60 px-4 py-1.5 backdrop-blur-sm">
        <LoreBreadcrumb
          className="mb-0 border-0 bg-transparent px-0 py-0"
          segments={[
            { id: "chars", label: "Characters", to: "/characters" },
            ...(activeSeriesId && activeSeason?.series?.title
              ? [
                  {
                    id: "series",
                    label: activeSeason.series.title,
                    to: "/characters",
                    search: { series: activeSeriesId },
                  },
                ]
              : []),
            ...(ctxSeason && ctxSeason !== "All seasons"
              ? [{ id: "season", label: ctxSeason, onClick: () => setSeasonNum(null) }]
              : []),
            { id: `char-${e.id}`, label: e.name },
          ]}
        />
      </div>

      {/* Tactical HUD frame */}
      <div
        className="pointer-events-none absolute inset-0 z-10 opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(color-mix(in oklab, var(--foreground) 50%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in oklab, var(--foreground) 50%, transparent) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      {(
        [
          "top-3 left-3 border-t border-l",
          "top-3 right-3 border-t border-r",
          "bottom-3 left-3 border-b border-l",
          "bottom-3 right-3 border-b border-r",
        ] as const
      ).map((pos) => (
        <span
          key={pos}
          className={`pointer-events-none absolute z-10 h-5 w-5 border-foreground/25 ${pos}`}
        />
      ))}
      <span className="pointer-events-none absolute left-4 top-[4.5rem] z-10 font-mono text-[9px] uppercase tracking-widest text-foreground/35">
        SCU // {e.name.slice(0, 12).toUpperCase()} · {ELEMENT_LABEL[element].toUpperCase()} —{" "}
        {String(Math.max(seasonIdx + 1, 1)).padStart(2, "0")} /{" "}
        {String(Math.max(seasons.length, 1)).padStart(2, "0")}
      </span>

      {/* 3-COLUMN GRID */}
      <main className="relative grid min-h-0 grid-cols-1 min-[860px]:grid-cols-[240px_minmax(0,1fr)_clamp(150px,22vw,350px)]">
        {/* LEFT — series & season accordion */}
        <aside className="hidden min-h-0 flex-col border-r border-border/60 bg-card/65 p-3 backdrop-blur-sm min-[860px]:flex">
          {/* Character switcher */}
          <label className="mb-2 block">
            <span className="mb-1 block text-[9px] uppercase tracking-[0.3em] text-muted-foreground">
              Character
            </span>
            <select
              className="w-full rounded-md border border-border bg-background/80 px-2 py-1.5 text-xs"
              value={id ?? ""}
              onChange={(ev) => void nav({ to: "/character", search: { e: ev.target.value } })}
            >
              {(allChars ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto">
            {SERIES_GROUPS.map((g, si) => {
              const hue = SEASON_HUES[si % SEASON_HUES.length];
              const open = openSeries === g.key;
              const dbSeries = (allSeries ?? []).filter((x) => g.match.test(x.title));
              const list = g.seasons.length
                ? g.seasons
                : dbSeries.length
                  ? dbSeries.map((x) => x.title)
                  : ["Overview"];
              const memberIdx = seasons.findIndex((r) => g.match.test(r.series?.title ?? ""));
              return (
                <div key={g.key} className="overflow-hidden rounded-lg border border-border/60">
                  <button
                    onClick={() => setOpenSeries(open ? null : g.key)}
                    className={`flex w-full items-center gap-2 p-2 text-left transition-colors ${open ? "bg-secondary/80" : "bg-secondary/40 hover:bg-secondary/75"}`}
                    style={{ borderLeft: `3px solid hsl(${hue} 85% 60%)` }}
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-secondary text-[9px] uppercase text-muted-foreground">
                      {g.title.replace(/^The\s+/i, "").slice(0, 2)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold uppercase tracking-wide">
                        {g.title}
                      </span>
                      <span className="block text-[9px] uppercase text-muted-foreground">
                        {memberIdx >= 0
                          ? (seasons[memberIdx]!.status ?? "Appears")
                          : g.key === "standalone"
                            ? `${g.seasons.length} epics`
                            : g.seasons.length
                              ? `S1–S${g.seasons.length}`
                              : "Collection"}
                      </span>
                    </span>
                    <span
                      className={`text-xs text-muted-foreground transition-transform ${open ? "rotate-90" : ""}`}
                    >
                      ›
                    </span>
                  </button>
                  {open && (
                    <div className="grid gap-0.5 border-t border-border/60 bg-background/50 p-1.5">
                      <button
                        onClick={() => {
                          setCtxSeason(null);
                          setSeasonIdx(-1);
                          setSeasonNum(null);
                          abilityCtx?.setSeasonScope(null, null);
                        }}
                        className={`rounded px-2 py-1 text-left text-[10px] uppercase tracking-wide ${!ctxSeason && seasonIdx === -1 ? "bg-accent/20 text-accent" : "text-muted-foreground hover:text-foreground"}`}
                      >
                        Overview (All)
                      </button>
                      {list.map((sn, sIdx) => {
                        const parsedSeason = /^S(\d+)$/i.exec(sn)?.[1];
                        const nextSeasonNumber = parsedSeason
                          ? parseInt(parsedSeason, 10)
                          : g.seasons.length > 1
                            ? sIdx + 1
                            : null;
                        const matchedSeriesId =
                          (memberIdx >= 0 ? seasons[memberIdx]?.series_id : undefined) ??
                          dbSeries[0]?.id ??
                          null;
                        return (
                          <button
                            key={sn}
                            onClick={() => {
                              setCtxSeason(`${g.title} ${sn}`);
                              setSeasonIdx(memberIdx);
                              setSeasonNum(nextSeasonNumber);
                              abilityCtx?.setSeasonScope(matchedSeriesId, nextSeasonNumber);
                            }}
                            className={`rounded px-2 py-1 text-left text-[10px] uppercase tracking-wide ${ctxSeason === `${g.title} ${sn}` ? "bg-accent/20 text-accent" : "text-muted-foreground hover:text-foreground"}`}
                          >
                            {g.seasons.length && g.key !== "standalone" ? `${g.title} ${sn}` : sn}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex flex-col items-center gap-0.5 border-t border-border/60 pt-2 text-muted-foreground">
            <button
              aria-label="Previous character"
              onClick={() => stepChar(-1)}
              className="px-3 hover:text-accent"
            >
              ▲
            </button>
            <span className="text-[8px] uppercase tracking-[0.3em]">Scroll</span>
            <button
              aria-label="Next character"
              onClick={() => stepChar(1)}
              className="px-3 hover:text-accent"
            >
              ▼
            </button>
          </div>
        </aside>

        {/* CENTER — context-aware bio */}
        <section className="relative min-h-0 overflow-y-auto p-5 sm:p-8">
          {animOn && (
            <AbilityCardCanvas
              abilities={e.abilities}
              theme={activeSeason?.card_theme ?? e.card_theme}
              density={1.6}
              className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
            />
          )}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.05]"
            style={{
              backgroundImage:
                "linear-gradient(color-mix(in oklab, var(--foreground) 50%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in oklab, var(--foreground) 50%, transparent) 1px, transparent 1px)",
              backgroundSize: "48px 48px",
            }}
          />
          <div className="relative">
            <h1
              className="text-balance font-display text-5xl font-bold leading-[0.98] tracking-tight text-foreground sm:text-6xl"
              style={{ textShadow: `0 0 28px color-mix(in oklab, ${accent} 32%, transparent)` }}
            >
              <KineticText text={e.name} />
            </h1>
            <p className="mt-1.5 text-xs font-medium tracking-[0.2em] text-muted-foreground">
              {ctxSeason ?? activeSeason?.series?.title ?? "Overview"} ·{" "}
              {TABS.find(([t]) => t === tab)?.[1]}
            </p>

            {/* Unboxed editorial metadata line + role emblems + interactive Roles toggle */}
            <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 border-b border-border/60 pb-3 text-xs text-muted-foreground">
              {e.character_tier && (
                <StatusTooltip label={e.character_tier}>
                  <span className="font-semibold text-accent">{e.character_tier}</span>
                </StatusTooltip>
              )}
              {resolvedMeta?.status && (
                <>
                  {e.character_tier && <span aria-hidden="true">·</span>}
                  <StatusTooltip label={resolvedMeta.status}>
                    <span className="font-medium text-foreground">{resolvedMeta.status}</span>
                  </StatusTooltip>
                </>
              )}
              {[
                resolvedRoles.length === 0 ? resolvedMeta?.role || e.role : null,
                resolvedMeta?.gender,
                e.category,
                resolvedMeta?.codename ||
                  e.alias ||
                  (e.stats as Record<string, string> | null)?.["alias"],
                ...(resolvedMeta?.weapons ?? []),
              ]
                .filter(Boolean)
                .map((t) => (
                  <span key={t} className="inline-flex items-center gap-2.5 text-foreground/85">
                    <span aria-hidden="true" className="text-muted-foreground">
                      ·
                    </span>
                    <span>{t}</span>
                  </span>
                ))}
              {resolvedRoles.length > 0 && (
                <RoleEmblemStrip roles={resolvedRoles} masked={masked} size="xs" showLabels />
              )}
              {isStaff && (
                <button
                  type="button"
                  onClick={() => setEditingRoles((v) => !v)}
                  className="ml-auto rounded-md border border-border bg-secondary/60 px-2.5 py-1 text-[11px] font-medium text-accent transition-colors hover:bg-accent/15"
                >
                  {editingRoles ? "Done roles" : "+ Roles"}
                </button>
              )}
            </div>
            {editingRoles && isStaff && (
              <div className="mt-2.5">
                <RoleMultiPicker
                  compact
                  disabled={savingRoles}
                  selected={resolvedRoles}
                  onChange={async (next) => {
                    setSavingRoles(true);
                    try {
                      await syncEntityRoles({
                        qc,
                        entityId: e.id,
                        roles: next,
                        scope: activeSeriesId
                          ? { type: "series", seriesId: activeSeriesId, seasonNumber: seasonNum }
                          : { type: "global" },
                      });
                      toast.success("Role emblems updated");
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "Could not update roles");
                    } finally {
                      setSavingRoles(false);
                    }
                  }}
                />
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <ReadingTrackerControl name={e.name} />
              <DossierAbilityActions
                name={e.name}
                physics={activeSilkTheme?.physics}
                aetherState={aetherState}
                onToggleAether={() => setAetherState((s) => (s === "true" ? "chaos" : "true"))}
                onBloodBurst={() => {
                  setBloodOverlayOn(true);
                  setBloodBurstSignal((n) => n + 1);
                }}
              />
              {e.kind === "character" && (
                <Link
                  to="/compare"
                  search={{ a: e.id }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border/70 bg-secondary/60 px-2.5 text-xs text-muted-foreground transition-colors hover:border-accent/60 hover:text-foreground"
                >
                  Compare
                </Link>
              )}
              <Link
                to="/profile"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border/70 bg-secondary/60 px-2.5 text-xs text-muted-foreground transition-colors hover:border-accent/60 hover:text-foreground"
              >
                Reading Hub
              </Link>
              <Link
                to="/silk"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border/70 bg-secondary/60 px-2.5 text-xs text-muted-foreground transition-colors hover:border-accent/60 hover:text-foreground"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Silk Studio
              </Link>
            </div>

            {/* Mobile series/season selector — left rail is desktop-only */}
            {e.kind === "character" && seasons.length > 0 && (
              <LayoutGroup id="dossier-mobile-seasons">
                <div className="mt-3 flex gap-1.5 overflow-x-auto min-[860px]:hidden [scrollbar-width:none]">
                  <button
                    onClick={() => {
                      setSeasonIdx(-1);
                      setSeasonNum(null);
                      setCtxSeason(null);
                      abilityCtx?.setSeasonScope(null, null);
                    }}
                    className={`isolate relative shrink-0 rounded-full px-3 py-1 text-[10px] uppercase transition-colors ${seasonIdx === -1 ? "text-accent-foreground" : "bg-secondary/70 text-muted-foreground"}`}
                  >
                    {seasonIdx === -1 &&
                      (animOn ? (
                        <motion.span
                          layoutId="dossier-season-pill"
                          transition={{ type: "spring", stiffness: 460, damping: 32, mass: 0.7 }}
                          className="absolute inset-0 -z-10 rounded-full bg-accent"
                          aria-hidden="true"
                        />
                      ) : (
                        <span
                          className="absolute inset-0 -z-10 rounded-full bg-accent"
                          aria-hidden="true"
                        />
                      ))}
                    Overview
                  </button>
                  {seasons.map((r, i) => (
                    <button
                      key={r.id}
                      onClick={() => {
                        setSeasonIdx(i);
                        setSeasonNum(null);
                        setCtxSeason(null);
                        abilityCtx?.setSeasonScope(r.series_id ?? null, null);
                      }}
                      className={`isolate relative shrink-0 rounded-full px-3 py-1 text-[10px] uppercase transition-colors ${seasonIdx === i ? "text-accent-foreground" : "bg-secondary/70 text-muted-foreground"}`}
                    >
                      {seasonIdx === i &&
                        (animOn ? (
                          <motion.span
                            layoutId="dossier-season-pill"
                            transition={{ type: "spring", stiffness: 460, damping: 32, mass: 0.7 }}
                            className="absolute inset-0 -z-10 rounded-full bg-accent"
                            aria-hidden="true"
                          />
                        ) : (
                          <span
                            className="absolute inset-0 -z-10 rounded-full bg-accent"
                            aria-hidden="true"
                          />
                        ))}
                      {r.series?.title}
                    </button>
                  ))}
                </div>
              </LayoutGroup>
            )}

            {/* Mobile/tablet tab bar — right rail is desktop-only */}
            <LayoutGroup id="dossier-mobile-tabs">
              <div className="mt-4 flex gap-1.5 min-[860px]:hidden" role="tablist">
                {TABS.map(([t, label]) => (
                  <button
                    key={t}
                    role="tab"
                    aria-selected={tab === t}
                    onClick={() => {
                      sfx.pop();
                      setTab(t);
                    }}
                    className={`isolate relative rounded-full px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider transition-colors ${tab === t ? "text-accent-foreground" : "bg-secondary/70 text-muted-foreground"}`}
                  >
                    {tab === t &&
                      (animOn ? (
                        <motion.span
                          layoutId="dossier-mobile-tab-pill"
                          transition={{ type: "spring", stiffness: 480, damping: 34, mass: 0.65 }}
                          className="absolute inset-0 -z-10 rounded-full bg-accent shadow-sm"
                          aria-hidden="true"
                        />
                      ) : (
                        <span
                          className="absolute inset-0 -z-10 rounded-full bg-accent"
                          aria-hidden="true"
                        />
                      ))}
                    {label.split(" /")[0]}
                  </button>
                ))}
              </div>
            </LayoutGroup>

            {/* Season intel */}
            {activeSeason && (
              <div className="mt-4 rounded-xl border border-border/60 bg-card/75 p-4 backdrop-blur-sm">
                <div className="flex flex-wrap items-center gap-2">
                  {resolvedRoles.length > 0 ? (
                    <RoleEmblemStrip roles={resolvedRoles} masked={masked} size="xs" showLabels />
                  ) : (
                    activeSeason.arc_role && (
                      <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-accent">
                        {activeSeason.arc_role}
                      </span>
                    )
                  )}
                  {activeSeason.status && (
                    <StatusTooltip label={activeSeason.status}>
                      <span className="rounded-full bg-secondary/70 px-2 py-0.5 text-[10px] uppercase text-muted-foreground">
                        {activeSeason.status}
                      </span>
                    </StatusTooltip>
                  )}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {activeSeason.role_in_series ?? "Missing role / story"}
                </p>
              </div>
            )}

            {/* Tab content with smooth exit/enter cross-fade */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${id}-${tab}`}
                initial={animOn ? { opacity: 0, y: 10 } : false}
                animate={{ opacity: 1, y: 0 }}
                exit={animOn ? { opacity: 0, y: -6 } : undefined}
                transition={{ duration: animOn ? 0.22 : 0, ease: [0.16, 1, 0.3, 1] }}
                className="relative mt-6 rounded-2xl border border-border/70 bg-card/80 p-5 backdrop-blur-md will-change-transform"
                style={
                  animOn
                    ? {
                        borderColor: `color-mix(in oklab, ${accent} 45%, transparent)`,
                        boxShadow: `0 0 24px -6px ${accent}, inset 0 0 0 1px color-mix(in oklab, var(--foreground) 4%, transparent)`,
                      }
                    : {}
                }
              >
                {tab === "lore" && (
                  <div className="space-y-4">
                    {e.description && (
                      <div>
                        <p
                          className={`whitespace-pre-line text-foreground/85 ${!descOpen && e.description.length > 700 ? "line-clamp-6" : ""}`}
                        >
                          {stripMerged(e.description)}
                        </p>
                        {e.description.length > 700 && (
                          <button
                            onClick={() => setDescOpen((o) => !o)}
                            className="mt-1 text-xs font-semibold uppercase tracking-widest text-accent hover:underline"
                          >
                            {descOpen ? "VER MENOS <<" : "VER MAS >>"}
                          </button>
                        )}
                      </div>
                    )}
                    {e.kind === "character" && (
                      <>
                        <StoryDossierPanel entity={e} variant={dossierVariant} />
                        <CodexNotesPanel entity={e} variant={dossierVariant} />
                      </>
                    )}
                    {scopedNotes.map((n) => (
                      <div key={n.id} className="border-l-2 border-accent/60 pl-3 text-sm">
                        <p>{stripMerged(n.text)}</p>
                        {n.source && (
                          <p className="mt-1 text-xs text-muted-foreground">From {n.source}</p>
                        )}
                      </div>
                    ))}
                    {!e.description && scopedNotes.length === 0 && (
                      <p className="text-sm text-muted-foreground">
                        No lore recorded for this selection.
                      </p>
                    )}
                  </div>
                )}
                {tab === "powers" &&
                  (() => {
                    const resolved = resolveCharacterSeasonAbilities({
                      entityAbilities: e.abilities,
                      rows: charAbilities ?? [],
                      seriesId: activeSeriesId,
                      seasonNumber: seasonNum,
                      allowedAbilityKeys: resolvedMeta?.sd.abilityKeys,
                    });
                    const orderedKeys = orderWithMainAbility(
                      resolved.active.map((a) => a.abilityKey),
                      chosenMainAbility,
                    );
                    const byKey = new Map(resolved.active.map((a) => [a.abilityKey, a]));
                    const orderedActive = orderedKeys
                      .map((k) => byKey.get(k))
                      .filter((x): x is (typeof resolved.active)[number] => Boolean(x));
                    return (
                      <div className="grid gap-4">
                        {orderedActive.length > 0 ? (
                          (() => {
                            const grouped = partitionByAbilitySector(orderedActive, (item) =>
                              abilityDef(item.abilityKey),
                            );
                            return (
                              <div className="grid gap-4">
                                {ABILITY_SECTOR_ORDER.map((sec) => {
                                  const list = grouped[sec];
                                  if (!list.length) return null;
                                  return (
                                    <section key={sec} data-sector={sec} className="grid gap-2">
                                      <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-1">
                                        <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">
                                          {ABILITY_SECTOR_LABELS[sec]}
                                        </h3>
                                        <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                                          {list.length}
                                        </span>
                                      </div>
                                      <div className="flex flex-wrap gap-2">
                                        {list.map((item) => {
                                          const def = abilityDef(item.abilityKey);
                                          const isAssigned =
                                            item.hasSeasonOverride ||
                                            item.origin === "carried" ||
                                            item.origin === "newly_acquired" ||
                                            (charAbilities ?? []).length > 0;
                                          const effectiveRank = isAssigned
                                            ? item.level
                                            : tierToIntrinsicRank(def.tier);
                                          const isSelected = abilityCtx?.abilityKey === def.key;
                                          return (
                                            <span
                                              key={item.canonKey}
                                              className="inline-flex items-center gap-1"
                                            >
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  sfx.pop();
                                                  abilityCtx?.selectAbility(def.key, {
                                                    rank: effectiveRank,
                                                    entityId: e.id,
                                                    seriesId: activeSeriesId,
                                                    seasonNumber: seasonNum,
                                                    triggerImpact: true,
                                                  });
                                                }}
                                                className={`rounded-full text-left transition ${
                                                  isSelected
                                                    ? "ring-2 ring-accent/70 ring-offset-1 ring-offset-black"
                                                    : ""
                                                }`}
                                                title={`Inspect ${def.label} (${abilityRankMeta(effectiveRank).label})`}
                                              >
                                                <AbilityBadge
                                                  name={item.abilityKey}
                                                  level={isAssigned ? item.level : undefined}
                                                  showRank={isAssigned}
                                                  characterName={e.name}
                                                />
                                              </button>
                                              <CharacterAbilityColorPicker
                                                characterName={e.name}
                                                abilityName={item.abilityKey}
                                                abilityLabel={def.label}
                                              />
                                            </span>
                                          );
                                        })}
                                      </div>
                                    </section>
                                  );
                                })}
                              </div>
                            );
                          })()
                        ) : (
                          <p className="text-sm text-muted-foreground">No abilities recorded.</p>
                        )}

                        {abilityProgression.length > 0 && (
                          <div className="rounded-xl border border-border/60 bg-background/55 p-3">
                            <div className="mb-2 flex items-center justify-between gap-2">
                              <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-accent">
                                Season Mastery Progression
                              </span>
                              <Link
                                to="/abilities"
                                className="text-[10px] uppercase tracking-widest text-muted-foreground hover:text-accent"
                              >
                                Open FX Engine →
                              </Link>
                            </div>
                            <div className="grid gap-2">
                              {abilityProgression.map((group) => {
                                const def = abilityDef(group.displayKey);
                                return (
                                  <div
                                    key={group.canonKey}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-secondary/40 px-2.5 py-2"
                                  >
                                    <div className="flex items-center gap-2">
                                      <span
                                        className="h-2 w-2 shrink-0 rounded-full"
                                        style={{ background: def.color }}
                                      />
                                      <span className="text-xs font-medium text-foreground">
                                        {def.label}
                                      </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {group.steps.map((step, sIdx) => {
                                        const activeStep =
                                          (step.seriesId ?? null) === activeSeriesId &&
                                          (step.seasonNumber ?? null) === seasonNum;
                                        return (
                                          <span
                                            key={step.id}
                                            className="inline-flex items-center gap-1"
                                          >
                                            {sIdx > 0 && (
                                              <span className="text-[10px] text-muted-foreground">
                                                →
                                              </span>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const idx = seasons.findIndex(
                                                  (s) => s.series_id === step.seriesId,
                                                );
                                                setSeasonIdx(idx);
                                                setSeasonNum(step.seasonNumber);
                                                setCtxSeason(
                                                  step.seriesId
                                                    ? `${step.seriesTitle} ${step.seasonLabel}`
                                                    : null,
                                                );
                                                abilityCtx?.selectAbility(def.key, {
                                                  rank: step.level,
                                                  entityId: e.id,
                                                  seriesId: step.seriesId,
                                                  seasonNumber: step.seasonNumber,
                                                  triggerImpact: true,
                                                });
                                              }}
                                              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] transition ${
                                                activeStep
                                                  ? "border-accent bg-accent/20 text-accent"
                                                  : "border-border/70 bg-background/60 text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                                              }`}
                                            >
                                              <span>
                                                {step.seriesId
                                                  ? `${step.seriesTitle.replace(/^The\s+/i, "")} ${step.seasonLabel}`
                                                  : step.seasonLabel}
                                              </span>
                                              <AbilityRankPips rank={step.level} compact />
                                            </button>
                                          </span>
                                        );
                                      })}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                        {e.kind === "character" && (
                          <div className="space-y-3 pt-1">
                            <SeasonStatCharts
                              stats={e.stats}
                              seasonKey={
                                activeSeriesId && seasonNum
                                  ? `${activeSeriesId}:${seasonNum}`
                                  : null
                              }
                              seasonLabel={
                                ctxSeason ??
                                (activeSeriesId
                                  ? `${seriesTitleMap.get(activeSeriesId) ?? "Series"} · ${
                                      seasonNum ? `S${seasonNum}` : "All seasons"
                                    }`
                                  : "Overview")
                              }
                              characterName={e.name}
                              variant="classic"
                              comparingSeasons={comparingSeasons}
                              onToggleCompare={() => setComparingSeasons((v) => !v)}
                            />
                            <AnimatePresence initial={false}>
                              {comparingSeasons && (
                                <motion.div
                                  key="classic-season-stat-comparison"
                                  initial={animOn ? { opacity: 0, height: 0 } : false}
                                  animate={{ opacity: 1, height: "auto" }}
                                  {...(animOn ? { exit: { opacity: 0, height: 0 } } : {})}
                                  transition={{
                                    duration: animOn ? 0.32 : 0,
                                    ease: [0.16, 1, 0.3, 1],
                                  }}
                                  className="overflow-hidden"
                                >
                                  <SeasonStatComparison
                                    entity={e}
                                    seriesList={allSeries}
                                    memberships={memberships}
                                    activeSeasonKey={
                                      activeSeriesId && seasonNum
                                        ? `${activeSeriesId}:${seasonNum}`
                                        : "all"
                                    }
                                    abilities={resolved.active.map((item) => ({
                                      name: item.abilityKey,
                                      label: abilityDef(item.abilityKey).label,
                                    }))}
                                    variant="nexus"
                                    onClose={() => setComparingSeasons(false)}
                                  />
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                {tab === "bonds" && (
                  <div className="grid gap-2">
                    {seasons.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between rounded-lg bg-secondary/50 px-3 py-2 text-xs"
                      >
                        <span className="font-medium">{r.series?.title}</span>
                        <span className="text-muted-foreground">
                          {r.arc_role ?? r.role_in_series ?? r.status}
                        </span>
                      </div>
                    ))}
                    {seasons.length === 0 && (
                      <p className="text-sm text-muted-foreground">No bonds recorded.</p>
                    )}
                  </div>
                )}
                {tab === "progress" && e.kind === "character" && (
                  <div className="mb-4">
                    <StatusHistoryTimeline
                      entity={e}
                      memberships={memberships}
                      seriesList={allSeries}
                      variant="classic"
                      onSelectSeason={({ seriesId: sid, seasonNumber: sNum }) => {
                        const idx = seasons.findIndex((s) => s.series_id === sid);
                        if (idx >= 0) setSeasonIdx(idx);
                        setSeasonNum(sNum);
                        const title = seriesTitleMap.get(sid) ?? "Series";
                        setCtxSeason(sNum ? `${title} S${sNum}` : title);
                      }}
                    />
                  </div>
                )}
                {tab === "progress" && ui.showJourneyGraph && seasons.length > 0 && (
                  <div className="mb-4">
                    <JourneyBars rows={journeyRows} />
                  </div>
                )}
                {tab === "progress" && seasons.length > 0 && (
                  <CompareJourney
                    baseName={e.name}
                    baseRows={journeyRows}
                    others={(allChars ?? []).filter((c) => c.id !== id)}
                  />
                )}
                {tab === "progress" && abilityProgression.length > 0 && (
                  <div className="mb-4 rounded-xl border border-border/60 bg-background/55 p-3">
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-accent">
                      Ability Mastery Across Seasons
                    </p>
                    <div className="grid gap-2">
                      {abilityProgression.map((group) => {
                        const def = abilityDef(group.displayKey);
                        return (
                          <div
                            key={group.canonKey}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-secondary/45 px-3 py-2 text-xs"
                          >
                            <span className="font-medium text-foreground">{def.label}</span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {group.steps.map((step, sIdx) => (
                                <span key={step.id} className="inline-flex items-center gap-1">
                                  {sIdx > 0 && (
                                    <span className="text-[10px] text-muted-foreground">→</span>
                                  )}
                                  <span className="inline-flex items-center gap-1 rounded border border-border/70 bg-card/70 px-1.5 py-0.5 text-[10px]">
                                    <span>
                                      {step.seriesId
                                        ? `${step.seriesTitle.replace(/^The\s+/i, "")} ${step.seasonLabel}`
                                        : step.seasonLabel}
                                    </span>
                                    <AbilityRankPips rank={step.level} compact showLabel />
                                  </span>
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                {tab === "progress" && (
                  <ul className="grid gap-1.5 text-xs">
                    {seasons.map((r, i) => (
                      <li
                        key={r.id}
                        className="flex items-center gap-2 rounded-lg bg-secondary/45 px-3 py-2"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            background: `hsl(${SEASON_HUES[i % SEASON_HUES.length]} 85% 60%)`,
                          }}
                        />
                        <span className="font-medium">{r.series?.title}</span>
                        <span className="ml-auto text-muted-foreground">{r.status}</span>
                      </li>
                    ))}
                    {seasons.length === 0 && (
                      <li className="text-sm text-muted-foreground">No series data.</li>
                    )}
                  </ul>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* RIGHT — render + far-right edge tabs */}
        <div className="relative hidden min-h-0 min-[860px]:block">
          {e.image_url ? (
            <div className="absolute inset-0 flex items-end justify-center overflow-hidden pr-12">
              <div
                className="absolute inset-0"
                style={{
                  background: `radial-gradient(ellipse at 50% 80%, ${accent} 0%, transparent 66%)`,
                  opacity: 0.22,
                }}
              />
              <motion.img
                key={e.id}
                initial={animOn ? { opacity: 0, x: 24 } : false}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                width={480}
                height={640}
                src={e.image_url}
                alt={e.name}
                className="relative h-[92%] w-auto max-w-full origin-bottom object-contain object-top transition-transform duration-500 ease-out will-change-transform hover:scale-[1.03] motion-reduce:transition-none motion-reduce:hover:scale-100 [mask-image:linear-gradient(to_top,black_62%,transparent_100%)]"
              />
            </div>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center overflow-hidden pr-12">
              <img
                src={dossierFallbackPlate}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover object-center opacity-55 dark:opacity-40"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-background via-background/45 to-background/60"
                aria-hidden="true"
              />
              {mainAbilityIconKey && (
                <motion.div
                  key={`${e.id}-${mainAbilityIconKey}`}
                  initial={animOn ? { opacity: 0, scale: 0.92 } : false}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="relative grid h-44 w-44 place-items-center rounded-full border bg-card/85 shadow-2xl backdrop-blur-md"
                  style={{
                    borderColor: customLook?.c2
                      ? `${customLook.c2}99`
                      : "color-mix(in oklab, var(--foreground) 20%, transparent)",
                    boxShadow: `0 0 56px color-mix(in oklab, ${accent} 32%, transparent)`,
                  }}
                >
                  <NexusAbilitySymbol
                    name={mainAbilityIconKey}
                    characterName={e.name}
                    className="h-24 w-24"
                  />
                </motion.div>
              )}
            </div>
          )}
          <LayoutGroup id="dossier-right-rail">
            <nav
              className="absolute right-0 top-0 flex h-full w-12 flex-col border-l border-border/60 bg-card/70 backdrop-blur-sm"
              aria-label="Sections"
            >
              {TABS.map(([t, label], i) => (
                <button
                  key={t}
                  onClick={() => {
                    sfx.pop();
                    setTab(t);
                  }}
                  className="group relative flex h-full flex-1 items-center justify-center"
                  aria-label={label}
                >
                  {tab === t ? (
                    animOn ? (
                      <motion.span
                        layoutId="dossier-rail-indicator"
                        transition={{ type: "spring", stiffness: 460, damping: 32, mass: 0.7 }}
                        className="absolute left-0 top-1/2 h-10 w-[3px] -translate-y-1/2 rounded-r"
                        style={{
                          background: accent,
                          boxShadow: `0 0 10px ${accent}`,
                        }}
                        aria-hidden="true"
                      />
                    ) : (
                      <span
                        className="absolute left-0 top-1/2 h-10 w-[3px] -translate-y-1/2 rounded-r"
                        style={{ background: accent }}
                        aria-hidden="true"
                      />
                    )
                  ) : (
                    <span
                      className="absolute left-0 top-1/2 h-6 w-[2px] -translate-y-1/2 rounded-r transition-colors group-hover:opacity-70"
                      style={{
                        background: "color-mix(in oklab, var(--foreground) 18%, transparent)",
                      }}
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className="text-[9px] font-bold uppercase tracking-[0.2em] transition-colors"
                    style={{
                      writingMode: "vertical-rl",
                      color:
                        tab === t
                          ? accent
                          : "color-mix(in oklab, var(--foreground) 50%, transparent)",
                    }}
                  >
                    {label}
                  </span>
                  <span className="absolute right-1 top-1/2 grid h-5 w-5 -translate-y-1/2 place-items-center rounded-full border border-border/70 bg-background/75 text-[8px] text-muted-foreground tabular-nums">
                    {i + 1}
                  </span>
                </button>
              ))}
            </nav>
          </LayoutGroup>
        </div>
      </main>
      {isStaff && editingSeason && (
        <SeasonEditor
          open
          onClose={() => setEditingSeason(false)}
          entity={e}
          seasonKey={activeSeriesId ? `${activeSeriesId}:${seasonNum ?? 1}` : null}
          seasonLabel={
            ctxSeason ??
            (activeSeriesId
              ? `${seriesTitleMap.get(activeSeriesId) ?? "Series"} · S${seasonNum ?? 1}`
              : "All seasons")
          }
          seriesCards={(allSeries ?? []).map((s) => ({
            id: s.id,
            title: s.title,
            seasons: seriesSeasonNames(s),
          }))}
          onSeasonChange={(next) => {
            if (!next) {
              setSeasonIdx(-1);
              setSeasonNum(null);
              setCtxSeason(null);
            } else {
              const idx = seasons.findIndex((s) => s.series_id === next.seriesId);
              setSeasonIdx(idx);
              setSeasonNum(next.n);
              const title = seriesTitleMap.get(next.seriesId) ?? "Series";
              setCtxSeason(`${title} S${next.n}`);
            }
          }}
          onSaved={() => {
            void invalidateArchive(qc);
          }}
        />
      )}
    </div>
  );
}
