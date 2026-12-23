import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useIsStaff } from "@/hooks/use-admin";
import { timelineQuery } from "@/lib/entities";
import { codexEditsQuery, readCodexEdits } from "@/lib/codex-edits";
import { seriesQuery } from "@/lib/series";
import { archiveOnlyEvents, codexChronicle } from "@/lib/story-dataset";
import {
  archiveEventEra,
  placeEvents,
  placementLabel,
  placementOf,
  placementSeriesList,
  renameSeason,
  renameSeries,
  restorePlacements,
  savedPlacements,
  seriesKey,
  type Placement,
  type PlacementRow,
  type PlacementSeries,
} from "@/lib/series-placement";
import { invalidateArchive } from "@/lib/archive-sync";
import { renameArchiveSeries, saveSharedSeriesEdits } from "@/lib/series-writes";
import { toastWithUndo } from "@/lib/undo-toast";
import { useServerFn } from "@tanstack/react-start";
import { saveSeasonTitles } from "@/lib/series-lore.functions";
import { planSeasonTitles } from "@/lib/codex-sync";
import { seriesSeasonNames } from "@/lib/series-seasons";
import type { Series } from "@/lib/series";

/**
 * Staff tool on the shared Series page (Classic, Nexus, Manga and Minimal all use it): place
 * events in a series and season one by one or in bulk, starting from "Not placed in a series",
 * and rename series and seasons. Writes the same shared store the Codex uses (codex_edits
 * evSer/series), plus the archive series title when the series exists there, so every style and
 * the Codex show the change at once.
 */

const SELECT =
  "h-10 min-w-0 rounded-md border border-border bg-background px-2 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring";

type Filter = "none" | "all" | string;

export function SeriesEventPlacement() {
  const isStaff = useIsStaff();
  if (!isStaff) return null;
  return (
    <details className="glass mt-4 rounded-2xl p-4" data-testid="series-placement">
      <summary className="cursor-pointer text-sm font-medium">
        Place events in series and seasons · rename series
      </summary>
      <div className="mt-3 min-w-0">
        <PlacementBody />
      </div>
    </details>
  );
}

function PlacementBody() {
  const qc = useQueryClient();
  const eds = useQuery(codexEditsQuery);
  const tl = useQuery(timelineQuery);
  const ser = useQuery(seriesQuery);
  const edits = eds.data ?? null;
  const list = useMemo(() => placementSeriesList(edits, ser.data ?? []), [edits, ser.data]);
  const rows = useMemo<PlacementRow[]>(() => {
    const chron = codexChronicle(edits).map((e) => ({
      key: e.key,
      era: e.era,
      when: e.when,
      title: e.title,
      source: "chronicle" as const,
    }));
    const extra = archiveOnlyEvents(tl.data ?? [], edits).map((r) => ({
      key: r.title,
      era: archiveEventEra(r),
      when: r.era || r.series || "",
      title: r.title,
      source: "archive" as const,
    }));
    return [...chron, ...extra];
  }, [edits, tl.data]);

  const [filter, setFilter] = useState<Filter>("none");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [bulk, setBulk] = useState<Placement>({ s: "", n: null });
  const [busy, setBusy] = useState(false);

  const placed = useMemo(
    () => new Map(rows.map((r) => [r.key, placementOf(r, edits, list)])),
    [rows, edits, list],
  );
  const unplaced = rows.filter((r) => !placed.get(r.key)?.s).length;
  const shown = rows.filter((r) => {
    const p = placed.get(r.key);
    if (filter === "none" && p?.s) return false;
    if (filter !== "none" && filter !== "all" && p?.s !== filter) return false;
    const f = q.trim().toLowerCase();
    return !f || `${r.title} ${r.when}`.toLowerCase().includes(f);
  });

  /** Reads the latest shared edits right before writing, so another editor's change is kept. */
  const apply = async (keys: string[], target: Placement) => {
    if (!keys.length || busy) return;
    setBusy(true);
    try {
      const fresh = (await readCodexEdits()) ?? edits;
      const freshList = placementSeriesList(fresh, ser.data ?? []);
      const previous = savedPlacements(fresh, keys);
      await saveSharedSeriesEdits(qc, placeEvents(fresh, freshList, keys, target));
      setPicked(new Set());
      const where = target.s ? placementLabel(target, freshList) : "outside every series";
      toastWithUndo(
        `${keys.length === 1 ? "1 event" : `${keys.length} events`} placed ${target.s ? `in ${where}` : where}`,
        async () => {
          try {
            const now = await readCodexEdits();
            await saveSharedSeriesEdits(qc, restorePlacements(now, previous));
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Could not restore the placement.");
            throw err;
          }
        },
        { undone: "Placement restored" },
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "The placement could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  const seasonsOf = (id: string) => list.find((s) => s.id === id)?.seasons ?? [];
  const toggle = (k: string, on: boolean) =>
    setPicked((cur) => {
      const n = new Set(cur);
      if (on) n.add(k);
      else n.delete(k);
      return n;
    });

  return (
    <div className="grid gap-4">
      <SeriesNames list={list} archive={ser.data ?? []} />

      <div className="grid gap-2">
        <h3 className="text-sm font-semibold">Events</h3>
        <div className="flex flex-wrap gap-2">
          <select
            className={SELECT}
            aria-label="Show events"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPicked(new Set());
            }}
          >
            <option value="none">Not placed in a series ({unplaced})</option>
            <option value="all">All events ({rows.length})</option>
            {list.map((s) => (
              <option key={s.id} value={s.id}>
                In {s.name}
              </option>
            ))}
          </select>
          <Input
            className="h-10 min-w-0 flex-1 basis-40"
            placeholder="Filter events"
            aria-label="Filter events"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 rounded-xl bg-background/95 p-2 backdrop-blur">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-5 w-5"
              aria-label="Select every event shown"
              checked={shown.length > 0 && shown.every((r) => picked.has(r.key))}
              onChange={(e) =>
                setPicked(e.target.checked ? new Set(shown.map((r) => r.key)) : new Set())
              }
            />
            All shown
          </label>
          <select
            className={`${SELECT} flex-1 basis-32`}
            aria-label="Series for the selected events"
            value={bulk.s}
            onChange={(e) => setBulk({ s: e.target.value, n: null })}
          >
            <option value="">Not placed</option>
            {list.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            className={`${SELECT} flex-1 basis-32`}
            aria-label="Season for the selected events"
            value={bulk.n == null ? "" : String(bulk.n)}
            disabled={!bulk.s}
            onChange={(e) =>
              setBulk({ s: bulk.s, n: e.target.value ? Number(e.target.value) : null })
            }
          >
            <option value="">No season</option>
            {seasonsOf(bulk.s).map((z) => (
              <option key={z.n} value={z.n}>
                Season {z.n}
                {z.name ? ` · ${z.name}` : ""}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            className="h-10"
            disabled={!picked.size || busy}
            onClick={() => void apply([...picked], bulk)}
          >
            {picked.size ? `Place ${picked.size} selected` : "Place selected"}
          </Button>
        </div>

        {shown.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {filter === "none" ? "Every event has a series now." : "No events match."}
          </p>
        ) : (
          <ul className="grid max-h-[60vh] gap-2 overflow-y-auto pr-1">
            {shown.map((r) => {
              const p = placed.get(r.key) ?? { s: "", n: null };
              return (
                <li
                  key={`${r.source}:${r.key}`}
                  className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 rounded-xl bg-muted/30 p-3"
                >
                  <input
                    type="checkbox"
                    className="mt-1 h-5 w-5"
                    aria-label={`Select ${r.title}`}
                    checked={picked.has(r.key)}
                    onChange={(e) => toggle(r.key, e.target.checked)}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium leading-snug">{r.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {r.when || (r.source === "archive" ? "From the archive" : "")}
                    </p>
                  </div>
                  <div className="col-start-2 flex flex-wrap gap-2">
                    <select
                      className={`${SELECT} flex-1 basis-36`}
                      aria-label={`Series for ${r.title}`}
                      value={p.s}
                      disabled={busy}
                      onChange={(e) => void apply([r.key], { s: e.target.value, n: null })}
                    >
                      <option value="">Not placed</option>
                      {list.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <select
                      className={`${SELECT} flex-1 basis-36`}
                      aria-label={`Season for ${r.title}`}
                      value={p.n == null ? "" : String(p.n)}
                      disabled={busy || !p.s}
                      onChange={(e) =>
                        void apply([r.key], {
                          s: p.s,
                          n: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                    >
                      <option value="">No season</option>
                      {seasonsOf(p.s).map((z) => (
                        <option key={z.n} value={z.n}>
                          Season {z.n}
                          {z.name ? ` · ${z.name}` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

/** Rename any series (Codex-only ones too) and its season titles, for every style at once. */
function SeriesNames({
  list,
  archive,
}: {
  list: PlacementSeries[];
  archive: ReadonlyArray<Series>;
}) {
  const qc = useQueryClient();
  const saveTitles = useServerFn(saveSeasonTitles);
  const [open, setOpen] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [seasons, setSeasons] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const cur = list.find((s) => s.id === open);

  const start = (s: PlacementSeries) => {
    setOpen(s.id);
    setName(s.name);
    setSeasons(s.seasons.map((z) => z.name));
  };
  const save = async () => {
    if (!cur || busy) return;
    if (!name.trim()) {
      toast.error("Enter a series name.");
      return;
    }
    setBusy(true);
    let archiveChanged = false;
    const secondaryWarnings: string[] = [];
    try {
      const fresh = await readCodexEdits();
      const freshList = placementSeriesList(fresh, archive);
      let next = renameSeries(fresh, freshList, cur.id, name);
      cur.seasons.forEach((z, i) => {
        next = renameSeason(next, placementSeriesList(next), cur.id, z.n, seasons[i] ?? "");
      });
      const twin = archive.find((a) => seriesKey(a.title) === seriesKey(cur.name));
      if (twin && twin.title !== name.trim()) {
        await renameArchiveSeries(twin.id, name);
        archiveChanged = true;
      }
      // archive season titles (admins) follow; a refusal keeps the Codex names and warns clearly
      const titles = twin
        ? planSeasonTitles(
            seriesSeasonNames(twin),
            cur.seasons.map((z, i) => ({ n: z.n, name: seasons[i] ?? "" })),
          )
        : null;
      if (twin && titles) {
        try {
          await saveTitles({ data: { seriesId: twin.id, titles } });
          archiveChanged = true;
        } catch (e: unknown) {
          secondaryWarnings.push(
            e instanceof Error ? e.message : "Archive season titles were not changed.",
          );
        }
      }
      await saveSharedSeriesEdits(qc, next);
      if (secondaryWarnings.length > 0) {
        toast.warning(
          `${name.trim()} saved in Codex edits, but archive season titles were not updated: ${secondaryWarnings.join(" ")}`,
        );
      } else {
        toast.success(`${name.trim()} saved for every style`);
      }
      setOpen(null);
    } catch (e) {
      if (archiveChanged) await invalidateArchive(qc);
      toast.error(e instanceof Error ? e.message : "The series could not be renamed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-2">
      <h3 className="text-sm font-semibold">Series names</h3>
      <div className="flex flex-wrap gap-2">
        {list.map((s) => (
          <Button
            key={s.id}
            size="sm"
            variant={open === s.id ? "default" : "outline"}
            onClick={() => (open === s.id ? setOpen(null) : start(s))}
          >
            {s.name}
          </Button>
        ))}
      </div>
      {cur && (
        <div className="grid gap-2 rounded-xl bg-muted/30 p-3">
          <label className="grid gap-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Series name
            <Input value={name} onChange={(e) => setName(e.target.value)} className="h-10" />
          </label>
          {cur.seasons.map((z, i) => (
            <label
              key={z.n}
              className="grid gap-1 text-xs font-medium uppercase tracking-wide text-muted-foreground"
            >
              Season {z.n} title (optional)
              <Input
                value={seasons[i] ?? ""}
                onChange={(e) =>
                  setSeasons((cur0) => cur0.map((v, j) => (j === i ? e.target.value : v)))
                }
                className="h-10"
              />
            </label>
          ))}
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setOpen(null)}>
              Cancel
            </Button>
            <Button onClick={() => void save()} disabled={busy}>
              {busy ? "Saving…" : "Save names"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Renames show in every style and the Codex. Archive season titles stay in Season titles.
          </p>
        </div>
      )}
    </div>
  );
}
