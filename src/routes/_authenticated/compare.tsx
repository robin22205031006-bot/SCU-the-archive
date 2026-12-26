import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  ArrowLeftRight,
  Download,
  ExternalLink,
  Link2,
  Network,
  Shuffle,
  Sparkles,
  Swords,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  describeEntityRelation,
  entitiesQuery,
  entityRelationsQuery,
  type Entity,
} from "@/lib/entities";
import { ArchiveSkeleton } from "@/components/archive-skeleton";
import { useAppMotion } from "@/hooks/use-app-motion";
import { useIsManga, useUiMode } from "@/hooks/use-ui-mode";
import { useUiStyle } from "@/lib/ui-style";
import { NEXUS_STATS, readDossier, resolveNexusStats } from "@/lib/nexus-season";
import {
  createCharacterResolver,
  linkStoryText,
  readStoryDossier,
  relationshipLinks,
  type StoryLinkTarget,
} from "@/lib/story-dossier";
import { MangaChapterBanner } from "@/components/manga-primitives";
import { computeReaderSeal, readerShieldOption, useReaderShield } from "@/lib/reader-shield";
import { abilityDef } from "@/lib/abilities";
import {
  ABILITY_SECTOR_LABELS,
  ABILITY_SECTOR_ORDER,
  partitionByAbilitySector,
} from "@/lib/ability-branch";
import { applySealToCharacters } from "@/lib/spoiler-settings";
import { PowerComparePanel } from "@/components/power-compare-panel";
import { VersusClashPanel } from "@/components/versus-clash-panel";
import { getCombatStats } from "@/lib/combat-stats";
import { resolveDossierTheme } from "@/lib/dossier-theme";
import {
  computeCompareRadarMetrics,
  computeMatchupSummary,
  resolveFeaturedRivalries,
} from "@/lib/compare-matchup";
import { CompareRadarChart } from "@/components/compare-radar-chart";
import { MatchupNotesCard } from "@/components/matchup-notes-card";
import { computeAbilityInsights } from "@/lib/ability-insights";
import { buildCharacterElementalCluster } from "@/lib/elemental-cluster";
import { ElementalClusterGraph } from "@/components/elemental-cluster-graph";
import { findRelationshipPath } from "@/lib/relationship-path";
import { downloadMatchupSnapshot, type SnapshotStyle } from "@/lib/snapshot-card";

type CompareSearch = {
  mode?: "characters" | "powers" | undefined;
  a?: string | undefined;
  b?: string | undefined;
  pa?: string | undefined;
  pb?: string | undefined;
};

export const Route = createFileRoute("/_authenticated/compare")({
  head: () => ({
    meta: [
      { title: "Compare characters — Sentinels Cinematic Universe" },
      {
        name: "description",
        content:
          "Two SCU characters side by side: role, tier, abilities, stats, and canon relationships.",
      },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): CompareSearch => ({
    mode: s["mode"] === "powers" ? "powers" : undefined,
    a: typeof s["a"] === "string" ? s["a"] : undefined,
    b: typeof s["b"] === "string" ? s["b"] : undefined,
    pa: typeof s["pa"] === "string" ? s["pa"] : undefined,
    pb: typeof s["pb"] === "string" ? s["pb"] : undefined,
  }),
  component: ComparePage,
});

/** Top-level numeric stats only (the season dossier map is shown on each dossier page). */
export function numericStats(stats: unknown): Record<string, number> {
  if (!stats || typeof stats !== "object" || Array.isArray(stats)) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(stats as Record<string, unknown>)) {
    if (k !== "dossier" && typeof v === "number" && Number.isFinite(v)) out[k] = v;
  }
  return out;
}

/** Collects dossier season keys present on either character (excluding "all"). */
export function availableSeasonKeys(left?: Entity, right?: Entity): string[] {
  const keys = new Set<string>();
  for (const entity of [left, right]) {
    if (!entity) continue;
    for (const [k, v] of Object.entries(readDossier(entity.stats))) {
      if (k === "all" || !v || typeof v !== "object") continue;
      if (v.stats && Object.keys(v.stats).length > 0) keys.add(k);
    }
  }
  return [...keys].sort();
}

/** Resolves organizations & bloodlines listed across a character's dossier entries. */
export function dossierAffiliations(entity?: Entity): {
  organizations: string[];
  bloodlines: string[];
} {
  if (!entity) return { organizations: [], bloodlines: [] };
  const orgs = new Set<string>();
  const bloodlines = new Set<string>();
  for (const entry of Object.values(readDossier(entity.stats))) {
    if (!entry || typeof entry !== "object") continue;
    if (Array.isArray(entry.organizations)) {
      for (const o of entry.organizations) {
        if (typeof o === "string" && o.trim()) orgs.add(o.trim());
      }
    }
    if (typeof entry.bloodline === "string" && entry.bloodline.trim()) {
      bloodlines.add(entry.bloodline.trim());
    }
  }
  return { organizations: [...orgs], bloodlines: [...bloodlines] };
}

export interface DirectBondAnalysis {
  leftMentionsRight: string[];
  rightMentionsLeft: string[];
  mutualConnections: StoryLinkTarget[];
}

/** Detects dossier mentions between two characters and finds mutual linked characters. */
export function analyzeDirectBonds(
  left: Entity,
  right: Entity,
  allChars: readonly Entity[],
): DirectBondAnalysis {
  const resolve = createCharacterResolver(allChars);
  const leftDossier = readStoryDossier(left);
  const rightDossier = readStoryDossier(right);

  const collect = (
    dossier: ReturnType<typeof readStoryDossier>,
    selfId: string,
  ): { mentions: Map<string, string[]>; targets: Map<string, StoryLinkTarget> } => {
    const mentions = new Map<string, string[]>();
    const targets = new Map<string, StoryLinkTarget>();
    if (!dossier) return { mentions, targets };
    const relSection = dossier.sections.find((s) => s.key === "relationships");
    if (relSection) {
      const segLists = relationshipLinks(relSection, resolve, selfId);
      segLists.forEach((segs, i) => {
        const line = relSection.items[i] ?? "";
        for (const seg of segs) {
          if (!seg.target) continue;
          targets.set(seg.target.id, seg.target);
          const list = mentions.get(seg.target.id) ?? [];
          if (!list.includes(line)) list.push(line);
          mentions.set(seg.target.id, list);
        }
      });
    }
    if (dossier.summary) {
      for (const seg of linkStoryText(dossier.summary, resolve, selfId)) {
        if (seg.target) targets.set(seg.target.id, seg.target);
      }
    }
    return { mentions, targets };
  };

  const l = collect(leftDossier, left.id);
  const r = collect(rightDossier, right.id);
  const mutualConnections: StoryLinkTarget[] = [];
  for (const [id, target] of l.targets.entries()) {
    if (id !== right.id && id !== left.id && r.targets.has(id)) {
      mutualConnections.push(target);
    }
  }
  return {
    leftMentionsRight: l.mentions.get(right.id) ?? [],
    rightMentionsLeft: r.mentions.get(left.id) ?? [],
    mutualConnections: mutualConnections.slice(0, 8),
  };
}

function ComparePage() {
  const { mode, a, b, pa, pb } = Route.useSearch();
  const activeMode: "characters" | "powers" = mode === "powers" ? "powers" : "characters";
  const navigate = useNavigate({ from: "/compare" });
  const isManga = useIsManga();
  const { mode: visualMode } = useUiMode();
  const uiStyle = useUiStyle();
  const nexus = !isManga && uiStyle === "nexus";
  const { motionActive, spec } = useAppMotion();
  const [seasonKey, setSeasonKey] = useState<string>("all");
  const [shieldPreset, setShieldPreset] = useReaderShield();

  const { data, isLoading } = useQuery(entitiesQuery(["character"]));
  const rawChars = useMemo(() => data ?? [], [data]);
  const readerSeal = useMemo(() => computeReaderSeal(shieldPreset), [shieldPreset]);
  const chars = useMemo(
    () => (readerSeal ? applySealToCharacters(rawChars, readerSeal) : rawChars),
    [rawChars, readerSeal],
  );
  const hiddenCastCount = Math.max(0, rawChars.length - chars.length);
  const left = chars.find((c) => c.id === a);
  const right = chars.find((c) => c.id === b);
  const shieldedSelection =
    shieldPreset !== "full" &&
    ((a && !left && rawChars.some((c) => c.id === a)) ||
      (b && !right && rawChars.some((c) => c.id === b)));

  const { data: allRels } = useQuery(entityRelationsQuery);

  const set = (key: "a" | "b", id: string) =>
    navigate({ search: (prev: CompareSearch) => ({ ...prev, [key]: id || undefined }) });

  const seasonKeys = useMemo(() => availableSeasonKeys(left, right), [left, right]);
  const activeSeason = seasonKey !== "all" && seasonKeys.includes(seasonKey) ? seasonKey : "all";

  const leftTopStats = useMemo(() => numericStats(left?.stats), [left]);
  const rightTopStats = useMemo(() => numericStats(right?.stats), [right]);
  const statKeys = useMemo(
    () => [...new Set([...Object.keys(leftTopStats), ...Object.keys(rightTopStats)])],
    [leftTopStats, rightTopStats],
  );

  const nexusComparison = useMemo(() => {
    if (!left || !right) return [];
    const lArr = resolveNexusStats(left.stats, activeSeason === "all" ? null : activeSeason, null);
    const rArr = resolveNexusStats(right.stats, activeSeason === "all" ? null : activeSeason, null);
    return NEXUS_STATS.map((s, idx) => ({
      key: s.key,
      label: s.label,
      l: lArr[idx]?.value ?? 0,
      r: rArr[idx]?.value ?? 0,
    })).filter((row) => row.l > 0 || row.r > 0);
  }, [left, right, activeSeason]);

  const bondAnalysis = useMemo(
    () => (left && right ? analyzeDirectBonds(left, right, chars) : null),
    [left, right, chars],
  );

  const directDbBonds = useMemo(() => {
    if (!left || !right || !allRels?.length) return [];
    return allRels.filter(
      (r) =>
        (r.source_id === left.id && r.target_id === right.id) ||
        (r.source_id === right.id && r.target_id === left.id),
    );
  }, [left, right, allRels]);

  const connectionPath = useMemo(
    () => (left && right ? findRelationshipPath(left.id, right.id, chars, allRels ?? [], 5) : null),
    [left, right, chars, allRels],
  );

  const leftAff = useMemo(() => dossierAffiliations(left), [left]);
  const rightAff = useMemo(() => dossierAffiliations(right), [right]);
  const sharedOrgs = useMemo(
    () =>
      leftAff.organizations.filter((o) =>
        rightAff.organizations.some((ro) => ro.toLowerCase() === o.toLowerCase()),
      ),
    [leftAff, rightAff],
  );
  const sharedBloodlines = useMemo(
    () =>
      leftAff.bloodlines.filter((bl) =>
        rightAff.bloodlines.some((rb) => rb.toLowerCase() === bl.toLowerCase()),
      ),
    [leftAff, rightAff],
  );

  const sharedAbilities = useMemo(() => {
    if (!left || !right) return new Set<string>();
    const rSet = new Set(right.abilities ?? []);
    return new Set((left.abilities ?? []).filter((ab) => rSet.has(ab)));
  }, [left, right]);

  const abilityInsights = useMemo(
    () =>
      left && right
        ? computeAbilityInsights(left.abilities ?? [], right.abilities ?? [], (ab) =>
            abilityDef(ab),
          )
        : null,
    [left, right],
  );

  const [showClash, setShowClash] = useState(true);
  const leftTheme = useMemo(
    () =>
      left
        ? resolveDossierTheme({
            name: left.name,
            role: left.role,
            title: left.alias,
            status: left.status,
            themeColor: left.theme_color,
            accentGlow: left.accent_glow,
          })
        : null,
    [left],
  );
  const rightTheme = useMemo(
    () =>
      right
        ? resolveDossierTheme({
            name: right.name,
            role: right.role,
            title: right.alias,
            status: right.status,
            themeColor: right.theme_color,
            accentGlow: right.accent_glow,
          })
        : null,
    [right],
  );
  const featuredRivalries = useMemo(() => resolveFeaturedRivalries(chars), [chars]);
  const statRowsForSummary = useMemo(
    () =>
      nexusComparison.length > 0
        ? nexusComparison.map((row) => ({ l: row.l || undefined, r: row.r || undefined }))
        : statKeys.map((k) => ({ l: leftTopStats[k], r: rightTopStats[k] })),
    [nexusComparison, statKeys, leftTopStats, rightTopStats],
  );
  const matchupSummary = useMemo(
    () =>
      left && right
        ? computeMatchupSummary(left.abilities ?? [], right.abilities ?? [], statRowsForSummary)
        : null,
    [left, right, statRowsForSummary],
  );
  const compareRadarData = useMemo(() => {
    if (!left || !right) return [];
    const pickStats = (
      entity: Entity,
      top: Record<string, number>,
    ): Record<string, number | undefined> => {
      const resolved = resolveNexusStats(
        entity.stats,
        activeSeason === "all" ? null : activeSeason,
        null,
      );
      const out: Record<string, number | undefined> = { ...top };
      NEXUS_STATS.forEach((s, idx) => {
        const v = resolved[idx]?.value ?? 0;
        if (v > 0 || out[s.key] === undefined) out[s.key] = v;
      });
      return out;
    };
    return computeCompareRadarMetrics(
      left.abilities ?? [],
      right.abilities ?? [],
      pickStats(left, leftTopStats),
      pickStats(right, rightTopStats),
    );
  }, [left, right, activeSeason, leftTopStats, rightTopStats]);
  const pickRandomMatchup = () => {
    if (chars.length < 2) return;
    const i = Math.floor(Math.random() * chars.length);
    let j = Math.floor(Math.random() * (chars.length - 1));
    if (j >= i) j += 1;
    const ca = chars[i];
    const cb = chars[j];
    if (ca && cb) {
      void navigate({ search: (prev: CompareSearch) => ({ ...prev, a: ca.id, b: cb.id }) });
    }
  };

  const leftDossier = useMemo(() => (left ? readStoryDossier(left) : null), [left]);
  const rightDossier = useMemo(() => (right ? readStoryDossier(right) : null), [right]);
  const hasDossierSnap = Boolean(
    leftDossier?.summary ||
    rightDossier?.summary ||
    leftDossier?.sections.some((s) => s.key === "origin" || s.key === "quotes") ||
    rightDossier?.sections.some((s) => s.key === "origin" || s.key === "quotes"),
  );

  const copyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Compare link copied");
    } catch {
      toast.error("Could not copy link");
    }
  };

  const exportSnapshot = () => {
    if (!left || !right || !matchupSummary) return;
    const style: SnapshotStyle = isManga
      ? "manga"
      : visualMode === "codex"
        ? "codex"
        : uiStyle === "nexus"
          ? "nexus"
          : uiStyle === "minimal"
            ? "minimal"
            : "classic";
    const ok = downloadMatchupSnapshot({
      leftName: left.name,
      rightName: right.name,
      statBalance: `${matchupSummary.winsLeft} – ${matchupSummary.winsRight}`,
      overlapLabel: `${matchupSummary.sharedCount} (${matchupSummary.overlapPct}%)`,
      leftPeak: abilityInsights?.left.peakTier ?? null,
      rightPeak: abilityInsights?.right.peakTier ?? null,
      style,
      accentA: leftTheme?.glow,
      accentB: rightTheme?.glow,
    });
    if (ok) toast.success("Matchup snapshot saved");
    else toast.error("Could not export snapshot");
  };

  if (activeMode === "characters" && isLoading)
    return <ArchiveSkeleton cards={2} label="Loading characters" />;

  const panelClass = isManga
    ? "manga-panel border-[3px] border-foreground bg-card"
    : nexus
      ? "rounded-2xl border border-cyan-400/35 bg-slate-950/85 shadow-[0_0_24px_rgba(56,189,248,0.12)] sm:bg-slate-950/70 sm:backdrop-blur-md"
      : "rounded-xl border border-border bg-card/40";

  return (
    <main className={`mx-auto w-full max-w-5xl px-4 pb-24 sm:px-5 ${isManga ? "pt-6" : "pt-28"}`}>
      {isManga ? (
        <div className="grid gap-3">
          <MangaChapterBanner
            chapter="CH. 12 // VERSUS ARCHIVE"
            jp="比較・関係図"
            title="Compare"
            subtitle="Side-by-side breakdown of roles, abilities, combat stats, shared factions, and canon bonds."
            stamp="比較"
          />
          {left && right && (
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={exportSnapshot}
                className="inline-flex h-10 items-center gap-1.5 border-2 border-foreground bg-background px-3 font-mono text-xs font-semibold text-foreground hover:bg-foreground hover:text-background"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Save PNG
              </button>
              <button
                type="button"
                onClick={() => void copyShareUrl()}
                className="inline-flex h-10 items-center gap-1.5 border-2 border-foreground bg-background px-3 font-mono text-xs font-semibold text-foreground hover:bg-foreground hover:text-background"
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                Copy link
              </button>
            </div>
          )}
        </div>
      ) : (
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.25em] text-accent">Archive</p>
            <h1 className="mt-2 text-3xl font-medium sm:text-4xl">Compare characters</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Pick two characters to compare stats, abilities, factions, and canon bonds.
            </p>
          </div>
          {left && right && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={exportSnapshot}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-secondary px-3.5 text-xs font-medium text-foreground hover:border-accent hover:text-accent"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Save PNG
              </button>
              <button
                type="button"
                onClick={() => void copyShareUrl()}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-secondary px-3.5 text-xs font-medium text-foreground hover:border-accent hover:text-accent"
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                Copy link
              </button>
            </div>
          )}
        </header>
      )}
      <div
        role="tablist"
        aria-label="Comparison mode"
        className={`mt-6 flex flex-wrap gap-2 ${isManga ? "border-b-[3px] border-foreground pb-3" : ""}`}
      >
        {(
          [
            ["characters", "Characters"],
            ["powers", "Abilities, Skills & Roles"],
          ] as const
        ).map(([id, label]) => {
          const active = activeMode === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() =>
                navigate({
                  search: (prev: CompareSearch) => ({
                    ...prev,
                    mode: id === "powers" ? "powers" : undefined,
                  }),
                  replace: true,
                })
              }
              className={
                isManga
                  ? `border-2 border-foreground px-3.5 py-1.5 font-mono text-xs font-bold uppercase tracking-wider transition ${
                      active
                        ? "bg-foreground text-background shadow-[3px_3px_0_#b91c1c]"
                        : "bg-card text-foreground hover:bg-secondary"
                    }`
                  : `rounded-full border px-3.5 py-1.5 text-sm transition ${
                      active
                        ? "border-accent bg-accent/15 text-foreground"
                        : "border-border text-muted-foreground hover:text-foreground"
                    }`
              }
            >
              {label}
            </button>
          );
        })}
      </div>

      {activeMode === "powers" ? (
        <div className="mt-6">
          <PowerComparePanel
            pa={pa}
            pb={pb}
            onSelect={(slot, key) =>
              navigate({
                search: (prev: CompareSearch) => ({
                  ...prev,
                  mode: "powers",
                  [slot]: key || undefined,
                }),
              })
            }
            onSwap={() =>
              navigate({
                search: (prev: CompareSearch) => ({
                  ...prev,
                  mode: "powers",
                  pa: pb,
                  pb: pa,
                }),
              })
            }
          />
        </div>
      ) : (
        <>
          {shieldPreset !== "full" && (
            <div
              role="status"
              className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/35 bg-accent/10 px-3.5 py-2 text-xs text-foreground"
            >
              <span>
                Spoiler shield active:{" "}
                <strong>{readerShieldOption(shieldPreset).shortLabel}</strong>
                {hiddenCastCount > 0 ? ` (${hiddenCastCount} later cast hidden)` : ""}
                {shieldedSelection ? " — one selected character is not introduced yet." : ""}
              </span>
              <button
                type="button"
                onClick={() => setShieldPreset("full")}
                className="font-semibold underline underline-offset-2 hover:text-accent"
              >
                Show all
              </button>
            </div>
          )}

          <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-end gap-2 sm:gap-3">
            <Picker
              label="First character"
              value={a}
              chars={chars}
              isManga={isManga}
              onChange={(id) => set("a", id)}
            />
            <button
              type="button"
              aria-label="Swap characters"
              onClick={() => navigate({ search: { a: b, b: a } })}
              className={`mb-0.5 grid h-10 w-10 place-items-center text-muted-foreground hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                isManga
                  ? "border-2 border-foreground bg-background hover:bg-foreground hover:text-background"
                  : "rounded-full border border-border bg-secondary/50"
              }`}
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
            <Picker
              label="Second character"
              value={b}
              chars={chars}
              isManga={isManga}
              onChange={(id) => set("b", id)}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {chars.length >= 2 && (
              <button
                type="button"
                onClick={pickRandomMatchup}
                className={`inline-flex h-8 items-center gap-1.5 px-3 text-xs font-medium transition ${
                  isManga
                    ? "border-2 border-foreground bg-card text-foreground hover:bg-foreground hover:text-background"
                    : "rounded-full border border-border bg-secondary/50 text-foreground hover:border-accent hover:text-accent"
                }`}
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                Random
              </button>
            )}
            {featuredRivalries.map((r) => {
              const activePair =
                (left?.id === r.left.id && right?.id === r.right.id) ||
                (left?.id === r.right.id && right?.id === r.left.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() =>
                    void navigate({
                      search: (prev: CompareSearch) => ({ ...prev, a: r.left.id, b: r.right.id }),
                    })
                  }
                  className={`inline-flex h-8 items-center px-3 text-xs transition ${
                    isManga
                      ? `border-2 border-foreground font-mono font-semibold ${
                          activePair
                            ? "bg-foreground text-background"
                            : "bg-card text-foreground hover:bg-secondary"
                        }`
                      : `rounded-full border ${
                          activePair
                            ? "border-accent bg-accent/15 text-foreground"
                            : "border-border/80 bg-card/50 text-muted-foreground hover:border-accent/60 hover:text-foreground"
                        }`
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
            <Link
              to="/silk"
              className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-full border border-border/70 bg-secondary/40 px-3 text-xs text-muted-foreground transition hover:border-accent hover:text-foreground"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Silk Studio
            </Link>
          </div>

          {!left || !right ? (
            <p
              className={`mt-12 p-8 text-center text-sm text-muted-foreground ${
                isManga
                  ? "manga-panel border-[3px] border-dashed border-foreground bg-card"
                  : "rounded-xl border border-dashed border-border"
              }`}
            >
              {left || right
                ? "Choose one more character to compare."
                : "Choose two characters to start."}
            </p>
          ) : (
            <div className="mt-8 grid gap-6" data-spoiler="char">
              {/* Silk World Matchup Banner & Summary Strip */}
              {leftTheme && rightTheme && matchupSummary && (
                <section
                  aria-label="Matchup overview"
                  className={`grid gap-4 p-4 sm:p-5 ${panelClass}`}
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[
                      {
                        e: left,
                        theme: leftTheme,
                        unique: matchupSummary.uniqueLeft,
                        wins: matchupSummary.winsLeft,
                      },
                      {
                        e: right,
                        theme: rightTheme,
                        unique: matchupSummary.uniqueRight,
                        wins: matchupSummary.winsRight,
                      },
                    ].map(({ e, theme, unique, wins }) => (
                      <div
                        key={e.id}
                        className="relative overflow-hidden rounded-xl border p-3.5 transition-all"
                        style={{
                          borderColor: `${theme.glow}66`,
                          background: `radial-gradient(80% 100% at 15% 15%, ${theme.primary}38, transparent 72%), radial-gradient(70% 90% at 90% 85%, ${theme.glow}22, transparent 75%), color-mix(in oklab, var(--card) 86%, transparent)`,
                        }}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p
                              className="text-[10px] font-semibold uppercase tracking-[0.22em]"
                              style={{ color: theme.glow }}
                            >
                              {theme.physics ?? theme.worldStyle ?? "silk"} · {theme.alignment}
                            </p>
                            <Link
                              to="/character"
                              search={{ e: e.id }}
                              className="mt-0.5 inline-flex items-center gap-1 text-base font-semibold text-foreground hover:underline"
                            >
                              <span className="truncate">{e.name}</span>
                              <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                            </Link>
                          </div>
                          <div className="shrink-0 text-right font-mono text-[11px] text-foreground/85">
                            <div>
                              {wins} stat lead{wins === 1 ? "" : "s"}
                            </div>
                            <div className="text-muted-foreground">{unique} unique</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3 text-xs">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-muted-foreground">
                        Stat balance:{" "}
                        <strong className="text-foreground">
                          {matchupSummary.winsLeft} – {matchupSummary.winsRight}
                        </strong>
                        {matchupSummary.ties > 0 ? ` (${matchupSummary.ties} tied)` : ""}
                      </span>
                      {matchupSummary.totalLeft + matchupSummary.totalRight > 0 && (
                        <span className="font-mono text-foreground">
                          {matchupSummary.leadSide === "even"
                            ? "Even total"
                            : `${matchupSummary.leadSide === "left" ? left.name : right.name} +${Math.abs(matchupSummary.delta)} total`}
                        </span>
                      )}
                      <span className="text-muted-foreground">
                        Ability overlap:{" "}
                        <strong className="text-accent">
                          {matchupSummary.sharedCount} ({matchupSummary.overlapPct}%)
                        </strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowClash((v) => !v)}
                      aria-expanded={showClash}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-3 text-xs font-medium text-foreground hover:border-accent hover:text-accent"
                    >
                      <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                      {showClash ? "Hide clash" : "Versus clash"}
                    </button>
                  </div>

                  {showClash && (
                    <VersusClashPanel
                      nameA={left.name}
                      nameB={right.name}
                      statsA={getCombatStats(left.stats)}
                      statsB={getCombatStats(right.stats)}
                      colorA={leftTheme.glow}
                      colorB={rightTheme.glow}
                    />
                  )}
                </section>
              )}

              {leftTheme && rightTheme && compareRadarData.length > 0 && (
                <CompareRadarChart
                  nameLeft={left.name}
                  nameRight={right.name}
                  colorLeft={leftTheme.glow}
                  colorRight={rightTheme.glow}
                  data={compareRadarData}
                  seasonLabel={
                    activeSeason === "all"
                      ? "All-time profile"
                      : activeSeason.includes(":")
                        ? `Season ${activeSeason.split(":")[1]}`
                        : activeSeason
                  }
                  panelClass={panelClass}
                />
              )}

              {abilityInsights &&
                (abilityInsights.left.branches.length > 0 ||
                  abilityInsights.right.branches.length > 0) && (
                  <section
                    aria-label="Ability synergy and counter insights"
                    data-testid="compare-ability-insights"
                    className={`grid gap-3 p-4 sm:p-5 ${panelClass}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2">
                      <h2 className="text-sm font-semibold sm:text-base">
                        Ability synergy &amp; contrasts
                      </h2>
                      <span className="text-[11px] text-muted-foreground">
                        {abilityInsights.tierEdge === "even"
                          ? "Matched peak tier"
                          : `${abilityInsights.tierEdge === "left" ? left.name : right.name} holds peak tier edge`}
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {[
                        { name: left.name, prof: abilityInsights.left, color: leftTheme?.glow },
                        { name: right.name, prof: abilityInsights.right, color: rightTheme?.glow },
                      ].map((side) => (
                        <div key={side.name} className="grid gap-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span
                              className="truncate font-semibold"
                              style={side.color ? { color: side.color } : undefined}
                            >
                              {side.name}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                              {side.prof.peakTier ? `Peak: ${side.prof.peakTier}` : "No ranked kit"}
                              {side.prof.highTierCount > 0
                                ? ` · ${side.prof.highTierCount} high-tier`
                                : ""}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {side.prof.branches.slice(0, 6).map((br) => (
                              <span
                                key={br.id}
                                className="rounded-full border border-border/70 bg-background/55 px-2 py-0.5 text-[11px] text-foreground/90"
                              >
                                {br.label}
                                {br.count > 1 ? ` ×${br.count}` : ""}
                              </span>
                            ))}
                            {side.prof.branches.length === 0 && (
                              <span className="text-[11px] text-muted-foreground">
                                No cataloged ability branches
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {(abilityInsights.sharedBranches.length > 0 ||
                      abilityInsights.contrasts.length > 0 ||
                      abilityInsights.synergyNotes.length > 0) && (
                      <div className="grid gap-2 border-t border-border/50 pt-2.5 text-xs">
                        {abilityInsights.sharedBranches.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                              Shared branches:
                            </span>
                            {abilityInsights.sharedBranches.map((br) => (
                              <span
                                key={br.id}
                                className="rounded-full border border-accent/50 bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent"
                              >
                                {br.label}
                              </span>
                            ))}
                          </div>
                        )}
                        {abilityInsights.contrasts.length > 0 && (
                          <div className="grid gap-1.5 sm:grid-cols-2">
                            {abilityInsights.contrasts.map((c) => (
                              <div
                                key={c.id}
                                className="rounded-lg border border-border/60 bg-background/45 px-2.5 py-1.5"
                              >
                                <p className="text-[11px] font-semibold text-foreground">
                                  {c.label}
                                </p>
                                <p className="text-[11px] leading-snug text-muted-foreground">
                                  {c.note}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                        {abilityInsights.synergyNotes.length > 0 && (
                          <ul className="grid gap-0.5 text-[11px] text-muted-foreground">
                            {abilityInsights.synergyNotes.map((note) => (
                              <li key={note}>• {note}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}

                    <ElementalClusterGraph
                      title="Elemental relationship cluster"
                      data={buildCharacterElementalCluster(
                        left.name,
                        right.name,
                        abilityInsights,
                        leftTheme?.glow,
                        rightTheme?.glow,
                      )}
                    />
                  </section>
                )}

              {connectionPath && connectionPath.found && connectionPath.degrees > 0 && (
                <section
                  aria-label="How are they connected"
                  data-testid="compare-connection-path"
                  className={`grid gap-2.5 p-4 sm:p-5 ${panelClass}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold sm:text-base">
                      <Network className="h-4 w-4 text-accent" aria-hidden="true" />
                      How are they connected?
                    </h2>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                      {connectionPath.degrees} step{connectionPath.degrees === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    {connectionPath.nodes.map((node, idx) => (
                      <span key={node.id} className="inline-flex items-center gap-1.5">
                        <Link
                          to="/character"
                          search={{ e: node.id }}
                          className="rounded-full border border-border/80 bg-background/60 px-2.5 py-0.5 font-medium text-foreground hover:border-accent hover:text-accent"
                        >
                          {node.name}
                        </Link>
                        {idx < connectionPath.steps.length && (
                          <span
                            className="text-[10px] text-muted-foreground"
                            title={connectionPath.steps[idx]?.reason}
                          >
                            →
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {/* Mobile stacked comparison (no horizontal scrolling on phones) */}
              <div className="grid gap-4 sm:hidden">
                <div className={`grid grid-cols-2 gap-3 p-3.5 ${panelClass}`}>
                  {[left, right].map((person) => (
                    <div key={person.id} className="flex min-w-0 flex-col gap-2">
                      {person.image_url && (
                        <img
                          src={person.image_url}
                          alt=""
                          className={`h-24 w-full object-cover object-top ${
                            isManga
                              ? "border-2 border-foreground"
                              : "rounded-lg border border-border/60"
                          }`}
                          loading="lazy"
                        />
                      )}
                      <Link
                        to="/character"
                        search={{ e: person.id }}
                        className="inline-flex items-center gap-1 text-sm font-semibold text-foreground hover:text-accent"
                      >
                        <span className="truncate">{person.name}</span>
                        <ExternalLink className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
                      </Link>
                      {person.role && (
                        <p className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                          {person.role}
                        </p>
                      )}
                    </div>
                  ))}
                  {seasonKeys.length > 0 && (
                    <label className="col-span-2 mt-1 grid gap-1 text-[10px] uppercase tracking-widest text-muted-foreground">
                      Stat profile
                      <select
                        aria-label="Compare season profile (mobile)"
                        value={activeSeason}
                        onChange={(e) => setSeasonKey(e.target.value)}
                        className={`h-10 text-xs font-normal normal-case tracking-normal text-foreground ${
                          isManga
                            ? "border-2 border-foreground bg-background px-2 font-mono"
                            : "rounded-md border border-input bg-background px-2.5"
                        }`}
                      >
                        <option value="all">All-time</option>
                        {seasonKeys.map((k) => (
                          <option key={k} value={k}>
                            {k.includes(":") ? `Season ${k.split(":")[1]}` : k}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>

                <div className={`grid divide-y divide-border/60 p-3.5 ${panelClass}`}>
                  <MobilePair label="Also known as" l={left.alias} r={right.alias} />
                  <MobilePair label="Status" l={left.status} r={right.status} />
                  <MobilePair label="Category" l={left.category} r={right.category} />
                  <MobilePair label="Tier" l={left.character_tier} r={right.character_tier} />
                  {((left.abilities?.length ?? 0) > 0 || (right.abilities?.length ?? 0) > 0) &&
                    (() => {
                      const lGroup = partitionByAbilitySector(left.abilities ?? [], (ab) =>
                        abilityDef(ab),
                      );
                      const rGroup = partitionByAbilitySector(right.abilities ?? [], (ab) =>
                        abilityDef(ab),
                      );
                      return ABILITY_SECTOR_ORDER.map((sec) => {
                        if (!lGroup[sec].length && !rGroup[sec].length) return null;
                        const sharedCount = [...sharedAbilities].filter(
                          (ab) => lGroup[sec].includes(ab) || rGroup[sec].includes(ab),
                        ).length;
                        return (
                          <div key={sec} data-sector={sec} className="grid gap-2 py-3">
                            <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                              <span>{ABILITY_SECTOR_LABELS[sec]}</span>
                              {sharedCount > 0 && (
                                <span className="font-semibold text-accent">
                                  {sharedCount} shared
                                </span>
                              )}
                            </div>
                            <div className="grid grid-cols-2 gap-2.5">
                              {[lGroup[sec], rGroup[sec]].map((list, idx) => (
                                <ul key={idx} className="flex flex-wrap content-start gap-1">
                                  {list.length ? (
                                    list.map((ab) => (
                                      <li
                                        key={ab}
                                        className={`rounded-full border px-2 py-0.5 text-[11px] leading-tight ${
                                          sharedAbilities.has(ab)
                                            ? "border-accent bg-accent/10 text-foreground"
                                            : "border-border text-muted-foreground"
                                        }`}
                                      >
                                        {abilityDef(ab).label}
                                      </li>
                                    ))
                                  ) : (
                                    <li className="text-xs text-muted-foreground">—</li>
                                  )}
                                </ul>
                              ))}
                            </div>
                          </div>
                        );
                      });
                    })()}
                  {(nexusComparison.length > 0
                    ? nexusComparison.map((row) => ({
                        key: row.key,
                        label: row.label,
                        l: row.l || undefined,
                        r: row.r || undefined,
                        max: 100,
                      }))
                    : statKeys.map((k) => ({
                        key: k,
                        label: k.replace(/_/g, " "),
                        l: leftTopStats[k],
                        r: rightTopStats[k],
                        max: Math.max(leftTopStats[k] ?? 0, rightTopStats[k] ?? 0, 1),
                      }))
                  ).map((s) => (
                    <div key={s.key} className="grid gap-1.5 py-2.5">
                      <p className="text-[11px] font-medium capitalize tracking-wide text-muted-foreground">
                        {s.label}
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        {[
                          {
                            id: left.id,
                            v: s.l,
                            lead: (s.l ?? -1) > (s.r ?? -1),
                            diff:
                              s.l !== undefined && s.r !== undefined && s.l > s.r ? s.l - s.r : 0,
                          },
                          {
                            id: right.id,
                            v: s.r,
                            lead: (s.r ?? -1) > (s.l ?? -1),
                            diff:
                              s.r !== undefined && s.l !== undefined && s.r > s.l ? s.r - s.l : 0,
                          },
                        ].map((side) =>
                          side.v === undefined ? (
                            <span key={side.id} className="text-xs text-muted-foreground">
                              —
                            </span>
                          ) : (
                            <div key={side.id} className="flex items-center gap-1.5">
                              <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                                <motion.div
                                  key={`${left.id}-${right.id}-${activeSeason}-${side.id}-${s.key}`}
                                  className={`h-full origin-left rounded-full ${side.lead ? "bg-accent" : "bg-accent/55"}`}
                                  initial={motionActive ? { scaleX: 0 } : false}
                                  animate={{
                                    scaleX: Math.max(0, Math.min(1, side.v / s.max)),
                                  }}
                                  transition={motionActive ? STAT_BAR_SPRING : { duration: 0 }}
                                />
                              </div>
                              <span
                                className={`shrink-0 text-right text-xs tabular-nums ${side.lead ? "font-semibold text-accent" : "text-foreground"}`}
                              >
                                {side.v}
                                {side.diff > 0 && (
                                  <span className="ml-0.5 text-[10px] opacity-80">
                                    +{side.diff}
                                  </span>
                                )}
                              </span>
                            </div>
                          ),
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`hidden overflow-x-auto sm:block ${panelClass}`}>
                <table className="w-full min-w-[520px] table-fixed text-sm">
                  <caption className="sr-only">
                    {left.name} compared with {right.name}
                  </caption>
                  <thead>
                    <tr className="border-b border-border bg-card/60">
                      <th
                        scope="col"
                        className="w-32 p-3 text-left text-xs font-medium text-muted-foreground sm:w-40"
                      >
                        {seasonKeys.length > 0 && (
                          <label className="grid gap-1 text-[10px] uppercase tracking-widest">
                            Profile
                            <select
                              aria-label="Compare season profile"
                              value={activeSeason}
                              onChange={(e) => setSeasonKey(e.target.value)}
                              className={`h-8 text-xs font-normal normal-case tracking-normal text-foreground ${
                                isManga
                                  ? "border-2 border-foreground bg-background px-1.5 font-mono"
                                  : "rounded-md border border-input bg-background px-2"
                              }`}
                            >
                              <option value="all">All-time</option>
                              {seasonKeys.map((k) => (
                                <option key={k} value={k}>
                                  {k.includes(":") ? `Season ${k.split(":")[1]}` : k}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                      </th>
                      <Head e={left} isManga={isManga} />
                      <Head e={right} isManga={isManga} />
                    </tr>
                  </thead>
                  <tbody>
                    <Row label="Also known as" l={left.alias} r={right.alias} />
                    <Row label="Role" l={left.role} r={right.role} />
                    <Row label="Status" l={left.status} r={right.status} />
                    <Row label="Category" l={left.category} r={right.category} />
                    <Row label="Tier" l={left.character_tier} r={right.character_tier} />
                    <AbilityRow
                      l={left.abilities ?? []}
                      r={right.abilities ?? []}
                      shared={sharedAbilities}
                    />
                    {nexusComparison.length > 0
                      ? nexusComparison.map((row) => (
                          <StatRow
                            key={row.key}
                            animKey={`${left.id}-${right.id}-${activeSeason}-${row.key}`}
                            label={row.label}
                            l={row.l || undefined}
                            r={row.r || undefined}
                            maxScale={100}
                            motionActive={motionActive}
                          />
                        ))
                      : statKeys.map((k) => (
                          <StatRow
                            key={k}
                            animKey={`${left.id}-${right.id}-${activeSeason}-${k}`}
                            label={k}
                            l={leftTopStats[k]}
                            r={rightTopStats[k]}
                            motionActive={motionActive}
                          />
                        ))}
                  </tbody>
                </table>
              </div>

              <MatchupNotesCard
                leftId={left.id}
                rightId={right.id}
                leftName={left.name}
                rightName={right.name}
                panelClass={panelClass}
                isManga={isManga}
              />

              {hasDossierSnap && (
                <section
                  aria-label="Dossier snapshot"
                  data-testid="compare-dossier-snapshot"
                  className={`grid gap-4 p-4 sm:p-5 ${panelClass}`}
                >
                  <h2 className="border-b border-border/60 pb-2.5 text-base font-medium">
                    Dossier snapshot
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {[
                      { e: left, d: leftDossier },
                      { e: right, d: rightDossier },
                    ].map(({ e, d }) => {
                      const origin = d?.sections.find((s) => s.key === "origin");
                      const quote = d?.sections.find((s) => s.key === "quotes")?.items[0];
                      return (
                        <div
                          key={e.id}
                          className="grid content-start gap-2 text-xs leading-relaxed"
                        >
                          <Link
                            to="/character"
                            search={{ e: e.id }}
                            className="inline-flex items-center gap-1 text-sm font-semibold text-foreground hover:text-accent"
                          >
                            {e.name}
                            <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                          </Link>
                          {d?.summary && (
                            <p className="line-clamp-4 text-foreground/85">{d.summary}</p>
                          )}
                          {origin && (
                            <p className="line-clamp-3 text-muted-foreground">
                              <span className="font-semibold uppercase tracking-wider text-foreground/80">
                                Origin:{" "}
                              </span>
                              {origin.text}
                            </p>
                          )}
                          {quote && (
                            <blockquote className="border-l-2 border-accent/60 pl-2.5 italic text-foreground/80">
                              {quote}
                            </blockquote>
                          )}
                          {!d?.summary && !origin && !quote && (
                            <p className="text-muted-foreground">No dossier excerpt yet.</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              <section
                aria-label="Relationship links"
                data-testid="compare-relationships"
                className={`grid gap-4 p-4 sm:p-5 ${panelClass}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                  <div className="flex items-center gap-2">
                    <Network className="h-4 w-4 text-accent" aria-hidden="true" />
                    <h2 className="text-base font-medium">Relationship links &amp; shared ties</h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to="/abilities"
                      className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground hover:border-accent hover:text-accent"
                    >
                      Abilities <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/timeline"
                      className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground hover:border-accent hover:text-accent"
                    >
                      Timeline <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/atlas"
                      className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground hover:border-accent hover:text-accent"
                    >
                      Atlas <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/graph"
                      className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground hover:border-accent hover:text-accent"
                    >
                      Graph <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/clans"
                      className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground hover:border-accent hover:text-accent"
                    >
                      Clans <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                {directDbBonds.length > 0 && (
                  <div className="grid gap-1.5">
                    <p className="text-[11px] uppercase tracking-widest text-accent">
                      Recorded bonds
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {directDbBonds.map((rel) => {
                        const meta = describeEntityRelation(rel, left.id);
                        return (
                          <span
                            key={rel.id}
                            className="rounded-full border border-accent/60 bg-accent/10 px-3 py-1 text-xs text-foreground"
                          >
                            {meta.directionLabel}
                            {meta.detailLabel ? ` (${meta.detailLabel})` : ""}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {(sharedOrgs.length > 0 || sharedBloodlines.length > 0) && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {sharedOrgs.length > 0 && (
                      <div>
                        <p className="mb-1.5 text-[11px] uppercase tracking-widest text-muted-foreground">
                          Shared organizations
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {sharedOrgs.map((org) => (
                            <Link
                              key={org}
                              to="/orgs"
                              className="rounded-full border border-border bg-secondary/60 px-2.5 py-0.5 text-xs text-foreground hover:border-accent hover:text-accent"
                            >
                              {org}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                    {sharedBloodlines.length > 0 && (
                      <div>
                        <p className="mb-1.5 text-[11px] uppercase tracking-widest text-muted-foreground">
                          Shared bloodlines
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {sharedBloodlines.map((bl) => (
                            <Link
                              key={bl}
                              to="/clans"
                              className="rounded-full border border-accent/50 bg-accent/10 px-2.5 py-0.5 text-xs text-foreground hover:border-accent"
                            >
                              {bl}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {bondAnalysis &&
                  (bondAnalysis.leftMentionsRight.length > 0 ||
                    bondAnalysis.rightMentionsLeft.length > 0) && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {bondAnalysis.leftMentionsRight.length > 0 && (
                        <div className="rounded-lg border border-border/60 bg-background/40 p-3">
                          <p className="mb-1 text-[11px] uppercase tracking-widest text-muted-foreground">
                            In {left.name}&rsquo;s dossier
                          </p>
                          <ul className="space-y-1 text-xs leading-relaxed text-foreground/85">
                            {bondAnalysis.leftMentionsRight.slice(0, 3).map((line) => (
                              <li key={line}>{line}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {bondAnalysis.rightMentionsLeft.length > 0 && (
                        <div className="rounded-lg border border-border/60 bg-background/40 p-3">
                          <p className="mb-1 text-[11px] uppercase tracking-widest text-muted-foreground">
                            In {right.name}&rsquo;s dossier
                          </p>
                          <ul className="space-y-1 text-xs leading-relaxed text-foreground/85">
                            {bondAnalysis.rightMentionsLeft.slice(0, 3).map((line) => (
                              <li key={line}>{line}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                {bondAnalysis && bondAnalysis.mutualConnections.length > 0 && (
                  <div>
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-muted-foreground">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      Mutual connections
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {bondAnalysis.mutualConnections.map((target) => (
                        <div
                          key={target.id}
                          className="inline-flex items-center overflow-hidden rounded-full border border-border bg-secondary/50"
                        >
                          <Link
                            to="/character"
                            search={{ e: target.id }}
                            className="px-3 py-1.5 text-xs text-foreground hover:text-accent"
                          >
                            {target.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => set("b", target.id)}
                            title={`Compare ${left.name} with ${target.name}`}
                            aria-label={`Compare ${left.name} with ${target.name}`}
                            className="border-l border-border px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground hover:bg-accent/15 hover:text-accent"
                          >
                            VS
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {directDbBonds.length === 0 &&
                  sharedOrgs.length === 0 &&
                  sharedBloodlines.length === 0 &&
                  !bondAnalysis?.leftMentionsRight.length &&
                  !bondAnalysis?.rightMentionsLeft.length &&
                  !bondAnalysis?.mutualConnections.length && (
                    <p className="text-xs text-muted-foreground">
                      No direct canon bonds or shared affiliations recorded between {left.name} and{" "}
                      {right.name} yet.
                    </p>
                  )}
              </section>
            </div>
          )}
        </>
      )}
    </main>
  );
}

function Picker({
  label,
  value,
  chars,
  isManga,
  onChange,
}: {
  label: string;
  value?: string | undefined;
  chars: Entity[];
  isManga: boolean;
  onChange: (id: string) => void;
}) {
  return (
    <label className="grid gap-1 text-xs font-medium text-muted-foreground">
      {label}
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className={`h-11 min-w-0 bg-background px-2.5 text-sm font-normal text-foreground ${
          isManga ? "border-2 border-foreground font-mono" : "rounded-md border border-input"
        }`}
      >
        <option value="">Choose…</option>
        {chars.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function MobilePair({ label, l, r }: { label: string; l?: string | null; r?: string | null }) {
  if (!l && !r) return null;
  return (
    <div className="grid gap-1 py-2.5 first:pt-0 last:pb-0">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <div className="grid grid-cols-2 gap-2.5 text-xs leading-snug text-foreground">
        <span>{l || "—"}</span>
        <span>{r || "—"}</span>
      </div>
    </div>
  );
}

function Head({ e, isManga }: { e: Entity; isManga: boolean }) {
  return (
    <th scope="col" className="p-3 text-left align-bottom">
      {e.image_url && (
        <img
          src={e.image_url}
          alt=""
          className={`mb-2 h-16 w-16 object-cover ${
            isManga ? "border-2 border-foreground" : "rounded-lg border border-border/60"
          }`}
          loading="lazy"
        />
      )}
      <Link
        to="/character"
        search={{ e: e.id }}
        className="group inline-flex items-center gap-1 text-base font-medium text-foreground hover:text-accent sm:text-lg"
      >
        <span className="truncate">{e.name}</span>
        <ExternalLink
          className="h-3.5 w-3.5 shrink-0 opacity-60 transition-opacity group-hover:opacity-100"
          aria-hidden="true"
        />
      </Link>
    </th>
  );
}

function Row({ label, l, r }: { label: string; l?: string | null; r?: string | null }) {
  if (!l && !r) return null;
  return (
    <tr className="border-b border-border/60 last:border-0">
      <th scope="row" className="p-3 text-left text-xs font-medium text-muted-foreground">
        {label}
      </th>
      <td className="p-3">{l || "—"}</td>
      <td className="p-3">{r || "—"}</td>
    </tr>
  );
}

function AbilityRow({ l, r, shared }: { l: string[]; r: string[]; shared: Set<string> }) {
  if (!l.length && !r.length) return null;
  const lGroup = partitionByAbilitySector(l, (ab) => abilityDef(ab));
  const rGroup = partitionByAbilitySector(r, (ab) => abilityDef(ab));
  const list = (xs: string[]) =>
    xs.length ? (
      <ul className="flex flex-wrap gap-1.5">
        {xs.map((x) => (
          <li
            key={x}
            className={`rounded-full border px-2 py-0.5 text-xs ${
              shared.has(x)
                ? "border-accent bg-accent/10 text-foreground"
                : "border-border text-muted-foreground"
            }`}
          >
            {abilityDef(x).label}
            {shared.has(x) && <span className="sr-only"> (shared)</span>}
          </li>
        ))}
      </ul>
    ) : (
      "—"
    );
  return (
    <>
      {ABILITY_SECTOR_ORDER.map((sec) => {
        if (!lGroup[sec].length && !rGroup[sec].length) return null;
        const sharedCount = [...shared].filter(
          (ab) => lGroup[sec].includes(ab) || rGroup[sec].includes(ab),
        ).length;
        return (
          <tr key={sec} data-sector={sec} className="border-b border-border/60 last:border-0">
            <th
              scope="row"
              className="p-3 text-left align-top text-xs font-medium text-muted-foreground"
            >
              {ABILITY_SECTOR_LABELS[sec]}
              {sharedCount > 0 && (
                <span className="mt-1 block font-normal text-accent">
                  {sharedCount} shared (outlined)
                </span>
              )}
            </th>
            <td className="p-3 align-top">{list(lGroup[sec])}</td>
            <td className="p-3 align-top">{list(rGroup[sec])}</td>
          </tr>
        );
      })}
    </>
  );
}

const STAT_BAR_SPRING = {
  type: "spring" as const,
  stiffness: 260,
  damping: 20,
  mass: 0.75,
};

function StatRow({
  animKey,
  label,
  l,
  r,
  maxScale,
  motionActive,
}: {
  animKey: string;
  label: string;
  l?: number | undefined;
  r?: number | undefined;
  maxScale?: number;
  motionActive: boolean;
}) {
  const max = maxScale ?? Math.max(l ?? 0, r ?? 0, 1);
  const leftLead = (l ?? -1) > (r ?? -1);
  const rightLead = (r ?? -1) > (l ?? -1);
  const bar = (side: "l" | "r", v: number | undefined, other: number | undefined, lead: boolean) =>
    v === undefined ? (
      "—"
    ) : (
      <div className="flex items-center gap-2">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
          <motion.div
            key={`${animKey}-${side}`}
            className={`h-full origin-left rounded-full ${lead ? "bg-accent" : "bg-accent/55"}`}
            initial={motionActive ? { scaleX: 0 } : false}
            animate={{ scaleX: Math.max(0, Math.min(1, v / max)) }}
            transition={motionActive ? STAT_BAR_SPRING : { duration: 0 }}
          />
        </div>
        <span
          className={`shrink-0 text-right tabular-nums ${lead ? "font-semibold text-accent" : ""}`}
        >
          {v}
          {lead && other !== undefined && v > other && (
            <span className="ml-1 text-[10px] opacity-80">+{v - other}</span>
          )}
        </span>
      </div>
    );
  return (
    <tr className="border-b border-border/60 last:border-0">
      <th
        scope="row"
        className="p-3 text-left text-xs font-medium capitalize text-muted-foreground"
      >
        {label.replace(/_/g, " ")}
      </th>
      <td className="p-3">{bar("l", l, r, leftLead)}</td>
      <td className="p-3">{bar("r", r, l, rightLead)}</td>
    </tr>
  );
}
