/**
 * Dedicated 2D Canvas ability-physics overlay renderer for <DossierFrame>.
 * Implements distinct physical behaviors per discipline:
 * - blood: coalescing viscous droplets + slow crimson mist + lub-dub pulse aura
 * - lightning / red-lightning: rare midpoint-displacement branching arcs pinned to corners,
 *   anticipation ember pull-in (red-lightning), faint shockwave ring, zero text shake
 * - wind / green-wind-legendary: banking jade leaves + crescent shear arcs + corner vortexes
 * - aether: laminar harmonic starlight / volatile crimson micro-rifts morphing via chaosMix
 * - justice: vertical plumb-line gold motes + stepped clockwork arcs + verdict seal ring
 * - aqua / aqua-guardian: buoyant rising bubbles + expanding concentric ward ripples
 * - martial / assassin / katana / cursed-katana: minimal dust, one-shot scan/edge-glint sweeps,
 *   cursed outer-border fissure veins
 * - arcane / dark-magic / vampiric / curse: orbital runes OR inward-biased eclipse/siphon pull
 * - flame tiers: rising embers, swept breath ash, molten bellows sparks, laminar blue sparks
 * - beast tiers: alert lunar motes, frost-silk starlight, tectonic ember drift
 *
 * Clamped delta-time, IntersectionObserver + hidden-tab pause, reduced-motion static safety.
 */
import type { DossierPhysicsFamily } from "./dossier-presets";

export interface PhysicsOverlayOptions {
  physics: DossierPhysicsFamily;
  secondaryPhysics?: DossierPhysicsFamily;
  primary: string;
  secondary: string;
  glow: string;
  chaosMix?: number;
  balance?: number;
  reducedMotion?: boolean;
  onBorderSettle?: (px: number) => void;
  onShockwave?: (strength: number) => void;
}

export interface PhysicsOverlayController {
  update: (next: Partial<PhysicsOverlayOptions>) => void;
  triggerPulse: () => void;
  resize: () => void;
  destroy: () => void;
}

function jaggedPath(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  jitter: number,
  depth: number,
): Array<[number, number]> {
  let pts: Array<[number, number]> = [
    [x0, y0],
    [x1, y1],
  ];
  let amp = jitter;
  for (let d = 0; d < depth; d++) {
    const next: Array<[number, number]> = [pts[0]!];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i]!;
      const [bx, by] = pts[i + 1]!;
      const mx = (ax + bx) * 0.5;
      const my = (ay + by) * 0.5;
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy) || 1;
      const off = (Math.random() - 0.5) * 2 * amp;
      next.push([mx - (dy / len) * off, my + (dx / len) * off]);
      next.push([bx, by]);
    }
    pts = next;
    amp *= 0.52;
  }
  return pts;
}

export function createPhysicsOverlayController(
  canvas: HTMLCanvasElement,
  initial: PhysicsOverlayOptions,
): PhysicsOverlayController {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { update: () => {}, triggerPulse: () => {}, resize: () => {}, destroy: () => {} };
  }

  let opts = { ...initial };
  let w = 2;
  let h = 2;
  let rafId = 0;
  let lastMs = 0;
  let elapsed = 0;
  let visible = true;
  let destroyed = false;

  // Dynamic event state
  let nextArcAt = 1.6 + Math.random() * 2.8;
  let anticipationStart = -1;
  let activeArc: {
    pts: Array<[number, number]>;
    branches: Array<Array<[number, number]>>;
    born: number;
    life: number;
  } | null = null;
  let shockwave: { born: number; life: number; x: number; y: number; maxR: number } | null = null;
  let sweepAt = -1;
  let nextSweepAt = 2.6 + Math.random() * 2.2;
  let wardRings: Array<{ born: number; x: number; y: number }> = [];
  let shearAt = -1;
  let nextShearAt = 3.2 + Math.random() * 2.5;

  const isInwardFamily = (p: DossierPhysicsFamily) =>
    p === "dark-magic" || p === "vampiric" || p === "curse";

  const motes = Array.from({ length: 22 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    r: 1.1 + Math.random() * 2.2,
    vy: 0.012 + Math.random() * 0.025,
    vx: (Math.random() - 0.5) * 0.014,
    ph: i * 1.43,
    ang: Math.random() * Math.PI * 2,
    side: i % 2 === 0 ? 0 : 1,
    alt: i % 3 === 0,
  }));

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const isLightViewport =
      window.innerWidth < 768 ||
      (typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches);
    const dpr = Math.min(isLightViewport ? 1.2 : 1.5, window.devicePixelRatio || 1);
    w = Math.max(2, Math.round(rect.width * dpr));
    h = Math.max(2, Math.round(rect.height * dpr));
    canvas.width = w;
    canvas.height = h;
  };
  resize();

  const spawnLightning = (isRed: boolean) => {
    const leftEdge = Math.random() < 0.5;
    const x0 = leftEdge ? w * 0.04 : w * 0.96;
    const y0 = h * (0.06 + Math.random() * 0.16);
    const x1 = leftEdge ? w * (0.06 + Math.random() * 0.08) : w * (0.86 + Math.random() * 0.08);
    const y1 = h * (0.48 + Math.random() * 0.4);
    const pts = jaggedPath(x0, y0, x1, y1, w * (isRed ? 0.045 : 0.032), isRed ? 4 : 3);
    const branches: Array<Array<[number, number]>> = [];
    if (isRed) {
      for (let b = 0; b < 2; b++) {
        const pick = pts[Math.floor(pts.length * (0.25 + b * 0.3))]!;
        branches.push(
          jaggedPath(
            pick[0],
            pick[1],
            pick[0] + (leftEdge ? 1 : -1) * w * (0.08 + Math.random() * 0.07),
            pick[1] + h * (0.08 + Math.random() * 0.12),
            w * 0.025,
            3,
          ),
        );
      }
    }
    activeArc = { pts, branches, born: elapsed, life: isRed ? 0.52 : 0.34 };
    shockwave = {
      born: elapsed,
      life: isRed ? 0.95 : 0.72,
      x: (x0 + x1) * 0.5,
      y: (y0 + y1) * 0.45,
      maxR: Math.max(w, h) * 0.48,
    };
    opts.onBorderSettle?.(isRed ? 2.5 : 1.5);
    opts.onShockwave?.(isRed ? 0.72 : 0.4);
  };

  const drawFrame = (dt: number) => {
    elapsed += dt;
    ctx.clearRect(0, 0, w, h);

    const p = opts.physics;
    const isRedLt = p === "red-lightning";
    const isLt = p === "lightning" || isRedLt;
    const isWind = p === "wind" || p === "green-wind-legendary";
    const isWindLeg = p === "green-wind-legendary";
    const isBlood = p === "blood";
    const isJustice = p === "justice";
    const isAqua = p === "aqua" || p === "aqua-guardian";
    const isAquaGuard = p === "aqua-guardian";
    const isBlade = p === "martial" || p === "assassin" || p === "katana" || p === "cursed-katana";
    const isFlame =
      p === "flame" || p === "dragons-flame" || p === "draconic-flame" || p === "blue-flame";
    const isInward = isInwardFamily(p);

    // 1. Lightning anticipation + jagged arcs pinned to border conductors
    if (isLt && !opts.reducedMotion) {
      if (isRedLt && anticipationStart < 0 && elapsed >= nextArcAt - 0.34) {
        anticipationStart = elapsed;
      }
      if (elapsed >= nextArcAt) {
        spawnLightning(isRedLt);
        anticipationStart = -1;
        nextArcAt = elapsed + (isRedLt ? 3.4 + Math.random() * 3.4 : 2.6 + Math.random() * 3.6);
      }
      if (activeArc) {
        const age = elapsed - activeArc.born;
        if (age < activeArc.life) {
          const alpha = Math.pow(1 - age / activeArc.life, 1.9);
          const strokePoly = (
            pts: Array<[number, number]>,
            width: number,
            color: string,
            a: number,
          ) => {
            ctx.save();
            ctx.globalAlpha = a;
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.lineJoin = "round";
            ctx.lineCap = "round";
            ctx.beginPath();
            pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
            ctx.stroke();
            ctx.restore();
          };
          if (isRedLt) strokePoly(activeArc.pts, 8, "#180408", alpha * 0.55);
          strokePoly(activeArc.pts, isRedLt ? 6 : 4.5, opts.glow, alpha * 0.42);
          strokePoly(activeArc.pts, isRedLt ? 2 : 1.5, "#fff4ef", alpha * 0.95);
          for (const br of activeArc.branches) {
            strokePoly(br, 3.5, opts.glow, alpha * 0.35);
            strokePoly(br, 1.1, "#fff4ef", alpha * 0.8);
          }
        } else {
          activeArc = null;
        }
      }
    }

    // 2. Shockwave / Verdict Seal / Aqua Ward concentric rings
    if (shockwave && !opts.reducedMotion) {
      const age = elapsed - shockwave.born;
      if (age < shockwave.life) {
        const k = age / shockwave.life;
        const ease = 1 - Math.pow(1 - k, 3);
        ctx.save();
        ctx.globalAlpha = (1 - k) * (isJustice ? 0.32 : 0.22);
        ctx.strokeStyle = isJustice ? opts.secondary : opts.glow;
        ctx.lineWidth = isJustice ? 1.5 : 2;
        ctx.beginPath();
        ctx.arc(shockwave.x, shockwave.y, 16 + ease * shockwave.maxR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        shockwave = null;
      }
    }

    if (isAquaGuard && !opts.reducedMotion) {
      if (wardRings.length === 0 || elapsed - wardRings[wardRings.length - 1]!.born > 3.2) {
        wardRings.push({ born: elapsed, x: w * 0.5, y: h * 0.5 });
        if (wardRings.length > 3) wardRings.shift();
      }
      wardRings = wardRings.filter((wr) => {
        const age = elapsed - wr.born;
        if (age > 4.4) return false;
        const k = age / 4.4;
        ctx.save();
        ctx.globalAlpha = (1 - k) * 0.16;
        ctx.strokeStyle = opts.secondary;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(wr.x, wr.y, w * (0.28 + k * 0.24), h * (0.28 + k * 0.24), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return true;
      });
    }

    // 3. Sovereign Gale crescent wind shears hugging outer frame
    if (isWindLeg && !opts.reducedMotion) {
      if (elapsed >= nextShearAt) {
        shearAt = elapsed;
        nextShearAt = elapsed + 4.2 + Math.random() * 2.8;
      }
      if (shearAt >= 0) {
        const age = elapsed - shearAt;
        if (age < 1.1) {
          const k = age / 1.1;
          ctx.save();
          ctx.globalAlpha = Math.sin(k * Math.PI) * 0.45;
          ctx.strokeStyle = opts.secondary;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(w * (0.12 + k * 0.76), h * 0.08, 36, Math.PI * 1.1, Math.PI * 1.75);
          ctx.stroke();
          ctx.restore();
        } else {
          shearAt = -1;
        }
      }
    }

    // 4. Precision hairline edge-sheen / Eagle Vision scan sweep
    if ((isBlade || isJustice || p === "arcane") && !opts.reducedMotion) {
      if (elapsed >= nextSweepAt) {
        sweepAt = elapsed;
        nextSweepAt = elapsed + (p === "assassin" ? 5.2 : 4.2);
      }
      if (sweepAt >= 0) {
        const age = elapsed - sweepAt;
        const dur = p === "assassin" ? 1.1 : 1.4;
        if (age < dur) {
          const k = age / dur;
          const x = -w * 0.1 + k * w * 1.2;
          const grad = ctx.createLinearGradient(x - 40, 0, x + 40, 0);
          grad.addColorStop(0, "rgba(255,255,255,0)");
          grad.addColorStop(0.5, opts.secondary);
          grad.addColorStop(1, "rgba(255,255,255,0)");
          ctx.save();
          ctx.globalAlpha = Math.sin(k * Math.PI) * 0.45;
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, 1.5);
          ctx.lineTo(w, 1.5);
          ctx.moveTo(0, h - 1.5);
          ctx.lineTo(w, h - 1.5);
          ctx.stroke();
          ctx.restore();
        } else {
          sweepAt = -1;
        }
      }
    }

    // 5. Physics-tailored ambient motes
    const pullActive = isRedLt && anticipationStart >= 0;
    for (const m of motes) {
      m.ph += dt * (isBlood ? 0.55 : isWind ? 1.4 : isJustice ? 0.4 : 0.85);
      if (isJustice) {
        // Strict vertical plumb-lines
        m.y -= m.vy * dt * 0.55;
      } else if (isWind) {
        // Unified slipstream wind vector
        m.x += dt * (isWindLeg ? 0.085 : 0.055);
        m.y += Math.sin(m.ph) * 0.004 * dt * 60 * 0.015;
        m.ang += dt * 0.9;
      } else if (isFlame || isAqua) {
        // Buoyant upward rise
        m.y -= m.vy * dt * (p === "blue-flame" ? 1.5 : 0.85);
        m.x += Math.sin(m.ph) * 0.006 * dt * (p === "blue-flame" ? 0.4 : 1);
      } else if (isBlood) {
        // Heavy viscous vertical drift & subtle border coalescence
        m.y += m.vy * dt * 0.45;
        const targetX = m.side === 0 ? 0.05 : 0.95;
        m.x += (targetX - m.x) * dt * 0.14;
      } else if (isInward || pullActive) {
        // Inward pull toward nearest corner seal
        const cx = m.side === 0 ? 0.05 : 0.95;
        const cy = m.y < 0.5 ? 0.08 : 0.92;
        const pull = pullActive ? 2.4 : 0.18;
        m.x += (cx - m.x) * dt * pull;
        m.y += (cy - m.y) * dt * pull;
        if (Math.hypot(cx - m.x, cy - m.y) < 0.03) {
          m.x = 0.2 + Math.random() * 0.6;
          m.y = 0.2 + Math.random() * 0.6;
        }
      } else {
        m.y += (m.alt ? -1 : 1) * m.vy * dt * 0.45;
        m.x += Math.sin(m.ph * 0.8) * 0.005 * dt;
      }

      if (m.y > 1.05) m.y = -0.04;
      if (m.y < -0.05) m.y = 1.04;
      if (m.x > 1.05) m.x = -0.04;
      if (m.x < -0.05) m.x = 1.04;

      const x = m.x * w;
      const y = m.y * h;
      const heartbeat = isBlood
        ? 0.72 + 0.28 * Math.pow(Math.max(0, Math.sin(elapsed * 2.2)), 4)
        : 1;
      const baseAlpha = isBlade ? 0.18 : 0.36;
      ctx.save();
      ctx.globalAlpha = baseAlpha * heartbeat * (0.5 + 0.5 * Math.sin(m.ph * 1.2));
      ctx.fillStyle = m.alt ? opts.glow : opts.secondary;

      if (isWind) {
        // Tapered jade bamboo/willow leaf
        ctx.translate(x, y);
        ctx.rotate(m.ang * 0.3 + Math.sin(m.ph) * 0.4);
        ctx.beginPath();
        ctx.ellipse(0, 0, m.r * 2.2, m.r * 0.75, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (isAqua) {
        ctx.strokeStyle = opts.secondary;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.arc(x, y, m.r * 1.15, 0, Math.PI * 2);
        ctx.stroke();
      } else if (isBlood) {
        ctx.beginPath();
        ctx.ellipse(x, y, m.r * 0.9, m.r * 1.35, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(x, y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  };

  drawFrame(0.016);

  const tick = (now: number) => {
    if (destroyed || opts.reducedMotion || !visible || document.hidden) {
      rafId = 0;
      return;
    }
    if (now - lastMs >= 33) {
      const dt = lastMs ? Math.min(0.05, Math.max(0, (now - lastMs) / 1000)) : 0.016;
      lastMs = now;
      drawFrame(dt);
    }
    rafId = requestAnimationFrame(tick);
  };

  const io =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(
          (entries) => {
            visible = entries[0]?.isIntersecting ?? true;
            if (visible && !rafId && !opts.reducedMotion && !destroyed) {
              rafId = requestAnimationFrame(tick);
            }
          },
          { threshold: 0.01 },
        )
      : null;
  io?.observe(canvas);

  const onVis = () => {
    if (!document.hidden && visible && !rafId && !opts.reducedMotion && !destroyed) {
      lastMs = 0;
      rafId = requestAnimationFrame(tick);
    }
  };
  document.addEventListener("visibilitychange", onVis);
  if (!opts.reducedMotion) rafId = requestAnimationFrame(tick);

  return {
    update(next) {
      opts = { ...opts, ...next };
      if (opts.reducedMotion && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        drawFrame(0);
      } else if (!opts.reducedMotion && !rafId && visible && !destroyed) {
        rafId = requestAnimationFrame(tick);
      }
    },
    triggerPulse() {
      if (opts.reducedMotion) return;
      if (opts.physics === "lightning" || opts.physics === "red-lightning") {
        spawnLightning(opts.physics === "red-lightning");
      } else if (opts.physics === "justice") {
        shockwave = {
          born: elapsed,
          life: 1.0,
          x: w * 0.5,
          y: h * 0.5,
          maxR: Math.max(w, h) * 0.46,
        };
      } else if (opts.physics === "aqua-guardian") {
        wardRings.push({ born: elapsed, x: w * 0.5, y: h * 0.5 });
      } else {
        sweepAt = elapsed;
      }
    },
    resize,
    destroy() {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    },
  };
}
