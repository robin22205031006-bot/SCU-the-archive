import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import {
  ENTITY_SUMMARY_COLUMNS,
  unifiedEntities,
  withEntitySummaryDefaults,
  type Entity,
} from "@/lib/entities";
import { readCodexEdits } from "@/lib/codex-edits";
import { CODEX_BASELINE } from "@/lib/codex-canon";
import { mergeTimelineWithCodex, type CodexStoryEdits } from "@/lib/story-dataset";
import { readSpoilerSettings } from "@/lib/spoiler-runtime";
import {
  CAUSE_LABEL,
  buildSyncReport,
  formatSyncReport,
  localCodexEditKeys,
  migrationStateLabel,
  parseCodexOrgs,
  readDeviceSettings,
  sharedSettingIssues,
  type DbEvent,
  type MigrationState,
  type SyncArea,
  type SyncCause,
} from "@/lib/sync-check";

/**
 * Admin "Sync check": read-only diagnosis of why the Codex and the other styles disagree.
 * Reads with the signed-in client (RLS intact); the comparison itself is src/lib/sync-check.ts.
 */
/** Same merge as timelineQuery; the series catalogue is passed when the helper accepts it. */
const mergeTimeline = mergeTimelineWithCodex as <T extends DbEvent>(
  rows: readonly T[],
  edits: CodexStoryEdits | null,
  catalogue?: readonly unknown[],
) => DbEvent[];

async function loadSyncInputs() {
  const [ents, tl, al, se, edits, spoiler, html] = await Promise.all([
    supabase.from("entities").select(ENTITY_SUMMARY_COLUMNS).order("name").range(0, 4999),
    supabase.from("timeline_events").select("*").order("sort_order").range(0, 4999),
    supabase.from("entity_name_aliases").select("alias_norm").range(0, 4999),
    supabase.from("series").select("id, title, description, season_names, season_count"),
    readCodexEdits(),
    readSpoilerSettings().catch(() => null),
    fetch("/codex/index.html", { cache: "force-cache" })
      .then((r) => (r.ok ? r.text() : ""))
      .catch(() => ""),
  ]);
  if (ents.error) throw ents.error;
  const raw = ((ents.data ?? []) as Partial<Entity>[]).map(withEntitySummaryDefaults);
  const chars = raw.filter((e) => e.kind === "character");
  const catalogue = se.data ?? [];
  const events = tl.data ?? [];
  return {
    db: raw,
    merged: unifiedEntities(chars, ["character"]),
    dbEvents: events,
    mergedEvents: mergeTimeline(events, edits, catalogue),
    edits,
    spoiler,
    aliasNorms: al.error ? null : (al.data ?? []).map((r) => r.alias_norm),
    series: se.error ? null : catalogue.map((s) => ({ id: s.id, title: s.title })),
    codexOrgs: html ? parseCodexOrgs(html) : null,
    timelineError: tl.error?.message ?? null,
  };
}

const STATE_VARIANT: Record<MigrationState, "default" | "secondary" | "destructive"> = {
  applied: "default",
  partial: "secondary",
  missing: "destructive",
};
const AREAS: Array<{ id: SyncArea | "all"; label: string }> = [
  { id: "all", label: "All" },
  { id: "character", label: "Characters" },
  { id: "event", label: "Events" },
  { id: "organization", label: "Organizations" },
  { id: "setting", label: "Settings" },
];
const PAGE = 150;

function readLocal(key: string): string | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function AdminSyncCheck() {
  const q = useQuery({
    queryKey: ["admin-sync-check"],
    queryFn: loadSyncInputs,
    staleTime: 0,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
  const [search, setSearch] = useState("");
  const [cause, setCause] = useState<SyncCause | "all">("all");
  const [area, setArea] = useState<SyncArea | "all">("all");
  const [visibleOnly, setVisibleOnly] = useState(false);
  const [limit, setLimit] = useState(PAGE);

  const devices = useMemo(() => {
    try {
      return readDeviceSettings(typeof localStorage === "undefined" ? null : localStorage);
    } catch {
      return readDeviceSettings(null);
    }
  }, []);

  const report = useMemo(() => {
    const d = q.data;
    if (!d) return null;
    return buildSyncReport({
      db: d.db,
      mergedCharacters: d.merged,
      dbEvents: d.dbEvents,
      mergedEvents: d.mergedEvents,
      edits: d.edits,
      aliasNorms: d.aliasNorms,
      series: d.series,
      codexOrgs: d.codexOrgs,
      baselineAt: CODEX_BASELINE,
      settingIssues: sharedSettingIssues({
        spoiler: d.spoiler,
        codexEditsRow: d.edits !== null,
        localCodexEditKeys: localCodexEditKeys(readLocal("scu-codex-v1")),
      }),
    });
  }, [q.data]);

  const filtered = useMemo(() => {
    if (!report) return [];
    const needle = search.trim().toLowerCase();
    return report.issues.filter(
      (i) =>
        (cause === "all" || i.cause === cause) &&
        (area === "all" || i.area === area) &&
        (!visibleOnly || i.visible) &&
        (!needle ||
          i.subject.toLowerCase().includes(needle) ||
          (i.field ?? "").toLowerCase().includes(needle) ||
          Object.values(i.values ?? {}).some((v) => String(v).toLowerCase().includes(needle))),
    );
  }, [report, search, cause, area, visibleOnly]);

  const copy = async () => {
    if (!report) return;
    const text = formatSyncReport(report, {
      issues: filtered,
      devices,
      when: new Date().toISOString().slice(0, 16).replace("T", " "),
    });
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Report copied (${filtered.length} mismatches)`);
    } catch {
      toast.error("The clipboard is blocked here. Select the report text and copy it by hand.");
    }
  };

  if (q.isLoading)
    return (
      <p className="text-sm text-muted-foreground">Reading the archive and the Codex canon…</p>
    );
  if (q.error || !report)
    return (
      <div className="grid gap-2 text-sm">
        <p className="text-destructive">
          The sync check could not read the archive:{" "}
          {q.error instanceof Error ? q.error.message : "unknown error"}
        </p>
        <Button size="sm" variant="outline" className="w-fit" onClick={() => void q.refetch()}>
          Try again
        </Button>
      </div>
    );

  const c = report.counts;
  const tiles: Array<[string, string]> = [
    [
      "Characters",
      `Codex ${c.canonCharacters} · cast ${c.castCharacters} · DB ${c.dbCharacters} · styles ${c.mergedCharacters}`,
    ],
    ["Events", `Chronicle ${c.chronicleEvents} · DB ${c.dbEvents} · styles ${c.mergedEvents}`],
    [
      "Organizations",
      q.data?.codexOrgs
        ? `Codex ${c.codexOrgs} · DB ${c.dbOrgs}`
        : `DB ${c.dbOrgs} · Codex list unavailable`,
    ],
    ["Mismatches", `${report.issues.length} total · ${c.visible} seen by readers`],
  ];
  const causes = (Object.keys(CAUSE_LABEL) as SyncCause[]).filter((k) => c.byCause[k]);

  return (
    <div className="grid min-w-0 gap-6 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-prose text-muted-foreground">
          Read-only. Compares the Codex canon, the archive rows, what Classic, Nexus, Manga and
          Minimal show (the merged story dataset) and the cast chart, and checks which lore
          migrations reached the live database. Nothing here changes data.
        </p>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => void q.refetch()}
            disabled={q.isFetching}
          >
            {q.isFetching ? "Checking…" : "Check again"}
          </Button>
          <Button size="sm" onClick={() => void copy()}>
            Copy report
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-border/60 p-3">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
            <div className="mt-1 font-medium">{value}</div>
          </div>
        ))}
      </div>
      {q.data?.timelineError && (
        <p className="text-destructive">Timeline could not be read: {q.data.timelineError}</p>
      )}

      <section className="grid gap-3">
        <h3 className="font-display text-base">Migrations on the live database</h3>
        {report.migrations.map((m) => (
          <div key={m.id} className="rounded-xl border border-border/60 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono">{m.id}</span>
              <span className="font-medium">{m.title}</span>
              <Badge variant={STATE_VARIANT[m.state]}>{migrationStateLabel(m.state)}</Badge>
            </div>
            <ul className="mt-2 grid gap-1 text-muted-foreground">
              {m.evidence.map((e) => (
                <li key={e.label}>
                  <span className={e.ok ? "text-foreground" : "text-destructive"}>
                    {e.ok ? "✓" : "✗"}
                  </span>{" "}
                  {e.label}: {e.detail}
                </li>
              ))}
            </ul>
            {m.state !== "applied" && <p className="mt-2 font-medium">{m.action}</p>}
          </div>
        ))}
      </section>

      <section className="grid gap-3">
        <h3 className="font-display text-base">Mismatches</h3>
        <div className="flex flex-wrap items-center gap-3">
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setLimit(PAGE);
            }}
            placeholder="Search a name, field or value"
            aria-label="Search mismatches"
            className="max-w-xs"
          />
          <label className="flex items-center gap-2">
            <Switch checked={visibleOnly} onCheckedChange={(v) => setVisibleOnly(v)} />
            Only what readers see differently
          </label>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Area">
          {AREAS.map((a) => (
            <Button
              key={a.id}
              size="sm"
              variant={area === a.id ? "default" : "outline"}
              onClick={() => setArea(a.id)}
            >
              {a.label}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Cause">
          <Button
            size="sm"
            variant={cause === "all" ? "default" : "outline"}
            onClick={() => setCause("all")}
          >
            Every cause ({report.issues.length})
          </Button>
          {causes.map((k) => (
            <Button
              key={k}
              size="sm"
              variant={cause === k ? "default" : "outline"}
              onClick={() => setCause(k)}
            >
              {CAUSE_LABEL[k]} ({c.byCause[k]})
            </Button>
          ))}
        </div>
        <p className="text-muted-foreground">
          {filtered.length} shown. “Seen by readers” means two styles show different values; the
          rest are stale database rows that every style already corrects.
        </p>
        <ul className="grid gap-2">
          {filtered.slice(0, limit).map((i, n) => (
            <li key={`${i.id}:${n}`} className="min-w-0 rounded-xl border border-border/60 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{i.subject}</span>
                {i.field && <span className="text-muted-foreground">· {i.field}</span>}
                <Badge variant="outline">{CAUSE_LABEL[i.cause]}</Badge>
                {i.visible && <Badge variant="secondary">Seen by readers</Badge>}
              </div>
              <p className="mt-1 text-muted-foreground">{i.note}</p>
              {i.values && (
                <dl className="mt-2 grid gap-1 break-words text-xs">
                  {Object.entries(i.values)
                    .filter(([, v]) => v)
                    .map(([k, v]) => (
                      <div key={k} className="flex gap-2">
                        <dt className="w-14 shrink-0 uppercase text-muted-foreground">{k}</dt>
                        <dd className="min-w-0 line-clamp-3">{v}</dd>
                      </div>
                    ))}
                </dl>
              )}
            </li>
          ))}
        </ul>
        {filtered.length > limit && (
          <Button
            size="sm"
            variant="outline"
            className="w-fit"
            onClick={() => setLimit((l) => l + PAGE)}
          >
            Show {Math.min(PAGE, filtered.length - limit)} more
          </Button>
        )}
      </section>

      <section className="grid gap-3">
        <h3 className="font-display text-base">Settings kept on each device</h3>
        <p className="text-muted-foreground">
          These live in this browser only. Another device, or a reader, can have different values,
          so they never sync between devices or styles.
        </p>
        <ul className="grid gap-2">
          {devices.map((d) => (
            <li key={d.key} className="rounded-xl border border-border/60 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{d.label}</span>
                <code className="text-xs text-muted-foreground">{d.key}</code>
                <Badge variant="outline">
                  {d.present === null ? "IndexedDB" : d.present ? "Set on this device" : "Not set"}
                </Badge>
              </div>
              <p className="mt-1 text-muted-foreground">{d.note}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
