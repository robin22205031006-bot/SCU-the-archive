import { useEffect, useRef } from "react";
import { Droplets, Flame, Leaf, Orbit, Wind, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createBloodBurstController, type BloodBurstController } from "@/lib/blood-burst-gl";
import {
  createAbilityBurstController,
  type AbilityBurstController,
  type AbilityBurstDiscipline,
} from "@/lib/ability-burst-gl";
import type { AetherState, DossierPhysicsFamily } from "@/lib/dossier-presets";
import type { DossierTheme } from "@/lib/dossier-theme";

export type DossierBurstKind = "blood" | AbilityBurstDiscipline;

export function isElizahBloodDossier(name: string, physics?: DossierPhysicsFamily): boolean {
  const key = name.trim().toLowerCase();
  if (physics === "blood") return true;
  return key.includes("elizah") || key.includes("elijah");
}

export function isXineaAetherDossier(name: string, physics?: DossierPhysicsFamily): boolean {
  const key = name.trim().toLowerCase();
  if (physics === "aether") return true;
  return key.includes("xinea") || key.includes("nyxia");
}

/**
 * Resolves which bespoke WebGL particle burst belongs on a character's dossier.
 * Returns null only when no burst discipline matches.
 */
export function resolveBurstDiscipline(
  name: string,
  physics?: DossierPhysicsFamily,
): DossierBurstKind | null {
  if (isElizahBloodDossier(name, physics)) return "blood";
  if (isXineaAetherDossier(name, physics)) return "aether";
  if (physics === "lightning" || physics === "red-lightning") return "lightning";
  if (physics === "nature") return "nature";
  if (physics === "wind" || physics === "green-wind-legendary") return "wind";
  if (
    physics === "flame" ||
    physics === "dragons-flame" ||
    physics === "draconic-flame" ||
    physics === "blue-flame" ||
    physics === "beast-dragon"
  ) {
    return "flame";
  }

  const key = name.trim().toLowerCase();
  if (key.includes("zayn")) return "lightning";
  if (key.includes("nytheri")) return "nature";
  if (key.includes("ethan")) return "wind";
  if (
    key.includes("azwar") ||
    key.includes("diablo") ||
    key.includes("weston") ||
    key.includes("yoshiko")
  ) {
    return "flame";
  }
  return null;
}

export function resolveBurstButtonMeta(kind: DossierBurstKind): {
  label: string;
  accentClass: string;
  mangaClass: string;
  iconColor: string;
} {
  switch (kind) {
    case "blood":
      return {
        label: "Blood Burst",
        accentClass:
          "border-rose-500/55 bg-rose-950/35 text-rose-700 hover:bg-rose-900/25 hover:text-rose-800 dark:text-rose-200 dark:hover:bg-rose-900/55 dark:hover:text-white",
        mangaClass:
          "border-rose-500/70 bg-rose-950/80 text-rose-100 hover:bg-rose-800 hover:text-white",
        iconColor: "text-rose-500 dark:text-rose-400",
      };
    case "lightning":
      return {
        label: "Spark Surge",
        accentClass:
          "border-sky-500/55 bg-sky-950/25 text-sky-700 hover:bg-sky-900/20 dark:text-sky-200 dark:hover:bg-sky-900/50",
        mangaClass:
          "border-sky-500/70 bg-sky-950/80 text-sky-100 hover:bg-sky-800 hover:text-white",
        iconColor: "text-sky-500 dark:text-sky-300",
      };
    case "nature":
      return {
        label: "Bloom Drift",
        accentClass:
          "border-emerald-500/55 bg-emerald-950/20 text-emerald-700 hover:bg-emerald-900/15 dark:text-emerald-200 dark:hover:bg-emerald-900/45",
        mangaClass:
          "border-emerald-500/70 bg-emerald-950/80 text-emerald-100 hover:bg-emerald-800 hover:text-white",
        iconColor: "text-emerald-500 dark:text-emerald-300",
      };
    case "wind":
      return {
        label: "Gale Pulse",
        accentClass:
          "border-teal-500/55 bg-teal-950/20 text-teal-700 hover:bg-teal-900/15 dark:text-teal-200 dark:hover:bg-teal-900/45",
        mangaClass:
          "border-teal-500/70 bg-teal-950/80 text-teal-100 hover:bg-teal-800 hover:text-white",
        iconColor: "text-teal-500 dark:text-teal-300",
      };
    case "flame":
      return {
        label: "Ember Flare",
        accentClass:
          "border-amber-500/55 bg-amber-950/25 text-amber-800 hover:bg-amber-900/20 dark:text-amber-200 dark:hover:bg-amber-900/50",
        mangaClass:
          "border-amber-500/70 bg-amber-950/80 text-amber-100 hover:bg-amber-800 hover:text-white",
        iconColor: "text-amber-500 dark:text-amber-300",
      };
    case "aether":
      return {
        label: "Rift Pulse",
        accentClass:
          "border-violet-500/55 bg-violet-950/20 text-violet-700 hover:bg-violet-900/20 dark:text-violet-200",
        mangaClass:
          "border-violet-500/70 bg-violet-950/75 text-violet-100 hover:bg-violet-800 hover:text-white",
        iconColor: "text-violet-500 dark:text-violet-300",
      };
  }
}

export function resolveAetherPalette(base: DossierTheme, state: AetherState): DossierTheme {
  if (state === "chaos") {
    return {
      ...base,
      primary: "#8c1728",
      secondary: "#ffcad4",
      glow: "#ff3b5c",
      ink: "#16070d",
      alignment: "villain",
    };
  }
  return {
    ...base,
    primary: base.primary === "#8c1728" ? "#6d4ad8" : base.primary,
    secondary: base.secondary === "#ffcad4" ? "#e5dbff" : base.secondary,
    glow: base.glow === "#ff3b5c" ? "#a982ff" : base.glow,
    alignment: "hero",
  };
}

function BurstIcon({ kind, className }: { kind: DossierBurstKind; className: string }) {
  switch (kind) {
    case "blood":
      return <Droplets className={className} aria-hidden />;
    case "lightning":
      return <Zap className={className} aria-hidden />;
    case "nature":
      return <Leaf className={className} aria-hidden />;
    case "wind":
      return <Wind className={className} aria-hidden />;
    case "flame":
      return <Flame className={className} aria-hidden />;
    case "aether":
      return <Orbit className={className} aria-hidden />;
  }
}

export interface DossierAbilityActionsProps {
  name: string;
  physics?: DossierPhysicsFamily;
  aetherState: AetherState;
  onToggleAether: () => void;
  onBloodBurst: () => void;
  variant?: "default" | "manga";
  className?: string;
}

/**
 * Character-specific interactive controls shown on matching dossiers:
 * - Elizah / Blood Manipulation: triggers a viscous WebGL blood splash
 * - Zayn / Lightning: electric spark surge
 * - Nytheris / Nature: drifting botanical bloom
 * - Ethan / Wind: emerald slipstream pulse
 * - Azwar / Diablo / Flame: rising ember flare
 * - Xinea / Nyxia / Aether: toggles True <-> Chaos with a smooth 1200ms morph + rift pulse
 */
export function DossierAbilityActions({
  name,
  physics,
  aetherState,
  onToggleAether,
  onBloodBurst,
  variant = "default",
  className,
}: DossierAbilityActionsProps) {
  const burstKind = resolveBurstDiscipline(name, physics);
  const showAether = isXineaAetherDossier(name, physics);
  if (!burstKind && !showAether) return null;

  const isManga = variant === "manga";
  const burstMeta = burstKind ? resolveBurstButtonMeta(burstKind) : null;

  return (
    <div className={`inline-flex flex-wrap items-center gap-1.5 ${className ?? ""}`}>
      {burstKind && burstMeta && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onBloodBurst}
          aria-label={`Trigger ${burstMeta.label} effect for ${name}`}
          className={
            isManga
              ? `h-8 whitespace-nowrap rounded-none border px-2.5 font-mono text-[10px] font-bold uppercase ${burstMeta.mangaClass}`
              : `h-8 whitespace-nowrap px-2.5 text-xs ${burstMeta.accentClass}`
          }
        >
          <BurstIcon kind={burstKind} className={`mr-1.5 h-3.5 w-3.5 ${burstMeta.iconColor}`} />
          {burstMeta.label}
        </Button>
      )}
      {showAether && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-pressed={aetherState === "chaos"}
          onClick={onToggleAether}
          aria-label={`Switch ${name} between True and Chaos Aether state`}
          className={
            isManga
              ? `h-8 whitespace-nowrap rounded-none border px-2.5 font-mono text-[10px] font-bold uppercase transition-colors duration-300 ${
                  aetherState === "chaos"
                    ? "border-rose-500 bg-rose-950/85 text-rose-100"
                    : "border-violet-500/70 bg-violet-950/75 text-violet-100"
                }`
              : `h-8 whitespace-nowrap px-2.5 text-xs transition-colors duration-300 ${
                  aetherState === "chaos"
                    ? "border-rose-500/65 bg-rose-950/30 text-rose-700 hover:bg-rose-900/25 dark:text-rose-200"
                    : "border-violet-500/55 bg-violet-950/20 text-violet-700 hover:bg-violet-900/20 dark:text-violet-200"
                }`
          }
        >
          <Orbit
            className={`mr-1.5 h-3.5 w-3.5 ${
              aetherState === "chaos"
                ? "text-rose-500 dark:text-rose-400"
                : "text-violet-500 dark:text-violet-300"
            }`}
            aria-hidden
          />
          {aetherState === "chaos" ? "Chaos State" : "True State"}
        </Button>
      )}
    </div>
  );
}

export interface DossierBloodBurstOverlayProps {
  active: boolean;
  burstSignal: number;
  primary: string;
  secondary: string;
  glow: string;
  reducedMotion?: boolean;
  discipline?: DossierBurstKind;
}

/**
 * Lightweight fixed WebGL overlay mounted on live character dossiers for bespoke
 * ability bursts (Blood, Lightning, Nature, Wind, Flame, and Aether).
 */
export function DossierBloodBurstOverlay({
  active,
  burstSignal,
  primary,
  secondary,
  glow,
  reducedMotion = false,
  discipline = "blood",
}: DossierBloodBurstOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctrlRef = useRef<BloodBurstController | AbilityBurstController | null>(null);
  const propsRef = useRef({ primary, secondary, glow, reducedMotion, discipline });
  propsRef.current = { primary, secondary, glow, reducedMotion, discipline };

  const mode = discipline === "blood" ? "blood" : "ability";

  useEffect(() => {
    if (!active || !canvasRef.current) return;
    const init = propsRef.current;
    const ctrl =
      mode === "blood"
        ? createBloodBurstController(canvasRef.current, {
            primary: init.primary,
            secondary: init.secondary,
            glow: init.glow,
            reducedMotion: init.reducedMotion,
            ambient: true,
          })
        : createAbilityBurstController(canvasRef.current, {
            discipline: init.discipline === "blood" ? "aether" : init.discipline,
            primary: init.primary,
            secondary: init.secondary,
            glow: init.glow,
            reducedMotion: init.reducedMotion,
            ambient: true,
          });
    ctrlRef.current = ctrl;
    const onResize = () => ctrl.resize();
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      ctrl.destroy();
      ctrlRef.current = null;
    };
  }, [active, mode]);

  useEffect(() => {
    const ctrl = ctrlRef.current;
    if (ctrl && "setDiscipline" in ctrl && discipline !== "blood") {
      ctrl.setDiscipline(discipline);
    }
  }, [discipline]);

  useEffect(() => {
    ctrlRef.current?.setColors(primary, secondary, glow);
  }, [primary, secondary, glow]);

  useEffect(() => {
    ctrlRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  const prevSignalRef = useRef(0);
  useEffect(() => {
    if (!active) return;
    if (burstSignal > prevSignalRef.current) {
      if (discipline === "nature") {
        ctrlRef.current?.triggerBurst(0.24, 0.25, 28);
        ctrlRef.current?.triggerBurst(0.76, 0.34, 28);
        ctrlRef.current?.triggerBurst(0.5, 0.56, 24);
      } else if (discipline === "flame") {
        ctrlRef.current?.triggerBurst(0.28, 0.82, 40);
        ctrlRef.current?.triggerBurst(0.5, 0.86, 48);
        ctrlRef.current?.triggerBurst(0.72, 0.82, 40);
      } else if (discipline === "wind") {
        ctrlRef.current?.triggerBurst(0.14, 0.34, 34);
        ctrlRef.current?.triggerBurst(0.18, 0.62, 34);
      } else {
        ctrlRef.current?.triggerBurst(0.5, 0.28, 62);
        ctrlRef.current?.triggerBurst(0.2, 0.55, 38);
        ctrlRef.current?.triggerBurst(0.82, 0.48, 38);
      }
      prevSignalRef.current = burstSignal;
    }
  }, [active, burstSignal, discipline]);

  if (!active) return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5] h-full w-full"
    />
  );
}
