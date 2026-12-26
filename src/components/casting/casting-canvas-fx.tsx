import { useEffect, useRef } from "react";
import type { CastingEmblemConfig, CastingState } from "@/data/castingEmblems";

interface Mote {
  angle: number;
  radius: number;
  da: number;
  dr: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  alt: boolean;
}

interface BurstSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  alt: boolean;
}

/**
 * Active HTML5 Canvas FX for Magic Casting Emblems:
 * - idle: sparse ambient orbiting motes
 * - channeling: faster inward-converging energy motes + core glow
 * - cast: one-shot radial shockwave, brief flare flash, and directional burst sparks
 */
export function CastingCanvasFx({
  config,
  state,
  size,
  speed = 1,
  showParticles = true,
  staticMode = false,
}: {
  config: CastingEmblemConfig;
  state: CastingState;
  size: number;
  speed?: number;
  showParticles?: boolean;
  staticMode?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pad = Math.round(size * 0.18);
    const dim = size + pad * 2;
    canvas.width = Math.max(1, Math.round(dim * dpr));
    canvas.height = Math.max(1, Math.round(dim * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (staticMode || !showParticles || speed <= 0) {
      ctx.clearRect(0, 0, dim, dim);
      return;
    }

    const cx = dim / 2;
    const cy = dim / 2;
    const outerR = size * 0.44;
    const { theme } = config;
    const isCast = state === "cast";
    const isChannel = state === "channeling";

    const count = Math.max(
      6,
      Math.round(config.particleCount * (isCast ? 1.5 : isChannel ? 1.25 : 0.72)),
    );

    const spawnMote = (randomLife: boolean): Mote => {
      const maxLife = 60 + Math.random() * 110;
      return {
        angle: Math.random() * Math.PI * 2,
        radius: isChannel
          ? outerR * (0.45 + Math.random() * 0.72)
          : outerR * (0.28 + Math.random() * 0.85),
        da: (0.005 + Math.random() * 0.015) * (Math.random() < 0.5 ? 1 : -1),
        dr: isChannel ? -(0.35 + Math.random() * 0.65) : (Math.random() - 0.5) * 0.18,
        size: (1.0 + Math.random() * 2.0) * (size / 220),
        alpha: 0.35 + Math.random() * 0.6,
        life: randomLife ? Math.random() * maxLife : 0,
        maxLife,
        alt: Math.random() < 0.38,
      };
    };

    const motes: Mote[] = Array.from({ length: count }, () => spawnMote(true));

    const sparks: BurstSpark[] = isCast
      ? Array.from({ length: 42 }, (_, i) => {
          const ang = (i / 42) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
          const mag = (2.1 + Math.random() * 3.8) * (size / 220) * Math.max(0.7, speed);
          return {
            x: cx,
            y: cy,
            vx: Math.cos(ang) * mag,
            vy: Math.sin(ang) * mag,
            size: (1.4 + Math.random() * 2.6) * (size / 220),
            alpha: 1,
            alt: Math.random() < 0.45,
          };
        })
      : [];

    let burstTick = 0;
    let rafId = 0;
    let hidden = document.hidden;
    const onVisibility = () => {
      hidden = document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibility);

    const frame = () => {
      if (!hidden) {
        ctx.clearRect(0, 0, dim, dim);

        if (isCast) {
          burstTick += 1;
          const t = Math.min(1, burstTick / 48);
          const ease = 1 - Math.pow(1 - t, 3);

          // Brief core flare flash
          if (t < 0.42) {
            const flashAlpha = (1 - t / 0.42) * 0.72;
            const flare = ctx.createRadialGradient(cx, cy, 0, cx, cy, outerR * (0.4 + ease * 0.65));
            flare.addColorStop(0, theme.core);
            flare.addColorStop(0.4, theme.accent);
            flare.addColorStop(1, "rgba(5,7,13,0)");
            ctx.globalAlpha = flashAlpha;
            ctx.fillStyle = flare;
            ctx.beginPath();
            ctx.arc(cx, cy, outerR * (0.4 + ease * 0.65), 0, Math.PI * 2);
            ctx.fill();
          }

          // Primary expanding shockwave ring + secondary rune ring
          const ringR = outerR * (0.2 + ease * 1.15);
          ctx.globalAlpha = Math.max(0, (1 - t) * 0.92);
          ctx.strokeStyle = theme.core;
          ctx.lineWidth = Math.max(0.8, 3.2 * (1 - t));
          ctx.beginPath();
          ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.globalAlpha = Math.max(0, (1 - t) * 0.65);
          ctx.strokeStyle = theme.accent;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([6, 8]);
          ctx.beginPath();
          ctx.arc(cx, cy, ringR * 0.86, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Directional sparks
          for (const sp of sparks) {
            sp.x += sp.vx;
            sp.y += sp.vy;
            sp.vx *= 0.955;
            sp.vy *= 0.955;
            sp.alpha = Math.max(0, 1 - t * 1.08);
            ctx.globalAlpha = sp.alpha;
            ctx.fillStyle = sp.alt ? theme.core : theme.secondary;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, Math.max(0.7, sp.size * (1 - t * 0.45)), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        } else {
          // Ambient or channeling motes
          for (let i = 0; i < motes.length; i++) {
            const m = motes[i];
            m.life += 1;
            m.angle += m.da * speed * (isChannel ? 1.85 : 1);
            m.radius += m.dr * speed;
            if (m.life >= m.maxLife || m.radius < outerR * 0.1 || m.radius > outerR * 1.24) {
              motes[i] = spawnMote(false);
              continue;
            }
            const fade = Math.sin((m.life / m.maxLife) * Math.PI);
            const mx = cx + Math.cos(m.angle) * m.radius;
            const my = cy + Math.sin(m.angle) * m.radius;
            ctx.globalAlpha = Math.max(0, Math.min(1, m.alpha * fade));
            ctx.fillStyle = m.alt ? theme.secondary : theme.accent;

            if (theme.particleType === "shards" && m.alt) {
              ctx.save();
              ctx.translate(mx, my);
              ctx.rotate(m.angle);
              ctx.fillRect(-m.size, -m.size, m.size * 2, m.size * 2);
              ctx.restore();
            } else {
              ctx.beginPath();
              ctx.arc(mx, my, Math.max(0.6, m.size), 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.globalAlpha = 1;
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [config, state, size, speed, showParticles, staticMode]);

  const pad = Math.round(size * 0.18);
  const dim = size + pad * 2;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute max-w-none"
      style={{
        width: dim,
        height: dim,
        left: -pad,
        top: -pad,
      }}
    />
  );
}
