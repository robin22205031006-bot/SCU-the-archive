/**
 * Multi-discipline WebGL particle burst & ambient drift engine extending the dossier
 * ability FX beyond Elizah's viscous Blood Burst to Lightning, Nature, Wind, Flame, and Aether.
 *
 * - Single pre-allocated VBO (zero per-frame GC churn)
 * - Auto-pauses off-screen and on hidden tabs
 * - Honors reducedMotion and never calls WEBGL_lose_context in cleanup
 */

import { hexToRgb01 } from "./dossier-theme";

export type AbilityBurstDiscipline = "lightning" | "nature" | "wind" | "flame" | "aether";

export interface AbilityBurstOptions {
  discipline: AbilityBurstDiscipline;
  primary: string;
  secondary: string;
  glow: string;
  reducedMotion?: boolean;
  ambient?: boolean;
  fpsCap?: number;
}

export interface AbilityBurstController {
  isWebGL: boolean;
  triggerBurst: (normX?: number, normY?: number, count?: number) => void;
  setDiscipline: (discipline: AbilityBurstDiscipline) => void;
  setColors: (primary: string, secondary: string, glow: string) => void;
  setReducedMotion: (reduced: boolean) => void;
  resize: () => void;
  destroy: () => void;
}

export const ABILITY_BURST_MAX_PARTICLES = 220;
/** Stride in floats: originX, originY, velX, velY, birthTime, life, size, seed (8 floats). */
export const ABILITY_BURST_STRIDE = 8;

const DISCIPLINE_ID: Record<AbilityBurstDiscipline, number> = {
  lightning: 0,
  nature: 1,
  wind: 2,
  flame: 3,
  aether: 4,
};

export interface AbilityBurstSeed {
  discipline: AbilityBurstDiscipline;
  count: number;
  originX: number;
  originY: number;
  birthTime: number;
  rng?: () => number;
  power?: number;
}

/**
 * Pure helper generating GPU vertex attributes tailored to each ability's physics.
 * Exported for deterministic unit testing and shared by WebGL buffer uploads.
 */
export function generateAbilityBurstAttributes(seed: AbilityBurstSeed): Float32Array {
  const count = Math.max(1, Math.min(ABILITY_BURST_MAX_PARTICLES, Math.floor(seed.count)));
  const out = new Float32Array(count * ABILITY_BURST_STRIDE);
  const rand = seed.rng ?? Math.random;
  const ox = Math.max(0.02, Math.min(0.98, seed.originX));
  const oy = Math.max(0.02, Math.min(0.98, seed.originY));
  const power = Math.max(0.35, Math.min(1.8, seed.power ?? 1));

  for (let i = 0; i < count; i++) {
    const base = i * ABILITY_BURST_STRIDE;
    let px = ox;
    let py = oy;
    let vx = 0;
    let vy = 0;
    let life = 1.4;
    let size = 10;

    switch (seed.discipline) {
      case "lightning": {
        // Jagged radial spark snap with fast crisp decay
        const angle = rand() * Math.PI * 2;
        const speed = (0.34 + rand() * 0.56) * power;
        vx = Math.cos(angle) * speed;
        vy = Math.sin(angle) * speed;
        life = 0.28 + rand() * 0.36;
        size = 5 + rand() * 11;
        break;
      }
      case "nature": {
        // Soft botanical bloom & swaying leaves fanned outward across the frame
        const spread = (rand() - 0.5) * 0.34;
        px = Math.max(0.02, Math.min(0.98, ox + spread));
        py = Math.max(0.02, Math.min(0.98, oy + (rand() - 0.5) * 0.18));
        vx = (0.04 + rand() * 0.1) * (rand() < 0.72 ? 1 : -1) * power;
        vy = (0.03 + rand() * 0.08) * (rand() < 0.6 ? -1 : 1) * power;
        life = 2.4 + rand() * 2.2;
        size = 11 + rand() * 13;
        break;
      }
      case "wind": {
        // Brisk horizontal slipstream gusts with gentle lift
        px = Math.max(0.02, Math.min(0.98, ox + (rand() - 0.5) * 0.22));
        py = Math.max(0.02, Math.min(0.98, oy + (rand() - 0.5) * 0.26));
        vx = (0.32 + rand() * 0.42) * power;
        vy = (-0.09 + rand() * 0.12) * power;
        life = 0.9 + rand() * 0.9;
        size = 12 + rand() * 18;
        break;
      }
      case "flame": {
        // Buoyant thermal embers leaping upward in a warm plume
        px = Math.max(0.02, Math.min(0.98, ox + (rand() - 0.5) * 0.24));
        py = Math.max(0.02, Math.min(0.98, oy + (rand() - 0.5) * 0.12));
        vx = (rand() - 0.5) * 0.18 * power;
        vy = -(0.18 + rand() * 0.32) * power;
        life = 1.1 + rand() * 1.15;
        size = 7 + rand() * 13;
        break;
      }
      case "aether": {
        // Radiant orbital star-motes expanding in an astral ring
        const angle = (i / Math.max(1, count)) * Math.PI * 2 + (rand() - 0.5) * 0.3;
        const speed = (0.14 + rand() * 0.22) * power;
        vx = Math.cos(angle) * speed;
        vy = Math.sin(angle) * speed;
        life = 1.35 + rand() * 1.05;
        size = 8 + rand() * 14;
        break;
      }
    }

    out[base + 0] = px;
    out[base + 1] = py;
    out[base + 2] = vx;
    out[base + 3] = vy;
    out[base + 4] = seed.birthTime;
    out[base + 5] = life;
    out[base + 6] = size;
    out[base + 7] = rand();
  }
  return out;
}

const VERT_SRC = `
attribute vec2 a_origin;
attribute vec2 a_vel;
attribute float a_birth;
attribute float a_life;
attribute float a_size;
attribute float a_seed;

uniform float u_time;
uniform float u_dpr;
uniform vec2 u_res;
uniform float u_disc;

varying float v_age;
varying float v_seed;
varying vec2 v_velDir;

void main() {
  float elapsed = u_time - a_birth;
  float life = max(0.001, a_life);
  float age = elapsed / life;

  if (elapsed < 0.0 || age >= 1.0) {
    gl_Position = vec4(-2.0, -2.0, 0.0, 1.0);
    gl_PointSize = 0.0;
    v_age = 1.0;
    v_seed = a_seed;
    v_velDir = vec2(1.0, 0.0);
    return;
  }

  vec2 pos = a_origin;
  float aspect = u_res.y > 0.0 ? u_res.x / u_res.y : 1.0;

  if (u_disc < 0.5) {
    // Lightning: snapped high-velocity burst with subtle jitter step
    float travel = (1.0 - exp(-5.2 * elapsed)) / 5.2;
    float zig = sin(elapsed * 42.0 + a_seed * 31.4) * 0.012 * (1.0 - age);
    vec2 perp = normalize(vec2(-a_vel.y, a_vel.x) + vec2(0.0001));
    pos += vec2(a_vel.x / max(0.5, aspect), a_vel.y) * travel + perp * zig;
  } else if (u_disc < 1.5) {
    // Nature: gentle breeze sway and floating leaf arc
    float sway = sin(u_time * (1.4 + a_seed * 1.1) + a_seed * 25.0) * 0.032;
    float bob = cos(u_time * (0.9 + a_seed * 0.7) + a_seed * 18.0) * 0.018;
    pos += vec2(a_vel.x * elapsed * 0.55 + sway, a_vel.y * elapsed * 0.45 + bob);
  } else if (u_disc < 2.5) {
    // Wind: curved slipstream ribbon drift
    float travel = (1.0 - exp(-1.5 * elapsed)) / 1.5;
    float curl = sin(elapsed * 3.8 + a_seed * 14.0) * 0.028;
    pos += vec2(a_vel.x * travel, a_vel.y * travel + curl);
  } else if (u_disc < 3.5) {
    // Flame: rising buoyant embers with sinusoidal heat flicker
    float curl = sin(elapsed * (3.2 + a_seed * 2.5) + a_seed * 19.0) * 0.022 * age;
    pos += vec2(a_vel.x * elapsed * 0.7 + curl, a_vel.y * elapsed - 0.06 * elapsed * elapsed);
  } else {
    // Aether: graceful spiral expansion around origin
    float travel = (1.0 - exp(-1.9 * elapsed)) / 1.9;
    float spin = elapsed * (a_seed > 0.5 ? 0.9 : -0.9);
    float c = cos(spin);
    float s = sin(spin);
    vec2 rv = vec2(a_vel.x * c - a_vel.y * s, a_vel.x * s + a_vel.y * c);
    pos += vec2(rv.x / max(0.5, aspect), rv.y) * travel;
  }

  vec2 clip = pos * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);

  float env = smoothstep(0.0, 0.14, age) * (1.0 - smoothstep(0.62, 1.0, age));
  float sizeScale = u_disc < 0.5 ? mix(1.2, 0.35, age) : mix(0.65, 1.15, env);
  gl_PointSize = max(1.0, a_size * sizeScale * u_dpr);

  v_age = age;
  v_seed = a_seed;
  float len = length(a_vel);
  v_velDir = len > 0.0001 ? a_vel / len : vec2(1.0, 0.0);
}
`;

const FRAG_SRC = `
precision mediump float;

uniform vec3 u_primary;
uniform vec3 u_secondary;
uniform vec3 u_glow;
uniform float u_time;
uniform float u_disc;

varying float v_age;
varying float v_seed;
varying vec2 v_velDir;

void main() {
  if (v_age >= 1.0) discard;
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  float alpha = 0.0;
  vec3 col = u_primary;

  if (u_disc < 0.5) {
    // Lightning spark: elongated core streak along velocity
    float ang = atan(v_velDir.y, v_velDir.x);
    float c = cos(-ang);
    float s = sin(-ang);
    vec2 r = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c);
    float streak = length(vec2(r.x * 0.72, r.y * 3.1));
    float core = smoothstep(0.24, 0.0, streak);
    float halo = smoothstep(0.5, 0.0, d);
    col = mix(u_glow, u_secondary, core);
    float flicker = 0.72 + 0.28 * sin(u_time * 48.0 + v_seed * 40.0);
    alpha = (core * 0.95 + halo * 0.42) * flicker;
  } else if (u_disc < 1.5) {
    // Nature leaf / petal silhouette
    float ang = u_time * (v_seed > 0.5 ? 1.1 : -0.9) + v_seed * 6.2831;
    float c = cos(ang);
    float s = sin(ang);
    vec2 r = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c);
    float isPetal = step(0.62, v_seed);
    float leafShape = length(vec2(r.x * 1.15, r.y * 2.15 + abs(r.x) * 0.55));
    float petalShape = length(vec2(r.x * 1.65, r.y * 1.35)) - 0.04 * cos(atan(r.y, r.x) * 3.0);
    float shape = mix(leafShape, petalShape, isPetal);
    float mask = smoothstep(0.46, 0.22, shape);
    float vein = smoothstep(0.06, 0.0, abs(r.y)) * smoothstep(0.36, 0.0, abs(r.x));
    col = mix(mix(u_primary, u_glow, 0.35), u_secondary, isPetal * 0.75 + vein * 0.45);
    alpha = mask * 0.86;
  } else if (u_disc < 2.5) {
    // Wind slipstream wisp
    float ang = atan(v_velDir.y, v_velDir.x);
    float c = cos(-ang);
    float s = sin(-ang);
    vec2 r = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c);
    float ribbon = length(vec2(r.x * 0.68, r.y * 3.4));
    float mask = smoothstep(0.48, 0.08, ribbon);
    col = mix(u_primary, u_secondary, smoothstep(0.28, 0.0, ribbon));
    alpha = mask * 0.65;
  } else if (u_disc < 3.5) {
    // Flame ember core & warm halo
    float core = smoothstep(0.18, 0.0, d);
    float halo = smoothstep(0.5, 0.06, d);
    float flicker = 0.78 + 0.22 * sin(u_time * 18.0 + v_seed * 28.0);
    col = mix(mix(u_primary, u_glow, 0.55), u_secondary, core);
    alpha = (core * 0.92 + halo * 0.52) * flicker;
  } else {
    // Aether star-mote (4-point diamond flare + soft ring)
    float flare = smoothstep(0.26, 0.0, abs(uv.x) * 2.2 + abs(uv.y) * 0.65)
                + smoothstep(0.26, 0.0, abs(uv.y) * 2.2 + abs(uv.x) * 0.65);
    float ring = smoothstep(0.08, 0.0, abs(d - 0.28));
    col = mix(u_glow, u_secondary, clamp(flare * 0.8, 0.0, 1.0));
    alpha = clamp(flare * 0.72 + ring * 0.48 + smoothstep(0.48, 0.0, d) * 0.28, 0.0, 1.0);
  }

  float fade = smoothstep(0.0, 0.1, v_age) * (1.0 - smoothstep(0.55, 1.0, v_age));
  alpha *= fade;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

export function createAbilityBurstController(
  canvas: HTMLCanvasElement,
  options: AbilityBurstOptions,
): AbilityBurstController {
  let gl: WebGLRenderingContext | null = null;
  try {
    gl = (canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: false }) ||
      canvas.getContext("experimental-webgl", {
        alpha: true,
        antialias: true,
        premultipliedAlpha: false,
      })) as WebGLRenderingContext | null;
  } catch {
    gl = null;
  }

  const noop: AbilityBurstController = {
    isWebGL: false,
    triggerBurst: () => {},
    setDiscipline: () => {},
    setColors: () => {},
    setReducedMotion: () => {},
    resize: () => {},
    destroy: () => {},
  };
  if (!gl) return noop;

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  const program = gl.createProgram();
  if (!vs || !fs || !program) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    if (program) gl.deleteProgram(program);
    return noop;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return noop;
  }
  gl.useProgram(program);

  const pool = new Float32Array(ABILITY_BURST_MAX_PARTICLES * ABILITY_BURST_STRIDE);
  pool.fill(-10);
  let cursor = 0;

  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, pool, gl.DYNAMIC_DRAW);

  const strideBytes = ABILITY_BURST_STRIDE * 4;
  const bindAttr = (name: string, size: number, offsetFloats: number) => {
    const loc = gl!.getAttribLocation(program, name);
    if (loc < 0) return;
    gl!.enableVertexAttribArray(loc);
    gl!.vertexAttribPointer(loc, size, gl!.FLOAT, false, strideBytes, offsetFloats * 4);
  };
  bindAttr("a_origin", 2, 0);
  bindAttr("a_vel", 2, 2);
  bindAttr("a_birth", 1, 4);
  bindAttr("a_life", 1, 5);
  bindAttr("a_size", 1, 6);
  bindAttr("a_seed", 1, 7);

  const uTime = gl.getUniformLocation(program, "u_time");
  const uDpr = gl.getUniformLocation(program, "u_dpr");
  const uRes = gl.getUniformLocation(program, "u_res");
  const uDisc = gl.getUniformLocation(program, "u_disc");
  const uPrimary = gl.getUniformLocation(program, "u_primary");
  const uSecondary = gl.getUniformLocation(program, "u_secondary");
  const uGlow = gl.getUniformLocation(program, "u_glow");

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  let discipline = options.discipline;
  let primary = hexToRgb01(options.primary);
  let secondary = hexToRgb01(options.secondary);
  let glow = hexToRgb01(options.glow);
  let reducedMotion = Boolean(options.reducedMotion);
  const ambient = options.ambient !== false;
  const minFrameMs = options.fpsCap ? 1000 / Math.max(12, options.fpsCap) : 16;

  let startTime = performance.now();
  let lastDraw = 0;
  let lastAmbient = 0;
  let rafId = 0;
  let destroyed = false;
  let visible = true;
  let dirty = true;

  const resize = () => {
    if (destroyed || !gl) return;
    const isLightViewport =
      window.innerWidth < 768 ||
      (typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches);
    const dpr = Math.min(window.devicePixelRatio || 1, isLightViewport ? 1.2 : 1.5);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round((rect.width || window.innerWidth) * dpr));
    const h = Math.max(1, Math.round((rect.height || window.innerHeight) * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.uniform1f(uDpr, dpr);
    gl.uniform2f(uRes, w, h);
    dirty = true;
  };

  const uploadBurst = (normX: number, normY: number, count: number, nowSec: number, power = 1) => {
    const attrs = generateAbilityBurstAttributes({
      discipline,
      count,
      originX: normX,
      originY: normY,
      birthTime: nowSec,
      power,
    });
    const actualCount = attrs.length / ABILITY_BURST_STRIDE;
    for (let i = 0; i < actualCount; i++) {
      const dst = cursor * ABILITY_BURST_STRIDE;
      const src = i * ABILITY_BURST_STRIDE;
      pool.set(attrs.subarray(src, src + ABILITY_BURST_STRIDE), dst);
      cursor = (cursor + 1) % ABILITY_BURST_MAX_PARTICLES;
    }
    dirty = true;
  };

  const drawFrame = (nowMs: number) => {
    if (destroyed || !gl) return;
    const nowSec = (nowMs - startTime) * 0.001;

    if (ambient && !reducedMotion) {
      const cadenceMs =
        discipline === "nature"
          ? 900
          : discipline === "wind"
            ? 700
            : discipline === "lightning"
              ? 1450
              : 1050;
      if (nowMs - lastAmbient > cadenceMs) {
        lastAmbient = nowMs;
        const ox =
          discipline === "wind"
            ? 0.06
            : Math.random() < 0.5
              ? 0.08 + Math.random() * 0.14
              : 0.78 + Math.random() * 0.14;
        const oy =
          discipline === "flame"
            ? 0.78 + Math.random() * 0.16
            : discipline === "nature"
              ? 0.18 + Math.random() * 0.55
              : 0.2 + Math.random() * 0.6;
        const ambientCount = discipline === "nature" ? 6 : discipline === "lightning" ? 10 : 8;
        uploadBurst(ox, oy, ambientCount, nowSec, 0.72);
      }
    }

    gl.useProgram(program);
    gl.uniform1f(uTime, nowSec);
    gl.uniform1f(uDisc, DISCIPLINE_ID[discipline]);
    gl.uniform3f(uPrimary, primary[0], primary[1], primary[2]);
    gl.uniform3f(uSecondary, secondary[0], secondary[1], secondary[2]);
    gl.uniform3f(uGlow, glow[0], glow[1], glow[2]);

    if (dirty) {
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, pool);
      dirty = false;
    }

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, ABILITY_BURST_MAX_PARTICLES);
  };

  const tick = (nowMs: number) => {
    if (destroyed || reducedMotion || !visible || document.hidden) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(tick);
    if (nowMs - lastDraw < minFrameMs) return;
    lastDraw = nowMs;
    drawFrame(nowMs);
  };

  const ensureLoop = () => {
    if (destroyed || reducedMotion || !visible || document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      return;
    }
    if (!rafId) {
      lastDraw = 0;
      rafId = requestAnimationFrame(tick);
    }
  };

  const onVisibility = () => ensureLoop();
  document.addEventListener("visibilitychange", onVisibility);

  resize();
  if (ambient && !reducedMotion) {
    uploadBurst(0.24, 0.35, 16, 0, 0.85);
    uploadBurst(0.76, 0.45, 16, 0, 0.85);
  }
  drawFrame(startTime);
  ensureLoop();

  let io: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== "undefined") {
    io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        ensureLoop();
      },
      { threshold: 0.01 },
    );
    io.observe(canvas);
  }

  return {
    isWebGL: true,
    triggerBurst: (normX = 0.5, normY = 0.35, count = 44) => {
      if (destroyed) return;
      const nowMs = performance.now();
      const nowSec = (nowMs - startTime) * 0.001;
      uploadBurst(normX, normY, count, nowSec, 1.08);
      if (reducedMotion) {
        drawFrame(nowMs + 80);
      }
    },
    setDiscipline: (next) => {
      discipline = next;
      dirty = true;
      if (reducedMotion) drawFrame(performance.now());
    },
    setColors: (p, s, g) => {
      primary = hexToRgb01(p);
      secondary = hexToRgb01(s);
      glow = hexToRgb01(g);
      if (reducedMotion) drawFrame(performance.now());
    },
    setReducedMotion: (reduced) => {
      if (reducedMotion === reduced) return;
      reducedMotion = reduced;
      if (reduced && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        drawFrame(performance.now());
      } else if (!reduced && !rafId && !destroyed) {
        startTime = performance.now() - (lastDraw > 0 ? lastDraw - startTime : 0);
        rafId = requestAnimationFrame(tick);
      }
    },
    resize,
    destroy: () => {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibility);
      io?.disconnect();
      if (gl) {
        if (vbo) gl.deleteBuffer(vbo);
        gl.deleteProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      }
    },
  };
}
