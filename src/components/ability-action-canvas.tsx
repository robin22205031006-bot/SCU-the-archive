import { useEffect, useMemo, useRef } from "react";
import { abilityFxRecipe, type FxRecipe } from "@/lib/ability-fx";
import { parseAbilityRank, type AbilityEmblemRank } from "@/lib/ability-rank";
import { resolvePerformanceFxCaps, useOptionalAbilityContext } from "@/context/AbilityContext";
import {
  TARGET_X,
  actionStyle,
  choreography,
  totalDuration,
  weaponFor,
  type Cam,
  type FightStyleId,
  type Gender,
  type Seg,
} from "@/lib/ability-action";
import { glowDot, quadruped, rgba, type PF, type Species } from "@/components/fx-painters";
import { ALL_PAINT, arcCycle, groundBurst, inkOf, paintedArc, streak } from "@/components/fx-brush";
import { POSES, drawFighter, type P } from "@/components/fighter-rig";
import { characterCombat, type CombatBackdrop, type CombatSceneId } from "@/lib/character-combat";
import { characterCombatFx } from "@/components/character-combat-fx";
import { combatVfx, paintBackdrop, type SceneBackdrop } from "@/components/combat-vfx";
import waterCourtyard from "@/assets/combat-water-courtyard.jpg";
import shadowRooftop from "@/assets/combat-shadow-rooftop.jpg";

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const fr = (x: number) => x - Math.floor(x);
const clamp = (x: number) => Math.max(0, Math.min(1, x));
/** Snappy anime timing: fast attack into the pose, then settle. */
const ease = (x: number) => {
  const k = clamp(x);
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

interface State {
  pose: P;
  x: number;
  y: number;
  roll: number;
  ly: number;
  seg: Seg;
  k: number;
  i: number;
}
function stateAt(segs: Seg[], t: number): State {
  const first = segs[0];
  if (!first) throw new Error("Combat sequence needs at least one beat");
  const tot = totalDuration(segs);
  let tt = ((t % tot) + tot) % tot;
  let prev = segs[segs.length - 1] ?? first;
  for (let i = 0; i < segs.length; i++) {
    const sg = segs[i];
    if (!sg) continue;
    const span = sg.d + (sg.hold ?? 0);
    if (tt <= span || i === segs.length - 1) {
      const raw = Math.min(1, tt / sg.d),
        k = ease(raw),
        a = POSES[prev.pose],
        b = POSES[sg.pose];
      return {
        pose: a.map((v, j) => lerp(v, b[j] ?? v, k)),
        x: lerp(prev.x, sg.x, k),
        y: lerp(prev.y ?? 0, sg.y ?? 0, Math.sin(raw * Math.PI) * 0.5 + k * 0.5),
        roll: lerp(prev.roll ?? 0, sg.roll ?? 0, k),
        ly: lerp(prev.launch ?? 0, sg.launch ?? 0, k),
        seg: sg,
        k: raw,
        i,
      };
    }
    tt -= span;
    prev = sg;
  }
  return { pose: POSES.stand, x: -0.3, y: 0, roll: 0, ly: 0, seg: first, k: 0, i: 0 };
}

function paintAt(
  c: C,
  r: FxRecipe,
  t: number,
  x: number,
  gy: number,
  S: number,
  scale: number,
  alpha: number,
  rnd: (i: number) => number,
  rank?: AbilityEmblemRank,
  impact?: number,
  complexityRank?: AbilityEmblemRank,
  performanceMode?: boolean,
) {
  const painter = ALL_PAINT[r.motif];
  if (alpha <= 0 || !painter) return;
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, gy - S * 0.3 * scale);
  c.scale(scale, scale);
  painter({
    c,
    t,
    s: S,
    r,
    v: r.variant,
    p: performanceMode ? Math.min(5, r.power) : r.power,
    rnd,
    step: Math.floor(t * (performanceMode ? 6 : 8)),
    ...(rank ? { rank } : {}),
    ...(complexityRank ? { complexityRank } : {}),
    ...(performanceMode ? { performanceMode } : {}),
    ...(impact !== undefined ? { impact } : {}),
  } as PF);
  c.restore();
  c.globalCompositeOperation = "source-over";
  c.globalAlpha = 1;
}

/** Camera framing per beat: zoom, vertical bias and dutch tilt (radians). */
const CAM: Record<Cam, { z: number; dy: number; tilt: number; yaw?: number; pitch?: number }> = {
  wide: { z: 1, dy: 0, tilt: 0 },
  close: { z: 1.45, dy: -0.08, tilt: 0 },
  punch: { z: 1.7, dy: -0.1, tilt: 0.05 },
  track: { z: 1.25, dy: -0.04, tilt: -0.03 },
  low: { z: 1.35, dy: 0.04, tilt: 0.07 },
  air: { z: 1.3, dy: -0.22, tilt: -0.06 },
  orbit: { z: 1.2, dy: -0.03, tilt: 0, yaw: 1 },
  overhead: { z: 1.15, dy: 0.05, tilt: 0, pitch: 0.62 },
  rush: { z: 1.9, dy: -0.08, tilt: -0.04 },
  dutch: { z: 1.4, dy: -0.06, tilt: 0.18 },
};
function camOf(sg: Seg): Cam {
  if (sg.cam) return sg.cam;
  const f = sg.fx ?? [];
  return f.includes("impact")
    ? "punch"
    : f.includes("trail")
      ? "track"
      : f.includes("charge")
        ? "close"
        : f.includes("beam") || f.includes("wave") || f.includes("aura")
          ? "wide"
          : "wide";
}

const SPECIES: Record<string, Species> = {
  tiger: "tiger",
  lion: "lion",
  wolf: "wolf",
  hyena: "hyena",
  dragon: "lion",
  snakes: "wolf",
};

export function AbilityActionCanvas({
  name,
  gender,
  style = "auto",
  speed = 1,
  playing = true,
  onPhase,
  caption,
  sceneId,
  backdrop = "rooftop",
  frame,
  rank,
  impactActive,
  performanceMode,
}: {
  name: string;
  gender: Gender;
  style?: FightStyleId;
  speed?: number;
  playing?: boolean;
  onPhase?: (label: string, i: number, n: number) => void;
  caption?: string | undefined;
  sceneId?: CombatSceneId | undefined;
  backdrop?: CombatBackdrop;
  frame?: number | undefined;
  rank?: number | undefined;
  impactActive?: boolean | undefined;
  performanceMode?: boolean | undefined;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const ctx = useOptionalAbilityContext();
  const baseRecipe = abilityFxRecipe(name);
  const ctxTrackedRank = ctx?.getActiveAbilityRank(baseRecipe.key);
  const resolvedRank: AbilityEmblemRank | undefined = parseAbilityRank(rank) ?? ctxTrackedRank;
  const effectivePerformanceMode = performanceMode ?? ctx?.performanceMode ?? false;
  const fxCaps = useMemo(
    () => resolvePerformanceFxCaps(resolvedRank ?? 3, effectivePerformanceMode),
    [resolvedRank, effectivePerformanceMode],
  );
  const selectedEntityId = ctx?.selectedEntityId ?? null;
  const isImpacting = Boolean(
    impactActive || (ctx?.abilityImpact?.active && ctx.abilityImpact.abilityKey === baseRecipe.key),
  );
  const phaseRef = useRef(onPhase);
  phaseRef.current = onPhase;
  const pausedAt = useRef(0);
  useEffect(() => {
    const cv = ref.current;
    const c = cv?.getContext("2d");
    if (!cv || !c) return;
    const scene = characterCombat(sceneId);
    const r = abilityFxRecipe(name, resolvedRank),
      rkNum = resolvedRank ?? Math.max(1, Math.min(5, Math.round((r.power / 8) * 5))),
      rankScale = 0.72 + rkNum * 0.08,
      segs = scene?.beats ?? choreography(name, gender, style),
      ink = inkOf(r.palette),
      weapon = scene?.weapon ?? weaponFor(name, gender),
      aStyle = actionStyle(name);
    const bd = scene?.backdrop ?? backdrop,
      painted = bd !== "water" && bd !== "rooftop" ? (bd as SceneBackdrop) : null;
    const tint: [string, string, string] = scene?.tint ?? [
      r.palette[0],
      r.palette[2] ?? r.palette[0],
      "#ffffff",
    ];
    const image = new Image();
    image.src = bd === "water" ? waterCourtyard : shadowRooftop;
    if (frame !== undefined) pausedAt.current = frame / 24;
    const species = SPECIES[r.key] ?? (aStyle === "beastPounce" ? "tiger" : null);
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const seed = (i: number) => {
      const x = Math.sin(i * 12.9898 + r.key.length * 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
    let raf = 0,
      lastLabel = "",
      lastFrame = performance.now();
    const cam = { z: 1, x: 0, y: 0, tilt: 0, yaw: 0, pitch: 0 };
    const start = performance.now() - (pausedAt.current * 1000) / speed;
    const draw = (now: number) => {
      const dpr = Math.min(fxCaps.maxDpr, window.devicePixelRatio || 1),
        W = cv.clientWidth,
        Hh = cv.clientHeight;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(Hh * dpr)) {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(Hh * dpr);
      }
      const t = reduce ? 2.2 : playing ? ((now - start) / 1000) * speed : pausedAt.current;
      if (playing && !reduce) pausedAt.current = t;
      const S = Math.min(Hh, W * 0.7),
        gy = Hh * 0.8,
        X = (fx: number) => W / 2 + fx * W;
      const st0 = stateAt(segs, t);
      const stopped = (st0.seg.fx ?? []).includes("impact") && st0.k * st0.seg.d < 0.07;
      const st = stopped ? { ...st0, k: Math.min(st0.k, 0.02) } : st0,
        fxs = st.seg.fx ?? [],
        prevSt = stateAt(segs, t - 0.04),
        vel = ((st.x - prevSt.x) * W) / 0.04;
      if (st.seg.label !== lastLabel) {
        lastLabel = st.seg.label;
        phaseRef.current?.(st.seg.label, st.i, segs.length);
      }
      const impact = fxs.includes("impact") ? 1 - st.k : 0;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const bg = c.createLinearGradient(0, 0, 0, Hh);
      bg.addColorStop(0, "#1b1c22");
      bg.addColorStop(1, "#2a2a31");
      c.fillStyle = bg;
      c.fillRect(0, 0, W, Hh);
      if (painted) paintBackdrop(c, painted, W, Hh, gy, (cam.x || W / 2) - W / 2, t);
      else if (image.complete && image.naturalWidth) {
        c.drawImage(image, 0, 0, W, Hh);
        c.fillStyle = "rgba(8,12,16,.16)";
        c.fillRect(0, 0, W, Hh);
      }
      const vig = c.createRadialGradient(W / 2, gy, 0, W / 2, gy, W * 0.7);
      vig.addColorStop(0, rgba(r.palette[0], 0.08));
      vig.addColorStop(1, "rgba(0,0,0,.45)");
      c.fillStyle = vig;
      c.fillRect(0, 0, W, Hh);
      // speed lines behind the action while dashing (halved in performanceMode)
      if (fxs.includes("trail") || (fxs.includes("impact") && st.k < 0.25)) {
        c.save();
        c.globalCompositeOperation = "lighter";
        c.strokeStyle = rgba(r.palette[0], 0.18);
        c.lineWidth = 1.5;
        const cxl = X(st.x),
          cyl = gy - S * 0.25;
        const rayCount = effectivePerformanceMode ? 12 : 26;
        for (let i = 0; i < rayCount; i++) {
          const a = seed(i + Math.floor(t * 20)) * TAU,
            r0 = S * (0.35 + seed(i + 3) * 0.2);
          c.beginPath();
          c.moveTo(cxl + Math.cos(a) * r0, cyl + Math.sin(a) * r0);
          c.lineTo(cxl + Math.cos(a) * W, cyl + Math.sin(a) * W);
          c.stroke();
        }
        c.restore();
      }
      // cinematic camera: ease towards the beat's framing, centred between fighter and target
      const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
      lastFrame = now;
      const cf = CAM[camOf(st.seg)],
        ease2 = reduce ? 1 : 1 - Math.exp(-9 * dt);
      const focusX =
        camOf(st.seg) === "wide"
          ? (X(st.x) + X(TARGET_X)) / 2
          : lerp(X(st.x), X(TARGET_X), camOf(st.seg) === "punch" ? 0.6 : 0.35);
      const focusY = gy - S * 0.25 - (st.y + st.ly) * Hh * 0.5 + cf.dy * Hh;
      cam.yaw += ((cf.yaw ?? 0) - cam.yaw) * ease2;
      cam.pitch += ((cf.pitch ?? 0) - cam.pitch) * ease2;
      cam.z += (cf.z * (stopped ? 1.08 : 1) - cam.z) * ease2;
      cam.x += (focusX - cam.x) * ease2;
      cam.y += (focusY - cam.y) * ease2;
      cam.tilt += (cf.tilt - cam.tilt) * ease2;
      if (!cam.x) {
        cam.x = focusX;
        cam.y = focusY;
      }
      // fake 3D: orbit squashes and skews around the subject, overhead flattens depth
      const orb = Math.sin(t * 1.3) * cam.yaw;
      c.translate(W / 2, Hh / 2);
      c.rotate(cam.tilt + orb * 0.05);
      c.transform(1 - Math.abs(orb) * 0.22, orb * 0.06, orb * 0.12, 1 - cam.pitch * 0.3, 0, 0);
      c.scale(cam.z, cam.z);
      c.translate(
        -Math.max(W / 2 / cam.z, Math.min(W - W / 2 / cam.z, cam.x)),
        -Math.min(Hh - Hh / 2 / cam.z + Hh * 0.05, cam.y),
      );
      if (impact > 0.5)
        c.translate(
          (seed(Math.floor(t * 30)) - 0.5) *
            S *
            (gender === "male" ? 0.03 : 0.015) *
            impact *
            rankScale,
          (seed(Math.floor(t * 30) + 7) - 0.5) * S * 0.012 * impact * rankScale,
        );
      c.fillStyle = "rgba(0,0,0,.12)";
      c.fillRect(-W, gy, W * 3, Hh);
      const tx = X(TARGET_X),
        face = st.x > TARGET_X ? -1 : 1,
        fxPos = X(st.x),
        fy = gy - st.y * Hh;
      characterCombatFx(c, fxs, fxPos, fy, gy, tx, S, st.k, t, false);
      const vctx = (h: {
        hand: { x: number; y: number };
        tip: { x: number; y: number };
        centre: { x: number; y: number };
      }) => ({ ...h, x: fxPos, ground: gy, target: tx, s: S, k: st.k, t, tint, face });
      combatVfx(
        c,
        fxs,
        vctx({
          hand: { x: fxPos, y: fy - S * 0.2 },
          tip: { x: fxPos, y: fy - S * 0.2 },
          centre: { x: fxPos, y: fy - S * 0.2 },
        }),
        false,
      );
      // ground shadow
      c.fillStyle = "rgba(0,0,0,.35)";
      c.beginPath();
      c.ellipse(fxPos, gy, S * 0.08 * (1 - st.y), S * 0.015, 0, 0, TAU);
      c.fill();
      if (fxs.includes("aura"))
        paintAt(
          c,
          r,
          t,
          fxPos,
          gy,
          S,
          0.72 * rankScale,
          0.85 * Math.sin(Math.min(1, st.k * 1.2 + 0.2) * Math.PI) + 0.15,
          seed,
          resolvedRank,
          isImpacting ? 1 : 0,
        );
      if (fxs.includes("charge")) {
        paintAt(c, r, t, fxPos, gy, S, 0.38 * rankScale, st.k * 0.72, seed, resolvedRank);
        c.globalCompositeOperation = "lighter";
        const chargeMotes = 18 + rkNum * 6;
        for (let i = 0; i < chargeMotes; i++) {
          const q = fr(t * 1.6 + seed(i)),
            ang = seed(i + 40) * TAU;
          glowDot(
            c,
            fxPos + Math.cos(ang) * (1 - q) * S * 0.35,
            fy - S * 0.2 + Math.sin(ang) * (1 - q) * S * 0.28,
            S * (0.008 + rkNum * 0.0015),
            i % 2 ? r.palette[0] : r.palette[2],
            q,
          );
        }
        c.globalCompositeOperation = "source-over";
      }
      // opponent (armoured, recoils on impact)
      const kb = fxs.includes("impact") ? Math.sin(st.k * Math.PI) : 0;
      c.fillStyle = "rgba(0,0,0,.3)";
      c.beginPath();
      c.ellipse(tx, gy, S * 0.08 * (1 - st.ly), S * 0.014, 0, 0, TAU);
      c.fill();
      const defending = fxs.includes("trail") || fxs.includes("slash");
      const opponentPose = POSES.guard.map((v, i) =>
        lerp(v, [-45, -35, 45, 55, 35, -65, 30, -80, 45][i] ?? v, kb),
      );
      drawFighter(
        c,
        S,
        tx + kb * S * 0.09 - (defending ? S * 0.015 * Math.sin(st.k * Math.PI) : 0),
        gy - st.ly * Hh,
        -1,
        opponentPose,
        { body: "#777983", back: "#393b44", rim: "#bfc3ce", gender: "male", weapon: "none" },
        t,
        kb * S,
      );
      // afterimages + speed streak
      if (fxs.includes("trail")) {
        const pts: { x: number; y: number }[] = [];
        for (let i = 6; i >= 1; i--) {
          const s2 = stateAt(segs, t - i * 0.035);
          c.globalAlpha = 0.22 * (1 - i / 7);
          const hp = drawFighter(
            c,
            S,
            X(s2.x),
            gy - s2.y * Hh,
            s2.x > TARGET_X ? -1 : 1,
            s2.pose,
            { body: r.palette[0], back: r.palette[0], rim: r.palette[0], gender, weapon },
            t,
          );
          pts.push(hp.centre);
        }
        c.globalAlpha = 1;
        const a = pts[0],
          b = pts[pts.length - 1];
        if (a && b && Math.abs(b.x - a.x) > 4)
          streak(
            c,
            b.x,
            b.y,
            Math.abs(b.x - a.x) + S * 0.1,
            S * 0.05,
            Math.sign(b.x - a.x),
            ink,
            t,
          );
      }
      const isBeast = species && st.i >= segs.findIndex((s) => s.label === "Pounce");
      let me: {
        hand: { x: number; y: number };
        tip: { x: number; y: number };
        centre: { x: number; y: number };
      };
      if (isBeast && species) {
        c.shadowColor = r.palette[0];
        c.shadowBlur = 12;
        c.save();
        c.translate(fxPos, fy);
        c.scale(face, 1);
        quadruped(
          c,
          species,
          0,
          0,
          S * 0.32,
          t * 9,
          fxs.includes("impact") ? 1 : 0,
          "#141219",
          r.palette[0],
          r.palette[2],
          r.palette[0],
        );
        c.restore();
        c.shadowBlur = 0;
        me = {
          hand: { x: fxPos + face * S * 0.15, y: fy - S * 0.12 },
          tip: { x: fxPos + face * S * 0.18, y: fy - S * 0.12 },
          centre: { x: fxPos, y: fy - S * 0.1 },
        };
      } else {
        c.save();
        c.translate(fxPos, fy - S * 0.2);
        c.rotate(st.roll);
        c.translate(-fxPos, -fy + S * 0.2);
        me = drawFighter(
          c,
          S,
          fxPos,
          fy,
          face,
          st.pose,
          {
            body: "#a3a6b0",
            back: "#454853",
            rim: scene?.rim ?? (scene?.character === "Valeria" ? "#86e9df" : r.palette[0]),
            gender,
            weapon,
            ...(scene?.heavy ? { heavy: true } : {}),
          },
          t,
          vel,
        );
        c.restore();
      }
      characterCombatFx(c, fxs, fxPos, fy, gy, tx, S, st.k, t, true);
      combatVfx(c, fxs, vctx(me), true);
      if (fxs.includes("slash")) {
        const R = S * (weapon === "spear" ? 0.26 : 0.22);
        c.save();
        c.translate(me.centre.x, me.centre.y);
        c.scale(face, 1);
        paintedArc(
          c,
          0,
          0,
          R,
          -2.2 + (st.i % 2) * 0.5,
          st.i % 2 ? -2.9 : 2.9,
          S * 0.07,
          ink,
          ease(st.k * 1.6),
          clamp((st.k - 0.55) * 2.2),
          st.i + 1,
        );
        c.restore();
      }
      if (fxs.includes("projectile")) {
        const k = ease(st.k),
          px = lerp(me.hand.x, tx, k),
          py = lerp(me.hand.y, gy - S * 0.22, k),
          dir = Math.sign(tx - me.hand.x) || 1;
        if (r.motif === "wind" || r.motif === "blade") {
          c.save();
          c.translate(px, py);
          c.scale(dir, 1);
          paintedArc(c, -S * 0.08, 0, S * 0.1, -1.3, 2.6, S * 0.04, ink, 1, 0);
          c.restore();
        } else streak(c, px, py, S * 0.25, S * 0.045, dir, ink, t);
        glowDot(c, px, py, S * 0.06, r.palette[2], 0.9);
      }
      if (fxs.includes("beam")) {
        const len = (tx - me.hand.x) * ease(st.k * 3);
        streak(
          c,
          me.hand.x + len,
          me.hand.y,
          Math.abs(len),
          S * (0.035 + 0.01 * Math.sin(t * 30)),
          Math.sign(len) || 1,
          ink,
          t,
        );
        glowDot(c, me.hand.x, me.hand.y, S * 0.08, r.palette[2]);
      }
      if (fxs.includes("wave")) {
        const wx = lerp(fxPos, tx, ease(st.k));
        groundBurst(c, wx, gy, S * 0.7 * rankScale, fr(st.k * 3), ink);
        paintAt(
          c,
          r,
          t,
          wx,
          gy,
          S,
          0.35 * rankScale,
          0.7,
          seed,
          resolvedRank,
          undefined,
          fxCaps.complexityRank,
          effectivePerformanceMode,
        );
      }
      if (fxs.includes("impact") || isImpacting) {
        if (!scene && fxs.includes("impact"))
          paintAt(
            c,
            r,
            t,
            tx,
            gy,
            S,
            (gender === "male" ? 0.58 : 0.48) * rankScale,
            Math.sin(Math.min(1, st.k * 1.3) * Math.PI),
            seed,
            resolvedRank,
            impact,
            fxCaps.complexityRank,
            effectivePerformanceMode,
          );
        if (fxs.includes("impact")) {
          groundBurst(c, tx, gy, S * (gender === "male" ? 1 : 0.75) * rankScale, st.k, ink);
          c.save();
          c.translate(tx, gy - S * 0.2);
          arcCycle(c, st.k, 0, 0, S * 0.16 * rankScale, -2.4, 4.4, S * 0.05, ink, 11);
          c.restore();
        }
        if ((fxs.includes("impact") && st.k < 0.25) || isImpacting) {
          const hitAlpha = isImpacting ? 0.65 : (1 - st.k * 4) * 0.9;
          c.globalCompositeOperation = "lighter";
          glowDot(
            c,
            tx,
            gy - S * 0.2,
            S * (0.42 * rankScale),
            r.palette[2],
            Math.max(0.15, hitAlpha),
          );
          c.strokeStyle = rgba(r.palette[0], Math.max(0.25, hitAlpha));
          c.lineWidth = 2.5;
          c.beginPath();
          c.arc(tx, gy - S * 0.2, S * (0.2 + (isImpacting ? 0.12 : st.k * 0.5)), 0, TAU);
          c.stroke();
          c.globalCompositeOperation = "source-over";
        }
      }
      // impact frame: one-frame inverted flash, then letterbox bars
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (stopped && !reduce) {
        c.globalCompositeOperation = "difference";
        c.fillStyle = "rgba(255,255,255,.85)";
        c.fillRect(0, 0, W, Hh);
        c.globalCompositeOperation = "source-over";
      }
      const bar = (Hh * 0.06 * (cam.z - 1)) / 0.7;
      if (bar > 0.5) {
        c.fillStyle = "#000";
        c.fillRect(0, 0, W, bar);
        c.fillRect(0, Hh - bar, W, bar);
      }
      if (caption) {
        c.font = `600 ${Math.max(11, S * 0.03)}px system-ui`;
        c.fillStyle = "rgba(255,255,255,.75)";
        c.textAlign = "right";
        c.fillText(caption, W - 14, Hh - 14);
        c.textAlign = "left";
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      if (playing && !reduce && !document.hidden) raf = requestAnimationFrame(draw);
    };
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (playing && !reduce && !raf) {
        raf = requestAnimationFrame(draw);
      }
    };
    image.onload = () => {
      if (!playing || reduce) raf = requestAnimationFrame(draw);
    };
    document.addEventListener("visibilitychange", onVisibility);
    if (!document.hidden) raf = requestAnimationFrame(draw);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      image.onload = null;
      cancelAnimationFrame(raf);
    };
  }, [
    name,
    gender,
    style,
    speed,
    playing,
    caption,
    sceneId,
    backdrop,
    frame,
    resolvedRank,
    fxCaps,
    effectivePerformanceMode,
    isImpacting,
    selectedEntityId,
  ]);
  useEffect(() => {
    pausedAt.current = 0;
  }, [name, gender, style, sceneId]);
  return (
    <canvas
      ref={ref}
      data-ability-rank={resolvedRank}
      data-fx-complexity-rank={fxCaps.complexityRank}
      data-performance-mode={effectivePerformanceMode ? "on" : "off"}
      data-ability-impact={isImpacting ? "active" : "idle"}
      data-ability-character={selectedEntityId ?? undefined}
      role="img"
      aria-label={`${gender} fighter using ${name}`}
      className="block h-full w-full"
    />
  );
}
