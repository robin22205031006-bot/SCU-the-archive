import type { CSSProperties } from "react";
import type { CastingEmblemConfig, CastingEmblemId, CastingState } from "@/data/castingEmblems";

const CX = 120;
const CY = 120;

function polar(r: number, deg: number): [number, number] {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [+(CX + Math.cos(rad) * r).toFixed(2), +(CY + Math.sin(rad) * r).toFixed(2)];
}

function polyPoints(r: number, sides: number, offsetDeg = 0): string {
  return Array.from({ length: sides }, (_, i) => {
    const [x, y] = polar(r, offsetDeg + (360 / sides) * i);
    return `${x},${y}`;
  }).join(" ");
}

function starPoints(outerR: number, innerR: number, points: number, offsetDeg = 0): string {
  const total = points * 2;
  return Array.from({ length: total }, (_, i) => {
    const r = i % 2 === 0 ? outerR : innerR;
    const [x, y] = polar(r, offsetDeg + (360 / total) * i);
    return `${x},${y}`;
  }).join(" ");
}

function spinStyle(
  seconds: number,
  state: CastingState,
  speed: number,
  paused: boolean,
): CSSProperties {
  if (!seconds || paused) return { transformOrigin: `${CX}px ${CY}px` };
  const mult = state === "cast" ? 4.2 : state === "channeling" ? 2.15 : 1;
  const dir = seconds < 0 ? "reverse" : "normal";
  const dur = Math.max(1.4, Math.abs(seconds) / (Math.max(0.1, speed) * mult));
  return {
    transformOrigin: `${CX}px ${CY}px`,
    animation: `domain-spin ${dur.toFixed(2)}s linear infinite ${dir}`,
  };
}

function traceProps(state: CastingState, paused: boolean): { className?: string } {
  if (paused || state !== "channeling") return {};
  return { className: "casting-stroke-trace" };
}

/** Crisp layered vector SVG artwork (`viewBox="0 0 240 240"`) for all 17 Magic Casting Emblems. */
export function CastingSvgArtwork({
  config,
  state,
  speed = 1,
  staticMode = false,
  uid,
}: {
  config: CastingEmblemConfig;
  state: CastingState;
  speed?: number;
  staticMode?: boolean;
  uid: string;
}) {
  const { theme, rotationSpeeds } = config;
  const paused = staticMode || speed <= 0;
  const glowId = `${uid}-cglow`;
  const coreId = `${uid}-ccore`;
  const trace = traceProps(state, paused);
  const strokeOp = state === "cast" ? 1 : state === "channeling" ? 0.94 : 0.86;

  return (
    <g
      className="casting-svg-root"
      data-casting-state={state}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <radialGradient id={coreId} cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={theme.core}
            stopOpacity={state === "cast" ? 0.78 : state === "channeling" ? 0.42 : 0.22}
          />
          <stop
            offset="45%"
            stopColor={theme.accent}
            stopOpacity={state === "cast" ? 0.36 : state === "channeling" ? 0.2 : 0.1}
          />
          <stop offset="100%" stopColor={theme.dim} stopOpacity="0" />
        </radialGradient>
        <filter id={glowId} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur
            stdDeviation={state === "cast" ? "3" : state === "channeling" ? "2" : "1.2"}
            result="b"
          />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <circle
        cx={CX}
        cy={CY}
        r={state === "cast" ? 114 : 98}
        fill={`url(#${coreId})`}
        className={paused ? undefined : "casting-breath"}
      />

      {/* 1. Crimson Eye Ritual */}
      {config.id === "crimson_eye_ritual" && (
        <g filter={`url(#${glowId})`}>
          <g style={spinStyle(rotationSpeeds.outerSec, state, speed, paused)}>
            <circle
              cx={CX}
              cy={CY}
              r="102"
              fill="none"
              stroke={theme.accent}
              strokeWidth="2.2"
              strokeOpacity={strokeOp}
            />
            <circle cx={CX} cy={CY} r="83" fill="none" stroke={theme.accent} strokeWidth="1.5" />
            <circle
              cx={CX}
              cy={CY}
              r="92.5"
              fill="none"
              stroke={theme.secondary}
              strokeWidth="1.1"
              strokeDasharray="6 9 3 8"
              {...trace}
            />
            {[0, 90, 180, 270].map((deg) => (
              <g key={deg} transform={`rotate(${deg} ${CX} ${CY})`}>
                <path
                  d={`M ${CX - 6} ${CY - 102} V ${CY - 109} H ${CX + 6} V ${CY - 102}`}
                  fill="none"
                  stroke={theme.secondary}
                  strokeWidth="1.4"
                />
              </g>
            ))}
            {/* Top eye crest */}
            <g transform={`translate(${CX}, ${CY - 92.5})`}>
              <path
                d="M -22 0 Q 0 -13 22 0 Q 0 13 -22 0 Z"
                fill="#05070d"
                stroke={theme.secondary}
                strokeWidth="1.4"
              />
              <circle r="5.5" fill="none" stroke={theme.accent} strokeWidth="1.3" />
              <circle r="2.2" fill={theme.core} />
            </g>
          </g>
          {/* 3 inner triad circles + altar crown */}
          <g style={spinStyle(rotationSpeeds.middleSec, state, speed, paused)}>
            {[0, 120, 240].map((deg) => {
              const [tx, ty] = polar(31, deg);
              return (
                <g key={deg}>
                  <circle
                    cx={tx}
                    cy={ty}
                    r="21"
                    fill={theme.dim}
                    fillOpacity="0.18"
                    stroke={theme.accent}
                    strokeWidth="1.6"
                  />
                  <circle
                    cx={tx}
                    cy={ty}
                    r="17"
                    fill="none"
                    stroke={theme.secondary}
                    strokeWidth="0.7"
                    strokeOpacity="0.7"
                  />
                </g>
              );
            })}
            {/* Small ritual sigils between circles */}
            {[60, 180, 300].map((deg) => {
              const [sx, sy] = polar(48, deg);
              return (
                <circle
                  key={deg}
                  cx={sx}
                  cy={sy}
                  r="4.5"
                  fill="none"
                  stroke={theme.secondary}
                  strokeWidth="1.15"
                />
              );
            })}
            <path
              d={`M ${CX - 9} ${CY + 2} L ${CX - 6} ${CY - 7} L ${CX} ${CY - 1} L ${CX + 6} ${CY - 7} L ${CX + 9} ${CY + 2} Z`}
              fill={theme.accent}
              fillOpacity="0.45"
              stroke={theme.secondary}
              strokeWidth="1.1"
            />
          </g>
        </g>
      )}

      {/* 2. Monochrome Eldritch Star */}
      {config.id === "monochrome_eldritch_star" && (
        <g filter={`url(#${glowId})`}>
          <g style={spinStyle(rotationSpeeds.outerSec, state, speed, paused)}>
            <circle cx={CX} cy={CY} r="88" fill="none" stroke={theme.accent} strokeWidth="2.4" />
            <circle cx={CX} cy={CY} r="82" fill="none" stroke={theme.secondary} strokeWidth="1" />
            {/* 8 spiked white crown points */}
            {Array.from({ length: 8 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 45} ${CX} ${CY})`}>
                <path
                  d={`M ${CX - 11} ${CY - 88} Q ${CX - 4} ${CY - 98} ${CX} ${CY - 111} Q ${CX + 4} ${CY - 98} ${CX + 11} ${CY - 88} Z`}
                  fill="#05070d"
                  stroke={theme.accent}
                  strokeWidth="1.7"
                />
                <circle cx={CX} cy={CY - 96} r="2.2" fill={theme.core} />
              </g>
            ))}
            {/* 8 orbiting rune medallions */}
            {Array.from({ length: 8 }, (_, i) => {
              const [mx, my] = polar(70, i * 45 + 22.5);
              return (
                <g key={i} transform={`translate(${mx}, ${my})`}>
                  <circle r="9.2" fill="#05070d" stroke={theme.accent} strokeWidth="1.25" />
                  <circle r="3" fill="none" stroke={theme.secondary} strokeWidth="1" />
                  <path d="M-4 0H4M0-4V4" stroke={theme.core} strokeWidth="0.9" opacity="0.8" />
                </g>
              );
            })}
          </g>
          {/* 8-point inner star */}
          <g style={spinStyle(rotationSpeeds.middleSec, state, speed, paused)}>
            <polygon
              points={starPoints(58, 28, 8, 22.5)}
              fill="none"
              stroke={theme.accent}
              strokeWidth="1.6"
              {...trace}
            />
            <circle cx={CX} cy={CY} r="58" fill="none" stroke={theme.secondary} strokeWidth="1" />
          </g>
          {/* Central tentacle-eye core */}
          <g style={spinStyle(rotationSpeeds.innerSec, state, speed, paused)}>
            {Array.from({ length: 6 }, (_, i) => (
              <path
                key={i}
                transform={`rotate(${i * 60} ${CX} ${CY})`}
                d={`M ${CX} ${CY - 14} C ${CX - 14} ${CY - 22} ${CX - 6} ${CY - 38} ${CX - 16} ${CY - 44} C ${CX - 2} ${CY - 42} ${CX + 4} ${CY - 28} ${CX + 6} ${CY - 14} Z`}
                fill={theme.accent}
                fillOpacity="0.92"
              />
            ))}
            <circle cx={CX} cy={CY} r="20" fill={theme.accent} stroke="#05070d" strokeWidth="1.6" />
            <path
              d={`M ${CX - 11} ${CY} Q ${CX} ${CY - 9} ${CX + 11} ${CY} Q ${CX} ${CY + 9} ${CX - 11} ${CY} Z`}
              fill="#05070d"
              stroke={theme.core}
              strokeWidth="1.1"
            />
            <ellipse cx={CX} cy={CY} rx="2.2" ry="5.5" fill={theme.core} />
          </g>
        </g>
      )}

      {/* 3. Magenta Hexagram Seal */}
      {config.id === "magenta_hexagram_seal" && (
        <g filter={`url(#${glowId})`}>
          <g style={spinStyle(rotationSpeeds.outerSec, state, speed, paused)}>
            <polygon
              points={polyPoints(104, 12, 0)}
              fill="none"
              stroke={theme.accent}
              strokeWidth="1.8"
            />
            <circle cx={CX} cy={CY} r="96" fill="none" stroke={theme.secondary} strokeWidth="1" />
            <circle
              cx={CX}
              cy={CY}
              r="86"
              fill="none"
              stroke={theme.accent}
              strokeWidth="1.1"
              strokeDasharray="4 6"
            />
          </g>
          <g style={spinStyle(rotationSpeeds.middleSec, state, speed, paused)}>
            <polygon
              points={polyPoints(84, 3, 0)}
              fill="none"
              stroke={theme.secondary}
              strokeWidth="1.7"
              {...trace}
            />
            <polygon
              points={polyPoints(84, 3, 180)}
              fill="none"
              stroke={theme.accent}
              strokeWidth="1.7"
              {...trace}
            />
            {[0, 120, 240].map((deg) => {
              const [gx, gy] = polar(46, deg);
              return (
                <g key={deg} transform={`translate(${gx}, ${gy})`}>
                  <circle r="13" fill="#05070d" stroke={theme.accent} strokeWidth="1.4" />
                  <path d="M-5 -4V4H5V-4M0-4V4" fill="none" stroke={theme.core} strokeWidth="1.3" />
                </g>
              );
            })}
            {[60, 180, 300].map((deg) => {
              const [sx, sy] = polar(46, deg);
              return (
                <polygon
                  key={deg}
                  points={starPoints(11, 3.8, 6, deg)
                    .split(" ")
                    .map((p) => {
                      const [px, py] = p.split(",").map(Number);
                      return `${px - CX + sx},${py - CY + sy}`;
                    })
                    .join(" ")}
                  fill="none"
                  stroke={theme.secondary}
                  strokeWidth="1"
                />
              );
            })}
          </g>
          <g style={spinStyle(rotationSpeeds.innerSec, state, speed, paused)}>
            <circle
              cx={CX}
              cy={CY}
              r="20"
              fill="#05070d"
              stroke={theme.secondary}
              strokeWidth="1.5"
            />
            <path
              d={`M ${CX - 7} ${CY + 6} L ${CX - 4} ${CY - 6} L ${CX} ${CY + 2} L ${CX + 4} ${CY - 6} L ${CX + 7} ${CY + 6}`}
              fill="none"
              stroke={theme.core}
              strokeWidth="1.6"
            />
          </g>
        </g>
      )}

      {/* 4. Violet Pentagram Matrix */}
      {config.id === "violet_pentagram_matrix" && (
        <g filter={`url(#${glowId})`}>
          <g style={spinStyle(rotationSpeeds.outerSec, state, speed, paused)}>
            <circle cx={CX} cy={CY} r="103" fill="none" stroke={theme.accent} strokeWidth="2.1" />
            <circle cx={CX} cy={CY} r="90" fill="none" stroke={theme.secondary} strokeWidth="1.1" />
            <circle
              cx={CX}
              cy={CY}
              r="96.5"
              fill="none"
              stroke={theme.secondary}
              strokeWidth="1"
              strokeDasharray="3 8 6 5"
            />
          </g>
          <g style={spinStyle(rotationSpeeds.middleSec, state, speed, paused)}>
            {/* 5 perimeter rune medallions */}
            {Array.from({ length: 5 }, (_, i) => {
              const deg = i * 72;
              const [rx, ry] = polar(70, deg);
              return (
                <g key={deg} transform={`translate(${rx}, ${ry})`}>
                  <circle r="15" fill="#05070d" stroke={theme.accent} strokeWidth="1.5" />
                  <circle
                    r="11.5"
                    fill="none"
                    stroke={theme.secondary}
                    strokeWidth="0.7"
                    opacity="0.65"
                  />
                  <path
                    d="M-3 6V-6M-3-1L4-5M-3 1L3 5"
                    fill="none"
                    stroke={theme.core}
                    strokeWidth="1.2"
                  />
                </g>
              );
            })}
            {/* Interlocking pentagram star web */}
            <polygon
              points={polyPoints(84, 5, 0)
                .split(" ")
                .filter(Boolean)
                .map((_, i, arr) => arr[(i * 2) % 5])
                .join(" ")}
              fill="none"
              stroke={theme.secondary}
              strokeWidth="1.6"
              {...trace}
            />
            <polygon
              points={polyPoints(52, 5, 36)
                .split(" ")
                .filter(Boolean)
                .map((_, i, arr) => arr[(i * 2) % 5])
                .join(" ")}
              fill="none"
              stroke={theme.accent}
              strokeWidth="1.3"
            />
          </g>
          <g style={spinStyle(rotationSpeeds.innerSec, state, speed, paused)}>
            <circle cx={CX} cy={CY} r="28" fill="none" stroke={theme.secondary} strokeWidth="1" />
            <polygon
              points={starPoints(24, 9, 5, 0)}
              fill={theme.accent}
              fillOpacity="0.22"
              stroke={theme.core}
              strokeWidth="1.2"
            />
          </g>
        </g>
      )}

      {/* 5. White Alchemical Clockwork */}
      {config.id === "white_alchemical_clockwork" && (
        <g filter={`url(#${glowId})`}>
          <g style={spinStyle(rotationSpeeds.outerSec, state, speed, paused)}>
            <circle cx={CX} cy={CY} r="103" fill="none" stroke={theme.accent} strokeWidth="1.8" />
            <circle cx={CX} cy={CY} r="96" fill="none" stroke={theme.secondary} strokeWidth="0.9" />
            <circle
              cx={CX}
              cy={CY}
              r="99.5"
              fill="none"
              stroke={theme.core}
              strokeWidth="0.8"
              strokeDasharray="2 5"
            />
            <circle cx={CX} cy={CY} r="72" fill="none" stroke={theme.accent} strokeWidth="1.2" />
            {/* Intersecting fine orbital arcs */}
            {[0, 90, 180, 270].map((deg) => {
              const [ox, oy] = polar(28, deg);
              return (
                <circle
                  key={deg}
                  cx={ox}
                  cy={oy}
                  r="48"
                  fill="none"
                  stroke={theme.secondary}
                  strokeWidth="0.65"
                  strokeOpacity="0.65"
                />
              );
            })}
          </g>
          <g style={spinStyle(rotationSpeeds.middleSec, state, speed, paused)}>
            {[0, 120, 240].map((deg) => {
              const [nx, ny] = polar(56, deg);
              return (
                <g key={deg} transform={`translate(${nx}, ${ny})`}>
                  <circle r="11" fill="#05070d" stroke={theme.accent} strokeWidth="1.25" />
                  <circle r="4.5" fill="none" stroke={theme.core} strokeWidth="1.2" />
                  <path d="M0 4.5V9M-3 7H3" stroke={theme.core} strokeWidth="1.1" />
                </g>
              );
            })}
            <circle
              cx={CX}
              cy={CY}
              r="34"
              fill="none"
              stroke={theme.accent}
              strokeWidth="1.3"
              {...trace}
            />
          </g>
          <g style={spinStyle(rotationSpeeds.innerSec, state, speed, paused)}>
            <circle cx={CX} cy={CY} r="18" fill="#05070d" stroke={theme.core} strokeWidth="1.5" />
            <circle cx={CX} cy={CY} r="10" fill="none" stroke={theme.secondary} strokeWidth="1" />
            <circle cx={CX} cy={CY} r="3" fill={theme.core} />
          </g>
        </g>
      )}

      {/* 6. Scarlet Dragon Crest */}
      {config.id === "scarlet_dragon_crest" && (
        <g filter={`url(#${glowId})`}>
          <g style={spinStyle(rotationSpeeds.outerSec, state, speed, paused)}>
            {/* 6 jagged scarlet outer blades */}
            {Array.from({ length: 6 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 60} ${CX} ${CY})`}>
                <path
                  d={`M ${CX - 18} ${CY - 90} L ${CX - 8} ${CY - 109} L ${CX} ${CY - 98} L ${CX + 8} ${CY - 109} L ${CX + 18} ${CY - 90} Z`}
                  fill={theme.accent}
                  fillOpacity="0.88"
                  stroke={theme.secondary}
                  strokeWidth="0.9"
                />
              </g>
            ))}
            <circle cx={CX} cy={CY} r="90" fill="none" stroke={theme.accent} strokeWidth="4.2" />
            <circle
              cx={CX}
              cy={CY}
              r="82"
              fill="none"
              stroke={theme.secondary}
              strokeWidth="0.9"
              strokeDasharray="6 5"
            />
            <circle cx={CX} cy={CY} r="74" fill="none" stroke={theme.accent} strokeWidth="2.2" />
          </g>
          <g style={spinStyle(rotationSpeeds.middleSec, state, speed, paused)}>
            <polygon
              points={starPoints(72, 54, 12, 0)}
              fill="none"
              stroke={theme.accent}
              strokeWidth="1.5"
              {...trace}
            />
            <circle
              cx={CX}
              cy={CY}
              r="44"
              fill="#05070d"
              stroke={theme.secondary}
              strokeWidth="2"
            />
          </g>
          {/* Central swirling dragon / flame crest */}
          <g style={spinStyle(rotationSpeeds.innerSec, state, speed, paused)}>
            <circle cx={CX} cy={CY} r="28" fill="none" stroke={theme.accent} strokeWidth="1.8" />
            <path
              d={`M ${CX - 4} ${CY - 19} C ${CX + 14} ${CY - 18} ${CX + 18} ${CY + 4} ${CX + 3} ${CY + 16} C ${CX - 6} ${CY + 8} ${CX + 6} ${CY + 2} ${CX - 2} ${CY - 6} Z`}
              fill={theme.accent}
              stroke={theme.core}
              strokeWidth="0.9"
            />
            <path
              d={`M ${CX + 4} ${CY + 19} C ${CX - 14} ${CY + 18} ${CX - 18} ${CY - 4} ${CX - 3} ${CY - 16} C ${CX + 6} ${CY - 8} ${CX - 6} ${CY - 2} ${CX + 2} ${CY + 6} Z`}
              fill={theme.secondary}
              fillOpacity="0.82"
            />
          </g>
        </g>
      )}

      {/* 7. Crimson Dual-Ring Hexagram */}
      {config.id === "crimson_dual_ring_hexagram" && (
        <g filter={`url(#${glowId})`}>
          <g style={spinStyle(rotationSpeeds.outerSec, state, speed, paused)}>
            <circle cx={CX} cy={CY} r="94" fill="none" stroke={theme.accent} strokeWidth="1.9" />
            <circle
              cx={CX}
              cy={CY}
              r="88"
              fill="none"
              stroke={theme.secondary}
              strokeWidth="0.85"
            />
            {/* 3 corner triad medallions */}
            {[0, 120, 240].map((deg) => {
              const [cx2, cy2] = polar(90, deg);
              return (
                <g key={deg}>
                  <circle
                    cx={cx2}
                    cy={cy2}
                    r="16"
                    fill="#05070d"
                    stroke={theme.secondary}
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={cx2}
                    cy={cy2}
                    r="11"
                    fill="none"
                    stroke={theme.accent}
                    strokeWidth="1"
                  />
                </g>
              );
            })}
          </g>
          <g style={spinStyle(rotationSpeeds.middleSec, state, speed, paused)}>
            <polygon
              points={polyPoints(88, 3, 0)}
              fill="none"
              stroke={theme.core}
              strokeWidth="2.1"
              {...trace}
            />
            <polygon
              points={polyPoints(88, 3, 180)}
              fill="none"
              stroke={theme.secondary}
              strokeWidth="2.1"
              {...trace}
            />
            <polygon
              points={polyPoints(73, 3, 0)}
              fill="none"
              stroke={theme.accent}
              strokeWidth="1"
            />
            <polygon
              points={polyPoints(73, 3, 180)}
              fill="none"
              stroke={theme.accent}
              strokeWidth="1"
            />
          </g>
          <g style={spinStyle(rotationSpeeds.innerSec, state, speed, paused)}>
            <circle
              cx={CX}
              cy={CY}
              r="36"
              fill="#05070d"
              stroke={theme.secondary}
              strokeWidth="1.8"
            />
            <circle cx={CX} cy={CY} r="29" fill="none" stroke={theme.accent} strokeWidth="1.1" />
            <circle cx={CX} cy={CY} r="21" fill="none" stroke={theme.core} strokeWidth="0.9" />
          </g>
        </g>
      )}

      {/* 8. Blood Pentagram Seal */}
      {config.id === "blood_pentagram_seal" && (
        <g filter={`url(#${glowId})`}>
          <g style={spinStyle(rotationSpeeds.outerSec, state, speed, paused)}>
            <circle
              cx={CX}
              cy={CY}
              r="98"
              fill="none"
              stroke={theme.accent}
              strokeWidth="2.2"
              strokeDasharray="10 6 4 6"
            />
            <circle cx={CX} cy={CY} r="86" fill="none" stroke={theme.accent} strokeWidth="2.4" />
            <circle cx={CX} cy={CY} r="73" fill="none" stroke={theme.secondary} strokeWidth="1.1" />
            {Array.from({ length: 16 }, (_, i) => {
              const deg = i * 22.5;
              const [fx, fy] = polar(103, deg);
              return (
                <path
                  key={deg}
                  d={`M ${fx} ${fy} L ${polar(93, deg + 5)[0]} ${polar(93, deg + 5)[1]}`}
                  stroke={theme.secondary}
                  strokeWidth="1.8"
                />
              );
            })}
            {/* Lower seal pillar bar */}
            <rect
              x={CX - 14}
              y={CY + 84}
              width="28"
              height="20"
              fill="#05070d"
              stroke={theme.accent}
              strokeWidth="1.5"
            />
            <path
              d={`M ${CX - 8} ${CY + 84} V ${CY + 104} M ${CX} ${CY + 84} V ${CY + 104} M ${CX + 8} ${CY + 84} V ${CY + 104}`}
              stroke={theme.secondary}
              strokeWidth="1"
            />
          </g>
          {/* Inverted pentagram + 5 cardinal rune glyphs */}
          <g style={spinStyle(rotationSpeeds.middleSec, state, speed, paused)}>
            <polygon
              points={polyPoints(70, 5, 180)
                .split(" ")
                .filter(Boolean)
                .map((_, i, arr) => arr[(i * 2) % 5])
                .join(" ")}
              fill="none"
              stroke={theme.secondary}
              strokeWidth="2"
              {...trace}
            />
            {Array.from({ length: 5 }, (_, i) => {
              const [rx, ry] = polar(48, i * 72);
              return (
                <g key={i} transform={`translate(${rx}, ${ry})`}>
                  <path
                    d="M-5 -5H5M0 -6V6M-4 3H4"
                    fill="none"
                    stroke={theme.core}
                    strokeWidth="1.5"
                  />
                </g>
              );
            })}
          </g>
        </g>
      )}

      {/* 9. Cyan Sun & Crescent */}
      {config.id === "cyan_sun_crescent" && (
        <g filter={`url(#${glowId})`}>
          <g style={spinStyle(rotationSpeeds.outerSec, state, speed, paused)}>
            <circle cx={CX} cy={CY} r="103" fill="none" stroke={theme.accent} strokeWidth="1.6" />
            <circle cx={CX} cy={CY} r="92" fill="none" stroke={theme.secondary} strokeWidth="1" />
            <circle cx={CX} cy={CY} r="72" fill="none" stroke={theme.accent} strokeWidth="1.2" />
            {Array.from({ length: 24 }, (_, i) => {
              const [x1, y1] = polar(92, i * 15);
              const [x2, y2] = polar(103, i * 15);
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={theme.accent}
                  strokeWidth="0.9"
                />
              );
            })}
          </g>
          {/* Central 5-point star */}
          <g style={spinStyle(rotationSpeeds.middleSec, state, speed, paused)}>
            <polygon
              points={starPoints(64, 26, 5, 0)}
              fill={theme.dim}
              fillOpacity="0.22"
              stroke={theme.secondary}
              strokeWidth="1.4"
              {...trace}
            />
          </g>
          {/* Upper-right spiked sun flare & lower-left crescent moon */}
          <g style={spinStyle(rotationSpeeds.innerSec, state, speed, paused)}>
            <g transform={`translate(${CX + 46}, ${CY - 46})`}>
              <polygon
                points={starPoints(28, 12, 12, 0)}
                fill="none"
                stroke={theme.core}
                strokeWidth="1"
              />
              <circle r="11" fill="#05070d" stroke={theme.accent} strokeWidth="1.5" />
            </g>
            <g transform={`translate(${CX - 46}, ${CY + 44})`}>
              <circle r="24" fill="#05070d" stroke={theme.accent} strokeWidth="1.2" />
              <path
                d="M 8 -14 A 18 18 0 1 0 8 14 A 14 14 0 1 1 8 -14 Z"
                fill={theme.accent}
                fillOpacity="0.88"
              />
            </g>
          </g>
        </g>
      )}

      {/* 10. Green Chaos Arrows */}
      {config.id === "green_chaos_arrows" && (
        <g filter={`url(#${glowId})`}>
          <g style={spinStyle(rotationSpeeds.outerSec, state, speed, paused)}>
            {[0, 120, 240].map((deg) => {
              const [ax, ay] = polar(54, deg);
              return (
                <circle
                  key={deg}
                  cx={ax}
                  cy={ay}
                  r="33"
                  fill="none"
                  stroke={theme.accent}
                  strokeWidth="2.8"
                  strokeDasharray="152 58"
                  transform={`rotate(${deg + 20} ${ax} ${ay})`}
                />
              );
            })}
            {[60, 180, 300].map((deg) => {
              const [px, py] = polar(96, deg);
              return <circle key={deg} cx={px} cy={py} r="2.2" fill={theme.core} />;
            })}
          </g>
          <g style={spinStyle(rotationSpeeds.middleSec, state, speed, paused)}>
            {Array.from({ length: 6 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 60} ${CX} ${CY})`}>
                <line
                  x1={CX}
                  y1={CY - 22}
                  x2={CX}
                  y2={CY - 76}
                  stroke={theme.secondary}
                  strokeWidth="3.2"
                  {...trace}
                />
                <polygon
                  points={`${CX},${CY - 84} ${CX - 11},${CY - 64} ${CX + 11},${CY - 64}`}
                  fill={theme.accent}
                />
              </g>
            ))}
          </g>
          <circle cx={CX} cy={CY} r="17" fill="#05070d" stroke={theme.accent} strokeWidth="2.6" />
          <circle cx={CX} cy={CY} r="6.5" fill={theme.core} />
        </g>
      )}

      {/* 11. Gold Celtic Knot */}
      {config.id === "gold_celtic_knot" && (
        <g filter={`url(#${glowId})`}>
          <g style={spinStyle(rotationSpeeds.outerSec, state, speed, paused)}>
            <circle cx={CX} cy={CY} r="96" fill="none" stroke={theme.accent} strokeWidth="3.4" />
            <circle cx={CX} cy={CY} r="88" fill="none" stroke={theme.secondary} strokeWidth="1" />
          </g>
          <g style={spinStyle(rotationSpeeds.middleSec, state, speed, paused)}>
            {[0, 120, 240].map((deg) => (
              <g key={deg} transform={`rotate(${deg} ${CX} ${CY})`}>
                <path
                  d={`M ${CX - 28} ${CY - 96} Q ${CX + 56} ${CY - 72} ${CX + 82} ${CY + 24} Q ${CX + 46} ${CY - 38} ${CX - 36} ${CY - 62} Z`}
                  fill="#05070d"
                  stroke={theme.accent}
                  strokeWidth="2.6"
                  {...trace}
                />
                <path
                  d={`M ${CX - 54} ${CY + 52} Q ${CX - 6} ${CY - 76} ${CX + 58} ${CY - 44}`}
                  fill="none"
                  stroke={theme.secondary}
                  strokeWidth="2.4"
                />
              </g>
            ))}
          </g>
          <g style={spinStyle(rotationSpeeds.innerSec, state, speed, paused)}>
            <circle cx={CX} cy={CY} r="28" fill="none" stroke={theme.core} strokeWidth="2.4" />
            <polygon
              points={starPoints(18, 8, 6, 0)}
              fill="none"
              stroke={theme.accent}
              strokeWidth="1.8"
            />
          </g>
        </g>
      )}

      {/* 12. Solar Orange Triangle */}
      {config.id === "solar_orange_triangle" && (
        <g filter={`url(#${glowId})`}>
          <g style={spinStyle(rotationSpeeds.outerSec, state, speed, paused)}>
            <circle cx={CX} cy={CY} r="99" fill="none" stroke={theme.accent} strokeWidth="4.2" />
            <circle
              cx={CX}
              cy={CY}
              r="86"
              fill="none"
              stroke={theme.secondary}
              strokeWidth="1.2"
              strokeDasharray="6 9"
            />
          </g>
          <g style={spinStyle(rotationSpeeds.middleSec, state, speed, paused)}>
            {/* 3 radial alignment spokes */}
            {[0, 120, 240].map((deg) => {
              const [x2, y2] = polar(99, deg + 60);
              return (
                <line
                  key={deg}
                  x1={CX}
                  y1={CY}
                  x2={x2}
                  y2={y2}
                  stroke={theme.accent}
                  strokeWidth="2.2"
                />
              );
            })}
            <polygon
              points={polyPoints(79, 3, 0)}
              fill="none"
              stroke={theme.secondary}
              strokeWidth="4.4"
              {...trace}
            />
            {[0, 120, 240].map((deg) => {
              const [vx, vy] = polar(48, deg);
              return (
                <g key={deg}>
                  <circle
                    cx={vx}
                    cy={vy}
                    r="12"
                    fill="#05070d"
                    stroke={theme.accent}
                    strokeWidth="2.2"
                  />
                  <circle cx={vx} cy={vy} r="3.5" fill={theme.core} />
                </g>
              );
            })}
          </g>
          <circle cx={CX} cy={CY} r="28" fill="#05070d" stroke={theme.core} strokeWidth="3.2" />
        </g>
      )}

      {/* 13. Amethyst Circuit Mandala */}
      {config.id === "amethyst_circuit_mandala" && (
        <g filter={`url(#${glowId})`}>
          <g style={spinStyle(rotationSpeeds.outerSec, state, speed, paused)}>
            <circle cx={CX} cy={CY} r="102" fill="none" stroke={theme.accent} strokeWidth="2.2" />
            <circle cx={CX} cy={CY} r="94" fill="none" stroke={theme.secondary} strokeWidth="1" />
            {Array.from({ length: 6 }, (_, i) => {
              const deg = i * 60;
              const [nx, ny] = polar(68, deg);
              const [ex, ey] = polar(102, deg);
              return (
                <g key={deg}>
                  <line x1={CX} y1={CY} x2={ex} y2={ey} stroke={theme.accent} strokeWidth="1.5" />
                  <circle
                    cx={nx}
                    cy={ny}
                    r="13.5"
                    fill="#05070d"
                    stroke={theme.secondary}
                    strokeWidth="1.7"
                  />
                  <circle cx={nx} cy={ny} r="5.5" fill={theme.accent} fillOpacity="0.45" />
                </g>
              );
            })}
          </g>
          <g style={spinStyle(rotationSpeeds.middleSec, state, speed, paused)}>
            <polygon
              points={polyPoints(68, 6, 0)}
              fill="none"
              stroke={theme.secondary}
              strokeWidth="1.6"
              {...trace}
            />
            <polygon
              points={polyPoints(46, 6, 30)}
              fill="none"
              stroke={theme.accent}
              strokeWidth="1.3"
            />
            {Array.from({ length: 6 }, (_, i) => {
              const [ox, oy] = polar(46, i * 60 + 30);
              return (
                <circle
                  key={i}
                  cx={ox}
                  cy={oy}
                  r="6.5"
                  fill="#05070d"
                  stroke={theme.core}
                  strokeWidth="1.3"
                />
              );
            })}
          </g>
          <g style={spinStyle(rotationSpeeds.innerSec, state, speed, paused)}>
            <circle
              cx={CX}
              cy={CY}
              r="25"
              fill="#05070d"
              stroke={theme.secondary}
              strokeWidth="2.1"
            />
            <circle cx={CX} cy={CY} r="16" fill="none" stroke={theme.accent} strokeWidth="1.2" />
          </g>
        </g>
      )}

      {/* 14. Emerald Crescent Hexagram */}
      {config.id === "emerald_crescent_hexagram" && (
        <g filter={`url(#${glowId})`}>
          <g style={spinStyle(rotationSpeeds.outerSec, state, speed, paused)}>
            <circle cx={CX} cy={CY} r="101" fill="none" stroke={theme.accent} strokeWidth="3.6" />
            <circle
              cx={CX}
              cy={CY}
              r="91"
              fill="none"
              stroke={theme.secondary}
              strokeWidth="1.2"
              strokeDasharray="5 8"
            />
            <circle cx={CX} cy={CY} r="81" fill="none" stroke={theme.accent} strokeWidth="1.8" />
          </g>
          <g style={spinStyle(rotationSpeeds.middleSec, state, speed, paused)}>
            <polygon
              points={polyPoints(77, 3, 0)}
              fill="none"
              stroke={theme.secondary}
              strokeWidth="2.6"
              {...trace}
            />
            <polygon
              points={polyPoints(77, 3, 180)}
              fill="none"
              stroke={theme.accent}
              strokeWidth="2.6"
              {...trace}
            />
            <circle cx={CX} cy={CY} r="44" fill="none" stroke={theme.secondary} strokeWidth="1.3" />
          </g>
          {/* Luminous crescent moon core */}
          <path
            d={`M ${CX - 6} ${CY - 29} A 30 30 0 1 1 ${CX - 14} ${CY + 27} A 22 22 0 1 0 ${CX - 6} ${CY - 29} Z`}
            fill={theme.core}
            stroke={theme.secondary}
            strokeWidth="1"
          />
        </g>
      )}

      {/* 15. Rose Web Matrix */}
      {config.id === "rose_web_matrix" && (
        <g filter={`url(#${glowId})`}>
          <g style={spinStyle(rotationSpeeds.outerSec, state, speed, paused)}>
            <circle cx={CX} cy={CY} r="102" fill="none" stroke={theme.accent} strokeWidth="1.8" />
            <circle cx={CX} cy={CY} r="94" fill="none" stroke={theme.secondary} strokeWidth="0.9" />
            <circle
              cx={CX}
              cy={CY}
              r="98"
              fill="none"
              stroke={theme.core}
              strokeWidth="0.9"
              strokeDasharray="2 7"
            />
          </g>
          <g style={spinStyle(rotationSpeeds.middleSec, state, speed, paused)}>
            {Array.from({ length: 12 }, (_, i) => {
              const [x1, y1] = polar(90, i * 30);
              return [3, 4, 5].map((step) => {
                const [x2, y2] = polar(90, ((i + step) % 12) * 30);
                return (
                  <line
                    key={`${i}-${step}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={step === 4 ? theme.secondary : theme.accent}
                    strokeWidth="0.7"
                    strokeOpacity={step === 4 ? 0.78 : 0.45}
                  />
                );
              });
            })}
          </g>
          <g style={spinStyle(rotationSpeeds.innerSec, state, speed, paused)}>
            <circle cx={CX} cy={CY} r="15" fill="#05070d" stroke={theme.core} strokeWidth="1.5" />
          </g>
        </g>
      )}

      {/* 16. Aqua Honeycomb Seal */}
      {config.id === "aqua_honeycomb_seal" && (
        <g filter={`url(#${glowId})`}>
          <g style={spinStyle(rotationSpeeds.outerSec, state, speed, paused)}>
            <circle cx={CX} cy={CY} r="102" fill="none" stroke={theme.accent} strokeWidth="2.8" />
            <circle
              cx={CX}
              cy={CY}
              r="93"
              fill="none"
              stroke={theme.secondary}
              strokeWidth="1.1"
              strokeDasharray="6 6"
            />
            <circle cx={CX} cy={CY} r="84" fill="none" stroke={theme.accent} strokeWidth="1.6" />
          </g>
          <g style={spinStyle(rotationSpeeds.middleSec, state, speed, paused)}>
            <polygon
              points={polyPoints(72, 8, 0)}
              fill="none"
              stroke={theme.secondary}
              strokeWidth="1.8"
              {...trace}
            />
            <polygon
              points={polyPoints(72, 8, 22.5)}
              fill="none"
              stroke={theme.accent}
              strokeWidth="1.8"
            />
          </g>
          {/* Hexagonal honeycomb lattice core */}
          <g style={spinStyle(rotationSpeeds.innerSec, state, speed, paused)}>
            <polygon
              points={polyPoints(18, 6, 30)}
              fill="none"
              stroke={theme.core}
              strokeWidth="1.5"
            />
            {Array.from({ length: 6 }, (_, i) => {
              const [hx, hy] = polar(31, i * 60);
              return (
                <polygon
                  key={i}
                  points={polyPoints(18, 6, 30)
                    .split(" ")
                    .map((p) => {
                      const [px, py] = p.split(",").map(Number);
                      return `${px - CX + hx},${py - CY + hy}`;
                    })
                    .join(" ")}
                  fill={theme.dim}
                  fillOpacity="0.18"
                  stroke={theme.accent}
                  strokeWidth="1.2"
                />
              );
            })}
          </g>
        </g>
      )}

      {/* 17. Indigo Yin-Yang Lattice */}
      {config.id === "indigo_yinyang_lattice" && (
        <g filter={`url(#${glowId})`}>
          <g style={spinStyle(rotationSpeeds.outerSec, state, speed, paused)}>
            <circle cx={CX} cy={CY} r="102" fill="none" stroke={theme.accent} strokeWidth="2.2" />
            <circle cx={CX} cy={CY} r="76" fill="none" stroke={theme.secondary} strokeWidth="1.2" />
            {/* Woven diamond chord ring */}
            {Array.from({ length: 16 }, (_, i) => {
              const [x1, y1] = polar(101, i * 22.5);
              const [x2, y2] = polar(76, (i + 1) * 22.5);
              const [x3, y3] = polar(76, (i - 1) * 22.5);
              return (
                <g key={i} stroke={theme.secondary} strokeWidth="0.95" opacity="0.82">
                  <line x1={x1} y1={y1} x2={x2} y2={y2} />
                  <line x1={x1} y1={y1} x2={x3} y2={y3} />
                </g>
              );
            })}
          </g>
          {/* Bold indigo/white yin-yang core */}
          <g style={spinStyle(rotationSpeeds.innerSec, state, speed, paused)}>
            <circle cx={CX} cy={CY} r="64" fill="#05070d" stroke={theme.core} strokeWidth="2.1" />
            <path
              d={`M ${CX} ${CY - 64} A 64 64 0 0 1 ${CX} ${CY + 64} A 32 32 0 0 1 ${CX} ${CY} A 32 32 0 0 0 ${CX} ${CY - 64} Z`}
              fill={theme.core}
            />
            <circle cx={CX} cy={CY - 32} r="9" fill="#05070d" />
            <circle cx={CX} cy={CY + 32} r="9" fill={theme.core} />
          </g>
        </g>
      )}
    </g>
  );
}

/**
 * Compact `viewBox="0 0 32 32"` monochrome `currentColor` glyphs so all 17 casting emblems
 * render crisply inside Minimal, Classic, Manga, and Nexus badge chrome.
 */
export function CastingCompactGlyph({ id }: { id: CastingEmblemId }) {
  switch (id) {
    case "crimson_eye_ritual":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.3" />
          <path d="M10 6.5Q16 2.5 22 6.5Q16 10.5 10 6.5Z" strokeWidth="1.15" />
          <circle cx="16" cy="13.2" r="3" strokeWidth="1.1" />
          <circle cx="12.5" cy="19.8" r="3" strokeWidth="1.1" />
          <circle cx="19.5" cy="19.8" r="3" strokeWidth="1.1" />
        </>
      );
    case "monochrome_eldritch_star":
      return (
        <>
          <polygon
            points={starPoints(13.5, 9, 8, 0).replace(
              /(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)/g,
              (_, x, y) =>
                `${((+x - CX) / 10 + 16).toFixed(1)},${((+y - CY) / 10 + 16).toFixed(1)}`,
            )}
            strokeWidth="1.2"
          />
          <circle
            cx="16"
            cy="16"
            r="4.5"
            fill="currentColor"
            fillOpacity="0.28"
            strokeWidth="1.2"
          />
          <ellipse cx="16" cy="16" rx="1.1" ry="2.4" fill="currentColor" stroke="none" />
        </>
      );
    case "magenta_hexagram_seal":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.25" />
          <polygon points="16,5 25.5,21.5 6.5,21.5" strokeWidth="1.2" />
          <polygon points="16,27 6.5,10.5 25.5,10.5" strokeWidth="1.2" />
          <circle cx="16" cy="16" r="2.8" fill="currentColor" stroke="none" />
        </>
      );
    case "violet_pentagram_matrix":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.3" />
          <polygon points="16,5.5 22,24.5 6,12.5 26,12.5 10,24.5" strokeWidth="1.2" />
          <circle cx="16" cy="16" r="3" strokeWidth="1" />
        </>
      );
    case "white_alchemical_clockwork":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.2" />
          <circle cx="16" cy="16" r="8" strokeWidth="1" strokeDasharray="3 2" />
          <circle cx="16" cy="16" r="3" fill="currentColor" fillOpacity="0.3" strokeWidth="1.1" />
          <circle cx="16" cy="6" r="1.8" strokeWidth="1.1" />
          <circle cx="24.5" cy="21" r="1.8" strokeWidth="1.1" />
          <circle cx="7.5" cy="21" r="1.8" strokeWidth="1.1" />
        </>
      );
    case "scarlet_dragon_crest":
      return (
        <>
          <circle cx="16" cy="16" r="10.5" strokeWidth="1.6" />
          <path
            d="M16 2.5l2 3.5h-4ZM29.5 16l-3.5 2v-4ZM16 29.5l-2-3.5h4ZM2.5 16l3.5-2v4Z"
            fill="currentColor"
            stroke="none"
          />
          <path
            d="M15 10.5c4 1 5 6 0 11 2-3-2-5 0-11Z"
            fill="currentColor"
            fillOpacity="0.35"
            strokeWidth="1.2"
          />
        </>
      );
    case "crimson_dual_ring_hexagram":
      return (
        <>
          <circle cx="16" cy="16" r="12" strokeWidth="1.2" />
          <polygon points="16,4.5 26,22 6,22" strokeWidth="1.25" />
          <polygon points="16,27.5 6,10 26,10" strokeWidth="1.25" />
          <circle cx="16" cy="4.5" r="2.2" strokeWidth="1" />
          <circle cx="26" cy="22" r="2.2" strokeWidth="1" />
          <circle cx="6" cy="22" r="2.2" strokeWidth="1" />
        </>
      );
    case "blood_pentagram_seal":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.35" strokeDasharray="3 1.5" />
          <polygon points="16,26.5 22,7.5 6,19.5 26,19.5 10,7.5" strokeWidth="1.25" />
        </>
      );
    case "cyan_sun_crescent":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.2" />
          <polygon
            points="16,7 18.8,13 25,13.5 20.2,17.8 21.6,24 16,20.8 10.4,24 11.8,17.8 7,13.5 13.2,13"
            strokeWidth="1.1"
          />
          <circle cx="23" cy="9" r="2.2" fill="currentColor" stroke="none" />
        </>
      );
    case "green_chaos_arrows":
      return (
        <>
          <circle cx="16" cy="16" r="4" strokeWidth="1.3" />
          <path
            d="M16 12V4.5M13.5 7L16 4.5 18.5 7M19.5 18l6.5 4M22.5 23l3.5-1-1-3.5M12.5 18l-6.5 4M9.5 23L6 22l1-3.5"
            strokeWidth="1.4"
          />
        </>
      );
    case "gold_celtic_knot":
      return (
        <>
          <circle cx="16" cy="16" r="12" strokeWidth="1.4" />
          <path
            d="M16 5.5c6 3.5 6 11.5 0 15-6-3.5-6-11.5 0-15ZM7.5 21c5-5 12-5 17 0-5 5-12 5-17 0Z"
            strokeWidth="1.2"
          />
        </>
      );
    case "solar_orange_triangle":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.45" />
          <polygon points="16,6 25.5,22.5 6.5,22.5" strokeWidth="1.35" />
          <circle cx="16" cy="17.5" r="3.2" strokeWidth="1.2" />
        </>
      );
    case "amethyst_circuit_mandala":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.25" />
          <polygon points="16,7 24,11.5 24,20.5 16,25 8,20.5 8,11.5" strokeWidth="1.15" />
          <circle
            cx="16"
            cy="16"
            r="3.2"
            fill="currentColor"
            fillOpacity="0.28"
            strokeWidth="1.15"
          />
        </>
      );
    case "emerald_crescent_hexagram":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.35" />
          <polygon points="16,6 25,21 7,21" strokeWidth="1.1" />
          <polygon points="16,26 7,11 25,11" strokeWidth="1.1" />
          <path d="M14.5 11.5a5 5 0 1 1 0 9 3.7 3.7 0 1 0 0-9Z" fill="currentColor" stroke="none" />
        </>
      );
    case "rose_web_matrix":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.25" />
          <path
            d="M16 3.5l9 20-18-12 18 0-18 12ZM3.5 16l20-9-12 18 0-18 12 18Z"
            strokeWidth="0.75"
            opacity="0.82"
          />
          <circle cx="16" cy="16" r="2.2" strokeWidth="1.1" />
        </>
      );
    case "aqua_honeycomb_seal":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.3" />
          <polygon
            points="16,6.5 24.5,11.5 24.5,20.5 16,25.5 7.5,20.5 7.5,11.5"
            strokeWidth="1.2"
          />
          <polygon
            points="16,12 19.5,14 19.5,18 16,20 12.5,18 12.5,14"
            fill="currentColor"
            fillOpacity="0.28"
            strokeWidth="1.1"
          />
        </>
      );
    case "indigo_yinyang_lattice":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.3" strokeDasharray="2.5 2" />
          <circle cx="16" cy="16" r="8" strokeWidth="1.25" />
          <path
            d="M16 8a8 8 0 0 1 0 16 4 4 0 0 1 0-8 4 4 0 0 0 0-8Z"
            fill="currentColor"
            stroke="none"
          />
          <circle cx="16" cy="12" r="1.2" fill="#05070d" stroke="none" />
          <circle cx="16" cy="20" r="1.2" fill="currentColor" stroke="none" />
        </>
      );
  }
}
