import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { entitiesQuery, type Entity, type EntityMembership } from "@/lib/entities";
import { PanelSkeleton } from "@/components/route-skeleton";
import { useIsManga } from "@/hooks/use-ui-mode";
import { useAppMotion } from "@/hooks/use-app-motion";
import {
  curvedConstellationPath,
  generateConstellationStars,
  shouldAnimateConstellationEdge,
} from "@/lib/constellation-style";
import {
  GraphFullViewButton,
  GraphFullViewModal,
  useGraphFullView,
} from "@/components/graph-full-view";

const ALL_KINDS: Entity["kind"][] = ["character", "organization", "clan", "bloodline", "faction"];

const KIND_COLOR: Record<Entity["kind"], string> = {
  character: "var(--accent)",
  organization: "#7dd3fc",
  clan: "#86efac",
  bloodline: "#c4b5fd",
  faction: "#fbbf24",
};
const KIND_LABEL: Record<Entity["kind"], string> = {
  character: "Character",
  organization: "Organization",
  clan: "Clan",
  bloodline: "Bloodline",
  faction: "Faction",
};

const W = 1000;
const H = 640;

const KIND_ORDER: Entity["kind"][] = ["character", "organization", "clan", "bloodline", "faction"];

/** Sector layout: each entity kind gets its own wedge, nodes spiral outward by degree. */
function layoutPositions(nodes: Entity[]) {
  const cx = W / 2;
  const cy = H / 2;
  const maxR = Math.min(W, H) / 2 - 70;
  const byKind = new Map<Entity["kind"], Entity[]>();
  for (const e of nodes) {
    const arr = byKind.get(e.kind) ?? [];
    arr.push(e);
    byKind.set(e.kind, arr);
  }
  const kindsPresent = KIND_ORDER.filter((k) => byKind.has(k));
  const pos = new Map<string, { x: number; y: number }>();
  kindsPresent.forEach((k, ki) => {
    const list = [...(byKind.get(k) ?? [])].sort((a, b) =>
      (a.name ?? "").localeCompare(b.name ?? ""),
    );
    const sector = (Math.PI * 2) / kindsPresent.length;
    const start = -Math.PI / 2 + ki * sector;
    list.forEach((e, i) => {
      const t = list.length === 1 ? 0.5 : (i + 0.5) / list.length;
      const angle = start + t * sector * 0.92;
      const r = 36 + Math.sqrt(i + 1) * (maxR / Math.sqrt(Math.max(list.length, 4)));
      pos.set(e.id, { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r * 0.85 });
    });
  });
  return pos;
}

export function RelationshipGraph() {
  const isManga = useIsManga();
  const { motionActive } = useAppMotion();
  const nav = useNavigate();
  const stars = useMemo(() => generateConstellationStars(W, H, 54, 2026), []);
  const [kinds, setKinds] = useState<Set<Entity["kind"]>>(new Set(ALL_KINDS));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [zoom, setZoom] = useState(1);
  const { isFull, openFull, closeFull } = useGraphFullView();

  const { data: entities, isLoading } = useQuery({
    ...entitiesQuery(ALL_KINDS),
    staleTime: 60_000,
  });
  const { data: memberships } = useQuery({
    queryKey: ["graph-memberships"],
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("entity_memberships").select("*");
      if (error) {
        if (/entity_memberships|schema cache|does not exist/i.test(error.message))
          return [] as EntityMembership[];
        throw error;
      }
      return data;
    },
  });

  const nodes = useMemo(() => (entities ?? []).filter((e) => kinds.has(e.kind)), [entities, kinds]);
  const nodeIds = useMemo(() => new Set(nodes.map((n) => n.id)), [nodes]);
  const positions = useMemo(() => layoutPositions(nodes), [nodes]);

  const edges = useMemo(
    () => (memberships ?? []).filter((m) => nodeIds.has(m.character_id) && nodeIds.has(m.group_id)),
    [memberships, nodeIds],
  );

  // Ego network of the selected node.
  const ego = useMemo(() => {
    if (!selectedId) return null;
    const linked = new Set<string>([selectedId]);
    const rels: { membership: EntityMembership; other: Entity }[] = [];
    const byId = new Map(nodes.map((n) => [n.id, n]));
    for (const m of edges) {
      const otherId =
        m.character_id === selectedId
          ? m.group_id
          : m.group_id === selectedId
            ? m.character_id
            : null;
      if (otherId && byId.has(otherId)) {
        linked.add(otherId);
        rels.push({ membership: m, other: byId.get(otherId)! });
      }
    }
    return { linked, rels };
  }, [selectedId, edges, nodes]);

  const selected = nodes.find((n) => n.id === selectedId) ?? null;
  const searching = q.trim().length > 0;
  const matches = (e: Entity) =>
    !searching ||
    [e.name, e.alias, e.role, e.category].some((v) =>
      v?.toLowerCase().includes(q.trim().toLowerCase()),
    );

  const dimmed = (id: string) => (selectedId ? !ego?.linked.has(id) : false);
  const edgeActive = (m: EntityMembership) =>
    !selectedId || m.character_id === selectedId || m.group_id === selectedId;

  const degree = useMemo(() => {
    const d = new Map<string, number>();
    for (const m of edges) {
      d.set(m.character_id, (d.get(m.character_id) ?? 0) + 1);
      d.set(m.group_id, (d.get(m.group_id) ?? 0) + 1);
    }
    return d;
  }, [edges]);

  const toggleKind = (k: Entity["kind"]) =>
    setKinds((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  const openEntity = (e: Entity) =>
    nav({
      to: e.kind === "character" ? "/characters" : "/orgs",
      search: { q: e.name, open: e.id },
    });

  return (
    <div className="grid gap-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Highlight by name…"
          className={
            isManga
              ? "h-9 w-56 rounded-none border-2 border-foreground bg-card font-mono text-xs"
              : "glass h-9 w-56 rounded-full"
          }
        />
        {ALL_KINDS.map((k) => (
          <button
            key={k}
            onClick={() => toggleKind(k)}
            className={
              isManga
                ? `border-2 border-foreground px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition ${
                    kinds.has(k)
                      ? "bg-foreground text-background"
                      : "bg-card text-muted-foreground opacity-60 hover:opacity-100"
                  }`
                : `rounded-full px-3 py-1 text-xs capitalize transition-opacity ${
                    kinds.has(k)
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground opacity-50"
                  }`
            }
          >
            {KIND_LABEL[k]}s
          </button>
        ))}
        <GraphFullViewButton onClick={openFull} label="Full view" className="ml-auto" />
      </div>

      <div className="relative">
        {isLoading ? (
          <PanelSkeleton className="h-[70vh]" />
        ) : (
          <div
            className={
              isManga
                ? "manga-halftone overflow-hidden border-[3px] border-foreground bg-card shadow-[5px_5px_0_currentColor]"
                : "glass overflow-hidden rounded-2xl"
            }
          >
            <svg
              viewBox={`${W / 2 - W / (2 * zoom)} ${H / 2 - H / (2 * zoom)} ${W / zoom} ${H / zoom}`}
              className={isFull ? "block h-full w-full" : "block h-[70vh] w-full"}
              role="img"
              aria-label="Entity relationship graph"
            >
              {/* Constellation starfield backdrop (hidden in Manga for pure ink plate) */}
              {!isManga && (
                <g aria-hidden="true" className="pointer-events-none">
                  {stars.map((st, idx) => (
                    <circle
                      key={idx}
                      cx={st.x}
                      cy={st.y}
                      r={st.r}
                      fill="currentColor"
                      opacity={st.opacity * 0.45}
                    />
                  ))}
                </g>
              )}
              {/* Edges */}
              {edges.map((m) => {
                const a = positions.get(m.character_id);
                const b = positions.get(m.group_id);
                if (!a || !b) return null;
                const active = edgeActive(m);
                const hot = Boolean(
                  selectedId && (m.character_id === selectedId || m.group_id === selectedId),
                );
                const flowing = shouldAnimateConstellationEdge({
                  motionActive,
                  isManga,
                  active,
                  hot,
                  totalEdges: edges.length,
                });
                const d = isManga
                  ? `M${a.x},${a.y} L${b.x},${b.y}`
                  : curvedConstellationPath(a.x, a.y, b.x, b.y, 0.12);
                return (
                  <g key={m.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke={
                        isManga
                          ? hot
                            ? "#b91c1c"
                            : "var(--foreground)"
                          : hot
                            ? "var(--accent)"
                            : "var(--muted-foreground)"
                      }
                      strokeOpacity={active ? (hot ? 0.9 : isManga ? 0.45 : 0.36) : 0.08}
                      strokeWidth={hot ? 2 : isManga ? 1.1 : 0.9}
                      strokeDasharray={isManga && !hot ? "3 3" : undefined}
                      className="transition-[stroke,stroke-opacity,stroke-width] duration-300"
                    />
                    {flowing && (
                      <path
                        d={d}
                        fill="none"
                        stroke={
                          hot
                            ? "var(--accent)"
                            : KIND_COLOR[
                                nodes.find((n) => n.id === m.group_id)?.kind ?? "organization"
                              ]
                        }
                        strokeOpacity={hot ? 0.95 : 0.42}
                        strokeWidth={hot ? 2 : 1.1}
                        className="nx-lin-flow pointer-events-none"
                      />
                    )}
                  </g>
                );
              })}
              {/* Nodes */}
              {nodes.map((e) => {
                const p = positions.get(e.id);
                if (!p) return null;
                const isSel = e.id === selectedId;
                const hide = dimmed(e.id) || (searching && !matches(e));
                const r = 7 + Math.min(8, (degree.get(e.id) ?? 0) * 1.5);
                return (
                  <g
                    key={e.id}
                    onClick={() => setSelectedId(isSel ? null : e.id)}
                    className="cursor-pointer"
                    style={{ opacity: hide ? 0.15 : 1, transition: "opacity .25s" }}
                  >
                    {isManga ? (
                      <>
                        {isSel && (
                          <rect
                            x={p.x - r - 4}
                            y={p.y - r - 4}
                            width={(r + 4) * 2}
                            height={(r + 4) * 2}
                            fill="none"
                            stroke="#b91c1c"
                            strokeWidth={2}
                          />
                        )}
                        <rect
                          x={p.x - r + 2.5}
                          y={p.y - r + 2.5}
                          width={r * 2}
                          height={r * 2}
                          fill="var(--foreground)"
                          opacity={0.75}
                        />
                        <rect
                          x={p.x - r}
                          y={p.y - r}
                          width={r * 2}
                          height={r * 2}
                          fill={
                            isSel
                              ? "#b91c1c"
                              : e.kind === "character"
                                ? "var(--card)"
                                : "var(--foreground)"
                          }
                          stroke="var(--foreground)"
                          strokeWidth={1.8}
                        />
                      </>
                    ) : (
                      <>
                        {isSel && (
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r={r + 7}
                            fill="none"
                            stroke="var(--accent)"
                            strokeOpacity={0.5}
                            strokeWidth={1}
                          />
                        )}
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={r}
                          fill={KIND_COLOR[e.kind]}
                          fillOpacity={isSel ? 1 : 0.85}
                          stroke="var(--background)"
                          strokeWidth={1.5}
                          style={{ transition: "r .2s" }}
                        />
                      </>
                    )}
                    <text
                      x={p.x}
                      y={p.y + r + 11}
                      textAnchor="middle"
                      fontSize={9}
                      fontWeight={isManga ? 700 : 400}
                      fill={isManga ? "var(--foreground)" : "var(--muted-foreground)"}
                      style={{
                        pointerEvents: "none",
                        paintOrder: "stroke",
                        stroke: isManga ? "var(--card)" : "var(--background)",
                        strokeWidth: 3,
                      }}
                    >
                      {isFull || isSel || zoom >= 1.35 || (e.name ?? "").length <= 22
                        ? (e.name ?? "")
                        : `${(e.name ?? "").slice(0, 21)}…`}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        {/* zoom controls */}
        <div className="absolute bottom-3 right-3 z-10 flex gap-1.5">
          <button
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.2).toFixed(2)))}
            className={
              isManga
                ? "grid h-8 w-8 place-items-center border-2 border-foreground bg-card font-mono text-sm font-bold text-foreground hover:bg-foreground hover:text-background"
                : "grid h-8 w-8 place-items-center rounded-full bg-secondary/90 text-sm font-bold hover:text-foreground"
            }
          >
            −
          </button>
          <button
            aria-label="Reset zoom"
            onClick={() => setZoom(1)}
            className={
              isManga
                ? "grid h-8 w-8 place-items-center border-2 border-foreground bg-card font-mono text-[10px] font-bold text-foreground hover:bg-foreground hover:text-background"
                : "grid h-8 w-8 place-items-center rounded-full bg-secondary/90 text-[10px] font-bold hover:text-foreground"
            }
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(3, +(z + 0.2).toFixed(2)))}
            className={
              isManga
                ? "grid h-8 w-8 place-items-center border-2 border-foreground bg-card font-mono text-sm font-bold text-foreground hover:bg-foreground hover:text-background"
                : "grid h-8 w-8 place-items-center rounded-full bg-secondary/90 text-sm font-bold hover:text-foreground"
            }
          >
            +
          </button>
        </div>

        {/* Selection panel */}
        {selected && (
          <div
            className={
              isManga
                ? "absolute right-3 top-3 w-64 border-[3px] border-foreground bg-card p-4 text-sm shadow-[4px_4px_0_currentColor]"
                : "glass morph-in absolute right-3 top-3 w-64 rounded-2xl p-4 text-sm"
            }
          >
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              {KIND_LABEL[selected.kind]}
            </p>
            <h3 className="mt-1 font-display text-2xl">{selected.name}</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {[selected.status, selected.category, selected.role].filter(Boolean).join(" · ")}
            </p>
            {ego && ego.rels.length > 0 && (
              <div className="mt-3 grid gap-1 border-t border-border pt-3">
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                  Connections ({ego.rels.length})
                </p>
                {ego.rels.slice(0, 12).map(({ membership: m, other }) => (
                  <button
                    key={m.id}
                    onClick={() => setSelectedId(other.id)}
                    className={`flex items-center justify-between gap-2 px-2 py-1 text-left text-xs ${
                      isManga
                        ? "border border-foreground/20 hover:bg-foreground hover:text-background"
                        : "rounded-lg hover:bg-secondary/60"
                    }`}
                  >
                    <span className="truncate">{other.name}</span>
                    <span className="shrink-0 text-[10px] uppercase text-muted-foreground">
                      {m.status}
                    </span>
                  </button>
                ))}
                {ego.rels.length > 12 && (
                  <p className="px-2 text-[10px] text-muted-foreground">
                    +{ego.rels.length - 12} more
                  </p>
                )}
              </div>
            )}
            <div className="mt-3 flex gap-2">
              <Button size="sm" className="flex-1" onClick={() => openEntity(selected)}>
                <Maximize2 className="h-3.5 w-3.5" /> Open dossier
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => nav({ to: "/reader", search: { e: selected.id } })}
                aria-label="Reader mode"
              >
                <BookOpen className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        {nodes.length} nodes · {edges.length} links — click a node to isolate its relationships.
      </p>

      <GraphFullViewModal
        open={isFull}
        onClose={closeFull}
        title="Relationship graph"
        subtitle={`${nodes.length} nodes · ${edges.length} links · Full names shown`}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Highlight by name…"
              className={
                isManga
                  ? "h-9 w-56 rounded-none border-2 border-foreground bg-card font-mono text-xs"
                  : "glass h-9 w-56 rounded-full"
              }
            />
            {ALL_KINDS.map((k) => (
              <button
                key={k}
                onClick={() => toggleKind(k)}
                className={
                  isManga
                    ? `border-2 border-foreground px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition ${
                        kinds.has(k)
                          ? "bg-foreground text-background"
                          : "bg-card text-muted-foreground opacity-60 hover:opacity-100"
                      }`
                    : `rounded-full px-3 py-1 text-xs capitalize transition-opacity ${
                        kinds.has(k)
                          ? "bg-secondary text-foreground"
                          : "text-muted-foreground opacity-50"
                      }`
                }
              >
                {KIND_LABEL[k]}s
              </button>
            ))}
          </div>
          <div className="relative min-h-0 flex-1">
            <div
              className={
                isManga
                  ? "manga-halftone h-full overflow-hidden border-[3px] border-foreground bg-card shadow-[5px_5px_0_currentColor]"
                  : "glass h-full overflow-hidden rounded-2xl"
              }
            >
              <svg
                viewBox={`${W / 2 - W / (2 * zoom)} ${H / 2 - H / (2 * zoom)} ${W / zoom} ${H / zoom}`}
                className="block h-full w-full"
                role="img"
                aria-label="Entity relationship graph full view"
              >
                {!isManga && (
                  <g aria-hidden="true" className="pointer-events-none">
                    {stars.map((st, idx) => (
                      <circle
                        key={idx}
                        cx={st.x}
                        cy={st.y}
                        r={st.r}
                        fill="currentColor"
                        opacity={st.opacity * 0.45}
                      />
                    ))}
                  </g>
                )}
                {edges.map((m) => {
                  const a = positions.get(m.character_id);
                  const b = positions.get(m.group_id);
                  if (!a || !b) return null;
                  const active = edgeActive(m);
                  const hot = Boolean(
                    selectedId && (m.character_id === selectedId || m.group_id === selectedId),
                  );
                  const d = isManga
                    ? `M${a.x},${a.y} L${b.x},${b.y}`
                    : curvedConstellationPath(a.x, a.y, b.x, b.y, 0.12);
                  return (
                    <path
                      key={m.id}
                      d={d}
                      fill="none"
                      stroke={
                        isManga
                          ? hot
                            ? "#b91c1c"
                            : "var(--foreground)"
                          : hot
                            ? "var(--accent)"
                            : "var(--muted-foreground)"
                      }
                      strokeOpacity={active ? (hot ? 0.92 : isManga ? 0.45 : 0.36) : 0.08}
                      strokeWidth={hot ? 2 : isManga ? 1.1 : 0.9}
                      strokeDasharray={isManga && !hot ? "3 3" : undefined}
                    />
                  );
                })}
                {nodes.map((e) => {
                  const p = positions.get(e.id);
                  if (!p) return null;
                  const isSel = e.id === selectedId;
                  const hide = dimmed(e.id) || (searching && !matches(e));
                  const r = 7 + Math.min(8, (degree.get(e.id) ?? 0) * 1.5);
                  return (
                    <g
                      key={e.id}
                      onClick={() => setSelectedId(isSel ? null : e.id)}
                      className="cursor-pointer"
                      style={{ opacity: hide ? 0.15 : 1 }}
                    >
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={r}
                        fill={isManga ? (isSel ? "#b91c1c" : "var(--card)") : KIND_COLOR[e.kind]}
                        stroke={isManga ? "var(--foreground)" : "var(--background)"}
                        strokeWidth={isSel ? 2.4 : 1.5}
                      />
                      <text
                        x={p.x}
                        y={p.y + r + 11}
                        textAnchor="middle"
                        fontSize={isSel ? 10.5 : 9}
                        fontWeight={isManga || isSel ? 700 : 400}
                        fill={isManga ? "var(--foreground)" : "var(--foreground)"}
                        style={{
                          pointerEvents: "none",
                          paintOrder: "stroke",
                          stroke: isManga ? "var(--card)" : "var(--background)",
                          strokeWidth: 3,
                        }}
                      >
                        {e.name ?? ""}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
            <div className="absolute bottom-3 right-3 z-10 flex gap-1.5">
              <button
                aria-label="Zoom out"
                onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.2).toFixed(2)))}
                className="grid h-9 w-9 place-items-center rounded-full border border-border bg-secondary/90 text-sm font-bold"
              >
                −
              </button>
              <button
                aria-label="Reset zoom"
                onClick={() => setZoom(1)}
                className="grid h-9 px-3 place-items-center rounded-full border border-border bg-secondary/90 text-xs font-bold"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(3, +(z + 0.2).toFixed(2)))}
                className="grid h-9 w-9 place-items-center rounded-full border border-border bg-secondary/90 text-sm font-bold"
              >
                +
              </button>
            </div>
            {selected && (
              <div
                className={
                  isManga
                    ? "absolute left-3 top-3 max-h-[60%] w-64 overflow-auto border-[3px] border-foreground bg-card p-3.5 text-sm shadow-[4px_4px_0_currentColor]"
                    : "glass absolute left-3 top-3 max-h-[60%] w-64 overflow-auto rounded-2xl p-3.5 text-sm"
                }
              >
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  {KIND_LABEL[selected.kind]}
                </p>
                <h3 className="mt-1 font-display text-xl">{selected.name}</h3>
                {ego && ego.rels.length > 0 && (
                  <div className="mt-2 grid gap-1 border-t border-border pt-2">
                    {ego.rels.map(({ membership: m, other }) => (
                      <button
                        key={m.id}
                        onClick={() => setSelectedId(other.id)}
                        className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-xs hover:bg-secondary/60"
                      >
                        <span className="truncate">{other.name}</span>
                        <span className="shrink-0 text-[10px] uppercase text-muted-foreground">
                          {m.status}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                <Button
                  size="sm"
                  className="mt-3 w-full"
                  onClick={() => {
                    closeFull();
                    openEntity(selected);
                  }}
                >
                  <Maximize2 className="h-3.5 w-3.5" /> Open dossier
                </Button>
              </div>
            )}
          </div>
        </div>
      </GraphFullViewModal>
    </div>
  );
}
