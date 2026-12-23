import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  EyeOff,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AbilityHoldersChips } from "@/components/ability-holders-chips";
import { useAbilityLineages } from "@/hooks/use-ability-lineages";
import { useAppMotion } from "@/hooks/use-app-motion";
import { abilityDef } from "@/lib/abilities";
import { lineageFor } from "@/lib/ability-fx";
import { useSpoilerMask } from "@/lib/spoiler-mask";
import { playCodexPhaseCue } from "./codex-fx-audio";
import { CodexFxCanvas } from "./codex-fx-canvas";
import {
  ALL_CODEX_FX_ABILITIES,
  CODEX_FX_BESPOKE_ABILITIES,
  CODEX_FX_EASE,
  type CodexFxPhaseId,
  resolveCodexFxAbility,
} from "./codex-fx-data";
import { CodexFxEmblem } from "./codex-fx-emblems";
import { CodexFxCompareView, CodexFxFullscreenModal } from "./codex-fx-inspect";

const PHASE_ORDER: readonly CodexFxPhaseId[] = [
  "invoke",
  "resonance",
  "release",
  "aftermath",
] as const;

const SPEEDS = [0.5, 1, 1.5] as const;

type FilterId = "bespoke" | "all" | "Mythic" | "Legendary" | "Unique" | "Ancient" | "archive";

const FILTER_COUNTS = {
  bespoke: CODEX_FX_BESPOKE_ABILITIES.length,
  all: ALL_CODEX_FX_ABILITIES.length,
  Mythic: ALL_CODEX_FX_ABILITIES.filter((a) => a.tier === "Mythic").length,
  Legendary: ALL_CODEX_FX_ABILITIES.filter((a) => a.tier === "Legendary").length,
  Unique: ALL_CODEX_FX_ABILITIES.filter((a) => a.tier === "Unique").length,
  Ancient: ALL_CODEX_FX_ABILITIES.filter((a) => a.tier === "Ancient").length,
  archive: ALL_CODEX_FX_ABILITIES.filter((a) => !a.isBespoke).length,
};

export function CodexFxStage({
  initialAbility,
  onSimulate,
}: {
  initialAbility?: string | undefined;
  onSimulate?: (key: string) => void;
}) {
  const { motionActive } = useAppMotion();
  const holdersMasked = useSpoilerMask("abilities");

  const resolvedInitial = useMemo(
    () => (initialAbility ? resolveCodexFxAbility(initialAbility) : undefined),
    [initialAbility],
  );

  const [tierFilter, setTierFilter] = useState<FilterId>(() =>
    resolvedInitial && !resolvedInitial.isBespoke ? "all" : "bespoke",
  );
  const [query, setQuery] = useState("");
  const [selectedKey, setSelectedKey] = useState<string>(
    () => resolvedInitial?.key ?? CODEX_FX_BESPOKE_ABILITIES[0]!.key,
  );
  const [phase, setPhase] = useState<CodexFxPhaseId>("resonance");
  const [playing, setPlaying] = useState(true);
  const [autoPhase, setAutoPhase] = useState(true);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [soundOn, setSoundOn] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareKey, setCompareKey] = useState<string>("qahr_al_wujud");
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [evolving, setEvolving] = useState(false);
  const lastCueRef = useRef<string>("");
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const lineages = useAbilityLineages();

  // Sync when navigated from an ability badge or URL query
  useEffect(() => {
    if (!resolvedInitial) return;
    setSelectedKey(resolvedInitial.key);
    if (!resolvedInitial.isBespoke) setTierFilter("all");
    setPhase("invoke");
    setReplayKey((k) => k + 1);
  }, [resolvedInitial]);

  const visibleList = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base =
      tierFilter === "bespoke"
        ? CODEX_FX_BESPOKE_ABILITIES
        : tierFilter === "all"
          ? ALL_CODEX_FX_ABILITIES
          : tierFilter === "archive"
            ? ALL_CODEX_FX_ABILITIES.filter((a) => !a.isBespoke)
            : ALL_CODEX_FX_ABILITIES.filter((a) => a.tier === tierFilter);
    if (!q) return base;
    return ALL_CODEX_FX_ABILITIES.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.tier.toLowerCase().includes(q) ||
        a.holders.some((h) => h.toLowerCase().includes(q)),
    );
  }, [query, tierFilter]);

  const currentIndex = useMemo(() => {
    const idx = visibleList.findIndex((a) => a.key === selectedKey);
    return idx >= 0 ? idx : 0;
  }, [visibleList, selectedKey]);

  const ability = visibleList[currentIndex] ?? resolveCodexFxAbility(selectedKey);
  const activePhaseObj = ability.phases.find((p) => p.id === phase) ?? ability.phases[0];
  const activeLineage = useMemo(() => lineageFor(lineages, ability.key), [lineages, ability.key]);

  // Step smoothly through evolution/ascension chain when active
  useEffect(() => {
    if (!evolving || !activeLineage) return;
    const idx = activeLineage.steps.indexOf(ability.key);
    if (idx < 0 || idx >= activeLineage.steps.length - 1) {
      const doneTimer = window.setTimeout(() => setEvolving(false), 1800);
      return () => window.clearTimeout(doneTimer);
    }
    const nextKey = activeLineage.steps[idx + 1]!;
    const timer = window.setTimeout(() => {
      setSelectedKey(nextKey);
      setPhase("invoke");
      setReplayKey((k) => k + 1);
      setTierFilter("all");
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [ability.key, activeLineage, evolving]);

  const selectAbility = useCallback((key: string) => {
    setSelectedKey(key);
    setPhase("invoke");
    setReplayKey((k) => k + 1);
  }, []);

  const stepAbility = useCallback(
    (delta: number) => {
      if (visibleList.length === 0) return;
      const nextIdx = (currentIndex + delta + visibleList.length) % visibleList.length;
      const next = visibleList[nextIdx];
      if (next) selectAbility(next.key);
    },
    [currentIndex, visibleList, selectAbility],
  );

  const replayDraw = useCallback(() => {
    setPhase("invoke");
    setReplayKey((k) => k + 1);
    setPlaying(true);
  }, []);

  // Optional procedural Web Audio phase cue
  useEffect(() => {
    if (!soundOn) return;
    const token = `${ability.key}:${phase}:${replayKey}`;
    if (lastCueRef.current === token) return;
    lastCueRef.current = token;
    playCodexPhaseCue(phase, ability, true);
  }, [ability, phase, replayKey, soundOn]);

  // Auto-advance choreography phases when playing
  useEffect(() => {
    if (!motionActive || !playing || !autoPhase) return;
    const ms = Math.max(1600, Math.round((ability.tempo * 420) / speed));
    const timer = window.setInterval(() => {
      setPhase((prev) => {
        const idx = PHASE_ORDER.indexOf(prev);
        return PHASE_ORDER[(idx + 1) % PHASE_ORDER.length]!;
      });
    }, ms);
    return () => window.clearInterval(timer);
  }, [ability.tempo, autoPhase, motionActive, playing, speed]);

  // Keyboard shortcuts (←/→ navigate, Space play/pause, R replay, F fullscreen, C compare)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (fullscreenOpen) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepAbility(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepAbility(1);
      } else if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key.toLowerCase() === "r") {
        replayDraw();
      } else if (e.key.toLowerCase() === "f") {
        setFullscreenOpen(true);
      } else if (e.key.toLowerCase() === "c") {
        setCompareOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreenOpen, replayDraw, stepAbility]);

  const filterButtons: { id: FilterId; label: string }[] = [
    { id: "bespoke", label: `Bespoke (${FILTER_COUNTS.bespoke})` },
    { id: "all", label: `All (${FILTER_COUNTS.all})` },
    { id: "Mythic", label: `Mythic (${FILTER_COUNTS.Mythic})` },
    { id: "Legendary", label: `Legendary (${FILTER_COUNTS.Legendary})` },
    { id: "Unique", label: `Unique (${FILTER_COUNTS.Unique})` },
    { id: "Ancient", label: `Ancient (${FILTER_COUNTS.Ancient})` },
    { id: "archive", label: `Archive (${FILTER_COUNTS.archive})` },
  ];

  return (
    <section
      className="grid gap-5"
      aria-label="Codex-style Ability FX showcase"
      data-testid="codex-fx-stage"
      data-spoiler="abilities"
      style={
        {
          ["--c1" as string]: ability.c1,
          ["--c2" as string]: ability.c2,
        } as CSSProperties
      }
    >
      {/* Tier Filter + Search + Utility Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter abilities by Codex tier"
          className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[#c9d0e2] bg-white/85 p-1 dark:border-[#262c3e] dark:bg-[#11141d]/90"
        >
          {filterButtons.map((opt) => {
            const active = tierFilter === opt.id && !query.trim();
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setQuery("");
                  setTierFilter(opt.id);
                  const nextPool =
                    opt.id === "bespoke"
                      ? CODEX_FX_BESPOKE_ABILITIES
                      : opt.id === "all"
                        ? ALL_CODEX_FX_ABILITIES
                        : opt.id === "archive"
                          ? ALL_CODEX_FX_ABILITIES.filter((a) => !a.isBespoke)
                          : ALL_CODEX_FX_ABILITIES.filter((a) => a.tier === opt.id);
                  if (!nextPool.some((a) => a.key === selectedKey) && nextPool[0]) {
                    selectAbility(nextPool[0].key);
                  }
                }}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#161923] text-white dark:bg-[#eaf0ff] dark:text-[#090b11]"
                    : "text-[#4f586e] hover:text-[#161923] dark:text-[#9ea8c2] dark:hover:text-[#eaf0ff]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-52 sm:flex-none">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#69728a] dark:text-[#8f99b4]"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search all 122 abilities…"
              aria-label="Search all 122 abilities"
              className="w-full rounded-full border border-[#c9d0e2] bg-white/90 py-1.5 pl-8 pr-3 text-xs text-[#161923] placeholder:text-[#747d96] focus:border-[#6b4fc4] focus:outline-none dark:border-[#262c3e] dark:bg-[#11141d] dark:text-[#eaf0ff] dark:placeholder:text-[#7f89a6] dark:focus:border-[#b79cff]"
            />
          </div>

          <button
            type="button"
            aria-pressed={soundOn}
            onClick={() => setSoundOn((s) => !s)}
            title="Toggle procedural Web Audio phase cues"
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              soundOn
                ? "border-[#6b4fc4] bg-[#6b4fc4]/12 text-[#161923] dark:border-[#b79cff] dark:bg-[#b79cff]/18 dark:text-[#eaf0ff]"
                : "border-[#c9d0e2] bg-white/85 text-[#4f586e] hover:text-[#161923] dark:border-[#262c3e] dark:bg-[#11141d] dark:text-[#9ea8c2] dark:hover:text-[#eaf0ff]"
            }`}
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{soundOn ? "Sound on" : "Sound"}</span>
          </button>

          <button
            type="button"
            aria-pressed={compareOpen}
            onClick={() => setCompareOpen((v) => !v)}
            title="Compare two ability plates side by side (C)"
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              compareOpen
                ? "border-[#6b4fc4] bg-[#6b4fc4]/12 text-[#161923] dark:border-[#b79cff] dark:bg-[#b79cff]/18 dark:text-[#eaf0ff]"
                : "border-[#c9d0e2] bg-white/85 text-[#4f586e] hover:text-[#161923] dark:border-[#262c3e] dark:bg-[#11141d] dark:text-[#9ea8c2] dark:hover:text-[#eaf0ff]"
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Compare</span>
          </button>

          <button
            type="button"
            onClick={() => setFullscreenOpen(true)}
            title="Fullscreen zoom & pan inspection (F)"
            className="inline-flex items-center gap-1 rounded-full border border-[#c9d0e2] bg-white/85 px-3 py-1.5 text-xs font-medium text-[#4f586e] transition hover:border-[#6b4fc4] hover:text-[#161923] dark:border-[#262c3e] dark:bg-[#11141d] dark:text-[#9ea8c2] dark:hover:border-[#b79cff] dark:hover:text-[#eaf0ff]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Inspect</span>
          </button>
        </div>
      </div>

      {/* Optional Side-by-Side Comparison View */}
      {compareOpen ? (
        <CodexFxCompareView
          left={ability}
          rightKey={compareKey === ability.key ? "athenas_judgement" : compareKey}
          onRightKeyChange={setCompareKey}
          phase={phase}
          playing={playing}
          speed={speed}
          animated={motionActive}
          holdersMasked={holdersMasked}
          onSwap={() => {
            const prevLeft = ability.key;
            const prevRight = compareKey === ability.key ? "athenas_judgement" : compareKey;
            setSelectedKey(prevRight);
            setCompareKey(prevLeft);
          }}
          onClose={() => setCompareOpen(false)}
        />
      ) : (
        /* Main Folio Stage */
        <div
          className="relative overflow-hidden rounded-[24px] border border-[#c9d0e2] bg-[#f6f7fc] p-5 transition-colors duration-500 dark:border-[#262c3e] dark:bg-[#090b11] sm:p-8"
          style={{
            backgroundImage: `radial-gradient(120% 70% at 50% -10%, ${ability.wash}, transparent 62%), radial-gradient(60% 45% at 100% 100%, color-mix(in srgb, ${ability.c2} 10%, transparent), transparent 70%)`,
          }}
        >
          <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
            {/* Left: Centerpiece Canvas + Animated Emblem Stage */}
            <div className="relative flex flex-col items-center">
              <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-semibold uppercase tracking-[0.18em]"
                  style={{
                    borderColor: `color-mix(in srgb, ${ability.c1} 55%, transparent)`,
                    backgroundColor: `color-mix(in srgb, ${ability.c1} 12%, transparent)`,
                    color: ability.c1,
                  }}
                >
                  <Sparkles className="h-3 w-3" />
                  {ability.tierRankLabel}
                </span>
                <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#5a6378] dark:text-[#98a2bc]">
                  {String(currentIndex + 1).padStart(2, "0")} /{" "}
                  {String(Math.max(1, visibleList.length)).padStart(2, "0")}
                </span>
              </div>

              <div
                className="relative flex w-full max-w-[348px] touch-pan-y items-center justify-center sm:max-w-[388px]"
                onTouchStart={(e) => {
                  const t = e.touches[0];
                  if (t) swipeStartRef.current = { x: t.clientX, y: t.clientY };
                }}
                onTouchEnd={(e) => {
                  const start = swipeStartRef.current;
                  const t = e.changedTouches[0];
                  swipeStartRef.current = null;
                  if (!start || !t) return;
                  const dx = t.clientX - start.x;
                  const dy = t.clientY - start.y;
                  if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                    setEvolving(false);
                    stepAbility(dx < 0 ? 1 : -1);
                  }
                }}
              >
                <button
                  type="button"
                  aria-label="Previous ability"
                  onClick={() => {
                    setEvolving(false);
                    stepAbility(-1);
                  }}
                  className="absolute left-0 top-1/2 z-20 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-[#c9d0e2] bg-white/90 text-[#161923] backdrop-blur transition hover:scale-105 active:scale-95 dark:border-[#262c3e] dark:bg-[#11141d]/90 dark:text-[#eaf0ff]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="relative aspect-square w-[256px] sm:w-[316px]">
                  <CodexFxCanvas
                    c1={ability.c1}
                    c2={ability.c2}
                    phase={phase}
                    playing={playing}
                    speed={speed}
                    animated={motionActive}
                    className="absolute inset-0 h-full w-full rounded-full"
                  />
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={`${ability.key}-${replayKey}`}
                      initial={motionActive ? { opacity: 0, scale: 0.92 } : false}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={motionActive ? { opacity: 0, scale: 0.94 } : undefined}
                      transition={{ duration: motionActive ? 0.32 : 0, ease: CODEX_FX_EASE }}
                      className="relative z-10 h-full w-full cursor-zoom-in"
                      onClick={() => setFullscreenOpen(true)}
                      title="Click to inspect fullscreen with zoom & pan"
                    >
                      <CodexFxEmblem
                        ability={ability}
                        phase={phase}
                        playing={playing}
                        speed={speed}
                        animated={motionActive}
                        replayKey={replayKey}
                        className="h-full w-full"
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>

                <button
                  type="button"
                  aria-label="Next ability"
                  onClick={() => {
                    setEvolving(false);
                    stepAbility(1);
                  }}
                  className="absolute right-0 top-1/2 z-20 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-[#c9d0e2] bg-white/90 text-[#161923] backdrop-blur transition hover:scale-105 active:scale-95 dark:border-[#262c3e] dark:bg-[#11141d]/90 dark:text-[#eaf0ff]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Phase Selector Strip */}
              <div className="mt-4 w-full max-w-md">
                <div
                  role="tablist"
                  aria-label="Ability motion phases"
                  className="grid grid-cols-4 gap-1.5"
                >
                  {ability.phases.map((p) => {
                    const active = phase === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setAutoPhase(false);
                          setPhase(p.id);
                          playCodexPhaseCue(p.id, ability, soundOn);
                        }}
                        className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                          active
                            ? "text-[#0a0c12]"
                            : "border-[#c9d0e2] bg-white/80 text-[#4f586e] hover:text-[#161923] dark:border-[#262c3e] dark:bg-[#11141d]/85 dark:text-[#9ea8c2] dark:hover:text-[#eaf0ff]"
                        }`}
                        style={
                          active
                            ? {
                                backgroundImage: `linear-gradient(135deg, ${ability.c1}, ${ability.c2})`,
                                borderColor: ability.c1,
                              }
                            : undefined
                        }
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 min-h-[2.3rem] text-center text-xs leading-relaxed text-[#4f586e] dark:text-[#a6b0ca]">
                  {holdersMasked
                    ? "Phase caption hidden (spoiler mask active)."
                    : activePhaseObj.caption}
                </p>
              </div>

              {/* Playback Controls */}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#c9d0e2] bg-white/90 px-3.5 py-1.5 text-xs font-medium text-[#161923] transition hover:border-[#6b4fc4] dark:border-[#262c3e] dark:bg-[#11141d] dark:text-[#eaf0ff] dark:hover:border-[#b79cff]"
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {playing ? "Pause" : "Play"}
                </button>

                <button
                  type="button"
                  onClick={replayDraw}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#c9d0e2] bg-white/90 px-3.5 py-1.5 text-xs font-medium text-[#161923] transition hover:border-[#6b4fc4] dark:border-[#262c3e] dark:bg-[#11141d] dark:text-[#eaf0ff] dark:hover:border-[#b79cff]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Replay draw
                </button>

                <button
                  type="button"
                  aria-pressed={autoPhase}
                  onClick={() => setAutoPhase((a) => !a)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    autoPhase
                      ? "border-[#6b4fc4] bg-[#6b4fc4]/12 text-[#161923] dark:border-[#b79cff] dark:bg-[#b79cff]/18 dark:text-[#eaf0ff]"
                      : "border-[#c9d0e2] bg-white/80 text-[#4f586e] dark:border-[#262c3e] dark:bg-[#11141d] dark:text-[#9ea8c2]"
                  }`}
                >
                  Auto-cycle
                </button>

                <div className="inline-flex items-center overflow-hidden rounded-full border border-[#c9d0e2] bg-white/85 dark:border-[#262c3e] dark:bg-[#11141d]">
                  {SPEEDS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={speed === s}
                      onClick={() => setSpeed(s)}
                      className={`px-2.5 py-1.5 text-[11px] font-medium transition ${
                        speed === s
                          ? "bg-[#161923] text-white dark:bg-[#eaf0ff] dark:text-[#090b11]"
                          : "text-[#4f586e] dark:text-[#9ea8c2]"
                      }`}
                    >
                      {s}×
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Live Archive Story & Lore Dossier Card */}
            <div className="grid gap-4 rounded-2xl border border-[#c9d0e2] bg-white/90 p-5 backdrop-blur-sm dark:border-[#262c3e] dark:bg-[#11141d]/90 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-[family-name:'Cormorant_Garamond',Georgia,serif] text-3xl font-semibold leading-tight text-[#161923] dark:text-[#f3eeff] sm:text-4xl">
                    {ability.label}
                  </h2>
                  <p className="mt-1 text-xs font-medium tracking-wide text-[#5a6378] dark:text-[#a1abc4]">
                    {ability.latinOrSubtitle}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-[#c9d0e2] bg-[#f3f5fb] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4f586e] dark:border-[#262c3e] dark:bg-[#171b27] dark:text-[#b4bed6]">
                  {ability.isBespoke ? "Bespoke" : "Archive"}
                </span>
              </div>

              <p className="max-w-[65ch] text-sm leading-[1.68] text-[#222736] dark:text-[#dce2f4]">
                {ability.canonSummary}
              </p>

              {/* Spoiler-aware Story Context */}
              <div className="rounded-xl border border-[#c9d0e2]/90 bg-[#f3f5fb]/90 p-3.5 dark:border-[#262c3e] dark:bg-[#171b27]/85">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#5a6378] dark:text-[#a1abc4]">
                  Codex Story Context
                </p>
                {holdersMasked ? (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs italic text-[#5a6378] dark:text-[#98a2bc]">
                    <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Story context hidden while the abilities spoiler mask is active.
                  </p>
                ) : (
                  <p className="mt-1 max-w-[65ch] text-xs leading-[1.65] text-[#353c52] dark:text-[#c7d0e6]">
                    {ability.codexStoryNote}
                  </p>
                )}
              </div>

              {/* Live DB Wielders linking straight to character profiles + Dual Palette */}
              <div className="grid gap-3">
                <div className="rounded-xl border border-[#c9d0e2]/70 bg-white/70 p-3 dark:border-[#262c3e] dark:bg-[#0d1018]/75">
                  <AbilityHoldersChips abilityKey={ability.key} />
                  {!holdersMasked && ability.holders.length > 0 && (
                    <p className="mt-2 text-[11px] text-[#5a6378] dark:text-[#98a2bc]">
                      Codex canon note: {ability.holders.join(" · ")}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#353c52] dark:text-[#c7d0e6]">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: ability.c1 }}
                      />
                      {ability.c1}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: ability.c2 }}
                      />
                      {ability.c2}
                    </span>
                  </div>
                  <span className="text-[10px] font-sans uppercase tracking-[0.14em] text-[#5a6378] dark:text-[#98a2bc]">
                    {ability.tempo.toFixed(1)}s cycle
                  </span>
                </div>
              </div>

              {/* Ascension / Evolution Chain Playback */}
              {activeLineage && !holdersMasked && (
                <div className="grid gap-2.5 rounded-xl border border-[#c9d0e2]/80 bg-[#f3f5fb]/80 p-3.5 dark:border-[#262c3e] dark:bg-[#151925]/80">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#5a6378] dark:text-[#a1abc4]">
                      {activeLineage.label}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (evolving) {
                          setEvolving(false);
                          return;
                        }
                        const first = activeLineage.steps[0];
                        if (first) {
                          setTierFilter("all");
                          setSelectedKey(first);
                          setPhase("invoke");
                          setReplayKey((k) => k + 1);
                          setPlaying(true);
                          setEvolving(true);
                        }
                      }}
                      className="rounded-full border border-[#c9d0e2] bg-white px-3 py-1 text-[11px] font-medium text-[#161923] transition hover:border-[#6b4fc4] dark:border-[#262c3e] dark:bg-[#0f131c] dark:text-[#eaf0ff] dark:hover:border-[#b79cff]"
                    >
                      {evolving ? "Stop evolution" : "Play evolution"}
                    </button>
                  </div>
                  <ol className="flex flex-wrap items-center gap-1.5">
                    {activeLineage.steps.map((stepKey, i) => {
                      const d = abilityDef(stepKey);
                      const isCurrent = d.key === ability.key;
                      return (
                        <li key={stepKey} className="flex items-center gap-1.5">
                          {i > 0 && (
                            <span aria-hidden="true" className="text-[#8a94ad]">
                              →
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEvolving(false);
                              setTierFilter("all");
                              selectAbility(d.key);
                            }}
                            aria-current={isCurrent ? "step" : undefined}
                            className={`min-h-[32px] rounded-full border px-3 py-1 text-xs transition-colors ${
                              isCurrent
                                ? "border-[#6b4fc4] bg-[#6b4fc4]/14 font-semibold text-[#4e34a3] dark:border-[#b79cff] dark:bg-[#b79cff]/20 dark:text-[#f0e9ff]"
                                : "border-[#c9d0e2] bg-white/80 text-[#4f586e] hover:text-[#161923] dark:border-[#262c3e] dark:bg-[#0d1018] dark:text-[#a6b0ca] dark:hover:text-[#eaf0ff]"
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

              <div className="grid gap-1.5 border-t border-[#c9d0e2]/70 pt-3.5 text-xs dark:border-[#262c3e]">
                <p className="text-[#4f586e] dark:text-[#a6b0ca]">
                  <span className="font-semibold text-[#161923] dark:text-[#eaf0ff]">Emblem: </span>
                  {ability.emblemConcept}
                </p>
                <p className="text-[#4f586e] dark:text-[#a6b0ca]">
                  <span className="font-semibold text-[#161923] dark:text-[#eaf0ff]">Motion: </span>
                  {ability.motionStyle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {onSimulate && (
                  <button
                    type="button"
                    onClick={() => onSimulate(ability.key)}
                    className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-[#0a0c12] transition hover:opacity-90"
                    style={{
                      backgroundImage: `linear-gradient(135deg, ${ability.c1}, ${ability.c2})`,
                    }}
                  >
                    <Swords className="h-3.5 w-3.5" />
                    Test in Combat Simulator
                  </button>
                )}
                <span className="text-[11px] text-[#5a6378] dark:text-[#98a2bc]">
                  Keys: ←/→ · Space · R · F inspect · C compare
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Orbital Selector Rail */}
      {visibleList.length === 0 ? (
        <p className="rounded-2xl border border-[#c9d0e2] bg-white/70 px-4 py-6 text-center text-sm text-[#5a6378] dark:border-[#262c3e] dark:bg-[#11141d]/70 dark:text-[#98a2bc]">
          No abilities match “{query}”. Clear the search to browse all {FILTER_COUNTS.all} plates.
        </p>
      ) : (
        <div
          className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-2"
          role="listbox"
          aria-label="Select a Codex ability plate"
        >
          {visibleList.slice(0, 60).map((item) => {
            const active = item.key === ability.key;
            return (
              <button
                key={item.key}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  setEvolving(false);
                  selectAbility(item.key);
                }}
                className={`group flex w-[108px] shrink-0 snap-start flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center transition-all ${
                  active
                    ? "scale-[1.03] bg-white dark:bg-[#151925]"
                    : "border-[#c9d0e2] bg-white/75 opacity-85 hover:opacity-100 dark:border-[#262c3e] dark:bg-[#11141d]/80"
                }`}
                style={
                  active
                    ? {
                        borderColor: item.c1,
                        boxShadow: `0 0 20px color-mix(in srgb, ${item.c1} 35%, transparent)`,
                      }
                    : undefined
                }
              >
                <div className="h-14 w-14">
                  <CodexFxEmblem
                    ability={item}
                    phase={active ? phase : "resonance"}
                    playing={false}
                    speed={1}
                    animated={false}
                    replayKey={0}
                    compact
                    className="h-full w-full"
                  />
                </div>
                <span className="line-clamp-2 text-[11px] font-medium leading-tight text-[#161923] dark:text-[#eaf0ff]">
                  {item.label}
                </span>
                <span
                  className="text-[9px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: item.c1 }}
                >
                  {item.tier}
                </span>
              </button>
            );
          })}
          {visibleList.length > 60 && (
            <div className="flex w-[140px] shrink-0 items-center justify-center rounded-2xl border border-dashed border-[#c9d0e2] px-3 text-center text-[11px] text-[#5a6378] dark:border-[#262c3e] dark:text-[#98a2bc]">
              +{visibleList.length - 60} more — use Search to jump straight to any ability
            </div>
          )}
        </div>
      )}

      {/* Fullscreen Zoom & Pan Modal */}
      <CodexFxFullscreenModal
        open={fullscreenOpen}
        onOpenChange={setFullscreenOpen}
        ability={ability}
        phase={phase}
        onPhaseChange={(p) => {
          setAutoPhase(false);
          setPhase(p);
          playCodexPhaseCue(p, ability, soundOn);
        }}
        playing={playing}
        onTogglePlaying={() => setPlaying((p) => !p)}
        speed={speed}
        animated={motionActive}
        holdersMasked={holdersMasked}
      />
    </section>
  );
}
