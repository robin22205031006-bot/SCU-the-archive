import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Plus, Radio, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { useIsAdmin } from "@/hooks/use-admin";
import { useAbilityHolders, useAllHubAbilities } from "@/hooks/use-ability-registry";
import { useAbilityLineages } from "@/hooks/use-ability-lineages";
import { invalidateArchive } from "@/lib/archive-sync";
import { useAppMotion } from "@/hooks/use-app-motion";
import { useProgressiveList } from "@/hooks/use-progressive-list";
import {
  ABILITY_GROUP_LABELS,
  TIER_ORDER,
  abilityDef,
  normalizeAbilityKey,
  type AbilityGroup,
  type AbilityTier,
} from "@/lib/abilities";
import {
  ABILITY_RANKS,
  ABILITY_RANK_META,
  clampDbAbilityLevel,
  parseAbilityRank,
  tierToIntrinsicRank,
  type AbilityEmblemRank,
} from "@/lib/ability-rank";
import { useSpoilerMask } from "@/lib/spoiler-mask";
import {
  ABILITY_FX_LINEAGES_KEY,
  TIER_POWER,
  abilityFxRecipe,
  lineageFor,
  simulateCombat,
  type FxLineage,
  type FxMotif,
} from "@/lib/ability-fx";
import {
  collectAvailableMotifs,
  filterAndSortFxAbilities,
  formatMotifLabel,
  type FxSortMode,
} from "@/lib/ability-fx-filter";
import { AbilityFxCanvas } from "@/components/ability-fx-canvas";
import { AbilityFxShowcase } from "@/components/ability-fx-showcase";
import { AbilityRankEmblem } from "@/components/ability-rank-emblem";
import { AbilityHoldersChips, useAbilityHolderSummary } from "@/components/ability-holders-chips";
import { AbilityImpactOverlay } from "@/components/ability-impact-overlay";
import {
  isHighTierAbility,
  useOptionalAbilityContext,
  type AbilityImpactState,
} from "@/context/AbilityContext";

const CODEX_EASE = [0.2, 0.8, 0.2, 1] as const;

const codexSelect =
  "h-9 rounded-full border border-[#c9d0e2] bg-white px-3.5 text-sm text-[#161923] transition-colors focus-visible:border-[#6b4fc4] focus-visible:outline-none dark:border-[#262c3e] dark:bg-[#11141d] dark:text-[#eaf0ff] dark:focus-visible:border-[#b79cff]";

const FxCard = memo(function FxCard({
  k,
  previewRank,
  performanceMode,
  holdersMasked,
  onOpen,
}: {
  k: string;
  previewRank?: AbilityEmblemRank | undefined;
  performanceMode?: boolean | undefined;
  holdersMasked: boolean;
  onOpen: (k: string) => void;
}) {
  const [hot, setHot] = useState(false);
  const d = abilityDef(k);
  const recipe = useMemo(() => abilityFxRecipe(k, previewRank), [k, previewRank]);
  const displayRank = previewRank ?? tierToIntrinsicRank(d.tier);
  const { entities, canonFallbacks, totalCount } = useAbilityHolderSummary(k);
  const summary = d.description ?? recipe.note;
  const wielderNames = useMemo(
    () => [...entities.map((e) => e.name), ...canonFallbacks],
    [entities, canonFallbacks],
  );
  const wielderPreview =
    !holdersMasked && wielderNames.length > 0
      ? wielderNames.slice(0, 2).join(", ") + (totalCount > 2 ? ` +${totalCount - 2}` : "")
      : null;

  return (
    <button
      type="button"
      onClick={() => onOpen(k)}
      onMouseEnter={() => setHot(true)}
      onMouseLeave={() => setHot(false)}
      onFocus={() => setHot(true)}
      onBlur={() => setHot(false)}
      className="group flex flex-col overflow-hidden rounded-[20px] border border-[#c9d0e2] bg-white text-left transition-[border-color,transform,box-shadow] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] hover:-translate-y-0.5 hover:border-[#6b4fc4]/70 hover:shadow-[0_12px_30px_-14px_rgba(107,79,196,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b79cff] dark:border-[#262c3e] dark:bg-[#11141d] dark:hover:border-[#b79cff]/60 dark:hover:shadow-[0_14px_34px_-16px_rgba(183,156,255,0.28)] [contain:layout_style]"
    >
      <div className="relative aspect-square w-full overflow-hidden border-b border-[#c9d0e2]/70 bg-[#090b11] dark:border-[#262c3e]/80">
        <AbilityFxCanvas
          recipe={recipe}
          rank={displayRank}
          playing={hot}
          performanceMode={performanceMode}
          label={`${d.label} astrolabe preview`}
          className="transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-[1.03] motion-reduce:transform-none"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-3 h-2.5 w-2.5 rotate-45 rounded-[2px] ring-2 ring-[#090b11]/70"
          style={{
            background: `linear-gradient(135deg, ${recipe.palette[2] ?? "#eadfff"}, ${recipe.palette[0]})`,
          }}
        />
      </div>

      <div className="grid flex-1 content-start gap-1.5 p-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="truncate font-[family-name:'Cormorant_Garamond',Georgia,serif] text-lg font-semibold leading-tight text-[#161923] dark:text-[#f3eeff]">
            {d.label}
          </h3>
          <span className="shrink-0 font-mono text-[11px] font-medium tabular-nums text-[#5e42b8] dark:text-[#b79cff]">
            {ABILITY_RANK_META[displayRank].roman}
          </span>
        </div>

        <p className="text-[11px] text-[#5a6378] dark:text-[#98a2bc]">
          {d.tier} · {formatMotifLabel(recipe.motif)} · {recipe.power}/8
        </p>

        {summary && (
          <p className="line-clamp-2 text-xs leading-relaxed text-[#434b5f] dark:text-[#c7d0e6]">
            {summary}
          </p>
        )}

        {wielderPreview && (
          <p className="mt-auto truncate pt-1 text-[11px] text-[#5e42b8]/90 dark:text-[#eadfff]/75">
            {wielderPreview}
          </p>
        )}
      </div>
    </button>
  );
});

export function FxLibrary({
  initialAbility,
  onSimulate,
}: {
  initialAbility?: string | undefined;
  onSimulate?: ((key: string) => void) | undefined;
}) {
  const ctx = useOptionalAbilityContext();
  const allDefs = useAllHubAbilities();
  const { holdersMap, canonNamesMap } = useAbilityHolders();
  const holdersMasked = useSpoilerMask("abilities");
  const [q, setQ] = useState("");
  const deferredQ = useDeferredValue(q);
  const [tier, setTier] = useState<"all" | AbilityTier>("all");
  const [group, setGroup] = useState<"all" | AbilityGroup>("all");
  const [motif, setMotif] = useState<"all" | FxMotif>("all");
  const [sortMode, setSortMode] = useState<FxSortMode>("tier");
  const [previewRank, setPreviewRank] = useState<AbilityEmblemRank | undefined>(undefined);
  const [localPerformanceMode, setLocalPerformanceMode] = useState(false);
  const performanceMode = ctx ? ctx.performanceMode : localPerformanceMode;
  const [open, setOpen] = useState<string | null>(() =>
    initialAbility ? abilityDef(initialAbility).key : null,
  );

  useEffect(() => {
    if (initialAbility) {
      setOpen(abilityDef(initialAbility).key);
    }
  }, [initialAbility]);

  const handleOpen = useCallback(
    (k: string) => {
      setOpen(k);
      ctx?.selectAbility(k, { rank: previewRank });
    },
    [ctx, previewRank],
  );

  const recipeMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof abilityFxRecipe>>();
    for (const d of allDefs) {
      map.set(d.key, abilityFxRecipe(d.key));
    }
    return map;
  }, [allDefs]);

  const availableMotifs = useMemo(
    () => collectAvailableMotifs(allDefs, (k) => recipeMap.get(k) ?? abilityFxRecipe(k)),
    [allDefs, recipeMap],
  );

  const getWielderNames = useCallback(
    (nk: string) => [
      ...(holdersMap.get(nk) ?? []).map((e) => e.name),
      ...(canonNamesMap.get(nk) ?? []),
    ],
    [holdersMap, canonNamesMap],
  );

  const defs = useMemo(
    () =>
      filterAndSortFxAbilities(allDefs, {
        query: deferredQ,
        tier,
        group,
        motif,
        sort: sortMode,
        holdersMasked,
        getRecipe: (k) => recipeMap.get(k) ?? abilityFxRecipe(k),
        getWielderNames,
      }),
    [allDefs, deferredQ, tier, group, motif, sortMode, holdersMasked, recipeMap, getWielderNames],
  );

  const hasFilters =
    q.trim() !== "" || tier !== "all" || group !== "all" || motif !== "all" || sortMode !== "tier";

  const clearFilters = () => {
    setQ("");
    setTier("all");
    setGroup("all");
    setMotif("all");
    setSortMode("tier");
  };

  const {
    visible: visibleDefs,
    sentinelRef,
    done,
  } = useProgressiveList(defs, {
    initial: 16,
    step: 16,
    resetKey: `${deferredQ}|${tier}|${group}|${motif}|${sortMode}|${previewRank ?? "auto"}`,
  });

  return (
    <section className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#c9d0e2] bg-white p-3 dark:border-[#262c3e] dark:bg-[#11141d]">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search abilities, lore, or wielders…"
          className="h-9 max-w-xs rounded-full border-[#c9d0e2] bg-[#f3f5fb] px-4 text-sm text-[#161923] placeholder:text-[#5a6378] focus-visible:border-[#6b4fc4] dark:border-[#262c3e] dark:bg-[#090b11] dark:text-[#eaf0ff] dark:placeholder:text-[#98a2bc] dark:focus-visible:border-[#b79cff]"
          aria-label="Search abilities"
        />
        <select
          className={codexSelect}
          value={tier}
          onChange={(e) => setTier(e.target.value as typeof tier)}
          aria-label="Filter by tier"
        >
          <option value="all">All tiers</option>
          {TIER_ORDER.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          className={codexSelect}
          value={group}
          onChange={(e) => setGroup(e.target.value as typeof group)}
          aria-label="Filter by category"
        >
          <option value="all">All categories</option>
          {(Object.entries(ABILITY_GROUP_LABELS) as [AbilityGroup, string][]).map(([g, label]) => (
            <option key={g} value={g}>
              {label}
            </option>
          ))}
        </select>
        <select
          className={codexSelect}
          value={motif}
          onChange={(e) => setMotif(e.target.value as "all" | FxMotif)}
          aria-label="Filter by FX motif"
        >
          <option value="all">All motifs</option>
          {availableMotifs.map((m) => (
            <option key={m} value={m}>
              {formatMotifLabel(m)}
            </option>
          ))}
        </select>
        <select
          className={codexSelect}
          value={sortMode}
          onChange={(e) => setSortMode(e.target.value as FxSortMode)}
          aria-label="Sort abilities"
        >
          <option value="tier">Sort: Tier</option>
          <option value="power">Sort: Power</option>
          <option value="name">Sort: A–Z</option>
        </select>
        <select
          className={codexSelect}
          value={previewRank ?? "auto"}
          onChange={(e) =>
            setPreviewRank(e.target.value === "auto" ? undefined : parseAbilityRank(e.target.value))
          }
          aria-label="Preview rank"
        >
          <option value="auto">Rank: Auto by tier</option>
          {ABILITY_RANKS.map((r) => (
            <option key={r} value={r}>
              {ABILITY_RANK_META[r].label}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-pressed={performanceMode}
          title="Simplify astrolabe rays and frame rate for smoother low-end scrolling"
          onClick={() => {
            if (ctx) ctx.setPerformanceMode((p) => !p);
            else setLocalPerformanceMode((p) => !p);
          }}
          className={`h-9 rounded-full border px-3.5 text-xs font-medium transition-colors ${
            performanceMode
              ? "border-[#6b4fc4] bg-[#6b4fc4]/12 text-[#5e42b8] dark:border-[#b79cff] dark:bg-[#b79cff]/18 dark:text-[#eadfff]"
              : "border-[#c9d0e2] text-[#5a6378] hover:text-[#161923] dark:border-[#262c3e] dark:text-[#98a2bc] dark:hover:text-[#eaf0ff]"
          }`}
        >
          {performanceMode ? "Quiet FX: On" : "Quiet FX"}
        </button>
        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="h-9 rounded-full border border-[#c9d0e2] px-3.5 text-xs font-medium text-[#5e42b8] transition-colors hover:border-[#6b4fc4] dark:border-[#262c3e] dark:text-[#b79cff] dark:hover:border-[#b79cff]"
          >
            Clear filters
          </button>
        )}
        <span className="ml-auto text-xs text-[#5a6378] dark:text-[#98a2bc]">
          {defs.length} {defs.length === 1 ? "plate" : "plates"} · hover to animate
        </span>
      </div>

      {defs.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-[#c9d0e2] bg-[#f3f5fb]/70 p-8 text-center dark:border-[#262c3e] dark:bg-[#11141d]/60">
          <p className="text-sm text-[#434b5f] dark:text-[#c7d0e6]">
            No ability plates match your current filters.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-3 rounded-full border border-[#6b4fc4] bg-[#6b4fc4]/10 px-4 py-1.5 text-xs font-medium text-[#5e42b8] transition-colors hover:bg-[#6b4fc4]/20 dark:border-[#b79cff] dark:bg-[#b79cff]/15 dark:text-[#eadfff]"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {visibleDefs.map((d) => (
            <FxCard
              key={d.key}
              k={d.key}
              previewRank={previewRank}
              performanceMode={performanceMode}
              holdersMasked={holdersMasked}
              onOpen={handleOpen}
            />
          ))}
        </div>
      )}

      {!done && (
        <div
          ref={sentinelRef}
          aria-live="polite"
          className="flex items-center justify-center py-4 text-xs tracking-wide text-[#5a6378] dark:text-[#98a2bc]"
        >
          Showing {visibleDefs.length} of {defs.length} plates · scroll for more
        </div>
      )}

      <AbilityFxShowcase
        name={open ?? "lightning"}
        initialRank={previewRank}
        open={!!open}
        onOpenChange={(o) => !o && setOpen(null)}
        onSimulate={onSimulate}
      />
    </section>
  );
}

export function FxChains({ onSimulate }: { onSimulate?: ((key: string) => void) | undefined }) {
  const ctx = useOptionalAbilityContext();
  const defs = useAllHubAbilities();
  const lineages = useAbilityLineages();
  const admin = useIsAdmin();
  const qc = useQueryClient();
  const [draft, setDraft] = useState<FxLineage[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [previewKey, setPreviewKey] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const list = draft ?? lineages;
  const chained = new Set(list.flatMap((l) => l.steps));
  const unchained = defs.filter((d) => !chained.has(d.key) && d.tier !== "Role");
  const edit = (fn: (l: FxLineage[]) => FxLineage[]) => setDraft(fn(structuredClone(list)));

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("app_settings").upsert({
      key: ABILITY_FX_LINEAGES_KEY,
      value: { lineages: list } as unknown as NonNullable<Json>,
      updated_at: new Date().toISOString(),
    });
    setSaving(false);
    if (error) {
      toast.error(`Could not save chains: ${error.message}`);
      return;
    }
    await invalidateArchive(qc);
    setDraft(null);
    toast.success("Ascension chains saved");
  };

  return (
    <section className="grid gap-4">
      {admin && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#c9d0e2] bg-white p-3 dark:border-[#262c3e] dark:bg-[#11141d]">
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              edit((l) => [...l, { id: `chain-${Date.now()}`, label: "New chain", steps: [] }])
            }
          >
            <Plus className="mr-1 h-4 w-4" />
            New chain
          </Button>
          {draft && (
            <>
              <Button size="sm" onClick={save} disabled={saving}>
                <Save className="mr-1 h-4 w-4" />
                {saving ? "Saving…" : "Save chains"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmDiscard(true)}>
                Discard
              </Button>
            </>
          )}
          <span className="text-xs text-[#5a6378] dark:text-[#98a2bc]">
            Select any node along a lineage to inspect its plate and lore.
          </span>
        </div>
      )}

      {list.map((l, li) => (
        <div
          key={l.id}
          className="grid gap-3 rounded-[20px] border border-[#c9d0e2] bg-white p-4 dark:border-[#262c3e] dark:bg-[#11141d] sm:p-5"
        >
          <div className="flex items-center gap-2">
            {admin ? (
              <Input
                value={l.label}
                onChange={(e) =>
                  edit((x) => {
                    x[li]!.label = e.target.value;
                    return x;
                  })
                }
                className="h-9 max-w-sm border-[#c9d0e2] bg-[#f3f5fb] dark:border-[#262c3e] dark:bg-[#090b11]"
                aria-label="Chain name"
              />
            ) : (
              <h3 className="font-[family-name:'Cormorant_Garamond',Georgia,serif] text-2xl font-semibold text-[#161923] dark:text-[#f3eeff]">
                {l.label}
              </h3>
            )}
            <span className="ml-auto text-xs tabular-nums text-[#5a6378] dark:text-[#98a2bc]">
              {l.steps.length} {l.steps.length === 1 ? "stage" : "stages"}
            </span>
            {admin && (
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                aria-label="Delete chain"
                onClick={() => edit((x) => x.filter((_, i) => i !== li))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>

          <ol className="flex flex-wrap items-stretch gap-2">
            {l.steps.map((k, si) => {
              const stepDef = abilityDef(k);
              const stepRec = abilityFxRecipe(k);
              const stepNote = stepDef.description ?? stepRec.note;
              return (
                <li key={`${k}-${si}`} className="flex items-center gap-2">
                  {si > 0 && (
                    <span
                      aria-hidden="true"
                      className="h-px w-4 bg-gradient-to-r from-[#b79cff]/40 to-[#b79cff] dark:from-[#b79cff]/30 dark:to-[#eadfff]/75"
                    />
                  )}
                  <div className="group flex items-start gap-2 rounded-2xl border border-[#c9d0e2] bg-[#f3f5fb] px-3 py-2 transition-colors hover:border-[#6b4fc4] dark:border-[#262c3e] dark:bg-[#171b27] dark:hover:border-[#b79cff]/70">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-2.5 w-2.5 shrink-0 rotate-45 rounded-[2px]"
                      style={{
                        background: `linear-gradient(135deg, ${stepRec.palette[2] ?? "#eadfff"}, ${stepRec.palette[0]})`,
                      }}
                    />
                    <div className="grid gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewKey(k);
                          ctx?.selectAbility(k);
                        }}
                        className="text-left font-[family-name:'Cormorant_Garamond',Georgia,serif] text-lg font-semibold leading-tight text-[#161923] transition-colors hover:text-[#5e42b8] dark:text-[#f3eeff] dark:hover:text-[#eadfff]"
                      >
                        {stepDef.label}
                      </button>
                      <span className="text-[11px] text-[#5a6378] dark:text-[#98a2bc]">
                        {stepDef.tier} · Power {stepRec.power}/8
                      </span>
                      {stepNote && (
                        <span className="line-clamp-1 max-w-[22ch] text-[11px] text-[#434b5f] dark:text-[#c7d0e6]">
                          {stepNote}
                        </span>
                      )}
                    </div>
                    {admin && (
                      <div className="ml-1 flex items-center gap-0.5 self-center">
                        <button
                          aria-label="Move earlier"
                          disabled={si === 0}
                          onClick={() =>
                            edit((x) => {
                              const s = x[li]!.steps;
                              [s[si - 1], s[si]] = [s[si]!, s[si - 1]!];
                              return x;
                            })
                          }
                          className="p-0.5 text-[#5a6378] hover:text-[#161923] disabled:opacity-30 dark:text-[#98a2bc] dark:hover:text-[#eaf0ff]"
                        >
                          <ArrowUp className="h-3 w-3 -rotate-90" />
                        </button>
                        <button
                          aria-label="Move later"
                          disabled={si === l.steps.length - 1}
                          onClick={() =>
                            edit((x) => {
                              const s = x[li]!.steps;
                              [s[si + 1], s[si]] = [s[si]!, s[si + 1]!];
                              return x;
                            })
                          }
                          className="p-0.5 text-[#5a6378] hover:text-[#161923] disabled:opacity-30 dark:text-[#98a2bc] dark:hover:text-[#eaf0ff]"
                        >
                          <ArrowDown className="h-3 w-3 -rotate-90" />
                        </button>
                        <button
                          aria-label="Remove step"
                          onClick={() =>
                            edit((x) => {
                              x[li]!.steps.splice(si, 1);
                              return x;
                            })
                          }
                          className="p-0.5 text-[#5a6378] hover:text-destructive dark:text-[#98a2bc]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
            {admin && (
              <li className="flex items-center">
                <select
                  className={`${codexSelect} h-9 text-xs`}
                  value=""
                  aria-label="Add step"
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v)
                      edit((x) => {
                        x[li]!.steps.push(v);
                        return x;
                      });
                  }}
                >
                  <option value="">+ Add stage</option>
                  {defs.map((d) => (
                    <option key={d.key} value={d.key}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </li>
            )}
          </ol>
        </div>
      ))}

      <div className="rounded-[20px] border border-dashed border-[#c9d0e2] bg-[#f3f5fb]/70 p-4 dark:border-[#262c3e] dark:bg-[#11141d]/60">
        <h3 className="mb-2.5 font-[family-name:'Cormorant_Garamond',Georgia,serif] text-xl font-semibold text-[#161923] dark:text-[#f3eeff]">
          Standalone abilities ({unchained.length})
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {unchained.length === 0 ? (
            <span className="text-xs text-[#5a6378] dark:text-[#98a2bc]">
              Every non-Role hub ability is linked in an ascension or affinity chain.
            </span>
          ) : (
            unchained.map((d) => (
              <button
                type="button"
                key={d.key}
                onClick={() => {
                  setPreviewKey(d.key);
                  ctx?.selectAbility(d.key);
                }}
                className="rounded-full border border-[#c9d0e2] bg-white px-3 py-1 text-xs text-[#434b5f] transition-colors hover:border-[#6b4fc4] hover:text-[#161923] dark:border-[#262c3e] dark:bg-[#171b27] dark:text-[#c7d0e6] dark:hover:border-[#b79cff] dark:hover:text-[#f3eeff]"
              >
                {d.label}
              </button>
            ))
          )}
        </div>
      </div>

      <AbilityFxShowcase
        name={previewKey ?? "lightning"}
        open={!!previewKey}
        onOpenChange={(o) => !o && setPreviewKey(null)}
        onSimulate={onSimulate}
      />
      <ConfirmDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        variant="warning"
        title="Discard unsaved chain edits?"
        description="Your unsaved changes to ability ascension chains will be lost."
        confirmLabel="Discard"
        onConfirm={() => {
          setDraft(null);
          setConfirmDiscard(false);
        }}
      />
    </section>
  );
}

function MetricBar({
  label,
  value,
  accent,
  animated,
}: {
  label: string;
  value: number;
  accent: string;
  animated: boolean;
}) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between text-xs">
        <span className="text-[#5a6378] dark:text-[#98a2bc]">{label}</span>
        <span className="font-mono text-xs font-medium tabular-nums text-[#161923] dark:text-[#eaf0ff]">
          {value}
        </span>
      </div>
      <div className="relative h-2 overflow-hidden rounded-full bg-[#e3e7f2] dark:bg-[#1e2333]">
        <motion.div
          className="h-full rounded-full"
          style={{
            background: `linear-gradient(90deg, color-mix(in srgb, ${accent} 65%, #b79cff), ${accent})`,
          }}
          initial={false}
          animate={{ width: `${value}%` }}
          transition={animated ? { duration: 0.45, ease: CODEX_EASE } : { duration: 0 }}
        />
      </div>
    </div>
  );
}

export function FxSimulator({ initialKey }: { initialKey?: string | undefined }) {
  const ctx = useOptionalAbilityContext();
  const { motionActive } = useAppMotion();
  const holdersMasked = useSpoilerMask("abilities");
  const { holdersMap } = useAbilityHolders();
  const hubAbilities = useAllHubAbilities();
  const defs = useMemo(
    () => [...hubAbilities].sort((a, b) => a.label.localeCompare(b.label)),
    [hubAbilities],
  );
  const initialResolved = initialKey
    ? abilityDef(initialKey).key
    : (ctx?.abilityKey ?? "red_lightning");

  const [localK, setLocalK] = useState(initialResolved);
  const [localRank, setLocalRank] = useState<AbilityEmblemRank>(() =>
    ctx && ctx.abilityKey === initialResolved
      ? ctx.rank
      : tierToIntrinsicRank(abilityDef(initialResolved).tier),
  );
  const [localImpact, setLocalImpact] = useState<AbilityImpactState | null>(null);
  const impactTimerRef = useRef<number | null>(null);
  const impactSeqRef = useRef(0);

  const firePulse = useCallback(
    (key: string, rank: AbilityEmblemRank, force = false) => {
      const def = abilityDef(key);
      if (!force && !isHighTierAbility(def.tier, rank)) return;
      if (ctx) {
        ctx.triggerAbilityImpact({
          abilityKey: def.key,
          rank,
          force,
          reason: force ? "manual" : "high-tier",
        });
        return;
      }
      if (impactTimerRef.current !== null) window.clearTimeout(impactTimerRef.current);
      impactSeqRef.current += 1;
      setLocalImpact({
        id: impactSeqRef.current,
        active: true,
        abilityKey: def.key,
        label: def.label,
        color: def.color,
        tier: def.tier,
        rank,
        reason: force ? "manual" : "high-tier",
        startedAt: Date.now(),
      });
      impactTimerRef.current = window.setTimeout(() => {
        setLocalImpact(null);
        impactTimerRef.current = null;
      }, 1500);
    },
    [ctx],
  );

  useEffect(
    () => () => {
      if (impactTimerRef.current !== null) window.clearTimeout(impactTimerRef.current);
    },
    [],
  );

  const ctxAbilityKey = ctx?.abilityKey;
  const ctxRank = ctx?.rank;
  useEffect(() => {
    if (!initialKey) return;
    const d = abilityDef(initialKey);
    const nextRank = ctxAbilityKey === d.key && ctxRank ? ctxRank : tierToIntrinsicRank(d.tier);
    setLocalK((prev) => (prev === d.key ? prev : d.key));
    setLocalRank((prev) => (prev === nextRank ? prev : nextRank));
  }, [initialKey, ctxAbilityKey, ctxRank]);

  const k = ctx ? ctx.abilityKey : localK;
  const activeRank: AbilityEmblemRank = ctx ? ctx.rank : localRank;
  const activeImpact = ctx ? ctx.abilityImpact : localImpact;
  const [localPerfMode, setLocalPerfMode] = useState(false);
  const [localBoosted, setLocalBoosted] = useState(false);
  const amplified = ctx ? ctx.boosted : localBoosted;
  const simPerformanceMode = ctx ? ctx.performanceMode : localPerfMode;
  const [tier, setTier] = useState<AbilityTier>(() => {
    const t0 = abilityDef(k).tier;
    return t0 === "Role" ? "Standard" : t0;
  });

  useEffect(() => {
    const t0 = abilityDef(k).tier;
    setTier(t0 === "Role" ? "Standard" : t0);
  }, [k]);

  const lineages = useAbilityLineages();
  const activeDef = abilityDef(k);
  const base = useMemo(() => abilityFxRecipe(k, activeRank), [k, activeRank]);
  const tierOffset = TIER_POWER[tier] - (TIER_POWER[activeDef.tier] ?? 2);
  const recipe = useMemo(
    () => ({ ...base, power: Math.max(1, Math.min(8, base.power + tierOffset)) }),
    [base, tierOffset],
  );
  const st = simulateCombat(k, tier, activeRank);
  const col = recipe.palette[0];
  const lineage = lineageFor(lineages, k);
  const wielders = useMemo(
    () => holdersMap.get(normalizeAbilityKey(activeDef.key)) ?? [],
    [holdersMap, activeDef.key],
  );
  const selectedProgression = useMemo(
    () =>
      ctx?.selectedEntityId
        ? ctx.getCharacterSeasonProgression(ctx.selectedEntityId, activeDef.key)
        : [],
    [ctx, activeDef.key],
  );
  const impactOnCanvas = Boolean(activeImpact?.active && activeImpact.abilityKey === activeDef.key);
  const reach = 12 + st.range * 0.34;
  const dash = st.mobility * 0.28;

  return (
    <section className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-start">
      <div className="grid gap-3.5">
        <div className="relative aspect-square w-full overflow-hidden rounded-[24px] border border-[#c9d0e2] bg-[#090b11] dark:border-[#262c3e]">
          <AbilityFxCanvas
            recipe={recipe}
            abilityKey={activeDef.key}
            rank={activeRank}
            boosted={amplified}
            impactActive={impactOnCanvas}
            performanceMode={simPerformanceMode}
            label={`${activeDef.label} at ${tier} tier`}
          />
          {impactOnCanvas && <AbilityImpactOverlay impact={activeImpact} />}
        </div>

        <div className="grid gap-3 rounded-[20px] border border-[#c9d0e2] bg-white p-4 dark:border-[#262c3e] dark:bg-[#11141d]">
          <div className="flex flex-wrap gap-2">
            <select
              className={`${codexSelect} min-w-0 flex-1`}
              value={k}
              onChange={(e) => {
                const nextDef = abilityDef(e.target.value);
                const nextRank = tierToIntrinsicRank(nextDef.tier);
                setLocalK(nextDef.key);
                setLocalRank(nextRank);
                if (ctx) {
                  ctx.selectAbility(nextDef.key, { rank: nextRank });
                } else {
                  firePulse(nextDef.key, nextRank);
                }
              }}
              aria-label="Ability"
            >
              {defs.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.label}
                </option>
              ))}
            </select>
            <select
              className={codexSelect}
              value={tier}
              onChange={(e) => setTier(e.target.value as AbilityTier)}
              aria-label="Tier"
            >
              {TIER_ORDER.filter((t) => t !== "Role").map((t) => (
                <option key={t} value={t}>
                  {t} ({TIER_POWER[t]}/8)
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Mastery rank"
              className="inline-flex items-center gap-0.5 rounded-full border border-[#c9d0e2] bg-[#f3f5fb] p-0.5 dark:border-[#262c3e] dark:bg-[#090b11]"
            >
              {ABILITY_RANKS.map((r) => {
                const active = activeRank === r;
                return (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={active}
                    title={ABILITY_RANK_META[r].label}
                    onClick={() => {
                      setLocalRank(r);
                      if (ctx) ctx.setRank(r, { triggerImpact: false });
                    }}
                    className={`rounded-full px-3 py-1 font-mono text-xs font-medium transition-colors ${
                      active
                        ? "bg-[linear-gradient(135deg,#b79cff,#eadfff)] text-[#0a0c12]"
                        : "text-[#5a6378] hover:text-[#161923] dark:text-[#98a2bc] dark:hover:text-[#eaf0ff]"
                    }`}
                  >
                    {ABILITY_RANK_META[r].roman}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => firePulse(k, activeRank, true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#6b4fc4]/50 bg-[#6b4fc4]/10 px-3 text-xs font-medium text-[#5e42b8] transition-colors hover:bg-[#6b4fc4]/18 dark:border-[#b79cff]/50 dark:bg-[#b79cff]/14 dark:text-[#eadfff] dark:hover:bg-[#b79cff]/24"
              >
                <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                Pulse
              </button>
              <button
                type="button"
                aria-pressed={amplified}
                onClick={() => {
                  if (ctx) ctx.setBoosted((b) => !b);
                  else setLocalBoosted((b) => !b);
                }}
                className={`h-8 rounded-full border px-3 text-xs font-medium transition-colors ${
                  amplified
                    ? "border-[#6b4fc4] bg-[#6b4fc4]/15 text-[#5e42b8] dark:border-[#eadfff]/70 dark:bg-[#eadfff]/16 dark:text-[#f3eeff]"
                    : "border-[#c9d0e2] text-[#5a6378] hover:text-[#161923] dark:border-[#262c3e] dark:text-[#98a2bc] dark:hover:text-[#eaf0ff]"
                }`}
              >
                {amplified ? "Amplified" : "Amplify"}
              </button>
              <button
                type="button"
                aria-pressed={simPerformanceMode}
                onClick={() => {
                  if (ctx) ctx.setPerformanceMode((p) => !p);
                  else setLocalPerfMode((p) => !p);
                }}
                className={`h-8 rounded-full border px-3 text-xs font-medium transition-colors ${
                  simPerformanceMode
                    ? "border-[#6b4fc4] bg-[#6b4fc4]/15 text-[#5e42b8] dark:border-[#b79cff] dark:bg-[#b79cff]/16 dark:text-[#eadfff]"
                    : "border-[#c9d0e2] text-[#5a6378] hover:text-[#161923] dark:border-[#262c3e] dark:text-[#98a2bc] dark:hover:text-[#eaf0ff]"
                }`}
              >
                {simPerformanceMode ? "Quiet FX: On" : "Quiet FX"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid content-start gap-5 rounded-[24px] border border-[#c9d0e2] bg-white p-5 dark:border-[#262c3e] dark:bg-[#11141d] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="grid gap-1">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#5e42b8] dark:text-[#b79cff]">
              {ABILITY_GROUP_LABELS[activeDef.group]}
              {lineage ? ` · ${lineage.label}` : ""}
            </p>
            <h2 className="font-[family-name:'Cormorant_Garamond',Georgia,serif] text-3xl font-semibold leading-tight text-[#161923] dark:text-[#f3eeff]">
              {activeDef.label}
            </h2>
            <p className="text-xs text-[#5a6378] dark:text-[#98a2bc]">
              {st.role} · Rank {ABILITY_RANK_META[activeRank].roman} (
              {ABILITY_RANK_META[activeRank].shortTitle}) · Effective reach ≈ {st.meters} m
            </p>
          </div>
          <AbilityRankEmblem
            ability={activeDef.key}
            rank={activeRank}
            size="sm"
            onRankChange={(nextRank) => setLocalRank(nextRank)}
          />
        </div>

        {(activeDef.description || base.note) && (
          <div className="grid gap-1.5 border-y border-[#c9d0e2]/70 py-3.5 text-sm dark:border-[#262c3e]">
            {activeDef.description && (
              <p className="leading-relaxed text-[#161923] dark:text-[#eaf0ff]">
                {activeDef.description}
              </p>
            )}
            {base.note && base.note !== activeDef.description && (
              <p className="text-xs text-[#5a6378] dark:text-[#98a2bc]">
                Visual motif: {base.note}
              </p>
            )}
          </div>
        )}

        {!holdersMasked && wielders.length > 0 && ctx && (
          <div className="grid gap-2">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#5a6378] dark:text-[#98a2bc]">
              Wielders
            </p>
            <div className="flex flex-wrap gap-1.5">
              {wielders.map((w) => {
                const assigned = ctx.resolveCharacterRank(w.id, activeDef.key);
                const isSel = ctx.selectedEntityId === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => ctx.selectWielder(isSel ? null : w.id)}
                    className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                      isSel
                        ? "border-[#6b4fc4] bg-[#6b4fc4]/12 font-medium text-[#5e42b8] dark:border-[#b79cff] dark:bg-[#b79cff]/18 dark:text-[#eadfff]"
                        : "border-[#c9d0e2] text-[#434b5f] hover:border-[#6b4fc4]/60 dark:border-[#262c3e] dark:text-[#c7d0e6] dark:hover:border-[#b79cff]/60"
                    }`}
                  >
                    {w.name}
                    {assigned ? ` · ${ABILITY_RANK_META[assigned].roman}` : ""}
                  </button>
                );
              })}
            </div>
            {ctx.selectedEntityId && selectedProgression.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
                {selectedProgression.map((step, idx) => (
                  <span key={step.id} className="inline-flex items-center gap-1">
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-[#98a2bc]">
                        →
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        ctx.setSeasonScope(step.seriesId, step.seasonNumber);
                        ctx.setRank(step.level, {
                          triggerImpact: false,
                          celebrateOnApex: false,
                        });
                      }}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] transition-colors ${
                        ctx.selectedSeriesId === step.seriesId &&
                        ctx.selectedSeasonNumber === step.seasonNumber
                          ? "border-[#6b4fc4] bg-[#6b4fc4]/12 text-[#5e42b8] dark:border-[#b79cff] dark:bg-[#b79cff]/16 dark:text-[#eadfff]"
                          : "border-[#c9d0e2] text-[#5a6378] dark:border-[#262c3e] dark:text-[#98a2bc]"
                      }`}
                    >
                      {step.seriesId ? step.seriesTitle : "Base"}
                      {step.seasonNumber != null ? ` S${step.seasonNumber}` : ""} ·{" "}
                      {ABILITY_RANK_META[clampDbAbilityLevel(step.level)].roman}
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <AbilityHoldersChips abilityKey={activeDef.key} />

        <div className="grid gap-3">
          <MetricBar label="Damage" value={st.damage} accent={col} animated={motionActive} />
          <MetricBar label="Speed" value={st.speed} accent={col} animated={motionActive} />
          <MetricBar label="Range" value={st.range} accent={col} animated={motionActive} />
          <MetricBar label="Mobility" value={st.mobility} accent={col} animated={motionActive} />
        </div>

        <div className="grid gap-2">
          <div className="flex items-baseline justify-between text-xs">
            <span className="text-[#5a6378] dark:text-[#98a2bc]">Engagement range</span>
            <span className="font-mono tabular-nums text-[#161923] dark:text-[#eaf0ff]">
              ≈ {st.meters} m
            </span>
          </div>
          <svg
            viewBox="0 0 100 48"
            className="w-full rounded-2xl border border-[#c9d0e2] bg-[#f3f5fb] dark:border-[#262c3e] dark:bg-[#090b11]"
            role="img"
            aria-label={`Positioning: reach ${st.meters} metres`}
          >
            <line
              x1="6"
              y1="24"
              x2="94"
              y2="24"
              className="stroke-[#c9d0e2] dark:stroke-[#262c3e]"
              strokeDasharray="1.5 2"
              strokeWidth="0.7"
            />
            <motion.circle
              cx="16"
              cy="24"
              initial={false}
              animate={{ r: reach }}
              fill={col}
              fillOpacity="0.1"
              stroke={col}
              strokeOpacity="0.55"
              strokeWidth="0.8"
              transition={motionActive ? { duration: 0.45, ease: CODEX_EASE } : { duration: 0 }}
            />
            <motion.circle
              cx="16"
              cy="24"
              initial={false}
              animate={{ r: Math.max(4, dash) }}
              fill="none"
              stroke="#b79cff"
              strokeOpacity="0.45"
              strokeDasharray="1.4 1.4"
              strokeWidth="0.6"
              transition={motionActive ? { duration: 0.45, ease: CODEX_EASE } : { duration: 0 }}
            />
            <polygon points="16,21 19,24 16,27 13,24" fill={col} />
            <polygon
              points="82,21.5 84.5,24 82,26.5 79.5,24"
              className="fill-[#5a6378] dark:fill-[#98a2bc]"
            />
            <text
              x="16"
              y="39"
              textAnchor="middle"
              className="fill-[#161923] dark:fill-[#eaf0ff]"
              fontSize="4.2"
            >
              Wielder
            </text>
            <text
              x="82"
              y="39"
              textAnchor="middle"
              className="fill-[#5a6378] dark:fill-[#98a2bc]"
              fontSize="4.2"
            >
              Target
            </text>
          </svg>
          <p className="text-xs text-[#5a6378] dark:text-[#98a2bc]">
            {16 + reach >= 82
              ? "Reaches the target from standing distance."
              : `Needs to close roughly ${Math.round(((82 - 16 - reach) / 66) * 30)} m before connecting.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <Link
            to="/abilities"
            search={{ tab: "action", ability: activeDef.key }}
            className="font-medium text-[#5e42b8] underline-offset-4 hover:underline dark:text-[#b79cff]"
          >
            Open in Ability in Action →
          </Link>
          <span className="text-[#5a6378] dark:text-[#98a2bc]">
            Reader estimate from tier &amp; rank
          </span>
        </div>
      </div>
    </section>
  );
}
