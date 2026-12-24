/**
 * Custom WebGL point-sprite particle burst engine for Elizah's Blood Manipulation.
 * Renders viscous crimson droplets with radial splash impulses, heavy drag, gravity pull,
 * meniscus specular highlights, and organic feathered alpha edges.
 * - Pre-allocated single VBO (zero per-frame GC churn)
 * - Auto-pauses off-screen (IntersectionObserver) and on hidden tabs
 * - Honors reducedMotion and never calls WEBGL_lose_context in cleanup
 */

import { hexToRgb01 } from "./dossier-theme";

export interface BloodBurstOptions {
  primary: string;
  secondary: string;
  glow: string;
  reducedMotion?: boolean;
  /** Ambient heartbeat-synced micro-bursts along the outer border. Defaults to true. */
  ambient?: boolean;
  /** Optional FPS cap (defaults to 60 for smooth burst decay). */
  fpsCap?: number;
}

export interface BloodBurstController {
  isWebGL: boolean;
  triggerBurst: (normX?: number, normY?: number, count?: number) => void;
  setColors: (primary: string, secondary: string, glow: string) => void;
  setReducedMotion: (reduced: boolean) => void;
  resize: () => void;
  destroy: () => void;
}

export const BLOOD_BURST_MAX_PARTICLES = 240;
/** Stride in floats: originX, originY, velX, velY, birthTime, life, size, seed (8 floats). */
export const BLOOD_BURST_STRIDE = 8;

export interface BloodBurstParticleSeed {
  count: number;
  originX: number;
  originY: number;
  birthTime: number;
  /** Optional deterministic PRNG [0,1) for testing. */
  rng?: () => number;
  /** Scale multiplier for splash speed (defaults to 1). */
  power?: number;
}

/**
 * Pure helper generating GPU attributes for a viscous blood splash burst.
 * Exported for unit testing and shared by WebGL buffer uploads.
 */
export function generateBloodBurstAttributes(seed: BloodBurstParticleSeed): Float32Array {
  const count = Math.max(1, Math.min(BLOOD_BURST_MAX_PARTICLES, Math.floor(seed.count)));
  const out = new Float32Array(count * BLOOD_BURST_STRIDE);
  const rand = seed.rng ?? Math.random;
  const ox = Math.max(0.02, Math.min(0.98, seed.originX));
  const oy = Math.max(0.02, Math.min(0.98, seed.originY));
  const power = Math.max(0.35, Math.min(1.8, seed.power ?? 1));

  // Cluster droplets along biased arc lobes so splashes feel organic and fluid, not a rigid circle
  const lobeAngle = rand() * Math.PI * 2;
  for (let i = 0; i < count; i++) {
    const base = i * BLOOD_BURST_STRIDE;
    const isSpray = rand() < 0.35;
    const angle = isSpray ? lobeAngle + (rand() - 0.5) * 1.4 : rand() * Math.PI * 2;
    const speed = (isSpray ? 0.24 + rand() * 0.34 : 0.08 + rand() * 0.22) * power;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    const life = isSpray ? 0.65 + rand() * 0.55 : 0.95 + rand() * 0.85;
    const size = isSpray ? 4.5 + rand() * 7.5 : 10.0 + rand() * 14.0;
    const pSeed = rand();

    out[base + 0] = ox;
    out[base + 1] = oy;
    out[base + 2] = vx;
    out[base + 3] = vy;
    out[base + 4] = seed.birthTime;
    out[base + 5] = life;
    out[base + 6] = size;
    out[base + 7] = pSeed;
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
    v_velDir = vec2(0.0, 1.0);
    return;
  }

  // Heavy viscous drag: fast splash snap -> syrupy slow drift
  float drag = mix(2.3, 3.8, a_seed);
  float travel = (1.0 - exp(-drag * elapsed)) / drag;
  // Gentle downward gravity pull + lub-dub micro pulse
  float aspect = u_res.y > 0.0 ? u_res.x / u_res.y : 1.0;
  float grav = 0.14 * elapsed * elapsed;
  float lub = exp(-pow((fract(u_time * 0.42) - 0.14) * 14.0, 2.0));

  vec2 pos = a_origin;
  pos.x += (a_vel.x * travel) / max(0.6, aspect);
  pos.y += a_vel.y * travel + grav;

  vec2 clip = vec2(pos.x * 2.0 - 1.0, 1.0 - pos.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);

  // Coalesce bloom then taper off smoothly
  float swell = smoothstep(0.0, 0.12, age) * (1.0 - smoothstep(0.45, 1.0, age));
  float pulseScale = 1.0 + lub * 0.14;
  gl_PointSize = clamp(a_size * u_dpr * (0.45 + 0.72 * swell) * pulseScale, 0.0, 64.0);

  v_age = age;
  v_seed = a_seed;
  float vLen = length(a_vel);
  v_velDir = vLen > 0.0001 ? a_vel / vLen : vec2(0.0, 1.0);
}
`;

const FRAG_SRC = `
precision mediump float;

uniform vec3 u_primary;
uniform vec3 u_secondary;
uniform vec3 u_glow;

varying float v_age;
varying float v_seed;
varying vec2 v_velDir;

void main() {
  if (v_age >= 1.0) discard;

  vec2 p = gl_PointCoord * 2.0 - 1.0;
  // Subtle organic droplet wobble & velocity teardrop elongation
  float r = length(p);
  float wobble = sin(atan(p.y, p.x) * 3.0 + v_seed * 12.0) * 0.06;
  float tear = dot(p, -v_velDir) * 0.14 * (1.0 - v_age);
  float dist = r + wobble + tear;

  if (dist > 1.0) discard;

  // Liquid dark core + crimson body + glossy meniscus specular rim
  float coreMask = 1.0 - smoothstep(0.1, 0.72, dist);
  float rimMask = smoothstep(0.42, 0.72, dist) * (1.0 - smoothstep(0.72, 0.94, dist));
  float specDot = pow(max(0.0, dot(normalize(vec2(-p.x, p.y) + vec2(0.001)), normalize(vec2(-0.55, 0.65)))), 8.0);
  float specMask = specDot * smoothstep(0.28, 0.62, dist) * (1.0 - smoothstep(0.68, 0.9, dist));

  vec3 base = mix(u_primary * 0.55, u_glow, coreMask * 0.35 + v_seed * 0.2);
  vec3 col = base + u_glow * rimMask * 0.42 + u_secondary * specMask * 0.85;

  float fadeIn = smoothstep(0.0, 0.08, v_age);
  float fadeOut = 1.0 - smoothstep(0.48, 1.0, v_age);
  float edgeAlpha = 1.0 - smoothstep(0.76, 1.0, dist);
  float alpha = edgeAlpha * fadeIn * fadeOut * mix(0.68, 0.88, v_seed);

  gl_FragColor = vec4(col * alpha, alpha);
}
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, source);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

export function createBloodBurstController(
  canvas: HTMLCanvasElement,
  options: BloodBurstOptions,
): BloodBurstController {
  let reduced = Boolean(options.reducedMotion);
  let visible = true;
  let docVisible = typeof document !== "undefined" ? !document.hidden : true;
  let destroyed = false;
  let rafId = 0;
  let lastFrameMs = 0;
  let elapsed = 0;
  let cursor = 0;
  let nextAmbientAt = 1.8;
  const ambientOn = options.ambient !== false;
  const minFrameMs = 1000 / Math.max(24, Math.min(60, options.fpsCap ?? 60));

  let cPrimary = hexToRgb01(options.primary);
  let cSecondary = hexToRgb01(options.secondary);
  let cGlow = hexToRgb01(options.glow);

  const pool = new Float32Array(BLOOD_BURST_MAX_PARTICLES * BLOOD_BURST_STRIDE);
  for (let i = 0; i < BLOOD_BURST_MAX_PARTICLES; i++) {
    pool[i * BLOOD_BURST_STRIDE + 4] = -999;
    pool[i * BLOOD_BURST_STRIDE + 5] = 0.001;
  }

  let gl: WebGLRenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: "low-power",
    });
  } catch {
    gl = null;
  }

  let program: WebGLProgram | null = null;
  let buffer: WebGLBuffer | null = null;
  let uTime: WebGLUniformLocation | null = null;
  let uDpr: WebGLUniformLocation | null = null;
  let uRes: WebGLUniformLocation | null = null;
  let uPrimary: WebGLUniformLocation | null = null;
  let uSecondary: WebGLUniformLocation | null = null;
  let uGlow: WebGLUniformLocation | null = null;
  let dirty = true;

  if (gl) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (vs && fs) {
      program = gl.createProgram();
      if (program) {
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          gl.deleteProgram(program);
          program = null;
        }
      }
    }
    if (program) {
      gl.useProgram(program);
      buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, pool, gl.DYNAMIC_DRAW);

      const byteStride = BLOOD_BURST_STRIDE * 4;
      const bindAttr = (name: string, size: number, offsetFloats: number) => {
        if (!gl || !program) return;
        const loc = gl.getAttribLocation(program, name);
        if (loc < 0) return;
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, byteStride, offsetFloats * 4);
      };
      bindAttr("a_origin", 2, 0);
      bindAttr("a_vel", 2, 2);
      bindAttr("a_birth", 1, 4);
      bindAttr("a_life", 1, 5);
      bindAttr("a_size", 1, 6);
      bindAttr("a_seed", 1, 7);

      uTime = gl.getUniformLocation(program, "u_time");
      uDpr = gl.getUniformLocation(program, "u_dpr");
      uRes = gl.getUniformLocation(program, "u_res");
      uPrimary = gl.getUniformLocation(program, "u_primary");
      uSecondary = gl.getUniformLocation(program, "u_secondary");
      uGlow = gl.getUniformLocation(program, "u_glow");

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
  }

  const isWebGL = Boolean(gl && program);
  let width = 2;
  let height = 2;
  let dpr = 1;

  function resize() {
    if (destroyed) return;
    const rect = canvas.getBoundingClientRect();
    const isLightViewport =
      typeof window !== "undefined" &&
      (window.innerWidth < 768 ||
        (typeof window.matchMedia === "function" &&
          window.matchMedia("(pointer: coarse)").matches));
    const maxDpr = isLightViewport ? 1.2 : 1.5;
    dpr = Math.min(maxDpr, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
    width = Math.max(2, Math.round(rect.width * dpr));
    height = Math.max(2, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    if (gl && isWebGL) gl.viewport(0, 0, width, height);
  }

  function writeBurst(normX: number, normY: number, count = 48, power = 1) {
    if (reduced || destroyed) return;
    const slice = generateBloodBurstAttributes({
      count,
      originX: normX,
      originY: normY,
      birthTime: elapsed,
      power,
    });
    const num = Math.floor(slice.length / BLOOD_BURST_STRIDE);
    for (let i = 0; i < num; i++) {
      const dst = cursor * BLOOD_BURST_STRIDE;
      const src = i * BLOOD_BURST_STRIDE;
      pool[dst + 0] = slice[src + 0]!;
      pool[dst + 1] = slice[src + 1]!;
      pool[dst + 2] = slice[src + 2]!;
      pool[dst + 3] = slice[src + 3]!;
      pool[dst + 4] = slice[src + 4]!;
      pool[dst + 5] = slice[src + 5]!;
      pool[dst + 6] = slice[src + 6]!;
      pool[dst + 7] = slice[src + 7]!;
      cursor = (cursor + 1) % BLOOD_BURST_MAX_PARTICLES;
    }
    dirty = true;
  }

  function renderFrame() {
    if (!gl || !program || destroyed) return;
    gl.useProgram(program);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (reduced) return;

    if (dirty && buffer) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, pool);
      dirty = false;
    }

    gl.uniform1f(uTime, elapsed);
    gl.uniform1f(uDpr, dpr);
    gl.uniform2f(uRes, width, height);
    gl.uniform3f(uPrimary, cPrimary[0], cPrimary[1], cPrimary[2]);
    gl.uniform3f(uSecondary, cSecondary[0], cSecondary[1], cSecondary[2]);
    gl.uniform3f(uGlow, cGlow[0], cGlow[1], cGlow[2]);
    gl.drawArrays(gl.POINTS, 0, BLOOD_BURST_MAX_PARTICLES);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function tick(now: number) {
    if (destroyed || reduced || !visible || !docVisible) {
      rafId = 0;
      return;
    }
    if (now - lastFrameMs >= minFrameMs) {
      const dt = lastFrameMs ? Math.min(0.05, Math.max(0, (now - lastFrameMs) / 1000)) : 0.016;
      lastFrameMs = now;
      elapsed += dt;

      if (ambientOn && elapsed >= nextAmbientAt) {
        const leftSide = Math.random() < 0.5;
        const ax = leftSide ? 0.06 + Math.random() * 0.08 : 0.86 + Math.random() * 0.08;
        const ay = 0.14 + Math.random() * 0.68;
        writeBurst(ax, ay, 34, 0.72);
        nextAmbientAt = elapsed + 2.8 + Math.random() * 2.2;
      }

      renderFrame();
    }
    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (!isWebGL || destroyed) return;
    if (reduced || !visible || !docVisible) {
      stopLoop();
      renderFrame();
      return;
    }
    if (!rafId) {
      lastFrameMs = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  function onVisibility() {
    docVisible = !document.hidden;
    startLoop();
  }

  let io: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== "undefined") {
    io = new IntersectionObserver(
      (entries) => {
        const hit = entries[0];
        visible = hit ? hit.isIntersecting : true;
        startLoop();
      },
      { threshold: 0.01 },
    );
    io.observe(canvas);
  }

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibility);
  }

  resize();
  if (!reduced) {
    writeBurst(0.09, 0.34, 38, 0.8);
  }
  renderFrame();
  startLoop();

  return {
    isWebGL,
    triggerBurst(normX, normY, count = 52) {
      if (reduced || destroyed) return;
      const sideLeft = Math.random() < 0.5;
      const bx = normX ?? (sideLeft ? 0.08 + Math.random() * 0.08 : 0.84 + Math.random() * 0.08);
      const by = normY ?? 0.22 + Math.random() * 0.52;
      writeBurst(bx, by, count, 1.0);
      if (!rafId && isWebGL && visible && docVisible) startLoop();
    },
    setColors(primary: string, secondary: string, glow: string) {
      cPrimary = hexToRgb01(primary);
      cSecondary = hexToRgb01(secondary);
      cGlow = hexToRgb01(glow);
      if (!rafId) renderFrame();
    },
    setReducedMotion(next: boolean) {
      reduced = next;
      startLoop();
    },
    resize,
    destroy() {
      destroyed = true;
      stopLoop();
      if (io) io.disconnect();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibility);
      }
      if (gl && program) {
        if (buffer) gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
      }
    },
  };
}
