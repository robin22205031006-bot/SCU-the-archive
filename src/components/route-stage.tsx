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
    initial: { opacity: 0, y: 16, scale: 0.992 },
    transition: { duration: 0.34, ease: OUT },
  },
  nexus: {
    initial: { opacity: 0, y: 12, scale: 0.984 },
    transition: { duration: 0.24, ease: CINEMATIC },
  },
  manga: {
    initial: { opacity: 0, x: -22, scale: 0.99 },
    transition: { duration: 0.22, ease: steps4 },
  },
  codex: {
    initial: { opacity: 0, y: 8, scale: 1.02 },
    transition: { duration: 0.38, ease: CINEMATIC },
  },
};

function isTouchDevice(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(pointer: coarse)").matches;
}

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

  const baseTransition =
    mode === "manga" ? entrance.transition : { ...spec.transition, ...entrance.transition };
  const touchScale = isTouchDevice() ? 0.78 : 1;
  const rawDuration =
    "duration" in baseTransition && typeof baseTransition.duration === "number"
      ? baseTransition.duration
      : undefined;
  const transition =
    rawDuration !== undefined
      ? { ...baseTransition, duration: Math.max(0.14, rawDuration * touchScale) }
      : baseTransition;

  return (
    <motion.div
      key={`${mode}:${routeKey}`}
      className="route-stage-m will-change-transform"
      data-route-stage={mode}
      initial={entrance.initial}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      transition={transition}
    >
      {children}
    </motion.div>
  );
}
