import { useCallback, useMemo, useRef, useState } from "react";
import { Check, Copy, Maximize2, Sparkles, X, Zap } from "lucide-react";
import { toast } from "sonner";
import {
  CASTING_EMBLEMS,
  serializeCastingConfig,
  type CastingCollection,
  type CastingEmblemConfig,
  type CastingState,
} from "@/data/castingEmblems";
import { CastingEmblem } from "@/components/casting/casting-emblem";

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

function CastingInspectionModal({
  config,
  onClose,
}: {
  config: CastingEmblemConfig;
  onClose: () => void;
}) {
  const [state, setState] = useState<CastingState>("idle");
  const [speed, setSpeed] = useState(1);
  const [particles, setParticles] = useState(true);
  const [copiedSvg, setCopiedSvg] = useState(false);
  const [copiedCfg, setCopiedCfg] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const handleCastDone = useCallback(() => {
    setState("idle");
  }, []);

  const handleCopySvg = async () => {
    const svgEl = stageRef.current?.querySelector("svg");
    if (!svgEl) return;
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const ok = await copyText(
      `<?xml version="1.0" encoding="UTF-8"?>\n${clone.outerHTML}`,
      `${config.name} SVG copied.`,
    );
    if (ok) {
      setCopiedSvg(true);
      window.setTimeout(() => setCopiedSvg(false), 1800);
    }
  };

  const handleCopyCfg = async () => {
    const ok = await copyText(serializeCastingConfig(config), `${config.name} config copied.`);
    if (ok) {
      setCopiedCfg(true);
      window.setTimeout(() => setCopiedCfg(false), 1800);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#03050a]/88 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="casting-inspect-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden border border-slate-700/70 bg-[#05070d] text-slate-100 shadow-[0_32px_90px_rgba(0,0,0,0.85)] lg:flex-row">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close casting emblem inspection"
          className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center border border-slate-700/80 bg-[#070b14]/90 text-slate-300 transition hover:border-slate-400 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Inspection stage */}
        <div
          ref={stageRef}
          className="relative flex min-h-[320px] flex-1 items-center justify-center overflow-hidden p-8 sm:min-h-[420px]"
          style={{ background: config.theme.auraGradient }}
        >
          <CastingEmblem
            id={config.id}
            state={state}
            size={320}
            speed={speed}
            showParticles={particles}
            onCastComplete={handleCastDone}
          />
          <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-slate-400">
            <span>
              {config.collection === "gothic-occult" ? "Gothic & Occult" : "Elemental & Arcane"} ·{" "}
              {config.sheetSlot}
            </span>
            <span className="font-mono">{state.toUpperCase()}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex w-full shrink-0 flex-col justify-between gap-5 overflow-y-auto border-t border-slate-800/90 bg-[#070a12] p-6 lg:w-[360px] lg:border-l lg:border-t-0">
          <div className="space-y-5">
            <div>
              <p
                className="text-[11px] font-medium uppercase tracking-[0.22em]"
                style={{ color: config.theme.accent }}
              >
                {config.subtitle}
              </p>
              <h2
                id="casting-inspect-title"
                className="mt-1.5 text-2xl font-medium tracking-tight text-white"
              >
                {config.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300/90">{config.description}</p>
              <p className="mt-2.5 text-xs text-slate-400">
                Upgrades: {config.replacedAbilities.join(" · ")}
              </p>
            </div>

            {/* State triggers */}
            <div className="space-y-2 border-t border-slate-800/80 pt-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">
                Casting state
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setState("idle")}
                  className={`whitespace-nowrap border px-2 py-2 text-xs font-medium transition ${
                    state === "idle"
                      ? "border-slate-100 bg-slate-100 text-slate-950"
                      : "border-slate-700/80 bg-[#05070d] text-slate-300 hover:border-slate-500 hover:text-white"
                  }`}
                >
                  Idle
                </button>
                <button
                  type="button"
                  onClick={() => setState("channeling")}
                  className={`whitespace-nowrap border px-2 py-2 text-xs font-medium transition ${
                    state === "channeling"
                      ? "border-slate-100 bg-slate-100 text-slate-950"
                      : "border-slate-700/80 bg-[#05070d] text-slate-300 hover:border-slate-500 hover:text-white"
                  }`}
                >
                  Channeling
                </button>
                <button
                  type="button"
                  onClick={() => setState("cast")}
                  className="inline-flex items-center justify-center gap-1 whitespace-nowrap border px-2 py-2 text-xs font-medium text-white transition hover:brightness-110"
                  style={{
                    borderColor: config.theme.accent,
                    backgroundColor: state === "cast" ? config.theme.accent : "transparent",
                  }}
                >
                  <Zap className="h-3 w-3" /> Cast Burst
                </button>
              </div>
            </div>

            {/* Speed slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">
                  Speed
                </span>
                <span className="font-mono text-slate-200">{speed.toFixed(1)}×</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={3}
                step={0.1}
                value={speed}
                onChange={(e) => setSpeed(parseFloat(e.target.value))}
                aria-label="Casting animation speed"
                className="w-full accent-sky-400"
              />
            </div>

            {/* Particles toggle */}
            <div className="flex items-center justify-between border-t border-slate-800/80 pt-4">
              <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">
                Particle FX
              </span>
              <button
                type="button"
                onClick={() => setParticles((v) => !v)}
                className={`border px-3 py-1 text-xs font-medium transition ${
                  particles
                    ? "border-slate-200 bg-slate-100 text-slate-950"
                    : "border-slate-700 bg-[#05070d] text-slate-300"
                }`}
              >
                {particles ? "On" : "Off"}
              </button>
            </div>

            {/* Palette & ID */}
            <div className="space-y-2 border-t border-slate-800/80 pt-4">
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span
                    className="h-3 w-3 border border-white/25"
                    style={{ backgroundColor: config.theme.accent }}
                  />
                  <span className="font-mono">{config.theme.accent}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span
                    className="h-3 w-3 border border-white/25"
                    style={{ backgroundColor: config.theme.secondary }}
                  />
                  <span className="font-mono">{config.theme.secondary}</span>
                </span>
              </div>
              <p className="font-mono text-[11px] text-slate-400">
                id: {config.id} · codex: {config.codexMot}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-4">
            <button
              type="button"
              onClick={() => void handleCopySvg()}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap border border-slate-600 bg-slate-900 px-3 py-2 text-xs font-medium text-white transition hover:border-slate-300 hover:bg-slate-800"
            >
              {copiedSvg ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedSvg ? "Copied SVG" : "Copy SVG"}
            </button>
            <button
              type="button"
              onClick={() => void handleCopyCfg()}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap border border-slate-600 bg-slate-900 px-3 py-2 text-xs font-medium text-white transition hover:border-slate-300 hover:bg-slate-800"
            >
              {copiedCfg ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedCfg ? "Copied Config" : "Copy Config"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Filterable dark-obsidian (#05070d) showcase gallery for all 17 Magic Casting Emblems. */
export function CastingShowcase() {
  const [filter, setFilter] = useState<"all" | CastingCollection>("all");
  const [globalState, setGlobalState] = useState<"idle" | "channeling">("idle");
  const [inspecting, setInspecting] = useState<CastingEmblemConfig | null>(null);

  const visible = useMemo(() => {
    if (filter === "all") return CASTING_EMBLEMS;
    return CASTING_EMBLEMS.filter((c) => c.collection === filter);
  }, [filter]);

  return (
    <section
      className="relative min-h-screen overflow-hidden bg-[#05070d] px-4 py-10 text-slate-100 sm:px-8 sm:py-12"
      style={{
        backgroundImage:
          "radial-gradient(ellipse at 50% 0%, rgba(168, 85, 247, 0.08) 0%, rgba(5, 7, 13, 0.96) 56%, #05070d 100%)",
      }}
    >
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-col gap-5 border-b border-slate-800/80 pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-slate-400">
              SCU · Active Spell Seals
            </p>
            <h1 className="mt-2 flex items-center gap-2.5 text-3xl font-medium tracking-tight text-white sm:text-4xl">
              <Sparkles className="h-6 w-6 text-violet-300" aria-hidden="true" />
              Magic Casting Emblems
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300/85">
              Seventeen high-contrast casting seals reconstructed from both reference sheets—eight
              Gothic &amp; Occult circles and nine Elemental &amp; Arcane circles—each wired into
              matching SCU abilities and the Codex Ability Maker.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(["idle", "channeling"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setGlobalState(st)}
                className={`whitespace-nowrap border px-3 py-1.5 text-xs font-medium capitalize transition ${
                  globalState === st
                    ? "border-slate-100 bg-slate-100 text-slate-950"
                    : "border-slate-700/80 bg-[#080c16] text-slate-300 hover:border-slate-500 hover:text-white"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: `All (${CASTING_EMBLEMS.length})` },
                { id: "gothic-occult", label: "Gothic & Occult (8)" },
                { id: "elemental-arcane", label: "Elemental & Arcane (9)" },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`whitespace-nowrap border-b-2 px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "border-violet-400 text-white"
                      : "border-transparent text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-400">
            Select any seal to trigger Channeling, Cast Burst, or export SVG / Config
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((cfg) => (
            <button
              key={cfg.id}
              type="button"
              onClick={() => setInspecting(cfg)}
              className="group relative flex flex-col items-center overflow-hidden border border-slate-800/90 bg-[#070a12]/80 px-4 pb-5 pt-7 text-left transition duration-200 hover:border-slate-600 focus:outline-none focus:ring-1 focus:ring-violet-400"
              style={{
                backgroundImage: `radial-gradient(circle at 50% 38%, ${cfg.theme.accent}24 0%, rgba(5,7,13,0) 64%)`,
              }}
            >
              <span className="absolute right-3 top-3 text-slate-500 transition group-hover:text-slate-200">
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              </span>

              <div className="my-2 flex items-center justify-center transition-transform duration-300 group-hover:scale-[1.04]">
                <CastingEmblem
                  id={cfg.id}
                  state={globalState}
                  size={162}
                  showParticles={globalState === "channeling"}
                />
              </div>

              <div className="mt-4 w-full space-y-1 border-t border-slate-800/80 pt-3.5">
                <p
                  className="text-[10px] font-medium uppercase tracking-[0.18em]"
                  style={{ color: cfg.theme.accent }}
                >
                  {cfg.replacedAbilities[0]}
                </p>
                <h2 className="text-sm font-medium tracking-tight text-white">{cfg.name}</h2>
                <p className="text-xs text-slate-400">{cfg.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {inspecting && (
        <CastingInspectionModal config={inspecting} onClose={() => setInspecting(null)} />
      )}
    </section>
  );
}
