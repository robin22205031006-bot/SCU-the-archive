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
import { LayoutGroup, motion } from "framer-motion";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MotionPresence } from "@/components/app-motion";
import { useAppMotion } from "@/hooks/use-app-motion";
import { DossierFrame } from "@/components/dossier-frame";
import silkStudioBackdrop from "@/assets/images/silk_studio_backdrop_1798182290959.jpg";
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
  const { motionActive: appMotionActive, spec } = useAppMotion();
  const stageAnimate = appMotionActive && !reducedPreview;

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
      <header className="relative mb-6 overflow-hidden rounded-2xl border border-border/60 bg-slate-950 shadow-xl">
        <img
          src={silkStudioBackdrop}
          alt="Draped obsidian silk ribbons with warm bronze edge highlights"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/70 to-slate-950/55"
          aria-hidden="true"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-8 sm:py-8">
          <div className="flex items-center gap-4">
            <Link
              to="/characters"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/25 bg-white/10 px-3 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Characters
            </Link>
            <div>
              <p className="text-xs font-medium tracking-[0.22em] text-amber-200/85">
                Interactive Shader Gallery
              </p>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Silk Showcase
              </h1>
            </div>
          </div>
          <p className="text-xs text-slate-300/85">
            {DOSSIER_PRESET_CATALOG.length} disciplines · Live WebGL · Reduced-motion safe
          </p>
        </div>
      </header>

      <LayoutGroup id="silk-presets">
        <div className="mb-5 flex flex-wrap items-center gap-1.5 border-b border-border/70 pb-3">
          {(
            [
              ["blood", "Elizah", Droplets, "text-rose-500"],
              ["aether", "Xinea", Orbit, "text-violet-500"],
              ["lightning", "Zayn", Zap, "text-sky-500"],
              ["wind", "Ethan", Wind, "text-teal-500"],
              ["flame", "Azwar", Flame, "text-amber-500"],
              ["nature", "Nytheris", Leaf, "text-emerald-500"],
              ["justice", "Grace", Scale, "text-amber-400"],
              ["red-lightning", "Alt Zayn", Zap, "text-red-500"],
              ["dark-magic", "Lucan", Moon, "text-indigo-400"],
              ["draconic-flame", "Diablo", Flame, "text-orange-500"],
            ] as const
          ).map(([id, label, Icon, iconClass]) => {
            const active = presetId === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setPresetId(id);
                  setCustomColors({});
                  setBurstSignal((n) => n + 1);
                }}
                className={`isolate relative inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                  active
                    ? "text-foreground"
                    : "border border-border/70 bg-background/60 text-muted-foreground hover:text-foreground"
                }`}
              >
                {active &&
                  (stageAnimate ? (
                    <motion.span
                      layoutId="silk-preset-active"
                      transition={spec.tabIndicatorTransition}
                      className="absolute inset-0 -z-10 rounded-lg border border-foreground/20 bg-secondary shadow-sm"
                      aria-hidden="true"
                    />
                  ) : (
                    <span
                      className="absolute inset-0 -z-10 rounded-lg border border-foreground/20 bg-secondary"
                      aria-hidden="true"
                    />
                  ))}
                <Icon className={`h-3.5 w-3.5 ${iconClass}`} aria-hidden />
                {label}
              </button>
            );
          })}
        </div>
      </LayoutGroup>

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
          <LayoutGroup id="silk-frame-mode">
            <div className="flex items-center gap-1 rounded-md border border-border bg-background p-0.5">
              {(["page", "card"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setFrameMode(m)}
                  aria-pressed={frameMode === m}
                  className={`isolate relative h-8 rounded px-2.5 text-[11px] font-medium capitalize transition-colors ${
                    frameMode === m
                      ? "text-background"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {frameMode === m &&
                    (stageAnimate ? (
                      <motion.span
                        layoutId="silk-frame-mode-pill"
                        transition={spec.tabIndicatorTransition}
                        className="absolute inset-0 -z-10 rounded bg-foreground"
                        aria-hidden="true"
                      />
                    ) : (
                      <span
                        className="absolute inset-0 -z-10 rounded bg-foreground"
                        aria-hidden="true"
                      />
                    ))}
                  {m}
                </button>
              ))}
            </div>
          </LayoutGroup>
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

      {/* Live DossierFrame Stage with layout choreography */}
      <motion.div
        layout={stageAnimate ? "position" : false}
        transition={stageAnimate ? { duration: 0.36, ease: [0.16, 1, 0.3, 1] } : { duration: 0 }}
        className={frameMode === "card" ? "mx-auto max-w-xl" : undefined}
      >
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
        >
          <MotionPresence mode="wait" initial={false}>
            <motion.div
              key={`${presetId}-${secondaryId}`}
              initial={stageAnimate ? { opacity: 0, y: 10 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={stageAnimate ? { opacity: 0, y: -8 } : undefined}
              transition={
                stageAnimate ? { duration: 0.24, ease: [0.16, 1, 0.3, 1] } : { duration: 0 }
              }
              className="space-y-5"
            >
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
                  <p className="mt-1 text-sm text-foreground/75 dark:text-white/75">
                    {sample.epithet}
                  </p>
                </div>
                <p className="text-xs font-medium capitalize text-foreground/75 dark:text-white/75">
                  {mergedTheme.alignment} · {frameMode} view
                </p>
              </div>

              <p className="max-w-2xl text-sm leading-relaxed text-foreground/85 dark:text-white/85 sm:text-base">
                {sample.summary}
              </p>

              <div className="grid gap-3 pt-2 sm:grid-cols-3">
                {sample.stats.map(([label, val], idx) => (
                  <motion.div
                    key={label}
                    initial={stageAnimate ? { opacity: 0, y: 8 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={
                      stageAnimate
                        ? {
                            duration: 0.26,
                            delay: Math.min(idx * 0.05, 0.15),
                            ease: [0.22, 1, 0.36, 1],
                          }
                        : { duration: 0 }
                    }
                    className="rounded-lg border border-foreground/10 bg-foreground/5 p-3 backdrop-blur-sm dark:border-white/15 dark:bg-black/25"
                  >
                    <div className="flex items-center justify-between text-xs text-foreground/75 dark:text-white/75">
                      <span>{label}</span>
                      <span className="font-mono font-semibold tabular-nums text-foreground dark:text-white">
                        {val}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-foreground/15 dark:bg-white/15">
                      <motion.div
                        className="h-full w-full origin-left rounded-full will-change-transform"
                        initial={stageAnimate ? { scaleX: 0 } : { scaleX: val / 100 }}
                        animate={{ scaleX: val / 100 }}
                        transition={
                          stageAnimate
                            ? { duration: 0.55, delay: 0.08 + idx * 0.06, ease: [0.16, 1, 0.3, 1] }
                            : { duration: 0 }
                        }
                        style={{ background: mergedTheme.glow }}
                      />
                    </div>
                  </motion.div>
                ))}
              </div>

              {presetId === "blood" && (
                <p className="text-xs text-foreground/65 dark:text-white/65">
                  Click or tap anywhere on this frame to spawn a localized viscous WebGL blood
                  splash.
                </p>
              )}
              {presetId === "aether" && (
                <p className="text-xs text-foreground/65 dark:text-white/65">
                  Current Aether state:{" "}
                  <strong className="text-foreground dark:text-white">
                    {aetherState.toUpperCase()}
                  </strong>{" "}
                  — toggle above to watch the 1200ms cubic ease-in-out shader morph without
                  reloading WebGL.
                </p>
              )}
            </motion.div>
          </MotionPresence>
        </DossierFrame>
      </motion.div>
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
