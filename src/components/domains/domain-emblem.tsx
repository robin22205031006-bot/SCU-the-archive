import { useId } from "react";
import { getDomainConfig, type DomainId, type DomainState } from "@/data/domains";
import { useAppMotion } from "@/hooks/use-app-motion";
import { DomainCanvasFx } from "@/components/domains/domain-canvas-fx";
import { DomainSvgArtwork } from "@/components/domains/domain-svg-layers";

export interface DomainEmblemProps {
  id: DomainId;
  state?: DomainState;
  size?: number;
  speed?: number;
  particleDensity?: number;
  showParticles?: boolean;
  className?: string;
  decorative?: boolean;
}

/**
 * Reusable living Domain Expansion emblem combining layered vector SVG geometry
 * with an optional HTML5 Canvas particle system.
 */
export function DomainEmblem({
  id,
  state = "idle",
  size = 240,
  speed = 1,
  particleDensity = 1,
  showParticles = true,
  className = "",
  decorative = false,
}: DomainEmblemProps) {
  const uid = useId().replace(/:/g, "");
  const domain = getDomainConfig(id);
  const motion = useAppMotion();
  const staticMode = !motion;

  if (!domain) return null;

  const shouldRenderParticles = showParticles && size >= 56 && particleDensity > 0 && !staticMode;
  const scaleClass =
    state === "expansion"
      ? "domain-emblem-expansion"
      : state === "charging"
        ? "domain-emblem-charging"
        : "domain-emblem-idle";

  return (
    <div
      className={`domain-emblem-wrap relative inline-flex shrink-0 select-none items-center justify-center ${scaleClass} ${className}`}
      style={{ width: size, height: size }}
      data-domain-id={domain.id}
      data-domain-state={state}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : `${domain.name} domain emblem (${domain.caster})`}
      aria-hidden={decorative || undefined}
    >
      {shouldRenderParticles && (
        <DomainCanvasFx
          domain={domain}
          state={state}
          size={size}
          speed={speed}
          density={particleDensity}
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
        <DomainSvgArtwork
          domain={domain}
          state={state}
          speed={speed}
          staticMode={staticMode}
          uid={uid}
        />
      </svg>
    </div>
  );
}
