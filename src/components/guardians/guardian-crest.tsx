import { useEffect, useId } from "react";
import { getGuardianConfig, type GuardianId, type GuardianState } from "@/data/guardians";
import { useAppMotion } from "@/hooks/use-app-motion";
import { GuardianCanvasFx } from "@/components/guardians/guardian-canvas-fx";
import { GuardianSvgArtwork } from "@/components/guardians/guardian-svg-layers";

export interface GuardianCrestProps {
  id: GuardianId;
  state?: GuardianState;
  size?: number;
  speed?: number;
  particleDensity?: number;
  showParticles?: boolean;
  showAura?: boolean;
  onUnleashComplete?: () => void;
  className?: string;
  decorative?: boolean;
}

/**
 * Living Elemental Guardian Crest combining semantic volumetric SVG layers
 * with an overlaid HTML5 Canvas particle/shockwave system.
 */
export function GuardianCrest({
  id,
  state = "dormant",
  size = 240,
  speed = 1,
  particleDensity = 1,
  showParticles = true,
  showAura = true,
  onUnleashComplete,
  className = "",
  decorative = false,
}: GuardianCrestProps) {
  const uid = useId().replace(/:/g, "");
  const config = getGuardianConfig(id);
  const motion = useAppMotion();
  const staticMode = !motion;

  useEffect(() => {
    if (state !== "unleashed" || !onUnleashComplete) return;
    const ms = staticMode ? 180 : Math.max(950, Math.round(1800 / Math.max(0.4, speed)));
    const timer = window.setTimeout(() => onUnleashComplete(), ms);
    return () => window.clearTimeout(timer);
  }, [state, speed, staticMode, onUnleashComplete]);

  if (!config) return null;

  const stateClass =
    state === "unleashed"
      ? "guardian-crest-unleashed"
      : state === "resonating"
        ? "guardian-crest-resonating"
        : "guardian-crest-dormant";

  return (
    <div
      className={`guardian-crest-wrap relative inline-flex shrink-0 select-none items-center justify-center ${stateClass} ${className}`}
      style={{ width: size, height: size }}
      data-guardian-id={config.id}
      data-guardian-state={state}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : `${config.name} (${config.element}) crest`}
      aria-hidden={decorative || undefined}
    >
      {showParticles && size >= 64 && !staticMode && particleDensity > 0 && (
        <GuardianCanvasFx
          config={config}
          state={state}
          size={size}
          speed={speed}
          density={particleDensity}
          showAura={showAura}
          staticMode={staticMode}
        />
      )}
      <svg
        viewBox="0 0 360 360"
        width={size}
        height={size}
        className="relative z-10 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <GuardianSvgArtwork
          config={config}
          state={state}
          speed={speed}
          showAura={showAura}
          staticMode={staticMode}
          uid={uid}
        />
      </svg>
    </div>
  );
}
