import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Box,
  Gauge,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Search,
  Share2,
  SkipBack,
  SkipForward,
  Swords,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { timelineQuery } from "@/lib/entities";
import { ABILITY_GROUP_LABELS, abilityDef, normalizeAbilityKey } from "@/lib/abilities";
import { abilityFxRecipe, simulateCombat } from "@/lib/ability-fx";
import {
  ABILITY_RANKS,
  ABILITY_RANK_META,
  clampDbAbilityLevel,
  tierToIntrinsicRank,
  type AbilityEmblemRank,
} from "@/lib/ability-rank";
import {
  useAbilityHolders,
  useAllHubAbilities,
  hydrateAbilityRegistry,
} from "@/hooks/use-ability-registry";
import { SpoilerToggle, useSpoilerMask } from "@/lib/spoiler-mask";
import { AbilityRankPips } from "@/components/ability-rank-pips";
import { AbilityHoldersChips } from "@/components/ability-holders-chips";
import { AbilityImpactOverlay } from "@/components/ability-impact-overlay";
import {
  FIGHT_STYLES,
  STORY_FIGHTS,
  actionNote,
  styleFor,
  type FightStyleId,
  choreography,
  totalDuration,
  type Gender,
} from "@/lib/ability-action";
import { AbilityActionCanvas } from "@/components/ability-action-canvas";
import { CelCombatStage } from "@/components/lazy-three";
import { MotionCard, MotionSection } from "@/components/app-motion";
import {
  CHARACTER_COMBAT,
  characterCombat,
  type CombatBackdrop,
  type CombatSceneId,
} from "@/lib/character-combat";
import { triggerAnimeActionCut } from "@/hooks/use-anime-hitstop";
import {
  AbilityProvider,
  isHighTierAbility,
  useOptionalAbilityContext,
  type AbilityImpactState,
} from "@/context/AbilityContext";

const sel = "h-9 rounded-md border border-input bg-background px-2 text-sm";

function AbilityActionPanelBody({ initialAbility }: { initialAbility?: string | undefined }) {
  const ctx = useOptionalAbilityContext();
  const holdersMasked = useSpoilerMask("abilities");
  const { holdersMap } = useAbilityHolders();
  const hubAbilities = useAllHubAbilities();
  const defs = useMemo(
    () => [...hubAbilities].sort((a, b) => a.label.localeCompare(b.label)),
    [hubAbilities],
  );
  const [k, setK] = useState(() =>
    initialAbility ? abilityDef(initialAbility).key : (ctx?.abilityKey ?? "crimson_astrapo"),
  );
  const [localRank, setLocalRank] = useState<AbilityEmblemRank>(() => {
    const startKey = initialAbility
      ? abilityDef(initialAbility).key
      : (ctx?.abilityKey ?? "crimson_astrapo");
    return ctx && ctx.abilityKey === startKey
      ? ctx.rank
      : tierToIntrinsicRank(abilityDef(startKey).tier);
  });
  const [localImpact, setLocalImpact] = useState<AbilityImpactState | null>(null);
  const impactTimerRef = useRef<number | null>(null);
  const impactSeqRef = useRef(0);

  const [gender, setGender] = useState<Gender>("male");
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(true);
  const [phase, setPhase] = useState({ label: "Ready", i: 0, n: 1 });
  const [fstyle, setFstyle] = useState<FightStyleId>("auto");
  const [fightId, setFightId] = useState<string | null>(null);
  const [beat, setBeat] = useState(0);
  const [sceneId, setSceneId] = useState<CombatSceneId | undefined>();
  const [backdrop, setBackdrop] = useState<CombatBackdrop>("rooftop");
  const [frame, setFrame] = useState<number | undefined>();
  const [stageMode, setStageMode] = useState<"2d" | "3d">("2d");
  const [pickerQuery, setPickerQuery] = useState("");
  const [localPerformanceMode, setLocalPerformanceMode] = useState(false);
  const performanceMode = ctx ? ctx.performanceMode : localPerformanceMode;

  const trimmedPicker = pickerQuery.trim().toLowerCase();
  const filteredScenes = useMemo(
    () =>
      trimmedPicker
        ? CHARACTER_COMBAT.filter(
            (s) =>
              s.label.toLowerCase().includes(trimmedPicker) ||
              s.note.toLowerCase().includes(trimmedPicker) ||
              abilityDef(s.ability).label.toLowerCase().includes(trimmedPicker),
          )
        : CHARACTER_COMBAT,
    [trimmedPicker],
  );
  const filteredAbilities = useMemo(
    () =>
      trimmedPicker
        ? defs.filter(
            (x) =>
              x.label.toLowerCase().includes(trimmedPicker) ||
              x.tier.toLowerCase().includes(trimmedPicker) ||
              ABILITY_GROUP_LABELS[x.group].toLowerCase().includes(trimmedPicker),
          )
        : defs,
    [defs, trimmedPicker],
  );

  const fireImpact = useCallback(
    (key: string, rank: AbilityEmblemRank, force = false) => {
      const targetDef = abilityDef(key);
      if (!force && !isHighTierAbility(targetDef.tier, rank)) return;
      if (ctx) {
        ctx.triggerAbilityImpact({
          abilityKey: targetDef.key,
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
        abilityKey: targetDef.key,
        label: targetDef.label,
        color: targetDef.color,
        tier: targetDef.tier,
        rank,
        reason: force ? "manual" : "high-tier",
        startedAt: Date.now(),
      });
      impactTimerRef.current = window.setTimeout(() => {
        setLocalImpact(null);
        impactTimerRef.current = null;
      }, 1400);
    },
    [ctx],
  );

  useEffect(
    () => () => {
      if (impactTimerRef.current !== null) window.clearTimeout(impactTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    void hydrateAbilityRegistry(true);
  }, []);

  useEffect(() => {
    if (!initialAbility) return;
    const resolved = abilityDef(initialAbility).key;
    setK(resolved);
    setSceneId(undefined);
    setFightId(null);
    setFrame(undefined);
    const nextRank =
      ctx && ctx.abilityKey === resolved
        ? ctx.rank
        : tierToIntrinsicRank(abilityDef(resolved).tier);
    setLocalRank(nextRank);
    ctx?.selectAbility(resolved, { rank: nextRank, triggerImpact: false });
    // Sync only when initialAbility changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAbility]);

  const { data: timelineEvents = [] } = useQuery(timelineQuery);
  const storyFights = useMemo(() => {
    const matchers: Record<string, (title: string, desc: string) => boolean> = {
      lucas: (t, d) => /lucan|lucas/i.test(t) || (/weston/i.test(t) && /lucas/i.test(d)),
      catastrophe: (t, d) =>
        /velocity beast/i.test(t) || (/city-level blast|bomb/i.test(d) && /weston/i.test(d)),
      diablo: (t) => /first demon war/i.test(t),
      cube: (t) => /great battle against khalid/i.test(t),
      aariz: (t, d) => /the forest/i.test(t) && /aariz/i.test(d),
      agnus: (t) => /zayn kills agnus/i.test(t),
    };
    return STORY_FIGHTS.map((f) => {
      const test = matchers[f.id];
      if (!test) return f;
      const ev = timelineEvents.find((e) =>
        test(String(e.title ?? ""), String(e.description ?? "")),
      );
      if (!ev) return f;
      return {
        ...f,
        title: ev.title?.trim() || f.title,
        when:
          [ev.era, ev.created_at].filter((x) => typeof x === "string" && x.trim()).join(" · ") ||
          f.when,
        quote: ev.description?.trim() || f.quote,
      };
    });
  }, [timelineEvents]);

  const scene = characterCombat(sceneId);
  const fight = storyFights.find((f) => f.id === fightId) ?? null,
    cur = fight?.beats[beat];
  useEffect(() => {
    if (!fight || !playing) return;
    const b = fight.beats[beat];
    if (!b) return;
    const ms = (totalDuration(choreography(b.ability, b.gender, styleFor(b.who))) * 1000) / speed;
    const id = window.setTimeout(() => setBeat((i) => (i + 1) % fight.beats.length), ms);
    return () => window.clearTimeout(id);
  }, [fight, beat, playing, speed]);
  const ability = scene?.ability ?? cur?.ability ?? k,
    fg = scene?.gender ?? cur?.gender ?? gender,
    fs: FightStyleId = cur ? styleFor(cur.who) : fstyle;
  const frameCount = Math.ceil(totalDuration(scene?.beats ?? choreography(ability, fg, fs)) * 24);
  const step = useCallback(
    (delta: number) => {
      setPlaying(false);
      setFrame((f) => Math.max(0, Math.min(frameCount - 1, (f ?? 0) + delta)));
    },
    [frameCount],
  );

  // Keyboard controls for frame study (ignored while typing or interacting with selects).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === "Space") {
        e.preventDefault();
        setFrame(undefined);
        setPlaying((p) => !p);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        step(e.shiftKey ? -6 : -1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        step(e.shiftKey ? 6 : 1);
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        setPlaying(false);
        setFrame(0);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [step]);
  const d = abilityDef(ability);
  const activeRank: AbilityEmblemRank =
    ctx && ctx.abilityKey === d.key
      ? ctx.rank
      : !scene && !cur
        ? localRank
        : tierToIntrinsicRank(d.tier);
  const r = abilityFxRecipe(ability, activeRank);
  const combat = simulateCombat(d.key, d.tier, activeRank);
  const activeImpact = ctx ? ctx.abilityImpact : localImpact;
  const impactOnStage = Boolean(activeImpact?.active && activeImpact.abilityKey === d.key);
  const wielders = useMemo(
    () => holdersMap.get(normalizeAbilityKey(d.key)) ?? [],
    [holdersMap, d.key],
  );
  const selectedProgression = useMemo(
    () =>
      ctx?.selectedEntityId ? ctx.getCharacterSeasonProgression(ctx.selectedEntityId, d.key) : [],
    [ctx, d.key],
  );

  return (
    <main className="mx-auto grid w-full max-w-6xl gap-5 px-4 py-6 sm:px-6">
      <MotionSection as="header" className="grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-accent/40 bg-accent/15 text-accent">
              <Swords className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Ability in Action</h1>
          </div>
          <SpoilerToggle scope="abilities" />
        </div>
        <p className="text-sm text-muted-foreground">
          How a fighter actually uses each power: wind-up, movement, release and impact.
        </p>
      </MotionSection>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[190px] max-w-xs flex-1">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={pickerQuery}
            onChange={(e) => setPickerQuery(e.target.value)}
            placeholder="Filter scenes or abilities…"
            aria-label="Filter combat scenes or abilities"
            className="h-9 pl-8 text-sm"
          />
        </div>
        <select
          className={`${sel} max-w-full`}
          value={sceneId ?? "free"}
          onChange={(e) => {
            const val = e.target.value === "free" ? undefined : (e.target.value as CombatSceneId);
            setSceneId(val);
            setFightId(null);
            setFrame(undefined);
            setPlaying(true);
            triggerAnimeActionCut({ color: d.color, label: val ? "COMBAT CUT" : d.label });
          }}
          aria-label="Combat scene"
        >
          <option value="free">Free practice</option>
          {filteredScenes.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <select
          className={`${sel} max-w-full`}
          value={k}
          onChange={(e) => {
            const nextDef = abilityDef(e.target.value);
            const nextRank = tierToIntrinsicRank(nextDef.tier);
            setK(nextDef.key);
            setLocalRank(nextRank);
            setFightId(null);
            setSceneId(undefined);
            setFrame(undefined);
            if (ctx) {
              ctx.selectAbility(nextDef.key, { rank: nextRank });
            } else {
              fireImpact(nextDef.key, nextRank);
            }
            triggerAnimeActionCut({ color: nextDef.color, label: nextDef.label });
          }}
          aria-label="Ability"
        >
          {!filteredAbilities.some((x) => x.key === k) && (
            <option value={k}>{abilityDef(k).label}</option>
          )}
          {filteredAbilities.map((x) => (
            <option key={x.key} value={x.key}>
              {x.label}
            </option>
          ))}
        </select>
        {trimmedPicker && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setPickerQuery("")}
            className="text-xs text-muted-foreground"
          >
            Clear ({filteredAbilities.length})
          </Button>
        )}
        <select
          className={sel}
          value={activeRank}
          onChange={(e) => {
            const nextRank = clampDbAbilityLevel(Number(e.target.value));
            setLocalRank(nextRank);
            if (ctx) {
              ctx.selectAbility(d.key, {
                rank: nextRank,
                triggerImpact: nextRank >= 4,
              });
            } else {
              fireImpact(d.key, nextRank);
            }
          }}
          aria-label="Mastery rank"
        >
          {ABILITY_RANKS.map((rk) => (
            <option key={rk} value={rk}>
              {ABILITY_RANK_META[rk].label}
            </option>
          ))}
        </select>
        <div
          role="radiogroup"
          aria-label="Fighter"
          className="flex rounded-full border border-border p-0.5"
        >
          {(["male", "female"] as const).map((g) => (
            <Button
              key={g}
              variant="ghost"
              size="sm"
              role="radio"
              aria-checked={fg === g}
              onClick={() => {
                setGender(g);
                setFightId(null);
                setSceneId(undefined);
                setFrame(undefined);
              }}
              className={`rounded-full px-3 py-1 text-sm capitalize transition ${fg === g ? "bg-accent/20 text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {g}
            </Button>
          ))}
        </div>
        <select
          className={`${sel} max-w-full`}
          value={fstyle}
          onChange={(e) => {
            setFstyle(e.target.value as FightStyleId);
            setFightId(null);
            setSceneId(undefined);
            setFrame(undefined);
          }}
          aria-label="Fighting style"
        >
          <option value="auto">Style: ability default</option>
          {Object.entries(FIGHT_STYLES).map(([id, v]) => (
            <option key={id} value={id}>
              Style: {v.label}
            </option>
          ))}
        </select>
        <select
          className={sel}
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value))}
          aria-label="Playback speed"
        >
          <option value={0.25}>0.25× (frame study)</option>
          <option value={0.5}>0.5×</option>
          <option value={1}>1×</option>
          <option value={1.5}>1.5×</option>
        </select>
        <select
          className={`${sel} max-w-full`}
          aria-label="Combat background"
          value={scene?.backdrop ?? backdrop}
          onChange={(e) => {
            setBackdrop(e.target.value as CombatBackdrop);
            setSceneId(undefined);
          }}
        >
          <option value="rooftop">Moonlit rooftop</option>
          <option value="water">Water courtyard</option>
          <option value="ocean">Open sea</option>
          <option value="shatter">Shattered stone</option>
          <option value="arena">Training arena</option>
          <option value="night">Moonlit cliffs</option>
          <option value="street">Highway</option>
          <option value="void">Chaos void</option>
          <option value="ember">Ember hall</option>
        </select>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setFrame(undefined);
            setPlaying((p) => !p);
          }}
        >
          {playing ? <Pause className="mr-1 h-4 w-4" /> : <Play className="mr-1 h-4 w-4" />}
          {playing ? "Pause" : "Play"}
        </Button>
        <Button
          size="sm"
          variant={impactOnStage ? "default" : "outline"}
          onClick={() => fireImpact(d.key, activeRank, true)}
        >
          <Zap className="mr-1 h-4 w-4" aria-hidden="true" />
          AbilityImpact
        </Button>
        <Button
          size="sm"
          variant={performanceMode ? "default" : "outline"}
          aria-pressed={performanceMode}
          title="Cap high-rank FX complexity for smoother rendering on lower-end devices"
          onClick={() => {
            if (ctx) {
              ctx.setPerformanceMode((p) => !p);
            } else {
              setLocalPerformanceMode((p) => !p);
            }
          }}
        >
          <Gauge className="mr-1 h-4 w-4" aria-hidden="true" />
          {performanceMode ? "Perf Mode: On" : "Perf Mode"}
        </Button>
        <Button
          size="sm"
          variant={stageMode === "3d" ? "default" : "outline"}
          onClick={() => {
            triggerAnimeActionCut({
              color: d.color,
              label: stageMode === "2d" ? "3D ARENA" : "2D CEL",
              intensity: "heavy",
            });
            setStageMode((m) => (m === "2d" ? "3d" : "2d"));
          }}
          aria-pressed={stageMode === "3d"}
        >
          {stageMode === "3d" ? (
            <Box className="mr-1 h-4 w-4" />
          ) : (
            <Layers className="mr-1 h-4 w-4" />
          )}
          {stageMode === "3d" ? "3D Cel Arena" : "2D Canvas"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            const url = `${window.location.origin}/abilities?tab=action&ability=${encodeURIComponent(d.key)}`;
            void navigator.clipboard?.writeText(url).catch(() => undefined);
            toast.success(`Copied combat stage link for ${d.label}`);
          }}
        >
          <Share2 className="mr-1 h-4 w-4" aria-hidden="true" />
          Share
        </Button>
      </div>

      {!holdersMasked && !scene && !cur && wielders.length > 0 && ctx && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border/80 bg-card/40 px-3 py-2 text-xs">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Wielder mastery:
          </span>
          {wielders.map((w) => {
            const assigned = ctx.resolveCharacterRank(w.id, d.key);
            const isSel = ctx.selectedEntityId === w.id;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => {
                  ctx.selectAbility(d.key, { entityId: isSel ? null : w.id, triggerImpact: false });
                  if (!isSel) ctx.selectWielder(w.id);
                }}
                className={`rounded-full border px-2.5 py-0.5 transition ${
                  isSel
                    ? "border-accent bg-accent/20 font-medium text-foreground"
                    : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {w.name}
                {assigned ? ` · Lv.${ABILITY_RANK_META[assigned].roman}` : ""}
              </button>
            );
          })}
          {ctx.selectedEntityId && selectedProgression.length > 0 && (
            <span className="ml-1 flex flex-wrap items-center gap-1 border-l border-border pl-2">
              {selectedProgression.map((step) => (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => {
                    ctx.setSeasonScope(step.seriesId, step.seasonNumber);
                    ctx.setRank(step.level, { triggerImpact: step.level >= 4 });
                  }}
                  className={`rounded border px-1.5 py-0.5 text-[11px] ${
                    ctx.selectedSeriesId === step.seriesId &&
                    ctx.selectedSeasonNumber === step.seasonNumber
                      ? "border-accent bg-accent/20 text-foreground"
                      : "border-border/80 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {step.seriesId ? step.seriesTitle : "Base"}
                  {step.seasonNumber != null ? ` S${step.seasonNumber}` : ""} · Lv.
                  {ABILITY_RANK_META[step.level].roman}
                </button>
              ))}
            </span>
          )}
        </div>
      )}

      <MotionSection
        delay={0.04}
        className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border"
      >
        {stageMode === "3d" ? (
          <CelCombatStage
            key={`cel-${sceneId ?? (fight ? `${fight.id}-${beat}` : "free")}`}
            caption={scene?.label ?? (cur ? `${cur.who} · ${d.label}` : undefined)}
            sceneId={sceneId}
            backdrop={backdrop}
            frame={frame}
            name={ability}
            gender={fg}
            style={fs}
            speed={speed}
            playing={playing}
            onPhase={(label, i, n) => setPhase({ label, i, n })}
          />
        ) : (
          <AbilityActionCanvas
            key={sceneId ?? (fight ? `${fight.id}-${beat}` : "free")}
            caption={scene?.label ?? (cur ? `${cur.who} · ${d.label}` : undefined)}
            sceneId={sceneId}
            backdrop={backdrop}
            frame={frame}
            name={ability}
            gender={fg}
            style={fs}
            speed={speed}
            playing={playing}
            rank={activeRank}
            impactActive={impactOnStage}
            performanceMode={performanceMode}
            onPhase={(label, i, n) => setPhase({ label, i, n })}
          />
        )}
        {impactOnStage && <AbilityImpactOverlay impact={activeImpact} />}
        <span
          className="absolute left-3 top-3 z-10 rounded-full border border-border bg-background/70 px-2.5 py-0.5 text-xs uppercase tracking-widest"
          style={{ color: r.palette[0] }}
        >
          {phase.i + 1}/{phase.n} · {phase.label}
        </span>
      </MotionSection>
      <div className="flex min-w-0 items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          title="Previous frame"
          aria-label="Previous frame"
          onClick={() => step(-1)}
        >
          <SkipBack className="size-4" />
        </Button>
        <input
          className="min-w-0 flex-1 accent-primary"
          aria-label="Animation frame"
          type="range"
          min={0}
          max={frameCount - 1}
          value={frame ?? 0}
          onChange={(e) => {
            setPlaying(false);
            setFrame(Number(e.target.value));
          }}
        />
        <span className="w-20 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
          {frame === undefined ? "24 fps" : `${frame + 1}/${frameCount}`}
        </span>
        <Button
          variant="outline"
          size="icon"
          title="Next frame (Right arrow)"
          aria-label="Next frame"
          onClick={() => step(1)}
        >
          <SkipForward className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          title="Reset to frame 1 (R)"
          aria-label="Reset frame"
          onClick={() => {
            setPlaying(false);
            setFrame(0);
          }}
        >
          <RotateCcw className="size-4" />
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>Shortcuts: Space play/pause · ←/→ frame step (Shift ±6) · R reset</span>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/abilities"
            search={{ tab: "fx", ability: d.key }}
            className="rounded-full border border-border px-3 py-1 text-foreground transition hover:border-accent hover:text-accent"
          >
            Inspect in Ability FX
          </Link>
          <Link
            to="/compare"
            className="rounded-full border border-border px-3 py-1 text-foreground transition hover:border-accent hover:text-accent"
          >
            Compare fighters
          </Link>
          <Link
            to="/silk"
            className="rounded-full border border-border px-3 py-1 text-foreground transition hover:border-accent hover:text-accent"
          >
            Silk Studio
          </Link>
        </div>
      </div>
      {scene && (
        <section className="border-l-2 border-primary pl-4">
          <h2 className="font-semibold">{scene.label}</h2>
          <p className="text-sm text-muted-foreground">{scene.note}</p>
          <p className="mt-1 text-xs text-muted-foreground">Reference choreography</p>
        </section>
      )}
      {fight && cur && (
        <div className="grid gap-1 rounded-2xl border border-primary/40 bg-card/60 p-4 text-sm">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">
            Story fight · {fight.when} · beat {beat + 1}/{fight.beats.length}
          </p>
          <p className="font-semibold text-foreground">{cur.label}</p>
          <blockquote className="border-l-2 border-border pl-3 italic text-muted-foreground">
            "{fight.quote}"
          </blockquote>
          {fight.note && <p className="text-xs text-muted-foreground">{fight.note}</p>}
          <div>
            <Button size="sm" variant="ghost" onClick={() => setFightId(null)}>
              Back to free practice
            </Button>
          </div>
        </div>
      )}
      <div className="grid gap-1.5 rounded-2xl border border-border bg-card/50 p-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold text-foreground">
            {d.label}{" "}
            <span className="font-normal text-muted-foreground">
              · {d.tier} · {ABILITY_GROUP_LABELS[d.group]} · {combat.role} ({combat.meters} m reach)
            </span>
          </p>
          <AbilityRankPips rank={activeRank} showLabel compact />
        </div>
        {d.description && <p className="text-foreground">{d.description}</p>}
        <p className="text-foreground">{actionNote(ability)}</p>
        {r.note && r.note !== d.description && (
          <p className="text-muted-foreground">FX signature: {r.note}</p>
        )}
        <div className="pt-0.5">
          <AbilityHoldersChips abilityKey={d.key} />
        </div>
        {fs !== "auto" && (
          <p className="text-foreground">
            <span className="font-semibold">{FIGHT_STYLES[fs].label}:</span> {FIGHT_STYLES[fs].note}
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          {fg === "male"
            ? "Male fighters hit heavier: grounded punches and stomps with screen-shaking impacts."
            : "Female fighters move with more agility: kicks, flips and aerial approaches."}
        </p>
      </div>
      <section className="grid gap-3" aria-labelledby="story-fights">
        <h2 id="story-fights" className="text-xl font-semibold text-foreground">
          Story fights
        </h2>
        <p className="text-sm text-muted-foreground">
          Fights written in the archive, replayed beat by beat. Only fights with a story passage
          appear here.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {storyFights.map((f, idx) => (
            <MotionCard key={f.id} index={idx}>
              <Button
                variant="ghost"
                onClick={() => {
                  triggerAnimeActionCut({
                    color: "#e86a33",
                    label: f.title,
                    intensity: "heavy",
                  });
                  setSceneId(undefined);
                  setFrame(undefined);
                  setFightId(f.id);
                  setBeat(0);
                  setPlaying(true);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`grid h-auto w-full gap-1 whitespace-normal rounded-2xl border p-4 text-left text-sm transition hover:border-primary/60 ${fightId === f.id ? "border-primary bg-accent/10" : "border-border bg-card/40"}`}
              >
                <span className="text-xs uppercase tracking-widest text-muted-foreground">
                  {f.when}
                </span>
                <span className="font-semibold text-foreground">{f.title}</span>
                <span className="line-clamp-3 italic text-muted-foreground">"{f.quote}"</span>
                <span className="text-xs text-muted-foreground">
                  {f.beats.map((b) => b.who).join(" → ")}
                </span>
              </Button>
            </MotionCard>
          ))}
        </div>
      </section>
    </main>
  );
}

export function AbilityActionPanel({ initialAbility }: { initialAbility?: string | undefined }) {
  const existingCtx = useOptionalAbilityContext();
  if (existingCtx) {
    return <AbilityActionPanelBody initialAbility={initialAbility} />;
  }
  return (
    <AbilityProvider initialAbility={initialAbility}>
      <AbilityActionPanelBody initialAbility={initialAbility} />
    </AbilityProvider>
  );
}
