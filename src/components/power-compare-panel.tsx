import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeftRight, Bookmark, ExternalLink, GitBranch, Users } from "lucide-react";
import {
  ABILITY_GROUP_LABELS,
  TIER_LABELS,
  baseAbilityDef,
  normalizeAbilityKey,
  type AbilityDef,
} from "@/lib/abilities";
import {
  ABILITY_SECTOR_LABELS,
  abilitySector,
  branchForAbility,
  branchSubGroup,
} from "@/lib/ability-branch";
import { tierToIntrinsicRank, abilityRankMeta } from "@/lib/ability-rank";
import { useAbilityHolders, useAllHubAbilities } from "@/hooks/use-ability-registry";
import { useAbilityLineages } from "@/hooks/use-ability-lineages";
import { usePowerPins } from "@/lib/ability-pins";
import { useSpoilerMask } from "@/lib/spoiler-mask";
import { useIsManga } from "@/hooks/use-ui-mode";
import { useUiStyle } from "@/lib/ui-style";
import { AbilityRankEmblem } from "@/components/ability-rank-emblem";
import { NexusAbilitySymbol } from "@/components/nexus-ability-symbol";
import { buildPowerElementalCluster } from "@/lib/elemental-cluster";
import { ElementalClusterGraph } from "@/components/elemental-cluster-graph";

export interface PowerComparisonSummary {
  sharedHolderIds: string[];
  leftOnlyIds: string[];
  rightOnlyIds: string[];
  sameBranch: boolean;
  sameSector: boolean;
  sameGroup: boolean;
  sameTier: boolean;
  sharedChainLabels: string[];
}

export function comparePowersMeta(
  left: AbilityDef,
  right: AbilityDef,
  leftHolderIds: readonly string[],
  rightHolderIds: readonly string[],
  sharedChainLabels: readonly string[] = [],
): PowerComparisonSummary {
  const lSet = new Set(leftHolderIds);
  const rSet = new Set(rightHolderIds);
  const sharedHolderIds = leftHolderIds.filter((id) => rSet.has(id));
  const leftOnlyIds = leftHolderIds.filter((id) => !rSet.has(id));
  const rightOnlyIds = rightHolderIds.filter((id) => !lSet.has(id));
  const lBr = branchForAbility(left.label, left.description, left.group, left.key);
  const rBr = branchForAbility(right.label, right.description, right.group, right.key);
  return {
    sharedHolderIds,
    leftOnlyIds,
    rightOnlyIds,
    sameBranch: lBr.id === rBr.id,
    sameSector: abilitySector(left) === abilitySector(right),
    sameGroup: left.group === right.group,
    sameTier: left.tier === right.tier,
    sharedChainLabels: [...sharedChainLabels],
  };
}

export function PowerComparePanel({
  pa,
  pb,
  onSelect,
  onSwap,
}: {
  pa?: string | undefined;
  pb?: string | undefined;
  onSelect: (slot: "pa" | "pb", key: string) => void;
  onSwap: () => void;
}) {
  const isManga = useIsManga();
  const uiStyle = useUiStyle();
  const nexus = !isManga && uiStyle === "nexus";
  const defs = useAllHubAbilities();
  const { holdersMap } = useAbilityHolders();
  const lineages = useAbilityLineages();
  const holdersMasked = useSpoilerMask("abilities");
  const { isPinned, toggle } = usePowerPins();

  const sortedDefs = useMemo(
    () => [...defs].sort((a, b) => a.label.localeCompare(b.label)),
    [defs],
  );
  const groupedDefs = useMemo(() => {
    const out = {
      ability: [] as AbilityDef[],
      skill: [] as AbilityDef[],
      role: [] as AbilityDef[],
    };
    for (const d of sortedDefs) out[abilitySector(d)].push(d);
    return out;
  }, [sortedDefs]);

  const left = useMemo(
    () =>
      pa
        ? defs.find((d) => d.key === pa || normalizeAbilityKey(d.key) === normalizeAbilityKey(pa))
        : undefined,
    [defs, pa],
  );
  const right = useMemo(
    () =>
      pb
        ? defs.find((d) => d.key === pb || normalizeAbilityKey(d.key) === normalizeAbilityKey(pb))
        : undefined,
    [defs, pb],
  );

  const leftHolders = useMemo(
    () =>
      left ? (holdersMap.get(normalizeAbilityKey(left.key)) ?? holdersMap.get(left.key) ?? []) : [],
    [holdersMap, left],
  );
  const rightHolders = useMemo(
    () =>
      right
        ? (holdersMap.get(normalizeAbilityKey(right.key)) ?? holdersMap.get(right.key) ?? [])
        : [],
    [holdersMap, right],
  );

  const chainsForDef = (def?: AbilityDef) => {
    if (!def) return [];
    const nk = normalizeAbilityKey(def.key);
    const nl = normalizeAbilityKey(def.label);
    return lineages.filter((lin) =>
      lin.steps.some((step) => {
        const sk = normalizeAbilityKey(step);
        return sk === nk || sk === nl;
      }),
    );
  };

  const leftChains = useMemo(() => chainsForDef(left), [lineages, left]);
  const rightChains = useMemo(() => chainsForDef(right), [lineages, right]);

  const summary = useMemo(() => {
    if (!left || !right) return null;
    const rLabels = new Set(rightChains.map((c) => c.label));
    const sharedChainLabels = leftChains.map((c) => c.label).filter((lbl) => rLabels.has(lbl));
    return comparePowersMeta(
      left,
      right,
      leftHolders.map((h) => h.id),
      rightHolders.map((h) => h.id),
      sharedChainLabels,
    );
  }, [left, right, leftHolders, rightHolders, leftChains, rightChains]);

  const powerCluster = useMemo(() => {
    if (!left || !right) return null;
    return buildPowerElementalCluster(left, right, summary?.sharedHolderIds.length ?? 0);
  }, [left, right, summary?.sharedHolderIds.length]);

  const holderById = useMemo(() => {
    const m = new Map<string, { id: string; name: string }>();
    for (const h of [...leftHolders, ...rightHolders]) m.set(h.id, { id: h.id, name: h.name });
    return m;
  }, [leftHolders, rightHolders]);

  const pickerCls = isManga
    ? "w-full border-2 border-foreground bg-card px-3 py-2 font-mono text-sm text-foreground"
    : "glass w-full rounded-xl border border-border/70 px-3 py-2 text-sm text-foreground";

  const renderPicker = (label: string, slot: "pa" | "pb", value?: string) => (
    <label className="grid gap-1 text-xs uppercase tracking-[0.2em] text-muted-foreground">
      {label}
      <select
        value={value ?? ""}
        onChange={(e) => onSelect(slot, e.target.value)}
        className={pickerCls}
      >
        <option value="">Choose an ability, skill, or role…</option>
        {(["ability", "skill", "role"] as const).map((sec) => (
          <optgroup key={sec} label={ABILITY_SECTOR_LABELS[sec]}>
            {groupedDefs[sec].map((d) => (
              <option key={d.key} value={d.key}>
                {d.label} ({TIER_LABELS[d.tier]})
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );

  const renderHeaderCard = (def: AbilityDef) => {
    const sec = abilitySector(def);
    const br = branchForAbility(def.label, def.description, def.group, def.key);
    const sub = branchSubGroup(def.label, def.description, def.group, def.key);
    const rk = tierToIntrinsicRank(def.tier);
    const pinned = isPinned(def.key);
    return (
      <div
        className={
          isManga
            ? "manga-panel border-[3px] border-foreground bg-card p-4"
            : "glass rounded-2xl border border-border/70 p-4"
        }
        style={!isManga ? { boxShadow: `inset 0 0 0 1px ${def.color}33` } : undefined}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            {nexus ? (
              <NexusAbilitySymbol
                name={def.key}
                label={def.label}
                description={def.description}
                rank={rk}
                className="h-12 w-12 shrink-0"
              />
            ) : (
              <AbilityRankEmblem ability={def.key} rank={rk} size="sm" className="shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                {ABILITY_SECTOR_LABELS[sec]} · {br.label}
              </p>
              <h2 className="truncate text-lg font-semibold text-foreground">{def.label}</h2>
              <p className="text-xs text-muted-foreground">
                {TIER_LABELS[def.tier]} · Rank {abilityRankMeta(rk).roman}
                {sub ? ` · ${sub}` : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => toggle({ key: def.key, label: def.label, sector: sec })}
            aria-label={pinned ? `Unpin ${def.label}` : `Pin ${def.label}`}
            aria-pressed={pinned}
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition ${
              pinned
                ? "border-accent bg-accent/15 text-accent"
                : "border-border/70 text-muted-foreground hover:text-foreground"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" fill={pinned ? "currentColor" : "none"} />
          </button>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          {def.description || "No description recorded yet."}
        </p>
        <div className="mt-3 flex flex-wrap gap-3 text-[11px]">
          <Link
            to="/abilities"
            search={{ tab: "fx", ability: def.key }}
            className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
          >
            Ability FX <ExternalLink className="h-3 w-3" />
          </Link>
          <Link
            to="/abilities"
            search={{ tab: "action", ability: def.key }}
            className="inline-flex items-center gap-1 font-medium text-muted-foreground hover:text-accent hover:underline"
          >
            In Action <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
        {renderPicker("Power A", "pa", left?.key ?? pa)}
        <button
          type="button"
          onClick={onSwap}
          disabled={!left && !right}
          aria-label="Swap compared powers"
          className={`inline-flex h-10 items-center justify-center gap-1.5 px-3 text-xs font-medium disabled:opacity-40 ${
            isManga
              ? "border-2 border-foreground bg-card text-foreground hover:bg-secondary"
              : "glass rounded-xl border border-border/70 text-foreground hover:border-accent"
          }`}
        >
          <ArrowLeftRight className="h-3.5 w-3.5" />
          <span className="sm:sr-only">Swap</span>
        </button>
        {renderPicker("Power B", "pb", right?.key ?? pb)}
      </div>

      {!left || !right ? (
        <div
          className={
            isManga
              ? "manga-panel border-2 border-foreground bg-card px-4 py-12 text-center font-mono text-sm text-muted-foreground"
              : "glass rounded-2xl border border-border/60 px-4 py-12 text-center text-sm text-muted-foreground"
          }
        >
          Pick two abilities, skills, or roles above to compare their tier, branch, upgrade chains,
          and canon wielders side by side.
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {renderHeaderCard(left)}
            {renderHeaderCard(right)}
          </div>

          <div
            className={
              isManga
                ? "manga-panel overflow-hidden border-[3px] border-foreground bg-card"
                : "glass overflow-hidden rounded-2xl border border-border/70"
            }
          >
            <table className="w-full table-fixed border-collapse text-sm">
              <thead>
                <tr className="border-b border-border/70 bg-secondary/30 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  <th className="w-28 p-3 text-left sm:w-36">Attribute</th>
                  <th className="p-3 text-left text-foreground">{left.label}</th>
                  <th className="p-3 text-left text-foreground">{right.label}</th>
                </tr>
              </thead>
              <tbody>
                <CompareRow
                  label="Sector"
                  l={ABILITY_SECTOR_LABELS[abilitySector(left)]}
                  r={ABILITY_SECTOR_LABELS[abilitySector(right)]}
                  match={summary?.sameSector}
                />
                <CompareRow
                  label="Branch"
                  l={branchForAbility(left.label, left.description, left.group, left.key).label}
                  r={branchForAbility(right.label, right.description, right.group, right.key).label}
                  match={summary?.sameBranch}
                />
                <CompareRow
                  label="Tier"
                  l={TIER_LABELS[left.tier]}
                  r={TIER_LABELS[right.tier]}
                  match={summary?.sameTier}
                />
                <CompareRow
                  label="Group"
                  l={ABILITY_GROUP_LABELS[left.group]}
                  r={ABILITY_GROUP_LABELS[right.group]}
                  match={summary?.sameGroup}
                />
                <CompareRow
                  label="Intrinsic Rank"
                  l={`Rank ${abilityRankMeta(tierToIntrinsicRank(left.tier)).roman} · ${abilityRankMeta(tierToIntrinsicRank(left.tier)).shortTitle}`}
                  r={`Rank ${abilityRankMeta(tierToIntrinsicRank(right.tier)).roman} · ${abilityRankMeta(tierToIntrinsicRank(right.tier)).shortTitle}`}
                />
                <tr className="border-b border-border/60 last:border-0">
                  <th className="p-3 text-left align-top text-xs font-medium text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <GitBranch className="h-3.5 w-3.5" /> Upgrade chains
                    </span>
                  </th>
                  {[leftChains, rightChains].map((chains, idx) => (
                    <td key={idx} className="p-3 align-top text-xs">
                      {chains.length === 0 ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <div className="space-y-2">
                          {chains.slice(0, 3).map((lin) => {
                            const shared = summary?.sharedChainLabels.includes(lin.label);
                            return (
                              <div key={lin.id}>
                                <p
                                  className={`font-medium ${shared ? "text-accent" : "text-foreground"}`}
                                >
                                  {lin.label}
                                  {shared ? " · Shared" : ""}
                                </p>
                                <p className="mt-0.5 text-[11px] text-muted-foreground">
                                  {lin.steps
                                    .map(
                                      (step) =>
                                        baseAbilityDef(step)?.label ?? step.replace(/_/g, " "),
                                    )
                                    .join(" → ")}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          {powerCluster && (
            <ElementalClusterGraph
              title="Elemental relationship cluster"
              data={powerCluster}
              height={265}
            />
          )}

          <section
            className={
              isManga
                ? "manga-panel border-[3px] border-foreground bg-card p-4"
                : "glass rounded-2xl border border-border/70 p-4"
            }
            data-spoiler="abilities"
          >
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              <Users className="h-3.5 w-3.5 text-accent" /> Wielder Overlap
            </h3>
            {holdersMasked ? (
              <p className="mt-2 text-xs italic text-muted-foreground">
                Wielder names are hidden while the abilities spoiler mask is active.
              </p>
            ) : (
              <div className="mt-3 grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                    Only {left.label} ({summary?.leftOnlyIds.length ?? 0})
                  </p>
                  <HolderList ids={summary?.leftOnlyIds ?? []} byId={holderById} />
                </div>
                <div>
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-accent">
                    Both ({summary?.sharedHolderIds.length ?? 0})
                  </p>
                  <HolderList ids={summary?.sharedHolderIds ?? []} byId={holderById} highlight />
                </div>
                <div>
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                    Only {right.label} ({summary?.rightOnlyIds.length ?? 0})
                  </p>
                  <HolderList ids={summary?.rightOnlyIds ?? []} byId={holderById} />
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function CompareRow({
  label,
  l,
  r,
  match,
}: {
  label: string;
  l: string;
  r: string;
  match?: boolean;
}) {
  return (
    <tr className="border-b border-border/60 last:border-0">
      <th scope="row" className="p-3 text-left text-xs font-medium text-muted-foreground">
        {label}
        {match && <span className="ml-1.5 text-[10px] font-normal text-accent">Match</span>}
      </th>
      <td className={`p-3 text-xs sm:text-sm ${match ? "font-medium text-foreground" : ""}`}>
        {l}
      </td>
      <td className={`p-3 text-xs sm:text-sm ${match ? "font-medium text-foreground" : ""}`}>
        {r}
      </td>
    </tr>
  );
}

function HolderList({
  ids,
  byId,
  highlight = false,
}: {
  ids: readonly string[];
  byId: ReadonlyMap<string, { id: string; name: string }>;
  highlight?: boolean;
}) {
  if (!ids.length) return <p className="text-xs text-muted-foreground">None</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {ids.map((id) => {
        const h = byId.get(id);
        if (!h) return null;
        return (
          <Link
            key={id}
            to="/character"
            search={{ e: id }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition ${
              highlight
                ? "border-accent bg-accent/15 font-medium text-foreground"
                : "border-border bg-secondary/50 text-foreground hover:border-accent"
            }`}
          >
            <span className="grid h-4 w-4 place-items-center rounded-full bg-accent/20 text-[9px] font-bold text-accent">
              {h.name.charAt(0)}
            </span>
            {h.name}
          </Link>
        );
      })}
    </div>
  );
}
