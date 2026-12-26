import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Link, getRouteApi } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Minus, Plus, Repeat, Search, X } from "lucide-react";
import { entitiesQuery, entityByIdQuery, matchesSearch, type Entity } from "@/lib/entities";
import { useSpoilerMask } from "@/lib/spoiler-mask";
import { sfx } from "@/lib/scu-audio";
import { seriesQuery, seriesCharactersQuery } from "@/lib/series";
import { supabase } from "@/integrations/supabase/client";
import {
  NEXUS_ROLES,
  normalizeNexusRole,
  nexusDotRole,
  projectSeasonRoster,
} from "@/lib/nexus-roster";
import { readDossier, resolveDossierMeta } from "@/lib/nexus-season";
import { readStoryDossier } from "@/lib/story-dossier";
import { codexEditsQuery } from "@/lib/codex-edits";
import {
  getMainAbilityForCharacter,
  orderWithMainAbility,
  resolveMainAbilityKey,
  useCodexCards,
} from "@/lib/codex-cards";
import { abilityDef } from "@/lib/abilities";
import {
  ABILITY_SECTOR_LABELS,
  ABILITY_SECTOR_ORDER,
  partitionByAbilitySector,
} from "@/lib/ability-branch";
import { NexusAbilitySymbol } from "@/components/nexus-ability-symbol";
import { computeReaderSeal, useReaderShield } from "@/lib/reader-shield";
import { applySealToCharacters } from "@/lib/spoiler-settings";
import { StartHereGuide } from "@/components/start-here-guide";
import { NexusRosterEditor } from "@/components/nexus-roster-editor";
import { Character3dFrame } from "@/components/character-3d-frame";
import { StatusTooltip } from "@/components/status-tooltip";
import { Button } from "@/components/ui/button";
import { GroupGenreEmblem } from "@/components/group-emblem";
import { RoleEmblemStrip } from "@/components/role-emblem";
import { resolveEntityEmblemRoles } from "@/lib/role-emblems";
import {
  LoreBreadcrumb,
  useLoreBreadcrumbParent,
  type LoreBreadcrumbSegment,
} from "@/components/lore-breadcrumb";
const charactersRoute = getRouteApi("/_authenticated/characters");

const EASE = [0.22, 1, 0.36, 1] as const;
const ALTER_EGOS: Record<string, string> = { ethan: "Elizah", elizah: "Ethan" };

type Node = { e: Entity; lat: number; lon: number; color: string; hex: boolean };

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
}

function stat(e: Entity, k: string): string | null {
  const v = (e.stats as Record<string, unknown> | null)?.[k];
  return typeof v === "string" && v.trim() ? v : null;
}

const EMPTY_SERIES: never[] = [];
const EMPTY_ENTITIES: Entity[] = [];
const EMPTY_MEMBERSHIPS: never[] = [];
const EMPTY_ABILITIES: never[] = [];

/** Second interface: characters as a living constellation sphere with camera zoom. */
export function NexusView({
  data: originalData,
  categories,
  isAdmin,
  onEdit,
}: {
  data: Entity[];
  categories: string[];
  isAdmin: boolean;
  onEdit: (e: Entity) => void;
}) {
  const masked = useSpoilerMask("characters");
  const search = charactersRoute.useSearch();
  const navigate = charactersRoute.useNavigate();
  const seriesId = search.series ?? "";
  const seasonNumber = search.season ?? null;
  const [rosterOpen, setRosterOpen] = useState(false);
  const { data: series = EMPTY_SERIES } = useQuery(seriesQuery);
  const { data: groups = EMPTY_ENTITIES } = useQuery(
    entitiesQuery(["organization", "clan", "bloodline", "faction"]),
  );
  const seasonGroups = seriesId ? projectSeasonRoster(groups, seriesId, seasonNumber, []) : [];
  const { data: memberships = EMPTY_MEMBERSHIPS } = useQuery(seriesCharactersQuery(seriesId));
  const { data: abilityRows = EMPTY_ABILITIES } = useQuery({
    queryKey: ["nexus-series-abilities", seriesId],
    enabled: !!seriesId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("character_abilities")
        .select("*")
        .eq("series_id", seriesId);
      if (error) throw error;
      return data;
    },
  });
  const selectedSeries = series.find((s) => s.id === seriesId);
  const seasonNames = Array.from(
    {
      length: Math.max(
        selectedSeries?.season_count ?? 0,
        selectedSeries?.season_names.length ?? 0,
        1,
      ),
    },
    (_, i) => selectedSeries?.season_names[i] || `Season ${i + 1}`,
  );
  const [shieldPreset] = useReaderShield();
  const { data: codexEdits = null } = useQuery(codexEditsQuery);
  const readerSeal = useMemo(
    () => computeReaderSeal(shieldPreset, codexEdits),
    [shieldPreset, codexEdits],
  );
  const shieldedData = useMemo(
    () => (readerSeal ? applySealToCharacters(originalData, readerSeal) : originalData),
    [originalData, readerSeal],
  );
  const data = useMemo(
    () =>
      projectSeasonRoster(shieldedData, seriesId, seasonNumber, memberships).map((e) => {
        if (!seriesId) return { ...e, category: normalizeNexusRole(e.category) };
        const profile = readDossier(e.stats)[`${seriesId}:${seasonNumber ?? "all"}`];
        const rows = abilityRows.filter(
          (a) =>
            a.entity_id === e.id &&
            (seasonNumber == null || a.season_number == null || a.season_number === seasonNumber) &&
            (profile?.abilityKeys === undefined || profile.abilityKeys.includes(a.ability_key)),
        );
        return {
          ...e,
          abilities: [...new Set(rows.map((a) => a.ability_key))],
          stats: {
            ...(e.stats as Record<string, unknown>),
            ...(profile?.bloodline !== undefined ? { bloodline: profile.bloodline } : {}),
          } as Entity["stats"],
        };
      }),
    [shieldedData, seriesId, seasonNumber, memberships, abilityRows],
  );
  const [cluster, setCluster] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const parentSegments = useLoreBreadcrumbParent();
  const selectedEntity = useMemo(
    () => (selectedId ? (data.find((e) => e.id === selectedId) ?? null) : null),
    [data, selectedId],
  );
  const clusterLabel =
    cluster === null ? null : cluster === "all" ? "All characters" : masked ? "Cluster" : cluster;
  const showBreadcrumb =
    parentSegments.length > 0 || Boolean(seriesId) || cluster !== null || Boolean(selectedEntity);
  const breadcrumbSegments: LoreBreadcrumbSegment[] = showBreadcrumb
    ? [
        {
          id: "nexus-chars-root",
          label: "Characters",
          onClick:
            seriesId || cluster !== null || selectedEntity
              ? () => {
                  setCluster(null);
                  setSelectedId(null);
                  setQ("");
                  if (seriesId) {
                    void navigate({
                      search: (prev) => ({
                        ...prev,
                        series: undefined,
                        season: undefined,
                      }),
                    });
                  }
                }
              : undefined,
        },
        ...(selectedSeries
          ? [
              {
                id: `nexus-series-${selectedSeries.id}`,
                label: selectedSeries.title,
                onClick:
                  seasonNumber || cluster !== null || selectedEntity
                    ? () => {
                        setCluster(null);
                        setSelectedId(null);
                        if (seasonNumber) {
                          void navigate({
                            search: (prev) => ({
                              ...prev,
                              season: undefined,
                            }),
                          });
                        }
                      }
                    : undefined,
              },
            ]
          : []),
        ...(seriesId && seasonNumber
          ? [
              {
                id: `nexus-season-${seasonNumber}`,
                label: seasonNames[seasonNumber - 1] ?? `Season ${seasonNumber}`,
                onClick:
                  cluster !== null || selectedEntity
                    ? () => {
                        setCluster(null);
                        setSelectedId(null);
                      }
                    : undefined,
              },
            ]
          : []),
        ...(clusterLabel
          ? [
              {
                id: `nexus-cluster-${cluster}`,
                label: clusterLabel,
                onClick: selectedEntity ? () => setSelectedId(null) : undefined,
              },
            ]
          : []),
        ...(selectedEntity
          ? [
              {
                id: `nexus-char-${selectedEntity.id}`,
                label: selectedEntity.name,
              },
            ]
          : []),
      ]
    : [];

  const colorOf = useMemo(() => {
    return (c: string | null) => `var(--nexus-dot-${nexusDotRole(c, masked)})`;
  }, [masked]);

  const clusters = useMemo(() => {
    const available = [
      ...new Set([
        ...NEXUS_ROLES,
        ...categories.map(normalizeNexusRole),
        ...data.map((e) => e.category ?? "Unclassified"),
      ]),
    ];
    const present = available.filter((c) => data.some((e) => e.category === c));
    return ["all", ...present];
  }, [categories, data]);

  useEffect(() => {
    if (cluster === null || cluster === "all") return;
    if (selectedId) {
      const current = data.find((e) => e.id === selectedId);
      if (current && (current.category ?? "Unclassified") !== cluster) {
        setCluster(current.category ?? "Unclassified");
        return;
      }
      if (!current) {
        setSelectedId(null);
      }
    }
    if (!clusters.includes(cluster)) {
      setCluster(data.length ? "all" : null);
    }
  }, [data, clusters, cluster, selectedId]);

  return (
    <div className="relative -mx-4 overflow-hidden rounded-3xl border border-nexus-glow/15 bg-nexus-bg px-4 py-6 text-nexus-fg sm:-mx-5 sm:px-6">
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2"
        style={{
          background:
            "radial-gradient(ellipse at 50% 100%, color-mix(in oklab, var(--nexus-glow) 22%, transparent), transparent 70%)",
        }}
      />
      <div className="relative z-10">
        <StartHereGuide
          variant="hub"
          nexus
          onPickCharacter={(name) => {
            const needle = name.toLowerCase();
            const hit =
              data.find((e) => e.name.toLowerCase() === needle) ??
              data.find((e) => e.name.toLowerCase().includes(needle.split(" ")[0] ?? needle));
            if (hit) {
              setCluster("all");
              setSelectedId(hit.id);
              setQ("");
            } else {
              setCluster("all");
              setQ(name.split(" ")[0] ?? name);
            }
          }}
        />
      </div>
      <div className="relative mb-5 flex flex-wrap items-end gap-3">
        <label className="grid min-w-[8.5rem] flex-1 gap-1 text-xs">
          Series
          <select
            aria-label="Character series"
            value={seriesId}
            onChange={(ev) => {
              setCluster(null);
              setSelectedId(null);
              void navigate({
                search: (prev) => ({
                  ...prev,
                  series: ev.target.value || undefined,
                  season: undefined,
                }),
              });
            }}
            className="h-10 w-full rounded-md border border-border bg-background px-3"
          >
            <option value="">All series</option>
            {series.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>
        <label className="grid min-w-[8.5rem] flex-1 gap-1 text-xs">
          Season
          <select
            aria-label="Character season"
            disabled={!seriesId}
            value={seasonNumber ?? ""}
            onChange={(ev) => {
              setCluster(null);
              setSelectedId(null);
              void navigate({
                search: (prev) => ({
                  ...prev,
                  season: ev.target.value ? Number(ev.target.value) : undefined,
                }),
              });
            }}
            className="h-10 w-full rounded-md border border-border bg-background px-3"
          >
            <option value="">All seasons</option>
            {seriesId &&
              seasonNames.map((s, i) => (
                <option key={i} value={i + 1}>
                  {s}
                </option>
              ))}
          </select>
        </label>
        {seriesId && seasonNumber && (
          <span className="rounded-md border border-nexus-glow/25 bg-nexus-bg/60 px-2.5 py-2 text-xs text-nexus-muted">
            {data.length} chars · {seasonGroups.length} orgs
          </span>
        )}
        {isAdmin && (
          <Button
            variant="outline"
            disabled={!seriesId || !seasonNumber}
            onClick={() => setRosterOpen(true)}
          >
            Season roster
          </Button>
        )}
      </div>
      {showBreadcrumb && <LoreBreadcrumb segments={breadcrumbSegments} />}
      <AnimatePresence mode="sync" initial={false}>
        {cluster === null ? (
          <motion.div
            key="clusters"
            initial={{ opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.22, ease: EASE }}
            className="relative"
          >
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {clusters.map((c, i) => {
                const members = c === "all" ? data : data.filter((e) => e.category === c);
                const label = c === "all" ? "All characters" : masked ? `Cluster ${i}` : c;
                return (
                  <motion.div
                    key={c}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      transition: { delay: Math.min(i * 0.03, 0.2), ease: EASE },
                    }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="group relative overflow-hidden rounded-2xl border border-nexus-glow/20 bg-nexus-fg/[0.03] text-left"
                  >
                    <Button
                      variant="ghost"
                      className="block h-auto min-h-40 w-full whitespace-normal p-3 text-left hover:bg-transparent"
                      onClick={() => {
                        sfx.tierReveal?.(null);
                        setSelectedId(null);
                        setCluster(c);
                      }}
                      aria-label={`${label}, ${members.length}`}
                    >
                      <span className="text-[11px] font-medium">{label}</span>
                      <MiniConstellation
                        members={members}
                        color={c === "all" ? null : colorOf(c)}
                        colorOf={colorOf}
                      />
                      <span className="absolute bottom-2 right-3 font-display text-lg text-nexus-glow">
                        {members.length}
                      </span>
                    </Button>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="sphere"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.22, ease: EASE }}
          >
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  setCluster(null);
                  setSelectedId(null);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-nexus-glow/25 px-3 py-1 text-xs hover:bg-nexus-fg/5"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </button>
              <div className="relative ml-auto w-full max-w-xs sm:w-60">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute z-10 left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-nexus-muted"
                />
                <input
                  value={q}
                  onChange={(ev) => setQ(ev.target.value)}
                  placeholder="Search for character"
                  className="h-9 w-full rounded-full border border-nexus-glow/20 bg-nexus-fg/5 pl-9 pr-3 text-xs text-nexus-fg outline-none placeholder:text-nexus-muted focus:border-nexus-glow/60"
                />
              </div>
            </div>
            <Sphere
              cluster={cluster}
              members={cluster === "all" ? data : data.filter((e) => e.category === cluster)}
              all={data}
              query={q}
              colorOf={colorOf}
              masked={masked}
              isAdmin={isAdmin}
              onEdit={onEdit}
              seriesId={seriesId}
              seasonNumber={seasonNumber}
              selectedId={selectedId}
              onSelectId={setSelectedId}
            />
          </motion.div>
        )}
      </AnimatePresence>
      {!data.length && (
        <p className="relative py-8 text-center text-sm text-muted-foreground">
          No characters recorded for this selection.
        </p>
      )}
      {seasonGroups.length > 0 && (
        <div data-spoiler="char" className="relative mt-5 border-t border-border pt-4">
          <h3 className="mb-3 text-sm">Impactful organizations, bloodlines & cults</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            {seasonGroups.map((g) => (
              <div key={g.id} className="rounded-lg border border-border p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium">{g.name}</p>
                  <GroupGenreEmblem entity={g} variant="badge" size="xs" showLabel={false} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {g.role || g.category} · {g.status}
                </p>
                {readDossier(g.stats)[`${seriesId}:${seasonNumber ?? "all"}`]?.impact && (
                  <p className="mt-2 text-xs">
                    {readDossier(g.stats)[`${seriesId}:${seasonNumber ?? "all"}`]?.impact}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {isAdmin && seriesId && seasonNumber && (
        <NexusRosterEditor
          open={rosterOpen}
          onClose={() => setRosterOpen(false)}
          entities={originalData}
          seriesId={seriesId}
          season={seasonNumber}
          label={`${selectedSeries?.title ?? ""} · ${seasonNames[seasonNumber - 1] ?? ""}`}
        />
      )}
    </div>
  );
}

function MiniConstellation({
  members,
  color,
  colorOf,
}: {
  members: Entity[];
  color: string | null;
  colorOf: (c: string | null) => string;
}) {
  const pts = members.slice(0, 26).map((e) => {
    const a = hash(e.id) * Math.PI * 2;
    const r = Math.sqrt(hash(e.id + "r")) * 38;
    return {
      x: 50 + Math.cos(a) * r,
      y: 50 + Math.sin(a) * r,
      c: color ?? colorOf(e.category),
      role: nexusDotRole(e.category, colorOf(e.category) === "var(--nexus-dot-neutral)"),
    };
  });
  return (
    <svg
      viewBox="0 0 100 100"
      className="mx-auto mt-1 h-24! w-24! shrink-0 transition-transform duration-700 group-hover:rotate-12 group-hover:scale-110"
    >
      <circle cx="50" cy="50" r="46" fill="none" stroke="var(--nexus-glow)" strokeOpacity="0.25" />
      {pts.slice(1).map((p, i) => (
        <line
          key={i}
          x1={pts[i]?.x ?? p.x}
          y1={pts[i]?.y ?? p.y}
          x2={p.x}
          y2={p.y}
          stroke="var(--nexus-line)"
          strokeOpacity="0.35"
          strokeWidth="0.5"
        />
      ))}
      {pts.map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r="2.2"
          fill={p.c}
          data-dot-role={p.role}
          className="nexus-role-dot"
        />
      ))}
    </svg>
  );
}

function Sphere({
  cluster,
  members,
  all,
  query,
  colorOf,
  masked,
  isAdmin,
  onEdit,
  seriesId,
  seasonNumber,
  selectedId,
  onSelectId,
}: {
  cluster: string;
  members: Entity[];
  all: Entity[];
  query: string;
  colorOf: (c: string | null) => string;
  masked: boolean;
  isAdmin: boolean;
  onEdit: (e: Entity) => void;
  seriesId: string;
  seasonNumber: number | null;
  selectedId: string | null;
  onSelectId: (id: string | null) => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(560);
  const [t, setT] = useState(0);
  const [hover, setHover] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [camera, setCamera] = useState({ x: 0, y: 0 });
  const selected = useMemo(
    () =>
      selectedId
        ? (all.find((e) => e.id === selectedId) ?? members.find((e) => e.id === selectedId) ?? null)
        : null,
    [selectedId, all, members],
  );

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let raf = 0;
    const ro = new ResizeObserver(([en]) => {
      const next = Math.min(en!.contentRect.width, 640);
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        raf = 0;
        setSize((prev) => (prev === next ? prev : next));
      });
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  // Idle rotation; freezes while a dossier is focused.
  useEffect(() => {
    if (selected) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      setT((v) => v + (now - last) * 0.00012);
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [selected]);

  const nodes: Node[] = useMemo(() => {
    const n = members.length || 1;
    return members.map((e, i) => {
      // Fibonacci sphere distribution, stable per list order.
      const y = 1 - ((i + 0.5) / n) * 2;
      return {
        e,
        lat: Math.asin(y) * 0.92,
        lon: i * 2.399963 + hash(e.id) * 0.4,
        color: colorOf(e.category),
        hex: !!e.character_tier,
      };
    });
  }, [members, colorOf]);

  const R = size * 0.44;
  const proj = nodes.map((nd) => {
    const x = Math.cos(nd.lat) * Math.sin(nd.lon + t);
    const z = Math.cos(nd.lat) * Math.cos(nd.lon + t);
    const y = Math.sin(nd.lat);
    return { ...nd, px: x * R, py: -y * R, z };
  });
  const matchIds = query.trim()
    ? new Set(members.filter((e) => matchesSearch(e, query)).map((e) => e.id))
    : null;

  // Constellation chains: link nodes of the same category in order.
  const links: [number, number][] = [];
  const lastByCat = new Map<string, number>();
  proj.forEach((p, i) => {
    const k = p.e.category ?? "";
    const prev = lastByCat.get(k);
    if (prev !== undefined) links.push([prev, i]);
    lastByCat.set(k, i);
  });

  const focus = (e: Entity) => {
    const p = proj.find((x) => x.e.id === e.id);
    sfx.tierReveal?.(e.character_tier);
    onSelectId(e.id);
    const z = 2.1;
    setZoom(z);
    setCamera({ x: -(p?.px ?? 0) * z, y: -(p?.py ?? 0) * z });
  };
  const release = () => {
    onSelectId(null);
    setZoom(1);
    setCamera({ x: 0, y: 0 });
  };

  const selIdx = selected ? proj.findIndex((p) => p.e.id === selected.id) : -1;
  const sel = selIdx >= 0 ? proj[selIdx] : null;

  return (
    <div className="relative flex flex-col gap-4 lg:flex-row">
      <motion.div
        ref={wrap}
        layout
        transition={{ duration: 0.7, ease: EASE }}
        className="relative min-w-0 flex-1"
        onWheel={(ev) => {
          if (!ev.ctrlKey && !ev.metaKey) return;
          ev.preventDefault();
          setZoom((z) => Math.min(3.2, Math.max(0.7, z - ev.deltaY * 0.002)));
        }}
      >
        <motion.div
          className="relative mx-auto overflow-hidden rounded-full"
          style={{
            width: size,
            height: size,
            background:
              "radial-gradient(circle at 50% 40%, color-mix(in oklab, var(--nexus-line) 14%, transparent), color-mix(in oklab, var(--nexus-bg) 90%, black) 70%)",
            boxShadow:
              "inset 0 0 60px color-mix(in oklab, var(--nexus-glow) 30%, transparent), 0 0 80px -20px color-mix(in oklab, var(--nexus-glow) 50%, transparent)",
          }}
        >
          <motion.svg
            viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`}
            width={size}
            height={size}
            animate={{ scale: zoom, x: camera.x, y: camera.y }}
            transition={{ type: "spring", stiffness: 70, damping: 18, mass: 0.9 }}
            className="absolute inset-0"
            onClick={(ev) => ev.target === ev.currentTarget && selected && release()}
          >
            {links.map(([a, b], i) => {
              const A = proj[a]!;
              const B = proj[b]!;
              const depth = (A.z + B.z + 2) / 4;
              return (
                <line
                  key={i}
                  x1={A.px}
                  y1={A.py}
                  x2={B.px}
                  y2={B.py}
                  stroke="var(--nexus-line)"
                  strokeWidth={0.8 / zoom}
                  strokeDasharray={`${3 / zoom} ${3 / zoom}`}
                  strokeOpacity={selected ? 0.12 : 0.15 + depth * 0.45}
                />
              );
            })}
            {sel &&
              proj
                .filter((p) => p.e.id !== sel.e.id && p.e.category === sel.e.category)
                .map((p) => (
                  <motion.line
                    key={`s-${p.e.id}`}
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 0.7 }}
                    transition={{ duration: 0.9, ease: EASE }}
                    x1={sel.px}
                    y1={sel.py}
                    x2={p.px}
                    y2={p.py}
                    stroke={sel.color}
                    strokeWidth={0.7 / zoom}
                  />
                ))}
            {[...proj]
              .map((p, i) => ({ p, i }))
              .sort((a, b) => a.p.z - b.p.z)
              .map(({ p }) => {
                const depth = (p.z + 1) / 2;
                const isSel = selected?.id === p.e.id;
                const dim = matchIds ? !matchIds.has(p.e.id) : false;
                const r = (p.hex ? 9 : 5.5) * (0.6 + depth * 0.6);
                return (
                  <g
                    key={p.e.id}
                    transform={`translate(${p.px} ${p.py})`}
                    style={{ cursor: "pointer" }}
                    opacity={dim ? 0.12 : 0.35 + depth * 0.65}
                    onMouseEnter={() => setHover(p.e.id)}
                    onMouseLeave={() => setHover(null)}
                    onClick={() => focus(p.e)}
                    role="button"
                    aria-label={p.e.name}
                  >
                    <circle r={r * 2.4} fill={p.color} opacity={isSel ? 0.35 : 0.12} />
                    {p.hex ? (
                      <polygon
                        points={hexPts(r)}
                        fill={p.color}
                        data-dot-role={nexusDotRole(p.e.category, masked)}
                        className="nexus-role-dot"
                        stroke="var(--nexus-fg)"
                        strokeOpacity="0.5"
                        strokeWidth={0.6}
                      />
                    ) : (
                      <circle
                        r={r}
                        fill={p.color}
                        data-dot-role={nexusDotRole(p.e.category, masked)}
                        className="nexus-role-dot"
                      />
                    )}
                    {isSel && (
                      <motion.circle
                        r={r * 2}
                        fill="none"
                        stroke={p.color}
                        strokeWidth={0.8}
                        initial={{ scale: 0.6, opacity: 1 }}
                        animate={{ scale: 2.2, opacity: 0 }}
                        transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
                      />
                    )}
                    {(hover === p.e.id || isSel || (matchIds?.has(p.e.id) ?? false)) && (
                      <text
                        y={-r - 6}
                        textAnchor="middle"
                        fontSize={11 / Math.max(zoom, 1)}
                        fill="var(--nexus-fg)"
                        style={{ pointerEvents: "none" }}
                      >
                        {p.e.name}
                      </text>
                    )}
                  </g>
                );
              })}
          </motion.svg>
        </motion.div>

        <div className="absolute bottom-2 right-2 flex flex-col gap-1">
          {[
            [Plus, () => setZoom((z) => Math.min(3.2, z + 0.3)), "Zoom in"],
            [Minus, () => setZoom((z) => Math.max(0.7, z - 0.3)), "Zoom out"],
          ].map(([Icon, fn, label]) => {
            const I = Icon as typeof Plus;
            return (
              <button
                key={label as string}
                aria-label={label as string}
                onClick={fn as () => void}
                className="grid h-8 w-8 place-items-center rounded-full border border-nexus-glow/25 bg-nexus-bg/80 hover:bg-nexus-fg/10"
              >
                <I className="h-3.5 w-3.5" />
              </button>
            );
          })}
        </div>
        <div className="absolute bottom-2 left-2 hidden flex-col gap-1 rounded-xl border border-nexus-glow/15 bg-nexus-bg/80 p-2 text-[10px] sm:flex">
          <span className="text-nexus-muted">{members.length} nodes</span>
          <span className="text-nexus-muted">⬢ ranked tier · ● character</span>
        </div>
      </motion.div>

      <AnimatePresence mode="sync" initial={false}>
        {selected && (
          <DossierPanel
            key={selected.id}
            e={selected}
            color={sel?.color ?? "var(--nexus-glow)"}
            all={all}
            masked={masked}
            isAdmin={isAdmin}
            onEdit={onEdit}
            seriesId={seriesId}
            seasonNumber={seasonNumber}
            onClose={release}
            onJump={(e) => (members.some((m) => m.id === e.id) ? focus(e) : onSelectId(e.id))}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function hexPts(r: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    return `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`;
  }).join(" ");
}

const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.22, ease: EASE } },
};

const DossierPanel = memo(function DossierPanel({
  e: summary,
  color,
  all,
  masked,
  isAdmin,
  onEdit,
  onClose,
  onJump,
  seriesId,
  seasonNumber,
}: {
  e: Entity;
  color: string;
  all: Entity[];
  masked: boolean;
  isAdmin: boolean;
  onEdit: (e: Entity) => void;
  onClose: () => void;
  onJump: (e: Entity) => void;
  seriesId: string;
  seasonNumber: number | null;
}) {
  const { data: full } = useQuery(entityByIdQuery(summary.id));
  const e = full ?? summary;
  const codexCards = useCodexCards();
  const mainAbility = e.kind === "character" ? getMainAbilityForCharacter(codexCards, e) : null;
  const orderedAbilities = useMemo(
    () => orderWithMainAbility(e.abilities ?? [], mainAbility),
    [e.abilities, mainAbility],
  );
  const mainIconKey =
    e.kind === "character" ? resolveMainAbilityKey(codexCards, e, orderedAbilities) : null;
  const meta = resolveDossierMeta(e, seriesId || null, seasonNumber);
  const emblemRoles = useMemo(
    () =>
      e.kind === "character"
        ? resolveEntityEmblemRoles(e, { seriesId: seriesId || null, seasonNumber })
        : [],
    [e, seriesId, seasonNumber],
  );
  const alterName = ALTER_EGOS[e.name.trim().toLowerCase()];
  const alter = alterName
    ? all.find((x) => x.name.toLowerCase() === alterName.toLowerCase())
    : undefined;
  const fallbackSummary = useMemo(() => {
    if (e.description?.trim() || e.kind !== "character") return "";
    const sd = readStoryDossier(e);
    return sd?.summary || sd?.sections[0]?.text || "";
  }, [e]);
  const rows: [string, string | null, boolean][] = [
    ["Title / Codename", meta.codename || e.alias, true],
    ["Bloodline", meta.bloodline || stat(e, "bloodline"), true],
    ["Real name", stat(e, "real_name"), false],
    ["Gender", meta.gender || null, true],
    ["Status", meta.status || e.status, true],
    ["Role", emblemRoles.length > 0 ? emblemRoles.join(", ") : meta.role || e.role, true],
    ["Category", e.category, true],
    ["Weapons", meta.weapons.length ? meta.weapons.join(", ") : null, true],
  ];
  return (
    <motion.aside
      initial={{ opacity: 0, x: 32 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 32, transition: { duration: 0.18 } }}
      transition={{ duration: 0.25, ease: EASE }}
      className="nexus-card-holo relative w-full shrink-0 overflow-hidden rounded-2xl border border-nexus-glow/30 bg-nexus-bg/96 p-4 shadow-[0_12px_32px_rgba(0,0,0,0.6)] lg:w-80"
    >
      <motion.div
        variants={{ show: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } } }}
        initial="hidden"
        animate="show"
      >
        <motion.div variants={item} className="flex items-start justify-between gap-2">
          <h3 className="text-xl font-bold tracking-tight" style={{ color }}>
            {e.name}
          </h3>
          <button
            onClick={onClose}
            aria-label="Close dossier"
            className="rounded-full p-1 text-nexus-muted hover:bg-nexus-fg/10 hover:text-nexus-fg transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </motion.div>

        <motion.div
          variants={item}
          className="relative mt-3 grid aspect-[4/3] place-items-center overflow-hidden rounded-xl border border-nexus-glow/30 shadow-inner"
          style={{
            background: `radial-gradient(circle at 50% 50%, color-mix(in oklab, ${color} 30%, transparent), transparent 75%)`,
          }}
        >
          <Character3dFrame
            entity={e}
            accentColor={color}
            compact
            fallback={
              <>
                {e.image_url ? (
                  <motion.img
                    src={e.image_url}
                    alt={e.name}
                    loading="lazy"
                    decoding="async"
                    initial={{ scale: 1.06 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.45, ease: EASE }}
                    className="h-full w-full object-cover"
                  />
                ) : mainIconKey ? (
                  <div className="grid h-full w-full place-items-center">
                    <NexusAbilitySymbol
                      name={mainIconKey}
                      characterName={e.name}
                      className="h-20 w-20"
                    />
                  </div>
                ) : (
                  <div className="grid h-full w-full place-items-center">
                    <span className="font-display text-6xl" style={{ color }}>
                      {e.name[0]}
                    </span>
                  </div>
                )}
                {/* Holographic scanner sweep */}
                <div
                  className="pointer-events-none absolute inset-x-0 h-8 bg-gradient-to-b from-transparent via-cyan-400/25 to-transparent"
                  style={{ animation: "nexus-scanline 3.2s ease-in-out infinite" }}
                />
              </>
            }
          />
          {/* HUD Tech Reticle Corners */}
          <span className="pointer-events-none absolute top-2 left-2 z-10 h-3 w-3 border-t-2 border-l-2 border-nexus-glow/70" />
          <span className="pointer-events-none absolute top-2 right-2 z-10 h-3 w-3 border-t-2 border-r-2 border-nexus-glow/70" />
          <span className="pointer-events-none absolute bottom-2 left-2 z-10 h-3 w-3 border-b-2 border-l-2 border-nexus-glow/70" />
          <span className="pointer-events-none absolute bottom-2 right-2 z-10 h-3 w-3 border-b-2 border-r-2 border-nexus-glow/70" />
        </motion.div>

        <motion.p
          variants={item}
          className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-nexus-muted"
        >
          Dossier
        </motion.p>
        <motion.dl variants={item} className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
          {rows
            .filter(([, v]) => v)
            .map(([k, v, spoil]) => (
              <div key={k} data-spoiler={spoil ? "char" : undefined}>
                <dt className="text-nexus-muted">{k}</dt>
                <dd className="font-medium">
                  {k === "Status" && v ? (
                    <StatusTooltip label={v}>{v}</StatusTooltip>
                  ) : k === "Role" && emblemRoles.length > 0 ? (
                    <RoleEmblemStrip roles={emblemRoles} masked={masked} size="xs" showLabels />
                  ) : (
                    v
                  )}
                </dd>
              </div>
            ))}
        </motion.dl>

        {!masked && mainIconKey && (
          <motion.div
            variants={item}
            data-spoiler="char"
            className="mt-4 flex items-center gap-2.5 rounded-xl border border-nexus-glow/25 bg-nexus-bg/70 px-3 py-2"
          >
            <NexusAbilitySymbol
              name={mainIconKey}
              characterName={e.name}
              className="h-6 w-6 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-nexus-muted">
                Main ability
              </p>
              <p className="truncate text-xs font-medium text-nexus-fg">
                {abilityDef(mainIconKey).label}
              </p>
            </div>
          </motion.div>
        )}

        {orderedAbilities.length > 0 &&
          (() => {
            const grouped = partitionByAbilitySector(orderedAbilities, (a) => abilityDef(a));
            return (
              <motion.div variants={item} data-spoiler="char" className="mt-4 space-y-3">
                {ABILITY_SECTOR_ORDER.map((sec) => {
                  const list = grouped[sec];
                  if (!list.length) return null;
                  return (
                    <div key={sec} data-sector={sec}>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-nexus-muted">
                          {ABILITY_SECTOR_LABELS[sec]}
                        </p>
                        <span className="font-mono text-[10px] text-nexus-muted tabular-nums">
                          {list.length}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {(masked ? [] : list).slice(0, 8).map((a) => (
                          <span
                            key={a}
                            className="rounded-full border px-2 py-0.5 text-[10px]"
                            style={{ borderColor: color, color }}
                          >
                            {abilityDef(a).label}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            );
          })()}

        {(e.description?.trim() || fallbackSummary) && (
          <motion.p
            variants={item}
            data-spoiler={e.description?.trim() ? undefined : "char"}
            className="mt-4 line-clamp-6 text-xs leading-relaxed text-nexus-muted"
          >
            {e.description?.trim() || fallbackSummary}
          </motion.p>
        )}

        <motion.div variants={item} className="mt-5 flex flex-wrap gap-2">
          {alter && (
            <button
              onClick={() => onJump(alter)}
              className="inline-flex items-center gap-1.5 rounded-full border border-nexus-glow/50 px-3 py-1.5 text-xs text-nexus-glow hover:bg-nexus-glow/10"
            >
              <Repeat className="h-3.5 w-3.5" /> Alter ego: {alter.name}
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => onEdit(e)}
              className="rounded-full border border-nexus-glow/25 px-3 py-1.5 text-xs hover:bg-nexus-fg/5"
            >
              Edit
            </button>
          )}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Link
              to="/compare"
              search={{ a: e.id }}
              className="inline-flex items-center gap-1 rounded-full border border-nexus-glow/35 px-3 py-1.5 text-xs font-medium text-nexus-fg hover:border-nexus-glow hover:bg-nexus-glow/10"
            >
              Compare
            </Link>
            <Link
              to="/character"
              search={{ e: e.id, series: seriesId || undefined, season: seasonNumber ?? undefined }}
              className="inline-flex items-center gap-1 rounded-full bg-nexus-glow px-3 py-1.5 text-xs font-semibold text-nexus-bg"
            >
              Full dossier <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </motion.div>
      </motion.div>
    </motion.aside>
  );
});
