import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Eye,
  Maximize2,
  Palette,
  Pause,
  Play,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import {
  ASTRAL_CATEGORIES,
  ASTRAL_EMBLEMS,
  ASTRAL_PALETTES,
  ASTRAL_REFERENCE_SHEETS,
  resolveAstralColors,
  serializeAstralConfig,
  type AstralCategory,
  type AstralPaletteId,
  type AstralState,
} from "@/data/astralEmblems";
import {
  ASTRAL_ALL_ABILITIES,
  ASTRAL_BLUEPRINT_ENTRIES,
  ASTRAL_BRANCH_OPTIONS,
  ASTRAL_GROUP_ABILITIES,
  type AstralAbilityEntry,
} from "@/data/astralCatalog";
import { AstralEmblem } from "@/components/astral/astral-emblem";

type ViewScope = "groups" | "all" | "blueprints";
type ShowcasePaletteMode = "auto" | AstralPaletteId;

const PAGE_SIZE = 48;

const STATES: { id: AstralState; label: string }[] = [
  { id: "ambient", label: "Ambient" },
  { id: "charge", label: "Charge" },
  { id: "release", label: "Release" },
];

async function copyText(text: string, msg: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(msg);
    return true;
  } catch {
    toast.error("Clipboard access was blocked by the browser.");
    return false;
  }
}

function resolveEntryPalette(
  entry: AstralAbilityEntry,
  mode: ShowcasePaletteMode,
  customPrimary: string,
  customSecondary: string,
): { palette: AstralPaletteId; primary: string; secondary: string } {
  if (mode === "auto") {
    return {
      palette: "custom",
      primary: entry.defaultPrimary,
      secondary: entry.defaultSecondary,
    };
  }
  if (mode === "custom") {
    return { palette: "custom", primary: customPrimary, secondary: customSecondary };
  }
  const preset = ASTRAL_PALETTES.find((p) => p.id === mode);
  if (preset) {
    return { palette: preset.id, primary: preset.primary, secondary: preset.secondary };
  }
  return {
    palette: entry.defaultPalette,
    primary: entry.defaultPrimary,
    secondary: entry.defaultSecondary,
  };
}

interface PaletteControlProps {
  palette: ShowcasePaletteMode;
  primaryColor: string;
  secondaryColor: string;
  glowIntensity: number;
  allowAuto?: boolean;
  onPaletteChange: (id: ShowcasePaletteMode) => void;
  onPrimaryChange: (hex: string) => void;
  onSecondaryChange: (hex: string) => void;
  onIntensityChange: (val: number) => void;
  compact?: boolean;
}

function PaletteControls({
  palette,
  primaryColor,
  secondaryColor,
  glowIntensity,
  allowAuto = true,
  onPaletteChange,
  onPrimaryChange,
  onSecondaryChange,
  onIntensityChange,
  compact = false,
}: PaletteControlProps) {
  return (
    <div className={compact ? "space-y-3" : "space-y-3.5"}>
      <div className="flex flex-wrap items-center gap-1.5">
        {allowAuto && (
          <button
            type="button"
            onClick={() => onPaletteChange("auto")}
            aria-pressed={palette === "auto"}
            className={`inline-flex items-center gap-2 border px-2.5 py-1.5 text-[11px] font-medium transition ${
              palette === "auto"
                ? "border-white bg-white/10 text-white"
                : "border-slate-800 bg-[#070a12] text-slate-300 hover:border-slate-500 hover:text-white"
            }`}
          >
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full border border-white/30"
              style={{
                background: "conic-gradient(#ff2a2a, #f5c55c, #00ff88, #00d4ff, #a855f7, #ff2a2a)",
              }}
            />
            <span className="whitespace-nowrap">Auto (By Element)</span>
          </button>
        )}
        {ASTRAL_PALETTES.map((preset) => {
          const active = palette === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onPaletteChange(preset.id)}
              aria-pressed={active}
              className={`inline-flex items-center gap-2 border px-2.5 py-1.5 text-[11px] font-medium transition ${
                active
                  ? "border-white bg-white/10 text-white"
                  : "border-slate-800 bg-[#070a12] text-slate-300 hover:border-slate-500 hover:text-white"
              }`}
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full border border-white/30"
                style={{
                  background: `linear-gradient(135deg, ${preset.core} 0%, ${preset.primary} 55%, ${preset.secondary} 100%)`,
                  boxShadow: active ? `0 0 8px ${preset.glow}` : undefined,
                }}
              />
              <span className="whitespace-nowrap">{preset.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => onPaletteChange("custom")}
          aria-pressed={palette === "custom"}
          className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[11px] font-medium transition ${
            palette === "custom"
              ? "border-white bg-white/10 text-white"
              : "border-slate-800 bg-[#070a12] text-slate-300 hover:border-slate-500 hover:text-white"
          }`}
        >
          <Palette className="h-3 w-3" aria-hidden="true" />
          <span className="whitespace-nowrap">Custom</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-slate-800/70 pt-3">
        <label className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-slate-400">
          <span>Primary</span>
          <input
            type="color"
            value={primaryColor}
            onChange={(e) => {
              onPrimaryChange(e.target.value);
              onPaletteChange("custom");
            }}
            aria-label="Custom primary color"
            className="h-6 w-8 cursor-pointer border border-slate-700 bg-transparent p-0"
          />
          <span className="font-mono text-[10px] text-slate-300">{primaryColor.toUpperCase()}</span>
        </label>
        <label className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-slate-400">
          <span>Secondary</span>
          <input
            type="color"
            value={secondaryColor}
            onChange={(e) => {
              onSecondaryChange(e.target.value);
              onPaletteChange("custom");
            }}
            aria-label="Custom secondary color"
            className="h-6 w-8 cursor-pointer border border-slate-700 bg-transparent p-0"
          />
          <span className="font-mono text-[10px] text-slate-300">
            {secondaryColor.toUpperCase()}
          </span>
        </label>
        <label className="flex min-w-[160px] flex-1 items-center gap-3 text-[11px] uppercase tracking-[0.16em] text-slate-400 sm:max-w-[240px]">
          <span className="whitespace-nowrap">Glow</span>
          <input
            type="range"
            min="0.5"
            max="1.5"
            step="0.05"
            value={glowIntensity}
            onChange={(e) => onIntensityChange(parseFloat(e.target.value))}
            aria-label="Glow intensity"
            className="h-1 flex-1 cursor-pointer accent-slate-100"
          />
          <span className="w-8 text-right font-mono text-[10px] text-slate-200">
            {glowIntensity.toFixed(2)}
          </span>
        </label>
      </div>
    </div>
  );
}

function AstralInspectionModal({
  entry,
  initialPalette,
  initialPrimary,
  initialSecondary,
  initialIntensity,
  initialSpeed,
  initialParticles,
  onClose,
}: {
  entry: AstralAbilityEntry;
  initialPalette: ShowcasePaletteMode;
  initialPrimary: string;
  initialSecondary: string;
  initialIntensity: number;
  initialSpeed: number;
  initialParticles: boolean;
  onClose: () => void;
}) {
  const [palette, setPalette] = useState<ShowcasePaletteMode>(initialPalette);
  const [primaryColor, setPrimaryColor] = useState(
    initialPalette === "auto" ? entry.defaultPrimary : initialPrimary,
  );
  const [secondaryColor, setSecondaryColor] = useState(
    initialPalette === "auto" ? entry.defaultSecondary : initialSecondary,
  );
  const [glowIntensity, setGlowIntensity] = useState(initialIntensity);
  const [state, setState] = useState<AstralState>("ambient");
  const [speed, setSpeed] = useState(initialSpeed);
  const [paused, setPaused] = useState(false);
  const [showParticles, setShowParticles] = useState(initialParticles);
  const [showRef, setShowRef] = useState(false);
  const [copiedSvg, setCopiedSvg] = useState(false);
  const [copiedCfg, setCopiedCfg] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const resolved = useMemo(
    () => resolveEntryPalette(entry, palette, primaryColor, secondaryColor),
    [entry, palette, primaryColor, secondaryColor],
  );
  const colors = useMemo(
    () =>
      resolveAstralColors(resolved.palette, resolved.primary, resolved.secondary, glowIntensity),
    [resolved, glowIntensity],
  );

  const handlePaletteSelect = useCallback(
    (id: ShowcasePaletteMode) => {
      setPalette(id);
      if (id === "auto") {
        setPrimaryColor(entry.defaultPrimary);
        setSecondaryColor(entry.defaultSecondary);
      } else if (id !== "custom") {
        const preset = ASTRAL_PALETTES.find((p) => p.id === id);
        if (preset) {
          setPrimaryColor(preset.primary);
          setSecondaryColor(preset.secondary);
        }
      }
    },
    [entry.defaultPrimary, entry.defaultSecondary],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleCopySvg = async () => {
    const svgEl = stageRef.current?.querySelector("svg");
    if (!svgEl) return;
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const markup = `<?xml version="1.0" encoding="UTF-8"?>\n${clone.outerHTML}`;
    const ok = await copyText(markup, `${entry.name} SVG copied.`);
    if (ok) {
      setCopiedSvg(true);
      window.setTimeout(() => setCopiedSvg(false), 1800);
    }
  };

  const handleCopyConfig = async () => {
    const json = serializeAstralConfig(entry.blueprintConfig, resolved.palette, colors);
    const ok = await copyText(json, `${entry.name} config copied.`);
    if (ok) {
      setCopiedCfg(true);
      window.setTimeout(() => setCopiedCfg(false), 1800);
    }
  };

  const sheetInfo = ASTRAL_REFERENCE_SHEETS[entry.blueprintConfig.sheet];

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#020408]/92 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="astral-inspect-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden border border-slate-700/70 bg-[#05070d] text-slate-100 shadow-[0_32px_100px_rgba(0,0,0,0.92)] lg:flex-row">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close emblem inspection"
          className="absolute right-3 top-3 z-30 inline-flex h-9 w-9 items-center justify-center border border-slate-700/80 bg-[#060912]/90 text-slate-300 transition hover:border-slate-300 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left inspecting stage */}
        <div
          ref={stageRef}
          className="relative flex min-h-[340px] flex-1 items-center justify-center overflow-hidden p-8 sm:min-h-[480px]"
          style={{
            background: `radial-gradient(circle at 50% 50%, ${colors.glow} 0%, rgba(5,7,13,0.94) 55%, #05070d 84%)`,
          }}
        >
          {showRef ? (
            <div className="relative z-10 flex w-full max-w-2xl flex-col items-center gap-5 sm:flex-row sm:justify-center">
              <div className="flex flex-col items-center gap-2">
                <AstralEmblem
                  id={entry.baseShapeId}
                  palette={resolved.palette}
                  primaryColor={resolved.primary}
                  secondaryColor={resolved.secondary}
                  glowIntensity={glowIntensity}
                  state={state}
                  size={250}
                  speed={paused ? 0 : speed}
                  showParticles={!paused && showParticles}
                  onReleaseComplete={() => {
                    if (state === "release") setState("ambient");
                  }}
                />
                <span className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
                  Live Recolored Vector
                </span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <img
                  src={sheetInfo.src}
                  alt={sheetInfo.label}
                  className="h-[250px] w-auto border border-slate-700/70 bg-black object-contain"
                />
                <span className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
                  Base frame · {entry.blueprintConfig.name}
                </span>
              </div>
            </div>
          ) : (
            <AstralEmblem
              id={entry.baseShapeId}
              palette={resolved.palette}
              primaryColor={resolved.primary}
              secondaryColor={resolved.secondary}
              glowIntensity={glowIntensity}
              state={state}
              size={340}
              speed={paused ? 0 : speed}
              showParticles={!paused && showParticles}
              onReleaseComplete={() => {
                if (state === "release") setState("ambient");
              }}
            />
          )}

          <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex items-center justify-between text-[11px] uppercase tracking-[0.22em] text-slate-400">
            <span>
              {entry.branch} · {entry.blueprintConfig.name}
            </span>
            <span className="font-mono" style={{ color: colors.secondary }}>
              {state.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Right controls panel */}
        <div className="flex w-full shrink-0 flex-col justify-between gap-5 overflow-y-auto border-t border-slate-800/80 bg-[#070a12] p-6 lg:w-[390px] lg:border-l lg:border-t-0">
          <div className="space-y-5">
            <div>
              <p
                className="text-[11px] font-medium uppercase tracking-[0.24em]"
                style={{ color: colors.secondary }}
              >
                Astral VFX · {entry.branch} · {entry.tier}
              </p>
              <h2
                id="astral-inspect-title"
                className="mt-1 font-display text-3xl font-semibold tracking-tight text-white"
              >
                {entry.name}
              </h2>
              {entry.parentName && (
                <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-slate-400">
                  Technique of {entry.parentName}
                </p>
              )}
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{entry.desc}</p>
              {entry.holders.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {entry.holders.slice(0, 8).map((h) => (
                    <span
                      key={h}
                      className="border border-slate-700/80 bg-[#0b101d] px-2 py-0.5 text-[10px] text-slate-200"
                    >
                      {h}
                    </span>
                  ))}
                  {entry.holders.length > 8 && (
                    <span className="px-1.5 py-0.5 text-[10px] text-slate-400">
                      +{entry.holders.length - 8} more
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Animation State */}
            <div className="space-y-2 border-t border-slate-800/80 pt-4">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-slate-400">
                <span>Animation State</span>
                <button
                  type="button"
                  onClick={() => setPaused((v) => !v)}
                  className="inline-flex items-center gap-1 text-slate-300 transition hover:text-white"
                >
                  {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                  {paused ? "Resume" : "Pause"}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {STATES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setState(st.id)}
                    className={`border px-2 py-2 text-[11px] font-medium transition ${
                      state === st.id
                        ? "border-white bg-white text-slate-950"
                        : "border-slate-700/80 bg-[#0b101d] text-slate-300 hover:border-slate-400 hover:text-white"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Element Palette */}
            <div className="space-y-2.5 border-t border-slate-800/80 pt-4">
              <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
                Element / Ability Palette
              </p>
              <PaletteControls
                palette={palette}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
                glowIntensity={glowIntensity}
                onPaletteChange={handlePaletteSelect}
                onPrimaryChange={setPrimaryColor}
                onSecondaryChange={setSecondaryColor}
                onIntensityChange={setGlowIntensity}
                compact
              />
            </div>

            {/* Speed, Particles & Reference */}
            <div className="space-y-3 border-t border-slate-800/80 pt-4">
              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-slate-400">
                  <span>Motion Speed</span>
                  <span className="font-mono text-slate-200">{speed.toFixed(1)}×</span>
                </div>
                <input
                  type="range"
                  min="0.3"
                  max="2.5"
                  step="0.1"
                  value={speed}
                  onChange={(e) => setSpeed(parseFloat(e.target.value))}
                  className="h-1 w-full cursor-pointer accent-slate-100"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setShowParticles((v) => !v)}
                  aria-pressed={showParticles}
                  className={`inline-flex items-center justify-center gap-1.5 border px-2.5 py-2 text-[11px] font-medium transition ${
                    showParticles
                      ? "border-slate-200 bg-slate-200/10 text-white"
                      : "border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {showParticles ? "Particles On" : "Particles Off"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowRef((v) => !v)}
                  aria-pressed={showRef}
                  className={`inline-flex items-center justify-center gap-1.5 border px-2.5 py-2 text-[11px] font-medium transition ${
                    showRef
                      ? "border-slate-200 bg-slate-200/10 text-white"
                      : "border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  {showRef ? "Hide Sheet" : "Base Blueprint"}
                </button>
              </div>
            </div>
          </div>

          {/* Export */}
          <div className="grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-4">
            <button
              type="button"
              onClick={handleCopySvg}
              className="inline-flex items-center justify-center gap-1.5 border border-slate-600 bg-slate-100 px-3 py-2 text-xs font-medium text-slate-950 transition hover:bg-white"
            >
              {copiedSvg ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedSvg ? "Copied" : "Copy SVG"}
            </button>
            <button
              type="button"
              onClick={handleCopyConfig}
              className="inline-flex items-center justify-center gap-1.5 border border-slate-700 bg-[#0b101d] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-400 hover:text-white"
            >
              {copiedCfg ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedCfg ? "Copied" : "Copy Config"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Interactive showcase for ALL SCU abilities (106 canon groups + 281 techniques = 387 total)
 * plus the 27 original Astral & VFX blueprint frames, with live element recoloring.
 */
export function AstralShowcase() {
  const [scope, setScope] = useState<ViewScope>("groups");
  const [category, setCategory] = useState<"all" | AstralCategory>("all");
  const [branch, setBranch] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [palette, setPalette] = useState<ShowcasePaletteMode>("auto");
  const [primaryColor, setPrimaryColor] = useState("#f5c55c");
  const [secondaryColor, setSecondaryColor] = useState("#ffe9a8");
  const [glowIntensity, setGlowIntensity] = useState(1);
  const [globalState, setGlobalState] = useState<AstralState>("ambient");
  const [speed, setSpeed] = useState(1);
  const [showParticles, setShowParticles] = useState(true);
  const [showSheets, setShowSheets] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [inspected, setInspected] = useState<AstralAbilityEntry | null>(null);

  const headerAccent = useMemo(() => {
    if (palette === "auto") return { secondary: "#a8ffcf", glow: "rgba(56, 189, 248, 0.2)" };
    const col = resolveAstralColors(palette, primaryColor, secondaryColor, glowIntensity);
    return { secondary: col.secondary, glow: col.glow };
  }, [palette, primaryColor, secondaryColor, glowIntensity]);

  const handlePaletteChange = useCallback((id: ShowcasePaletteMode) => {
    setPalette(id);
    if (id !== "auto" && id !== "custom") {
      const preset = ASTRAL_PALETTES.find((p) => p.id === id);
      if (preset) {
        setPrimaryColor(preset.primary);
        setSecondaryColor(preset.secondary);
      }
    }
  }, []);

  const pool = useMemo(() => {
    if (scope === "blueprints") return ASTRAL_BLUEPRINT_ENTRIES;
    if (scope === "all") return ASTRAL_ALL_ABILITIES;
    return ASTRAL_GROUP_ABILITIES;
  }, [scope]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pool.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (scope !== "blueprints" && branch !== "all" && item.branch !== branch) return false;
      if (q) {
        const hay =
          `${item.name} ${item.branch} ${item.parentName ?? ""} ${item.desc} ${item.holders.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [pool, category, scope, branch, query]);

  const visibleItems = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);
  const remaining = filtered.length - visibleItems.length;

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [scope, category, branch, query]);

  return (
    <section
      className="min-h-screen bg-[#05070d] px-4 py-10 text-slate-100 sm:px-8 sm:py-14"
      style={{
        backgroundImage: `radial-gradient(ellipse 75% 45% at 50% 0%, ${headerAccent.glow.replace(/[\d.]+\)$/, "0.14)")}, transparent 70%)`,
      }}
    >
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Header */}
        <header className="space-y-3 border-b border-slate-800/80 pb-7">
          <p
            className="text-[11px] font-medium uppercase tracking-[0.28em]"
            style={{ color: headerAccent.secondary }}
          >
            All Abilities · Dynamic Color Pipeline · Additive Light Blueprint
          </p>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                Astral &amp; VFX Emblems
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
                Every ability in the SCU canon ({ASTRAL_GROUP_ABILITIES.length} core abilities,{" "}
                {ASTRAL_ALL_ABILITIES.length} with techniques) transformed into living white-hot
                Astral &amp; VFX emblems built on the {ASTRAL_EMBLEMS.length} reference frames.
                Every emblem stays fully recolorable.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowSheets((v) => !v)}
              aria-pressed={showSheets}
              className={`inline-flex items-center gap-1.5 border px-3 py-2 text-xs font-medium transition ${
                showSheets
                  ? "border-white bg-white text-slate-950"
                  : "border-slate-700/80 bg-[#080c16] text-slate-200 hover:border-slate-400 hover:text-white"
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              {showSheets ? "Hide Reference Sheets" : "View Blueprint Sheets"}
            </button>
          </div>
        </header>

        {/* Scope switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex flex-wrap border border-slate-800 bg-[#070a12]"
            role="tablist"
            aria-label="Astral catalog scope"
          >
            {(
              [
                ["groups", `All Abilities (${ASTRAL_GROUP_ABILITIES.length})`],
                ["all", `With Techniques (${ASTRAL_ALL_ABILITIES.length})`],
                ["blueprints", `Blueprint Originals (${ASTRAL_BLUEPRINT_ENTRIES.length})`],
              ] as const
            ).map(([id, label]) => {
              const active = scope === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setScope(id)}
                  className={`whitespace-nowrap px-3.5 py-2 text-xs font-medium transition ${
                    active ? "bg-white text-slate-950" : "text-slate-300 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <label className="relative flex w-full max-w-xs items-center">
            <Search
              className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ability, branch, holder..."
              aria-label="Search Astral abilities"
              className="h-9 w-full border border-slate-800 bg-[#070a12] pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-slate-400 focus:outline-none"
            />
          </label>
        </div>

        {/* Optional Reference Blueprint Sheets */}
        {showSheets && (
          <div className="grid gap-4 border border-slate-800/80 bg-[#070a12] p-4 sm:grid-cols-2">
            {([1, 2] as const).map((sheetNum) => {
              const sheet = ASTRAL_REFERENCE_SHEETS[sheetNum];
              return (
                <figure key={sheetNum} className="space-y-2">
                  <div className="overflow-hidden border border-slate-800 bg-black">
                    <img
                      src={sheet.src}
                      alt={sheet.label}
                      className="max-h-[340px] w-full object-contain"
                    />
                  </div>
                  <figcaption className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
                    {sheet.label}
                  </figcaption>
                </figure>
              );
            })}
          </div>
        )}

        {/* Live Element / Ability Palette Switcher */}
        <div className="space-y-4 border border-slate-800/80 bg-[#070a12]/90 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.22em] text-slate-300">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Element / Ability Palette</span>
            </div>
            <span className="font-mono text-[11px] text-slate-400">
              {palette === "auto"
                ? "AUTO · EACH ABILITY'S ELEMENT"
                : palette === "custom"
                  ? `CUSTOM · ${primaryColor.toUpperCase()} / ${secondaryColor.toUpperCase()}`
                  : ASTRAL_PALETTES.find((p) => p.id === palette)?.label.toUpperCase()}
            </span>
          </div>

          <PaletteControls
            palette={palette}
            primaryColor={primaryColor}
            secondaryColor={secondaryColor}
            glowIntensity={glowIntensity}
            onPaletteChange={handlePaletteChange}
            onPrimaryChange={setPrimaryColor}
            onSecondaryChange={setSecondaryColor}
            onIntensityChange={setGlowIntensity}
          />
        </div>

        {/* Category filter + Branch filter + Animation State + Speed + Particles */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {ASTRAL_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`whitespace-nowrap border px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "border-slate-100 bg-slate-100 text-slate-950"
                      : "border-slate-800 bg-[#070a12] text-slate-300 hover:border-slate-500 hover:text-white"
                  }`}
                >
                  {cat.id === "all" ? `All (${filtered.length})` : cat.label}
                </button>
              );
            })}
            {scope !== "blueprints" && (
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                aria-label="Filter by branch"
                className="h-8 border border-slate-800 bg-[#070a12] px-2.5 text-xs text-slate-200 focus:border-slate-400 focus:outline-none"
              >
                <option value="all">All Branches</option>
                {ASTRAL_BRANCH_OPTIONS.map((br) => (
                  <option key={br} value={br}>
                    {br}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex border border-slate-800 bg-[#070a12]">
              {STATES.map((st) => {
                const active = globalState === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setGlobalState(st.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium transition ${
                      active ? "bg-white text-slate-950" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {st.id === "release" && <Zap className="h-3 w-3" aria-hidden="true" />}
                    {st.label}
                  </button>
                );
              })}
            </div>

            <label className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-slate-400">
              <span>Speed</span>
              <input
                type="range"
                min="0.3"
                max="2.5"
                step="0.1"
                value={speed}
                onChange={(e) => setSpeed(parseFloat(e.target.value))}
                aria-label="Global animation speed"
                className="h-1 w-20 cursor-pointer accent-slate-100"
              />
              <span className="w-7 font-mono text-[10px] text-slate-200">{speed.toFixed(1)}×</span>
            </label>

            <button
              type="button"
              onClick={() => setShowParticles((v) => !v)}
              aria-pressed={showParticles}
              className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[11px] font-medium transition ${
                showParticles
                  ? "border-slate-300 bg-slate-200/10 text-white"
                  : "border-slate-800 text-slate-400 hover:text-slate-200"
              }`}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Particles
            </button>
          </div>
        </div>

        {/* Emblems Grid */}
        {visibleItems.length === 0 ? (
          <div className="border border-slate-800/80 bg-[#070a12] p-10 text-center text-sm text-slate-400">
            No abilities match that filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleItems.map((entry, idx) => {
              const resolved = resolveEntryPalette(entry, palette, primaryColor, secondaryColor);
              const cardColors = resolveAstralColors(
                resolved.palette,
                resolved.primary,
                resolved.secondary,
                glowIntensity,
              );
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setInspected(entry)}
                  className="group relative flex flex-col items-center justify-between overflow-hidden border border-slate-800/80 bg-[#070a12]/80 p-5 text-left transition hover:border-slate-500"
                  style={{
                    backgroundImage: `radial-gradient(circle at 50% 42%, ${cardColors.glow.replace(/[\d.]+\)$/, "0.18)")} 0%, transparent 62%)`,
                  }}
                >
                  <div className="flex w-full items-center justify-between text-[10px] uppercase tracking-[0.22em] text-slate-500">
                    <span>
                      {entry.branch}
                      {entry.kind === "leaf" ? " · Technique" : ""}
                    </span>
                    <Maximize2
                      className="h-3.5 w-3.5 text-slate-500 transition group-hover:text-white"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="my-3 flex items-center justify-center">
                    <AstralEmblem
                      id={entry.baseShapeId}
                      palette={resolved.palette}
                      primaryColor={resolved.primary}
                      secondaryColor={resolved.secondary}
                      glowIntensity={glowIntensity}
                      state={globalState}
                      size={168}
                      speed={speed}
                      showParticles={showParticles && visibleItems.length <= 96}
                      decorative
                      onReleaseComplete={
                        idx === 0 && globalState === "release"
                          ? () => setGlobalState("ambient")
                          : undefined
                      }
                    />
                  </div>

                  <div className="w-full space-y-1 border-t border-slate-800/60 pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-lg font-semibold tracking-tight text-white">
                        {entry.name}
                      </h2>
                      <span
                        className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em]"
                        style={{ color: cardColors.secondary }}
                      >
                        {entry.kind === "blueprint" ? entry.category : entry.tier}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-400">
                      {entry.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {remaining > 0 && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
              className="border border-slate-700 bg-[#070a12] px-6 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-slate-200 transition hover:border-white hover:text-white"
            >
              Show more ({remaining} remaining)
            </button>
          </div>
        )}
      </div>

      {inspected && (
        <AstralInspectionModal
          entry={inspected}
          initialPalette={palette}
          initialPrimary={primaryColor}
          initialSecondary={secondaryColor}
          initialIntensity={glowIntensity}
          initialSpeed={speed}
          initialParticles={showParticles}
          onClose={() => setInspected(null)}
        />
      )}
    </section>
  );
}
