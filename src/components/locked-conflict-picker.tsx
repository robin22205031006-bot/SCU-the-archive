import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  resolveLockedConflict,
  type ConflictField,
  type ConflictResolution,
  type LockedConflictItem,
} from "@/lib/resolve-lock-conflict";

const PAGE = 20;
const KEPT_STORAGE_KEY = "scu-kept-lock-conflicts-v1";

function loadKept(): Set<string> {
  try {
    const raw = typeof sessionStorage === "undefined" ? null : sessionStorage.getItem(KEPT_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x): x is string => typeof x === "string")) : new Set();
  } catch {
    return new Set();
  }
}

function saveKept(next: Set<string>) {
  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(KEPT_STORAGE_KEY, JSON.stringify([...next]));
    }
  } catch {
    // Ignore storage errors
  }
}

const FIELDS: Array<{ id: ConflictField | "all" | "differs"; label: string }> = [
  { id: "all", label: "All" },
  { id: "differs", label: "Styles differ" },
  { id: "title", label: "Title" },
  { id: "status", label: "Status" },
  { id: "real name", label: "Real name" },
  { id: "bloodline", label: "Bloodline" },
  { id: "abilities", label: "Abilities" },
];

export interface LockedConflictPickerProps {
  conflicts: readonly LockedConflictItem[];
  onResolved: () => Promise<void>;
}

/**
 * Mobile-friendly side-by-side picker for staff-locked archive fields that
 * disagree with Codex canon. Staff locks always keep winning unless someone
 * explicitly picks "Use canon" or "Unlock".
 */
export function LockedConflictPicker({ conflicts, onResolved }: LockedConflictPickerProps) {
  const [filter, setFilter] = useState<ConflictField | "all" | "differs">("all");
  const [search, setSearch] = useState("");
  const [hideKept, setHideKept] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [kept, setKept] = useState<Set<string>>(() => loadKept());

  const sig = (item: LockedConflictItem) =>
    `${item.id}|${item.archiveValue}|${item.canonValue}`;

  const counts = useMemo(() => {
    const out: Record<string, number> = {
      all: conflicts.length,
      differs: conflicts.filter((c) => c.stylesDiffer).length,
    };
    for (const c of conflicts) out[c.field] = (out[c.field] ?? 0) + 1;
    return out;
  }, [conflicts]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return conflicts.filter((c) => {
      if (filter === "differs" && !c.stylesDiffer) return false;
      if (filter !== "all" && filter !== "differs" && c.field !== filter) return false;
      if (hideKept && kept.has(sig(c))) return false;
      if (
        needle &&
        !c.entityName.toLowerCase().includes(needle) &&
        !c.field.toLowerCase().includes(needle) &&
        !c.archiveValue.toLowerCase().includes(needle) &&
        !c.canonValue.toLowerCase().includes(needle)
      ) {
        return false;
      }
      return true;
    });
  }, [conflicts, filter, search, hideKept, kept]);

  const markKept = (item: LockedConflictItem, keep: boolean) => {
    const next = new Set(kept);
    const s = sig(item);
    if (keep) next.add(s);
    else next.delete(s);
    setKept(next);
    saveKept(next);
    toast.success(
      keep
        ? `Kept locked archive ${item.field} for ${item.entityName}.`
        : `Marked ${item.entityName}'s ${item.field} as needing review.`,
    );
  };

  const apply = async (item: LockedConflictItem, action: ConflictResolution) => {
    if (busyId) return;
    setBusyId(item.id);
    try {
      const msg = await resolveLockedConflict(item, action);
      // Clear any previous "kept" mark if the conflict was changed.
      const s = sig(item);
      if (kept.has(s)) {
        const next = new Set(kept);
        next.delete(s);
        setKept(next);
        saveKept(next);
      }
      await onResolved();
      toast.success(msg);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update that field.");
    } finally {
      setBusyId(null);
    }
  };

  if (!conflicts.length) {
    return (
      <section id="locked-conflicts" className="rounded-xl border border-border/60 p-4 text-sm">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-base">Locked-field conflict picker</h3>
          <Badge variant="default">0 conflicts</Badge>
        </div>
        <p className="mt-1 text-muted-foreground">
          Every staff-locked character field currently agrees with Codex canon.
        </p>
      </section>
    );
  }

  return (
    <section id="locked-conflicts" className="grid min-w-0 gap-3 text-sm scroll-mt-20">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-display text-base">Locked-field conflict picker</h3>
        <Badge variant="secondary">{conflicts.length} locked</Badge>
        {counts["differs"] > 0 && (
          <Badge variant="outline">{counts["differs"]} differ across styles</Badge>
        )}
      </div>
      <p className="max-w-prose text-muted-foreground">
        Staff locks keep winning by default. Pick <strong>Keep archive</strong> to leave a lock as
        is, <strong>Use canon</strong> to write the Codex value into the archive card, or{" "}
        <strong>Unlock</strong> to let canon merge automatically.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <Input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setLimit(PAGE);
          }}
          placeholder="Search character or value"
          aria-label="Search locked conflicts"
          className="max-w-xs"
        />
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <Switch checked={hideKept} onCheckedChange={(v) => setHideKept(v)} />
          Hide kept
        </label>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" role="group" aria-label="Conflict field filter">
        {FIELDS.filter((f) => f.id === "all" || (counts[f.id] ?? 0) > 0).map((f) => (
          <Button
            key={f.id}
            size="sm"
            variant={filter === f.id ? "default" : "outline"}
            className="shrink-0"
            onClick={() => {
              setFilter(f.id);
              setLimit(PAGE);
            }}
          >
            {f.label} ({counts[f.id] ?? 0})
          </Button>
        ))}
      </div>

      {!filtered.length ? (
        <p className="text-muted-foreground">No locked conflicts match that filter.</p>
      ) : (
        <ul className="grid gap-3">
          {filtered.slice(0, limit).map((item) => {
            const isKept = kept.has(sig(item));
            const isBusy = busyId === item.id;
            return (
              <li
                key={item.id}
                className="min-w-0 rounded-xl border border-border/70 bg-background/60 p-3 grid gap-2.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{item.entityName}</span>
                  <Badge variant="outline" className="capitalize">
                    {item.field}
                  </Badge>
                  {item.stylesDiffer && (
                    <Badge variant="secondary">Differs across styles</Badge>
                  )}
                  {isKept && <Badge variant="default">Kept</Badge>}
                </div>

                {item.stylesDiffer && (
                  <p className="text-xs text-muted-foreground">
                    Codex shows its canon here while Classic, Nexus, Manga, and Minimal show the
                    locked archive value.
                  </p>
                )}

                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="min-w-0 rounded-lg border border-border/60 bg-muted/20 p-2.5">
                    <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Archive (locked)
                    </div>
                    <p className="mt-1 break-words text-xs leading-relaxed">
                      {item.archiveValue}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-lg border border-primary/30 bg-primary/5 p-2.5">
                    <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Codex canon
                    </div>
                    <p className="mt-1 break-words text-xs leading-relaxed">{item.canonValue}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {isKept ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!!busyId}
                      onClick={() => markKept(item, false)}
                    >
                      Undo keep
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!!busyId}
                      onClick={() => markKept(item, true)}
                    >
                      Keep archive
                    </Button>
                  )}

                  {item.field === "abilities" ? (
                    <>
                      <Button
                        size="sm"
                        disabled={!!busyId}
                        onClick={() => void apply(item, "use-canon")}
                      >
                        {isBusy ? "Saving…" : "Canon first + extras"}
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={!!busyId}
                        onClick={() => void apply(item, "use-canon-exact")}
                      >
                        Exact canon
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      disabled={!!busyId}
                      onClick={() => void apply(item, "use-canon")}
                    >
                      {isBusy ? "Saving…" : "Use canon"}
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={!!busyId}
                    onClick={() => void apply(item, "unlock")}
                  >
                    {item.lockKey === "stats" ? "Unlock stats" : `Unlock ${item.lockKey}`}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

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
  );
}
