import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { GitBranch, Users, X } from "lucide-react";
import { toast } from "sonner";
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog";
import { supabase } from "@/integrations/supabase/client";
import {
  childEntitiesQuery,
  describeEntityRelation,
  ENTITY_RELATION_OPTIONS,
  entityByIdQuery,
  entityRelationsQuery,
  type EntityRelation,
  ENTITY_SUMMARY_COLUMNS,
  withEntitySummaryDefaults,
  type Entity,
} from "@/lib/entities";
import { invalidateArchive } from "@/lib/archive-sync";
import { isCodexRelation } from "@/lib/codex-canon";
import { broadcastSync } from "@/lib/realtime-sync";
import { sfx } from "@/lib/scu-audio";
import { GroupGenreEmblem } from "@/components/group-emblem";

function useRelatedEntities(rels: EntityRelation[] | undefined, selfId: string) {
  const ids = useMemo(
    () =>
      [
        ...new Set(
          (rels ?? []).map((r) => (r.source_id === selfId ? r.target_id : r.source_id)),
        ),
      ].sort(),
    [rels, selfId],
  );
  return useQuery({
    queryKey: ["rel-targets", ids.join(",")],
    enabled: ids.length > 0,
    staleTime: 60_000,
    queryFn: async () => {
      // Summary columns skip heavy fields (description, sketches) these lists never show.
      const { data, error } = await supabase
        .from("entities")
        .select(ENTITY_SUMMARY_COLUMNS)
        .in("id", ids);
      if (error) throw error;
      return ((data ?? []) as Partial<Entity>[]).map(withEntitySummaryDefaults);
    },
  });
}

/** Dossier panel: typed directional relationships grouped by tag, with quick links. */
export function CharacterRelationships({
  entity,
  isAdmin,
  onOpen,
}: {
  entity: Entity;
  isAdmin: boolean;
  onOpen: (e: Entity) => void;
}) {
  const qc = useQueryClient();
  const { data: allRels } = useQuery(entityRelationsQuery);
  const rels = useMemo(
    () => (allRels ?? []).filter((r) => r.source_id === entity.id || r.target_id === entity.id),
    [allRels, entity.id],
  );
  const { data: targets } = useRelatedEntities(rels, entity.id);
  const [deletingRel, setDeletingRel] = useState<{
    rel: EntityRelation;
    otherName: string;
  } | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const rows = useMemo(() => {
    const byId = new Map((targets ?? []).map((t) => [t.id, t]));
    return rels
      .map((r) => {
        const meta = describeEntityRelation(r, entity.id);
        const other = byId.get(meta.otherId);
        return other ? { rel: r, other, meta } : null;
      })
      .filter(
        (
          x,
        ): x is {
          rel: EntityRelation;
          other: Entity;
          meta: ReturnType<typeof describeEntityRelation>;
        } => !!x,
      );
  }, [rels, targets, entity.id]);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof rows>();
    for (const r of rows) {
      const k = r.meta.groupLabel;
      map.set(k, [...(map.get(k) ?? []), r]);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [rows]);

  const remove = async () => {
    if (!isAdmin || !deletingRel || deletingBusy) return;
    if (isCodexRelation(deletingRel.rel)) {
      toast.info("This tie comes from the Codex canon, so it is read-only here.");
      setDeletingRel(null);
      return;
    }
    setDeletingBusy(true);
    try {
      const { error } = await supabase
        .from("entity_relations")
        .delete()
        .eq("id", deletingRel.rel.id);
      if (error) toast.error(error.message);
      else {
        sfx.remove();
        toast.success("Relationship removed");
        setDeletingRel(null);
        await invalidateArchive(qc);
        broadcastSync("entities");
      }
    } finally {
      setDeletingBusy(false);
    }
  };

  if (!rels?.length) return null;

  return (
    <div className="grid gap-3">
      <h4 className="flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-muted-foreground">
        <Users className="h-3.5 w-3.5" /> Relationships &amp; lineage
      </h4>
      {grouped.map(([label, items]) => (
        <div key={label}>
          <p className="mb-1 text-[10px] uppercase tracking-widest text-accent">{label}</p>
          <div className="grid gap-1.5">
            {items.map(({ rel, other, meta }) => (
              <div
                key={rel.id}
                className="flex items-center gap-3 rounded-xl bg-secondary/40 px-3 py-2"
              >
                <button
                  onClick={() => onOpen(other)}
                  className="min-w-0 flex-1 text-left hover:text-accent"
                >
                  <span className="block truncate font-medium">{other.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {[meta.detailLabel, other.kind, other.status].filter(Boolean).join(" · ")}
                  </span>
                </button>
                {isAdmin && !isCodexRelation(rel) && (
                  <button
                    aria-label={`Remove relationship with ${other.name}`}
                    onClick={() => setDeletingRel({ rel, otherName: other.name })}
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
      <DeleteConfirmDialog
        open={!!deletingRel}
        onOpenChange={(open) => {
          if (!open) setDeletingRel(null);
        }}
        title={`Remove relationship with ${deletingRel?.otherName ?? "character"}?`}
        description="This permanently removes this relationship link from the dossier."
        confirmLabel="Remove"
        busyLabel="Removing…"
        busy={deletingBusy}
        onConfirm={remove}
      />
    </div>
  );
}

/** Dossier panel: parent org + branch sub-organizations. */
export function OrgHierarchy({ entity, onOpen }: { entity: Entity; onOpen: (e: Entity) => void }) {
  const { data: parent } = useQuery({
    ...entityByIdQuery(entity.parent_id ?? ""),
    enabled: !!entity.parent_id,
  });
  const { data: children } = useQuery(childEntitiesQuery(entity.id));

  if (!entity.parent_id && !children?.length) return null;

  return (
    <div className="grid gap-3">
      <h4 className="flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-muted-foreground">
        <GitBranch className="h-3.5 w-3.5" /> Organizational hierarchy
      </h4>
      {parent && (
        <div>
          <p className="mb-1 text-[10px] uppercase tracking-widest text-muted-foreground">
            Parent organization
          </p>
          <button
            onClick={() => onOpen(parent)}
            className="flex w-full items-center gap-2.5 rounded-xl bg-secondary/40 px-3 py-2 text-left hover:text-accent"
          >
            <GroupGenreEmblem entity={parent} variant="seal" size="sm" showLabel={false} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{parent.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{parent.kind}</span>
            </span>
          </button>
        </div>
      )}
      {(children?.length ?? 0) > 0 && (
        <div>
          <p className="mb-1 text-[10px] uppercase tracking-widest text-muted-foreground">
            Sub-branches ({children!.length})
          </p>
          <div className="grid gap-1.5">
            {children!.map((c) => (
              <button
                key={c.id}
                onClick={() => onOpen(c)}
                className="flex items-center gap-2.5 rounded-xl bg-secondary/40 px-3 py-2 text-left hover:text-accent"
              >
                <GroupGenreEmblem entity={c} variant="seal" size="sm" showLabel={false} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{c.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {[c.kind, c.status].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export { ENTITY_RELATION_OPTIONS };
