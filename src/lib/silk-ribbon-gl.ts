/**
 * 2D WebGL fragment-shader silk/energy ribbon controller.
 * - Pinned at the chosen attachment edge (left, right, top, or bottom)
 * - Multi-octave low-frequency sine + value-noise ripples for silky flag motion
 * - Smooth feathered alpha fade at free edges (never hard clipping)
 * - Clamped delta-time, damped easing, 30 fps cap, IntersectionObserver + visibility pause
 * - Never calls WEBGL_lose_context in cleanup (avoids white flashes on re-mount)
 */

import { hexToRgb01, type DossierTheme } from "./dossier-theme";
import type { DossierPhysicsFamily } from "./dossier-presets";

export type RibbonSide = "left" | "right" | "top" | "bottom";

export interface SilkRibbonOptions {
  side: RibbonSide;
  theme: DossierTheme;
  /** Ability physics family driving shader motion model. */
  physicsMode?: DossierPhysicsFamily;
  /** Viscosity 0..1 (blood fluid feel). */
  viscosity?: number;
  /** Heartbeat / bellows pulse intensity 0..1. */
  pulse?: number;
  /** Specular meniscus rim strength 0..1. */
  meniscus?: number;
  /** Dual-state Aether morph (0 = true purple, 1 = chaos crimson). */
  chaosMix?: number;
  /** Order/Chaos duality balance (-1 = chaos, +1 = order). */
  balance?: number;
  /** Flame turbulence 0..1. */
  turbulence?: number;
  /** Smoke density 0..1 (near-zero for blue-flame). */
  smoke?: number;
  /** Disable animation loop and render a single calm frame. */
  reducedMotion?: boolean;
  /** Max frames per second (defaults to 30 for silky battery-friendly playback). */
  fpsCap?: number;
}

export const AETHER_MORPH_DURATION_MS = 1200;

export function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export interface RibbonUniformSnapshot {
  primary: [number, number, number];
  secondary: [number, number, number];
  glow: [number, number, number];
  chaos: number;
  speed: number;
  amp: number;
  villain: number;
}

export function interpolateUniformSnapshots(
  from: RibbonUniformSnapshot,
  to: RibbonUniformSnapshot,
  progress01: number,
): RibbonUniformSnapshot {
  const e = easeInOutCubic(progress01);
  return {
    primary: lerpRgb(from.primary, to.primary, e),
    secondary: lerpRgb(from.secondary, to.secondary, e),
    glow: lerpRgb(from.glow, to.glow, e),
    chaos: from.chaos + (to.chaos - from.chaos) * e,
    speed: from.speed + (to.speed - from.speed) * e,
    amp: from.amp + (to.amp - from.amp) * e,
    villain: from.villain + (to.villain - from.villain) * e,
  };
}

export interface SilkMorphTarget {
  theme: DossierTheme;
  chaosMix?: number;
  balance?: number;
  viscosity?: number;
  pulse?: number;
  meniscus?: number;
  turbulence?: number;
  smoke?: number;
}

export interface SilkRibbonController {
  isWebGL: boolean;
  setTheme: (theme: DossierTheme) => void;
  setMorphState: (target: SilkMorphTarget, durationMs?: number) => void;
  setReducedMotion: (reduced: boolean) => void;
  setVisible: (visible: boolean) => void;
  resize: () => void;
  destroy: () => void;
}

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision mediump float;
varying vec2 v_uv;
uniform float u_time;
uniform float u_side;
uniform float u_speed;
uniform float u_amp;
uniform float u_villain;
uniform float u_mode; // 0=silk, 1=blood, 2=wind, 3=storm, 4=aqua, 5=flame, 6=mist/miasma, 7=architectural, 8=aether/duality
uniform float u_viscosity;
uniform float u_pulse;
uniform float u_meniscus;
uniform float u_chaos;
uniform float u_turbulence;
uniform float u_smoke;
uniform vec3 u_primary;
uniform vec3 u_secondary;
uniform vec3 u_glow;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 3; i++) {
    v += amp * noise(p);
    p *= 2.03;
    amp *= 0.48;
  }
  return v;
}

void main() {
  float u = v_uv.x;
  float v = v_uv.y;
  if (u_side < 0.5) {        // left pinned
    u = v_uv.x; v = v_uv.y;
  } else if (u_side < 1.5) { // right pinned
    u = 1.0 - v_uv.x; v = v_uv.y;
  } else if (u_side < 2.5) { // top pinned
    u = 1.0 - v_uv.y; v = v_uv.x;
  } else {                   // bottom pinned
    u = v_uv.y; v = v_uv.x;
  }

  float t = u_time * u_speed;
  float pin = smoothstep(0.0, 0.78, u);
  float endFade = smoothstep(0.0, 0.09, v) * smoothstep(1.0, 0.91, v);

  vec3 col = u_primary;
  float alpha = 0.0;

  if (u_mode > 0.5 && u_mode < 1.5) {
    // BLOOD: viscous domain-warped fBm tendrils + lub-dub double heartbeat + meniscus rim
    float beatPhase = fract(u_time * 0.42);
    float lub = exp(-pow((beatPhase - 0.14) * 14.0, 2.0));
    float dub = exp(-pow((beatPhase - 0.30) * 18.0, 2.0)) * 0.62;
    float beat = (lub + dub) * u_pulse;
    vec2 wp = vec2(v * 3.1 - t * 0.24, u * 2.4);
    float warp = fbm(wp + vec2(fbm(wp * 1.4 + t * 0.12), -t * 0.1));
    float ripple = (warp - 0.48) * (0.42 - u_viscosity * 0.12) * pin * u_amp;
    float edgeA = 0.52 + 0.14 * sin(v * 3.14159) + ripple + beat * 0.05;
    float edgeB = 0.34 + 0.09 * sin(v * 5.0 + 0.8) + ripple * 1.32;
    float tendril = 1.0 - smoothstep(edgeA - 0.24, edgeA + 0.06, u);
    float filament = 1.0 - smoothstep(edgeB - 0.16, edgeB + 0.05, u);
    float meniscus = smoothstep(edgeA - 0.045, edgeA - 0.008, u) * (1.0 - smoothstep(edgeA - 0.008, edgeA + 0.025, u));
    col = mix(u_primary * 0.85, u_glow, filament * 0.42 + beat * 0.32);
    col += u_secondary * meniscus * (0.45 + 0.55 * u_meniscus);
    alpha = max(tendril * 0.72, filament * 0.48) * endFade * (1.0 - smoothstep(0.76, 1.0, u));
  } else if (u_mode > 1.5 && u_mode < 2.5) {
    // GREEN WIND: advected directional streamlines + gust surge + celadon crest
    float gust = 0.75 + 0.45 * pow(0.5 + 0.5 * sin(u_time * 0.55), 3.0);
    float stream = fbm(vec2(v * 2.4 - t * 1.25 * gust, u * 4.8));
    float streakA = sin((v * 4.5 - t * 1.65 * gust) + stream * 2.6) * 0.16 * pin * u_amp;
    float edge = 0.54 + streakA;
    float ribbon = 1.0 - smoothstep(edge - 0.34, edge + 0.22, u);
    float crest = smoothstep(edge - 0.12, edge - 0.005, u) * (1.0 - smoothstep(edge - 0.005, edge + 0.06, u));
    col = mix(u_primary, u_glow, stream * 0.65);
    col += u_secondary * crest * (0.55 + 0.35 * gust);
    alpha = ribbon * 0.56 * endFade * (1.0 - smoothstep(0.78, 1.0, u));
  } else if (u_mode > 2.5 && u_mode < 3.5) {
    // STORM CLOUDS (Lightning / Red Lightning): low-frequency rolling thunderhead ink
    float cloud = fbm(vec2(v * 2.8 - t * 0.18, u * 2.1 + t * 0.08));
    float under = smoothstep(0.35, 0.78, cloud);
    float mask = (1.0 - smoothstep(0.28 + cloud * 0.45, 0.92, u));
    col = mix(u_primary * 0.6, u_glow, under * 0.45);
    alpha = mask * 0.58 * endFade;
  } else if (u_mode > 3.5 && u_mode < 4.5) {
    // AQUA / GUARDIAN: rolling standing-wave tides + drifting caustic webbing
    float swell = sin(v * 4.2 - t * 0.95) * 0.12 * pin * u_amp;
    float edge = 0.52 + swell;
    float tide = 1.0 - smoothstep(edge - 0.32, edge + 0.22, u);
    float cA = abs(fbm(vec2(v * 5.2 - t * 0.32, u * 5.2 + t * 0.16)) - 0.5);
    float caustic = pow(max(0.0, 1.0 - cA * 6.0), 2.5);
    col = mix(u_primary, u_glow, tide * 0.55);
    col += u_secondary * caustic * 0.42 * tide;
    alpha = tide * 0.62 * endFade * (1.0 - smoothstep(0.78, 1.0, u));
  } else if (u_mode > 4.5 && u_mode < 5.5) {
    // FLAME (4 tiers): buoyant curl -> sweeping breath -> bellows -> tight laminar blue-flame jet
    float turb = u_turbulence;
    float n = fbm(vec2(v * mix(2.2, 5.2, turb) - t * 1.4, u * 3.6 + t * 0.45));
    float edge = mix(0.42, 0.62, n) + sin(v * 8.0 - t * 2.1) * 0.08 * turb * pin;
    float flame = 1.0 - smoothstep(edge - 0.28, edge + 0.12, u);
    float hotCore = 1.0 - smoothstep(0.0, edge * mix(0.55, 0.32, 1.0 - turb), u);
    vec3 bodyCol = mix(u_primary, u_glow, flame * 0.68);
    col = mix(bodyCol, u_secondary, hotCore * 0.85);
    col *= mix(1.0, 0.72, u_smoke * n);
    alpha = flame * 0.68 * endFade * (1.0 - smoothstep(0.76, 1.0, u));
  } else if (u_mode > 5.5 && u_mode < 6.5) {
    // NOCTURNAL VELVET MIST / MIASMA (Vampiric, Dark Magic, Curse, Cursed Katana)
    float mist = fbm(vec2(v * 2.6 - t * 0.22, u * 2.8 + t * 0.14));
    float creep = fbm(vec2(v * 5.0 + t * 0.16, u * 4.2));
    float rim = smoothstep(0.08, 0.0, u) * 0.7;
    float mask = (1.0 - smoothstep(0.18 + mist * 0.56, 0.94, u)) * (0.65 + 0.35 * creep);
    col = mix(u_primary * 0.8, u_glow, creep * 0.42) + u_secondary * rim * 0.4;
    alpha = mask * 0.62 * endFade;
  } else if (u_mode > 6.5 && u_mode < 7.5) {
    // ARCHITECTURAL PRECISION (Justice, Martial, Assassin, Katana, Arcane)
    float lineA = 1.0 - smoothstep(0.02, 0.055, u);
    float lineB = smoothstep(0.085, 0.095, u) * (1.0 - smoothstep(0.095, 0.12, u));
    float sweepPos = fract(u_time * (0.16 + u_speed * 0.12));
    float sheen = exp(-pow((v - sweepPos) * 7.5, 2.0));
    float softWash = (1.0 - smoothstep(0.0, 0.52, u)) * 0.22;
    col = mix(u_primary, u_secondary, lineA * 0.6 + sheen * 0.7);
    col += u_glow * sheen * 0.45 * (lineA + lineB);
    alpha = clamp(softWash + (lineA * 0.68 + lineB * 0.45) * (0.6 + 0.4 * sheen), 0.0, 0.78) * endFade;
  } else if (u_mode > 7.5) {
    // AETHER (Xinea): smooth 1200ms morph between laminar amethyst astral silk (u_chaos=0)
    // and volatile crimson-rift fracture ripples (u_chaos=1)
    float riftFreq = mix(4.2, 8.8, u_chaos);
    float riftNoise = fbm(vec2(v * mix(3.0, 5.8, u_chaos) - t * mix(0.32, 0.78, u_chaos), u * 2.8 + t * 0.22));
    float asym = sin(v * riftFreq - t * mix(0.9, 1.95, u_chaos) + u * 2.4 + riftNoise * u_chaos * 3.8);
    float harmonic = sin(v * 3.14159 - t * 0.65) * (1.0 - u_chaos) * 0.08;
    float edge = 0.54 + harmonic + asym * mix(0.08, 0.19, u_chaos) * pin * u_amp;
    float silkBody = 1.0 - smoothstep(edge - 0.34, edge + mix(0.24, 0.12, u_chaos), u);
    float innerHalo = 1.0 - smoothstep(0.32 + harmonic * 0.8 - 0.2, 0.44 + u_chaos * 0.1, u);
    float ridge = smoothstep(edge - mix(0.16, 0.09, u_chaos), edge - 0.01, u) *
                  (1.0 - smoothstep(edge - 0.01, edge + mix(0.1, 0.06, u_chaos), u));
    float fracture = pow(max(0.0, abs(riftNoise - 0.5) * -2.0 + 1.0), 3.0) * u_chaos * silkBody;
    col = mix(u_primary, u_secondary, clamp(innerHalo * 0.36 + (0.5 + 0.5 * asym) * 0.28, 0.0, 1.0));
    col += u_glow * (ridge * mix(0.58, 0.92, u_chaos) + fracture * 0.75);
    alpha = max(silkBody * 0.64, innerHalo * 0.42) * endFade * (1.0 - smoothstep(0.78, 1.0, u));
  } else {
    // SILK / NATURE / ORDER-CHAOS
    float wave1 = sin(v * 5.2 - t * (1.15 + u_chaos * 0.7) + u * 2.1) * (0.14 + u_chaos * 0.08);
    float wave2 = sin(v * 10.6 - t * 1.72 + u * 3.4) * (0.055 + u_chaos * 0.05);
    float n = (fbm(vec2(v * 3.4 - t * 0.36, u * 2.6 + t * 0.18)) - 0.5) * 0.24;
    float ripple = (wave1 + wave2 + n) * pin * u_amp;
    float edgeA = 0.56 + 0.12 * sin(v * 3.14159) + ripple;
    float edgeB = 0.36 + 0.10 * sin(v * 4.4 + 1.2) + ripple * 1.18;
    float silkA = 1.0 - smoothstep(edgeA - 0.34, edgeA + 0.26, u);
    float silkB = 1.0 - smoothstep(edgeB - 0.24, edgeB + 0.22, u);
    float fold = 0.5 + 0.5 * sin(v * 7.8 - t * 1.4 + ripple * 6.0);
    float rim = smoothstep(edgeA - 0.18, edgeA - 0.01, u) * (1.0 - smoothstep(edgeA - 0.01, edgeA + 0.11, u));
    col = mix(u_primary, u_secondary, clamp(fold * 0.52 + silkB * 0.24, 0.0, 1.0));
    col += u_glow * rim * (0.55 + u_chaos * 0.25) * (0.85 + 0.25 * u_villain);
    alpha = max(silkA * 0.62, silkB * 0.44) * endFade * (1.0 - smoothstep(0.76, 1.0, u));
  }

  alpha = clamp(alpha, 0.0, 0.8);
  gl_FragColor = vec4(col * alpha, alpha);
}
`;

function sideToFloat(side: RibbonSide): number {
  switch (side) {
    case "left":
      return 0;
    case "right":
      return 1;
    case "top":
      return 2;
    case "bottom":
      return 3;
  }
}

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

export function createSilkRibbonController(
  canvas: HTMLCanvasElement,
  options: SilkRibbonOptions,
): SilkRibbonController {
  let theme = options.theme;
  let reduced = Boolean(options.reducedMotion);
  let visible = true;
  let docVisible = typeof document !== "undefined" ? !document.hidden : true;
  let destroyed = false;
  let rafId = 0;
  let lastFrameMs = 0;
  let elapsed = Math.random() * 12;
  const minFrameMs = 1000 / Math.max(12, Math.min(60, options.fpsCap ?? 30));

  const snapshotFromOptions = (t: DossierTheme, chaosVal: number): RibbonUniformSnapshot => ({
    primary: hexToRgb01(t.primary),
    secondary: hexToRgb01(t.secondary),
    glow: hexToRgb01(t.glow),
    chaos: chaosVal,
    speed: t.waveSpeed,
    amp: t.waveAmp,
    villain: t.alignment === "villain" ? 1 : 0,
  });

  const initialChaos =
    options.chaosMix ?? (options.balance !== undefined ? Math.max(0, -options.balance) : 0);
  let curUniforms: RibbonUniformSnapshot = snapshotFromOptions(theme, initialChaos);
  let morphFrom: RibbonUniformSnapshot = curUniforms;
  let morphTo: RibbonUniformSnapshot = curUniforms;
  let morphStartMs = 0;
  let morphDurationMs = 0;
  let viscosity = options.viscosity ?? 0.85;
  let pulse = options.pulse ?? 0.78;
  let meniscus = options.meniscus ?? 0.75;
  let turbulence = options.turbulence ?? (options.physicsMode === "blue-flame" ? 0.3 : 0.6);
  let smoke = options.smoke ?? (options.physicsMode === "blue-flame" ? 0.04 : 0.35);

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
  let uniforms: Record<string, WebGLUniformLocation | null> = {};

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
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW,
      );
      const aPos = gl.getAttribLocation(program, "a_pos");
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
      uniforms = {
        time: gl.getUniformLocation(program, "u_time"),
        side: gl.getUniformLocation(program, "u_side"),
        speed: gl.getUniformLocation(program, "u_speed"),
        amp: gl.getUniformLocation(program, "u_amp"),
        villain: gl.getUniformLocation(program, "u_villain"),
        mode: gl.getUniformLocation(program, "u_mode"),
        viscosity: gl.getUniformLocation(program, "u_viscosity"),
        pulse: gl.getUniformLocation(program, "u_pulse"),
        meniscus: gl.getUniformLocation(program, "u_meniscus"),
        chaos: gl.getUniformLocation(program, "u_chaos"),
        turbulence: gl.getUniformLocation(program, "u_turbulence"),
        smoke: gl.getUniformLocation(program, "u_smoke"),
        primary: gl.getUniformLocation(program, "u_primary"),
        secondary: gl.getUniformLocation(program, "u_secondary"),
        glow: gl.getUniformLocation(program, "u_glow"),
      };
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
  }

  const isWebGL = Boolean(gl && program);

  function physicsModeFloat(mode?: DossierPhysicsFamily): number {
    switch (mode) {
      case "blood":
        return 1;
      case "wind":
      case "green-wind-legendary":
        return 2;
      case "lightning":
      case "red-lightning":
        return 3;
      case "aqua":
      case "aqua-guardian":
        return 4;
      case "flame":
      case "dragons-flame":
      case "draconic-flame":
      case "blue-flame":
      case "beast-dragon":
        return 5;
      case "vampiric":
      case "dark-magic":
      case "curse":
      case "cursed-katana":
      case "shadow":
        return 6;
      case "justice":
      case "martial":
      case "assassin":
      case "katana":
      case "arcane":
      case "steel":
      case "card-magic":
        return 7;
      case "aether":
      case "order-chaos":
        return 8;
      default:
        return 0;
    }
  }

  function resize() {
    if (destroyed) return;
    const rect = canvas.getBoundingClientRect();
    const scale = 0.65; // silky soft half-res keeps GPU usage tiny on phones
    const w = Math.max(2, Math.round(rect.width * scale));
    const h = Math.max(2, Math.round(rect.height * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    if (gl && isWebGL) gl.viewport(0, 0, w, h);
  }

  function renderFrame() {
    if (!gl || !program || destroyed) return;
    gl.useProgram(program);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const [pr, pg, pb] = curUniforms.primary;
    const [sr, sg, sb] = curUniforms.secondary;
    const [gr, gg, gb] = curUniforms.glow;
    gl.uniform1f(uniforms.time ?? null, elapsed);
    gl.uniform1f(uniforms.side ?? null, sideToFloat(options.side));
    gl.uniform1f(uniforms.speed ?? null, curUniforms.speed);
    gl.uniform1f(uniforms.amp ?? null, curUniforms.amp);
    gl.uniform1f(uniforms.villain ?? null, curUniforms.villain);
    gl.uniform1f(uniforms.mode ?? null, physicsModeFloat(options.physicsMode));
    gl.uniform1f(uniforms.viscosity ?? null, viscosity);
    gl.uniform1f(uniforms.pulse ?? null, pulse);
    gl.uniform1f(uniforms.meniscus ?? null, meniscus);
    gl.uniform1f(uniforms.chaos ?? null, curUniforms.chaos);
    gl.uniform1f(uniforms.turbulence ?? null, turbulence);
    gl.uniform1f(uniforms.smoke ?? null, smoke);
    gl.uniform3f(uniforms.primary ?? null, pr, pg, pb);
    gl.uniform3f(uniforms.secondary ?? null, sr, sg, sb);
    gl.uniform3f(uniforms.glow ?? null, gr, gg, gb);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function advanceMorph(nowMs: number): boolean {
    if (morphDurationMs <= 0) return false;
    const rawT = (nowMs - morphStartMs) / morphDurationMs;
    if (rawT >= 1) {
      curUniforms = morphTo;
      morphDurationMs = 0;
      return false;
    }
    curUniforms = interpolateUniformSnapshots(morphFrom, morphTo, rawT);
    return true;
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
    const morphing = morphDurationMs > 0;
    const stepMs = morphing ? 16 : minFrameMs;
    if (now - lastFrameMs >= stepMs) {
      const dt = lastFrameMs ? Math.min(0.05, Math.max(0, (now - lastFrameMs) / 1000)) : 0.016;
      lastFrameMs = now;
      elapsed += dt;
      advanceMorph(now);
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
  renderFrame();
  startLoop();

  return {
    isWebGL,
    setTheme(next: DossierTheme) {
      theme = next;
      curUniforms = snapshotFromOptions(next, curUniforms.chaos);
      morphFrom = curUniforms;
      morphTo = curUniforms;
      morphDurationMs = 0;
      renderFrame();
    },
    setMorphState(target: SilkMorphTarget, durationMs = AETHER_MORPH_DURATION_MS) {
      theme = target.theme;
      if (target.viscosity !== undefined) viscosity = target.viscosity;
      if (target.pulse !== undefined) pulse = target.pulse;
      if (target.meniscus !== undefined) meniscus = target.meniscus;
      if (target.turbulence !== undefined) turbulence = target.turbulence;
      if (target.smoke !== undefined) smoke = target.smoke;

      const targetChaos =
        target.chaosMix ??
        (target.balance !== undefined ? Math.max(0, -target.balance) : curUniforms.chaos);
      const nextSnap = snapshotFromOptions(target.theme, targetChaos);

      if (reduced || durationMs <= 0 || typeof performance === "undefined") {
        curUniforms = nextSnap;
        morphFrom = nextSnap;
        morphTo = nextSnap;
        morphDurationMs = 0;
        renderFrame();
        return;
      }

      const now = performance.now();
      if (morphDurationMs > 0) {
        advanceMorph(now);
      }
      morphFrom = {
        primary: [...curUniforms.primary],
        secondary: [...curUniforms.secondary],
        glow: [...curUniforms.glow],
        chaos: curUniforms.chaos,
        speed: curUniforms.speed,
        amp: curUniforms.amp,
        villain: curUniforms.villain,
      };
      morphTo = nextSnap;
      morphStartMs = now;
      morphDurationMs = durationMs;
      startLoop();
    },
    setReducedMotion(next: boolean) {
      reduced = next;
      if (next && morphDurationMs > 0) {
        curUniforms = morphTo;
        morphDurationMs = 0;
      }
      startLoop();
    },
    setVisible(next: boolean) {
      visible = next;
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
