import { useEffect, useRef } from "react";
import type { AstralEmblemConfig, AstralResolvedColors, AstralState } from "@/data/astralEmblems";

interface AstralCanvasFxProps {
  config: AstralEmblemConfig;
  colors: AstralResolvedColors;
  state: AstralState;
  size: number;
  speed: number;
  showParticles: boolean;
  staticMode: boolean;
}

interface Spark {
  angle: number;
  radius: number;
  speed: number;
  size: number;
  alpha: number;
  phase: number;
  useCore: boolean;
}

interface Shockwave {
  r: number;
  maxR: number;
  alpha: number;
}

/**
 * Additive ("lighter") HTML5 Canvas VFX sparkle, inward charge stream, and release shockwave engine.
 */
export function AstralCanvasFx({
  config,
  colors,
  state,
  size,
  speed,
  showParticles,
  staticMode,
}: AstralCanvasFxProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wavesRef = useRef<Shockwave[]>([]);
  const prevRef = useRef<AstralState>(state);

  useEffect(() => {
    if (state === "release" && prevRef.current !== "release") {
      wavesRef.current.push(
        { r: size * 0.08, maxR: size * 0.56, alpha: 0.96 },
        { r: size * 0.02, maxR: size * 0.48, alpha: 0.72 },
      );
    }
    prevRef.current = state;
  }, [state, size]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || staticMode || !showParticles) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size / 2;
    const cy = size / 2;
    const scale = size / 220;
    const sparks: Spark[] = Array.from({ length: config.baseCount }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: size * (0.12 + Math.random() * 0.35),
      speed: 0.3 + Math.random() * 0.85,
      size: (0.9 + Math.random() * 2.1) * Math.max(0.55, scale),
      alpha: 0.3 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      useCore: Math.random() > 0.58,
    }));

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const effSpeed = Math.max(0.2, speed) * config.defaultSpeed;
      const mult = state === "release" ? 2.4 : state === "charge" ? 1.65 : 1;
      elapsed += dt * effSpeed * mult;

      ctx.clearRect(0, 0, size, size);
      ctx.globalCompositeOperation = "lighter";

      // One-shot expanding shockwaves on Release
      const ws = wavesRef.current;
      for (let i = ws.length - 1; i >= 0; i--) {
        const w = ws[i];
        w.r += dt * size * 0.95 * effSpeed;
        w.alpha -= dt * 1.25;
        if (w.alpha <= 0.01 || w.r >= w.maxR) {
          ws.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = w.alpha;
        ctx.strokeStyle = i % 2 === 0 ? colors.core : colors.primary;
        ctx.lineWidth = i % 2 === 0 ? 2.6 : 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, w.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Central incandescent radial flash on Charge/Release
      if (state !== "ambient") {
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.42);
        grad.addColorStop(0, colors.core);
        grad.addColorStop(0.28, colors.glow);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.save();
        ctx.globalAlpha = (state === "release" ? 0.55 : 0.25) * colors.intensity;
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);
        ctx.restore();
      }

      for (const sp of sparks) {
        const twinkle = 0.55 + 0.45 * Math.sin(elapsed * 4.2 + sp.phase);
        sp.angle +=
          dt * sp.speed * effSpeed * mult * (config.particleStyle === "spiral" ? 1.15 : 0.45);
        if (state === "charge") {
          sp.radius -= dt * 24 * scale * effSpeed;
          if (sp.radius < size * 0.06) sp.radius = size * 0.46;
        } else if (state === "release") {
          sp.radius += dt * 42 * scale * effSpeed;
          if (sp.radius > size * 0.5) sp.radius = size * 0.1;
        }

        const rx = config.particleStyle === "orbit" ? sp.radius : sp.radius;
        const ry = config.particleStyle === "orbit" ? sp.radius * 0.62 : sp.radius;
        const x = cx + Math.cos(sp.angle) * rx;
        const y = cy + Math.sin(sp.angle) * ry;

        ctx.save();
        ctx.globalAlpha = Math.min(1, sp.alpha * twinkle * colors.intensity);
        ctx.fillStyle = sp.useCore ? colors.core : colors.secondary;
        ctx.shadowColor = colors.primary;
        ctx.shadowBlur = sp.size * 4;
        ctx.beginPath();
        ctx.arc(x, y, sp.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.globalCompositeOperation = "source-over";
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [config, colors, state, size, speed, showParticles, staticMode]);

  if (staticMode || !showParticles) return null;

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
