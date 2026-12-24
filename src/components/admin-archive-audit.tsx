import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Lock, Search, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useIsRealStaff } from "@/hooks/use-admin";
import { supabase } from "@/integrations/supabase/client";
import type { Entity } from "@/lib/entities";

export interface AdminArchiveAuditProps {
  entities: Entity[];
  onChanged: () => Promise<void>;
}

type AuditFilter =
  "all" | "no-portrait" | "no-description" | "no-story" | "no-status" | "no-abilities" | "locked";

type KindFilter = "all" | "character" | "organization" | "other";

const STATUS_OPTIONS = ["Active", "Alive", "Deceased", "Missing", "Unknown"] as const;

const FILTER_LABELS: Array<{ id: AuditFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "no-portrait", label: "Missing portrait" },
  { id: "no-description", label: "Missing description" },
  { id: "no-story", label: "Missing story" },
  { id: "no-status", label: "No status" },
  { id: "no-abilities", label: "No abilities" },
  { id: "locked", label: "Locked fields" },
];

function hasStoryText(entity: Entity): boolean {
  const stats = entity.stats as Record<string, unknown> | null | undefined;
  const dossier = stats?.dossier as Record<string, unknown> | undefined;
  const all = dossier?.all as Record<string, unknown> | undefined;
  return typeof all?.story === "string" && all.story.trim().length > 0;
}

function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

function csvCell(value: unknown): string {
  const text = String(value ?? "").replace(/"/g, '""');
  return `"${text}"`;
}

export function AdminArchiveAudit({ entities, onChanged }: AdminArchiveAuditProps) {
  const isStaff = useIsRealStaff();
  const [filter, setFilter] = useState<AuditFilter>("all");
  const [kindFilter, setKindFilter] = useState<KindFilter>("character");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [bulkStatus, setBulkStatus] = useState<(typeof STATUS_OPTIONS)[number]>("Alive");
  const [applying, setApplying] = useState(false);

  // Fetch description presence separately so ENTITY_SUMMARY_COLUMNS stays lightweight.
  const descQuery = useQuery({
    queryKey: ["admin-audit-descriptions", entities.length],
    enabled: entities.length > 0,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("entities")
        .select("id, description")
        .range(0, 4999);
      if (error) throw error;
      const map = new Map<string, boolean>();
      for (const row of data ?? []) {
        map.set(row.id, typeof row.description === "string" && row.description.trim().length > 0);
      }
      return map;
    },
  });

  const rows = useMemo(() => {
    const descMap = descQuery.data;
    return entities
      .filter((e) => !e.id.startsWith("codex:"))
      .map((e) => {
        const hasPortrait = Boolean(e.image_url && e.image_url.trim().length > 0);
        const hasDescription =
          descMap?.get(e.id) ?? Boolean(e.description && e.description.trim().length > 0);
        const hasStory = hasStoryText(e);
        const hasStatus = Boolean(e.status && e.status.trim().length > 0);
        const hasAbilities = Array.isArray(e.abilities) && e.abilities.length > 0;
        const locks = Array.isArray(e.locked_fields) ? e.locked_fields : [];
        return {
          entity: e,
          hasPortrait,
          hasDescription,
          hasStory,
          hasStatus,
          hasAbilities,
          locks,
          statusLocked: locks.includes("status"),
        };
      });
  }, [entities, descQuery.data]);

  const scopedRows = useMemo(() => {
    if (kindFilter === "all") return rows;
    if (kindFilter === "character") return rows.filter((r) => r.entity.kind === "character");
    if (kindFilter === "organization") {
      return rows.filter(
        (r) =>
          r.entity.kind === "organization" ||
          r.entity.kind === "team" ||
          r.entity.kind === "faction" ||
          r.entity.kind === "clan",
      );
    }
    return rows.filter(
      (r) =>
        r.entity.kind !== "character" &&
        r.entity.kind !== "organization" &&
        r.entity.kind !== "team" &&
        r.entity.kind !== "faction" &&
        r.entity.kind !== "clan",
    );
  }, [rows, kindFilter]);

  const metrics = useMemo(() => {
    const total = scopedRows.length;
    const portrait = scopedRows.filter((r) => r.hasPortrait).length;
    const description = scopedRows.filter((r) => r.hasDescription).length;
    const story = scopedRows.filter((r) => r.hasStory).length;
    const status = scopedRows.filter((r) => r.hasStatus).length;
    const abilities = scopedRows.filter((r) => r.hasAbilities).length;
    const locked = scopedRows.filter((r) => r.locks.length > 0).length;
    return { total, portrait, description, story, status, abilities, locked };
  }, [scopedRows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedRows.filter((r) => {
      if (filter === "no-portrait" && r.hasPortrait) return false;
      if (filter === "no-description" && r.hasDescription) return false;
      if (filter === "no-story" && r.hasStory) return false;
      if (filter === "no-status" && r.hasStatus) return false;
      if (filter === "no-abilities" && r.hasAbilities) return false;
      if (filter === "locked" && r.locks.length === 0) return false;
      if (q) {
        const match =
          r.entity.name.toLowerCase().includes(q) ||
          (r.entity.status ?? "").toLowerCase().includes(q) ||
          (r.entity.kind ?? "").toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [scopedRows, filter, search]);

  const toggleId = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllFiltered = () => {
    const visibleIds = filtered.map((r) => r.entity.id);
    const allChecked = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));
    setSelected((prev) => {
      const next = new Set(prev);
      if (allChecked) {
        visibleIds.forEach((id) => next.delete(id));
      } else {
        visibleIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const handleBulkStatus = async () => {
    if (!isStaff || applying || selected.size === 0) return;
    const targets = rows.filter((r) => selected.has(r.entity.id));
    const unlockedIds = targets.filter((r) => !r.statusLocked).map((r) => r.entity.id);
    const skippedLocked = targets.length - unlockedIds.length;

    if (unlockedIds.length === 0) {
      toast.warning(`Skipped ${skippedLocked} record(s) because status is locked.`);
      return;
    }

    setApplying(true);
    try {
      const chunkSize = 80;
      for (let i = 0; i < unlockedIds.length; i += chunkSize) {
        const chunk = unlockedIds.slice(i, i + chunkSize);
        const { error } = await supabase
          .from("entities")
          .update({ status: bulkStatus })
          .in("id", chunk);
        if (error) throw error;
      }
      setSelected(new Set());
      await onChanged();
      toast.success(
        `Updated ${unlockedIds.length} record(s) to "${bulkStatus}"` +
          (skippedLocked > 0 ? ` (${skippedLocked} skipped due to locked status).` : "."),
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Bulk status update failed.");
    } finally {
      setApplying(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      "ID",
      "Name",
      "Kind",
      "Status",
      "Has Portrait",
      "Has Description",
      "Has Story Dossier",
      "Abilities Count",
      "Locked Fields",
    ];
    const lines = [
      header.map(csvCell).join(","),
      ...filtered.map((r) =>
        [
          r.entity.id,
          r.entity.name,
          r.entity.kind,
          r.entity.status ?? "",
          r.hasPortrait ? "Yes" : "No",
          r.hasDescription ? "Yes" : "No",
          r.hasStory ? "Yes" : "No",
          r.entity.abilities?.length ?? 0,
          r.locks.join(" | "),
        ]
          .map(csvCell)
          .join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `scu-archive-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} row(s) to CSV.`);
  };

  const visibleCount = filtered.slice(0, 120);
  const allVisibleSelected =
    filtered.length > 0 && filtered.every((r) => selected.has(r.entity.id));

  return (
    <section
      aria-label="Archive coverage audit and bulk editing"
      className="grid gap-4 rounded-xl border border-border/70 bg-muted/20 p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            <h3 className="font-display text-base">Archive Coverage Audit</h3>
            <Badge variant="outline">{metrics.total} records</Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Spot missing portraits, descriptions, stories, or statuses. Bulk status edits always
            skip records with locked status fields.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
        >
          <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          Export CSV ({filtered.length})
        </Button>
      </div>

      {/* Coverage KPIs */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {[
          {
            label: "Portraits",
            val: metrics.portrait,
            desc: `${pct(metrics.portrait, metrics.total)}%`,
          },
          {
            label: "Descriptions",
            val: metrics.description,
            desc: descQuery.isLoading ? "Checking…" : `${pct(metrics.description, metrics.total)}%`,
          },
          {
            label: "Story Dossiers",
            val: metrics.story,
            desc: `${pct(metrics.story, metrics.total)}%`,
          },
          {
            label: "Abilities",
            val: metrics.abilities,
            desc: `${pct(metrics.abilities, metrics.total)}%`,
          },
          {
            label: "Locked Fields",
            val: metrics.locked,
            desc: `${pct(metrics.locked, metrics.total)}%`,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-lg border border-border/60 bg-background/70 p-2.5"
          >
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              {kpi.label}
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="font-mono text-sm font-semibold tabular-nums">
                {kpi.val}/{metrics.total}
              </span>
              <span className="text-xs text-muted-foreground">{kpi.desc}</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${pct(kpi.val, metrics.total)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Filters & Search */}
      <div className="grid gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[14rem] flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter audit rows…"
              aria-label="Filter archive audit rows"
              className="h-8 pl-8 text-xs"
            />
          </div>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Record kind">
            {(
              [
                ["character", "Characters"],
                ["organization", "Groups"],
                ["other", "Other"],
                ["all", "All kinds"],
              ] as const
            ).map(([k, lbl]) => (
              <Button
                key={k}
                type="button"
                size="sm"
                variant={kindFilter === k ? "default" : "outline"}
                className="h-8 px-2.5 text-xs"
                onClick={() => {
                  setKindFilter(k);
                  setSelected(new Set());
                }}
              >
                {lbl}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Audit issue filter">
          {FILTER_LABELS.map((f) => (
            <Button
              key={f.id}
              type="button"
              size="sm"
              variant={filter === f.id ? "secondary" : "outline"}
              className="h-7 px-2.5 text-xs"
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Staff Bulk Status Bar */}
      {isStaff && selected.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/40 bg-primary/5 px-3 py-2 text-xs">
          <span className="font-medium">{selected.size} selected</span>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Bulk status value"
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value as (typeof STATUS_OPTIONS)[number])}
              className="h-8 rounded-md border border-input bg-background px-2 text-xs"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <Button size="sm" onClick={() => void handleBulkStatus()} disabled={applying}>
              {applying ? "Updating…" : "Set status (skip locked)"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Results table */}
      <div className="max-h-96 overflow-auto rounded-lg border border-border/60 bg-background/60">
        <table className="w-full min-w-[600px] border-collapse text-left text-xs">
          <thead className="sticky top-0 z-10 bg-muted/90 backdrop-blur">
            <tr className="border-b border-border/70">
              {isStaff && (
                <th className="w-9 px-2.5 py-2">
                  <input
                    type="checkbox"
                    aria-label="Select all filtered records"
                    checked={allVisibleSelected}
                    onChange={toggleAllFiltered}
                    className="h-3.5 w-3.5 rounded border-input accent-primary"
                  />
                </th>
              )}
              <th className="px-2.5 py-2 font-medium">Name</th>
              <th className="px-2.5 py-2 font-medium">Status</th>
              <th className="px-2.5 py-2 font-medium">Coverage</th>
              <th className="px-2.5 py-2 font-medium">Locks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {visibleCount.length === 0 ? (
              <tr>
                <td
                  colSpan={isStaff ? 5 : 4}
                  className="px-3 py-6 text-center text-muted-foreground"
                >
                  No records match this audit filter.
                </td>
              </tr>
            ) : (
              visibleCount.map((r) => (
                <tr key={r.entity.id} className="hover:bg-muted/30">
                  {isStaff && (
                    <td className="px-2.5 py-2">
                      <input
                        type="checkbox"
                        aria-label={`Select ${r.entity.name}`}
                        checked={selected.has(r.entity.id)}
                        onChange={() => toggleId(r.entity.id)}
                        className="h-3.5 w-3.5 rounded border-input accent-primary"
                      />
                    </td>
                  )}
                  <td className="px-2.5 py-2 font-medium">
                    {r.entity.name}
                    <span className="ml-1.5 text-[10px] uppercase text-muted-foreground">
                      {r.entity.kind}
                    </span>
                  </td>
                  <td className="px-2.5 py-2">
                    {r.hasStatus ? (
                      <Badge variant="outline" className="text-[10px]">
                        {r.entity.status}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-2.5 py-2">
                    <div className="flex flex-wrap gap-1">
                      <Badge
                        variant={r.hasPortrait ? "secondary" : "destructive"}
                        className="text-[10px]"
                      >
                        Art
                      </Badge>
                      <Badge
                        variant={r.hasDescription ? "secondary" : "outline"}
                        className="text-[10px]"
                      >
                        Bio
                      </Badge>
                      <Badge variant={r.hasStory ? "secondary" : "outline"} className="text-[10px]">
                        Story
                      </Badge>
                      {r.entity.kind === "character" && (
                        <Badge
                          variant={r.hasAbilities ? "secondary" : "outline"}
                          className="text-[10px]"
                        >
                          Powers ({r.entity.abilities?.length ?? 0})
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td className="px-2.5 py-2">
                    {r.locks.length > 0 ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-amber-400">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        {r.locks.join(", ")}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">None</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {filtered.length > visibleCount.length && (
        <p className="text-xs text-muted-foreground">
          Showing first {visibleCount.length} of {filtered.length} matching records. Narrow your
          filter or export CSV for the full list.
        </p>
      )}
    </section>
  );
}
