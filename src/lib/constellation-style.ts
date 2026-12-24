/**
 * Pure, deterministic helpers for constellation-style Graph, Clans, and Bloodline views.
 * Zero DOM dependencies so starfields and flowing Bézier edges are unit-testable.
 */
export interface ConstellationStar {
  x: number;
  y: number;
  r: number;
  opacity: number;
}

/** Deterministic PRNG (Mulberry32) so star layouts never jitter between renders. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generates deterministic background stars for an SVG viewBox. */
export function generateConstellationStars(
  width: number,
  height: number,
  count = 48,
  seed = 1337,
): ConstellationStar[] {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const n = Math.max(0, Math.min(200, Math.floor(count)));
  const rand = mulberry32(seed);
  const stars: ConstellationStar[] = [];
  for (let i = 0; i < n; i++) {
    stars.push({
      x: Math.round(rand() * safeW * 10) / 10,
      y: Math.round(rand() * safeH * 10) / 10,
      r: Math.round((0.7 + rand() * 1.4) * 10) / 10,
      opacity: Math.round((0.18 + rand() * 0.42) * 100) / 100,
    });
  }
  return stars;
}

/** Builds a smooth quadratic Bézier SVG path between two points with perpendicular curvature. */
export function curvedConstellationPath(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  bend = 0.14,
): string {
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const dx = bx - ax;
  const dy = by - ay;
  const cx = Math.round((mx - dy * bend) * 10) / 10;
  const cy = Math.round((my + dx * bend) * 10) / 10;
  return `M${Math.round(ax * 10) / 10},${Math.round(ay * 10) / 10} Q${cx},${cy} ${Math.round(bx * 10) / 10},${Math.round(by * 10) / 10}`;
}

/** Returns true when a constellation edge should animate with flowing dashes. */
export function shouldAnimateConstellationEdge(opts: {
  motionActive: boolean;
  isManga: boolean;
  active: boolean;
  hot?: boolean;
  totalEdges?: number;
}): boolean {
  if (!opts.motionActive || opts.isManga || !opts.active) return false;
  if (opts.hot) return true;
  return (opts.totalEdges ?? 0) <= 120;
}
