import { canonCharacterFor, isCanonOnlyId } from "@/lib/story-dataset";
import { seasonJourneyRows } from "@/lib/journey";
import { JourneyLine } from "@/components/journey-line";
import {
  lazy,
  memo,
  Suspense,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type TouchEvent as ReactTouchEvent,
} from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, type MotionStyle } from "framer-motion";
import { useAppMotion } from "@/hooks/use-app-motion";
import { useProgressiveList } from "@/hooks/use-progressive-list";
import {
  BookOpen,
  FileDown,
  GitCompareArrows,
  GitMerge,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useWebMCP } from "use-webmcp-tool";
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin } from "@/hooks/use-admin";
import {
  entitiesQuery,
  entityByIdQuery,
  getMergedSecondaryIds,
  matchesSearch,
  notesQuery,
  resolveEntityId,
  type Entity,
} from "@/lib/entities";
import { sfx } from "@/lib/scu-audio";
import { runWebMCPTool } from "@/lib/webmcp-telemetry";
import { useSectionStyle } from "@/hooks/use-typography";
import { EntityDialog } from "./entity-dialog";
import { EntityGridSkeleton } from "./route-skeleton";
import { EntityLinks } from "./entity-links";
import { SeriesAppearances } from "./series-appearances";
import { characterSeriesQuery, seriesQuery } from "@/lib/series";
import { setNavHidden } from "@/lib/nav-visibility";
import { MergeEntityDialog } from "./merge-entity-dialog";
import { SketchGallery } from "./sketch-gallery";
import { StatRadar } from "./stat-radar";
import { CompareSentinel } from "./compare-sentinel";
import { CharacterRelationships, OrgHierarchy } from "./lineage-panel";
import { AbilityCardCanvas } from "./ability-canvas";
import { KineticText } from "./kinetic-text";
import { useUiToggles } from "@/lib/ui-toggles";
import { isFavorite, toggleFavorite } from "@/lib/favorites";
import { Heart } from "lucide-react";
import { AbilityBadge, AbilityBadgeRow } from "./ability-badge";
import { NexusAbilitySymbol } from "./nexus-ability-symbol";
import {
  getMainAbilityForCharacter,
  orderWithMainAbility,
  resolveMainAbilityKey,
  useCodexCards,
} from "@/lib/codex-cards";
import { AbilityCustomEmblem } from "./ability-custom-emblem";
import { AbilityRankPips } from "./ability-rank-pips";
import { resolveCustomAbilityEmblem } from "@/lib/ability-emblem-resolver";
import {
  abilityRankMeta,
  buildAbilityRankMap,
  parseAbilityRank,
  resolveAssignedAbilityRank,
  tierToIntrinsicRank,
} from "@/lib/ability-rank";
import { ABILITY_GROUP_LABELS, abilityDef, sortAbilities } from "@/lib/abilities";
import {
  ABILITY_SECTOR_LABELS,
  ABILITY_SECTOR_ORDER,
  partitionByAbilitySector,
} from "@/lib/ability-branch";
import { invalidateArchive } from "@/lib/archive-sync";
import { useAbilityRegistryVersion } from "@/hooks/use-ability-registry";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { animationClass, tierDef } from "@/lib/character-tier";
import { SpoilerToggle, useSpoilerMask } from "@/lib/spoiler-mask";
import type { DossierGroup } from "@/lib/export-dossier";
import { getCombatStats } from "@/lib/combat-stats";
import { NexusExplorer } from "./nexus-explorer";
import { NexusView } from "./nexus-view";
import { useUiStyle } from "@/lib/ui-style";
import { NamedAlongside, StoryDossierPanel } from "@/components/story-dossier-panel";
import { CodexNotesPanel } from "@/components/codex-notes-panel";
import { useDossierVariant } from "@/hooks/use-dossier-variant";
import { UiStylePicker } from "@/components/ui-style-picker";
import { StatusTooltip } from "@/components/status-tooltip";
import { StatusHistoryTimeline } from "@/components/status-history-timeline";
import { Character3dFrame } from "@/components/character-3d-frame";
import { useIsManga } from "@/hooks/use-ui-mode";
import { ArchiveSkeleton } from "@/components/archive-skeleton";
import { MangaPanel } from "./manga-primitives";
import { GroupGenreEmblem } from "@/components/group-emblem";
import { RoleEmblemStrip, RoleMultiPicker } from "@/components/role-emblem";
import { resolveEntityEmblemRoles } from "@/lib/role-emblems";
import { syncEntityRoles } from "@/lib/role-sync";

import {
  DOSSIER_GENDERS,
  DOSSIER_ROLES,
  DOSSIER_STATUSES,
  resolveDossierMeta,
} from "@/lib/nexus-season";
import { projectSeasonRoster } from "@/lib/nexus-roster";
import { MinimalCastView } from "@/components/minimal-cast-view";
import {
  CAST_GROUPS,
  castMemberFor,
  filterByCastGroup,
  sortByStoryOrder,
  type CastGroup,
} from "@/lib/scu-cast";
import { collectBloodlineBuckets, matchesBloodline } from "@/lib/bloodline-filter";
import { seriesSeasonNames } from "@/lib/series-seasons";
import { NexusRosterEditor } from "@/components/nexus-roster-editor";
import { SeasonEditor } from "@/components/nexus-dossier";
import {
  LoreBreadcrumb,
  useLoreBreadcrumbParent,
  type LoreBreadcrumbSegment,
} from "@/components/lore-breadcrumb";
import {
  getReadingEntry,
  normalizeTrackerKey,
  onReadingTrackerChange,
  readAllTrackerEntries,
} from "@/lib/reading-tracker";
import { ReadingTrackerControl } from "@/components/reading-tracker-control";

// Manga-only layout (~200 KB); other styles never download it.
const MangaEntitySpread = lazy(() =>
  import("./manga-view").then((m) => ({ default: m.MangaEntitySpread })),
);
// The spreads render their own <main>, so the placeholder keeps that landmark while loading.
function MangaSpreadFallback() {
  return (
    <main>
      <ArchiveSkeleton />
    </main>
  );
}

const statusClass: Record<string, string> = {
  Alive: "text-status-alive",
  Active: "text-status-alive",
  Dead: "text-status-dead",
  Missing: "text-status-legend",
  "Presumed Dead": "text-status-legend",
  Sealed: "text-amber-300",
  Inactive: "text-status-neutral",
  Unknown: "text-status-neutral",
  Legend: "text-status-legend",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <StatusTooltip label={status}>
      <span
        data-spoiler="char"
        className={`inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] ${statusClass[status] ?? "text-status-neutral"}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        {status}
      </span>
    </StatusTooltip>
  );
}

/** Single-instance theme-song player — only one card track plays at a time. */
let activeAudio: HTMLAudioElement | null = null;
function toggleThemeSong(url: string) {
  if (activeAudio && !activeAudio.paused) {
    activeAudio.pause();
    activeAudio = null;
    return;
  }
  const audio = new Audio(url);
  audio.volume = 0.6;
  audio.onended = () => {
    if (activeAudio === audio) activeAudio = null;
  };
  activeAudio = audio;
  void audio.play().catch(() => {
    activeAudio = null;
  });
}

export function ThemeSongButton({ url }: { url: string }) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const check = () => setPlaying(!!activeAudio && !activeAudio.paused);
    const t = setInterval(check, 400);
    return () => clearInterval(t);
  }, []);
  return (
    <button
      aria-label={playing ? "Pause theme song" : "Play theme song"}
      title={playing ? "Pause theme song" : "Play theme song"}
      onClick={(ev) => {
        ev.stopPropagation();
        toggleThemeSong(url);
      }}
      className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-secondary text-muted-foreground hover:text-foreground"
    >
      {playing ? (
        <span className="text-[10px] font-bold">❚❚</span>
      ) : (
        <span className="text-[10px] font-bold">▶</span>
      )}
    </button>
  );
}

const Avatar = memo(function Avatar({ e, size }: { e: Entity; size: string }) {
  const codexCards = useCodexCards();
  if (e.image_url) {
    return (
      <div className={`${size} aspect-square shrink-0 overflow-hidden rounded-xl bg-secondary`}>
        <img
          src={e.image_url}
          alt={e.name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }
  if (e.kind !== "character") {
    const sealSize = size.includes("10") ? "sm" : "md";
    return (
      <div className={`${size} grid aspect-square shrink-0 place-items-center`}>
        <GroupGenreEmblem entity={e} variant="seal" size={sealSize} className="h-full w-full" />
      </div>
    );
  }
  const mainKey = resolveMainAbilityKey(codexCards, e, sortAbilities(e.abilities ?? []));
  if (mainKey) {
    const def = abilityDef(mainKey);
    return (
      <div
        className={`${size} grid aspect-square shrink-0 place-items-center rounded-xl border border-border/50 bg-secondary`}
        style={
          def.color
            ? {
                borderColor: `${def.color}55`,
                background: `radial-gradient(circle at 50% 50%, ${def.color}22, transparent 78%)`,
              }
            : undefined
        }
        title={def.label}
      >
        <NexusAbilitySymbol name={mainKey} characterName={e.name} className="h-3/5 w-3/5" />
      </div>
    );
  }
  return (
    <div
      className={`${size} grid aspect-square shrink-0 place-items-center rounded-xl bg-secondary font-display text-2xl text-muted-foreground`}
    >
      {e.name[0]}
    </div>
  );
});

const ALTER_EGOS: Record<string, string> = { ethan: "Elizah", elizah: "Ethan" };

const CardBody = memo(function CardBody({
  e,
  showKind,
  seriesId,
  seasonNumber,
}: {
  e: Entity;
  showKind: boolean;
  seriesId?: string | undefined;
  seasonNumber?: number | undefined;
}) {
  const tier = tierDef(e.character_tier);
  const theme = e.theme_color ?? tier?.color ?? null;
  // Role tags follow the shared "characters" spoiler mask (Admin panel), like every style.
  const hideSpoilers = useSpoilerMask("characters");
  const meta =
    e.kind === "character"
      ? resolveDossierMeta(e, seriesId || null, seriesId ? seasonNumber : null)
      : null;
  const roleText = meta?.role || e.role;
  const genderText = meta?.gender;
  const codexCards = useCodexCards();
  const mainAbility = e.kind === "character" ? getMainAbilityForCharacter(codexCards, e) : null;
  const emblemRoles =
    e.kind === "character"
      ? resolveEntityEmblemRoles(e, {
          seriesId: seriesId || null,
          seasonNumber: seriesId ? (seasonNumber ?? null) : null,
        })
      : [];
  return (
    <div className="min-w-0 flex-1 text-left">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <StatusBadge status={meta?.status || e.status} />
        {tier && (
          <StatusTooltip label={tier.label}>
            <span
              className="inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
              style={{
                color: tier.color,
                borderColor: `${tier.color}66`,
                background: `${tier.color}14`,
                boxShadow: `0 0 8px ${tier.color}33`,
              }}
            >
              {tier.label}
            </span>
          </StatusTooltip>
        )}
        {!hideSpoilers && e.kind !== "character" ? (
          <GroupGenreEmblem entity={e} variant="badge" size="xs" />
        ) : !hideSpoilers && (e.category || showKind) ? (
          <span
            data-spoiler="char"
            className="text-[11px] uppercase tracking-widest text-muted-foreground"
          >
            {e.category ?? e.kind}
          </span>
        ) : null}
        {!hideSpoilers && genderText && (
          <span
            data-spoiler="char"
            className="rounded border border-border/70 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground"
          >
            {genderText}
          </span>
        )}
        {hideSpoilers && (
          <span className="text-[11px] uppercase tracking-widest text-muted-foreground">
            Role hidden
          </span>
        )}
      </div>
      <h2
        className="mt-1 truncate text-2xl font-medium"
        style={theme ? { color: theme } : undefined}
      >
        {e.name}
      </h2>
      <p data-spoiler="char" className="truncate text-sm text-muted-foreground">
        {[meta?.codename || e.alias, emblemRoles.length === 0 ? roleText : null]
          .filter(Boolean)
          .join(" · ") || (emblemRoles.length > 0 ? "" : "—")}
      </p>
      {emblemRoles.length > 0 && (
        <div className="mt-1">
          <RoleEmblemStrip roles={emblemRoles} masked={hideSpoilers} size="xs" max={4} showLabels />
        </div>
      )}
      {e.kind === "character" &&
        (meta?.bloodline || (e.stats as Record<string, string> | null)?.["bloodline"]) && (
          <p
            data-spoiler="char"
            className="truncate text-[11px] uppercase tracking-widest text-accent/80"
          >
            {meta?.bloodline || (e.stats as Record<string, string>)["bloodline"]}
          </p>
        )}
      {e.kind === "character" && (e.abilities?.length ?? 0) > 0 && (
        <div data-spoiler="char" className="mt-1.5">
          <AbilityBadgeRow
            abilities={orderWithMainAbility(sortAbilities(e.abilities ?? []), mainAbility)}
            max={3}
            characterName={e.name}
          />
        </div>
      )}
    </div>
  );
});

/** Opened state: the card shifts to the top-left corner, details open beside it. */
/** Narrative trajectory: prominence score per series from arc_role/status. */
function JourneyGraph({ rows }: { rows: Parameters<typeof seasonJourneyRows>[0] }) {
  return <JourneyLine lines={[{ name: "Journey", rows }]} />;
}

/** Description with "VER MAS >>" expand for overflowing text. */
function DescriptionBlock({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 700;
  return (
    <div>
      <p
        className={`whitespace-pre-line text-foreground/85 ${!open && long ? "line-clamp-6" : ""}`}
      >
        {text}
      </p>
      {long && (
        <button
          onClick={() => setOpen((o) => !o)}
          className="mt-1 text-xs font-semibold uppercase tracking-widest text-accent hover:underline"
        >
          {open ? "VER MENOS <<" : "VER MAS >>"}
        </button>
      )}
    </div>
  );
}

function DetailOverlay({
  e,
  from,
  onClose,
  isAdmin,
  onOpen,
}: {
  e: Entity;
  from: DOMRect | null;
  onClose: () => void;
  isAdmin: boolean;
  onOpen: (target: Entity) => void;
}) {
  const { motionActive, spec } = useAppMotion();
  const qc = useQueryClient();
  const dossierVariant = useDossierVariant();
  useAbilityRegistryVersion();
  const { data: notes } = useQuery(notesQuery(e.id));
  const rawStats = (e.stats as Record<string, unknown>) ?? {};
  const meta = resolveDossierMeta(e);
  const stats = Object.entries(rawStats).filter(
    ([k, v]) =>
      k !== "real_name" &&
      k !== "bloodline" &&
      k !== "dossier" &&
      k !== "weapons" &&
      k !== "gender" &&
      k !== "roles" &&
      k !== "teamRoles" &&
      (typeof v === "string" || typeof v === "number"),
  ) as [string, string | number][];
  const realName = typeof rawStats["real_name"] === "string" ? rawStats["real_name"] : undefined;
  const bloodline = meta.bloodline || undefined;
  const gender = meta.gender || undefined;
  const weapons = meta.weapons;
  // Ethan and Elizah are alter egos of each other — the only cards with a switch.
  const alterName = ALTER_EGOS[e.name.toLowerCase()];
  const { data: alterEntity } = useQuery({
    queryKey: ["alter-ego", alterName],
    enabled: !!alterName,
    queryFn: async () => {
      const { data } = await supabase
        .from("entities")
        .select("*")
        .eq("kind", "character")
        .ilike("name", alterName!)
        .limit(1)
        .maybeSingle();
      return (data as Entity | null) ?? null;
    },
  });
  const combat = e.kind === "character" ? getCombatStats(e.stats) : null;
  const [comparing, setComparing] = useState(false);
  const [editingRoles, setEditingRoles] = useState(false);
  const [savingRoles, setSavingRoles] = useState(false);
  const [journeyCompareId, setJourneyCompareId] = useState("");
  const [dossierTab, setDossierTab] = useState<"lore" | "powers" | "bonds" | "progress">("lore");
  const [seasonIdx, setSeasonIdx] = useState(0);
  const { data: seriesRows } = useQuery({
    ...characterSeriesQuery(e.id),
    enabled: e.kind === "character",
  });
  const { data: allSeries } = useQuery({ ...seriesQuery, enabled: e.kind === "character" });
  const [openSeries, setOpenSeries] = useState<string | null>(null);
  const [ctxSeason, setCtxSeason] = useState<string | null>(null);
  const { data: charAbilities } = useQuery({
    queryKey: ["character-abilities", e.id],
    enabled: e.kind === "character",
    queryFn: async () => {
      const allIds = [e.id, ...getMergedSecondaryIds(e.id)];
      const { data } = await supabase
        .from("character_abilities")
        .select("*")
        .in("entity_id", allIds);
      return data ?? [];
    },
  });
  const abilityRankMap = useMemo(
    () => buildAbilityRankMap(charAbilities ?? [], { includePriorSeasons: true }),
    [charAbilities],
  );
  const { data: allChars } = useQuery({
    ...entitiesQuery(["character"]),
    enabled: e.kind === "character" && dossierTab === "progress",
  });
  const { data: compareRows } = useQuery({
    ...characterSeriesQuery(journeyCompareId),
    enabled: !!journeyCompareId,
  });
  const compareSeasons = (compareRows ?? []).filter((r) => r.series);
  const uiToggles = useUiToggles();
  const seasons = (seriesRows ?? []).filter((r) => r.series);
  const SEASON_HUES = [262, 200, 150, 20, 340, 90, 180];
  const seasonHue =
    seasonIdx >= 0 && seasons.length ? SEASON_HUES[seasonIdx % SEASON_HUES.length] : null;
  const [abilityInfo, setAbilityInfo] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [style, setStyle] = useState<CSSProperties>({});
  useEffect(() => {
    sfx.tierReveal(e.character_tier);
  }, [e.id, e.character_tier]);
  useEffect(() => {
    const k = (ev: KeyboardEvent) => ev.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  useEffect(() => {
    if (!from) return;
    const target = { x: window.innerWidth < 640 ? 16 : 24, y: window.innerWidth < 640 ? 96 : 104 };
    const fromX = `${from.left - target.x}px`;
    const fromY = `${from.top - target.y}px`;
    setStyle((prev) => {
      const p = prev as Record<string, string>;
      if (p["--from-x"] === fromX && p["--from-y"] === fromY) return prev;
      return {
        "--from-x": fromX,
        "--from-y": fromY,
        "--from-s": "1",
      } as CSSProperties;
    });
  }, [from]);

  const exportPdf = async () => {
    setExporting(true);
    try {
      let groups: DossierGroup[] = [];
      try {
        const { data: links } = await supabase
          .from("entity_memberships")
          .select("character_id, group_id, status")
          .or(`character_id.eq.${e.id},group_id.eq.${e.id}`);
        const ids = [
          ...new Set(
            (links ?? []).map((l) => (l.character_id === e.id ? l.group_id : l.character_id)),
          ),
        ];
        if (ids.length) {
          const { data: ents } = await supabase
            .from("entities")
            .select("id,name,kind,status")
            .in("id", ids);
          const byId = new Map((ents ?? []).map((x) => [x.id, x]));
          const mapped: (DossierGroup | null)[] = (links ?? []).map((l) => {
            const other = l.character_id === e.id ? l.group_id : l.character_id;
            const g = byId.get(other);
            return g ? { name: g.name, kind: g.kind, status: l.status ?? g.status } : null;
          });
          groups = mapped.filter((x): x is DossierGroup => x !== null);
        }
      } catch {
        /* memberships table may not exist yet */
      }
      const { exportDossierPdf } = await import("@/lib/export-dossier");
      await exportDossierPdf(e, groups);
      sfx.add();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "PDF export failed");
    } finally {
      setExporting(false);
    }
  };

  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (ev: ReactTouchEvent) => {
    const t = ev.touches[0];
    if (t) touch.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (ev: ReactTouchEvent) => {
    const s = touch.current;
    touch.current = null;
    const t = ev.changedTouches[0];
    if (!s || !t) return;
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    // Swipe-to-close only fires when the dossier is already scrolled to the top —
    // mid-content scrolls must never dismiss it. A long horizontal flick still works anywhere.
    const atTop = (scrollRef.current?.scrollTop ?? 0) <= 2;
    if ((atTop && dy > 110 && Math.abs(dx) < 60) || Math.abs(dx) > 140) onClose();
  };

  const scrollRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, []);
  // Hide all navigation while the dossier is open.
  useEffect(() => {
    setNavHidden(true);
    return () => setNavHidden(false);
  }, []);

  return (
    <motion.div
      ref={scrollRef}
      initial={motionActive ? { opacity: 0 } : false}
      animate={{ opacity: 1, transition: motionActive ? { duration: 0.18 } : { duration: 0 } }}
      {...(motionActive ? { exit: { opacity: 0, transition: { duration: 0.15 } } } : {})}
      className="fixed inset-0 z-30 overflow-hidden bg-background"
      onClick={onClose}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      style={
        (seasonHue
          ? { boxShadow: `inset 0 0 140px hsl(${seasonHue} 85% 55% / .14)` }
          : {}) as MotionStyle
      }
    >
      {/* Tactical HUD frame — grid, corner crosshairs, coordinate readout */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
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
          className={`pointer-events-none absolute h-5 w-5 border-border/60 ${pos}`}
        />
      ))}
      <span className="pointer-events-none absolute left-4 top-4 font-mono text-[9px] uppercase tracking-widest text-muted-foreground/60">
        SCU // {e.name.slice(0, 12).toUpperCase()} —{" "}
        {String(Math.max(seasonIdx + 1, 1)).padStart(2, "0")} /{" "}
        {String(Math.max(seasons.length, 1)).padStart(2, "0")}
      </span>
      <div
        className="relative grid h-full grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)_350px]"
        onClick={(ev) => ev.stopPropagation()}
      >
        {/* Column 1 — series & season accordion carousel */}
        <aside className="hidden h-full flex-col border-r border-border/50 bg-card/75 p-3 lg:flex">
          <p className="mb-3 px-1 font-display text-lg tracking-widest text-accent">SCU</p>
          <div ref={railRef} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
            {/* Overview thumb */}
            <button
              onClick={() => setSeasonIdx(-1)}
              className={`flex items-center gap-2 rounded-lg border p-2 text-left transition-all ${seasonIdx === -1 ? "border-accent/70 bg-secondary/80" : "border-border/50 bg-secondary/40 hover:bg-secondary/70"}`}
              style={
                seasonIdx === -1
                  ? {
                      borderLeft: "3px solid var(--accent)",
                      boxShadow: "0 0 14px color-mix(in oklab, var(--accent) 30%, transparent)",
                    }
                  : {}
              }
            >
              <span className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-secondary">
                {e.image_url ? (
                  <img
                    src={e.image_url}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Avatar e={e} size="h-10 w-10" />
                )}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold uppercase tracking-wide">
                  {e.name}
                </span>
                <span className="block text-[9px] uppercase text-muted-foreground">Overview</span>
              </span>
            </button>
            {/* Universe series accordion — expand a series to pick a season */}
            {(allSeries ?? []).map((s) => {
              const hue = SEASON_HUES[(allSeries ?? []).indexOf(s) % SEASON_HUES.length];
              const open = openSeries === s.id;
              const seasonList = s.season_names?.length
                ? s.season_names
                : s.season_count
                  ? Array.from({ length: s.season_count }, (_, i) => `Season ${i + 1}`)
                  : ["Season 1"];
              // Does this character belong to this series?
              const memberIdx = seasons.findIndex(
                (r) => r.series?.id === s.id || r.series?.title === s.title,
              );
              const member = memberIdx >= 0 ? seasons[memberIdx] : null;
              const pickSeason = (label: string) => {
                setCtxSeason(label);
                if (memberIdx >= 0) setSeasonIdx(memberIdx);
                else setSeasonIdx(-1);
              };
              return (
                <div key={s.id} className="overflow-hidden rounded-lg border border-border/50">
                  <button
                    onClick={() => setOpenSeries(open ? null : s.id)}
                    className={`flex w-full items-center gap-2 p-2 text-left transition-all ${open ? "bg-secondary/80" : "bg-secondary/40 hover:bg-secondary/70"}`}
                    style={{
                      borderLeft: `3px solid hsl(${hue} 85% 60%)`,
                      ...(open ? { boxShadow: `0 0 14px hsl(${hue} 85% 60% / .3)` } : {}),
                    }}
                  >
                    <span className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-secondary">
                      {s.cover_image_url ? (
                        <img
                          src={s.cover_image_url}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="grid h-full w-full place-items-center text-[9px] uppercase text-muted-foreground">
                          {s.title.slice(0, 2)}
                        </span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold uppercase tracking-wide">
                        {s.title}
                      </span>
                      <span className="block text-[9px] uppercase text-muted-foreground">
                        {member
                          ? (member.status ?? "Member")
                          : `${seasonList.length} season${seasonList.length > 1 ? "s" : ""}`}
                      </span>
                    </span>
                    <span
                      className={`text-[10px] text-muted-foreground transition-transform ${open ? "rotate-90" : ""}`}
                    >
                      ›
                    </span>
                  </button>
                  {open && (
                    <div className="grid gap-0.5 border-t border-border/50 bg-background/55 p-1.5">
                      <button
                        onClick={() => {
                          setCtxSeason(null);
                          if (memberIdx >= 0) setSeasonIdx(memberIdx);
                        }}
                        className={`rounded px-2 py-1 text-left text-[10px] uppercase tracking-wide ${ctxSeason === null && memberIdx >= 0 ? "bg-accent/20 text-accent" : "text-muted-foreground hover:text-foreground"}`}
                      >
                        All seasons{member ? ` · ${member.status}` : ""}
                      </button>
                      {seasonList.map((sn) => {
                        const active = ctxSeason === sn;
                        return (
                          <button
                            key={sn}
                            onClick={() => pickSeason(sn)}
                            className={`flex items-center justify-between rounded px-2 py-1 text-left text-[10px] uppercase tracking-wide ${active ? "bg-accent/20 text-accent" : "text-muted-foreground hover:text-foreground"}`}
                          >
                            <span className="truncate">{sn}</span>
                            {member && (
                              <span
                                className="ml-1 h-1 w-1 shrink-0 rounded-full"
                                style={{ background: `hsl(${hue} 85% 60%)` }}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {/* SCROLL track */}
          <div className="mt-2 flex flex-col items-center gap-0.5 border-t border-border/50 pt-2 text-muted-foreground/70">
            <button
              aria-label="Scroll up"
              onClick={() => railRef.current?.scrollBy({ top: -120, behavior: "smooth" })}
              className="hover:text-accent"
            >
              ▲
            </button>
            <span className="text-[8px] uppercase tracking-[0.3em]">Scroll</span>
            <button
              aria-label="Scroll down"
              onClick={() => railRef.current?.scrollBy({ top: 120, behavior: "smooth" })}
              className="hover:text-accent"
            >
              ▼
            </button>
          </div>
        </aside>
        {/* Mobile season chips fallback */}
        {seasons.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto border-b border-border/50 px-4 py-2 lg:hidden">
            <button
              onClick={() => setSeasonIdx(-1)}
              className={`shrink-0 rounded-full px-3 py-1 text-[10px] uppercase ${seasonIdx === -1 ? "bg-accent text-accent-foreground" : "bg-secondary/70 text-muted-foreground"}`}
            >
              Overview
            </button>
            {seasons.map((r, i) => (
              <button
                key={r.id}
                onClick={() => setSeasonIdx(i)}
                className={`shrink-0 rounded-full px-3 py-1 text-[10px] uppercase ${seasonIdx === i ? "bg-accent text-accent-foreground" : "bg-secondary/70 text-muted-foreground"}`}
              >
                {r.series?.title}
              </button>
            ))}
          </div>
        )}
        <section
          className={`${motionActive ? "morph-in " : ""}relative grid h-full content-start gap-6 overflow-y-auto p-5 text-sm leading-relaxed sm:p-7 lg:p-10`}
        >
          <AbilityCardCanvas
            abilities={e.abilities}
            theme={seasonIdx >= 0 ? (seasons[seasonIdx]?.card_theme ?? e.card_theme) : e.card_theme}
            density={2.2}
            className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
          />
          <div className="relative flex items-start justify-between gap-4">
            <h3
              className="flex flex-wrap items-center gap-3 font-display text-5xl font-black uppercase leading-[0.95] tracking-tight text-white sm:text-6xl lg:max-w-[55%]"
              style={{
                textShadow: `0 0 30px ${seasonHue ? `hsl(${seasonHue} 85% 60% / .45)` : "var(--accent)"}66`,
              }}
            >
              <KineticText
                text={e.name}
                className="relative font-display text-5xl font-bold uppercase tracking-wide text-white drop-shadow-[0_0_24px_rgba(168,85,247,0.45)] sm:text-6xl"
              />
              {e.kind !== "character" && <GroupGenreEmblem entity={e} variant="badge" size="md" />}
              {tierDef(e.character_tier) && (
                <StatusTooltip label={tierDef(e.character_tier)!.label}>
                  <span
                    className="rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider"
                    style={{
                      color: tierDef(e.character_tier)!.color,
                      borderColor: `${tierDef(e.character_tier)!.color}66`,
                      background: `${tierDef(e.character_tier)!.color}14`,
                      boxShadow: `0 0 10px ${tierDef(e.character_tier)!.color}44`,
                    }}
                  >
                    {tierDef(e.character_tier)!.label}
                  </span>
                </StatusTooltip>
              )}
            </h3>
            <div className="flex items-center gap-1">
              {e.kind === "character" && (
                <button
                  aria-label={isFavorite(e.id) ? "Remove favorite" : "Add favorite"}
                  title={isFavorite(e.id) ? "Remove from favorites" : "Save to favorites"}
                  onClick={() => {
                    toggleFavorite({ id: e.id, name: e.name, kind: e.kind });
                    sfx.pop();
                  }}
                  className={`grid h-8 w-8 place-items-center rounded-full ${isFavorite(e.id) ? "bg-accent/20 text-accent" : "bg-secondary text-muted-foreground hover:text-foreground"}`}
                >
                  <Heart className={`h-4 w-4 ${isFavorite(e.id) ? "fill-current" : ""}`} />
                </button>
              )}
              {e.kind === "character" && (
                <>
                  <ReadingTrackerControl name={e.name} className="mr-1" />
                  <button
                    aria-label="Compare sentinel"
                    title="Compare combat stats"
                    onClick={() => setComparing(true)}
                    className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-muted-foreground hover:text-foreground"
                  >
                    <GitCompareArrows className="h-4 w-4" />
                  </button>
                </>
              )}
              <button
                aria-label="Export official dossier PDF"
                title="Export official dossier PDF"
                disabled={exporting}
                onClick={() => void exportPdf()}
                className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-muted-foreground hover:text-foreground disabled:opacity-50"
              >
                <FileDown className="h-4 w-4" />
              </button>
              {e.theme_song_url && <ThemeSongButton url={e.theme_song_url} />}
              <Link
                to="/reader"
                search={{ e: e.id }}
                aria-label="Open in reader mode"
                title="Reader mode"
                className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-muted-foreground hover:text-foreground"
              >
                <BookOpen className="h-4 w-4" />
              </Link>
              <button
                aria-label="Close"
                onClick={onClose}
                className="grid h-8 w-8 place-items-center rounded-full bg-secondary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          {/* Tabs — horizontal on mobile, moved to right edge rail on desktop */}
          <div className="flex gap-1.5 lg:hidden" role="tablist">
            {(
              [
                ["lore", "Lore"],
                ["powers", "Powers"],
                ["bonds", "Bonds & Series"],
                ["progress", "Progress"],
              ] as const
            ).map(([t, label]) => (
              <button
                key={t}
                role="tab"
                aria-selected={dossierTab === t}
                onClick={() => setDossierTab(t)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium uppercase tracking-wider transition-colors ${dossierTab === t ? "bg-accent text-accent-foreground" : "bg-secondary/60 text-muted-foreground hover:text-foreground"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {e.kind === "character" &&
            (e.alias || bloodline || realName || gender || weapons.length > 0 || alterEntity) && (
              <div className="relative grid gap-2 rounded-xl border border-border/60 bg-card/85 p-4 sm:grid-cols-3">
                {e.alias && (
                  <div>
                    <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                      Title / Known as / Codename
                    </div>
                    <div className="font-medium">{e.alias}</div>
                  </div>
                )}
                {gender && (
                  <div data-spoiler="char">
                    <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                      Gender
                    </div>
                    <div className="font-medium">{gender}</div>
                  </div>
                )}
                {bloodline && (
                  <div data-spoiler="char">
                    <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                      Bloodline
                    </div>
                    <div className="font-medium">{bloodline}</div>
                  </div>
                )}
                {realName && (
                  <div>
                    <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                      Real name
                    </div>
                    <div className="font-medium">{realName}</div>
                  </div>
                )}
                {weapons.length > 0 && (
                  <div data-spoiler="char" className="sm:col-span-3">
                    <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                      Equipped Weapons
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {weapons.map((w) => (
                        <span
                          key={w}
                          className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-xs text-amber-700 dark:text-amber-200"
                        >
                          {w}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {alterEntity && (
                  <button
                    onClick={() => onOpen(alterEntity)}
                    className="sm:col-span-3 mt-1 inline-flex items-center justify-center gap-2 rounded-full border border-accent/60 bg-accent/15 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-accent shadow-[0_0_18px_var(--accent)] transition hover:bg-accent hover:text-accent-foreground"
                  >
                    ⇄ Switch to alter ego: {alterEntity.name}
                  </button>
                )}
              </div>
            )}
          <SketchGallery images={e.sketches} name={e.name} />
          {/* Season-scoped intel — role, status, abilities, scoped notes for selected season */}
          {seasonIdx >= 0 &&
            seasons[seasonIdx] &&
            (() => {
              const r = seasons[seasonIdx]!;
              const scopedNotes = (notes ?? []).filter(
                (n) =>
                  n.text.startsWith("[scope]") &&
                  r.series?.title &&
                  n.text.includes(r.series.title),
              );
              const seasonAbilities = (charAbilities ?? []).filter(
                (ca) => !ca.series_id || ca.series_id === r.series_id,
              );
              return (
                <div
                  data-spoiler="char"
                  className="rounded-xl border border-border/60 bg-card/85 p-4"
                >
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span
                      className="font-display text-sm uppercase tracking-widest"
                      style={{ color: seasonHue ? `hsl(${seasonHue} 85% 65%)` : "var(--accent)" }}
                    >
                      {r.series?.title}
                      {ctxSeason ? ` · ${ctxSeason}` : ""}
                    </span>
                    {r.arc_role && (
                      <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-accent">
                        {r.arc_role}
                      </span>
                    )}
                    {r.status && (
                      <StatusTooltip label={r.status}>
                        <span className="rounded-full bg-secondary/80 px-2 py-0.5 text-[10px] uppercase text-muted-foreground">
                          {r.status}
                        </span>
                      </StatusTooltip>
                    )}
                  </div>
                  <p className="mb-2 text-xs text-muted-foreground">
                    {r.role_in_series ?? "Missing role / story"}
                  </p>
                  {seasonAbilities.length > 0 &&
                    (() => {
                      const grouped = partitionByAbilitySector(seasonAbilities, (ca) =>
                        abilityDef(ca.ability_key),
                      );
                      return (
                        <div className="grid gap-2">
                          {ABILITY_SECTOR_ORDER.map((sec) => {
                            const list = grouped[sec];
                            if (!list.length) return null;
                            return (
                              <div key={sec}>
                                <p className="mb-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                                  {ABILITY_SECTOR_LABELS[sec]}
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {list.map((ca) => (
                                    <AbilityBadge
                                      key={ca.id}
                                      name={ca.ability_key}
                                      level={ca.level}
                                      showRank
                                    />
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  {scopedNotes.length > 0 && (
                    <ul className="mt-2 grid gap-1 text-xs text-muted-foreground">
                      {scopedNotes.map((n) => (
                        <li key={n.id}>· {n.text.replace(/^\[scope\]\s*/, "")}</li>
                      ))}
                    </ul>
                  )}
                  {isAdmin && (
                    <input
                      className="mt-3 h-7 w-full rounded-md border border-border/60 bg-background/70 px-2 text-xs text-foreground"
                      placeholder="Season role / story note…"
                      defaultValue={r.role_in_series ?? ""}
                      onBlur={async (ev) => {
                        const v = ev.target.value.trim();
                        if (v === (r.role_in_series ?? "")) return;
                        const { error } = await supabase
                          .from("series_characters")
                          .update({ role_in_series: v || null })
                          .eq("id", r.id);
                        if (error) toast.error(error.message);
                        else {
                          toast.success("Season note saved");
                          await invalidateArchive(qc);
                        }
                      }}
                    />
                  )}
                </div>
              );
            })()}
          {dossierTab === "lore" && e.description && <DescriptionBlock text={e.description} />}
          {dossierTab === "lore" && e.kind === "character" && (
            <>
              <StoryDossierPanel entity={e} variant={dossierVariant} />
              <CodexNotesPanel entity={e} variant={dossierVariant} />
            </>
          )}
          {dossierTab === "lore" && combat && (
            <div className="relative overflow-hidden rounded-xl border border-border/60 bg-secondary/25 p-4">
              <AbilityCardCanvas
                abilities={e.abilities}
                theme={e.card_theme}
                className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
              />
              <div className="relative">
                <h4 className="mb-2 text-[11px] uppercase tracking-widest text-muted-foreground">
                  Combat metrics
                </h4>
                <StatRadar a={combat} nameA={e.name} size={230} />
              </div>
            </div>
          )}
          {dossierTab === "powers" &&
            (e.abilities?.length ?? 0) > 0 &&
            (() => {
              const grouped = partitionByAbilitySector(sortAbilities(e.abilities ?? []), (a) =>
                abilityDef(a),
              );
              return (
                <div
                  data-spoiler="char"
                  className="rounded-xl border border-border/60 bg-secondary/25 p-4"
                >
                  <div className="grid gap-4">
                    {ABILITY_SECTOR_ORDER.map((sec) => {
                      const items = grouped[sec];
                      if (!items.length) return null;
                      return (
                        <section key={sec} data-sector={sec} className="grid gap-2">
                          <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-1">
                            <h4 className="text-[11px] font-semibold uppercase tracking-widest text-accent">
                              {ABILITY_SECTOR_LABELS[sec]}
                            </h4>
                            <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                              {items.length}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {items.map((a) => (
                              <button
                                key={a}
                                onClick={() => {
                                  sfx.pop();
                                  setAbilityInfo(a);
                                }}
                                className="cursor-pointer"
                                title={`${ABILITY_SECTOR_LABELS[sec]} details`}
                              >
                                <AbilityBadge
                                  name={a}
                                  level={resolveAssignedAbilityRank(a, abilityRankMap)}
                                />
                              </button>
                            ))}
                          </div>
                        </section>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          {dossierTab === "lore" && stats.length > 0 && (
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
              {stats.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[11px] uppercase tracking-widest text-muted-foreground">
                    {k}
                  </dt>
                  <dd className="text-base">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          {dossierTab === "bonds" && (
            <div data-spoiler={e.kind === "character" ? "char" : undefined}>
              <EntityLinks entity={e} isAdmin={isAdmin} onOpen={onOpen} />
            </div>
          )}
          {dossierTab === "bonds" && e.kind === "character" && (
            <div data-spoiler="char">
              <CharacterRelationships entity={e} isAdmin={isAdmin} onOpen={onOpen} />
            </div>
          )}
          {dossierTab === "bonds" && e.kind !== "character" && (
            <OrgHierarchy entity={e} onOpen={onOpen} />
          )}
          {dossierTab === "bonds" && e.kind === "character" && uiToggles.showSeriesAppearances && (
            <SeriesAppearances entity={e} />
          )}
          {dossierTab === "bonds" && e.kind === "character" && (
            <CompareSentinel open={comparing} onOpenChange={setComparing} entity={e} />
          )}
          {dossierTab === "progress" && (
            <div className="grid gap-4">
              {e.kind === "character" && (
                <StatusHistoryTimeline
                  entity={e}
                  memberships={seasons}
                  seriesList={allSeries}
                  variant="classic"
                />
              )}
              {uiToggles.showJourneyGraph && seasonJourneyRows(seasons, e.stats).length > 1 && (
                <JourneyGraph rows={seasonJourneyRows(seasons, e.stats) as typeof seasons} />
              )}
              {uiToggles.showJourneyGraph && e.kind === "character" && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] uppercase tracking-widest text-muted-foreground">
                    Compare journey:
                  </span>
                  <select
                    className="rounded-md border border-border bg-background px-2 py-1 text-xs"
                    value={journeyCompareId}
                    onChange={(ev) => setJourneyCompareId(ev.target.value)}
                  >
                    <option value="">Select character…</option>
                    {(allChars ?? [])
                      .filter((c) => c.id !== e.id)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}
              {uiToggles.showJourneyGraph && journeyCompareId && compareSeasons.length > 0 && (
                <JourneyGraph
                  rows={
                    seasonJourneyRows(
                      compareSeasons,
                      (allChars ?? []).find((c) => c.id === journeyCompareId)?.stats,
                    ) as typeof compareSeasons
                  }
                />
              )}
              {uiToggles.showJourneyGraph && journeyCompareId && compareSeasons.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  No series data for the compared character.
                </p>
              )}
              <h4 className="text-[11px] uppercase tracking-widest text-muted-foreground">
                Ability progress by season
              </h4>
              {seasons.length === 0 ? (
                <p className="text-sm text-muted-foreground">No series data for this character.</p>
              ) : (
                seasons.map((r, i) => {
                  const hue = SEASON_HUES[i % SEASON_HUES.length];
                  const scoped = (notes ?? []).filter(
                    (n) =>
                      n.text.startsWith("[scope]") &&
                      r.series?.title &&
                      n.text.includes(r.series.title),
                  );
                  return (
                    <div
                      key={r.id}
                      data-spoiler="char"
                      className="rounded-xl border border-border/60 bg-secondary/20 p-4"
                    >
                      <div className="mb-2 flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ background: `hsl(${hue} 85% 60%)` }}
                        />
                        <span className="font-medium">{r.series?.title}</span>
                        {r.status && (
                          <span className="text-[10px] uppercase text-muted-foreground">
                            {r.status}
                          </span>
                        )}
                      </div>
                      {r.role_in_series ? (
                        <p className="mb-2 text-xs text-muted-foreground">{r.role_in_series}</p>
                      ) : (
                        <p className="mb-2 text-xs italic text-muted-foreground">
                          Missing role / story
                        </p>
                      )}
                      {scoped.length > 0 && (
                        <div className="mb-2 flex flex-wrap gap-1.5">
                          {scoped.map((n) => (
                            <span
                              key={n.id}
                              className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10px] font-medium text-accent"
                            >
                              {n.text.replace(/^\[scope\]\s*/, "")}
                            </span>
                          ))}
                        </div>
                      )}
                      {(() => {
                        const rowAbilities = (charAbilities ?? []).filter(
                          (ca) => !ca.series_id || ca.series_id === r.series_id,
                        );
                        if (!rowAbilities.length) {
                          return (
                            <p className="text-xs italic text-muted-foreground">
                              No seasonal ability changes recorded.
                            </p>
                          );
                        }
                        const grouped = partitionByAbilitySector(rowAbilities, (ca) =>
                          abilityDef(ca.ability_key),
                        );
                        return (
                          <div className="grid gap-2">
                            {ABILITY_SECTOR_ORDER.map((sec) => {
                              const list = grouped[sec];
                              if (!list.length) return null;
                              return (
                                <div key={sec}>
                                  <p className="mb-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                                    {ABILITY_SECTOR_LABELS[sec]}
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {list.map((ca) => (
                                      <AbilityBadge
                                        key={ca.id}
                                        name={ca.ability_key}
                                        level={ca.level}
                                        showRank
                                      />
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>
                  );
                })
              )}
              <div
                data-spoiler="char"
                className="rounded-xl border border-border/60 bg-secondary/20 p-4"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-[11px] uppercase tracking-widest text-muted-foreground">
                    Combat & Narrative Roles
                  </h4>
                  {isAdmin && (
                    <button
                      type="button"
                      disabled={savingRoles}
                      onClick={() => setEditingRoles((v) => !v)}
                      className="rounded border border-border/70 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-accent hover:bg-accent/15"
                    >
                      {editingRoles ? "Done" : "Edit roles"}
                    </button>
                  )}
                </div>
                {(() => {
                  const emblemRoles = resolveEntityEmblemRoles(e);
                  const nonEmblemAbilities = (e.abilities ?? []).filter(
                    (a) =>
                      abilityDef(a).group === "role" &&
                      !emblemRoles.includes(abilityDef(a).label as never),
                  );
                  return (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {emblemRoles.length > 0 && (
                          <RoleEmblemStrip roles={emblemRoles} size="sm" showLabels />
                        )}
                        {[
                          emblemRoles.length === 0 ? e.role : null,
                          e.category,
                          ...nonEmblemAbilities,
                        ]
                          .filter(Boolean)
                          .map((t) => (
                            <span
                              key={t}
                              className="rounded-full border border-accent/40 bg-accent/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent"
                            >
                              {t}
                            </span>
                          ))}
                        {emblemRoles.length === 0 &&
                          !e.role &&
                          !e.category &&
                          nonEmblemAbilities.length === 0 && (
                            <span className="text-xs text-muted-foreground">
                              No role classified.
                            </span>
                          )}
                      </div>
                      {editingRoles && isAdmin && (
                        <RoleMultiPicker
                          compact
                          disabled={savingRoles}
                          selected={emblemRoles}
                          onChange={async (next) => {
                            setSavingRoles(true);
                            try {
                              await syncEntityRoles({
                                qc,
                                entityId: e.id,
                                roles: next,
                                scope: { type: "global" },
                              });
                              toast.success("Role emblems updated");
                            } catch (err) {
                              toast.error(
                                err instanceof Error ? err.message : "Could not update roles",
                              );
                            } finally {
                              setSavingRoles(false);
                            }
                          }}
                        />
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}
          {dossierTab === "lore" &&
            notes &&
            notes.filter(
              (n) => !/^\[(conflict|Auto-Merged|Auto-Stub|scope|resolved)\]/.test(n.text),
            ).length > 0 && (
              <div className="grid gap-3">
                <h4 className="text-[11px] uppercase tracking-widest text-muted-foreground">
                  Lore notes
                </h4>
                {notes
                  .filter(
                    (n) => !/^\[(conflict|Auto-Merged|Auto-Stub|scope|resolved)\]/.test(n.text),
                  )
                  .map((n) => (
                    <div key={n.id} className="border-l-2 border-accent/60 pl-3">
                      <p>{n.text}</p>
                      {n.source && (
                        <p className="mt-1 text-xs text-muted-foreground">From {n.source}</p>
                      )}
                    </div>
                  ))}
              </div>
            )}
        </section>
        {/* Column 3 — character render + far-right edge tab strip */}
        <div className="relative hidden h-full lg:block" aria-hidden={false}>
          {/* Full-height character render (2D, or Nexus 3D avatars when enabled) */}
          <div className="absolute inset-0 pr-12">
            <Character3dFrame
              entity={e}
              accentColor={seasonHue ? `hsl(${seasonHue} 85% 60%)` : (e.theme_color ?? undefined)}
              fallback={
                e.image_url ? (
                  <div className="relative flex h-full w-full items-end justify-center overflow-hidden">
                    <div
                      className="absolute inset-0"
                      style={{
                        background: `radial-gradient(ellipse at 50% 85%, ${seasonHue ? `hsl(${seasonHue} 85% 55% / .22)` : "var(--accent)"} 0%, transparent 65%)`,
                      }}
                    />
                    <img
                      src={e.image_url}
                      alt={e.name}
                      className="relative h-[92%] w-auto max-w-full object-contain object-bottom [mask-image:linear-gradient(to_top,black_55%,transparent_98%)]"
                    />
                  </div>
                ) : e.kind !== "character" ? (
                  <div className="grid h-full w-full place-items-center bg-secondary/35">
                    <GroupGenreEmblem entity={e} variant="crest" size="lg" />
                  </div>
                ) : (
                  <div className="grid h-full w-full place-items-center bg-secondary/35 font-display text-7xl text-muted-foreground/40">
                    {e.name[0]}
                  </div>
                )
              }
            />
          </div>
          <nav
            className="absolute right-0 top-0 flex h-full w-12 flex-col items-stretch gap-1 border-l border-border/50 bg-card/75 py-4 backdrop-blur-sm"
            aria-label="Dossier sections"
          >
            {(
              [
                ["lore", "Lore"],
                ["powers", "Powers"],
                ["bonds", "Bonds"],
                ["progress", "Progress"],
              ] as const
            ).map(([t, label], i) => {
              const active = dossierTab === t;
              const accent = seasonHue ? `hsl(${seasonHue} 85% 60%)` : "var(--accent)";
              return (
                <button
                  key={t}
                  role="tab"
                  aria-selected={active}
                  aria-label={label}
                  title={label}
                  onClick={() => setDossierTab(t)}
                  className="group relative flex h-16 items-center justify-center"
                >
                  <span
                    className="absolute left-0 top-1/2 h-8 w-[3px] -translate-y-1/2 rounded-r transition-all"
                    style={{
                      background: active
                        ? accent
                        : "color-mix(in oklab, var(--foreground) 15%, transparent)",
                      boxShadow: active ? `0 0 10px ${accent}` : undefined,
                    }}
                  />
                  <span
                    className="text-[10px] font-bold uppercase tracking-[0.2em] transition-colors"
                    style={{
                      writingMode: "vertical-rl",
                      color: active
                        ? accent
                        : "color-mix(in oklab, var(--foreground) 48%, transparent)",
                    }}
                  >
                    {label}
                  </span>
                  <span
                    className="pointer-events-none absolute right-1 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full border border-border/60 bg-card/85 text-[8px] text-muted-foreground transition-colors group-hover:text-foreground"
                    style={active ? { borderColor: accent, color: accent } : {}}
                  >
                    {i + 1}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
      <AbilityInfoDialog
        name={abilityInfo}
        level={abilityInfo ? resolveAssignedAbilityRank(abilityInfo, abilityRankMap) : undefined}
        wielder={e.name}
        onClose={() => setAbilityInfo(null)}
      />
    </motion.div>
  );
}

/** Dossier ability detail modal — description, assigned tier glow, Rank 1-5 crest, usage context. */
function AbilityInfoDialog({
  name,
  level,
  wielder,
  onClose,
}: {
  name: string | null;
  level?: number | undefined;
  wielder: string;
  onClose: () => void;
}) {
  useAbilityRegistryVersion();
  const def = name ? abilityDef(name) : null;
  const customEmblem = def
    ? resolveCustomAbilityEmblem(`${def.key} ${def.label}`, def.description)
    : null;
  const resolvedRank = def ? (parseAbilityRank(level) ?? tierToIntrinsicRank(def.tier)) : undefined;
  const rankMeta = resolvedRank ? abilityRankMeta(resolvedRank) : null;

  return (
    <Dialog open={!!name} onOpenChange={(o) => !o && onClose()}>
      <DialogContent escapeCloses className="sm:max-w-md">
        {def && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 font-display text-2xl">
                {customEmblem ? (
                  <AbilityCustomEmblem kind={customEmblem} className="h-6 w-6" />
                ) : (
                  <def.icon className="h-6 w-6" style={{ color: def.color }} />
                )}
                <span style={customEmblem ? { color: def.color } : undefined}>{def.label}</span>
              </DialogTitle>
            </DialogHeader>
            <div className="grid gap-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <AbilityBadge name={name!} level={resolvedRank} showRank />
                <span className="rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                  {ABILITY_GROUP_LABELS[def.group]}
                </span>
                <span
                  className="rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                  style={{
                    color: def.color,
                    borderColor: `${def.color}66`,
                    background: `${def.color}14`,
                  }}
                >
                  {def.tier} tier
                </span>
                {resolvedRank && rankMeta && (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                    style={{
                      color: rankMeta.ringColor,
                      borderColor: `${rankMeta.ringColor}66`,
                      background: `${rankMeta.ringColor}14`,
                    }}
                  >
                    <AbilityRankPips rank={resolvedRank} compact />
                    <span>{rankMeta.shortTitle}</span>
                  </span>
                )}
              </div>
              {def.description && <p className="text-foreground/85">{def.description}</p>}
              <p className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Wielder:</span> {wielder}
                {" — "}renders with the{" "}
                {def.tier === "Mythic"
                  ? "animated red pulse"
                  : def.tier === "Legendary"
                    ? "gold aura"
                    : `${def.tier} accent`}{" "}
                glow assigned to this character.
              </p>
              <p className="text-xs text-muted-foreground">
                Usage context is drawn from the official SCU registry entry — edit it from the
                Abilities Hub (admin).
              </p>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** AAA character-select style showcase: snap carousel spotlight cards. */
function ShowcaseView({
  list,
  onOpen,
}: {
  list: Entity[];
  onOpen: (e: Entity, ev: React.MouseEvent) => void;
}) {
  return (
    <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {list.map((e) =>
        e.kind === "character" ? (
          <Link
            key={e.id}
            data-card
            to="/character"
            search={{ e: e.id }}
            className={`group relative block w-[78vw] max-w-xs shrink-0 snap-center overflow-hidden rounded-3xl text-left ${tierDef(e.character_tier)?.vfxClass ?? ""}`}
            style={
              {
                "--scu-aura": e.accent_glow ?? e.theme_color ?? "#a855f7",
                minHeight: "22rem",
              } as unknown as CSSProperties
            }
          >
            {e.image_url ? (
              <img
                src={e.image_url}
                alt={e.name}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-secondary via-background to-accent/20" />
            )}
            <AbilityCardCanvas
              abilities={e.abilities}
              theme={e.card_theme}
              className="pointer-events-none absolute inset-0 h-full w-full opacity-40 transition-opacity group-hover:opacity-75"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
            <div className="relative flex h-full min-h-[22rem] flex-col justify-between p-5">
              <div className="flex justify-between">
                {tierDef(e.character_tier) && (
                  <StatusTooltip label={tierDef(e.character_tier)!.label}>
                    <span
                      className="rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest"
                      style={{
                        borderColor: tierDef(e.character_tier)!.color,
                        color: tierDef(e.character_tier)!.color,
                      }}
                    >
                      {e.character_tier}
                    </span>
                  </StatusTooltip>
                )}
                {e.theme_song_url && <ThemeSongButton url={e.theme_song_url} />}
              </div>
              <div>
                <h3 className="font-display text-3xl font-bold text-white drop-shadow-lg">
                  {e.name}
                </h3>
                {(() => {
                  const sRoles = resolveEntityEmblemRoles(e);
                  return sRoles.length > 0 ? (
                    <div className="mt-1.5">
                      <RoleEmblemStrip roles={sRoles} size="xs" max={4} showLabels={false} />
                    </div>
                  ) : (
                    <p data-spoiler="char" className="mt-1 line-clamp-2 text-sm text-white/75">
                      {e.role ?? e.category ?? ""}
                    </p>
                  );
                })()}
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-white backdrop-blur">
                  View dossier →
                </span>
              </div>
            </div>
          </Link>
        ) : (
          <button
            key={e.id}
            data-card
            onClick={(ev) => onOpen(e, ev)}
            className={`group relative w-[78vw] max-w-xs shrink-0 snap-center overflow-hidden rounded-3xl text-left ${tierDef(e.character_tier)?.vfxClass ?? ""}`}
            style={
              {
                "--scu-aura": e.accent_glow ?? e.theme_color ?? "#a855f7",
                minHeight: "22rem",
              } as unknown as CSSProperties
            }
          >
            {e.image_url ? (
              <img
                src={e.image_url}
                alt={e.name}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            ) : (
              <div className="grid h-full w-full place-items-center bg-gradient-to-br from-secondary via-background to-accent/20">
                <GroupGenreEmblem entity={e} variant="crest" size="lg" />
              </div>
            )}
            <AbilityCardCanvas
              abilities={e.abilities}
              theme={e.card_theme}
              className="pointer-events-none absolute inset-0 h-full w-full opacity-40 transition-opacity group-hover:opacity-75"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
            <div className="relative flex h-full min-h-[22rem] flex-col justify-between p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <GroupGenreEmblem entity={e} variant="badge" size="xs" />
                {tierDef(e.character_tier) && (
                  <span
                    className="rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest"
                    style={{
                      borderColor: tierDef(e.character_tier)!.color,
                      color: tierDef(e.character_tier)!.color,
                    }}
                  >
                    {e.character_tier}
                  </span>
                )}
                {e.theme_song_url && <ThemeSongButton url={e.theme_song_url} />}
              </div>
              <div>
                <h3 className="font-display text-3xl font-bold text-white drop-shadow-lg">
                  {e.name}
                </h3>
                {(() => {
                  const sRoles = resolveEntityEmblemRoles(e);
                  return sRoles.length > 0 ? (
                    <div className="mt-1.5">
                      <RoleEmblemStrip roles={sRoles} size="xs" max={4} showLabels={false} />
                    </div>
                  ) : (
                    <p data-spoiler="char" className="mt-1 line-clamp-2 text-sm text-white/75">
                      {e.role ?? e.category ?? ""}
                    </p>
                  );
                })()}
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-white backdrop-blur">
                  View dossier →
                </span>
              </div>
            </div>
          </button>
        ),
      )}
    </div>
  );
}

/** Search covers unified stats, abilities, Codex canon, and the legacy cast chart. */
function matchesCast(entity: Entity, q: string): boolean {
  const term = q.trim().toLowerCase();
  if (!term) return true;
  const stats =
    entity.stats && typeof entity.stats === "object" && !Array.isArray(entity.stats)
      ? (entity.stats as Record<string, unknown>)
      : null;
  const canon = canonCharacterFor(entity.name, entity.alias);
  const m = castMemberFor(entity.name);
  const abilityText = (entity.abilities ?? []).map((a) => abilityDef(a).label).join(" ");
  const fields: Array<string | null | undefined> = [
    typeof stats?.["real_name"] === "string" ? stats["real_name"] : null,
    typeof stats?.["bloodline"] === "string" ? stats["bloodline"] : null,
    abilityText,
    canon?.realName,
    canon?.codename,
    canon?.bloodline,
    canon?.desc,
    m?.realName,
    m?.title,
    m?.bloodline,
    m?.abilities,
  ];
  return fields.some((v) => typeof v === "string" && v.toLowerCase().includes(term));
}

/** Story-order group filter; each UI style restyles .cast-chip in styles.css. */
function CastGroupChips({
  value,
  onChange,
  className = "",
}: {
  value: CastGroup | "all";
  onChange: (g: CastGroup | "all") => void;
  className?: string;
}) {
  return (
    <div
      data-no-swipe
      role="group"
      aria-label="Filter by group"
      className={`cast-chips ${className}`}
    >
      <button
        type="button"
        className="cast-chip"
        aria-pressed={value === "all"}
        onClick={() => onChange("all")}
      >
        Everyone
      </button>
      {CAST_GROUPS.map((g) => (
        <button
          key={g.id}
          type="button"
          className="cast-chip"
          aria-pressed={value === g.id}
          onClick={() => onChange(g.id)}
          style={{ "--g": g.dark } as CSSProperties}
        >
          <span className="cast-chip-dot" aria-hidden="true" />
          {g.label}
        </button>
      ))}
    </div>
  );
}

export function EntitySection({
  kinds,
  title,
  subtitle,
  categories,
  initialQuery = "",
  openId,
  initialSeries = "",
  initialSeason = 1,
  view,
}: {
  kinds: Entity["kind"][];
  title: string;
  subtitle: string;
  categories: string[];
  initialQuery?: string;
  openId?: string | undefined;
  initialSeries?: string;
  initialSeason?: number;
  view?: "characters" | "organizations";
}) {
  const isAdmin = useIsAdmin();
  const nav = useNavigate();
  useSpoilerMask("characters");
  const sectionStyle = useSectionStyle(view);
  const isManga = useIsManga();
  const uiStyle = useUiStyle();
  const nexus = !isManga && uiStyle === "nexus";
  const { motionActive, spec } = useAppMotion();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery(entitiesQuery(kinds));
  const { data: allSeriesList = [] } = useQuery(seriesQuery);
  const { data: allCharEntities = [] } = useQuery({
    ...entitiesQuery(["character"]),
    enabled: view !== "characters",
  });
  const { data: allGroupEntities = [] } = useQuery({
    ...entitiesQuery(["organization", "clan", "bloodline", "faction"]),
    enabled: view === "characters",
  });
  const [open, setOpen] = useState<{ id: string; rect: DOMRect | null } | null>(null);
  const [editing, setEditing] = useState<Entity | null | undefined>(undefined);
  const [seasonEditing, setSeasonEditing] = useState<Entity | null>(null);
  const [rosterOpen, setRosterOpen] = useState(false);
  const [deleting, setDeleting] = useState<Entity | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [merging, setMerging] = useState<Entity | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [cat, setCat] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [genderFilter, setGenderFilter] = useState("all");
  const [readingFilter, setReadingFilter] = useState<
    "all" | "bookmarked" | "reading" | "read" | "unread"
  >("all");
  const [trackerTick, setTrackerTick] = useState(0);
  useEffect(() => onReadingTrackerChange(() => setTrackerTick((n) => n + 1)), []);
  // SCU Cast grouping (Sentinels, Redline, …) shared by every UI style.
  const [castGroup, setCastGroup] = useState<CastGroup | "all">("all");
  const [bloodlineFilter, setBloodlineFilter] = useState<string>("all");
  const [rosterSeriesId, setRosterSeriesId] = useState(initialSeries);
  const [rosterSeason, setRosterSeason] = useState(Math.max(1, initialSeason || 1));
  const [viewMode, setViewMode] = useState<"grid" | "list" | "showcase">(() => {
    try {
      const v = localStorage.getItem("scu-card-view");
      return v === "list" || v === "showcase" ? v : "grid";
    } catch {
      return "grid";
    }
  });
  const [q, setQ] = useState(initialQuery);
  useEffect(() => setQ((prev) => (prev === initialQuery ? prev : initialQuery)), [initialQuery]);
  useEffect(() => {
    if (initialSeries) {
      setRosterSeriesId(initialSeries);
      setRosterSeason(Math.max(1, initialSeason || 1));
    }
  }, [initialSeries, initialSeason]);

  const { data: seriesCharRows = [] } = useQuery({
    queryKey: ["series-characters", rosterSeriesId],
    enabled: !!rosterSeriesId,
    queryFn: async () => {
      const { data: scRows } = await supabase
        .from("series_characters")
        .select("*")
        .eq("series_id", rosterSeriesId);
      return scRows ?? [];
    },
  });

  const activeSeriesObj = useMemo(
    () => allSeriesList.find((s) => s.id === rosterSeriesId) ?? null,
    [allSeriesList, rosterSeriesId],
  );
  const activeSeasonNames = useMemo(
    () => (activeSeriesObj ? seriesSeasonNames(activeSeriesObj) : []),
    [activeSeriesObj],
  );
  const activeSeasonLabel = activeSeriesObj
    ? `${activeSeriesObj.title} · ${activeSeasonNames[rosterSeason - 1] ?? `Season ${rosterSeason}`}`
    : "";

  const rosterCharsPool = useMemo(
    () => (view === "characters" ? (data ?? []) : allCharEntities),
    [view, data, allCharEntities],
  );
  const rosterOrgsPool = useMemo(
    () => (view === "characters" ? allGroupEntities : (data ?? [])),
    [view, allGroupEntities, data],
  );
  const seasonCharacters = useMemo(
    () =>
      rosterSeriesId
        ? projectSeasonRoster(rosterCharsPool, rosterSeriesId, rosterSeason, seriesCharRows)
        : [],
    [rosterCharsPool, rosterSeriesId, rosterSeason, seriesCharRows],
  );
  const seasonOrganizations = useMemo(
    () =>
      rosterSeriesId ? projectSeasonRoster(rosterOrgsPool, rosterSeriesId, rosterSeason, []) : [],
    [rosterOrgsPool, rosterSeriesId, rosterSeason],
  );

  const projectedBase = useMemo(() => {
    const raw = data ?? [];
    if (!rosterSeriesId) return raw;
    return projectSeasonRoster(
      raw,
      rosterSeriesId,
      rosterSeason,
      view === "characters" ? seriesCharRows : [],
    );
  }, [data, rosterSeriesId, rosterSeason, view, seriesCharRows]);

  const trackerCounts = useMemo(() => {
    void trackerTick;
    if (view !== "characters") return { bookmarked: 0, reading: 0, read: 0 };
    const map = readAllTrackerEntries();
    let bookmarked = 0;
    let reading = 0;
    let read = 0;
    for (const e of projectedBase) {
      const entry = map[normalizeTrackerKey(e.name)];
      if (!entry) continue;
      if (entry.bookmarked) bookmarked += 1;
      if (entry.status === "reading") reading += 1;
      if (entry.status === "read") read += 1;
    }
    return { bookmarked, reading, read };
  }, [projectedBase, view, trackerTick]);

  const list = useMemo(() => {
    void trackerTick;
    const trackerMap =
      view === "characters" && readingFilter !== "all" ? readAllTrackerEntries() : null;
    const filtered = projectedBase.filter((e) => {
      if (cat !== "all" && e.category !== cat) return false;
      const meta =
        e.kind === "character"
          ? resolveDossierMeta(e, rosterSeriesId || null, rosterSeriesId ? rosterSeason : null)
          : null;
      const effStatus = (meta?.status || e.status || "").toLowerCase();
      const effRole = (meta?.role || e.role || e.category || "").toLowerCase();
      const effGender = (meta?.gender || "").toLowerCase();
      if (statusFilter !== "all" && effStatus !== statusFilter.toLowerCase()) return false;
      if (roleFilter !== "all" && effRole !== roleFilter.toLowerCase()) return false;
      if (genderFilter !== "all" && effGender !== genderFilter.toLowerCase()) return false;
      if (
        e.kind === "character" &&
        bloodlineFilter !== "all" &&
        !matchesBloodline(e, bloodlineFilter)
      ) {
        return false;
      }
      if (trackerMap && e.kind === "character") {
        const entry = trackerMap[normalizeTrackerKey(e.name)];
        if (readingFilter === "bookmarked" && !entry?.bookmarked) return false;
        if (readingFilter === "reading" && entry?.status !== "reading") return false;
        if (readingFilter === "read" && entry?.status !== "read") return false;
        if (readingFilter === "unread" && entry && entry.status !== "unread") return false;
      }
      return matchesSearch(e, q) || matchesCast(e, q);
    });
    if (view !== "characters") return filtered;
    // Characters follow the cast chart's story order in every style.
    return sortByStoryOrder(filterByCastGroup(filtered, castGroup));
  }, [
    projectedBase,
    cat,
    statusFilter,
    roleFilter,
    genderFilter,
    bloodlineFilter,
    readingFilter,
    trackerTick,
    q,
    rosterSeriesId,
    rosterSeason,
    view,
    castGroup,
  ]);
  // A filter tap paints its pressed state first; the grid follows in a background render and
  // mounts in slices (useProgressiveList), so 170 animated cards never mount in one task.
  const gridList = useDeferredValue(list);
  const {
    visible: gridVisible,
    sentinelRef: gridSentinelRef,
    done: gridDone,
  } = useProgressiveList(gridList, {
    resetKey: `${cat}|${statusFilter}|${roleFilter}|${genderFilter}|${bloodlineFilter}|${readingFilter}|${castGroup}|${q}|${rosterSeriesId}|${rosterSeason}|${viewMode}`,
  });
  const availableBloodlines = useMemo(
    () => (view === "characters" ? collectBloodlineBuckets(data ?? []) : []),
    [data, view],
  );
  const deferredCastGroup = useDeferredValue(castGroup);
  const deferredBloodline = useDeferredValue(bloodlineFilter);
  const nexusCast = useMemo(
    () =>
      sortByStoryOrder(
        filterByCastGroup(data ?? [], deferredCastGroup).filter((e) =>
          deferredBloodline === "all" ? true : matchesBloodline(e, deferredBloodline),
        ),
      ),
    [data, deferredCastGroup, deferredBloodline],
  );
  const openedInList = (data ?? []).find((e) => e.id === open?.id);
  // Load full entity details (description, sketches, theme audio) lazily when opened.
  const { data: openedFetched } = useQuery({
    ...entityByIdQuery(open?.id ?? ""),
    enabled: !!open?.id,
  });
  const opened = openedFetched ?? openedInList ?? null;

  // Deep link (?open=<id>): open that entity's dossier once it resolves.
  const resolvedOpenId = resolveEntityId(openId) || openId;
  const { data: deepLinked } = useQuery({
    ...entityByIdQuery(resolvedOpenId ?? ""),
    enabled: !!resolvedOpenId,
  });
  useEffect(() => {
    if (!resolvedOpenId || open) return;
    const found = (data ?? []).find((e) => e.id === resolvedOpenId) ?? deepLinked;
    if (found) setOpen({ id: found.id, rect: null });
  }, [resolvedOpenId, data, deepLinked, open]);

  // Arrow-key stepping across the current filtered list while a dossier overlay is open.
  useEffect(() => {
    if (!open || editing || list.length < 2) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
      const t = ev.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      const idx = list.findIndex((x) => x.id === open.id);
      if (idx < 0) return;
      const delta = ev.key === "ArrowRight" ? 1 : -1;
      const next = list[(idx + delta + list.length) % list.length];
      if (!next) return;
      ev.preventDefault();
      setOpen({ id: next.id, rect: null });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, editing, list]);

  // Filter tabs = built-in categories plus any custom sectors present in the archive.
  const allCategories = useMemo(() => {
    const seen = new Set(categories);
    const extra = [
      ...new Set(
        (data ?? [])
          .map((e) => e.category)
          .filter((c): c is string => typeof c === "string" && c.trim().length > 0 && !seen.has(c)),
      ),
    ].sort();
    return [...categories, ...extra];
  }, [categories, data]);

  useEffect(() => {
    if (!isLoading && data && cat !== "all" && !allCategories.includes(cat)) {
      setCat("all");
    }
  }, [isLoading, data, cat, allCategories]);

  // Character/organization count: total in the archive, plus how many are showing now.
  const total = data?.length ?? 0;
  const isFiltered =
    cat !== "all" ||
    statusFilter !== "all" ||
    roleFilter !== "all" ||
    genderFilter !== "all" ||
    bloodlineFilter !== "all" ||
    readingFilter !== "all" ||
    castGroup !== "all" ||
    !!rosterSeriesId ||
    q.trim().length > 0;
  const countWord = total === 1 ? title.toLowerCase().replace(/s$/, "") : title.toLowerCase();

  useWebMCP({
    name: "list_archive_entries",
    description: `List the ${title} entries currently shown on this page.`,
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: () =>
      runWebMCPTool("list_archive_entries", () =>
        isLoading
          ? "Still loading."
          : list.length === 0
            ? "No entries shown."
            : list
                .map((e) => `${e.id}: ${e.name} (${e.category ?? e.kind}, ${e.status})`)
                .join("\n"),
      ),
  });

  useWebMCP({
    name: "open_dossier",
    description: "Open one shown entry's dossier on screen.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", description: "Entry id from list_archive_entries." } },
      required: ["id"],
    },
    annotations: { untrustedContentHint: true },
    execute: ({ id }: { id: string }) =>
      runWebMCPTool("open_dossier", () => {
        const e = list.find((x) => x.id === id);
        if (!e) throw new Error("That entry is not in the current view.");
        setOpen({ id: e.id, rect: null });
        return `Opened ${e.name}.`;
      }),
  });

  const doDelete = async () => {
    if (!isAdmin || !deleting || deletingBusy) return;
    if (isCanonOnlyId(deleting.id)) {
      toast.error(`${deleting.name} comes from the Codex canon and has no archive card to delete.`);
      setDeleting(null);
      return;
    }
    setDeletingBusy(true);
    try {
      const { error } = await supabase.from("entities").delete().eq("id", deleting.id);
      if (error) toast.error(error.message);
      else {
        sfx.remove();
        toast.success(`${deleting.name} deleted`);
        if (open?.id === deleting.id) setOpen(null);
        await invalidateArchive(qc);
        qc.removeQueries({ queryKey: ["notes", deleting.id] });
        setDeleting(null);
      }
    } finally {
      setDeletingBusy(false);
    }
  };

  const compareEntity = useMemo(
    () => (data ?? []).find((e) => e.id === compareIds[0]) ?? null,
    [data, compareIds],
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev.slice(-1), id],
    );
  };

  const parentSegments = useLoreBreadcrumbParent();
  const hasAttrFilter =
    statusFilter !== "all" ||
    roleFilter !== "all" ||
    genderFilter !== "all" ||
    readingFilter !== "all";
  const showEntityBreadcrumb = parentSegments.length > 0 || isFiltered || Boolean(opened);
  const clearBelowSeries = () => {
    setCat("all");
    setStatusFilter("all");
    setRoleFilter("all");
    setGenderFilter("all");
    setReadingFilter("all");
    setQ("");
    setOpen(null);
  };
  const entityBreadcrumbSegments: LoreBreadcrumbSegment[] = showEntityBreadcrumb
    ? [
        {
          id: `ent-root-${view ?? title}`,
          label: title,
          onClick:
            isFiltered || opened
              ? () => {
                  setRosterSeriesId("");
                  setRosterSeason(1);
                  clearBelowSeries();
                }
              : undefined,
        },
        ...(activeSeriesObj
          ? [
              {
                id: `ent-series-${activeSeriesObj.id}`,
                label: activeSeriesObj.title,
                onClick:
                  cat !== "all" || hasAttrFilter || q.trim().length > 0 || opened
                    ? clearBelowSeries
                    : undefined,
              },
              {
                id: `ent-season-${rosterSeason}`,
                label: activeSeasonNames[rosterSeason - 1] ?? `Season ${rosterSeason}`,
                onClick:
                  cat !== "all" || hasAttrFilter || q.trim().length > 0 || opened
                    ? clearBelowSeries
                    : undefined,
              },
            ]
          : []),
        ...(cat !== "all"
          ? [
              {
                id: `ent-cat-${cat}`,
                label: cat,
                onClick:
                  hasAttrFilter || q.trim().length > 0 || opened
                    ? () => {
                        setStatusFilter("all");
                        setRoleFilter("all");
                        setGenderFilter("all");
                        setQ("");
                        setOpen(null);
                      }
                    : undefined,
              },
            ]
          : []),
        ...(hasAttrFilter
          ? [
              {
                id: "ent-attr-filter",
                label: [
                  statusFilter !== "all" ? statusFilter : null,
                  roleFilter !== "all" ? roleFilter : null,
                  genderFilter !== "all" ? genderFilter : null,
                  readingFilter !== "all"
                    ? readingFilter.charAt(0).toUpperCase() + readingFilter.slice(1)
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · "),
                onClick:
                  q.trim().length > 0 || opened
                    ? () => {
                        setQ("");
                        setOpen(null);
                      }
                    : undefined,
              },
            ]
          : []),
        ...(q.trim().length > 0
          ? [
              {
                id: "ent-search",
                label: `Search: "${q.trim()}"`,
                onClick: opened ? () => setOpen(null) : undefined,
              },
            ]
          : []),
        ...(opened
          ? [
              {
                id: `ent-open-${opened.id}`,
                label: opened.name,
              },
            ]
          : []),
      ]
    : [];

  return (
    <>
      {isManga ? (
        <div style={sectionStyle}>
          <Suspense fallback={<MangaSpreadFallback />}>
            <MangaEntitySpread
              entities={gridList}
              kind={kinds[0] ?? "character"}
              chapter={view === "characters" ? "CH. 02 // DOSSIERS" : "CH. 12 // FACTIONS"}
              title={title}
              subtitle={subtitle}
              loading={isLoading}
              isAdmin={isAdmin}
              breadcrumbSlot={
                showEntityBreadcrumb || view === "characters" ? (
                  <>
                    {showEntityBreadcrumb && <LoreBreadcrumb segments={entityBreadcrumbSegments} />}
                    {view === "characters" && (
                      <CastGroupChips value={castGroup} onChange={setCastGroup} className="my-3" />
                    )}
                  </>
                ) : undefined
              }
              onSelect={(e) => {
                if (e.kind === "character") {
                  void nav({
                    to: "/character",
                    search: {
                      e: e.id,
                      ...(rosterSeriesId ? { series: rosterSeriesId, season: rosterSeason } : {}),
                    },
                  });
                } else {
                  setOpen({ id: e.id, rect: null });
                }
              }}
              onAdd={() => setEditing(null)}
              onEdit={(e) => setEditing(e)}
              onDelete={(e) => setDeleting(e)}
              onMerge={(e) => setMerging(e)}
              compareIds={view === "characters" ? compareIds : undefined}
              onToggleCompare={view === "characters" ? toggleCompare : undefined}
              onOpenCompare={() => setCompareOpen(true)}
              search={q}
              onSearchChange={setQ}
              spoilerScope={view === "characters" ? "characters" : "archive"}
              spotlightBanner={
                view === "characters" ? (
                  <MangaPanel
                    caption="ARCHIVE EDITION & EDITION STYLE // 書式設定"
                    badge={`${total} ${countWord.toUpperCase()}`}
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap gap-1.5">
                          {["all", ...allCategories].map((k) => (
                            <button
                              key={k}
                              type="button"
                              onClick={() => setCat(k)}
                              className={`border-2 border-foreground px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider transition ${
                                cat === k
                                  ? "bg-foreground text-background"
                                  : "bg-background text-foreground hover:bg-secondary"
                              }`}
                            >
                              {k === "all" ? "ALL ROLES" : k}
                            </button>
                          ))}
                        </div>
                        <div role="group" aria-label="Interface style">
                          <UiStylePicker />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 border-t border-foreground/20 pt-2 font-mono text-[11px]">
                        <select
                          aria-label="Manga series roster filter"
                          value={rosterSeriesId}
                          onChange={(ev) => {
                            setRosterSeriesId(ev.target.value);
                            setRosterSeason(1);
                          }}
                          className="h-8 border-2 border-foreground bg-background px-2"
                        >
                          <option value="">ALL SERIES ROSTER</option>
                          {allSeriesList.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.title}
                            </option>
                          ))}
                        </select>
                        {rosterSeriesId && (
                          <select
                            aria-label="Manga season roster filter"
                            value={rosterSeason}
                            onChange={(ev) => setRosterSeason(Number(ev.target.value))}
                            className="h-8 border-2 border-foreground bg-background px-2"
                          >
                            {activeSeasonNames.map((label, idx) => (
                              <option key={idx} value={idx + 1}>
                                {label}
                              </option>
                            ))}
                          </select>
                        )}
                        {isAdmin && allSeriesList.length > 0 && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="ml-auto h-8 rounded-none border-2 border-foreground"
                            onClick={() => {
                              if (!rosterSeriesId && allSeriesList[0]) {
                                setRosterSeriesId(allSeriesList[0].id);
                                setRosterSeason(1);
                              }
                              setRosterOpen(true);
                            }}
                          >
                            <Plus className="mr-1 h-3.5 w-3.5" />
                            SEASON ROSTER
                          </Button>
                        )}
                      </div>
                      {rosterSeriesId && (
                        <div className="border border-foreground/30 bg-secondary/40 p-2 font-mono text-[11px]">
                          <span className="font-bold">CHARS ({seasonCharacters.length}):</span>{" "}
                          {seasonCharacters.map((c) => c.name).join(", ") || "—"} ·{" "}
                          <span className="font-bold">ORGS ({seasonOrganizations.length}):</span>{" "}
                          {seasonOrganizations.map((o) => o.name).join(", ") || "—"}
                        </div>
                      )}
                    </div>
                  </MangaPanel>
                ) : undefined
              }
            />
          </Suspense>
        </div>
      ) : uiStyle === "minimal" && view === "characters" ? (
        <main className="mx-auto max-w-6xl px-4 pb-24 pt-24 sm:px-5" style={sectionStyle}>
          <MinimalCastView
            list={list}
            total={total}
            query={q}
            onQuery={setQ}
            group={castGroup}
            onGroup={setCastGroup}
            loading={isLoading}
            onOpen={(e) => void nav({ to: "/character", search: { e: e.id } })}
            toolbar={
              <>
                <SpoilerToggle scope="characters" />
                <div
                  role="group"
                  aria-label="Interface style"
                  className="inline-flex rounded-full border border-border p-0.5 text-[11px]"
                >
                  <UiStylePicker />
                </div>
                {isAdmin && (
                  <Button onClick={() => setEditing(null)} size="sm" variant="outline">
                    <Plus className="h-4 w-4" />
                    New
                  </Button>
                )}
              </>
            }
          />
        </main>
      ) : (
        <main
          className={`mx-auto ${nexus ? "max-w-7xl" : "max-w-5xl"} px-4 pb-24 pt-28 sm:px-5`}
          style={sectionStyle}
        >
          <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.25em] text-accent">Archive</p>
              <h1 className="mt-2 text-5xl font-medium glow-text">{title}</h1>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">{subtitle}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
                  <Users className="h-3.5 w-3.5" />
                  <span className="font-display text-sm tracking-normal">{total}</span>
                  {countWord}
                </span>
                <SpoilerToggle scope="characters" />
                {view === "characters" && (
                  <div
                    role="group"
                    aria-label="Interface style"
                    className="inline-flex rounded-full border border-border p-0.5 text-[11px]"
                  >
                    <UiStylePicker />
                  </div>
                )}
                {isFiltered && total > 0 && (
                  <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                    {list.length} showing
                  </span>
                )}
              </div>
            </div>
            {isAdmin && (
              <Button onClick={() => setEditing(null)} size="sm">
                <Plus className="h-4 w-4" />
                New
              </Button>
            )}
          </header>

          {!nexus && showEntityBreadcrumb && <LoreBreadcrumb segments={entityBreadcrumbSegments} />}

          {nexus ? (
            isLoading ? (
              <EntityGridSkeleton />
            ) : view === "characters" ? (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <CastGroupChips value={castGroup} onChange={setCastGroup} />
                  {availableBloodlines.length > 0 && (
                    <select
                      aria-label="Filter by bloodline"
                      value={bloodlineFilter}
                      onChange={(ev) => setBloodlineFilter(ev.target.value)}
                      className="h-8 rounded-full border border-border/70 bg-background/80 px-3 text-xs text-foreground"
                    >
                      <option value="all">All bloodlines</option>
                      {availableBloodlines.map((bl) => (
                        <option key={bl.id} value={bl.id}>
                          {bl.label} ({bl.count})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <NexusView
                  data={nexusCast}
                  categories={allCategories}
                  isAdmin={isAdmin}
                  onEdit={(e) => setEditing(e)}
                />
              </>
            ) : (
              <div data-spoiler="archive">
                <NexusExplorer
                  label={title}
                  initialQuery={initialQuery}
                  records={(data ?? []).map((e) => ({
                    id: e.id,
                    title: e.name,
                    group: e.category || e.kind,
                    image: e.image_url,
                    icon: <GroupGenreEmblem entity={e} variant="seal" size="md" />,
                    subtitle: e.alias || e.kind,
                    entity: e,
                  }))}
                  renderDetail={({ entity: e }) => (
                    <NexusEntityDetail
                      summary={e}
                      isAdmin={isAdmin}
                      onOpen={(id) => setOpen({ id, rect: null })}
                      onEdit={setEditing}
                    />
                  )}
                />
              </div>
            )
          ) : (
            <>
              <div className="relative mb-4">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute z-10 left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={`Search ${title.toLowerCase()}…`}
                  className="glass h-11 rounded-full pl-10"
                />
              </div>

              {/* Series & Season Roster + Status/Role/Gender Filters */}
              <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-border/70 bg-secondary/20 p-3 text-xs">
                <label className="flex items-center gap-1.5">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Series Roster
                  </span>
                  <select
                    aria-label="Filter by series roster"
                    value={rosterSeriesId}
                    onChange={(ev) => {
                      setRosterSeriesId(ev.target.value);
                      setRosterSeason(1);
                    }}
                    className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                  >
                    <option value="">All Series</option>
                    {allSeriesList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </label>

                {rosterSeriesId && (
                  <label className="flex items-center gap-1.5">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Season
                    </span>
                    <select
                      aria-label="Filter by season roster"
                      value={rosterSeason}
                      onChange={(ev) => setRosterSeason(Number(ev.target.value))}
                      className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                    >
                      {activeSeasonNames.map((label, idx) => (
                        <option key={idx} value={idx + 1}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {view === "characters" && (
                  <>
                    <select
                      aria-label="Filter by status"
                      value={statusFilter}
                      onChange={(ev) => setStatusFilter(ev.target.value)}
                      className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                    >
                      <option value="all">All Statuses</option>
                      {DOSSIER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Filter by role"
                      value={roleFilter}
                      onChange={(ev) => setRoleFilter(ev.target.value)}
                      className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                    >
                      <option value="all">All Roles</option>
                      {DOSSIER_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Filter by gender"
                      value={genderFilter}
                      onChange={(ev) => setGenderFilter(ev.target.value)}
                      className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                    >
                      <option value="all">All Genders</option>
                      {DOSSIER_GENDERS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Filter by reading tracker"
                      value={readingFilter}
                      onChange={(ev) =>
                        setReadingFilter(
                          ev.target.value as "all" | "bookmarked" | "reading" | "read" | "unread",
                        )
                      }
                      className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                    >
                      <option value="all">All Reading</option>
                      <option value="bookmarked">Bookmarked ({trackerCounts.bookmarked})</option>
                      <option value="reading">Reading ({trackerCounts.reading})</option>
                      <option value="read">Read ({trackerCounts.read})</option>
                      <option value="unread">Unread</option>
                    </select>
                    {availableBloodlines.length > 0 && (
                      <select
                        aria-label="Filter by bloodline"
                        value={bloodlineFilter}
                        onChange={(ev) => setBloodlineFilter(ev.target.value)}
                        className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                      >
                        <option value="all">All Bloodlines</option>
                        {availableBloodlines.map((bl) => (
                          <option key={bl.id} value={bl.id}>
                            {bl.label} ({bl.count})
                          </option>
                        ))}
                      </select>
                    )}
                  </>
                )}

                {isAdmin && allSeriesList.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="ml-auto h-8 text-xs"
                    onClick={() => {
                      if (!rosterSeriesId && allSeriesList[0]) {
                        setRosterSeriesId(allSeriesList[0].id);
                        setRosterSeason(1);
                      }
                      setRosterOpen(true);
                    }}
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Season Roster (Add Character / Org)
                  </Button>
                )}
              </div>

              {rosterSeriesId && (
                <div className="mb-4 rounded-xl border border-accent/30 bg-accent/5 p-3 text-xs">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold uppercase tracking-wider text-accent">
                      Roster · {activeSeasonLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRosterSeriesId("")}
                      className="text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      Clear season filter
                    </button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        Characters ({seasonCharacters.length}):
                      </span>{" "}
                      {seasonCharacters.length > 0
                        ? seasonCharacters.map((c) => c.name).join(", ")
                        : "None recorded yet"}
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        Organizations ({seasonOrganizations.length}):
                      </span>{" "}
                      {seasonOrganizations.length > 0
                        ? seasonOrganizations.map((o) => o.name).join(", ")
                        : "None recorded yet"}
                    </div>
                  </div>
                </div>
              )}

              {view === "characters" && (
                <CastGroupChips value={castGroup} onChange={setCastGroup} className="mb-3" />
              )}
              <div data-no-swipe className="mb-6 flex gap-1.5 overflow-x-auto pb-1">
                {["all", ...allCategories].map((k) => (
                  <button
                    key={k}
                    onClick={() => setCat(k)}
                    className={`whitespace-nowrap rounded-full px-3 py-1 text-xs ${cat === k ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    {k === "all" ? "All" : k}
                  </button>
                ))}
                <span className="mx-1 w-px self-stretch bg-border" />
                {(
                  [
                    ["grid", "Grid"],
                    ["list", "List"],
                    ["showcase", "Showcase"],
                  ] as const
                ).map(([v, label]) => (
                  <button
                    key={v}
                    onClick={() => {
                      setViewMode(v);
                      try {
                        localStorage.setItem("scu-card-view", v);
                      } catch {
                        /* noop */
                      }
                    }}
                    className={`whitespace-nowrap rounded-full px-3 py-1 text-xs ${viewMode === v ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {isLoading ? (
                <EntityGridSkeleton />
              ) : list.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-16 text-center">
                  <p className="text-sm text-muted-foreground">
                    {data?.length
                      ? "No matches for the current filters."
                      : "Nothing in the archive yet."}
                  </p>
                  {data?.length ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setQ("");
                        setCat("all");
                        setStatusFilter("all");
                        setRoleFilter("all");
                        setGenderFilter("all");
                        setBloodlineFilter("all");
                        setReadingFilter("all");
                        setCastGroup("all");
                        setRosterSeriesId("");
                        setRosterSeason(1);
                      }}
                    >
                      Clear filters
                    </Button>
                  ) : null}
                </div>
              ) : viewMode === "showcase" ? (
                <ShowcaseView
                  list={gridList}
                  onOpen={(e) => {
                    sfx.tierReveal(e.character_tier);
                  }}
                />
              ) : (
                <div
                  className={
                    viewMode === "grid"
                      ? "scu-card-grid grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
                      : "scu-card-grid grid gap-3"
                  }
                >
                  {gridVisible.map((e, i) => (
                    <EntityGridCard
                      key={e.id}
                      e={e}
                      index={i}
                      showKind={kinds.length > 1}
                      seriesId={rosterSeriesId || undefined}
                      seasonNumber={rosterSeriesId ? rosterSeason : undefined}
                      motionActive={motionActive}
                      specTransition={spec.transition}
                      cardVariants={spec.cardVariants}
                      isAdmin={isAdmin}
                      onEdit={setEditing}
                      onSeasonEdit={setSeasonEditing}
                      onMerge={setMerging}
                      onDelete={setDeleting}
                    />
                  ))}
                </div>
              )}
              {!gridDone && viewMode !== "showcase" && (
                <div ref={gridSentinelRef} aria-hidden="true" className="h-px" />
              )}
            </>
          )}
        </main>
      )}

      {compareEntity && (
        <CompareSentinel open={compareOpen} onOpenChange={setCompareOpen} entity={compareEntity} />
      )}

      <AnimatePresence>
        {opened && (
          <DetailOverlay
            key={opened.id}
            e={opened}
            from={open?.rect ?? null}
            onClose={() => setOpen(null)}
            isAdmin={isAdmin}
            onOpen={(target) => setOpen({ id: target.id, rect: null })}
          />
        )}
      </AnimatePresence>

      {editing !== undefined && (
        <EntityDialog
          key={editing?.id ?? "new"}
          open
          onOpenChange={(o) => !o && setEditing(undefined)}
          entity={editing}
          defaultKind={kinds[0] ?? "character"}
          allowedKinds={kinds}
          onSaved={(saved) => {
            if (cat !== "all") {
              const nextCat = saved.category?.trim() ? saved.category.trim() : "all";
              if (nextCat !== cat) setCat(nextCat);
            }
          }}
        />
      )}
      {isAdmin && rosterOpen && (rosterSeriesId || allSeriesList[0]) && (
        <NexusRosterEditor
          open
          onClose={() => setRosterOpen(false)}
          entities={rosterCharsPool}
          seriesId={rosterSeriesId || allSeriesList[0]!.id}
          season={rosterSeason}
          label={activeSeasonLabel || `${allSeriesList[0]!.title} · Season ${rosterSeason}`}
        />
      )}
      {isAdmin && seasonEditing && (
        <SeasonEditor
          open
          onClose={() => setSeasonEditing(null)}
          entity={seasonEditing}
          seasonKey={rosterSeriesId ? `${rosterSeriesId}:${rosterSeason}` : null}
          seasonLabel={activeSeasonLabel || "All seasons"}
          seriesCards={allSeriesList.map((s) => ({
            id: s.id,
            title: s.title,
            seasons: seriesSeasonNames(s),
          }))}
          onSeasonChange={(next) => {
            if (next) {
              setRosterSeriesId(next.seriesId);
              setRosterSeason(next.n);
            } else {
              setRosterSeriesId("");
            }
          }}
          onSaved={() => {
            void invalidateArchive(qc);
          }}
        />
      )}
      {merging && (
        <MergeEntityDialog open onOpenChange={(o) => !o && setMerging(null)} entity={merging} />
      )}
      <DeleteConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => {
          if (!o) setDeleting(null);
        }}
        title={`Delete ${deleting?.name ?? "entry"}?`}
        description="This permanently removes the entry and its lore notes."
        busy={deletingBusy}
        onConfirm={doDelete}
      />
    </>
  );
}

const EntityGridCard = memo(function EntityGridCard({
  e,
  index,
  showKind,
  seriesId,
  seasonNumber,
  motionActive,
  specTransition,
  cardVariants,
  isAdmin,
  onEdit,
  onSeasonEdit,
  onMerge,
  onDelete,
}: {
  e: Entity;
  index: number;
  showKind: boolean;
  seriesId?: string | undefined;
  seasonNumber?: number | undefined;
  motionActive: boolean;
  specTransition: ReturnType<typeof useAppMotion>["spec"]["transition"];
  cardVariants: ReturnType<typeof useAppMotion>["spec"]["cardVariants"];
  isAdmin: boolean;
  onEdit: (e: Entity) => void;
  onSeasonEdit: (e: Entity) => void;
  onMerge: (e: Entity) => void;
  onDelete: (e: Entity) => void;
}) {
  const cardClass = `glass group relative flex gap-4 overflow-hidden rounded-2xl p-4 ${
    motionActive
      ? `transition-transform duration-200 hover:-translate-y-0.5 hover:glow-ring ${tierDef(e.character_tier)?.vfxClass ?? ""} ${animationClass(e.animation_style)}`
      : ""
  }`;
  const cardStyle = {
    "--scu-aura": e.accent_glow ?? e.theme_color ?? "#a855f7",
  } as CSSProperties;
  const inner = (
    <>
      {motionActive && <span aria-hidden="true" className="scu-spotlight" />}
      <AbilityCardCanvas
        abilities={e.abilities}
        theme={e.card_theme}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-30 transition-opacity group-hover:opacity-60"
      />
      <Link
        to="/character"
        search={{
          e: e.id,
          ...(seriesId ? { series: seriesId, season: seasonNumber ?? 1 } : {}),
        }}
        className="relative flex min-w-0 flex-1 gap-4"
      >
        <Avatar e={e} size="h-16 w-16" />
        <CardBody e={e} showKind={showKind} seriesId={seriesId} seasonNumber={seasonNumber} />
      </Link>
      {e.kind === "character" &&
        (() => {
          const entry = getReadingEntry(e.name);
          if (!entry.bookmarked && entry.status === "unread") return null;
          return (
            <div className="pointer-events-none absolute right-2 top-2 flex items-center gap-1">
              {entry.bookmarked && (
                <span className="rounded-full border border-amber-500/45 bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-200">
                  Saved
                </span>
              )}
              {entry.status !== "unread" && (
                <span
                  className={`rounded-full border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${
                    entry.status === "read"
                      ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200"
                      : "border-sky-500/45 bg-sky-500/15 text-sky-700 dark:text-sky-200"
                  }`}
                >
                  {entry.status === "read" ? "Read" : "Reading"}
                </span>
              )}
            </div>
          );
        })()}
      {e.theme_song_url && <ThemeSongButton url={e.theme_song_url} />}
      {isAdmin && (
        <div className="flex shrink-0 flex-col gap-1">
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 active:scale-90"
            aria-label="Edit"
            onClick={() => onEdit(e)}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          {e.kind === "character" && (
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 text-accent active:scale-90"
              aria-label="Edit season dossier"
              title="Edit Season Dossier & Abilities"
              onClick={() => onSeasonEdit(e)}
            >
              <BookOpen className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 active:scale-90"
            aria-label="Merge into another entry"
            onClick={() => onMerge(e)}
          >
            <GitMerge className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 text-destructive active:scale-90"
            aria-label="Delete"
            onClick={() => onDelete(e)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </>
  );

  if (!motionActive) {
    return (
      <article className={cardClass} style={cardStyle}>
        {inner}
      </article>
    );
  }

  return (
    <motion.article
      variants={cardVariants}
      initial="initial"
      animate="animate"
      whileHover="hover"
      whileTap="tap"
      transition={{
        ...specTransition,
        delay: Math.min(index * 0.02, 0.2),
      }}
      className={cardClass}
      style={cardStyle as MotionStyle}
    >
      {inner}
    </motion.article>
  );
});

function NexusEntityDetail({
  summary,
  isAdmin,
  onOpen,
  onEdit,
}: {
  summary: Entity;
  isAdmin: boolean;
  onOpen: (id: string) => void;
  onEdit: (e: Entity) => void;
}) {
  const { data: full } = useQuery(entityByIdQuery(summary.id));
  const e = full ?? summary;
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="break-words text-2xl">{e.name}</h2>
        <GroupGenreEmblem entity={e} variant="badge" size="sm" />
      </div>
      {e.image_url ? (
        <img
          src={e.image_url}
          alt={e.name}
          loading="lazy"
          decoding="async"
          className="h-52 w-full rounded-lg object-contain"
        />
      ) : (
        <div className="grid h-36 place-items-center rounded-lg border border-border/60 bg-background/40">
          <GroupGenreEmblem entity={e} variant="crest" size="lg" />
        </div>
      )}
      <p className="whitespace-pre-line text-sm leading-relaxed">
        {e.description || "No description recorded."}
      </p>
      {e.kind !== "character" && <NamedAlongside group={e} variant="nexus" />}
      {e.kind === "character" && (
        <div className="flex flex-wrap items-center gap-2">
          <ReadingTrackerControl name={e.name} />
          <Button asChild variant="outline" size="sm" className="h-8 px-2.5 text-xs">
            <Link to="/profile">Reading Hub</Link>
          </Button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => onOpen(e.id)}>
          <BookOpen className="h-4 w-4" /> Full dossier
        </Button>
        {e.kind === "character" && (
          <Button asChild variant="outline">
            <Link to="/compare" search={{ a: e.id }}>
              <GitCompareArrows className="h-4 w-4" /> Compare
            </Link>
          </Button>
        )}
        {isAdmin && (
          <Button variant="outline" onClick={() => onEdit(e)}>
            <Pencil className="h-4 w-4" /> Edit
          </Button>
        )}
      </div>
    </div>
  );
}
