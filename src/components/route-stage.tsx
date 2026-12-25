import type { ReactNode } from "react";
import { motion, useReducedMotion, type Transition } from "framer-motion";
import { useAppMotion } from "@/hooks/use-app-motion";

/**
 * Per-style route entrance, unified on framer-motion so it inherits root <MotionConfig>.
 * The keyed wrapper mounts the next page at once and only animates its entrance
 * (transform/opacity), so pages never wait on an exit.
 * Minimal, motion-off and reduced motion render without animation.
 */
type Entrance = {
  initial: { opacity: number; y?: number; x?: number; scale?: number };
  transition: Transition;
};

const OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const CINEMATIC: [number, number, number, number] = [0.16, 1, 0.3, 1];
const steps4 = (t: number) => (t >= 1 ? 1 : Math.floor(t * 4) / 4);

const ENTRANCES: Record<string, Entrance> = {
  classic: {
    initial: { opacity: 0, y: 12, scale: 0.996 },
    transition: { duration: 0.3, ease: OUT },
  },
  nexus: {
    initial: { opacity: 0, y: 10, scale: 0.988 },
    transition: { duration: 0.24, ease: CINEMATIC },
  },
  manga: {
    initial: { opacity: 0, x: -16 },
    transition: { duration: 0.2, ease: steps4 },
  },
  codex: {
    initial: { opacity: 0, scale: 1.015 },
    transition: { duration: 0.38, ease: CINEMATIC },
  },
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
  const { spec } = useAppMotion();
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
      key={`${mode}:${routeKey}`}
      className="route-stage-m will-change-transform"
      data-route-stage={mode}
      initial={entrance.initial}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      transition={
        mode === "manga" ? entrance.transition : { ...spec.transition, ...entrance.transition }
      }
    >
      {children}
    </motion.div>
  );
}
