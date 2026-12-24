import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Radio } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ABILITY_GROUP_LABELS, abilityDef, normalizeAbilityKey } from "@/lib/abilities";
import { abilityFxRecipe, lineageFor, simulateCombat } from "@/lib/ability-fx";
import {
  ABILITY_RANKS,
  ABILITY_RANK_META,
  clampDbAbilityLevel,
  parseAbilityRank,
  tierToIntrinsicRank,
  type AbilityEmblemRank,
} from "@/lib/ability-rank";
import { useAbilityLineages } from "@/hooks/use-ability-lineages";
import { Link } from "@tanstack/react-router";
import { AbilityFxCanvas } from "@/components/ability-fx-canvas";
import { AbilityRankEmblem, AbilityRankProgressionStrip } from "@/components/ability-rank-emblem";
import { AbilityHoldersChips } from "@/components/ability-holders-chips";
import { AbilityImpactOverlay } from "@/components/ability-impact-overlay";
import { useNexusAdvancedFx } from "@/hooks/use-nexus-advanced-fx";
import { useAbilityHolders, useAbilityRegistryVersion } from "@/hooks/use-ability-registry";
import { useAppMotion } from "@/hooks/use-app-motion";
import { useSpoilerMask } from "@/lib/spoiler-mask";
import {
  isHighTierAbility,
  useOptionalAbilityContext,
  type AbilityImpactState,
} from "@/context/AbilityContext";

const CODEX_EASE = [0.2, 0.8, 0.2, 1] as const;

/**
 * Codex-styled ability inspection sheet: serene astrolabe stage, uncluttered control strip
 * cleanly below the canvas, rank I–V scaling, wielder/season context, and ascension playback.
 */
export function AbilityFxShowcase({
  name,
  initialRank,
  open,
  onOpenChange,
  onSimulate,
}: {
  name: string;
  initialRank?: number | undefined;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSimulate?: ((key: string) => void) | undefined;
}) {
  const { motionActive } = useAppMotion();
  const holdersMasked = useSpoilerMask("abilities");
  const { holdersMap } = useAbilityHolders();
  const ctx = useOptionalAbilityContext();

  const resolvedInitialRank = useMemo<AbilityEmblemRank>(
    () => parseAbilityRank(initialRank) ?? tierToIntrinsicRank(abilityDef(name).tier),
    [initialRank, name],
  );

  const [current, setCurrent] = useState(name);
  const [localRank, setLocalRank] = useState<AbilityEmblemRank>(resolvedInitialRank);
  const [localWielderId, setLocalWielderId] = useState<string | null>(null);
  const [localImpact, setLocalImpact] = useState<AbilityImpactState | null>(null);
  const [ascending, setAscending] = useState(false);
  const [localBoosted, setLocalBoosted] = useState(false);
  const [localFps, setLocalFps] = useState<24 | 30 | 60>(30);
  const [localPerformanceMode, setLocalPerformanceMode] = useState(false);

  const impactTimerRef = useRef<number | null>(null);
  const impactSeqRef = useRef(0);

  const triggerPulse = useCallback(
    (
      key: string,
      rank: AbilityEmblemRank,
      opts?: { force?: boolean | undefined; characterName?: string | undefined },
    ) => {
      const targetDef = abilityDef(key);
      const shouldFire = opts?.force || isHighTierAbility(targetDef.tier, rank);
      if (!shouldFire) return;
      if (ctx) {
        ctx.triggerAbilityImpact({
          abilityKey: targetDef.key,
          rank,
          characterName: opts?.characterName,
          force: opts?.force,
          reason: opts?.force ? "manual" : "high-tier",
        });
        return;
      }
      if (impactTimerRef.current !== null) {
        window.clearTimeout(impactTimerRef.current);
      }
      impactSeqRef.current += 1;
      setLocalImpact({
        id: impactSeqRef.current,
        active: true,
        abilityKey: targetDef.key,
        label: targetDef.label,
        color: targetDef.color,
        tier: targetDef.tier,
        rank,
        characterName: opts?.characterName,
        reason: opts?.force ? "manual" : "high-tier",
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
      if (impactTimerRef.current !== null) {
        window.clearTimeout(impactTimerRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (!open) return;
    const defInit = abilityDef(name);
    const nextRank = parseAbilityRank(initialRank) ?? tierToIntrinsicRank(defInit.tier);
    setCurrent(defInit.key);
    setLocalRank(nextRank);
    setLocalWielderId(null);
    setAscending(false);
    setLocalBoosted(false);
    if (ctx) {
      ctx.selectAbility(defInit.key, {
        rank: nextRank,
        entityId: null,
        triggerImpact: false,
        trackUsage: false,
      });
    }
    // Intentionally sync on modal open or target prop change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, name, initialRank]);

  const activeKey = ctx ? ctx.abilityKey : current;
  const activeRank: AbilityEmblemRank = ctx ? ctx.rank : localRank;
  const amplified = ctx ? ctx.boosted : localBoosted;
  const fps = ctx ? ctx.fps : localFps;
  const performanceMode = ctx ? ctx.performanceMode : localPerformanceMode;
  const selectedEntityId = ctx ? ctx.selectedEntityId : localWielderId;
  const activeImpact = ctx ? ctx.abilityImpact : localImpact;

  const abilityVersion = useAbilityRegistryVersion();
  const lineages = useAbilityLineages();
  const lineage = useMemo(() => lineageFor(lineages, activeKey), [lineages, activeKey]);
  const def = abilityDef(activeKey);
  const combat = useMemo(
    () => simulateCombat(def.key, def.tier, activeRank),
    [def.key, def.tier, activeRank],
  );
  const recipe = useMemo(() => {
    void abilityVersion;
    return abilityFxRecipe(activeKey, activeRank);
  }, [activeKey, activeRank, abilityVersion]);

  const wielders = useMemo(
    () => holdersMap.get(normalizeAbilityKey(def.key)) ?? [],
    [holdersMap, def.key],
  );
  const selectedProgression = useMemo(
    () =>
      ctx && selectedEntityId ? ctx.getCharacterSeasonProgression(selectedEntityId, def.key) : [],
    [ctx, selectedEntityId, def.key],
  );

  const selectStep = useCallback(
    (k: string, nextRank?: AbilityEmblemRank) => {
      const stepDef = abilityDef(k);
      const r = nextRank ?? tierToIntrinsicRank(stepDef.tier);
      setCurrent(stepDef.key);
      setLocalRank(r);
      if (ctx) {
        ctx.selectAbility(stepDef.key, {
          rank: r,
          triggerImpact: false,
        });
      }
    },
    [ctx],
  );

  useEffect(() => {
    if (!ascending || !lineage) return;
    const i = lineage.steps.indexOf(def.key);
    if (i >= lineage.steps.length - 1) {
      setAscending(false);
      return;
    }
    const id = window.setTimeout(() => {
      const nextStep = lineage.steps[i + 1]!;
      selectStep(nextStep);
    }, 2400);
    return () => window.clearTimeout(id);
  }, [ascending, lineage, def.key, selectStep]);

  const handleRankSelect = (nextRank: AbilityEmblemRank) => {
    setLocalRank(nextRank);
    if (ctx) {
      ctx.setRank(nextRank, { triggerImpact: false });
    }
  };

  const impactOnThisCanvas = Boolean(activeImpact?.active && activeImpact.abilityKey === def.key);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        escapeCloses
        className="max-h-[92dvh] w-[min(96vw,44rem)] max-w-none overflow-y-auto rounded-[24px] border-[#c9d0e2] bg-white p-5 text-[#161923] dark:border-[#262c3e] dark:bg-[#11141d] dark:text-[#eaf0ff] sm:p-6"
      >
        <div className="grid gap-4">
          <div className="flex items-start gap-3 pr-8">
            <AbilityRankEmblem
              ability={def.key}
              rank={activeRank}
              size="sm"
              showRankCorner
              onRankChange={handleRankSelect}
            />
            <div className="grid gap-0.5">
              <DialogTitle className="font-[family-name:'Cormorant_Garamond',Georgia,serif] text-3xl font-semibold leading-tight text-[#161923] dark:text-[#f3eeff]">
                {def.label}
              </DialogTitle>
              <DialogDescription className="text-xs text-[#5a6378] dark:text-[#98a2bc]">
                {def.tier} · {ABILITY_GROUP_LABELS[def.group]} · Power {recipe.power}/8 ·{" "}
                {combat.role} (≈ {combat.meters} m)
              </DialogDescription>
            </div>
          </div>

          <div className="relative aspect-square w-full overflow-hidden rounded-[20px] border border-[#c9d0e2] bg-[#090b11] dark:border-[#262c3e]">
            {motionActive ? (
              <AnimatePresence mode="sync" initial={false}>
                <motion.div
                  key={`${def.key}-${activeRank}`}
                  className="absolute inset-0"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.28, ease: CODEX_EASE }}
                >
                  <AbilityFxCanvas
                    recipe={recipe}
                    rank={activeRank}
                    impactActive={impactOnThisCanvas}
                    label={`${def.label} astrolabe animation`}
                    boosted={amplified}
                    fps={fps}
                    performanceMode={performanceMode}
                  />
                </motion.div>
              </AnimatePresence>
            ) : (
              <div className="absolute inset-0" data-motion-state="minimal-off">
                <AbilityFxCanvas
                  recipe={recipe}
                  rank={activeRank}
                  impactActive={impactOnThisCanvas}
                  label={`${def.label} astrolabe animation`}
                  boosted={amplified}
                  fps={fps}
                  performanceMode={performanceMode}
                />
              </div>
            )}

            {impactOnThisCanvas && <AbilityImpactOverlay impact={activeImpact} />}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#c9d0e2] bg-[#f3f5fb] px-3 py-2.5 dark:border-[#262c3e] dark:bg-[#090b11]">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  triggerPulse(def.key, activeRank, {
                    force: true,
                    characterName: !holdersMasked ? ctx?.selectedEntity?.name : undefined,
                  })
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#6b4fc4]/50 bg-[#6b4fc4]/10 px-3 text-xs font-medium text-[#5e42b8] transition-colors hover:bg-[#6b4fc4]/18 dark:border-[#b79cff]/50 dark:bg-[#b79cff]/14 dark:text-[#eadfff] dark:hover:bg-[#b79cff]/24"
                title="Trigger a Codex resonance pulse"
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
                aria-pressed={performanceMode}
                onClick={() => {
                  if (ctx) ctx.setPerformanceMode((p) => !p);
                  else setLocalPerformanceMode((p) => !p);
                }}
                className={`h-8 rounded-full border px-3 text-xs font-medium transition-colors ${
                  performanceMode
                    ? "border-[#6b4fc4] bg-[#6b4fc4]/15 text-[#5e42b8] dark:border-[#b79cff] dark:bg-[#b79cff]/16 dark:text-[#eadfff]"
                    : "border-[#c9d0e2] text-[#5a6378] hover:text-[#161923] dark:border-[#262c3e] dark:text-[#98a2bc] dark:hover:text-[#eaf0ff]"
                }`}
              >
                {performanceMode ? "Quiet FX: On" : "Quiet FX"}
              </button>
            </div>

            <div className="inline-flex items-center rounded-full border border-[#c9d0e2] bg-white p-0.5 font-mono text-[11px] dark:border-[#262c3e] dark:bg-[#11141d]">
              {([24, 30, 60] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    if (ctx) ctx.setFps(f);
                    else setLocalFps(f);
                  }}
                  className={`rounded-full px-2.5 py-0.5 transition-colors ${
                    fps === f
                      ? "bg-[linear-gradient(135deg,#b79cff,#eadfff)] font-semibold text-[#0a0c12]"
                      : "text-[#5a6378] dark:text-[#98a2bc]"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {(def.description || recipe.note) && (
            <div className="grid gap-1.5 text-sm">
              {def.description && (
                <p className="leading-relaxed text-[#161923] dark:text-[#eaf0ff]">
                  {def.description}
                </p>
              )}
              {recipe.note && recipe.note !== def.description && (
                <p className="text-xs text-[#5a6378] dark:text-[#98a2bc]">
                  Visual motif: {recipe.note}
                </p>
              )}
              <div className="pt-1">
                <AbilityHoldersChips abilityKey={def.key} />
              </div>
            </div>
          )}

          <div className="grid gap-2.5 rounded-2xl border border-[#c9d0e2] bg-[#f3f5fb]/75 p-3.5 dark:border-[#262c3e] dark:bg-[#171b27]/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#5a6378] dark:text-[#98a2bc]">
                Mastery rank · {ABILITY_RANK_META[activeRank].shortTitle}
              </span>
              <div
                className="inline-flex items-center gap-0.5 rounded-full border border-[#c9d0e2] bg-white p-0.5 dark:border-[#262c3e] dark:bg-[#090b11]"
                role="group"
                aria-label="Mastery rank 1 to 5"
              >
                {ABILITY_RANKS.map((r) => {
                  const meta = ABILITY_RANK_META[r];
                  const selected = activeRank === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleRankSelect(r)}
                      aria-pressed={selected}
                      title={meta.label}
                      className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-medium transition-colors ${
                        selected
                          ? "bg-[linear-gradient(135deg,#b79cff,#eadfff)] text-[#0a0c12]"
                          : "text-[#5a6378] hover:text-[#161923] dark:text-[#98a2bc] dark:hover:text-[#eaf0ff]"
                      }`}
                    >
                      {meta.roman}
                    </button>
                  );
                })}
              </div>
            </div>
            <AbilityRankProgressionStrip
              ability={def.key}
              currentRank={activeRank}
              onSelectRank={handleRankSelect}
              size="xs"
            />
          </div>

          {!holdersMasked && wielders.length > 0 && (
            <div className="grid gap-2 rounded-2xl border border-[#c9d0e2] bg-[#f3f5fb]/75 p-3.5 dark:border-[#262c3e] dark:bg-[#171b27]/70">
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#5a6378] dark:text-[#98a2bc]">
                Wielders &amp; season rank
              </p>
              <div className="flex flex-wrap gap-1.5">
                {wielders.map((w) => {
                  const assigned = ctx?.resolveCharacterRank(w.id, def.key);
                  const isSel = selectedEntityId === w.id;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => {
                        setLocalWielderId(w.id);
                        if (ctx) ctx.selectWielder(isSel ? null : w.id);
                      }}
                      className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                        isSel
                          ? "border-[#6b4fc4] bg-[#6b4fc4]/12 font-medium text-[#5e42b8] dark:border-[#b79cff] dark:bg-[#b79cff]/18 dark:text-[#eadfff]"
                          : "border-[#c9d0e2] bg-white text-[#434b5f] hover:border-[#6b4fc4]/60 dark:border-[#262c3e] dark:bg-[#090b11] dark:text-[#c7d0e6] dark:hover:border-[#b79cff]/60"
                      }`}
                    >
                      {w.name}
                      {assigned ? ` · ${ABILITY_RANK_META[assigned].roman}` : ""}
                    </button>
                  );
                })}
              </div>
              {selectedEntityId && selectedProgression.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs">
                  {selectedProgression.map((step, idx) => {
                    const isActiveStep =
                      ctx?.selectedSeriesId === step.seriesId &&
                      ctx?.selectedSeasonNumber === step.seasonNumber &&
                      activeRank === step.level;
                    return (
                      <span key={step.id} className="inline-flex items-center gap-1">
                        {idx > 0 && (
                          <span aria-hidden="true" className="text-[#98a2bc]">
                            →
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            ctx?.setSeasonScope(step.seriesId, step.seasonNumber);
                            ctx?.setRank(step.level, {
                              triggerImpact: false,
                              celebrateOnApex: false,
                            });
                          }}
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] transition-colors ${
                            isActiveStep
                              ? "border-[#6b4fc4] bg-[#6b4fc4]/12 text-[#5e42b8] dark:border-[#b79cff] dark:bg-[#b79cff]/16 dark:text-[#eadfff]"
                              : "border-[#c9d0e2] text-[#5a6378] dark:border-[#262c3e] dark:text-[#98a2bc]"
                          }`}
                        >
                          {step.seriesId ? step.seriesTitle : "Base"}
                          {step.seasonNumber != null ? ` S${step.seasonNumber}` : ""} ·{" "}
                          {ABILITY_RANK_META[clampDbAbilityLevel(step.level)].roman}
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {lineage && (
            <div className="grid gap-2.5 border-t border-[#c9d0e2]/70 pt-3.5 dark:border-[#262c3e]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#5a6378] dark:text-[#98a2bc]">
                  {lineage.label}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    selectStep(lineage.steps[0]!);
                    setAscending(true);
                  }}
                  disabled={ascending}
                >
                  {ascending ? "Stepping…" : "Play lineage"}
                </Button>
              </div>
              <ol className="flex flex-wrap items-center gap-1.5">
                {lineage.steps.map((k, i) => {
                  const d = abilityDef(k);
                  const active = d.key === def.key;
                  return (
                    <li key={k} className="flex items-center gap-1.5">
                      {i > 0 && (
                        <span aria-hidden="true" className="text-[#98a2bc]">
                          →
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setAscending(false);
                          selectStep(k);
                        }}
                        aria-current={active ? "step" : undefined}
                        className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                          active
                            ? "border-[#6b4fc4] bg-[#6b4fc4]/12 font-medium text-[#5e42b8] dark:border-[#b79cff] dark:bg-[#b79cff]/18 dark:text-[#eadfff]"
                            : "border-[#c9d0e2] text-[#5a6378] hover:text-[#161923] dark:border-[#262c3e] dark:text-[#98a2bc] dark:hover:text-[#eaf0ff]"
                        }`}
                      >
                        {d.label}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#c9d0e2]/70 pt-3.5 dark:border-[#262c3e]">
            <div className="flex flex-wrap items-center gap-2">
              {onSimulate ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onSimulate(def.key);
                    onOpenChange(false);
                  }}
                >
                  Open in Combat simulator →
                </Button>
              ) : (
                <Link
                  to="/abilities"
                  search={{ tab: "fx", ability: def.key }}
                  onClick={() => onOpenChange(false)}
                  className="text-xs font-medium text-[#5e42b8] underline-offset-4 hover:underline dark:text-[#b79cff]"
                >
                  Open matching Codex Plate →
                </Link>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  const url = `${window.location.origin}/abilities?tab=fx&ability=${encodeURIComponent(def.key)}`;
                  void navigator.clipboard?.writeText(url).catch(() => undefined);
                  toast.success(`Copied link for ${def.label}`);
                }}
              >
                Share link
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/silk"
                onClick={() => onOpenChange(false)}
                className="text-xs font-medium text-[#5a6378] underline-offset-4 hover:text-[#161923] hover:underline dark:text-[#98a2bc] dark:hover:text-[#eadfff]"
              >
                Silk Studio
              </Link>
              <Link
                to="/abilities"
                search={{ tab: "action", ability: def.key }}
                onClick={() => onOpenChange(false)}
                className="text-xs font-medium text-[#5e42b8] underline-offset-4 hover:underline dark:text-[#b79cff]"
              >
                Test in Ability in Action →
              </Link>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Nexus detail-panel launcher; hidden unless Advanced ability FX is on. */
export function AbilityFxLauncher({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  const on = useNexusAdvancedFx();
  if (!on) return null;
  return (
    <>
      <Button variant="outline" className="mb-3 w-full" onClick={() => setOpen(true)}>
        Play ability animation
      </Button>
      <AbilityFxShowcase name={name} open={open} onOpenChange={setOpen} />
    </>
  );
}
