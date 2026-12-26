import { useMemo, useRef, useState } from "react";
import { Check, Copy, Maximize2, Pause, Play, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import {
  DOMAINS,
  serializeDomainConfig,
  type DomainConfig,
  type DomainState,
} from "@/data/domains";
import { DomainEmblem } from "@/components/domains/domain-emblem";

const STATES: { id: DomainState; label: string }[] = [
  { id: "idle", label: "Idle" },
  { id: "charging", label: "Charging" },
  { id: "expansion", label: "Domain Expansion" },
];

const DENSITY_OPTIONS: { value: number; label: string }[] = [
  { value: 0, label: "Off" },
  { value: 0.6, label: "Subtle" },
  { value: 1, label: "Normal" },
  { value: 1.6, label: "Dense" },
];

async function copyText(text: string, successMessage: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(successMessage);
    return true;
  } catch {
    toast.error("Clipboard access was blocked by the browser.");
    return false;
  }
}

function DomainInspectionModal({ domain, onClose }: { domain: DomainConfig; onClose: () => void }) {
  const [state, setState] = useState<DomainState>("charging");
  const [speed, setSpeed] = useState<number>(1);
  const [paused, setPaused] = useState(false);
  const [density, setDensity] = useState<number>(1);
  const [copiedSvg, setCopiedSvg] = useState(false);
  const [copiedCfg, setCopiedCfg] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const handleCopySvg = async () => {
    const svgEl = stageRef.current?.querySelector("svg");
    if (!svgEl) return;
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const markup = `<?xml version="1.0" encoding="UTF-8"?>\n${clone.outerHTML}`;
    const ok = await copyText(markup, `${domain.name} SVG copied.`);
    if (ok) {
      setCopiedSvg(true);
      window.setTimeout(() => setCopiedSvg(false), 1800);
    }
  };

  const handleCopyConfig = async () => {
    const ok = await copyText(serializeDomainConfig(domain), `${domain.name} config copied.`);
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
      aria-labelledby="domain-inspect-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden border border-slate-700/70 bg-[#05070d] text-slate-100 shadow-[0_32px_90px_rgba(0,0,0,0.85)] lg:flex-row">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close domain inspection"
          className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center border border-slate-700/80 bg-[#070b14]/90 text-slate-300 transition hover:border-slate-400 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left large inspection stage */}
        <div
          ref={stageRef}
          className="relative flex min-h-[320px] flex-1 items-center justify-center overflow-hidden p-8 sm:min-h-[420px]"
          style={{
            background: `radial-gradient(circle at 50% 50%, ${domain.palette.glow} 0%, rgba(5,7,13,0.92) 48%, #05070d 78%)`,
          }}
        >
          <DomainEmblem
            id={domain.id}
            state={state}
            size={340}
            speed={paused ? 0 : speed}
            particleDensity={density}
            showParticles={!paused && density > 0}
          />
          <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-slate-400">
            <span>
              {domain.storyMatchType === "reference" ? "Reference seal" : "Custom SCU seal"}
            </span>
            <span className="font-mono">{state.toUpperCase()}</span>
          </div>
        </div>

        {/* Right controls & story metadata */}
        <div className="flex w-full shrink-0 flex-col justify-between gap-5 overflow-y-auto border-t border-slate-800/90 bg-[#070a12] p-6 lg:w-[360px] lg:border-l lg:border-t-0">
          <div className="space-y-5">
            <div>
              <p
                className="text-[11px] font-medium uppercase tracking-[0.22em]"
                style={{ color: domain.palette.primary }}
              >
                {domain.caster} · {domain.subtitle}
              </p>
              <h2
                id="domain-inspect-title"
                className="mt-1.5 text-2xl font-medium tracking-tight text-white"
              >
                {domain.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300/90">{domain.loreNote}</p>
              <p className="mt-2.5 text-xs tracking-wide text-slate-400">
                {domain.abilityTags.join(" · ")}
              </p>
            </div>

            {/* State switcher */}
            <div className="space-y-2 border-t border-slate-800/80 pt-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">
                Animation state
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {STATES.map((opt) => {
                  const active = state === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setState(opt.id)}
                      className={`whitespace-nowrap border px-2 py-2 text-xs font-medium transition ${
                        active
                          ? "border-slate-200 bg-slate-100 text-slate-950"
                          : "border-slate-700/80 bg-[#05070d] text-slate-300 hover:border-slate-500 hover:text-white"
                      }`}
                    >
                      {opt.id === "expansion" ? "Expansion" : opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Speed scrubber */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">
                  Speed
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-slate-200">
                    {paused ? "Paused" : `${speed.toFixed(1)}×`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPaused((v) => !v)}
                    className="inline-flex h-6 w-6 items-center justify-center border border-slate-700 text-slate-300 hover:border-slate-400 hover:text-white"
                    aria-label={paused ? "Resume animation" : "Pause animation"}
                  >
                    {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={0.2}
                max={3}
                step={0.1}
                value={speed}
                onChange={(e) => {
                  setPaused(false);
                  setSpeed(parseFloat(e.target.value));
                }}
                aria-label="Animation speed"
                className="w-full accent-sky-400"
              />
            </div>

            {/* Particle density */}
            <div className="space-y-2">
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">
                Particle density
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {DENSITY_OPTIONS.map((opt) => {
                  const active = density === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setDensity(opt.value)}
                      className={`whitespace-nowrap border px-2 py-1.5 text-xs transition ${
                        active
                          ? "border-slate-200 bg-slate-100 text-slate-950"
                          : "border-slate-700/80 bg-[#05070d] text-slate-300 hover:border-slate-500 hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Palette swatches */}
            <div className="space-y-2 border-t border-slate-800/80 pt-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">
                Palette & Emblem ID
              </p>
              <div className="flex flex-wrap items-center gap-3">
                {[
                  { label: "Primary", color: domain.palette.primary },
                  { label: "Highlight", color: domain.palette.secondary },
                  { label: "Core", color: domain.palette.core },
                  { label: "Deep", color: domain.palette.dim },
                ].map((sw) => (
                  <div
                    key={sw.label}
                    className="flex items-center gap-1.5 text-[11px] text-slate-300"
                  >
                    <span
                      className="h-3.5 w-3.5 border border-white/20"
                      style={{ backgroundColor: sw.color }}
                    />
                    <span className="font-mono">{sw.color}</span>
                  </div>
                ))}
              </div>
              <p className="font-mono text-[11px] text-slate-400">
                id: {domain.id} · codex: {domain.codexMot}
              </p>
            </div>
          </div>

          {/* Export actions */}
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
              onClick={() => void handleCopyConfig()}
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

/**
 * Full dark-obsidian (#05070d) Domain Expansion Emblems showcase grid and
 * focused inspection modal. Usable standalone on `/domains` or inside `/abilities`.
 */
export function DomainShowcase({ compact = false }: { compact?: boolean }) {
  const [filter, setFilter] = useState<"all" | "reference" | "scu-custom">("all");
  const [globalState, setGlobalState] = useState<DomainState>("idle");
  const [inspecting, setInspecting] = useState<DomainConfig | null>(null);

  const visible = useMemo(() => {
    if (filter === "all") return DOMAINS;
    return DOMAINS.filter((d) => d.storyMatchType === filter);
  }, [filter]);

  return (
    <section
      className={`relative overflow-hidden bg-[#05070d] text-slate-100 ${
        compact
          ? "border border-slate-800/80 p-5 sm:p-6"
          : "min-h-screen px-4 py-10 sm:px-8 sm:py-12"
      }`}
      style={{
        backgroundImage:
          "radial-gradient(ellipse at 50% 0%, rgba(76, 174, 255, 0.09) 0%, rgba(5, 7, 13, 0.96) 58%, #05070d 100%)",
      }}
    >
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Header */}
        <header className="flex flex-col gap-5 border-b border-slate-800/80 pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-slate-400">
              SCU · Domain Expansion Seals
            </p>
            <h1 className="mt-2 flex items-center gap-2.5 text-3xl font-medium tracking-tight text-white sm:text-4xl">
              <Sparkles className="h-6 w-6 text-sky-300" aria-hidden="true" />
              Domain Emblems
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300/85">
              Five reconstructed arcane reference seals and three custom SCU domain emblems mapped
              to Asetra, Damian Brown, and Eldrich Aldercrest. Select any seal to inspect states,
              particle density, and export SVG or JSON configuration.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Global state preview */}
            {STATES.map((opt) => {
              const active = globalState === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setGlobalState(opt.id)}
                  className={`whitespace-nowrap border px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "border-slate-100 bg-slate-100 text-slate-950"
                      : "border-slate-700/80 bg-[#080c16] text-slate-300 hover:border-slate-500 hover:text-white"
                  }`}
                >
                  {opt.id === "expansion" ? "Expansion" : opt.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* Category Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: `All (${DOMAINS.length})` },
                { id: "reference", label: "Reference Seals (5)" },
                { id: "scu-custom", label: "SCU Custom Domains (3)" },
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
                      ? "border-sky-400 text-white"
                      : "border-transparent text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-400">
            Shared in Classic · Minimal · Manga · Nexus · Codex Ability Maker
          </p>
        </div>

        {/* Showcase Grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((domain) => (
            <button
              key={domain.id}
              type="button"
              onClick={() => setInspecting(domain)}
              className="group relative flex flex-col items-center overflow-hidden border border-slate-800/90 bg-[#070a12]/80 px-5 pb-5 pt-7 text-left transition duration-200 hover:border-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-400"
              style={{
                backgroundImage: `radial-gradient(circle at 50% 38%, ${domain.palette.glow} 0%, rgba(5,7,13,0) 64%)`,
              }}
            >
              <span className="absolute right-3 top-3 text-slate-500 transition group-hover:text-slate-200">
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              </span>

              <div className="my-2 flex items-center justify-center transition-transform duration-300 group-hover:scale-[1.04]">
                <DomainEmblem
                  id={domain.id}
                  state={globalState}
                  size={176}
                  particleDensity={globalState === "expansion" ? 1 : 0.7}
                />
              </div>

              <div className="mt-4 w-full space-y-1 border-t border-slate-800/80 pt-3.5">
                <p
                  className="text-[10px] font-medium uppercase tracking-[0.2em]"
                  style={{ color: domain.palette.primary }}
                >
                  {domain.caster}
                </p>
                <h2 className="text-base font-medium tracking-tight text-white">{domain.name}</h2>
                <p className="text-xs text-slate-400">
                  {domain.subtitle} ·{" "}
                  {domain.storyMatchType === "reference" ? "Reference" : "SCU Custom"}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {inspecting && (
        <DomainInspectionModal domain={inspecting} onClose={() => setInspecting(null)} />
      )}
    </section>
  );
}
