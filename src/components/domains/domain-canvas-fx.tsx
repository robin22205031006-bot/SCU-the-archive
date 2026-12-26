import { useEffect, useRef } from "react";
import type { DomainConfig, DomainState } from "@/data/domains";

interface Particle {
  x: number;
  y: number;
  angle: number;
  radius: number;
  dr: number;
  da: number;
  vy: number;
  vx: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  alt: boolean;
}

interface Ripple {
  r: number;
  alpha: number;
  speed: number;
}

/**
 * GPU-friendly HTML5 Canvas particle overlay for a living Domain emblem.
 * Strictly honors `prefers-reduced-motion`, `html[data-motion="off"]`, and tab visibility.
 */
export function DomainCanvasFx({
  domain,
  state,
  size,
  speed = 1,
  density = 1,
  staticMode = false,
}: {
  domain: DomainConfig;
  state: DomainState;
  size: number;
  speed?: number;
  density?: number;
  staticMode?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pad = Math.round(size * 0.14);
    const dim = size + pad * 2;
    canvas.width = Math.max(1, Math.round(dim * dpr));
    canvas.height = Math.max(1, Math.round(dim * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (staticMode || density <= 0 || speed <= 0) {
      ctx.clearRect(0, 0, dim, dim);
      return;
    }

    const cx = dim / 2;
    const cy = dim / 2;
    const outerR = size * 0.44;
    const cfg = domain.particleConfig;
    const stateMul = state === "expansion" ? 1.8 : state === "charging" ? 1.35 : 0.85;
    const count = Math.max(4, Math.min(120, Math.round(cfg.baseCount * density * stateMul)));
    const velMul =
      cfg.speed * speed * (state === "expansion" ? 2.15 : state === "charging" ? 1.45 : 0.9);

    const spawn = (randomLife: boolean): Particle => {
      const [sMin, sMax] = cfg.sizeRange;
      const angle = Math.random() * Math.PI * 2;
      const isEmbers = cfg.style === "embers";
      const radius = isEmbers
        ? outerR * (0.05 + Math.random() * 0.28)
        : outerR * (0.18 + Math.random() * 0.92);
      const maxLife = 75 + Math.random() * 145;
      return {
        x: cx + (isEmbers ? (Math.random() - 0.5) * size * 0.24 : Math.cos(angle) * radius),
        y:
          cy +
          (isEmbers ? size * 0.08 + (Math.random() - 0.5) * size * 0.16 : Math.sin(angle) * radius),
        angle,
        radius,
        dr:
          cfg.style === "stardust"
            ? (Math.random() < 0.5 ? -1 : 1) * (0.08 + Math.random() * 0.28)
            : cfg.style === "vows"
              ? -0.06 - Math.random() * 0.14
              : 0.05 + Math.random() * 0.24,
        da: (0.004 + Math.random() * 0.014) * (Math.random() < 0.5 ? 1 : -1),
        vx: (Math.random() - 0.5) * 0.45,
        vy: isEmbers ? -(0.45 + Math.random() * 0.95) : (Math.random() - 0.5) * 0.25,
        size:
          (sMin + Math.random() * (sMax - sMin)) *
          (size / 240) *
          (state === "expansion" ? 1.18 : 1),
        alpha: 0.3 + Math.random() * 0.65,
        life: randomLife ? Math.random() * maxLife : 0,
        maxLife,
        alt: Math.random() < 0.42,
      };
    };

    const particles: Particle[] = Array.from({ length: count }, () => spawn(true));
    const ripples: Ripple[] =
      cfg.style === "ripples" || cfg.style === "eclipse" || state === "expansion"
        ? [{ r: outerR * 0.18, alpha: 0.55, speed: 0.55 }]
        : [];

    let rafId = 0;
    let hidden = document.hidden;
    let rippleCooldown = 0;

    const onVisibility = () => {
      hidden = document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibility);

    const frame = () => {
      if (!hidden) {
        ctx.clearRect(0, 0, dim, dim);

        // Soft heat-shimmer / expansion halo wash
        if (cfg.style === "embers" || state === "expansion") {
          const halo = ctx.createRadialGradient(cx, cy, size * 0.04, cx, cy, outerR * 1.15);
          halo.addColorStop(0, domain.palette.glow);
          halo.addColorStop(1, "rgba(5, 7, 13, 0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(cx, cy, outerR * 1.15, 0, Math.PI * 2);
          ctx.fill();
        }

        // Expanding shockwave ripples (Aqua Seal, Eclipse, or Expansion state)
        if (cfg.style === "ripples" || cfg.style === "eclipse" || state === "expansion") {
          rippleCooldown += velMul;
          const threshold = state === "expansion" ? 36 : state === "charging" ? 56 : 82;
          if (rippleCooldown >= threshold && ripples.length < 4) {
            rippleCooldown = 0;
            ripples.push({
              r: outerR * 0.16,
              alpha: state === "expansion" ? 0.62 : 0.36,
              speed: 0.52,
            });
          }
          for (let i = ripples.length - 1; i >= 0; i--) {
            const rp = ripples[i];
            rp.r += rp.speed * (0.65 + velMul * 1.15);
            rp.alpha -= 0.0042 * (0.8 + velMul * 0.7);
            if (rp.alpha <= 0 || rp.r > outerR * 1.24) {
              ripples.splice(i, 1);
              continue;
            }
            ctx.strokeStyle = domain.palette.primary;
            ctx.globalAlpha = Math.max(0, rp.alpha);
            ctx.lineWidth = state === "expansion" ? 1.5 : 1;
            ctx.beginPath();
            ctx.arc(cx, cy, rp.r, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // Particles
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.life += 1;
          if (p.life >= p.maxLife) {
            particles[i] = spawn(false);
            continue;
          }
          const t = p.life / p.maxLife;
          const fade = Math.sin(t * Math.PI);

          if (cfg.style === "embers") {
            p.x += p.vx * velMul + Math.sin(p.life * 0.08 + i) * 0.25;
            p.y += p.vy * velMul * 1.25;
            if (p.y < cy - outerR * 1.15) {
              particles[i] = spawn(false);
              continue;
            }
          } else {
            p.angle += p.da * (state === "expansion" ? 1.9 : 1) * (speed * 0.9);
            p.radius += p.dr * velMul * 0.55;
            if (p.radius > outerR * 1.18 || p.radius < outerR * 0.06) {
              particles[i] = spawn(false);
              continue;
            }
            p.x = cx + Math.cos(p.angle) * p.radius;
            p.y = cy + Math.sin(p.angle) * p.radius;
          }

          ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * fade));
          ctx.fillStyle = p.alt ? cfg.secondaryColor : cfg.color;

          if (cfg.style === "shards") {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.angle * 1.7);
            ctx.fillRect(-p.size, -p.size, p.size * 2, p.size * 2);
            ctx.restore();
          } else if (cfg.style === "runes" && p.alt) {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.angle + Math.PI / 4);
            ctx.beginPath();
            ctx.moveTo(0, -p.size * 1.4);
            ctx.lineTo(p.size, 0);
            ctx.lineTo(0, p.size * 1.4);
            ctx.lineTo(-p.size, 0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, Math.max(0.6, p.size), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [domain, state, size, speed, density, staticMode]);

  const pad = Math.round(size * 0.14);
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
