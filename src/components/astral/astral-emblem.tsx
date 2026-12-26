import { type CSSProperties, useEffect, useId, useMemo } from "react";
import {
  getAstralEmblem,
  resolveAstralColors,
  type AstralEmblemId,
  type AstralPaletteId,
  type AstralState,
} from "@/data/astralEmblems";
import { useAppMotion } from "@/hooks/use-app-motion";
import { AstralCanvasFx } from "@/components/astral/astral-canvas-fx";
import { AstralSvgArtwork } from "@/components/astral/astral-svg-layers";

export interface AstralEmblemProps {
  id: AstralEmblemId;
  palette?: AstralPaletteId;
  primaryColor?: string;
  secondaryColor?: string;
  glowIntensity?: number;
  state?: AstralState;
  size?: number;
  speed?: number;
  showParticles?: boolean;
  onReleaseComplete?: () => void;
  className?: string;
  decorative?: boolean;
}

/**
 * Reusable luminous Astral & VFX emblem with dynamic color pipeline
 * (CSS custom properties, parameterized SVG gradients, and additive Canvas FX).
 */
export function AstralEmblem({
  id,
  palette = "solar-gold",
  primaryColor,
  secondaryColor,
  glowIntensity = 1,
  state = "ambient",
  size = 180,
  speed = 1,
  showParticles = true,
  onReleaseComplete,
  className = "",
  decorative = false,
}: AstralEmblemProps) {
  const uid = useId().replace(/:/g, "");
  const config = getAstralEmblem(id);
  const motion = useAppMotion();
  const staticMode = !motion;

  const colors = useMemo(
    () => resolveAstralColors(palette, primaryColor, secondaryColor, glowIntensity),
    [palette, primaryColor, secondaryColor, glowIntensity],
  );

  useEffect(() => {
    if (state !== "release" || !onReleaseComplete) return;
    const ms = staticMode ? 180 : Math.max(700, Math.round(1050 / Math.max(0.4, speed)));
    const timer = window.setTimeout(() => onReleaseComplete(), ms);
    return () => window.clearTimeout(timer);
  }, [state, speed, staticMode, onReleaseComplete]);

  if (!config) return null;

  const stateClass =
    state === "release"
      ? "astral-emblem-release"
      : state === "charge"
        ? "astral-emblem-charge"
        : "astral-emblem-ambient";

  const cssVars = {
    width: size,
    height: size,
    "--astral-primary": colors.primary,
    "--astral-secondary": colors.secondary,
    "--astral-glow": colors.glow,
    "--astral-core": colors.core,
    "--astral-intensity": String(colors.intensity),
  } as CSSProperties;

  return (
    <div
      className={`astral-emblem-wrap relative inline-flex shrink-0 select-none items-center justify-center ${stateClass} ${className}`}
      style={cssVars}
      data-astral-id={config.id}
      data-astral-palette={palette}
      data-astral-state={state}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : `${config.name} astral emblem`}
      aria-hidden={decorative || undefined}
    >
      {showParticles && size >= 56 && !staticMode && (
        <AstralCanvasFx
          config={config}
          colors={colors}
          state={state}
          size={size}
          speed={speed}
          showParticles={showParticles}
          staticMode={staticMode}
        />
      )}
      <svg
        viewBox="0 0 240 240"
        width={size}
        height={size}
        className="relative z-10 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <AstralSvgArtwork
          config={config}
          colors={colors}
          state={state}
          speed={speed}
          staticMode={staticMode}
          uid={uid}
        />
      </svg>
    </div>
  );
}
