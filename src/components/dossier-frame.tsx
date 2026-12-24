import React, { useEffect, useMemo, useRef, useState } from "react";
import { clampDossierTheme, type DossierMotifStyle, type DossierTheme } from "@/lib/dossier-theme";
import type {
  AetherState,
  BeastArchetype,
  BladeState,
  CardAbilitySlot,
  DomainState,
  DossierPhysicsFamily,
  DualityState,
  FlameTier,
  VampiricState,
  WeaponClass,
} from "@/lib/dossier-presets";
import { createBloodBurstController, type BloodBurstController } from "@/lib/blood-burst-gl";
import { createPhysicsOverlayController } from "@/lib/dossier-physics-canvas";
import {
  AETHER_MORPH_DURATION_MS,
  createSilkRibbonController,
  type SilkRibbonController,
} from "@/lib/silk-ribbon-gl";
import { cn } from "@/lib/utils";

export interface DossierFrameProps {
  /** "page" enables dual left/right WebGL ribbons + physics overlay; "card" stays lightweight unless enableShaderOnCard is true. */
  mode?: "card" | "page";
  theme: DossierTheme & {
    physics?: DossierPhysicsFamily;
    secondaryPhysics?: DossierPhysicsFamily;
    viscosity?: number;
    pulseRate?: number;
    turbulence?: number;
    smokeDensity?: number;
    chaosMix?: number;
  };
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  /** Override system prefers-reduced-motion check. */
  reducedMotion?: boolean;
  /** Opt in to running a single WebGL ribbon canvas on a featured card (avoid in long lists). */
  enableShaderOnCard?: boolean;
  /** Optional ability-specific interactive state props. */
  aetherState?: AetherState;
  tier?: "standard" | "guardian" | "legendary";
  weaponClass?: WeaponClass;
  eagleVision?: boolean;
  bladeState?: BladeState;
  cursed?: boolean;
  slots?: CardAbilitySlot[];
  domainState?: DomainState;
  duality?: DualityState;
  vampiricState?: VampiricState;
  beastArchetype?: BeastArchetype;
  flameTier?: FlameTier;
  /** Incrementing trigger to fire a WebGL blood particle burst on demand. */
  burstSignal?: number;
}

function useReducedMotion(override?: boolean): boolean {
  const [sys, setSys] = useState(false);
  useEffect(() => {
    if (override !== undefined || typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setSys(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [override]);
  return override ?? sys;
}

function resolveEffectivePhysics(props: DossierFrameProps): DossierPhysicsFamily {
  if (props.cursed) return "cursed-katana";
  if (props.flameTier) {
    if (props.flameTier === "dragons") return "dragons-flame";
    if (props.flameTier === "draconic") return "draconic-flame";
    if (props.flameTier === "blue-flame") return "blue-flame";
    return "flame";
  }
  if (props.beastArchetype === "wolf") return "beast-wolf";
  if (props.beastArchetype === "divine-wolf") return "beast-divine-wolf";
  if (props.beastArchetype === "dragon") return "beast-dragon";
  const base = props.theme.physics ?? "silk";
  if (props.tier === "legendary") {
    if (base === "lightning") return "red-lightning";
    if (base === "wind") return "green-wind-legendary";
  }
  if (props.tier === "guardian" && base === "aqua") return "aqua-guardian";
  return base;
}

function MotifGlyph({
  style,
  primary,
  secondary,
  physics,
}: {
  style: DossierMotifStyle;
  primary: string;
  secondary: string;
  physics: DossierPhysicsFamily;
}) {
  if (
    physics === "martial" ||
    physics === "assassin" ||
    physics === "katana" ||
    physics === "cursed-katana"
  ) {
    return (
      <svg viewBox="0 0 120 120" fill="none" className="h-full w-full" aria-hidden="true">
        <path
          d="M12 72 L12 12 L72 12"
          stroke={secondary}
          strokeWidth="1.8"
          strokeOpacity="0.72"
          strokeLinecap="square"
        />
        <path d="M22 46 L22 22 L46 22" stroke={primary} strokeWidth="1.2" strokeOpacity="0.7" />
        <circle cx="22" cy="22" r="2.2" fill={secondary} fillOpacity="0.82" />
      </svg>
    );
  }
  if (
    physics === "justice" ||
    physics === "arcane" ||
    physics === "curse" ||
    physics === "card-magic"
  ) {
    return (
      <svg viewBox="0 0 120 120" fill="none" className="h-full w-full" aria-hidden="true">
        <circle cx="34" cy="34" r="26" stroke={secondary} strokeWidth="1.2" strokeOpacity="0.58" />
        <circle
          cx="34"
          cy="34"
          r="16"
          stroke={primary}
          strokeWidth="1.1"
          strokeOpacity="0.7"
          strokeDasharray="3 4"
        />
        <path
          d="M34 4 L38 30 L64 34 L38 38 L34 64 L30 38 L4 34 L30 30 Z"
          fill={secondary}
          fillOpacity="0.24"
          stroke={secondary}
          strokeWidth="0.9"
          strokeOpacity="0.65"
        />
      </svg>
    );
  }
  if (physics === "blood") {
    return (
      <svg viewBox="0 0 120 120" fill="none" className="h-full w-full" aria-hidden="true">
        <path
          d="M10 10 C 48 16, 62 42, 48 84"
          stroke={primary}
          strokeWidth="3.2"
          strokeOpacity="0.78"
          strokeLinecap="round"
        />
        <path
          d="M10 10 C 30 34, 68 38, 96 20"
          stroke={secondary}
          strokeWidth="1.2"
          strokeOpacity="0.56"
          strokeLinecap="round"
        />
        <circle cx="52" cy="54" r="3.4" fill={primary} fillOpacity="0.72" />
        <circle cx="48" cy="84" r="2.2" fill={secondary} fillOpacity="0.68" />
      </svg>
    );
  }
  switch (style) {
    case "vines":
      return (
        <svg viewBox="0 0 120 120" fill="none" className="h-full w-full" aria-hidden="true">
          <path
            d="M4 114 C 24 88, 36 62, 62 40 C 78 26, 96 16, 114 8"
            stroke={secondary}
            strokeWidth="1.6"
            strokeOpacity="0.68"
            strokeLinecap="round"
          />
          <path
            d="M28 84 C 12 72, 10 56, 22 46 C 32 58, 34 72, 28 84 Z"
            fill={primary}
            fillOpacity="0.52"
          />
          <path
            d="M52 56 C 46 36, 56 22, 72 20 C 72 36, 64 50, 52 56 Z"
            fill={secondary}
            fillOpacity="0.46"
          />
          <path
            d="M78 30 C 90 36, 100 32, 106 20 C 94 18, 84 22, 78 30 Z"
            fill={primary}
            fillOpacity="0.58"
          />
        </svg>
      );
    case "feathers":
      return (
        <svg viewBox="0 0 120 120" fill="none" className="h-full w-full" aria-hidden="true">
          <path
            d="M12 108 C 28 68, 56 38, 108 12 C 92 48, 66 78, 28 96 Z"
            fill={primary}
            fillOpacity="0.34"
            stroke={secondary}
            strokeWidth="1.2"
            strokeOpacity="0.65"
          />
          <path
            d="M12 108 Q 56 64 108 12"
            stroke={secondary}
            strokeWidth="1.4"
            strokeOpacity="0.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case "shards":
      return (
        <svg viewBox="0 0 120 120" fill="none" className="h-full w-full" aria-hidden="true">
          <polygon
            points="10,10 68,22 24,70"
            fill={primary}
            fillOpacity="0.42"
            stroke={secondary}
            strokeWidth="1.1"
            strokeOpacity="0.62"
          />
          <polygon
            points="44,32 96,18 66,64"
            fill={secondary}
            fillOpacity="0.25"
            stroke={secondary}
            strokeWidth="0.9"
            strokeOpacity="0.5"
          />
        </svg>
      );
    case "embers":
      return (
        <svg viewBox="0 0 120 120" fill="none" className="h-full w-full" aria-hidden="true">
          <path
            d="M18 106 C 14 78, 34 62, 30 34 C 46 52, 54 72, 42 102 Z"
            fill={primary}
            fillOpacity="0.44"
          />
          <path
            d="M44 92 C 42 74, 58 60, 56 42 C 68 56, 70 72, 58 92 Z"
            fill={secondary}
            fillOpacity="0.42"
          />
          <circle cx="72" cy="28" r="4" fill={secondary} fillOpacity="0.72" />
        </svg>
      );
    case "petals":
      return (
        <svg viewBox="0 0 120 120" fill="none" className="h-full w-full" aria-hidden="true">
          <path
            d="M18 54 C 24 28, 48 22, 62 36 C 50 56, 30 62, 18 54 Z"
            fill={secondary}
            fillOpacity="0.46"
          />
          <path
            d="M36 86 C 48 62, 74 58, 86 72 C 74 90, 50 94, 36 86 Z"
            fill={primary}
            fillOpacity="0.44"
          />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 120 120" fill="none" className="h-full w-full" aria-hidden="true">
          <circle
            cx="34"
            cy="34"
            r="24"
            stroke={secondary}
            strokeWidth="1.2"
            strokeOpacity="0.55"
          />
          <path
            d="M34 4 L38 30 L64 34 L38 38 L34 64 L30 38 L4 34 L30 30 Z"
            fill={secondary}
            fillOpacity="0.28"
          />
        </svg>
      );
  }
}

export function DossierFrame(props: DossierFrameProps) {
  const {
    mode = "page",
    theme,
    children,
    className,
    contentClassName,
    reducedMotion,
    enableShaderOnCard = false,
    aetherState,
    eagleVision = false,
    bladeState,
    slots,
    domainState = "sealed",
    duality,
    vampiricState,
    burstSignal,
  } = props;

  const safeTheme = useMemo(() => clampDossierTheme(theme), [theme]);
  const physics = resolveEffectivePhysics(props);
  const reduced = useReducedMotion(reducedMotion);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const leftCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rightCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bloodBurstCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ribbonCtrlsRef = useRef<SilkRibbonController[]>([]);
  const bloodBurstCtrlRef = useRef<BloodBurstController | null>(null);
  const overlayCtrlRef = useRef<ReturnType<typeof createPhysicsOverlayController> | null>(null);
  const [borderSettle, setBorderSettle] = useState(0);
  const [hovered, setHovered] = useState(false);

  const useShaders = mode === "page" || enableShaderOnCard;
  const chaosMix = aetherState === "chaos" ? 1 : aetherState === "true" ? 0 : (theme.chaosMix ?? 0);
  const effPrimary =
    aetherState === "chaos"
      ? "#8c1728"
      : vampiricState === "awakened"
        ? "#841c34"
        : safeTheme.primary;
  const effGlow =
    aetherState === "chaos" ? "#ff3b5c" : vampiricState === "awakened" ? "#e0506b" : safeTheme.glow;

  const mergedTheme = useMemo(
    () => ({ ...safeTheme, primary: effPrimary, glow: effGlow }),
    [safeTheme, effPrimary, effGlow],
  );

  // Keep latest options in a ref so WebGL creation stays decoupled from 1200ms morph updates
  const latestStateRef = useRef({
    mergedTheme,
    chaosMix,
    balance: duality?.balance,
    viscosity: theme.viscosity,
    pulseRate: theme.pulseRate,
    turbulence: theme.turbulence,
    smokeDensity: theme.smokeDensity,
    secondaryPhysics: theme.secondaryPhysics,
    effPrimary,
    effSecondary: safeTheme.secondary,
    effGlow,
    reduced,
  });
  latestStateRef.current = {
    mergedTheme,
    chaosMix,
    balance: duality?.balance,
    viscosity: theme.viscosity,
    pulseRate: theme.pulseRate,
    turbulence: theme.turbulence,
    smokeDensity: theme.smokeDensity,
    secondaryPhysics: theme.secondaryPhysics,
    effPrimary,
    effSecondary: safeTheme.secondary,
    effGlow,
    reduced,
  };

  // Layer 2: Persistent WebGL ability-specific ribbon/border shaders (never recreated on morph)
  useEffect(() => {
    if (!useShaders) return;
    const init = latestStateRef.current;
    const ctrls: SilkRibbonController[] = [];
    if (leftCanvasRef.current) {
      ctrls.push(
        createSilkRibbonController(leftCanvasRef.current, {
          side: mode === "page" ? "left" : "top",
          theme: init.mergedTheme,
          physicsMode: physics,
          viscosity: init.viscosity,
          pulse: init.pulseRate,
          chaosMix: init.chaosMix,
          balance: init.balance,
          turbulence: init.turbulence,
          smoke: init.smokeDensity,
          reducedMotion: init.reduced,
          fpsCap: 30,
        }),
      );
    }
    if (mode === "page" && rightCanvasRef.current) {
      ctrls.push(
        createSilkRibbonController(rightCanvasRef.current, {
          side: "right",
          theme: init.mergedTheme,
          physicsMode: physics,
          viscosity: init.viscosity,
          pulse: init.pulseRate,
          chaosMix: init.chaosMix,
          balance: init.balance,
          turbulence: init.turbulence,
          smoke: init.smokeDensity,
          reducedMotion: init.reduced,
          fpsCap: 30,
        }),
      );
    }
    ribbonCtrlsRef.current = ctrls;
    const onResize = () => ctrls.forEach((c) => c.resize());
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      ctrls.forEach((c) => c.destroy());
      ribbonCtrlsRef.current = [];
    };
  }, [mode, physics, useShaders]);

  // Smooth 1200ms shader uniform interpolation (e.g. Xinea Aether chaos <-> true)
  const isFirstMorphRef = useRef(true);
  useEffect(() => {
    if (isFirstMorphRef.current) {
      isFirstMorphRef.current = false;
      return;
    }
    const target = {
      theme: mergedTheme,
      chaosMix,
      balance: duality?.balance,
      viscosity: theme.viscosity,
      pulse: theme.pulseRate,
      turbulence: theme.turbulence,
      smoke: theme.smokeDensity,
    };
    ribbonCtrlsRef.current.forEach((c) => c.setMorphState(target, AETHER_MORPH_DURATION_MS));
  }, [
    mergedTheme,
    chaosMix,
    duality?.balance,
    theme.viscosity,
    theme.pulseRate,
    theme.turbulence,
    theme.smokeDensity,
  ]);

  // Sync reducedMotion into persistent ribbon controllers
  useEffect(() => {
    ribbonCtrlsRef.current.forEach((c) => c.setReducedMotion(reduced));
  }, [reduced]);

  // Layer 2.5: Custom WebGL particle burst engine for Elizah's Blood Manipulation
  const isPage = mode === "page";
  useEffect(() => {
    if (!isPage || physics !== "blood" || !bloodBurstCanvasRef.current) return;
    const init = latestStateRef.current;
    const ctrl = createBloodBurstController(bloodBurstCanvasRef.current, {
      primary: init.effPrimary,
      secondary: init.effSecondary,
      glow: init.effGlow,
      reducedMotion: init.reduced,
      ambient: true,
    });
    bloodBurstCtrlRef.current = ctrl;
    const onResize = () => ctrl.resize();
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      ctrl.destroy();
      bloodBurstCtrlRef.current = null;
    };
  }, [isPage, physics]);

  useEffect(() => {
    bloodBurstCtrlRef.current?.setColors(effPrimary, safeTheme.secondary, effGlow);
  }, [effPrimary, safeTheme.secondary, effGlow]);

  useEffect(() => {
    bloodBurstCtrlRef.current?.setReducedMotion(reduced);
  }, [reduced]);

  const prevBurstSignalRef = useRef(burstSignal);
  useEffect(() => {
    if (burstSignal !== undefined && burstSignal !== prevBurstSignalRef.current) {
      bloodBurstCtrlRef.current?.triggerBurst();
    }
    prevBurstSignalRef.current = burstSignal;
  }, [burstSignal]);

  // Layer 4: Ability-specific 2D physics overlay (persistent across state morphs)
  useEffect(() => {
    if (mode !== "page" || !fxCanvasRef.current) return;
    const init = latestStateRef.current;
    const ctrl = createPhysicsOverlayController(fxCanvasRef.current, {
      physics,
      secondaryPhysics: init.secondaryPhysics,
      primary: init.effPrimary,
      secondary: init.effSecondary,
      glow: init.effGlow,
      chaosMix: init.chaosMix,
      balance: init.balance,
      reducedMotion: init.reduced,
      onBorderSettle: (px) => {
        if (latestStateRef.current.reduced) return;
        setBorderSettle(px);
        window.setTimeout(() => setBorderSettle(0), 210);
      },
    });
    overlayCtrlRef.current = ctrl;
    const onResize = () => ctrl.resize();
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      ctrl.destroy();
      overlayCtrlRef.current = null;
    };
  }, [mode, physics]);

  useEffect(() => {
    overlayCtrlRef.current?.update({
      secondaryPhysics: theme.secondaryPhysics,
      primary: effPrimary,
      secondary: safeTheme.secondary,
      glow: effGlow,
      chaosMix,
      balance: duality?.balance,
      reducedMotion: reduced,
    });
  }, [
    theme.secondaryPhysics,
    effPrimary,
    safeTheme.secondary,
    effGlow,
    chaosMix,
    duality?.balance,
    reduced,
  ]);

  const triggerBloodAtPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!bloodBurstCtrlRef.current || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const normX = (e.clientX - rect.left) / rect.width;
    const normY = (e.clientY - rect.top) / rect.height;
    bloodBurstCtrlRef.current.triggerBurst(normX, normY);
  };

  const vars = {
    "--df-p": effPrimary,
    "--df-s": safeTheme.secondary,
    "--df-g": effGlow,
    "--df-ink": safeTheme.ink,
  } as React.CSSProperties;

  const isDomain = domainState === "domain" || domainState === "manifesting";
  const stanceActive =
    (hovered || eagleVision || bladeState === "drawn") &&
    (physics === "martial" ||
      physics === "assassin" ||
      physics === "katana" ||
      physics === "cursed-katana");

  return (
    <div
      ref={frameRef}
      style={vars}
      data-dossier-mode={mode}
      data-dossier-alignment={safeTheme.alignment}
      data-dossier-motif={safeTheme.motifStyle}
      data-dossier-physics={physics}
      data-dossier-domain={domainState}
      onMouseEnter={() => {
        setHovered(true);
        overlayCtrlRef.current?.triggerPulse();
        bloodBurstCtrlRef.current?.triggerBurst();
      }}
      onMouseLeave={() => setHovered(false)}
      onPointerDown={triggerBloodAtPointer}
      className={cn(
        "relative isolate overflow-hidden rounded-2xl border transition-all duration-500",
        isDomain
          ? "border-[color-mix(in_srgb,var(--df-g)_68%,transparent)] shadow-[0_0_64px_-16px_var(--df-g)]"
          : "border-[color-mix(in_srgb,var(--df-p)_26%,transparent)] dark:border-[color-mix(in_srgb,var(--df-s)_28%,transparent)]",
        "bg-[#f7f4ef] text-[#17151c] dark:bg-[var(--df-ink)] dark:text-[#f5f0e8]",
        isPage ? "min-h-[60vh] px-4 py-6 sm:px-8 sm:py-9" : "px-4 py-4",
        className,
      )}
    >
      {/* Border-only damped micro-settle frame (keeps text 100% locked!) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 rounded-2xl border border-[color-mix(in_srgb,var(--df-g)_26%,transparent)] transition-transform duration-150 ease-out"
        style={{
          transform: borderSettle ? `translate3d(0, ${borderSettle}px, 0)` : undefined,
        }}
      />

      {/* Layer 1: Calm breathing ink-wash center aura & soft vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-20 transition-all duration-[1200ms] ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none"
        style={{
          background:
            "radial-gradient(62% 48% at 50% 18%, color-mix(in srgb, var(--df-g) 22%, transparent), transparent 72%), radial-gradient(58% 46% at 15% 88%, color-mix(in srgb, var(--df-p) 24%, transparent), transparent 70%), radial-gradient(58% 46% at 88% 82%, color-mix(in srgb, var(--df-s) 12%, transparent), transparent 72%)",
        }}
      />

      {/* Optional equipped Card Magic accent rail */}
      {slots && slots.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 z-10 flex h-1 gap-1.5"
        >
          {slots.slice(0, 3).map((slot) => (
            <span
              key={slot.id}
              className="h-full flex-1 rounded-b-full opacity-80"
              style={{ background: slot.color }}
            />
          ))}
        </div>
      )}

      {/* Layer 2: WebGL ability-specific ribbon/border shaders */}
      {useShaders ? (
        <>
          <canvas
            ref={leftCanvasRef}
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute -z-10",
              isPage ? "inset-y-0 left-0 h-full w-24 sm:w-36" : "inset-x-0 top-0 h-14 w-full",
            )}
          />
          {isPage && (
            <canvas
              ref={rightCanvasRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 -z-10 h-full w-24 sm:w-36"
            />
          )}
        </>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-1.5 opacity-85"
          style={{
            background: "linear-gradient(90deg, var(--df-p), var(--df-s), var(--df-g))",
          }}
        />
      )}

      {/* Layer 3: Discipline-matched corner motifs (with crisp stance-lock snap for martial/assassin/katana) */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-0 top-0 -z-10 origin-top-left opacity-78 transition-transform duration-200 ease-out",
          isPage ? "h-28 w-28 sm:h-36 sm:w-36" : "h-14 w-14",
        )}
        style={{
          transform: stanceActive ? "translate3d(4px, 4px, 0)" : undefined,
        }}
      >
        <MotifGlyph
          style={safeTheme.motifStyle}
          primary={effPrimary}
          secondary={safeTheme.secondary}
          physics={physics}
        />
      </div>
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute bottom-0 right-0 -z-10 origin-bottom-right rotate-180 opacity-68 transition-transform duration-200 ease-out",
          isPage ? "h-24 w-24 sm:h-32 sm:w-32" : "h-12 w-12",
        )}
        style={{
          transform: stanceActive ? "rotate(180deg) translate3d(4px, 4px, 0)" : undefined,
        }}
      >
        <MotifGlyph
          style={safeTheme.motifStyle}
          primary={effPrimary}
          secondary={safeTheme.secondary}
          physics={theme.secondaryPhysics ?? physics}
        />
      </div>

      {/* Layer 2.5: WebGL Blood Manipulation particle bursts */}
      {isPage && physics === "blood" && (
        <canvas
          ref={bloodBurstCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
        />
      )}

      {/* Layer 4: Dedicated ability-physics 2D canvas overlay */}
      {isPage && (
        <canvas
          ref={fxCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
        />
      )}

      {/* Calm translucent reading frame — 100% locked against screen shake */}
      <div
        className={cn(
          "relative z-10 mx-auto rounded-xl border border-[color-mix(in_srgb,var(--df-p)_18%,transparent)] dark:border-[color-mix(in_srgb,var(--df-s)_16%,transparent)]",
          "bg-white/80 backdrop-blur-md dark:bg-[color-mix(in_srgb,var(--df-ink)_78%,transparent)]",
          isPage ? "max-w-4xl p-4 sm:p-7" : "p-3 sm:p-4",
          contentClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}
