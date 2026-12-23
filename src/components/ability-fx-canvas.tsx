import { useEffect, useMemo, useRef } from "react";
import { abilityFxRecipe, type FxRecipe } from "@/lib/ability-fx";
import { parseAbilityRank, type AbilityEmblemRank } from "@/lib/ability-rank";
import { glowDot, guardianAura, rgba, type PF } from "@/components/fx-painters";
import { ALL_PAINT } from "@/components/fx-brush";
import { resolvePerformanceFxCaps, useOptionalAbilityContext } from "@/context/AbilityContext";

type C = CanvasRenderingContext2D;

const TAU = Math.PI * 2;
const PULSE_ANIM_MS = 1400;

// Codex loading-screen palette tokens (astrolabe obsidian + astral violet + moonlight).
const CODEX_VOID_OUTER = "#090b11";
const CODEX_VOID_INNER = "#19152b";
const CODEX_ASTRO_PRIMARY = "#b79cff";
const CODEX_ASTRO_MOON = "#eadfff";

function seeded(seed: number) {
  return (i: number) => {
    const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
}

function easeOutQuart(t: number) {
  return 1 - Math.pow(1 - t, 4);
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

function ring(c: C, r: number, col: string, w: number, dash?: number[]) {
  c.beginPath();
  c.setLineDash(dash ?? []);
  c.strokeStyle = col;
  c.lineWidth = w;
  c.arc(0, 0, Math.max(0, r), 0, TAU);
  c.stroke();
  c.setLineDash([]);
}

function diamond(c: C, x: number, y: number, r: number, col: string, fill = true, lw = 1) {
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.moveTo(0, -r);
  c.lineTo(r, 0);
  c.lineTo(0, r);
  c.lineTo(-r, 0);
  c.closePath();
  if (fill) {
    c.fillStyle = col;
    c.fill();
  } else {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke();
  }
  c.restore();
}

function dot(c: C, x: number, y: number, r: number, col: string) {
  c.beginPath();
  c.fillStyle = col;
  c.arc(x, y, Math.max(0, r), 0, TAU);
  c.fill();
}

function powerToRank(power: number): AbilityEmblemRank {
  if (power <= 2) return 1;
  if (power <= 4) return 2;
  if (power <= 5) return 3;
  if (power <= 6) return 4;
  return 5;
}

/**
 * Subtle conic veil rays inspired by `.sx-c-rays` on the Codex loading screen.
 * Rotates very slowly and brightens softly during a resonance pulse.
 */
function drawVeilRays(
  c: C,
  s: number,
  t: number,
  tint: string,
  moon: string,
  alphaScale: number,
  performanceMode: boolean,
) {
  if (performanceMode) return;
  const count = 16;
  const outer = s * 0.62;
  c.save();
  c.rotate(t * 0.055);
  c.globalCompositeOperation = "lighter";
  for (let i = 0; i < count; i++) {
    const a0 = (i / count) * TAU;
    const spread = (TAU / count) * 0.24;
    const grad = c.createRadialGradient(0, 0, s * 0.04, 0, 0, outer);
    grad.addColorStop(0, rgba(i % 2 === 0 ? moon : tint, 0.08 * alphaScale));
    grad.addColorStop(0.55, rgba(tint, 0.032 * alphaScale));
    grad.addColorStop(1, "transparent");
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, outer, a0, a0 + spread);
    c.closePath();
    c.fill();
  }
  c.restore();
}

/**
 * Codex astrolabe instrument frame (inspired by `.sx-c-astro` + `.sx-c-motes`):
 * three calibrated hairline rings, cardinal diamond pointers, and calm rising motes.
 */
function drawAstrolabeFrame(
  c: C,
  s: number,
  t: number,
  r: FxRecipe,
  amplified: boolean,
  rank: AbilityEmblemRank,
  complexityRank: AbilityEmblemRank,
  pulseEnv: number,
) {
  const [a, b, hi] = r.palette;
  const effectiveRank = Math.min(5, rank + (amplified ? 1 : 0)) as AbilityEmblemRank;
  const budgetRank = Math.min(complexityRank, effectiveRank) as AbilityEmblemRank;
  const breathe = Math.sin(t * 1.1) * 0.008;
  const accentAlpha = (amplified ? 0.42 : 0.26) + effectiveRank * 0.035 + pulseEnv * 0.28;

  c.save();

  // Outer dashed compass ring (r3 — slow CW rotation, like Codex loader .r3)
  c.save();
  c.rotate(t * 0.085);
  const r3 = s * (0.445 + breathe);
  ring(c, r3, rgba(CODEX_ASTRO_PRIMARY, accentAlpha * 0.72), 1, [2.5, 8]);
  for (let i = 0; i < 4; i++) {
    c.rotate(TAU / 4);
    diamond(c, r3, 0, s * 0.011, rgba(a, 0.55 + pulseEnv * 0.35), true);
  }
  c.restore();

  // Middle segmented arc ring (r2 — gentle CCW counter-rotation)
  c.save();
  c.rotate(-t * 0.125);
  const r2 = s * (0.378 + breathe * 0.7);
  ring(c, r2, rgba(CODEX_ASTRO_MOON, accentAlpha * 0.52), 0.9, [s * 0.075, s * 0.035]);
  const ticks = budgetRank <= 1 ? 8 : budgetRank <= 3 ? 12 : 16;
  for (let i = 0; i < ticks; i++) {
    const ang = (i / ticks) * TAU;
    const inner = r2 - (i % 4 === 0 ? s * 0.014 : s * 0.007);
    c.strokeStyle = rgba(i % 4 === 0 ? hi : CODEX_ASTRO_MOON, i % 4 === 0 ? 0.42 : 0.2);
    c.lineWidth = i % 4 === 0 ? 1.1 : 0.75;
    c.beginPath();
    c.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner);
    c.lineTo(Math.cos(ang) * (r2 + s * 0.006), Math.sin(ang) * (r2 + s * 0.006));
    c.stroke();
  }
  c.restore();

  // Inner aperture ring (r1 — calm solid hairline carrying the ability's own hue)
  const r1 = s * (0.305 + pulseEnv * 0.012);
  ring(c, r1, rgba(a, 0.34 + effectiveRank * 0.06 + pulseEnv * 0.35), amplified ? 1.6 : 1.15);

  // Subtle rank-scaled orbital diamonds
  const orbiters = budgetRank <= 1 ? 1 : budgetRank <= 2 ? 2 : budgetRank <= 3 ? 3 : 4;
  c.save();
  c.rotate(t * 0.16);
  for (let i = 0; i < orbiters; i++) {
    const ang = (i / orbiters) * TAU;
    const ox = Math.cos(ang) * r1;
    const oy = Math.sin(ang) * r1;
    diamond(c, ox, oy, s * 0.009, hi, true);
    diamond(c, ox, oy, s * 0.016, rgba(b, 0.38 + pulseEnv * 0.25), false, 0.9);
  }
  c.restore();

  // Calm rising starlight motes (`.sx-c-motes` aesthetic)
  const moteCount = budgetRank <= 1 ? 5 : Math.min(12, 5 + budgetRank * 2);
  for (let m = 0; m < moteCount; m++) {
    const phase = (t * (0.09 + (m % 3) * 0.025) + ((m * 37) % 100) / 100) % 1;
    const xSpread = ((m * 53) % 100) / 100 - 0.5;
    const mx = xSpread * s * 0.72 + Math.sin(t * 0.7 + m * 1.9) * s * 0.02;
    const my = s * (0.44 - phase * 0.88);
    const fade = Math.sin(phase * Math.PI);
    const mr = s * (0.004 + (m % 2) * 0.0022);
    dot(c, mx, my, mr, rgba(m % 3 === 0 ? CODEX_ASTRO_MOON : hi, fade * (0.45 + pulseEnv * 0.3)));
  }

  c.restore();
}

/**
 * Codex Resonance Pulse (replaces strobe flash, camera shake & cartoon speed lines):
 * expanding concentric astrolabe rings and the splitting rotated diamond seal from the loader.
 */
function drawResonancePulse(
  c: C,
  s: number,
  progress: number,
  palette: [string, string, string],
  rank: AbilityEmblemRank,
) {
  const [a, , hi] = palette;
  const k = Math.max(0, Math.min(1, progress));
  const eased = easeOutQuart(k);
  const env = Math.sin(k * Math.PI);

  c.save();
  c.globalCompositeOperation = "lighter";

  glowDot(c, 0, 0, s * (0.28 + eased * 0.28), a, env * 0.24);
  glowDot(c, 0, 0, s * (0.14 + eased * 0.14), CODEX_ASTRO_MOON, env * 0.22);

  ring(c, s * (0.12 + eased * 0.38), rgba(hi, env * 0.72), Math.max(0.8, (1 - k) * 2.2));

  const k2 = Math.max(0, Math.min(1, (k - 0.14) / 0.86));
  if (k2 > 0) {
    const e2 = easeOutCubic(k2);
    ring(
      c,
      s * (0.1 + e2 * 0.34),
      rgba(CODEX_ASTRO_PRIMARY, Math.sin(k2 * Math.PI) * 0.55),
      Math.max(0.7, (1 - k2) * 1.4),
      [s * 0.025, s * 0.02],
    );
  }

  const split = eased * s * 0.085;
  const sealR = s * (0.045 + rank * 0.005);
  const sealAlpha = env * 0.65;
  c.save();
  c.translate(-split, split);
  diamond(c, 0, 0, sealR, rgba(CODEX_ASTRO_MOON, sealAlpha), false, 1.3);
  c.restore();
  c.save();
  c.translate(split, -split);
  diamond(c, 0, 0, sealR, rgba(a, sealAlpha), false, 1.3);
  c.restore();

  c.save();
  c.rotate(eased * Math.PI * 0.5);
  diamond(c, 0, 0, s * (0.028 + (1 - eased) * 0.014), rgba(hi, env * 0.75), true);
  c.restore();

  c.restore();
}

/**
 * Calm, Codex-styled ability renderer: places each ability's canon elemental motif inside
 * the astral violet/moonlight astrolabe instrument from the Codex loading screen.
 */
export function AbilityFxCanvas({
  recipe,
  abilityKey,
  className = "",
  playing = true,
  fps,
  label,
  boosted,
  rank,
  impactActive,
  performanceMode,
}: {
  recipe?: FxRecipe | undefined;
  abilityKey?: string | undefined;
  className?: string;
  playing?: boolean;
  fps?: number | undefined;
  label?: string;
  boosted?: boolean | undefined;
  rank?: number | undefined;
  impactActive?: boolean | undefined;
  performanceMode?: boolean | undefined;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const ctx = useOptionalAbilityContext();

  const targetKey = recipe?.key ?? abilityKey ?? ctx?.abilityKey ?? "red_lightning";
  const ctxTrackedRank = ctx?.getActiveAbilityRank(targetKey);
  const resolvedRank: AbilityEmblemRank =
    parseAbilityRank(rank) ?? ctxTrackedRank ?? powerToRank(recipe?.power ?? 4);

  const effectivePerformanceMode = performanceMode ?? ctx?.performanceMode ?? false;
  const fxCaps = useMemo(
    () => resolvePerformanceFxCaps(resolvedRank, effectivePerformanceMode),
    [resolvedRank, effectivePerformanceMode],
  );

  const resolvedRecipe = useMemo(() => {
    const dynamic = abilityFxRecipe(targetKey, resolvedRank);
    if (!recipe) return dynamic;
    if (recipe.key === targetKey && recipe.power !== dynamic.power) {
      return { ...dynamic, power: recipe.power };
    }
    return dynamic;
  }, [targetKey, resolvedRank, recipe]);

  const effectiveAmplified = (boosted ?? ctx?.boosted ?? false) && !effectivePerformanceMode;
  const requestedFps = fps ?? ctx?.fps ?? 24;
  const effectiveFps = Math.min(requestedFps, fxCaps.maxFps);
  const selectedEntityId = ctx?.selectedEntityId ?? null;

  const isPulsing = Boolean(
    impactActive ||
    (ctx?.abilityImpact?.active && ctx.abilityImpact.abilityKey === resolvedRecipe.key),
  );
  const impactId = ctx?.abilityImpact?.id ?? 0;

  const pulseStartRef = useRef<number | null>(null);
  const clockStartRef = useRef<number | null>(null);
  useEffect(() => {
    if (isPulsing) {
      pulseStartRef.current = performance.now();
    } else {
      pulseStartRef.current = null;
    }
  }, [isPulsing, impactId]);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const c = cv.getContext("2d");
    if (!c) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const rnd = seeded(resolvedRecipe.variant + resolvedRecipe.key.length * 31);
    let raf = 0;
    let last = -1;
    clockStartRef.current ??= performance.now();
    const start = clockStartRef.current;
    let visible = true;
    let cssW = cv.clientWidth;
    let cssH = cv.clientHeight;
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            cssW = cv.clientWidth;
            cssH = cv.clientHeight;
          })
        : null;
    ro?.observe(cv);
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([e]) => {
              const was = visible;
              visible = !!e?.isIntersecting;
              if (visible && !was && (playing || last === -1) && !document.hidden && !raf)
                raf = requestAnimationFrame(draw);
            },
            { rootMargin: "140px" },
          )
        : null;
    io?.observe(cv);

    const draw = (now: number) => {
      if (!visible || document.hidden) {
        raf = 0;
        return;
      }
      const dprCap = playing ? fxCaps.maxDpr : Math.min(fxCaps.maxDpr, 1.5);
      const dpr = Math.min(dprCap, window.devicePixelRatio || 1);
      const w = ro ? cssW : cv.clientWidth;
      const h = ro ? cssH : cv.clientHeight;
      if (w === 0 || h === 0) {
        raf = 0;
        if (playing && !reduce) raf = requestAnimationFrame(draw);
        return;
      }
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }

      const pace = effectiveAmplified ? 1.05 : 0.85;
      const frame = Math.floor(((now - start) / 1000) * effectiveFps * pace);
      if (frame !== last || (!playing && last === -1) || (reduce && last === -1) || isPulsing) {
        last = frame;
        const t =
          ((reduce || !playing ? (2.6 * resolvedRecipe.tempo) / 1.4 : frame / effectiveFps) /
            Math.max(0.85, resolvedRecipe.tempo)) *
          (effectiveAmplified ? 1.3 : 1.0);

        let pulseProgress = 0;
        if (isPulsing) {
          if (reduce || !playing) {
            pulseProgress = 0.4;
          } else {
            const elapsed = Math.max(0, now - (pulseStartRef.current ?? now));
            pulseProgress = Math.min(1, elapsed / PULSE_ANIM_MS);
          }
        }
        const pulseEnv = isPulsing ? Math.sin(pulseProgress * Math.PI) : 0;

        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.clearRect(0, 0, w, h);

        const s = Math.min(w, h);
        const veil = c.createRadialGradient(
          w / 2,
          h * 0.47,
          s * 0.04,
          w / 2,
          h * 0.5,
          Math.max(w, h) * 0.72,
        );
        veil.addColorStop(0, CODEX_VOID_INNER);
        veil.addColorStop(0.62, "#0d0f18");
        veil.addColorStop(1, CODEX_VOID_OUTER);
        c.fillStyle = veil;
        c.fillRect(0, 0, w, h);

        c.save();
        c.translate(w / 2, h / 2);

        const pool = c.createRadialGradient(0, 0, 0, 0, 0, s * 0.46);
        pool.addColorStop(
          0,
          rgba(resolvedRecipe.palette[0], (effectiveAmplified ? 0.24 : 0.14) + pulseEnv * 0.12),
        );
        pool.addColorStop(
          0.55,
          rgba(resolvedRecipe.palette[1], (effectiveAmplified ? 0.14 : 0.08) + pulseEnv * 0.06),
        );
        pool.addColorStop(1, "transparent");
        c.fillStyle = pool;
        c.fillRect(-w, -h, w * 2, h * 2);

        drawVeilRays(
          c,
          s,
          t,
          resolvedRecipe.palette[0],
          CODEX_ASTRO_MOON,
          (effectiveAmplified ? 1.25 : 0.85) + pulseEnv * 0.9,
          effectivePerformanceMode,
        );

        const painter = ALL_PAINT[resolvedRecipe.motif];
        const effectivePower = Math.min(
          fxCaps.maxPower,
          Math.max(1, resolvedRecipe.power - 1 + (effectiveAmplified ? 1 : 0)),
        );
        const pf: PF = {
          c,
          t,
          p: effectivePower,
          s: s * 0.82,
          r: resolvedRecipe,
          rnd,
          v: resolvedRecipe.variant,
          step: Math.floor(t * (effectivePerformanceMode ? 5 : 7)),
          rank: resolvedRank,
          complexityRank: fxCaps.complexityRank,
          performanceMode: effectivePerformanceMode,
          impact: pulseProgress * 0.45,
        };
        const guardian = resolvedRecipe.key.endsWith("_guardian");
        c.save();
        c.globalAlpha = effectiveAmplified ? 0.92 : 0.82;
        if (guardian) guardianAura(pf, true);
        if (painter) {
          painter(pf);
          c.globalCompositeOperation = "source-over";
        }
        if (guardian) guardianAura(pf, false);
        c.restore();

        drawAstrolabeFrame(
          c,
          s,
          t,
          resolvedRecipe,
          effectiveAmplified,
          resolvedRank,
          fxCaps.complexityRank,
          pulseEnv,
        );

        if (isPulsing && pulseProgress > 0 && pulseProgress < 1) {
          drawResonancePulse(c, s, pulseProgress, resolvedRecipe.palette, resolvedRank);
        }

        c.globalCompositeOperation = "source-over";
        c.restore();
        c.globalAlpha = 1;
      }

      if (playing && !reduce && !document.hidden) raf = requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (visible && playing && !reduce && !raf) {
        raf = requestAnimationFrame(draw);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    if (!document.hidden) raf = requestAnimationFrame(draw);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      cancelAnimationFrame(raf);
      io?.disconnect();
      ro?.disconnect();
    };
  }, [
    resolvedRecipe,
    playing,
    effectiveFps,
    effectiveAmplified,
    resolvedRank,
    fxCaps,
    effectivePerformanceMode,
    isPulsing,
    selectedEntityId,
  ]);

  return (
    <canvas
      ref={ref}
      data-motif={resolvedRecipe.motif}
      data-variant={resolvedRecipe.variant}
      data-ability-key={resolvedRecipe.key}
      data-ability-rank={resolvedRank}
      data-fx-complexity-rank={fxCaps.complexityRank}
      data-performance-mode={effectivePerformanceMode ? "on" : "off"}
      data-ability-impact={isPulsing ? "active" : "idle"}
      data-ability-character={selectedEntityId ?? undefined}
      style={{ width: "100%", height: "100%" }}
      role="img"
      aria-label={label ?? `${resolvedRecipe.key} animation`}
      className={`absolute inset-0 block h-full w-full ${className}`}
    />
  );
}
