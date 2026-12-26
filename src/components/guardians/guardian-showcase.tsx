import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Eye,
  Maximize2,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import {
  GUARDIANS,
  serializeGuardianConfig,
  type GuardianConfig,
  type GuardianState,
} from "@/data/guardians";
import { playGuardianTone, stopGuardianAudio } from "@/lib/guardian-audio";
import { GuardianCrest } from "@/components/guardians/guardian-crest";

const STATES: { id: GuardianState; label: string }[] = [
  { id: "dormant", label: "Dormant" },
  { id: "resonating", label: "Resonating" },
  { id: "unleashed", label: "Guardian Unleashed" },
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

function GuardianInspectionModal({
  guardian,
  audioEnabled,
  onToggleAudio,
  onClose,
}: {
  guardian: GuardianConfig;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  onClose: () => void;
}) {
  const [state, setState] = useState<GuardianState>("resonating");
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [density, setDensity] = useState(1.1);
  const [showAura, setShowAura] = useState(true);
  const [showRef, setShowRef] = useState(false);
  const [copiedSvg, setCopiedSvg] = useState(false);
  const [copiedCfg, setCopiedCfg] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (audioEnabled) playGuardianTone(guardian, state, true);
    return () => stopGuardianAudio();
  }, [guardian, state, audioEnabled]);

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
    const ok = await copyText(markup, `${guardian.name} SVG copied.`);
    if (ok) {
      setCopiedSvg(true);
      window.setTimeout(() => setCopiedSvg(false), 1800);
    }
  };

  const handleCopyConfig = async () => {
    const ok = await copyText(serializeGuardianConfig(guardian), `${guardian.name} config copied.`);
    if (ok) {
      setCopiedCfg(true);
      window.setTimeout(() => setCopiedCfg(false), 1800);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#020408]/90 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guardian-inspect-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden border border-slate-700/70 bg-[#04060a] text-slate-100 shadow-[0_32px_100px_rgba(0,0,0,0.92)] lg:flex-row">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close guardian inspection"
          className="absolute right-3 top-3 z-30 inline-flex h-9 w-9 items-center justify-center border border-slate-700/80 bg-[#060912]/90 text-slate-300 transition hover:border-slate-300 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left inspecting stage */}
        <div
          ref={stageRef}
          className="relative flex min-h-[340px] flex-1 items-center justify-center overflow-hidden p-8 sm:min-h-[480px]"
          style={{
            background: `radial-gradient(circle at 50% 50%, ${guardian.palette.glow} 0%, rgba(4,6,10,0.95) 56%, #04060a 84%)`,
          }}
        >
          {/* Horizontal anamorphic light beam & diagonal volumetric ray */}
          {showAura && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-0 right-0 top-1/2 h-[2px] -translate-y-1/2 opacity-80"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${guardian.palette.beam} 26%, ${guardian.palette.bright} 50%, ${guardian.palette.beam} 74%, transparent 100%)`,
                  boxShadow: `0 0 22px ${guardian.palette.beam}, 0 0 56px ${guardian.palette.glow}`,
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-24 -top-24 h-[160%] w-[240px] rotate-[-36deg] opacity-15 blur-2xl"
                style={{
                  background: `linear-gradient(90deg, transparent, ${guardian.palette.secondary}, transparent)`,
                }}
              />
            </>
          )}

          {showRef && guardian.referenceAsset ? (
            <div className="relative z-10 flex w-full max-w-2xl flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <div className="flex flex-col items-center gap-2">
                <GuardianCrest
                  id={guardian.id}
                  state={state}
                  size={250}
                  speed={paused ? 0 : speed}
                  particleDensity={density}
                  showParticles={!paused && density > 0}
                  showAura={showAura}
                />
                <span className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
                  Live Vector Crest
                </span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <img
                  src={guardian.referenceAsset}
                  alt={guardian.referenceLabel || guardian.name}
                  className="h-[250px] w-auto border border-slate-700/70 object-contain bg-black"
                />
                <span className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
                  {guardian.referenceLabel}
                </span>
              </div>
            </div>
          ) : (
            <GuardianCrest
              id={guardian.id}
              state={state}
              size={340}
              speed={paused ? 0 : speed}
              particleDensity={density}
              showParticles={!paused && density > 0}
              showAura={showAura}
              onUnleashComplete={() => {
                if (state === "unleashed") setState("resonating");
              }}
            />
          )}

          <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex items-center justify-between text-[11px] uppercase tracking-[0.22em] text-slate-400">
            <span>
              {guardian.numeral} · {guardian.element}
            </span>
            <span className="font-mono" style={{ color: guardian.palette.secondary }}>
              {state.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Right controls panel */}
        <div className="flex w-full shrink-0 flex-col justify-between gap-5 overflow-y-auto border-t border-slate-800/80 bg-[#070a12] p-6 lg:w-[370px] lg:border-l lg:border-t-0">
          <div className="space-y-5">
            <div>
              <p
                className="text-[11px] font-medium uppercase tracking-[0.24em]"
                style={{ color: guardian.palette.secondary }}
              >
                {guardian.title}
              </p>
              <h2
                id="guardian-inspect-title"
                className="mt-1 font-display text-3xl font-semibold tracking-tight text-white"
              >
                {guardian.name}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{guardian.lore}</p>
              <p className="mt-2 text-[11px] uppercase tracking-[0.18em] text-slate-500">
                Domain: <span className="text-slate-300">{guardian.signatureDomain}</span>
              </p>
            </div>

            {/* Awakening State */}
            <div className="space-y-2 border-t border-slate-800/80 pt-4">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-slate-400">
                <span>Elemental Awakening</span>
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
                    {st.id === "unleashed" ? "Unleash" : st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Speed & Particle Density */}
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
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="w-full accent-slate-100"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-slate-400">
                  <span>Particle Density</span>
                  <span className="font-mono text-slate-200">{Math.round(density * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={density}
                  onChange={(e) => setDensity(Number(e.target.value))}
                  className="w-full accent-slate-100"
                />
              </label>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAura((v) => !v)}
                  className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-[11px] font-medium transition ${
                    showAura
                      ? "border-slate-200 bg-slate-100 text-slate-950"
                      : "border-slate-700 text-slate-300 hover:border-slate-400"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Aura Glow {showAura ? "On" : "Off"}
                </button>
                <button
                  type="button"
                  onClick={onToggleAudio}
                  className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-[11px] font-medium transition ${
                    audioEnabled
                      ? "border-slate-200 bg-slate-100 text-slate-950"
                      : "border-slate-700 text-slate-300 hover:border-slate-400"
                  }`}
                >
                  {audioEnabled ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  Synth Audio
                </button>
                {guardian.referenceAsset && (
                  <button
                    type="button"
                    onClick={() => setShowRef((v) => !v)}
                    className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-[11px] font-medium transition ${
                      showRef
                        ? "border-slate-200 bg-slate-100 text-slate-950"
                        : "border-slate-700 text-slate-300 hover:border-slate-400"
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Reference
                  </button>
                )}
              </div>
            </div>

            {/* Copy SVG / Config */}
            <div className="grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-4">
              <button
                type="button"
                onClick={() => void handleCopySvg()}
                className="inline-flex items-center justify-center gap-1.5 border border-slate-700 bg-[#0b101d] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-300 hover:text-white"
              >
                {copiedSvg ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                Copy SVG
              </button>
              <button
                type="button"
                onClick={() => void handleCopyConfig()}
                className="inline-flex items-center justify-center gap-1.5 border border-slate-700 bg-[#0b101d] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-300 hover:text-white"
              >
                {copiedCfg ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                Copy Config
              </button>
            </div>
          </div>

          <p className="border-t border-slate-800/70 pt-3 text-[11px] text-slate-500">
            Layered SVG (`defs`, `wings-flourish`, `elemental-splashes`, `core`) + Web Audio &amp;
            Canvas particles.
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Full "Guardian Hall / Sanctum" interactive showcase for all 7 Elemental Guardian Crests.
 */
export function GuardianShowcase() {
  const [selectedId, setSelectedId] = useState(GUARDIANS[0].id);
  const [inspecting, setInspecting] = useState<GuardianConfig | null>(null);
  const [globalState, setGlobalState] = useState<GuardianState>("dormant");
  const [spotlightState, setSpotlightState] = useState<GuardianState>("resonating");
  const [speed, setSpeed] = useState(1);
  const [density, setDensity] = useState(1);
  const [showAura, setShowAura] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(false);

  const active = GUARDIANS.find((g) => g.id === selectedId) ?? GUARDIANS[0];

  useEffect(() => {
    return () => stopGuardianAudio();
  }, []);

  const triggerUnleash = (target?: GuardianConfig) => {
    const g = target ?? active;
    setSelectedId(g.id);
    setSpotlightState("unleashed");
    if (audioEnabled) playGuardianTone(g, "unleashed", true);
  };

  const toggleAudio = () => {
    setAudioEnabled((prev) => {
      const next = !prev;
      if (next) playGuardianTone(active, spotlightState, true);
      else stopGuardianAudio();
      return next;
    });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#04060a] text-slate-100">
      {/* Immersive Sanctum Ambient Aura, Diagonal Volumetric Rays & Bokeh */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0 transition-all duration-700"
          style={{
            background: `radial-gradient(ellipse 62% 48% at 50% 34%, ${active.palette.glow} 0%, rgba(4,6,10,0.88) 54%, #04060a 84%)`,
          }}
        />
        <div
          className="absolute -left-24 -top-40 h-[140vh] w-[340px] rotate-[-35deg] opacity-15 blur-3xl transition-colors duration-700"
          style={{
            background: `linear-gradient(90deg, transparent, ${active.palette.secondary}, transparent)`,
          }}
        />
        <div
          className="absolute -right-24 top-10 h-[120vh] w-[260px] rotate-[-35deg] opacity-10 blur-3xl transition-colors duration-700"
          style={{
            background: `linear-gradient(90deg, transparent, ${active.palette.primary}, transparent)`,
          }}
        />
        {/* Pentagonal bokeh lens flare accents inspired by references */}
        <div
          className="absolute bottom-[14%] right-[12%] h-28 w-28 rotate-12 opacity-10 blur-sm"
          style={{
            background: active.palette.secondary,
            clipPath: "polygon(50% 0%, 98% 35%, 79% 91%, 21% 91%, 2% 35%)",
          }}
        />
        <div
          className="absolute bottom-[8%] right-[6%] h-14 w-14 rounded-full opacity-15 blur-[2px]"
          style={{ background: active.palette.bright }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-8">
        {/* Sanctum Header */}
        <header className="flex flex-col gap-5 border-b border-slate-800/70 pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p
              className="text-[11px] font-medium uppercase tracking-[0.28em]"
              style={{ color: active.palette.secondary }}
            >
              Apex Elemental Pantheon · 7 Living Crests
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              Guardian Hall &amp; Sanctum
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
              Seven elemental Guardian Crests crafted with obsidian-to-luminous volumetric shading,
              heraldic wing flourishes, fluid splashes, horizon light beams, and Canvas particles.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleAudio}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium transition ${
                audioEnabled
                  ? "border-slate-100 bg-slate-100 text-slate-950"
                  : "border-slate-700/80 bg-[#080d18]/90 text-slate-200 hover:border-slate-400"
              }`}
            >
              {audioEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              {audioEnabled ? "Audio Active" : "Elemental Audio"}
            </button>
            <button
              type="button"
              onClick={() => setShowAura((v) => !v)}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium transition ${
                showAura
                  ? "border-slate-100 bg-slate-100 text-slate-950"
                  : "border-slate-700/80 bg-[#080d18]/90 text-slate-200 hover:border-slate-400"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Aura Glow
            </button>
          </div>
        </header>

        {/* Spotlight Sanctum Stage with Razor Horizontal Horizon Beam */}
        <section
          aria-label="Active Guardian Spotlight"
          className="relative mt-8 overflow-hidden border border-slate-800/80 bg-[#050811]/75 px-6 py-10 backdrop-blur-sm sm:px-10"
        >
          {showAura && (
            <div
              aria-hidden="true"
              className="guardian-horizon-beam pointer-events-none absolute left-0 right-0 top-1/2 h-[2px] -translate-y-1/2 transition-all duration-500"
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${active.palette.beam} 24%, ${active.palette.bright} 50%, ${active.palette.beam} 76%, transparent 100%)`,
                boxShadow: `0 0 26px ${active.palette.beam}, 0 0 64px ${active.palette.glow}`,
              }}
            />
          )}

          <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <div className="flex flex-col items-center justify-center">
              <GuardianCrest
                id={active.id}
                state={spotlightState}
                size={310}
                speed={speed}
                particleDensity={density}
                showParticles={density > 0}
                showAura={showAura}
                onUnleashComplete={() => setSpotlightState("resonating")}
              />
            </div>

            <div className="space-y-5">
              <div>
                <p
                  className="text-[11px] font-medium uppercase tracking-[0.26em]"
                  style={{ color: active.palette.secondary }}
                >
                  {active.numeral} · {active.element} · {active.aspect}
                </p>
                <h2 className="mt-1.5 font-display text-3xl font-semibold text-white sm:text-4xl">
                  {active.name}
                </h2>
                <p className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-400">
                  {active.title}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">{active.lore}</p>
              </div>

              {/* Quick Awakening controls */}
              <div className="flex flex-wrap items-center gap-2">
                {STATES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setSpotlightState(st.id);
                      if (audioEnabled) playGuardianTone(active, st.id, true);
                    }}
                    className={`border px-3 py-1.5 text-xs font-medium transition ${
                      spotlightState === st.id
                        ? "border-white bg-white text-slate-950"
                        : "border-slate-700/80 bg-[#070b14]/85 text-slate-300 hover:border-slate-400 hover:text-white"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {/* Compact speed & density controls */}
              <div className="grid gap-4 pt-1 sm:grid-cols-2">
                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] uppercase tracking-[0.18em] text-slate-400">
                    <span>Speed</span>
                    <span className="font-mono text-slate-200">{speed.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min="0.3"
                    max="2.5"
                    step="0.1"
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    className="w-full accent-slate-100"
                  />
                </label>
                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] uppercase tracking-[0.18em] text-slate-400">
                    <span>Particles</span>
                    <span className="font-mono text-slate-200">{Math.round(density * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="2"
                    step="0.1"
                    value={density}
                    onChange={(e) => setDensity(Number(e.target.value))}
                    className="w-full accent-slate-100"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => triggerUnleash(active)}
                  className="inline-flex items-center gap-2 border border-white bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-950 transition hover:bg-slate-200"
                >
                  <Zap className="h-3.5 w-3.5" />
                  Unleash Crest
                </button>
                <button
                  type="button"
                  onClick={() => setInspecting(active)}
                  className="inline-flex items-center gap-2 border border-slate-600 bg-[#0a0f1d] px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-slate-100 transition hover:border-slate-300"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  Inspect &amp; Copy SVG
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Global State Bar */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold text-white">The Seven Guardians</h2>
          <div className="flex items-center gap-1.5">
            {STATES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setGlobalState(st.id)}
                className={`border px-2.5 py-1 text-[11px] font-medium transition ${
                  globalState === st.id
                    ? "border-slate-100 bg-slate-100 text-slate-950"
                    : "border-slate-800 bg-[#070b14]/80 text-slate-400 hover:border-slate-500 hover:text-white"
                }`}
              >
                All: {st.id === "unleashed" ? "Unleashed" : st.label}
              </button>
            ))}
          </div>
        </div>

        {/* 7-Guardian Pantheon Grid */}
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {GUARDIANS.map((g) => {
            const isSel = g.id === active.id;
            return (
              <article
                key={g.id}
                onMouseEnter={() => setSelectedId(g.id)}
                className={`group relative flex flex-col overflow-hidden border bg-[#050811]/88 transition-all duration-300 ${
                  isSel
                    ? "border-slate-300/80 shadow-[0_18px_50px_rgba(0,0,0,0.75)]"
                    : "border-slate-800/80 hover:border-slate-500/80"
                }`}
              >
                <div
                  className="relative flex aspect-square items-center justify-center overflow-hidden p-4"
                  style={{
                    background: `radial-gradient(circle at 50% 50%, ${g.palette.glow} 0%, rgba(4,6,10,0.92) 60%, #04060a 88%)`,
                  }}
                >
                  {showAura && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 opacity-55 transition-opacity group-hover:opacity-95"
                      style={{
                        background: `linear-gradient(90deg, transparent, ${g.palette.beam}, transparent)`,
                      }}
                    />
                  )}
                  <GuardianCrest
                    id={g.id}
                    state={globalState}
                    size={185}
                    speed={speed}
                    particleDensity={density * 0.75}
                    showParticles={density > 0}
                    showAura={showAura}
                    decorative
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between gap-3 border-t border-slate-800/70 p-4">
                  <div>
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.22em]">
                      <span style={{ color: g.palette.secondary }}>{g.element}</span>
                      <span className="font-mono text-slate-500">{g.numeral}</span>
                    </div>
                    <h3 className="mt-1 font-display text-xl font-semibold text-white">{g.name}</h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
                      {g.aspect}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => triggerUnleash(g)}
                      className="flex-1 border border-slate-700/80 bg-[#080d18] px-2.5 py-1.5 text-[11px] font-medium text-slate-200 transition hover:border-slate-300 hover:text-white"
                    >
                      Unleash
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(g.id);
                        setInspecting(g);
                      }}
                      className="inline-flex items-center gap-1 border border-slate-700/80 bg-[#080d18] px-2.5 py-1.5 text-[11px] font-medium text-slate-200 transition hover:border-slate-300 hover:text-white"
                    >
                      <Maximize2 className="h-3 w-3" />
                      Inspect
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {inspecting && (
        <GuardianInspectionModal
          guardian={inspecting}
          audioEnabled={audioEnabled}
          onToggleAudio={toggleAudio}
          onClose={() => setInspecting(null)}
        />
      )}
    </div>
  );
}
