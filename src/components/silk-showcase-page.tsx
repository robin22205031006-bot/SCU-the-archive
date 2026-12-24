import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Droplets,
  Flame,
  Leaf,
  Moon,
  Orbit,
  RotateCcw,
  Scale,
  Share2,
  Sparkles,
  Wind,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DossierFrame } from "@/components/dossier-frame";
import {
  DossierBloodBurstOverlay,
  resolveBurstButtonMeta,
  resolveBurstDiscipline,
} from "@/components/dossier-ability-actions";
import {
  DOSSIER_PRESET_CATALOG,
  type AetherState,
  type BladeState,
  type DomainState,
  type DossierPhysicsFamily,
  type VampiricState,
} from "@/lib/dossier-presets";
import type { DossierAlignment } from "@/lib/dossier-theme";

const SHOWCASE_SAMPLES: Partial<
  Record<
    DossierPhysicsFamily,
    { character: string; epithet: string; summary: string; stats: Array<[string, number]> }
  >
> = {
  blood: {
    character: "Elizah",
    epithet: "Crimson Sovereign · Blood Manipulation",
    summary:
      "Viscous arterial tendrils pulse to a slow lub-dub heartbeat while custom WebGL droplets burst radially on hover, tap, or trigger.",
    stats: [
      ["Control", 94],
      ["Lethality", 91],
      ["Viscosity", 88],
    ],
  },
  aether: {
    character: "Xinea",
    epithet: "Aether Weaver · Dual-State Entity",
    summary:
      "Toggle between her serene True State and volatile Chaos State to watch the shader uniforms, fracture glints, and wash morph smoothly over 1200ms.",
    stats: [
      ["Resonance", 98],
      ["Reality Flux", 95],
      ["Stability", 76],
    ],
  },
  lightning: {
    character: "Zayn",
    epithet: "Storm Conduit · Lightning & Thunder",
    summary:
      "Low-frequency thunderhead ink washes punctuated by crisp corner arcs and zero-shake typography locking.",
    stats: [
      ["Velocity", 96],
      ["Voltage", 92],
      ["Precision", 84],
    ],
  },
  "red-lightning": {
    character: "Alt Zayn",
    epithet: "Apex Tempest · Red Lightning",
    summary:
      "Legendary crimson voltage with deep ink voids, anticipation ember pull-ins, and faint border shockwave settles.",
    stats: [
      ["Output", 99],
      ["Volatility", 93],
      ["Speed", 97],
    ],
  },
  wind: {
    character: "Ethan Thorne",
    epithet: "Jade Gale · Green Wind",
    summary:
      "Advected directional slipstreams with banking emerald gusts and bright celadon crests across the frame edge.",
    stats: [
      ["Agility", 95],
      ["Reach", 88],
      ["Flow", 94],
    ],
  },
  justice: {
    character: "Grace",
    epithet: "Sovereign Verdict · Divine Justice",
    summary:
      "Symmetry-locked architectural rails, plumb-line gold motes, and measured sheen sweeps for high-authority dossiers.",
    stats: [
      ["Authority", 97],
      ["Order", 99],
      ["Resolve", 96],
    ],
  },
  flame: {
    character: "Azwar",
    epithet: "Pyre Sovereign · Thermal Embers",
    summary:
      "Buoyant ember flares lift with sinusoidal convection turbulence and bright incandescent cores across the dossier frame.",
    stats: [
      ["Heat", 95],
      ["Burst", 92],
      ["Control", 86],
    ],
  },
  "dark-magic": {
    character: "Lucan",
    epithet: "Abyssal Weaver · Dark Magic",
    summary:
      "Void-ink eddies draw ambient light inward while sharp umbra arcs trace the perimeter without clouding dossier copy.",
    stats: [
      ["Corruption", 96],
      ["Range", 91],
      ["Cunning", 93],
    ],
  },
  "draconic-flame": {
    character: "Diablo",
    epithet: "Infernal Calamity · Draconic Flame",
    summary:
      "High-pressure volcanic plumes erupt behind deep obsidian framing for mythic-tier villain encounters.",
    stats: [
      ["Destruction", 99],
      ["Scale", 97],
      ["Presence", 98],
    ],
  },
};

function readInitialPreset(): DossierPhysicsFamily {
  if (typeof window === "undefined") return "blood";
  const param = new URLSearchParams(window.location.search).get("preset");
  if (param && DOSSIER_PRESET_CATALOG.some((p) => p.id === param)) {
    return param as DossierPhysicsFamily;
  }
  return "blood";
}

function readInitialSecondary(): "" | DossierPhysicsFamily {
  if (typeof window === "undefined") return "";
  const param = new URLSearchParams(window.location.search).get("dual");
  if (param && DOSSIER_PRESET_CATALOG.some((p) => p.id === param)) {
    return param as DossierPhysicsFamily;
  }
  return "";
}

export function SilkShowcasePage() {
  const [presetId, setPresetId] = useState<DossierPhysicsFamily>(readInitialPreset);
  const [secondaryId, setSecondaryId] = useState<"" | DossierPhysicsFamily>(readInitialSecondary);
  const [frameMode, setFrameMode] = useState<"page" | "card">("page");
  const [aetherState, setAetherState] = useState<AetherState>("true");
  const [vampiricState, setVampiricState] = useState<VampiricState>("dormant");
  const [domainState, setDomainState] = useState<DomainState>("sealed");
  const [bladeState, setBladeState] = useState<BladeState>("sheathed");
  const [eagleVision, setEagleVision] = useState(false);
  const [balance, setBalance] = useState(0);
  const [reducedPreview, setReducedPreview] = useState(false);
  const [burstSignal, setBurstSignal] = useState(0);
  const [customColors, setCustomColors] = useState<{
    primary?: string;
    secondary?: string;
    glow?: string;
  }>({});

  const selected = useMemo(
    () => DOSSIER_PRESET_CATALOG.find((p) => p.id === presetId) ?? DOSSIER_PRESET_CATALOG[0]!,
    [presetId],
  );

  const mergedTheme = useMemo(() => {
    const base = selected.theme;
    const alignment: DossierAlignment =
      presetId === "aether" && aetherState === "chaos" ? "villain" : base.alignment;
    return {
      ...base,
      physics: presetId,
      secondaryPhysics: secondaryId || undefined,
      primary: customColors.primary ?? base.primary,
      secondary: customColors.secondary ?? base.secondary,
      glow: customColors.glow ?? base.glow,
      alignment,
    };
  }, [selected, presetId, secondaryId, aetherState, customColors]);

  const sample = SHOWCASE_SAMPLES[presetId] ?? {
    character: selected.label,
    epithet: `${selected.tierLabel ?? "Archive"} · Live Shader Preset`,
    summary:
      "Every discipline drives its own WebGL ribbon physics, corner motif geometry, and ambient particle behavior while keeping center typography locked and calm.",
    stats: [
      ["Flow", 89],
      ["Contrast", 94],
      ["Stability", 98],
    ],
  };

  const resetOverrides = () => {
    setSecondaryId("");
    setCustomColors({});
    setAetherState("true");
    setVampiricState("dormant");
    setDomainState("sealed");
    setBladeState("sheathed");
    setEagleVision(false);
    setBalance(0);
    setReducedPreview(false);
  };

  return (
    <main className="mx-auto min-h-dvh max-w-6xl px-4 pb-20 pt-5 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-3">
        <div className="flex items-center gap-3">
          <Link
            to="/characters"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-medium text-foreground transition hover:border-accent"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Characters
          </Link>
          <div>
            <p className="text-[10px] uppercase tracking-[0.35em] text-muted-foreground">
              Interactive WebGL Sandbox
            </p>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Silk Showcase
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={presetId === "blood" ? "secondary" : "outline"}
            onClick={() => {
              setPresetId("blood");
              setCustomColors({});
              setBurstSignal((n) => n + 1);
            }}
            className="h-8 gap-1.5 text-xs"
          >
            <Droplets className="h-3.5 w-3.5 text-rose-500" aria-hidden />
            Elizah
          </Button>
          <Button
            type="button"
            size="sm"
            variant={presetId === "aether" ? "secondary" : "outline"}
            onClick={() => {
              setPresetId("aether");
              setCustomColors({});
              setBurstSignal((n) => n + 1);
            }}
            className="h-8 gap-1.5 text-xs"
          >
            <Orbit className="h-3.5 w-3.5 text-violet-500" aria-hidden />
            Xinea
          </Button>
          <Button
            type="button"
            size="sm"
            variant={presetId === "lightning" ? "secondary" : "outline"}
            onClick={() => {
              setPresetId("lightning");
              setCustomColors({});
              setBurstSignal((n) => n + 1);
            }}
            className="h-8 gap-1.5 text-xs"
          >
            <Zap className="h-3.5 w-3.5 text-sky-500" aria-hidden />
            Zayn
          </Button>
          <Button
            type="button"
            size="sm"
            variant={presetId === "wind" ? "secondary" : "outline"}
            onClick={() => {
              setPresetId("wind");
              setCustomColors({});
              setBurstSignal((n) => n + 1);
            }}
            className="h-8 gap-1.5 text-xs"
          >
            <Wind className="h-3.5 w-3.5 text-teal-500" aria-hidden />
            Ethan
          </Button>
          <Button
            type="button"
            size="sm"
            variant={presetId === "flame" ? "secondary" : "outline"}
            onClick={() => {
              setPresetId("flame");
              setCustomColors({});
              setBurstSignal((n) => n + 1);
            }}
            className="h-8 gap-1.5 text-xs"
          >
            <Flame className="h-3.5 w-3.5 text-amber-500" aria-hidden />
            Azwar
          </Button>
          <Button
            type="button"
            size="sm"
            variant={presetId === "nature" ? "secondary" : "outline"}
            onClick={() => {
              setPresetId("nature");
              setCustomColors({});
              setBurstSignal((n) => n + 1);
            }}
            className="h-8 gap-1.5 text-xs"
          >
            <Leaf className="h-3.5 w-3.5 text-emerald-500" aria-hidden />
            Nytheris
          </Button>
          <Button
            type="button"
            size="sm"
            variant={presetId === "justice" ? "secondary" : "outline"}
            onClick={() => {
              setPresetId("justice");
              setCustomColors({});
              setBurstSignal((n) => n + 1);
            }}
            className="h-8 gap-1.5 text-xs"
          >
            <Scale className="h-3.5 w-3.5 text-amber-400" aria-hidden />
            Grace
          </Button>
          <Button
            type="button"
            size="sm"
            variant={presetId === "red-lightning" ? "secondary" : "outline"}
            onClick={() => {
              setPresetId("red-lightning");
              setCustomColors({});
              setBurstSignal((n) => n + 1);
            }}
            className="h-8 gap-1.5 text-xs"
          >
            <Zap className="h-3.5 w-3.5 text-red-500" aria-hidden />
            Alt Zayn
          </Button>
          <Button
            type="button"
            size="sm"
            variant={presetId === "dark-magic" ? "secondary" : "outline"}
            onClick={() => {
              setPresetId("dark-magic");
              setCustomColors({});
              setBurstSignal((n) => n + 1);
            }}
            className="h-8 gap-1.5 text-xs"
          >
            <Moon className="h-3.5 w-3.5 text-indigo-400" aria-hidden />
            Lucan
          </Button>
          <Button
            type="button"
            size="sm"
            variant={presetId === "draconic-flame" ? "secondary" : "outline"}
            onClick={() => {
              setPresetId("draconic-flame");
              setCustomColors({});
              setBurstSignal((n) => n + 1);
            }}
            className="h-8 gap-1.5 text-xs"
          >
            <Flame className="h-3.5 w-3.5 text-orange-500" aria-hidden />
            Diablo
          </Button>
        </div>
      </div>

      {/* Controls Bar */}
      <section
        aria-label="Silk shader controls"
        className="mb-5 grid gap-3 rounded-xl border border-border/70 bg-card/80 p-4 backdrop-blur-sm lg:grid-cols-[1.2fr_1fr_auto]"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Ability world
            </span>
            <select
              value={presetId}
              onChange={(e) => {
                setPresetId(e.target.value as DossierPhysicsFamily);
                setCustomColors({});
              }}
              className="h-9 rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
            >
              {DOSSIER_PRESET_CATALOG.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                  {p.tierLabel ? ` (${p.tierLabel})` : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Dual-power overlay
            </span>
            <select
              value={secondaryId}
              onChange={(e) => setSecondaryId(e.target.value as "" | DossierPhysicsFamily)}
              className="h-9 rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
            >
              <option value="">None (Pure preset)</option>
              {DOSSIER_PRESET_CATALOG.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <label className="grid gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
            Primary
            <input
              type="color"
              aria-label="Primary color"
              value={mergedTheme.primary}
              onChange={(e) => setCustomColors((c) => ({ ...c, primary: e.target.value }))}
              className="h-9 w-11 cursor-pointer rounded border border-border bg-background p-0.5"
            />
          </label>
          <label className="grid gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
            Secondary
            <input
              type="color"
              aria-label="Secondary color"
              value={mergedTheme.secondary}
              onChange={(e) => setCustomColors((c) => ({ ...c, secondary: e.target.value }))}
              className="h-9 w-11 cursor-pointer rounded border border-border bg-background p-0.5"
            />
          </label>
          <label className="grid gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
            Glow
            <input
              type="color"
              aria-label="Glow color"
              value={mergedTheme.glow}
              onChange={(e) => setCustomColors((c) => ({ ...c, glow: e.target.value }))}
              className="h-9 w-11 cursor-pointer rounded border border-border bg-background p-0.5"
            />
          </label>
          <div className="flex items-center gap-1 rounded-md border border-border bg-background p-0.5">
            {(["page", "card"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setFrameMode(m)}
                aria-pressed={frameMode === m}
                className={`h-8 rounded px-2.5 text-[11px] font-medium capitalize transition ${
                  frameMode === m
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <Button
            type="button"
            size="sm"
            variant={reducedPreview ? "secondary" : "outline"}
            onClick={() => setReducedPreview((v) => !v)}
            aria-pressed={reducedPreview}
            className="h-9 text-xs"
          >
            {reducedPreview ? "Static Preview" : "Motion Live"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={async () => {
              const url = new URL(window.location.href);
              url.searchParams.set("preset", presetId);
              if (secondaryId) url.searchParams.set("dual", secondaryId);
              else url.searchParams.delete("dual");
              try {
                await navigator.clipboard.writeText(url.toString());
                toast.success("Copied shareable Silk Studio link.");
              } catch {
                toast.error("Could not copy link in this browser.");
              }
            }}
            className="h-9 gap-1.5 text-xs"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden />
            Share
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={resetOverrides}
            className="h-9 gap-1.5 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            Reset
          </Button>
        </div>

        {/* Context-sensitive ability triggers */}
        <div className="flex flex-wrap items-center gap-2 border-t border-border/50 pt-3 lg:col-span-3">
          {(() => {
            const burstKind = resolveBurstDiscipline(sample.character, presetId);
            const meta = burstKind ? resolveBurstButtonMeta(burstKind) : null;
            return (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setBurstSignal((n) => n + 1)}
                className={`h-8 gap-1.5 text-xs ${
                  meta ? meta.accentClass : "border-rose-500/50 text-rose-700 dark:text-rose-200"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden />
                Trigger {meta ? meta.label : "Ability Burst"}
              </Button>
            );
          })()}
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-pressed={aetherState === "chaos"}
            onClick={() => {
              if (presetId !== "aether") setPresetId("aether");
              setAetherState((s) => (s === "true" ? "chaos" : "true"));
            }}
            className="h-8 gap-1.5 border-violet-500/50 text-xs text-violet-700 hover:bg-violet-500/10 dark:text-violet-200"
          >
            <Orbit className="h-3.5 w-3.5 text-violet-500" aria-hidden />
            Aether: {aetherState === "chaos" ? "Chaos → True" : "True → Chaos"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={vampiricState === "awakened" ? "secondary" : "outline"}
            onClick={() => setVampiricState((v) => (v === "dormant" ? "awakened" : "dormant"))}
            className="h-8 text-xs"
          >
            Vampiric: {vampiricState}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={domainState === "domain" ? "secondary" : "outline"}
            onClick={() =>
              setDomainState((d) =>
                d === "sealed" ? "manifesting" : d === "manifesting" ? "domain" : "sealed",
              )
            }
            className="h-8 text-xs capitalize"
          >
            Domain: {domainState}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={bladeState === "drawn" ? "secondary" : "outline"}
            onClick={() => setBladeState((b) => (b === "sheathed" ? "drawn" : "sheathed"))}
            className="h-8 text-xs capitalize"
          >
            Blade: {bladeState}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={eagleVision ? "secondary" : "outline"}
            onClick={() => setEagleVision((v) => !v)}
            className="h-8 text-xs"
          >
            Eagle Vision: {eagleVision ? "On" : "Off"}
          </Button>
          <label className="ml-auto flex items-center gap-2 text-[11px] text-muted-foreground">
            Order / Chaos
            <input
              type="range"
              min={-100}
              max={100}
              step={10}
              value={Math.round(balance * 100)}
              onChange={(e) => setBalance(Number(e.target.value) / 100)}
              aria-label="Order and Chaos duality balance"
              className="w-24 accent-violet-500"
            />
          </label>
        </div>
      </section>

      {/* Live DossierFrame Stage */}
      <DossierFrame
        mode={frameMode}
        enableShaderOnCard
        theme={mergedTheme}
        aetherState={aetherState}
        vampiricState={vampiricState}
        domainState={domainState}
        bladeState={bladeState}
        eagleVision={eagleVision}
        duality={{ balance, mode: "split", tier: "primordial" }}
        reducedMotion={reducedPreview}
        burstSignal={burstSignal}
        className={frameMode === "card" ? "mx-auto max-w-xl" : undefined}
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.3em] text-foreground/70 dark:text-white/70">
                <Sparkles className="h-3 w-3" aria-hidden />
                {selected.label}
                {secondaryId ? ` + ${secondaryId}` : ""}
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground dark:text-white sm:text-5xl">
                {sample.character}
              </h2>
              <p className="mt-1 text-sm text-foreground/75 dark:text-white/75">{sample.epithet}</p>
            </div>
            <span className="rounded-full border border-foreground/15 bg-foreground/5 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-foreground/85 dark:border-white/20 dark:bg-white/10 dark:text-white/85">
              {mergedTheme.alignment} · {frameMode}
            </span>
          </div>

          <p className="max-w-2xl text-sm leading-relaxed text-foreground/85 dark:text-white/85 sm:text-base">
            {sample.summary}
          </p>

          <div className="grid gap-3 pt-2 sm:grid-cols-3">
            {sample.stats.map(([label, val]) => (
              <div
                key={label}
                className="rounded-lg border border-foreground/10 bg-foreground/5 p-3 backdrop-blur-sm dark:border-white/15 dark:bg-black/25"
              >
                <div className="flex items-center justify-between text-xs text-foreground/75 dark:text-white/75">
                  <span>{label}</span>
                  <span className="font-mono font-semibold text-foreground dark:text-white">
                    {val}
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-foreground/15 dark:bg-white/15">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${val}%`, background: mergedTheme.glow }}
                  />
                </div>
              </div>
            ))}
          </div>

          {presetId === "blood" && (
            <p className="text-xs text-foreground/65 dark:text-white/65">
              Click or tap anywhere on this frame to spawn a localized viscous WebGL blood splash.
            </p>
          )}
          {presetId === "aether" && (
            <p className="text-xs text-foreground/65 dark:text-white/65">
              Current Aether state:{" "}
              <strong className="text-foreground dark:text-white">
                {aetherState.toUpperCase()}
              </strong>{" "}
              — toggle above to
              watch the 1200ms cubic ease-in-out shader morph without reloading WebGL.
            </p>
          )}
        </div>
      </DossierFrame>
      {(() => {
        const activeKind = resolveBurstDiscipline(sample.character, presetId);
        if (!activeKind || activeKind === "blood") return null;
        return (
          <DossierBloodBurstOverlay
            active
            discipline={activeKind}
            burstSignal={burstSignal}
            primary={mergedTheme.primary}
            secondary={mergedTheme.secondary}
            glow={mergedTheme.glow}
            reducedMotion={reducedPreview}
          />
        );
      })()}
    </main>
  );
}
