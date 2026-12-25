import type { CSSProperties } from "react";
import { relicCropStyle, type RelicSprite } from "@/lib/relic-emblems";

/**
 * Frameless, unaltered Relic Emblem renderer.
 * Displays the user's exact uploaded artwork with zero border, zero box/frame,
 * soft radial edge fade, mix-blend-mode: screen, and GPU-composited living
 * animations (automatically paused in static, motion-off, or reduced-motion modes).
 */
export function RelicEmblem({
  sprite,
  className = "h-8 w-8",
  staticMode = false,
  phaseDelay = "0s",
  accentColor,
}: {
  sprite: RelicSprite;
  className?: string;
  staticMode?: boolean;
  phaseDelay?: string;
  accentColor?: string;
}) {
  const crop = relicCropStyle(sprite);
  const glow = accentColor || sprite.glow;
  return (
    <span
      aria-hidden="true"
      data-relic-emblem={sprite.id}
      data-relic-anim={staticMode ? "static" : sprite.anim}
      className={`relic-emblem ${className}`}
      style={
        {
          "--re-glow": glow,
          "--re-delay": phaseDelay,
        } as CSSProperties
      }
    >
      <span className="relic-emblem-halo" />
      <span className="relic-emblem-stage">
        <span className="relic-emblem-crop">
          <img
            src={crop.src}
            alt=""
            draggable={false}
            loading="lazy"
            decoding="async"
            className="relic-emblem-img"
            style={{
              width: crop.width,
              height: crop.height,
              left: crop.left,
              top: crop.top,
            }}
          />
        </span>
      </span>
    </span>
  );
}
