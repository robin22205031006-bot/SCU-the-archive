import { describe, expect, it } from "vitest";
import {
  BLOOD_BURST_MAX_PARTICLES,
  BLOOD_BURST_STRIDE,
  generateBloodBurstAttributes,
} from "@/lib/blood-burst-gl";
import {
  AETHER_MORPH_DURATION_MS,
  easeInOutCubic,
  interpolateUniformSnapshots,
  lerpRgb,
  type RibbonUniformSnapshot,
} from "@/lib/silk-ribbon-gl";

function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe("WebGL blood manipulation particle burst attributes", () => {
  it("generates exact stride-8 buffers with valid origin clamping, velocity, life, and size", () => {
    const data = generateBloodBurstAttributes({
      count: 48,
      originX: -0.5,
      originY: 1.8,
      birthTime: 3.25,
      rng: seededRng(42),
    });

    expect(data.length).toBe(48 * BLOOD_BURST_STRIDE);
    for (let i = 0; i < 48; i++) {
      const b = i * BLOOD_BURST_STRIDE;
      const ox = data[b + 0]!;
      const oy = data[b + 1]!;
      const vx = data[b + 2]!;
      const vy = data[b + 3]!;
      const birth = data[b + 4]!;
      const life = data[b + 5]!;
      const size = data[b + 6]!;
      const pSeed = data[b + 7]!;

      expect(ox).toBeCloseTo(0.02, 5);
      expect(oy).toBeCloseTo(0.98, 5);
      expect(Number.isFinite(vx) && Number.isFinite(vy)).toBe(true);
      expect(Math.hypot(vx, vy)).toBeGreaterThan(0);
      expect(birth).toBeCloseTo(3.25, 5);
      expect(life).toBeGreaterThan(0);
      expect(size).toBeGreaterThan(0);
      expect(pSeed).toBeGreaterThanOrEqual(0);
      expect(pSeed).toBeLessThan(1);
    }
  });

  it("clamps particle count to BLOOD_BURST_MAX_PARTICLES and is deterministic with a seeded rng", () => {
    const clamped = generateBloodBurstAttributes({
      count: 9999,
      originX: 0.5,
      originY: 0.5,
      birthTime: 0,
      rng: seededRng(7),
    });
    expect(clamped.length).toBe(BLOOD_BURST_MAX_PARTICLES * BLOOD_BURST_STRIDE);

    const a = generateBloodBurstAttributes({
      count: 16,
      originX: 0.25,
      originY: 0.4,
      birthTime: 1.5,
      rng: seededRng(1337),
    });
    const b = generateBloodBurstAttributes({
      count: 16,
      originX: 0.25,
      originY: 0.4,
      birthTime: 1.5,
      rng: seededRng(1337),
    });
    expect(Array.from(a)).toEqual(Array.from(b));
  });
});

describe("Aether 1200ms shader uniform interpolation", () => {
  const trueSnap: RibbonUniformSnapshot = {
    primary: [0.35, 0.2, 0.72],
    secondary: [0.88, 0.82, 1.0],
    glow: [0.65, 0.45, 0.98],
    chaos: 0,
    speed: 0.45,
    amp: 0.55,
    villain: 0,
  };

  const chaosSnap: RibbonUniformSnapshot = {
    primary: [0.55, 0.09, 0.16],
    secondary: [1.0, 0.75, 0.78],
    glow: [1.0, 0.23, 0.36],
    chaos: 1,
    speed: 0.85,
    amp: 0.95,
    villain: 1,
  };

  it("uses 1200ms default duration and cubic ease-in-out curve", () => {
    expect(AETHER_MORPH_DURATION_MS).toBe(1200);
    expect(easeInOutCubic(-0.2)).toBe(0);
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(0.25)).toBeCloseTo(0.0625, 6);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5, 6);
    expect(easeInOutCubic(0.75)).toBeCloseTo(0.9375, 6);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(1.5)).toBe(1);
  });

  it("interpolates RGB colors and scalar shader uniforms smoothly and supports mid-morph reversal", () => {
    const start = interpolateUniformSnapshots(trueSnap, chaosSnap, 0);
    expect(start).toEqual(trueSnap);

    const end = interpolateUniformSnapshots(trueSnap, chaosSnap, 1);
    end.primary.forEach((v, i) => expect(v).toBeCloseTo(chaosSnap.primary[i]!, 6));
    end.secondary.forEach((v, i) => expect(v).toBeCloseTo(chaosSnap.secondary[i]!, 6));
    end.glow.forEach((v, i) => expect(v).toBeCloseTo(chaosSnap.glow[i]!, 6));
    expect(end.chaos).toBeCloseTo(chaosSnap.chaos, 6);
    expect(end.speed).toBeCloseTo(chaosSnap.speed, 6);
    expect(end.amp).toBeCloseTo(chaosSnap.amp, 6);
    expect(end.villain).toBeCloseTo(chaosSnap.villain, 6);

    const mid = interpolateUniformSnapshots(trueSnap, chaosSnap, 0.5);
    expect(mid.primary).toEqual(lerpRgb(trueSnap.primary, chaosSnap.primary, 0.5));
    expect(mid.chaos).toBeCloseTo(0.5, 6);
    expect(mid.speed).toBeCloseTo(0.65, 6);
    expect(mid.amp).toBeCloseTo(0.75, 6);
    expect(mid.villain).toBeCloseTo(0.5, 6);

    const reversalStart = interpolateUniformSnapshots(mid, trueSnap, 0);
    expect(reversalStart.chaos).toBeCloseTo(0.5, 6);
    const reversalQuarter = interpolateUniformSnapshots(mid, trueSnap, 0.25);
    expect(reversalQuarter.chaos).toBeLessThan(0.5);
    expect(reversalQuarter.chaos).toBeGreaterThan(0);
  });
});
