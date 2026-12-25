import { useEffect, useRef } from "react";
import type { CodexFxPhaseId } from "./codex-fx-data";

interface Particle {
  angle: number;
  radius: number;
  baseRadius: number;
  speed: number;
  size: number;
  alpha: number;
  useSecondary: boolean;
  drift: number;
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [183, 156, 255];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

/**
 * Ambient GPU-light 2D canvas behind each Codex Ability FX emblem.
 * Reacts live to dual palette (--c1/--c2), motion phase, speed, and reduced-motion settings.
 */
export function CodexFxCanvas({
  c1,
  c2,
  phase,
  playing,
  speed,
  animated,
  className = "",
}: {
  c1: string;
  c2: string;
  phase: CodexFxPhaseId;
  playing: boolean;
  speed: number;
  animated: boolean;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const stateRef = useRef({ c1, c2, phase, playing, speed, animated });
  stateRef.current = { c1, c2, phase, playing, speed, animated };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Seed particles deterministically once
    if (particlesRef.current.length === 0) {
      particlesRef.current = Array.from({ length: 42 }, (_, i) => {
        const base = 0.24 + ((i * 37) % 100) * 0.0024;
        return {
          angle: (i / 42) * Math.PI * 2 + (i % 5) * 0.2,
          radius: base,
          baseRadius: base,
          speed: (0.0025 + (i % 7) * 0.0007) * (i % 2 === 0 ? 1 : -0.8),
          size: 1.1 + (i % 4) * 0.65,
          alpha: 0.28 + (i % 5) * 0.12,
          useSecondary: i % 3 === 0,
          drift: i * 1.13,
        };
      });
    }

    let rafId = 0;
    let time = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (advance: boolean) => {
      const s = stateRef.current;
      const [r1, g1, b1] = parseHex(s.c1);
      const [r2, g2, b2] = parseHex(s.c2);

      if (advance) time += 0.016 * s.speed;

      ctx.clearRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;
      const scale = Math.min(width, height);

      // Reactive ambient radial glow behind emblem
      const glowMult =
        s.phase === "release"
          ? 0.28
          : s.phase === "resonance"
            ? 0.18
            : s.phase === "invoke"
              ? 0.15
              : 0.1;
      const pulse = advance ? Math.sin(time * 2.2) * 0.03 : 0;
      const grad = ctx.createRadialGradient(cx, cy, scale * 0.04, cx, cy, scale * 0.54);
      grad.addColorStop(0, `rgba(${r1}, ${g1}, ${b1}, ${Math.min(0.45, glowMult + pulse)})`);
      grad.addColorStop(0.55, `rgba(${r2}, ${g2}, ${b2}, ${glowMult * 0.35})`);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Phase-driven orbital particles
      const targetScale =
        s.phase === "invoke"
          ? 0.78
          : s.phase === "resonance"
            ? 0.96
            : s.phase === "release"
              ? 1.18
              : 1.05;
      const speedMult =
        s.phase === "release"
          ? 2.0
          : s.phase === "resonance"
            ? 1.25
            : s.phase === "invoke"
              ? 0.9
              : 0.45;
      const alphaMult = s.phase === "release" ? 1.15 : s.phase === "aftermath" ? 0.55 : 0.85;

      for (const p of particlesRef.current) {
        if (advance) {
          p.angle += p.speed * speedMult * s.speed;
          const desired = p.baseRadius * targetScale + Math.sin(time * 1.4 + p.drift) * 0.025;
          p.radius += (desired - p.radius) * 0.05;
        }
        const px = cx + Math.cos(p.angle) * (p.radius * scale);
        const py = cy + Math.sin(p.angle) * (p.radius * scale);
        const [r, g, b] = p.useSecondary ? [r2, g2, b2] : [r1, g1, b1];
        const a = Math.min(0.92, p.alpha * alphaMult);

        ctx.beginPath();
        ctx.arc(px, py, p.size * (s.phase === "release" ? 1.2 : 1), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a})`;
        ctx.fill();

        if (s.phase === "release" && p.useSecondary) {
          ctx.beginPath();
          ctx.arc(px, py, p.size * 2.8, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a * 0.18})`;
          ctx.fill();
        }
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    drawFrame(false);

    const loop = () => {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      const s = stateRef.current;
      drawFrame(s.animated && s.playing);
      if (s.animated) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (stateRef.current.animated && !rafId) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    document.addEventListener("visibilitychange", onVisibility);

    if (animated && !document.hidden) {
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [animated]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
