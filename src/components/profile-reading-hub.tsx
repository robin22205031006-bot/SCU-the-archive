import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Flame,
  NotebookPen,
  Search,
  Swords,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { Entity } from "@/lib/entities";
import { CAST_GROUPS, castMemberFor, type CastGroup } from "@/lib/scu-cast";
import {
  cycleReadStatus,
  normalizeTrackerKey,
  onReadingTrackerChange,
  readAllTrackerEntries,
  readStatusLabel,
  toggleBookmark,
  type ReadStatus,
  type ReadingTrackerMap,
} from "@/lib/reading-tracker";
import {
  computeEraBreakdown,
  computeGroupBreakdown,
  computeReadingActivity,
  listMatchupNoteSummaries,
  onMatchupNotesChange,
  writeMatchupNote,
  type MatchupNoteSummary,
} from "@/lib/reading-hub";
import { resolveDossierTheme } from "@/lib/dossier-theme";
import { useAppMotion } from "@/hooks/use-app-motion";

const BAR_SPRING = {
  type: "spring" as const,
  stiffness: 240,
  damping: 22,
  mass: 0.72,
};

type TrackFilter = "all" | "bookmarked" | "reading" | "read";
type BreakdownMode = "groups" | "eras";

export interface ProfileReadingHubProps {
  chars: Entity[];
  isLoading: boolean;
  panelClass: string;
  isManga: boolean;
  onJumpToExplore?: () => void;
}

function ProgressRing({ pct, motionActive }: { pct: number; motionActive: boolean }) {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = 20;
  const c = 2 * Math.PI * r;
  const targetOffset = c * (1 - clamped / 100);

  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0 -rotate-90" aria-hidden="true">
      <circle
        cx="24"
        cy="24"
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        className="text-muted/60"
      />
      <motion.circle
        cx="24"
        cy="24"
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={motionActive ? { strokeDashoffset: c } : false}
        animate={{ strokeDashoffset: targetOffset }}
        transition={motionActive ? BAR_SPRING : { duration: 0 }}
        className="text-accent"
      />
    </svg>
  );
}

export function ProfileReadingHub({
  chars,
  isLoading,
  panelClass,
  isManga,
  onJumpToExplore,
}: ProfileReadingHubProps) {
  const navigate = useNavigate();
  const { motionActive } = useAppMotion();
  const [trackerMap, setTrackerMap] = useState<ReadingTrackerMap>(() => readAllTrackerEntries());
  const [notes, setNotes] = useState<MatchupNoteSummary[]>(() => listMatchupNoteSummaries(chars));
  const [filter, setFilter] = useState<TrackFilter>("all");
  const [groupFilter, setGroupFilter] = useState<CastGroup | "all">("all");
  const [query, setQuery] = useState("");
  const [breakdownMode, setBreakdownMode] = useState<BreakdownMode>("groups");
  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    setTrackerMap(readAllTrackerEntries());
    return onReadingTrackerChange(() => setTrackerMap(readAllTrackerEntries()));
  }, []);

  useEffect(() => {
    setNotes(listMatchupNoteSummaries(chars));
    return onMatchupNotesChange(() => setNotes(listMatchupNoteSummaries(chars)));
  }, [chars]);

  const activity = useMemo(() => computeReadingActivity(trackerMap), [trackerMap]);
  const groupRows = useMemo(() => computeGroupBreakdown(chars, trackerMap), [chars, trackerMap]);
  const eraRows = useMemo(() => computeEraBreakdown(chars, trackerMap), [chars, trackerMap]);

  const totalChars = chars.length;
  const overallPct = totalChars > 0 ? Math.round((activity.readCount / totalChars) * 100) : 0;

  const trackedCharacters = useMemo(() => {
    const q = query.trim().toLowerCase();
    return chars
      .map((c) => {
        const entry = trackerMap[normalizeTrackerKey(c.name)];
        const group: CastGroup = castMemberFor(c.name)?.group ?? "others";
        return { entity: c, entry, group };
      })
      .filter((item) => {
        if (!item.entry) return false;
        if (filter === "bookmarked" && !item.entry.bookmarked) return false;
        if (filter === "reading" && item.entry.status !== "reading") return false;
        if (filter === "read" && item.entry.status !== "read") return false;
        if (groupFilter !== "all" && item.group !== groupFilter) return false;
        if (q) {
          const hay =
            `${item.entity.name} ${item.entity.alias ?? ""} ${item.entity.role ?? ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.entry!.bookmarked !== b.entry!.bookmarked) return a.entry!.bookmarked ? -1 : 1;
        return (b.entry!.updatedAt || 0) - (a.entry!.updatedAt || 0);
      });
  }, [chars, trackerMap, filter, groupFilter, query]);

  const compareEntities = useMemo(() => {
    const byId = new Map(chars.map((c) => [c.id, c]));
    return compareIds.map((id) => byId.get(id)).filter((x): x is Entity => Boolean(x));
  }, [chars, compareIds]);

  const toggleComparePick = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1]!, id];
      return [...prev, id];
    });
  };

  const launchCompare = () => {
    if (compareEntities.length !== 2) return;
    const [a, b] = compareEntities;
    if (!a || !b) return;
    void navigate({ to: "/compare", search: { a: a.id, b: b.id } });
  };

  const statusBadgeClass = (status: ReadStatus) => {
    if (status === "read") {
      return isManga
        ? "border-2 border-foreground bg-foreground text-background"
        : "border border-emerald-500/45 bg-emerald-500/15 text-emerald-300";
    }
    if (status === "reading") {
      return isManga
        ? "border-2 border-foreground bg-accent/25 text-foreground"
        : "border border-amber-400/45 bg-amber-400/15 text-amber-200";
    }
    return isManga
      ? "border-2 border-foreground bg-background text-foreground"
      : "border border-border bg-secondary/60 text-muted-foreground";
  };

  const groupLabel = (id: CastGroup) => CAST_GROUPS.find((g) => g.id === id)?.label ?? "Others";

  return (
    <div className="grid gap-6">
      {/* KPI Hero Row */}
      <section
        aria-label="Reading progress summary"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className={`flex items-center justify-between gap-3 p-4 ${panelClass}`}>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Dossiers read
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
              {activity.readCount}
              <span className="ml-1 text-sm font-normal text-muted-foreground">/ {totalChars}</span>
            </p>
            <p className="mt-0.5 text-xs text-accent tabular-nums">{overallPct}% complete</p>
          </div>
          <ProgressRing pct={overallPct} motionActive={motionActive} />
        </div>

        <div className={`flex flex-col justify-between p-4 ${panelClass}`}>
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Currently reading
            </p>
            <BookOpen className="h-4 w-4 text-amber-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
            {activity.readingCount}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">In-progress dossiers</p>
        </div>

        <div className={`flex flex-col justify-between p-4 ${panelClass}`}>
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Saved bookmarks
            </p>
            <Bookmark className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
            {activity.bookmarkedCount}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">Synced across all UI styles</p>
        </div>

        <div className={`flex flex-col justify-between p-4 ${panelClass}`}>
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Reading streak
            </p>
            <Flame className="h-4 w-4 text-orange-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
            {activity.streakDays}
            <span className="ml-1.5 text-sm font-normal text-muted-foreground">
              day{activity.streakDays === 1 ? "" : "s"}
            </span>
          </p>
          <div className="mt-2 flex items-center gap-1" aria-label="Last 14 days reading activity">
            {activity.last14Days.map((cell) => {
              const tone =
                cell.count === 0
                  ? "bg-muted/60"
                  : cell.count === 1
                    ? "bg-accent/45"
                    : cell.count <= 3
                      ? "bg-accent/75"
                      : "bg-accent";
              return (
                <span
                  key={cell.dateKey}
                  title={`${cell.label}: ${cell.count} update${cell.count === 1 ? "" : "s"}`}
                  className={`h-2.5 flex-1 rounded-[3px] ${tone}`}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* Completion Breakdown by Cast Group / Story Era */}
      <section aria-label="Completion breakdown" className={`grid gap-4 p-4 sm:p-5 ${panelClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
          <div>
            <h2 className="text-base font-medium text-foreground">Archive completion breakdown</h2>
            <p className="text-xs text-muted-foreground">
              Real dossier read progress grouped by cast faction or canon story era
            </p>
          </div>
          <div
            role="tablist"
            aria-label="Breakdown mode"
            className="inline-flex rounded-full border border-border bg-background/60 p-0.5 text-xs"
          >
            {(
              [
                ["groups", "Cast groups"],
                ["eras", "Story eras"],
              ] as const
            ).map(([id, label]) => {
              const active = breakdownMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setBreakdownMode(id)}
                  className={`rounded-full px-3 py-1 font-medium transition ${
                    active
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {breakdownMode === "groups" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {groupRows.map((row) => {
              const barColor = isManga ? row.light : row.dark;
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => {
                    setGroupFilter((prev) => (prev === row.id ? "all" : row.id));
                  }}
                  className={`group grid gap-1.5 rounded-xl border p-3 text-left transition ${
                    groupFilter === row.id
                      ? "border-accent bg-accent/10"
                      : "border-border/60 bg-background/40 hover:border-accent/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-foreground">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: barColor }}
                      />
                      {row.label}
                    </span>
                    <span className="font-mono tabular-nums text-muted-foreground">
                      {row.read}/{row.total} ·{" "}
                      <strong className="text-foreground">{row.pct}%</strong>
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <motion.div
                      key={`grp-${row.id}-${row.read}-${row.total}`}
                      className="h-full origin-left rounded-full"
                      style={{ backgroundColor: barColor }}
                      initial={motionActive ? { scaleX: 0 } : false}
                      animate={{ scaleX: Math.max(0, Math.min(1, row.pct / 100)) }}
                      transition={motionActive ? BAR_SPRING : { duration: 0 }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>
                      {row.reading} reading · {row.bookmarked} saved
                    </span>
                    <span className="opacity-0 transition group-hover:opacity-100">
                      Filter list
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {eraRows.map((era) => (
              <Link
                key={era.id}
                to="/timeline"
                className="group grid gap-1.5 rounded-xl border border-border/60 bg-background/40 p-3 transition hover:border-accent/60"
              >
                <div className="flex items-start justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{era.name}</p>
                    <p className="text-[11px] text-muted-foreground">{era.span}</p>
                  </div>
                  <span className="shrink-0 font-mono tabular-nums text-muted-foreground">
                    {era.total > 0 ? `${era.read}/${era.total}` : `${era.eventCount} ev`}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    key={`era-${era.id}-${era.read}-${era.total}`}
                    className="h-full origin-left rounded-full bg-accent"
                    initial={motionActive ? { scaleX: 0 } : false}
                    animate={{
                      scaleX: era.total > 0 ? Math.max(0, Math.min(1, era.pct / 100)) : 0,
                    }}
                    transition={motionActive ? BAR_SPRING : { duration: 0 }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>
                    {era.eventCount} canon event{era.eventCount === 1 ? "" : "s"}
                    {era.bookmarked > 0 ? ` · ${era.bookmarked} saved` : ""}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-accent opacity-80 group-hover:opacity-100">
                    Timeline <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Saved & Tracked Characters with One-Click Compare */}
      <section
        aria-label="Saved and tracked characters"
        className={`grid gap-4 p-4 sm:p-5 ${panelClass}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
          <div>
            <h2 className="text-base font-medium text-foreground">Saved &amp; tracked dossiers</h2>
            <p className="text-xs text-muted-foreground">
              Pick any two characters below to compare stats, Silk worlds, and abilities in one
              click
            </p>
          </div>
          {compareEntities.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-full border border-accent/45 bg-accent/10 px-3 py-1.5 text-xs">
              <Swords className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              {compareEntities.length === 1 ? (
                <span className="text-foreground">
                  <strong>{compareEntities[0]?.name}</strong> selected — pick 1 more
                </span>
              ) : (
                <button
                  type="button"
                  onClick={launchCompare}
                  className="inline-flex items-center gap-1 font-semibold text-foreground hover:text-accent"
                >
                  Compare {compareEntities[0]?.name} vs {compareEntities[1]?.name}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                aria-label="Clear compare selection"
                onClick={() => setCompareIds([])}
                className="ml-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ["all", `All (${activity.totalTracked})`],
              ["bookmarked", `Bookmarked (${activity.bookmarkedCount})`],
              ["reading", `Reading (${activity.readingCount})`],
              ["read", `Read (${activity.readCount})`],
            ] as const
          ).map(([id, label]) => {
            const active = filter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`h-8 px-3 text-xs font-medium transition ${
                  isManga
                    ? `border-2 border-foreground ${
                        active ? "bg-foreground text-background" : "bg-card text-foreground"
                      }`
                    : `rounded-full border ${
                        active
                          ? "border-accent bg-accent/15 text-foreground"
                          : "border-border text-muted-foreground hover:border-accent/50 hover:text-foreground"
                      }`
                }`}
              >
                {label}
              </button>
            );
          })}

          <select
            aria-label="Filter tracked characters by cast group"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value as CastGroup | "all")}
            className="h-8 rounded-full border border-input bg-background px-3 text-xs text-foreground"
          >
            <option value="all">All groups</option>
            {CAST_GROUPS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>

          <label className="relative ml-auto flex min-w-[180px] flex-1 items-center sm:max-w-[240px]">
            <Search
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search saved…"
              className="h-8 w-full rounded-full border border-input bg-background pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:border-accent focus-visible:outline-none"
            />
          </label>
        </div>

        {isLoading ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Loading dossiers…</p>
        ) : trackedCharacters.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-6 text-center">
            <p className="text-sm text-muted-foreground">
              {activity.totalTracked === 0
                ? "You haven't saved or tracked any characters yet. Bookmark or mark dossiers as Reading/Read in any style to see them here."
                : "No tracked characters match your current filter."}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Link
                to="/characters"
                className="inline-flex h-8 items-center gap-1 rounded-full border border-accent/60 bg-accent/15 px-3.5 text-xs font-medium text-foreground hover:bg-accent/25"
              >
                Browse Characters <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
              {onJumpToExplore && (
                <button
                  type="button"
                  onClick={onJumpToExplore}
                  className="inline-flex h-8 items-center gap-1 rounded-full border border-border px-3.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  Explore Archive Worlds
                </button>
              )}
            </div>
          </div>
        ) : (
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {trackedCharacters.map(({ entity, entry, group }) => {
              if (!entry) return null;
              const pickedIdx = compareIds.indexOf(entity.id);
              const isPicked = pickedIdx >= 0;
              const theme = resolveDossierTheme({
                name: entity.name,
                role: entity.role,
                title: entity.alias,
                status: entity.status,
                themeColor: entity.theme_color,
                accentGlow: entity.accent_glow,
              });

              return (
                <li
                  key={entity.id}
                  className={`flex items-center gap-3 rounded-xl border p-3 transition ${
                    isPicked
                      ? "border-accent bg-accent/10"
                      : "border-border/70 bg-background/45 hover:border-border"
                  }`}
                >
                  <span
                    className="h-10 w-1 shrink-0 rounded-full"
                    style={{ backgroundColor: theme.glow }}
                    aria-hidden="true"
                  />
                  {entity.image_url ? (
                    <img
                      src={entity.image_url}
                      alt=""
                      className="h-10 w-10 shrink-0 rounded-lg border border-border/60 object-cover object-top"
                      loading="lazy"
                    />
                  ) : (
                    <span
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-border/60 text-xs font-semibold text-foreground"
                      style={{
                        background: `radial-gradient(circle at 30% 30%, ${theme.glow}44, transparent 75%)`,
                      }}
                      aria-hidden="true"
                    >
                      {entity.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}

                  <div className="min-w-0 flex-1">
                    <Link
                      to="/character"
                      search={{ e: entity.id }}
                      className="inline-flex max-w-full items-center gap-1 text-sm font-semibold text-foreground hover:text-accent"
                    >
                      <span className="truncate">{entity.name}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 opacity-60" aria-hidden="true" />
                    </Link>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {groupLabel(group)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => cycleReadStatus(entity.name)}
                      title={`Status: ${readStatusLabel(entry.status)}. Click to cycle`}
                      className={`inline-flex h-7 items-center gap-1 rounded-full px-2 text-[10px] font-semibold transition ${statusBadgeClass(entry.status)}`}
                    >
                      {entry.status === "read" && <CheckCircle2 className="h-3 w-3" />}
                      {readStatusLabel(entry.status)}
                    </button>
                    <button
                      type="button"
                      aria-label={
                        entry.bookmarked
                          ? `Remove ${entity.name} bookmark`
                          : `Bookmark ${entity.name}`
                      }
                      onClick={() => toggleBookmark(entity.name)}
                      className={`grid h-7 w-7 place-items-center rounded-full border transition ${
                        entry.bookmarked
                          ? "border-accent/60 bg-accent/15 text-accent"
                          : "border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Bookmark
                        className="h-3.5 w-3.5"
                        fill={entry.bookmarked ? "currentColor" : "none"}
                      />
                    </button>
                    <button
                      type="button"
                      aria-label={
                        isPicked
                          ? `Remove ${entity.name} from compare`
                          : `Select ${entity.name} to compare`
                      }
                      onClick={() => toggleComparePick(entity.id)}
                      className={`inline-flex h-7 items-center gap-1 rounded-full border px-2 text-[10px] font-semibold transition ${
                        isPicked
                          ? "border-accent bg-accent text-accent-foreground"
                          : "border-border bg-secondary/50 text-muted-foreground hover:border-accent hover:text-foreground"
                      }`}
                    >
                      <Swords className="h-3 w-3" aria-hidden="true" />
                      {isPicked ? (pickedIdx === 0 ? "A" : "B") : "VS"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Saved Matchup Analysis Notes */}
      <section
        aria-label="Saved matchup analysis notes"
        className={`grid gap-4 p-4 sm:p-5 ${panelClass}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <NotebookPen className="h-4 w-4 text-accent" aria-hidden="true" />
            <div>
              <h2 className="text-base font-medium text-foreground">Saved matchup notes</h2>
              <p className="text-xs text-muted-foreground">
                Custom analysis you wrote inside the Compare view
              </p>
            </div>
          </div>
          <Link
            to="/compare"
            className="inline-flex h-8 items-center gap-1 rounded-full border border-border bg-secondary/50 px-3 text-xs text-foreground hover:border-accent hover:text-accent"
          >
            Open Compare <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>

        {notes.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No custom matchup notes yet — open any character pair in Compare and write your analysis
            below the stat table.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {notes.map((n) => (
              <li
                key={n.pairKey}
                className="flex flex-col justify-between gap-2.5 rounded-xl border border-border/70 bg-background/45 p-3.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to="/compare"
                      search={{ a: n.leftId, b: n.rightId }}
                      className="text-sm font-semibold text-foreground hover:text-accent"
                    >
                      {n.leftName} vs {n.rightName}
                    </Link>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {n.charCount} chars
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                    {n.text}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-2">
                  <Link
                    to="/compare"
                    search={{ a: n.leftId, b: n.rightId }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                  >
                    Open matchup <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    aria-label={`Delete matchup note for ${n.leftName} vs ${n.rightName}`}
                    onClick={() => {
                      writeMatchupNote(n.pairKey, "");
                      toast.success("Matchup note deleted");
                    }}
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
