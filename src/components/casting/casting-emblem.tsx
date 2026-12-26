import { useEffect, useId } from "react";
import { getCastingEmblem, type CastingEmblemId, type CastingState } from "@/data/castingEmblems";
import { useAppMotion } from "@/hooks/use-app-motion";
import { CastingCanvasFx } from "@/components/casting/casting-canvas-fx";
import { CastingSvgArtwork } from "@/components/casting/casting-svg-layers";

export interface CastingEmblemProps {
  id: CastingEmblemId;
  state?: CastingState;
  size?: number;
  speed?: number;
  showParticles?: boolean;
  onCastComplete?: () => void;
  className?: string;
  decorative?: boolean;
}

/**
 * Reusable active spell-casting emblem supporting "idle", "channeling", and one-shot "cast" states.
 * Shares theme token structure with DomainEmblem and strictly honors reduced-motion preferences.
 */
export function CastingEmblem({
  id,
  state = "idle",
  size = 200,
  speed = 1,
  showParticles = true,
  onCastComplete,
  className = "",
  decorative = false,
}: CastingEmblemProps) {
  const uid = useId().replace(/:/g, "");
  const config = getCastingEmblem(id);
  const motion = useAppMotion();
  const staticMode = !motion;

  useEffect(() => {
    if (state !== "cast" || !onCastComplete) return;
    const ms = staticMode ? 120 : Math.max(420, Math.round(920 / Math.max(0.4, speed)));
    const timer = window.setTimeout(() => onCastComplete(), ms);
    return () => window.clearTimeout(timer);
  }, [state, speed, staticMode, onCastComplete]);

  if (!config) return null;

  const stateClass =
    state === "cast"
      ? "casting-emblem-cast"
      : state === "channeling"
        ? "casting-emblem-channeling"
        : "casting-emblem-idle";

  return (
    <div
      className={`casting-emblem-wrap relative inline-flex shrink-0 select-none items-center justify-center ${stateClass} ${className}`}
      style={{ width: size, height: size }}
      data-casting-id={config.id}
      data-casting-state={state}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : `${config.name} casting emblem`}
      aria-hidden={decorative || undefined}
    >
      {showParticles && size >= 56 && !staticMode && (
        <CastingCanvasFx
          config={config}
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
        <CastingSvgArtwork
          config={config}
          state={state}
          speed={speed}
          staticMode={staticMode}
          uid={uid}
        />
      </svg>
    </div>
  );
}
