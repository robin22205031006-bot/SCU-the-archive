import { useEffect, useRef } from "react";
import type { GuardianConfig, GuardianState } from "@/data/guardians";

interface GuardianCanvasFxProps {
  config: GuardianConfig;
  state: GuardianState;
  size: number;
  speed: number;
  density: number;
  showAura: boolean;
  staticMode: boolean;
}

interface Particle {
  angle: number;
  radius: number;
  speed: number;
  size: number;
  color: string;
  alpha: number;
  phase: number;
  vy: number;
  vx: number;
  x: number;
  y: number;
}

interface Shockwave {
  r: number;
  maxR: number;
  alpha: number;
  width: number;
}

export function GuardianCanvasFx({
  config,
  state,
  size,
  speed,
  density,
  showAura,
  staticMode,
}: GuardianCanvasFxProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shockwavesRef = useRef<Shockwave[]>([]);
  const prevStateRef = useRef<GuardianState>(state);

  useEffect(() => {
    if (state === "unleashed" && prevStateRef.current !== "unleashed") {
      shockwavesRef.current.push(
        { r: size * 0.1, maxR: size * 0.56, alpha: 0.95, width: 3.4 },
        { r: size * 0.04, maxR: size * 0.48, alpha: 0.72, width: 1.8 },
      );
    }
    prevStateRef.current = state;
  }, [state, size]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || staticMode || density <= 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size / 2;
    const cy = size / 2;
    const scale = size / 320;
    const targetCount = Math.max(8, Math.round(config.particles.baseCount * density));
    const particles: Particle[] = [];

    const makeParticle = (burst = false): Particle => {
      const ang = Math.random() * Math.PI * 2;
      const rad = burst
        ? size * (0.06 + Math.random() * 0.14)
        : size * (0.14 + Math.random() * 0.34);
      const [minS, maxS] = config.particles.sizeRange;
      const color =
        config.particles.colors[Math.floor(Math.random() * config.particles.colors.length)];
      return {
        angle: ang,
        radius: rad,
        speed: (0.25 + Math.random() * 0.75) * config.motion.particleSpeed,
        size: (minS + Math.random() * (maxS - minS)) * Math.max(0.55, scale),
        color,
        alpha: 0.28 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
        vy: -(0.3 + Math.random() * 0.9) * scale,
        vx: (Math.random() - 0.5) * 0.6 * scale,
        x: cx + Math.cos(ang) * rad,
        y: cy + Math.sin(ang) * rad,
      };
    };

    for (let i = 0; i < targetCount; i++) {
      particles.push(makeParticle(false));
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const effSpeed = Math.max(0.15, speed);
      const stateMult = state === "unleashed" ? 2.15 : state === "resonating" ? 1.45 : 0.85;
      elapsed += dt * effSpeed * stateMult;

      ctx.clearRect(0, 0, size, size);

      // Ambient pulsing flare ring on resonating/unleashed
      if (showAura && state !== "dormant") {
        const g = ctx.createRadialGradient(cx, cy, size * 0.04, cx, cy, size * 0.44);
        g.addColorStop(0, state === "unleashed" ? config.palette.flare : config.palette.glow);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.globalAlpha = state === "unleashed" ? 0.34 + Math.sin(elapsed * 8) * 0.1 : 0.2;
        ctx.fillRect(0, 0, size, size);
      }

      // Draw expanding shockwaves on Unleashed
      const sws = shockwavesRef.current;
      for (let i = sws.length - 1; i >= 0; i--) {
        const sw = sws[i];
        sw.r += dt * size * 0.9 * effSpeed;
        sw.alpha -= dt * 1.15;
        if (sw.alpha <= 0.01 || sw.r >= sw.maxR) {
          sws.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = sw.alpha;
        ctx.strokeStyle = i % 2 === 0 ? config.palette.bright : config.palette.secondary;
        ctx.lineWidth = sw.width;
        ctx.beginPath();
        ctx.arc(cx, cy, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Continuous subtle ripple for water/earth/wind when resonating or unleashed
      if (
        showAura &&
        (config.particles.style === "droplets" ||
          config.particles.style === "wisps" ||
          config.particles.style === "shards") &&
        (state === "resonating" || state === "unleashed")
      ) {
        const ripR = ((elapsed * size * 0.18) % (size * 0.44)) + size * 0.06;
        const ripAlpha = Math.max(0, 1 - ripR / (size * 0.5)) * 0.35;
        ctx.save();
        ctx.globalAlpha = ripAlpha;
        ctx.strokeStyle = config.palette.secondary;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(cx, cy, ripR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Lightning erratic discharge arcs
      if (
        config.particles.style === "arcs" &&
        (state === "unleashed" || Math.sin(elapsed * 7.3) > 0.52)
      ) {
        const bolts = state === "unleashed" ? 4 : state === "resonating" ? 2 : 1;
        ctx.save();
        ctx.strokeStyle = config.palette.bright;
        ctx.shadowColor = config.palette.secondary;
        ctx.shadowBlur = showAura ? 10 : 0;
        ctx.lineWidth = state === "unleashed" ? 1.9 : 1.1;
        for (let b = 0; b < bolts; b++) {
          const a = Math.random() * Math.PI * 2;
          let bx = cx + Math.cos(a) * size * 0.1;
          let by = cy + Math.sin(a) * size * 0.1;
          ctx.globalAlpha = state === "unleashed" ? 0.85 : 0.55;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          for (let s = 1; s <= 5; s++) {
            const rr = size * (0.1 + s * 0.07);
            const jitter = (Math.random() - 0.5) * 0.32;
            bx = cx + Math.cos(a + jitter) * rr;
            by = cy + Math.sin(a + jitter) * rr;
            ctx.lineTo(bx, by);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // Element-specific particle motion
      const style = config.particles.style;
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        const flicker = 0.65 + 0.35 * Math.sin(elapsed * 3.2 + pt.phase);

        if (style === "embers" || style === "pollen") {
          pt.y += pt.vy * effSpeed * stateMult * 0.9;
          pt.x += Math.sin(elapsed * 2 + pt.phase) * 0.45 * scale + pt.vx * 0.3;
          if (state === "unleashed") {
            const dx = pt.x - cx;
            const dy = pt.y - cy;
            const dist = Math.max(1, Math.hypot(dx, dy));
            pt.x += (dx / dist) * 0.75 * scale;
            pt.y += (dy / dist) * 0.75 * scale;
          }
          if (pt.y < size * 0.05 || pt.x < 0 || pt.x > size) {
            pt.x = cx + (Math.random() - 0.5) * size * 0.62;
            pt.y = size * (0.68 + Math.random() * 0.25);
          }
        } else if (style === "wisps") {
          pt.angle += dt * pt.speed * effSpeed * stateMult * 1.45;
          const wobble = Math.sin(elapsed * 3 + pt.phase) * 12 * scale;
          pt.x = cx + Math.cos(pt.angle) * (pt.radius + wobble);
          pt.y = cy + Math.sin(pt.angle) * (pt.radius * 0.64 + wobble * 0.5);
        } else if (style === "droplets") {
          pt.angle += dt * pt.speed * effSpeed * stateMult * 0.42;
          const drift = Math.sin(elapsed * 1.8 + pt.phase) * 8 * scale;
          pt.x = cx + Math.cos(pt.angle) * (pt.radius + drift);
          pt.y = cy + Math.sin(pt.angle) * (pt.radius + drift);
        } else if (style === "shards") {
          pt.angle += dt * pt.speed * effSpeed * stateMult * 0.18;
          const bob = Math.sin(elapsed * 1.5 + pt.phase) * 7 * scale;
          pt.x = cx + Math.cos(pt.angle) * pt.radius;
          pt.y = cy + Math.sin(pt.angle) * pt.radius + bob;
        } else if (style === "arcs") {
          pt.angle += dt * pt.speed * effSpeed * stateMult * 1.25;
          pt.x = cx + Math.cos(pt.angle) * pt.radius + (Math.random() - 0.5) * 4 * scale;
          pt.y = cy + Math.sin(pt.angle) * pt.radius + (Math.random() - 0.5) * 4 * scale;
        } else {
          // nebula / void gravity well
          pt.angle += dt * pt.speed * effSpeed * stateMult * 0.36;
          if (state === "resonating") {
            pt.radius -= dt * 16 * scale;
            if (pt.radius < size * 0.1) pt.radius = size * 0.44;
          }
          pt.x = cx + Math.cos(pt.angle) * pt.radius;
          pt.y = cy + Math.sin(pt.angle) * pt.radius;
        }

        ctx.save();
        ctx.globalAlpha = pt.alpha * flicker * (state === "unleashed" ? 1 : 0.85);
        ctx.fillStyle = pt.color;
        if (showAura) {
          ctx.shadowColor = pt.color;
          ctx.shadowBlur = pt.size * 2.8;
        }

        if (style === "shards") {
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.angle + pt.phase);
          ctx.beginPath();
          ctx.moveTo(0, -pt.size * 1.4);
          ctx.lineTo(pt.size * 0.85, 0);
          ctx.lineTo(0, pt.size * 1.4);
          ctx.lineTo(-pt.size * 0.85, 0);
          ctx.closePath();
          ctx.fill();
        } else if (style === "wisps") {
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = Math.max(1, pt.size * 0.65);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.arc(cx, cy, pt.radius, pt.angle - 0.18, pt.angle + 0.08);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
          if (style === "droplets") {
            ctx.fillStyle = config.palette.bright;
            ctx.globalAlpha = pt.alpha * 0.85;
            ctx.beginPath();
            ctx.arc(
              pt.x - pt.size * 0.3,
              pt.y - pt.size * 0.3,
              Math.max(0.5, pt.size * 0.28),
              0,
              Math.PI * 2,
            );
            ctx.fill();
          }
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [config, state, size, speed, density, showAura, staticMode]);

  if (staticMode || density <= 0) return null;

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
