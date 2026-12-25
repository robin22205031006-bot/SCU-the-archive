/** Timeline page. Lives outside the route file so the route stays code-split and the
 *  archive hub can lazy-load the same component. */
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Flame, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PanelSkeleton } from "@/components/route-skeleton";
import { TimelineSkeleton } from "@/components/archive-skeleton";
import { IMPACT_TIERS, impactTier } from "@/lib/timeline-impact";

const TimelineImpactChart = lazy(() =>
  import("@/components/timeline-impact-chart").then((m) => ({ default: m.TimelineImpactChart })),
);
import { Button } from "@/components/ui/button";
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin } from "@/hooks/use-admin";
import { useSectionStyle } from "@/hooks/use-typography";
import { entitiesQuery, GROUP_LINK_KINDS, timelineQuery, type TimelineEvent } from "@/lib/entities";
import { NexusExplorer } from "@/components/nexus-explorer";
import { useUiStyle } from "@/lib/ui-style";
import { useIsManga } from "@/hooks/use-ui-mode";
import { useAppMotion } from "@/hooks/use-app-motion";
import { MangaChapterBanner, MangaThoughtBox } from "@/components/manga-primitives";
import { HankoStamp } from "@/components/manga-emblem";
import { sfx } from "@/lib/scu-audio";
import { CANON_EVENT_PREFIX, isCanonOnlyId } from "@/lib/story-dataset";
import { codexEditsQuery, readCodexEdits } from "@/lib/codex-edits";
import { invalidateArchive } from "@/lib/archive-sync";
import { broadcastSync } from "@/lib/realtime-sync";
import { seriesQuery } from "@/lib/series";
import {
  archiveEventEra,
  hasSavedPlacement,
  placeEvents,
  placementOf,
  placementSeriesList,
  seriesKey,
  type Placement,
} from "@/lib/series-placement";
import { saveSharedSeriesEdits } from "@/lib/series-writes";
import {
  computeReaderSeal,
  readerShieldOption,
  useArchiveExtrasPref,
  useReaderShield,
} from "@/lib/reader-shield";
import { applySealToCharacters, applySealToTimeline } from "@/lib/spoiler-settings";
import { filterTimelineEvents, matchCharactersInText } from "@/lib/timeline-utils";
import { StartHereGuide } from "@/components/start-here-guide";

const EMPTY_FORM = { title: "", era: "", series: "", impact: 5, description: "", after: "end" };
/** Quick starters only prefill the heading fields; the admin writes what happened. */
const STARTERS = [
  { label: "Diablo War II", title: "Diablo War II", era: "Diablo War II", series: "", impact: 10 },
  {
    label: "Redline vs Obsidian",
    title: "Redline vs Obsidian",
    era: "",
    series: "Redline",
    impact: 9,
  },
];

type EventForm = typeof EMPTY_FORM;

export function Timeline() {
  const isManga = useIsManga();
  const uiStyle = useUiStyle();
  const nexus = !isManga && uiStyle === "nexus";
  const { motionActive, spec } = useAppMotion();
  const isAdmin = useIsAdmin();
  const sectionStyle = useSectionStyle("timeline");
  const qc = useQueryClient();
  const { data, isLoading } = useQuery(timelineQuery);
  const { data: groups } = useQuery(entitiesQuery(GROUP_LINK_KINDS));
  const { data: allCharacters = [] } = useQuery(entitiesQuery(["character"]));
  const { data: seriesCatalogue = [] } = useQuery(seriesQuery);
  const { data: codexEdits = null } = useQuery(codexEditsQuery);
  const [shieldPreset, setShieldPreset] = useReaderShield();
  const [showArchiveExtras, setShowArchiveExtras] = useArchiveExtrasPref();
  const readerSeal = useMemo(
    () => computeReaderSeal(shieldPreset, codexEdits),
    [shieldPreset, codexEdits],
  );
  const visibleCharacters = useMemo(
    () => (readerSeal ? applySealToCharacters(allCharacters, readerSeal) : allCharacters),
    [allCharacters, readerSeal],
  );
  const shieldedTimeline = useMemo(
    () => (readerSeal ? applySealToTimeline(data ?? [], readerSeal) : (data ?? [])),
    [data, readerSeal],
  );
  const hiddenByShield = (data ?? []).length - shieldedTimeline.length;
  const chronicleCount = useMemo(
    () => shieldedTimeline.filter((e) => String(e.id).startsWith(CANON_EVENT_PREFIX)).length,
    [shieldedTimeline],
  );
  const archiveExtrasCount = useMemo(
    () => shieldedTimeline.filter((e) => !String(e.id).startsWith(CANON_EVENT_PREFIX)).length,
    [shieldedTimeline],
  );
  const scopedData = useMemo(
    () =>
      showArchiveExtras || chronicleCount === 0
        ? shieldedTimeline
        : shieldedTimeline.filter((e) => String(e.id).startsWith(CANON_EVENT_PREFIX)),
    [shieldedTimeline, showArchiveExtras, chronicleCount],
  );
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<TimelineEvent | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<TimelineEvent | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [series, setSeries] = useState("all");
  const [era, setEra] = useState("all");
  const [clan, setClan] = useState("all");
  const [charFilter, setCharFilter] = useState("all");
  const [minImpact, setMinImpact] = useState(0);
  const [query, setQuery] = useState("");
  const [f, setF] = useState<EventForm>(EMPTY_FORM);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const highlightTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (highlightTimer.current !== null) window.clearTimeout(highlightTimer.current);
    },
    [],
  );

  const jumpToEvent = (id: string) => {
    setHighlightedId(id);
    if (highlightTimer.current !== null) window.clearTimeout(highlightTimer.current);
    highlightTimer.current = window.setTimeout(() => setHighlightedId(null), 2200);
    const el = document.getElementById(`timeline-event-${id}`);
    el?.scrollIntoView({ behavior: motionActive ? "smooth" : "auto", block: "center" });
  };

  const seriesCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of scopedData) {
      if (!e.series) continue;
      counts.set(e.series, (counts.get(e.series) ?? 0) + 1);
    }
    return counts;
  }, [scopedData]);
  const allSeries = useMemo(() => Array.from(seriesCounts.keys()), [seriesCounts]);
  const allEras = useMemo(
    () => Array.from(new Set(scopedData.map((e) => e.era).filter((s): s is string => !!s))),
    [scopedData],
  );
  const clans = useMemo(
    () =>
      (groups ?? []).filter(
        (g) => g.kind === "clan" || g.kind === "bloodline" || g.kind === "faction",
      ),
    [groups],
  );
  useEffect(() => {
    if (data && series !== "all" && !allSeries.includes(series)) setSeries("all");
  }, [data, series, allSeries]);
  useEffect(() => {
    if (data && era !== "all" && !allEras.includes(era)) setEra("all");
  }, [data, era, allEras]);
  useEffect(() => {
    if (groups && clan !== "all" && !clans.some((c) => c.id === clan)) setClan("all");
  }, [groups, clan, clans]);
  useEffect(() => {
    if (
      allCharacters.length &&
      charFilter !== "all" &&
      !visibleCharacters.some((c) => c.id === charFilter)
    ) {
      setCharFilter("all");
    }
  }, [allCharacters, visibleCharacters, charFilter]);
  const selectedClan = clans.find((c) => c.id === clan);
  const clanNeedles = useMemo(
    () =>
      selectedClan
        ? [selectedClan.name, selectedClan.alias ?? ""].map((s) => s.toLowerCase()).filter(Boolean)
        : [],
    [selectedClan],
  );
  const selectedChar = visibleCharacters.find((c) => c.id === charFilter);
  const charNeedle = selectedChar ? selectedChar.name.trim().toLowerCase() : "";
  const events = useMemo(
    () =>
      filterTimelineEvents(scopedData, {
        series,
        era,
        clanNeedles,
        charNeedle,
        minImpact,
        query,
      }),
    [scopedData, series, era, clanNeedles, charNeedle, minImpact, query],
  );
  const eventChars = useMemo(() => {
    const map = new Map<string, typeof visibleCharacters>();
    for (const ev of events) {
      const text = `${ev.title} ${ev.description ?? ""}`;
      const hits = matchCharactersInText(text, visibleCharacters);
      if (hits.length > 0) map.set(ev.id, hits);
    }
    return map;
  }, [events, visibleCharacters]);
  const chart = events.map((e, i) => ({
    id: e.id,
    i: i + 1,
    xlabel: e.era?.trim() || `Event ${i + 1}`,
    impact: e.impact,
    title: e.title,
    era: e.era ?? "",
    series: e.series ?? "",
    tier: impactTier(e.impact).label,
    color: impactTier(e.impact).color,
  }));

  const summary = useMemo(() => {
    if (!events.length) return null;
    const eras = new Set(events.map((e) => e.era?.trim()).filter((x): x is string => Boolean(x)));
    const arcs = new Set(
      events.map((e) => e.series?.trim()).filter((x): x is string => Boolean(x)),
    );
    let total = 0;
    let peak = events[0]!;
    for (const e of events) {
      const v = Number.isFinite(e.impact) ? e.impact : 5;
      total += v;
      if (v > (Number.isFinite(peak.impact) ? peak.impact : 5)) peak = e;
    }
    return {
      count: events.length,
      eraCount: eras.size,
      arcCount: arcs.size,
      avg: Math.round((total / events.length) * 10) / 10,
      peak,
    };
  }, [events]);

  const arcMeta = useMemo(() => {
    const map = new Map<string, { count: number; peak: number }>();
    for (const e of events) {
      const key = e.era?.trim() || e.series?.trim() || "Canon Chronicle";
      const prev = map.get(key) ?? { count: 0, peak: 0 };
      const v = Number.isFinite(e.impact) ? e.impact : 5;
      map.set(key, { count: prev.count + 1, peak: Math.max(prev.peak, v) });
    }
    return map;
  }, [events]);

  const refresh = () => {
    void invalidateArchive(qc);
    broadcastSync("entities");
  };

  const syncEventPlacement = async (
    oldTitle: string,
    newTitle: string,
    nextSeriesName: string,
    eraText: string,
  ) => {
    const current = (await readCodexEdits()) ?? {};
    let nextEdits = { ...current };
    let changed = false;
    if (oldTitle && newTitle && oldTitle !== newTitle) {
      const prevMap: Record<string, Placement> = {
        ...((current.evSer as Record<string, Placement> | undefined) ?? {}),
      };
      if (prevMap[oldTitle]) {
        if (!prevMap[newTitle]) prevMap[newTitle] = prevMap[oldTitle];
        delete prevMap[oldTitle];
        nextEdits = { ...nextEdits, evSer: prevMap };
        changed = true;
      }
    }
    const list = placementSeriesList(nextEdits, seriesCatalogue);
    const placedBefore = hasSavedPlacement(nextEdits, newTitle);
    if (!nextSeriesName) {
      if (placedBefore) {
        nextEdits = placeEvents(nextEdits, list, [newTitle], { s: "", n: null });
        changed = true;
      }
    } else {
      const hit = list.find((item) => seriesKey(item.name) === seriesKey(nextSeriesName));
      if (hit) {
        const curPlacement = placementOf(
          {
            key: newTitle,
            era: archiveEventEra({ era: eraText, series: nextSeriesName }),
            when: "",
          },
          nextEdits,
          list,
        );
        if (!placedBefore || curPlacement.s !== hit.id) {
          nextEdits = placeEvents(nextEdits, list, [newTitle], {
            s: hit.id,
            n: curPlacement.s === hit.id ? curPlacement.n : null,
          });
          changed = true;
        }
      }
    }
    if (changed) {
      await saveSharedSeriesEdits(qc, nextEdits);
    }
  };

  const add = async () => {
    const cleanTitle = f.title.trim();
    if (!cleanTitle) return;
    const nextEra = f.era.trim();
    const nextSeries = f.series.trim();
    const { data: inserted, error } = await supabase
      .from("timeline_events")
      .insert({
        title: cleanTitle,
        era: nextEra || null,
        series: nextSeries || null,
        impact: Math.min(10, Math.max(1, f.impact)),
        description: f.description,
        sort_order: 0,
      })
      .select("id")
      .single();
    if (error) {
      toast.error(error.message);
      return;
    }
    if (nextSeries) {
      try {
        await syncEventPlacement(cleanTitle, cleanTitle, nextSeries, nextEra);
      } catch (err) {
        toast.error(
          err instanceof Error
            ? `Event added, but series placement failed: ${err.message}`
            : "Event added, but Codex series placement could not be updated.",
        );
      }
    }
    // place the new event: shift everything after the chosen position
    const list = (data ?? []).filter((x) => !isCanonOnlyId(x.id)).map((x) => x.id);
    const at =
      f.after === "start" ? 0 : f.after === "end" ? list.length : list.indexOf(f.after) + 1;
    list.splice(at, 0, (inserted as { id: string }).id);
    await writeOrder(list);
    sfx.add();
    toast.success(`Added "${cleanTitle}"`);
    if (series !== "all" && nextSeries !== series) setSeries(nextSeries || "all");
    if (era !== "all" && nextEra !== era) setEra(nextEra || "all");
    setF(EMPTY_FORM);
    setAdding(false);
    refresh();
  };

  const writeOrder = async (ids: string[]) => {
    const res = await Promise.all(
      ids.map((id, i) =>
        supabase
          .from("timeline_events")
          .update({ sort_order: i + 1 })
          .eq("id", id),
      ),
    );
    const failed = res.filter((r) => r.error).length;
    if (failed) toast.error(`${failed} events could not be reordered`);
    refresh();
  };
  const move = async (id: string, dir: -1 | 1) => {
    const ids = (data ?? []).filter((x) => !isCanonOnlyId(x.id)).map((x) => x.id);
    const i = ids.indexOf(id),
      j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    await writeOrder(ids);
  };

  const startEdit = (ev: TimelineEvent) => {
    setEditing(ev);
    setF({
      title: ev.title,
      era: ev.era ?? "",
      series: ev.series ?? "",
      impact: ev.impact,
      description: ev.description ?? "",
      after: "end",
    });
    setAdding(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const saveEdit = async () => {
    if (!editing || !f.title.trim()) return;
    const oldTitle = editing.title.trim();
    const newTitle = f.title.trim();
    const prevSeries = (editing.series ?? "").trim();
    const nextEra = f.era.trim();
    const nextSeries = f.series.trim();
    const { error } = await supabase
      .from("timeline_events")
      .update({
        title: newTitle,
        era: nextEra || null,
        series: nextSeries || null,
        impact: Math.min(10, Math.max(1, f.impact)),
        description: f.description,
      })
      .eq("id", editing.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (oldTitle !== newTitle || prevSeries !== nextSeries) {
      try {
        await syncEventPlacement(oldTitle, newTitle, nextSeries, nextEra);
      } catch (err) {
        toast.error(
          err instanceof Error
            ? `Event updated, but series placement failed: ${err.message}`
            : "Event updated, but Codex series placement could not be updated.",
        );
      }
    }
    sfx.click();
    toast.success(`Updated "${newTitle}"`);
    if (series !== "all" && nextSeries !== series) setSeries(nextSeries || "all");
    if (era !== "all" && nextEra !== era) setEra(nextEra || "all");
    setEditing(null);
    setF(EMPTY_FORM);
    refresh();
  };

  const del = async () => {
    if (!isAdmin || !deletingEvent || deletingBusy) return;
    if (isCanonOnlyId(deletingEvent.id)) {
      toast.error("Codex Chronicle events cannot be deleted here.");
      setDeletingEvent(null);
      return;
    }
    setDeletingBusy(true);
    try {
      const { error } = await supabase.from("timeline_events").delete().eq("id", deletingEvent.id);
      if (error) toast.error(error.message);
      else {
        sfx.remove();
        toast.success("Event deleted");
        setDeletingEvent(null);
        refresh();
      }
    } finally {
      setDeletingBusy(false);
    }
  };

  const form = (
    <div
      className={
        isManga
          ? "manga-panel mb-10 grid gap-3 border-[3px] border-foreground bg-card p-5"
          : "glass mb-10 grid gap-3 rounded-2xl p-5"
      }
    >
      <p
        className={`text-[11px] uppercase tracking-[0.25em] ${isManga ? "font-mono font-bold text-[#b91c1c]" : "text-accent"}`}
      >
        {editing ? "Edit event" : "New event"}
      </p>
      {!editing && (
        <div className="flex flex-wrap gap-1.5">
          {STARTERS.map((st) => (
            <button
              key={st.label}
              type="button"
              onClick={() =>
                setF({
                  ...f,
                  title: st.title,
                  era: st.era || f.era,
                  series: st.series || f.series,
                  impact: st.impact,
                })
              }
              className="rounded-full border border-border px-3 py-1 text-xs hover:text-accent"
            >
              Start: {st.label}
            </button>
          ))}
        </div>
      )}
      <Input
        placeholder="Title"
        value={f.title}
        onChange={(e) => setF({ ...f, title: e.target.value })}
      />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Input
          placeholder="Era / year"
          value={f.era}
          onChange={(e) => setF({ ...f, era: e.target.value })}
        />
        <Input
          placeholder="Series"
          value={f.series}
          onChange={(e) => setF({ ...f, series: e.target.value })}
        />
        <select
          value={f.impact}
          onChange={(e) => setF({ ...f, impact: Number(e.target.value) })}
          className="h-9 rounded-md border bg-background px-2 text-sm"
          aria-label="Impact severity"
        >
          {IMPACT_TIERS.map((t) => (
            <option key={t.label} value={t.value}>
              {t.label} ({t.value})
            </option>
          ))}
          {!IMPACT_TIERS.some((t) => t.value === f.impact) && (
            <option value={f.impact}>Impact {f.impact}</option>
          )}
        </select>
      </div>
      <Textarea
        placeholder="What happened"
        rows={6}
        value={f.description}
        onChange={(e) => setF({ ...f, description: e.target.value })}
      />
      {!editing && (
        <select
          value={f.after}
          onChange={(e) => setF({ ...f, after: e.target.value })}
          className="h-9 rounded-md border bg-background px-2 text-sm"
          aria-label="Place in timeline"
        >
          <option value="end">Place at the end</option>
          <option value="start">Place at the start</option>
          {(data ?? []).map((x) => (
            <option key={x.id} value={x.id}>
              After: {x.title}
            </option>
          ))}
        </select>
      )}
      <div className="flex justify-end gap-2">
        <Button
          variant="secondary"
          onClick={() => {
            setAdding(false);
            setEditing(null);
            setF(EMPTY_FORM);
          }}
        >
          Cancel
        </Button>
        <Button onClick={editing ? saveEdit : add}>{editing ? "Save changes" : "Add event"}</Button>
      </div>
    </div>
  );

  return (
    <main
      className={`mx-auto px-4 pb-24 sm:px-5 ${isManga ? "max-w-4xl pt-6" : "max-w-3xl pt-28"}`}
      style={sectionStyle}
    >
      {isManga ? (
        <MangaChapterBanner
          chapter="CH. 13 // CHRONICLE"
          jp="公式年表・記録"
          title="Timeline"
          subtitle="Every war, fracture, and crisis charted as a stepped ink storyboard across the five canon eras."
          stamp="年表"
          actions={
            isAdmin && (
              <Button
                size="sm"
                onClick={() => {
                  setAdding(!adding);
                  setEditing(null);
                  setF(EMPTY_FORM);
                }}
                className="manga-ink-btn border-2 border-foreground bg-foreground text-background"
              >
                <Plus className="h-4 w-4" />
                EVENT
              </Button>
            )
          }
        />
      ) : (
        <header className="mb-8 flex items-end justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.25em] text-accent">Chronicle</p>
            <h1 className="mt-2 text-5xl font-medium glow-text">Timeline</h1>
          </div>
          {isAdmin && (
            <Button
              size="sm"
              onClick={() => {
                setAdding(!adding);
                setEditing(null);
                setF(EMPTY_FORM);
              }}
            >
              <Plus className="h-4 w-4" />
              Event
            </Button>
          )}
        </header>
      )}

      {!isManga && <StartHereGuide variant="timeline" nexus={nexus} />}

      {chronicleCount > 0 && archiveExtrasCount > 0 && (
        <div
          className="mb-4 flex flex-wrap items-center justify-between gap-2"
          role="group"
          aria-label="Timeline scope"
        >
          <div className="inline-flex rounded-full border border-border bg-secondary/60 p-0.5 text-xs">
            <button
              type="button"
              aria-pressed={!showArchiveExtras}
              onClick={() => setShowArchiveExtras(false)}
              className={
                !showArchiveExtras
                  ? "rounded-full bg-background px-3 py-1.5 font-medium text-foreground shadow-sm"
                  : "rounded-full px-3 py-1.5 text-muted-foreground hover:text-foreground"
              }
            >
              Core Chronicle ({chronicleCount})
            </button>
            <button
              type="button"
              aria-pressed={showArchiveExtras}
              onClick={() => setShowArchiveExtras(true)}
              className={
                showArchiveExtras
                  ? "rounded-full bg-background px-3 py-1.5 font-medium text-foreground shadow-sm"
                  : "rounded-full px-3 py-1.5 text-muted-foreground hover:text-foreground"
              }
            >
              + Archive extras ({archiveExtrasCount})
            </button>
          </div>
          {hiddenByShield > 0 && (
            <button
              type="button"
              onClick={() => setShieldPreset("full")}
              className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
              Hiding {hiddenByShield} later event{hiddenByShield === 1 ? "" : "s"} (
              {readerShieldOption(shieldPreset).shortLabel}) · Show all
            </button>
          )}
        </div>
      )}

      {summary && (
        <section
          data-testid="timeline-summary"
          aria-label="Timeline summary"
          className={
            isManga
              ? "manga-panel mb-5 grid grid-cols-2 gap-3 border-[3px] border-foreground bg-card p-3 sm:grid-cols-4"
              : "glass mb-5 grid grid-cols-2 gap-3 rounded-2xl border border-border/60 p-3 sm:grid-cols-4"
          }
        >
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Events</p>
            <p className="mt-0.5 text-xl font-semibold tabular-nums">{summary.count}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
              {series === "all" ? "Arcs / Eras" : "Eras"}
            </p>
            <p className="mt-0.5 text-xl font-semibold tabular-nums">
              {series === "all"
                ? `${summary.arcCount || 1} / ${summary.eraCount || 1}`
                : summary.eraCount || 1}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
              Avg Impact
            </p>
            <p className="mt-0.5 text-xl font-semibold tabular-nums">{summary.avg}/10</p>
          </div>
          <button
            type="button"
            onClick={() => jumpToEvent(summary.peak.id)}
            className={`group text-left ${
              isManga
                ? "focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#b91c1c]"
                : "rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            }`}
          >
            <p className="flex items-center gap-1 text-[10px] uppercase tracking-widest text-muted-foreground">
              <Flame className="h-3 w-3 text-amber-500" aria-hidden="true" />
              Turning Point
            </p>
            <p
              className={`mt-0.5 truncate text-sm font-medium ${
                isManga
                  ? "font-mono text-[#b91c1c] group-hover:underline"
                  : "text-accent group-hover:underline"
              }`}
            >
              {summary.peak.title}
            </p>
          </button>
        </section>
      )}

      {chart.length > 1 && (
        <Suspense fallback={<PanelSkeleton className="mb-6 h-56" />}>
          <TimelineImpactChart
            data={chart}
            isManga={isManga}
            onSelect={nexus ? undefined : jumpToEvent}
          />
        </Suspense>
      )}

      {(allSeries.length > 0 ||
        allEras.length > 0 ||
        clans.length > 0 ||
        visibleCharacters.length > 0) && (
        <div
          className={`mb-8 space-y-2 ${
            isManga ? "manga-panel border-[3px] border-foreground bg-card p-3" : ""
          }`}
        >
          <div data-no-swipe className="flex flex-wrap items-center gap-1.5">
            <div className="relative min-w-[11rem] flex-1 sm:max-w-[14rem]">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search events…"
                aria-label="Search timeline events"
                className={
                  isManga
                    ? "h-8 border-2 border-foreground bg-background pl-8 font-mono text-[11px]"
                    : "h-8 rounded-full border-border bg-secondary pl-8 text-xs"
                }
              />
            </div>
            {allSeries.length > 0 && (
              <select
                aria-label="Filter by series or story arc"
                data-testid="timeline-series-filter"
                value={series}
                onChange={(e) => setSeries(e.target.value)}
                className={
                  isManga
                    ? "h-8 shrink-0 border-2 border-foreground bg-background px-2 font-mono text-[11px] font-bold uppercase"
                    : "h-8 shrink-0 rounded-full border border-border bg-secondary px-3 text-xs text-foreground"
                }
              >
                <option value="all">All series ({scopedData.length})</option>
                {allSeries.map((s) => (
                  <option key={s} value={s}>
                    {s} ({seriesCounts.get(s) ?? 0})
                  </option>
                ))}
              </select>
            )}
            {visibleCharacters.length > 0 && (
              <select
                aria-label="Filter by character"
                value={charFilter}
                onChange={(e) => setCharFilter(e.target.value)}
                className={
                  isManga
                    ? "h-8 shrink-0 border-2 border-foreground bg-background px-2 font-mono text-[11px] font-bold uppercase"
                    : "h-8 shrink-0 rounded-full border border-border bg-secondary px-3 text-xs text-foreground"
                }
              >
                <option value="all">All characters</option>
                {visibleCharacters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
            {clans.length > 0 && (
              <select
                aria-label="Filter by clan or faction"
                value={clan}
                onChange={(e) => setClan(e.target.value)}
                className={
                  isManga
                    ? "h-8 shrink-0 border-2 border-foreground bg-background px-2 font-mono text-[11px] font-bold uppercase"
                    : "h-8 shrink-0 rounded-full border border-border bg-secondary px-3 text-xs text-foreground"
                }
              >
                <option value="all">All clans &amp; factions</option>
                {clans.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
            <select
              aria-label="Filter by minimum impact"
              value={minImpact}
              onChange={(e) => setMinImpact(Number(e.target.value))}
              className={
                isManga
                  ? "h-8 shrink-0 border-2 border-foreground bg-background px-2 font-mono text-[11px] font-bold uppercase"
                  : "h-8 shrink-0 rounded-full border border-border bg-secondary px-3 text-xs text-foreground"
              }
            >
              <option value={0}>Any impact</option>
              <option value={7}>High (7+)</option>
              <option value={9}>Critical (9+)</option>
            </select>
            {(series !== "all" ||
              era !== "all" ||
              clan !== "all" ||
              charFilter !== "all" ||
              minImpact > 0 ||
              query.trim() !== "") && (
              <button
                onClick={() => {
                  setSeries("all");
                  setEra("all");
                  setClan("all");
                  setCharFilter("all");
                  setMinImpact(0);
                  setQuery("");
                }}
                className={
                  isManga
                    ? "h-8 shrink-0 border-2 border-foreground bg-background px-2.5 font-mono text-[10px] font-bold uppercase hover:bg-foreground hover:text-background"
                    : "h-8 shrink-0 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground"
                }
              >
                Clear filters
              </button>
            )}
          </div>
          {allEras.length > 0 && (
            <div data-no-swipe className="flex gap-1.5 overflow-x-auto pb-1">
              {["all", ...allEras].map((e2) => (
                <button
                  key={e2}
                  onClick={() => setEra(e2)}
                  className={
                    isManga
                      ? `whitespace-nowrap border-2 border-foreground px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          era === e2
                            ? "border-[#b91c1c] bg-[#b91c1c] text-white"
                            : "bg-background text-foreground hover:bg-secondary"
                        }`
                      : `whitespace-nowrap rounded-full px-3 py-1 text-xs ${era === e2 ? "bg-accent/25 text-accent" : "text-muted-foreground"}`
                  }
                >
                  {e2 === "all" ? "All eras" : e2}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {adding && form}
      {editing && !adding && form}

      {nexus ? (
        <NexusExplorer
          label="Events"
          loading={isLoading}
          records={events.map((ev) => ({
            id: ev.id,
            title: ev.title,
            group: ev.series || ev.era || "Canon",
            subtitle: ev.era || undefined,
            event: ev,
          }))}
          renderDetail={({ event: ev }) => (
            <div className="grid gap-4">
              <p className="text-xs text-accent">
                {[ev.series, ev.era].filter(Boolean).join(" · ")}
              </p>
              <h2 className="break-words text-2xl">{ev.title}</h2>
              <div className="h-1 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full bg-accent"
                  style={{ width: `${Math.max(0, Math.min(10, ev.impact ?? 0)) * 10}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {isCanonOnlyId(ev.id)
                  ? "SCU Codex Chronicle"
                  : `Impact ${ev.impact}/10 · ${impactTier(ev.impact).label}`}
              </p>
              <p className="whitespace-pre-line text-sm leading-relaxed">{ev.description}</p>
              {(eventChars.get(ev.id)?.length ?? 0) > 0 && (
                <div className="flex flex-wrap gap-1.5" data-spoiler="char">
                  {eventChars.get(ev.id)!.map((ch) => (
                    <Link
                      key={ch.id}
                      to="/character"
                      search={{ e: ch.id }}
                      className="rounded-full border border-border/70 bg-secondary/60 px-2.5 py-1 text-[11px] text-foreground hover:border-accent hover:text-accent"
                    >
                      {ch.name}
                    </Link>
                  ))}
                </div>
              )}
              {ev.source && <p className="text-xs text-muted-foreground">From {ev.source}</p>}
              {isAdmin && !isCanonOnlyId(ev.id) && (
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => startEdit(ev)}>
                    <Pencil className="h-4 w-4" /> Edit
                  </Button>
                  <Button variant="ghost" aria-label="Move earlier" onClick={() => move(ev.id, -1)}>
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" aria-label="Move later" onClick={() => move(ev.id, 1)}>
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    aria-label="Delete event"
                    onClick={() => setDeletingEvent(ev)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          )}
        />
      ) : isLoading ? (
        <TimelineSkeleton manga={isManga} />
      ) : !events.length ? (
        isManga ? (
          <MangaThoughtBox label="EMPTY CHRONICLE">
            No timeline events recorded yet.
          </MangaThoughtBox>
        ) : (
          <p className="py-16 text-center text-sm text-muted-foreground">No events yet.</p>
        )
      ) : isManga ? (
        <ol className="grid gap-4">
          {events.map((ev, i) => {
            const tier = impactTier(ev.impact);
            const arcKey = ev.era?.trim() || ev.series?.trim() || "Canon Chronicle";
            const prevKey =
              i > 0
                ? events[i - 1]!.era?.trim() || events[i - 1]!.series?.trim() || "Canon Chronicle"
                : null;
            const showArc = arcKey !== prevKey;
            const meta = arcMeta.get(arcKey);
            const active = highlightedId === ev.id;
            return (
              <li key={ev.id} id={`timeline-event-${ev.id}`} className="scroll-mt-24">
                {showArc && meta && (
                  <div className="mb-2 flex items-center justify-between border-b-2 border-foreground/40 pb-1">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#b91c1c]">
                      ARC // {arcKey}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-muted-foreground">
                      {meta.count} {meta.count === 1 ? "EVENT" : "EVENTS"} · PEAK {meta.peak}/10
                    </span>
                  </div>
                )}
                <div
                  className={`manga-panel border-[3px] bg-card p-4 transition-colors ${
                    active ? "border-[#b91c1c] ring-2 ring-[#b91c1c]/50" : "border-foreground"
                  }`}
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b-2 border-foreground pb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="bg-foreground px-2 py-0.5 font-mono text-[10px] font-bold text-background">
                        PANEL {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                        {[ev.era, ev.series].filter(Boolean).join(" // ") || "CANON"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <HankoStamp
                        kanji={tier.label.slice(0, 4).toUpperCase()}
                        label={`${ev.impact}/10`}
                        tilt={-2}
                      />
                      {isAdmin && !isCanonOnlyId(ev.id) && (
                        <div className="flex items-center gap-1">
                          <button
                            aria-label="Move earlier"
                            onClick={() => move(ev.id, -1)}
                            className="border border-foreground p-1 hover:bg-foreground hover:text-background"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            aria-label="Move later"
                            onClick={() => move(ev.id, 1)}
                            className="border border-foreground p-1 hover:bg-foreground hover:text-background"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            aria-label="Edit event"
                            onClick={() => startEdit(ev)}
                            className="border border-foreground p-1 hover:bg-foreground hover:text-background"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            aria-label="Delete event"
                            onClick={() => setDeletingEvent(ev)}
                            className="border border-foreground p-1 hover:bg-[#b91c1c] hover:text-white"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  <h2 className="font-display text-2xl uppercase tracking-wide">{ev.title}</h2>
                  {ev.description && (
                    <p className="mt-1.5 border-l-2 border-[#b91c1c] pl-3 text-sm leading-relaxed text-foreground/85">
                      {ev.description}
                    </p>
                  )}
                  {(eventChars.get(ev.id)?.length ?? 0) > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5" data-spoiler="char">
                      {eventChars.get(ev.id)!.map((ch) => (
                        <Link
                          key={ch.id}
                          to="/character"
                          search={{ e: ch.id }}
                          className="border-2 border-foreground bg-background px-2 py-0.5 font-mono text-[10px] font-bold uppercase hover:bg-foreground hover:text-background"
                        >
                          {ch.name}
                        </Link>
                      ))}
                    </div>
                  )}
                  {ev.source && (
                    <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                      SOURCE // {ev.source}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <ol className="relative border-l pl-8">
          {events.map((ev, i) => {
            const arcKey = ev.era?.trim() || ev.series?.trim() || "Canon Chronicle";
            const prevKey =
              i > 0
                ? events[i - 1]!.era?.trim() || events[i - 1]!.series?.trim() || "Canon Chronicle"
                : null;
            const showArc = arcKey !== prevKey;
            const meta = arcMeta.get(arcKey);
            const active = highlightedId === ev.id;
            const inner = (
              <>
                {showArc && meta && (
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-1.5">
                    <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-accent">
                      {arcKey}
                    </span>
                    <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
                      {meta.count} {meta.count === 1 ? "event" : "events"} · Peak {meta.peak}/10
                    </span>
                  </div>
                )}
                <div
                  className={
                    active
                      ? "-mx-2 rounded-xl border border-accent/60 bg-accent/10 px-2 py-2 transition-colors"
                      : "transition-colors"
                  }
                >
                  <span className="absolute -left-[37px] top-2 h-2.5 w-2.5 rounded-full border-2 border-accent bg-background glow-ring" />
                  <p className="text-[11px] uppercase tracking-widest text-accent">
                    {[ev.era, ev.series].filter(Boolean).join(" · ")}
                  </p>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-2xl font-medium">{ev.title}</h2>
                    {isAdmin && !isCanonOnlyId(ev.id) && (
                      <div className="flex items-center gap-1">
                        <button
                          aria-label="Move earlier"
                          onClick={() => move(ev.id, -1)}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          aria-label="Move later"
                          onClick={() => move(ev.id, 1)}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          aria-label="Edit event"
                          onClick={() => startEdit(ev)}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          aria-label="Delete event"
                          onClick={() => setDeletingEvent(ev)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] uppercase tracking-widest text-muted-foreground">
                    {isCanonOnlyId(ev.id)
                      ? "SCU Codex Chronicle"
                      : `Impact ${ev.impact}/10 · ${impactTier(ev.impact).label}`}
                  </p>
                  {ev.description && (
                    <p className="mt-1 text-sm leading-relaxed text-foreground/80">
                      {ev.description}
                    </p>
                  )}
                  {(eventChars.get(ev.id)?.length ?? 0) > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5" data-spoiler="char">
                      {eventChars.get(ev.id)!.map((ch) => (
                        <Link
                          key={ch.id}
                          to="/character"
                          search={{ e: ch.id }}
                          className="rounded-full border border-border/70 bg-secondary/60 px-2.5 py-0.5 text-[11px] text-foreground hover:border-accent hover:text-accent"
                        >
                          {ch.name}
                        </Link>
                      ))}
                    </div>
                  )}
                  {ev.source && (
                    <p className="mt-1 text-xs text-muted-foreground">From {ev.source}</p>
                  )}
                </div>
              </>
            );
            if (!motionActive) {
              return (
                <li
                  key={ev.id}
                  id={`timeline-event-${ev.id}`}
                  className="relative scroll-mt-24 pb-10 last:pb-0"
                >
                  {inner}
                </li>
              );
            }
            return (
              <motion.li
                key={ev.id}
                id={`timeline-event-${ev.id}`}
                initial={{ opacity: 0, x: -12 }}
                animate={{
                  opacity: 1,
                  x: 0,
                  transition: {
                    ...spec.transition,
                    delay: Math.min(i * 0.04, 0.45),
                  },
                }}
                className="relative scroll-mt-24 pb-10 last:pb-0"
              >
                {inner}
              </motion.li>
            );
          })}
        </ol>
      )}
      <DeleteConfirmDialog
        open={!!deletingEvent}
        onOpenChange={(open) => {
          if (!open) setDeletingEvent(null);
        }}
        title={`Delete "${deletingEvent?.title ?? "event"}"?`}
        description="This permanently removes this event from the canon timeline."
        busy={deletingBusy}
        onConfirm={del}
      />
    </main>
  );
}
