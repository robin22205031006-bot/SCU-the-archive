import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

/**
 * Per-style route entrance, driven by motion. The keyed wrapper mounts the next page at once
 * and only animates its entrance (transform/opacity), so pages never wait on an exit.
 * Minimal, motion-off and reduced motion render without animation.
 */
type Entrance = {
  initial: { opacity: number; y?: number; x?: number; scale?: number };
  duration: number;
  ease: [number, number, number, number] | ((t: number) => number);
};

const OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const steps4 = (t: number) => (t >= 1 ? 1 : Math.floor(t * 4) / 4);

const ENTRANCES: Record<string, Entrance> = {
  classic: { initial: { opacity: 0, y: 10 }, duration: 0.28, ease: OUT },
  nexus: { initial: { opacity: 0, y: 14, scale: 0.985 }, duration: 0.3, ease: OUT },
  manga: { initial: { opacity: 0, x: -18 }, duration: 0.24, ease: steps4 },
  codex: { initial: { opacity: 0, scale: 0.98 }, duration: 0.28, ease: OUT },
};

export function RouteStage({
  routeKey,
  mode,
  animate,
  children,
}: {
  routeKey: string;
  mode: string;
  animate: boolean;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const entrance = ENTRANCES[mode];
  if (!animate || reduced || !entrance || mode === "minimal") {
    return (
      <div key={routeKey} className="route-stage-m" data-route-stage={mode}>
        {children}
      </div>
    );
  }
  return (
    <motion.div
      key={routeKey}
      className="route-stage-m"
      data-route-stage={mode}
      initial={entrance.initial}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      transition={{ duration: entrance.duration, ease: entrance.ease }}
    >
      {children}
    </motion.div>
  );
}
