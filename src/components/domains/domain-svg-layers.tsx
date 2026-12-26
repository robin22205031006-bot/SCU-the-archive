import type { CSSProperties } from "react";
import type { DomainConfig, DomainId, DomainState } from "@/data/domains";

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

function spinStyle(seconds: number, multiplier: number, paused: boolean): CSSProperties {
  if (!seconds || paused) return { transformOrigin: `${CX}px ${CY}px` };
  const dir = seconds < 0 ? "reverse" : "normal";
  const dur = Math.max(2.4, Math.abs(seconds) / multiplier);
  return {
    transformOrigin: `${CX}px ${CY}px`,
    animation: `domain-spin ${dur.toFixed(2)}s linear infinite ${dir}`,
  };
}

function stateSpeedMultiplier(state: DomainState, speed: number): number {
  const stateFactor = state === "expansion" ? 2.6 : state === "charging" ? 1.7 : 1;
  return Math.max(0.1, speed) * stateFactor;
}

function YinYangMark({
  cx,
  cy,
  r,
  light = "#f8fafc",
  dark = "#05070d",
  stroke = "#93c5fd",
}: {
  cx: number;
  cy: number;
  r: number;
  light?: string;
  dark?: string;
  stroke?: string;
}) {
  const hr = r / 2;
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={dark}
        stroke={stroke}
        strokeWidth={Math.max(0.8, r * 0.08)}
      />
      <path
        d={`M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A ${hr} ${hr} 0 0 1 ${cx} ${cy} A ${hr} ${hr} 0 0 0 ${cx} ${cy - r} Z`}
        fill={light}
      />
      <circle cx={cx} cy={cy - hr} r={r * 0.16} fill={dark} />
      <circle cx={cx} cy={cy + hr} r={r * 0.16} fill={light} />
    </g>
  );
}

/** High-craft living vector SVG layers (`viewBox="0 0 240 240"`) for all 8 SCU Domain emblems. */
export function DomainSvgArtwork({
  domain,
  state,
  speed = 1,
  staticMode = false,
  uid,
}: {
  domain: DomainConfig;
  state: DomainState;
  speed?: number;
  staticMode?: boolean;
  uid: string;
}) {
  const { palette, rotationSpeeds } = domain;
  const mult = stateSpeedMultiplier(state, speed);
  const paused = staticMode || speed <= 0;
  const glowId = `${uid}-glow`;
  const coreGradId = `${uid}-core`;

  const ringOpacity = state === "expansion" ? 0.96 : state === "charging" ? 0.88 : 0.78;

  return (
    <g className="domain-svg-root" data-domain-state={state}>
      <defs>
        <radialGradient id={coreGradId} cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={palette.core}
            stopOpacity={state === "expansion" ? 0.72 : 0.44}
          />
          <stop
            offset="38%"
            stopColor={palette.primary}
            stopOpacity={state === "expansion" ? 0.34 : 0.18}
          />
          <stop offset="100%" stopColor={palette.dim} stopOpacity="0" />
        </radialGradient>
        <filter id={glowId} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation={state === "expansion" ? "2.6" : "1.5"} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Ambient core aura */}
      <circle cx={CX} cy={CY} r={state === "expansion" ? 114 : 96} fill={`url(#${coreGradId})`} />

      {domain.id === "cyan_sigil" && (
        <g filter={`url(#${glowId})`} strokeLinecap="round" strokeLinejoin="round">
          {/* Outer concentric runic rings & ticks */}
          <g style={spinStyle(rotationSpeeds.outerSec, mult, paused)}>
            <circle
              cx={CX}
              cy={CY}
              r="106"
              fill="none"
              stroke={palette.primary}
              strokeWidth="1.6"
              strokeOpacity={ringOpacity}
            />
            <circle
              cx={CX}
              cy={CY}
              r="101.5"
              fill="none"
              stroke={palette.secondary}
              strokeWidth="0.7"
              strokeOpacity="0.65"
            />
            <circle
              cx={CX}
              cy={CY}
              r="98"
              fill="none"
              stroke={palette.primary}
              strokeWidth="0.8"
              strokeDasharray="3 5"
              strokeOpacity="0.65"
            />
            <circle
              cx={CX}
              cy={CY}
              r="79"
              fill="none"
              stroke={palette.primary}
              strokeWidth="1.35"
              strokeOpacity="0.82"
            />
            <circle
              cx={CX}
              cy={CY}
              r="75.5"
              fill="none"
              stroke={palette.secondary}
              strokeWidth="0.6"
              strokeOpacity="0.45"
            />
            {/* 4 cardinal glyph medallions matching reference (N=cross-F, E=T-curve, S=N-rune, W=F-rune) */}
            {[0, 90, 180, 270].map((deg, idx) => {
              const [mx, my] = polar(90, deg);
              return (
                <g key={deg} transform={`translate(${mx}, ${my})`}>
                  <circle r="10.2" fill="#05070d" stroke={palette.secondary} strokeWidth="1.15" />
                  <circle
                    r="8.2"
                    fill="none"
                    stroke={palette.primary}
                    strokeWidth="0.55"
                    strokeOpacity="0.55"
                  />
                  {idx === 0 && (
                    <path
                      d="M-3.5-3.2H3.5M0-4.2V4.5M-2.6 0.2H2.8"
                      fill="none"
                      stroke={palette.core}
                      strokeWidth="1.2"
                    />
                  )}
                  {idx === 1 && (
                    <path
                      d="M-3.8-2.4C-2.8-4.2 3-4.2 3.8-2.2M0.2-3.4V3.8C0.2 4.8-1.4 4.8-1.8 3.6"
                      fill="none"
                      stroke={palette.core}
                      strokeWidth="1.2"
                    />
                  )}
                  {idx === 2 && (
                    <path
                      d="M-3.2 4V-3.8L3.2 4V-3.8"
                      fill="none"
                      stroke={palette.core}
                      strokeWidth="1.2"
                    />
                  )}
                  {idx === 3 && (
                    <path
                      d="M-2.4 4.4V-4H3.2M-2.4 0.2H2"
                      fill="none"
                      stroke={palette.core}
                      strokeWidth="1.2"
                    />
                  )}
                </g>
              );
            })}
            {/* Fine decorative arc dots between medallions */}
            {Array.from({ length: 16 }, (_, i) => {
              const deg = 22.5 + i * 22.5;
              if (deg % 90 === 0) return null;
              const [dx, dy] = polar(90, deg);
              return (
                <circle key={deg} cx={dx} cy={dy} r="1.05" fill={palette.secondary} opacity="0.7" />
              );
            })}
          </g>

          {/* Counter-rotating octagram + square lattice */}
          <g style={spinStyle(rotationSpeeds.middleSec, mult, paused)}>
            <polygon
              points={polyPoints(70, 4, 0)}
              fill="none"
              stroke={palette.primary}
              strokeWidth="1.25"
              strokeOpacity="0.86"
            />
            <polygon
              points={polyPoints(70, 4, 45)}
              fill="none"
              stroke={palette.secondary}
              strokeWidth="1.15"
              strokeOpacity="0.78"
            />
            <polygon
              points={polyPoints(58, 8, 22.5)}
              fill="none"
              stroke={palette.primary}
              strokeWidth="0.7"
              strokeOpacity="0.5"
              strokeDasharray="6 4"
            />
            <circle
              cx={CX}
              cy={CY}
              r="50"
              fill="none"
              stroke={palette.primary}
              strokeWidth="0.95"
              strokeOpacity="0.62"
            />
          </g>

          {/* Inner hexagram star */}
          <g style={spinStyle(rotationSpeeds.innerSec, mult, paused)}>
            <polygon
              points={polyPoints(44, 3, 0)}
              fill={palette.dim}
              fillOpacity="0.16"
              stroke={palette.secondary}
              strokeWidth="1.35"
            />
            <polygon
              points={polyPoints(44, 3, 180)}
              fill={palette.dim}
              fillOpacity="0.16"
              stroke={palette.primary}
              strokeWidth="1.35"
            />
          </g>

          {/* Central mini hexagram core */}
          <g
            style={{
              ...spinStyle(rotationSpeeds.coreSec, mult, paused),
              ...(paused ? {} : { opacity: state === "expansion" ? 1 : 0.92 }),
            }}
          >
            <circle
              cx={CX}
              cy={CY}
              r="19"
              fill="#05070d"
              fillOpacity="0.75"
              stroke={palette.secondary}
              strokeWidth="0.95"
            />
            <polygon
              points={polyPoints(16, 3, 0)}
              fill="none"
              stroke={palette.core}
              strokeWidth="1.2"
            />
            <polygon
              points={polyPoints(16, 3, 180)}
              fill="none"
              stroke={palette.core}
              strokeWidth="1.2"
            />
            <circle cx={CX} cy={CY} r="2.6" fill={palette.core} />
          </g>
        </g>
      )}

      {domain.id === "violet_lotus" && (
        <g filter={`url(#${glowId})`} strokeLinecap="round" strokeLinejoin="round">
          {/* Fine outer orbital rings */}
          <g style={spinStyle(rotationSpeeds.outerSec, mult, paused)}>
            <circle
              cx={CX}
              cy={CY}
              r="106"
              fill="none"
              stroke={palette.primary}
              strokeWidth="1.5"
              strokeOpacity={ringOpacity}
            />
            <circle
              cx={CX}
              cy={CY}
              r="102"
              fill="none"
              stroke={palette.secondary}
              strokeWidth="0.65"
              strokeOpacity="0.58"
            />
            <circle
              cx={CX}
              cy={CY}
              r="96"
              fill="none"
              stroke={palette.primary}
              strokeWidth="0.75"
              strokeDasharray="1.8 6.4"
              strokeOpacity="0.7"
            />
            {Array.from({ length: 12 }, (_, i) => {
              const [sx, sy] = polar(76 + (i % 3) * 7, i * 30 + 15);
              return (
                <circle
                  key={i}
                  cx={sx}
                  cy={sy}
                  r={i % 2 === 0 ? 1.15 : 0.8}
                  fill={palette.core}
                  opacity="0.78"
                />
              );
            })}
          </g>

          {/* Secondary interleaved petal layer */}
          <g
            style={spinStyle(rotationSpeeds.middleSec, mult, paused)}
            className={paused ? undefined : "domain-lotus-breathe-slow"}
          >
            {Array.from({ length: 8 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 45 + 22.5} ${CX} ${CY})`}>
                <path
                  d={`M ${CX} ${CY} C ${CX - 22} ${CY - 28} ${CX - 24} ${CY - 66} ${CX} ${CY - 88} C ${CX + 24} ${CY - 66} ${CX + 22} ${CY - 28} ${CX} ${CY} Z`}
                  fill={palette.dim}
                  fillOpacity="0.14"
                  stroke={palette.primary}
                  strokeWidth="1.05"
                  strokeOpacity="0.72"
                />
                <path
                  d={`M ${CX} ${CY} C ${CX - 11} ${CY - 24} ${CX - 12} ${CY - 52} ${CX} ${CY - 70} C ${CX + 12} ${CY - 52} ${CX + 11} ${CY - 24} ${CX} ${CY} Z`}
                  fill="none"
                  stroke={palette.secondary}
                  strokeWidth="0.6"
                  strokeOpacity="0.52"
                />
              </g>
            ))}
          </g>

          {/* Primary 8-petal sacred lotus mandala */}
          <g
            style={spinStyle(rotationSpeeds.innerSec, mult, paused)}
            className={paused ? undefined : "domain-lotus-breathe"}
          >
            {Array.from({ length: 8 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 45} ${CX} ${CY})`}>
                <path
                  d={`M ${CX} ${CY} C ${CX - 26} ${CY - 30} ${CX - 28} ${CY - 72} ${CX} ${CY - 98} C ${CX + 28} ${CY - 72} ${CX + 26} ${CY - 30} ${CX} ${CY} Z`}
                  fill={palette.primary}
                  fillOpacity="0.11"
                  stroke={palette.secondary}
                  strokeWidth="1.35"
                />
                <path
                  d={`M ${CX} ${CY} C ${CX - 16} ${CY - 24} ${CX - 18} ${CY - 58} ${CX} ${CY - 82} C ${CX + 18} ${CY - 58} ${CX + 16} ${CY - 24} ${CX} ${CY} Z`}
                  fill="none"
                  stroke={palette.primary}
                  strokeWidth="0.85"
                  strokeOpacity="0.8"
                />
                <path
                  d={`M ${CX} ${CY} L ${CX} ${CY - 90}`}
                  stroke={palette.core}
                  strokeWidth="0.5"
                  strokeOpacity="0.45"
                />
                <circle cx={CX} cy={CY - 98} r="1.4" fill={palette.core} />
              </g>
            ))}
          </g>

          {/* Luminous center star-point hub */}
          <g style={spinStyle(rotationSpeeds.coreSec, mult, paused)}>
            <circle
              cx={CX}
              cy={CY}
              r="10"
              fill={palette.primary}
              fillOpacity="0.28"
              stroke={palette.core}
              strokeWidth="0.8"
            />
            <polygon points={starPoints(14, 3.2, 8, 0)} fill={palette.core} fillOpacity="0.9" />
            <circle cx={CX} cy={CY} r="3.4" fill="#ffffff" />
          </g>
        </g>
      )}

      {domain.id === "dual_polarity_core" && (
        <g filter={`url(#${glowId})`} strokeLinecap="round" strokeLinejoin="round">
          {/* Outer 8-point spiked sovereign crown & filigree scroll ring */}
          <g style={spinStyle(rotationSpeeds.outerSec, mult, paused)}>
            <circle cx={CX} cy={CY} r="94" fill="none" stroke={palette.primary} strokeWidth="1.8" />
            <circle
              cx={CX}
              cy={CY}
              r="90"
              fill="none"
              stroke={palette.secondary}
              strokeWidth="0.7"
              strokeOpacity="0.65"
            />
            <circle
              cx={CX}
              cy={CY}
              r="69"
              fill="none"
              stroke={palette.primary}
              strokeWidth="1.4"
              strokeOpacity="0.88"
            />
            <circle
              cx={CX}
              cy={CY}
              r="65"
              fill="none"
              stroke={palette.secondary}
              strokeWidth="0.65"
              strokeOpacity="0.55"
            />
            {/* 8 outer crown spikes */}
            {Array.from({ length: 8 }, (_, i) => {
              const deg = i * 45;
              const isCard = i % 2 === 0;
              return (
                <g key={deg} transform={`rotate(${deg} ${CX} ${CY})`}>
                  <path
                    d={
                      isCard
                        ? `M ${CX - 9} ${CY - 93} Q ${CX - 3} ${CY - 102} ${CX} ${CY - 112} Q ${CX + 3} ${CY - 102} ${CX + 9} ${CY - 93}`
                        : `M ${CX - 6} ${CY - 93} Q ${CX - 1} ${CY - 100} ${CX + 2} ${CY - 106} Q ${CX + 3} ${CY - 99} ${CX + 6} ${CY - 93}`
                    }
                    fill="#05070d"
                    stroke={palette.secondary}
                    strokeWidth={isCard ? 1.35 : 1.05}
                  />
                </g>
              );
            })}
            {/* Scrollwork filigree arches between medallions */}
            {[45, 135, 225, 315].map((deg) => (
              <g key={deg} transform={`rotate(${deg} ${CX} ${CY})`}>
                <path
                  d={`M ${CX - 28} ${CY - 74} C ${CX - 16} ${CY - 86} ${CX + 16} ${CY - 86} ${CX + 28} ${CY - 74}`}
                  fill="none"
                  stroke={palette.primary}
                  strokeWidth="1.15"
                  strokeOpacity="0.82"
                />
                <path
                  d={`M ${CX - 14} ${CY - 74} C ${CX - 8} ${CY - 82} ${CX - 2} ${CY - 69} ${CX} ${CY - 76} C ${CX + 2} ${CY - 69} ${CX + 8} ${CY - 82} ${CX + 14} ${CY - 74}`}
                  fill="none"
                  stroke={palette.secondary}
                  strokeWidth="0.9"
                  strokeOpacity="0.72"
                />
                <circle
                  cx={CX}
                  cy={CY - 83}
                  r="2.2"
                  fill="#05070d"
                  stroke={palette.secondary}
                  strokeWidth="0.9"
                />
              </g>
            ))}
            {/* 4 cardinal Yin-Yang polarity medallions */}
            {[0, 90, 180, 270].map((deg, idx) => {
              const [mx, my] = polar(81.5, deg);
              return (
                <g key={deg}>
                  <circle
                    cx={mx}
                    cy={my}
                    r="13.5"
                    fill="#05070d"
                    stroke={palette.secondary}
                    strokeWidth="1.2"
                  />
                  <g transform={`rotate(${idx * 90} ${mx} ${my})`}>
                    <YinYangMark cx={mx} cy={my} r={10.8} stroke={palette.primary} />
                  </g>
                </g>
              );
            })}
          </g>

          {/* 12-point radiant starburst */}
          <g style={spinStyle(rotationSpeeds.innerSec, mult, paused)}>
            <polygon
              points={starPoints(59, 41, 12, 0)}
              fill={palette.dim}
              fillOpacity="0.32"
              stroke={palette.secondary}
              strokeWidth="1.2"
            />
            <polygon
              points={starPoints(51, 35, 12, 15)}
              fill="none"
              stroke={palette.primary}
              strokeWidth="0.7"
              strokeOpacity="0.6"
            />
            <circle
              cx={CX}
              cy={CY}
              r="36"
              fill="#05070d"
              fillOpacity="0.68"
              stroke={palette.secondary}
              strokeWidth="1.1"
            />
            <circle
              cx={CX}
              cy={CY}
              r="31.5"
              fill="none"
              stroke={palette.primary}
              strokeWidth="0.9"
              strokeDasharray="4 3"
            />
          </g>

          {/* Rotating Yin-Yang sovereign core */}
          <g style={spinStyle(rotationSpeeds.coreSec, mult, paused)}>
            <circle
              cx={CX}
              cy={CY}
              r="24"
              fill={palette.primary}
              fillOpacity="0.24"
              stroke={palette.core}
              strokeWidth="1.35"
            />
            <YinYangMark
              cx={CX}
              cy={CY}
              r={19.5}
              light="#ffffff"
              dark={palette.dim}
              stroke={palette.core}
            />
          </g>
        </g>
      )}

      {domain.id === "crimson_flame" && (
        <g filter={`url(#${glowId})`} strokeLinecap="round" strokeLinejoin="round">
          {/* Outer runic script ring */}
          <g style={spinStyle(rotationSpeeds.outerSec, mult, paused)}>
            <circle
              cx={CX}
              cy={CY}
              r="106"
              fill="none"
              stroke={palette.primary}
              strokeWidth="1.8"
              strokeOpacity={ringOpacity}
            />
            <circle
              cx={CX}
              cy={CY}
              r="101"
              fill="none"
              stroke={palette.secondary}
              strokeWidth="0.7"
              strokeOpacity="0.58"
            />
            <circle
              cx={CX}
              cy={CY}
              r="80"
              fill="none"
              stroke={palette.primary}
              strokeWidth="1.3"
              strokeOpacity="0.82"
            />
            {/* Stylized cursive runic script strokes around the outer band */}
            {Array.from({ length: 18 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 20} ${CX} ${CY})`}>
                <path
                  d={
                    i % 3 === 0
                      ? `M ${CX - 4} ${CY - 90} C ${CX - 1} ${CY - 96} ${CX + 3} ${CY - 86} ${CX + 5} ${CY - 93}`
                      : i % 3 === 1
                        ? `M ${CX - 3} ${CY - 87} L ${CX + 1} ${CY - 95} M ${CX - 2} ${CY - 91} C ${CX + 3} ${CY - 94} ${CX + 4} ${CY - 88} ${CX + 1} ${CY - 86}`
                        : `M ${CX - 3} ${CY - 93} Q ${CX} ${CY - 86} ${CX + 4} ${CY - 92}`
                  }
                  fill="none"
                  stroke={palette.secondary}
                  strokeWidth="1.05"
                  strokeOpacity="0.78"
                />
              </g>
            ))}
          </g>

          {/* Counter-rotating hexagram star */}
          <g style={spinStyle(rotationSpeeds.middleSec, mult, paused)}>
            <circle
              cx={CX}
              cy={CY}
              r="72"
              fill="none"
              stroke={palette.dim}
              strokeWidth="0.8"
              strokeOpacity="0.7"
            />
            <polygon
              points={polyPoints(73, 3, 0)}
              fill={palette.dim}
              fillOpacity="0.14"
              stroke={palette.primary}
              strokeWidth="1.45"
            />
            <polygon
              points={polyPoints(73, 3, 180)}
              fill={palette.dim}
              fillOpacity="0.14"
              stroke={palette.secondary}
              strokeWidth="1.35"
            />
            <polygon
              points={polyPoints(62, 3, 0)}
              fill="none"
              stroke={palette.primary}
              strokeWidth="0.65"
              strokeOpacity="0.55"
            />
            <polygon
              points={polyPoints(62, 3, 180)}
              fill="none"
              stroke={palette.primary}
              strokeWidth="0.65"
              strokeOpacity="0.55"
            />
          </g>

          {/* Inner flame medallion & flickering twin-tongue flame glyph */}
          <circle
            cx={CX}
            cy={CY}
            r="36"
            fill="#05070d"
            fillOpacity="0.82"
            stroke={palette.primary}
            strokeWidth="1.4"
          />
          <circle
            cx={CX}
            cy={CY}
            r="31.5"
            fill="none"
            stroke={palette.secondary}
            strokeWidth="0.7"
            strokeOpacity="0.55"
            strokeDasharray="3 3"
          />
          <g
            style={{ transformOrigin: `${CX}px ${CY + 16}px` }}
            className={paused ? undefined : "domain-flame-flicker"}
          >
            <path
              d={`M ${CX} ${CY - 23} C ${CX + 5} ${CY - 12} ${CX + 17} ${CY - 6} ${CX + 17} ${CY + 9} C ${CX + 17} ${CY + 20} ${CX + 9} ${CY + 26} ${CX} ${CY + 26} C ${CX - 10} ${CY + 26} ${CX - 17} ${CY + 19} ${CX - 17} ${CY + 8} C ${CX - 17} ${CY - 2} ${CX - 11} ${CY - 7} ${CX - 8} ${CY - 14} C ${CX - 7} ${CY - 7} ${CX - 3} ${CY - 6} ${CX - 2} ${CY - 1} C ${CX - 4} ${CY - 10} ${CX - 1} ${CY - 17} ${CX} ${CY - 23} Z`}
              fill={palette.primary}
              fillOpacity="0.28"
              stroke={palette.secondary}
              strokeWidth="1.5"
            />
            <path
              d={`M ${CX + 1} ${CY - 8} C ${CX + 5} ${CY - 1} ${CX + 9} ${CY + 4} ${CX + 8} ${CY + 12} C ${CX + 7} ${CY + 18} ${CX + 3} ${CY + 21} ${CX} ${CY + 21} C ${CX - 5} ${CY + 21} ${CX - 8} ${CY + 16} ${CX - 7} ${CY + 9} C ${CX - 6} ${CY + 3} ${CX - 1} ${CY} ${CX + 1} ${CY - 8} Z`}
              fill={palette.core}
              fillOpacity="0.72"
              stroke={palette.core}
              strokeWidth="0.9"
            />
          </g>
        </g>
      )}

      {domain.id === "arcane_aqua_seal" && (
        <g filter={`url(#${glowId})`} strokeLinecap="round" strokeLinejoin="round">
          {/* Outer calibration rings with degree ticks */}
          <g style={spinStyle(rotationSpeeds.outerSec, mult, paused)}>
            <circle
              cx={CX}
              cy={CY}
              r="106"
              fill="none"
              stroke={palette.primary}
              strokeWidth="1.8"
              strokeOpacity={ringOpacity}
            />
            <circle
              cx={CX}
              cy={CY}
              r="101"
              fill="none"
              stroke={palette.secondary}
              strokeWidth="0.7"
              strokeOpacity="0.6"
            />
            <circle
              cx={CX}
              cy={CY}
              r="94"
              fill="none"
              stroke={palette.primary}
              strokeWidth="0.95"
              strokeOpacity="0.72"
            />
            {Array.from({ length: 36 }, (_, i) => {
              const deg = i * 10;
              const len = i % 3 === 0 ? 7 : 3.5;
              const [x1, y1] = polar(101 - len, deg);
              const [x2, y2] = polar(101, deg);
              return (
                <line
                  key={deg}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={palette.secondary}
                  strokeWidth={i % 3 === 0 ? 1.1 : 0.65}
                  strokeOpacity={i % 3 === 0 ? 0.85 : 0.5}
                />
              );
            })}
          </g>

          {/* Double-stroke hexagram star matrix */}
          <g style={spinStyle(rotationSpeeds.middleSec, mult, paused)}>
            <polygon
              points={polyPoints(91, 3, 0)}
              fill="none"
              stroke={palette.secondary}
              strokeWidth="1.7"
            />
            <polygon
              points={polyPoints(91, 3, 180)}
              fill="none"
              stroke={palette.primary}
              strokeWidth="1.7"
            />
            <polygon
              points={polyPoints(82, 3, 0)}
              fill="none"
              stroke={palette.primary}
              strokeWidth="0.75"
              strokeOpacity="0.65"
            />
            <polygon
              points={polyPoints(82, 3, 180)}
              fill="none"
              stroke={palette.secondary}
              strokeWidth="0.75"
              strokeOpacity="0.65"
            />
            {Array.from({ length: 6 }, (_, i) => {
              const [vx, vy] = polar(91, i * 60);
              return (
                <circle
                  key={i}
                  cx={vx}
                  cy={vy}
                  r="2.8"
                  fill="#05070d"
                  stroke={palette.core}
                  strokeWidth="1.1"
                />
              );
            })}
          </g>

          {/* 12-point serrated inner star ring */}
          <g style={spinStyle(rotationSpeeds.innerSec, mult, paused)}>
            <polygon
              points={starPoints(54, 41, 12, 0)}
              fill={palette.dim}
              fillOpacity="0.22"
              stroke={palette.secondary}
              strokeWidth="1.2"
            />
            <circle
              cx={CX}
              cy={CY}
              r="36"
              fill="none"
              stroke={palette.primary}
              strokeWidth="0.9"
              strokeOpacity="0.82"
            />
          </g>

          {/* Concentric calibration bullseye + pulsing focal core */}
          <g style={spinStyle(rotationSpeeds.coreSec, mult, paused)}>
            <circle
              cx={CX}
              cy={CY}
              r="27"
              fill="#05070d"
              fillOpacity="0.7"
              stroke={palette.secondary}
              strokeWidth="1.2"
            />
            <circle cx={CX} cy={CY} r="19" fill="none" stroke={palette.primary} strokeWidth="1.1" />
            <circle
              cx={CX}
              cy={CY}
              r="12"
              fill="none"
              stroke={palette.core}
              strokeWidth="1.05"
              strokeDasharray="4 2.5"
            />
            <path
              d={`M ${CX - 31} ${CY} H ${CX - 22} M ${CX + 22} ${CY} H ${CX + 31} M ${CX} ${CY - 31} V ${CY - 22} M ${CX} ${CY + 22} V ${CY + 31}`}
              stroke={palette.core}
              strokeWidth="1.1"
            />
          </g>
          <circle
            cx={CX}
            cy={CY}
            r="6.2"
            fill={palette.core}
            className={paused ? undefined : "domain-core-pulse"}
            style={{ transformOrigin: `${CX}px ${CY}px` }}
          />
        </g>
      )}

      {domain.id === "black_box_domain" && (
        <g filter={`url(#${glowId})`} strokeLinecap="round" strokeLinejoin="round">
          {/* Fractured containment lock rings */}
          <g style={spinStyle(rotationSpeeds.outerSec, mult, paused)}>
            <circle
              cx={CX}
              cy={CY}
              r="106"
              fill="none"
              stroke={palette.primary}
              strokeWidth="1.6"
              strokeDasharray="44 10 22 8"
            />
            <circle
              cx={CX}
              cy={CY}
              r="99"
              fill="none"
              stroke={palette.secondary}
              strokeWidth="0.9"
              strokeOpacity="0.7"
            />
            {[0, 90, 180, 270].map((deg) => (
              <g key={deg} transform={`rotate(${deg} ${CX} ${CY})`}>
                <rect
                  x={CX - 6}
                  y={CY - 109}
                  width="12"
                  height="7"
                  fill="#05070d"
                  stroke={palette.primary}
                  strokeWidth="1.1"
                />
                <line
                  x1={CX}
                  y1={CY - 96}
                  x2={CX}
                  y2={CY - 78}
                  stroke={palette.secondary}
                  strokeWidth="1.2"
                />
              </g>
            ))}
          </g>

          {/* Octagonal vault lattice */}
          <g style={spinStyle(rotationSpeeds.middleSec, mult, paused)}>
            <polygon
              points={polyPoints(82, 8, 22.5)}
              fill="none"
              stroke={palette.secondary}
              strokeWidth="1.25"
              strokeOpacity="0.78"
            />
            <polygon
              points={polyPoints(72, 4, 0)}
              fill="none"
              stroke={palette.primary}
              strokeWidth="0.9"
              strokeOpacity="0.58"
              strokeDasharray="8 5"
            />
          </g>

          {/* Nested isometric Black Box tesseract */}
          <g style={spinStyle(rotationSpeeds.innerSec, mult, paused)}>
            <polygon
              points={polyPoints(56, 6, 0)}
              fill="#02040a"
              fillOpacity="0.88"
              stroke={palette.primary}
              strokeWidth="1.6"
            />
            <path
              d={`M ${CX} ${CY} L ${CX} ${CY + 56} M ${CX} ${CY} L ${CX + 48.5} ${CY - 28} M ${CX} ${CY} L ${CX - 48.5} ${CY - 28}`}
              stroke={palette.primary}
              strokeWidth="1.15"
              strokeOpacity="0.72"
            />
            <polygon
              points={polyPoints(31, 6, 30)}
              fill="#05070d"
              fillOpacity="0.92"
              stroke={palette.secondary}
              strokeWidth="1.45"
            />
          </g>

          {/* Inner rotating void core */}
          <g style={spinStyle(rotationSpeeds.coreSec, mult, paused)}>
            <rect
              x={CX - 11}
              y={CY - 11}
              width="22"
              height="22"
              fill="#02040a"
              stroke={palette.core}
              strokeWidth="1.35"
              transform={`rotate(45 ${CX} ${CY})`}
            />
            <circle cx={CX} cy={CY} r="4.2" fill={palette.primary} />
          </g>
        </g>
      )}

      {domain.id === "aldercrest_eclipse_domain" && (
        <g filter={`url(#${glowId})`} strokeLinecap="round" strokeLinejoin="round">
          {/* Split crimson/frost outer crown ring */}
          <g style={spinStyle(rotationSpeeds.outerSec, mult, paused)}>
            <path
              d={`M ${CX} ${CY - 105} A 105 105 0 0 1 ${CX} ${CY + 105}`}
              fill="none"
              stroke={palette.primary}
              strokeWidth="2.1"
            />
            <path
              d={`M ${CX} ${CY + 105} A 105 105 0 0 1 ${CX} ${CY - 105}`}
              fill="none"
              stroke={palette.secondary}
              strokeWidth="2.1"
            />
            <circle
              cx={CX}
              cy={CY}
              r="96"
              fill="none"
              stroke={palette.core}
              strokeWidth="0.75"
              strokeDasharray="6 6"
              strokeOpacity="0.55"
            />
            {Array.from({ length: 6 }, (_, i) => {
              const deg = i * 60;
              const isCrimson = deg < 180;
              return (
                <g key={deg} transform={`rotate(${deg} ${CX} ${CY})`}>
                  <path
                    d={`M ${CX - 5} ${CY - 96} L ${CX} ${CY - 111} L ${CX + 5} ${CY - 96} Z`}
                    fill="#05070d"
                    stroke={isCrimson ? palette.primary : palette.secondary}
                    strokeWidth="1.2"
                  />
                </g>
              );
            })}
          </g>

          {/* Dual hexagram-crescent seal */}
          <g style={spinStyle(rotationSpeeds.middleSec, mult, paused)}>
            <polygon
              points={polyPoints(78, 3, 0)}
              fill="none"
              stroke={palette.primary}
              strokeWidth="1.45"
            />
            <polygon
              points={polyPoints(78, 3, 180)}
              fill="none"
              stroke={palette.secondary}
              strokeWidth="1.45"
            />
            <circle
              cx={CX}
              cy={CY}
              r="54"
              fill="none"
              stroke={palette.core}
              strokeWidth="0.8"
              strokeOpacity="0.5"
            />
          </g>

          {/* Eclipse core */}
          <g style={spinStyle(rotationSpeeds.coreSec, mult, paused)}>
            <circle
              cx={CX}
              cy={CY}
              r="31"
              fill="#05070d"
              stroke={palette.primary}
              strokeWidth="1.6"
            />
            <path
              d={`M ${CX} ${CY - 31} A 31 31 0 0 0 ${CX} ${CY + 31}`}
              fill="none"
              stroke={palette.secondary}
              strokeWidth="1.8"
            />
            <path
              d={`M ${CX + 12} ${CY - 18} A 21 21 0 1 0 ${CX + 12} ${CY + 18} A 16 16 0 1 1 ${CX + 12} ${CY - 18} Z`}
              fill={palette.core}
              fillOpacity="0.88"
            />
          </g>
        </g>
      )}

      {domain.id === "binding_shrine_domain" && (
        <g filter={`url(#${glowId})`} strokeLinecap="round" strokeLinejoin="round">
          {/* Outer covenant ring with 12 seal ticks and cardinal knot beads */}
          <g style={spinStyle(rotationSpeeds.outerSec, mult, paused)}>
            <circle
              cx={CX}
              cy={CY}
              r="106"
              fill="none"
              stroke={palette.primary}
              strokeWidth="1.8"
            />
            <circle
              cx={CX}
              cy={CY}
              r="99"
              fill="none"
              stroke={palette.secondary}
              strokeWidth="0.8"
              strokeOpacity="0.65"
            />
            {Array.from({ length: 12 }, (_, i) => {
              const deg = i * 30;
              const isCard = i % 3 === 0;
              const [bx, by] = polar(102.5, deg);
              return isCard ? (
                <circle
                  key={deg}
                  cx={bx}
                  cy={by}
                  r="4"
                  fill="#05070d"
                  stroke={palette.secondary}
                  strokeWidth="1.4"
                />
              ) : (
                <circle key={deg} cx={bx} cy={by} r="1.6" fill={palette.primary} />
              );
            })}
          </g>

          {/* 8-point sacred sanctuary mandala */}
          <g style={spinStyle(rotationSpeeds.middleSec, mult, paused)}>
            <polygon
              points={starPoints(88, 68, 8, 22.5)}
              fill={palette.dim}
              fillOpacity="0.16"
              stroke={palette.primary}
              strokeWidth="1.25"
            />
            <circle
              cx={CX}
              cy={CY}
              r="62"
              fill="none"
              stroke={palette.secondary}
              strokeWidth="0.85"
              strokeDasharray="5 4"
              strokeOpacity="0.7"
            />
          </g>

          {/* Stylized shrine gate inside calm focal circle */}
          <circle
            cx={CX}
            cy={CY}
            r="50"
            fill="#05070d"
            fillOpacity="0.82"
            stroke={palette.primary}
            strokeWidth="1.3"
          />
          <g stroke={palette.secondary} fill="none" strokeWidth="2.1">
            <path d={`M ${CX - 31} ${CY - 17} Q ${CX} ${CY - 23} ${CX + 31} ${CY - 17}`} />
            <line x1={CX - 25} y1={CY - 8} x2={CX + 25} y2={CY - 8} strokeWidth="1.7" />
            <line x1={CX - 18} y1={CY - 16} x2={CX - 20} y2={CY + 24} />
            <line x1={CX + 18} y1={CY - 16} x2={CX + 20} y2={CY + 24} />
            <line
              x1={CX - 28}
              y1={CY + 24}
              x2={CX + 28}
              y2={CY + 24}
              strokeWidth="1.3"
              strokeOpacity="0.75"
            />
          </g>
          {/* Floating vow seal orb */}
          <g style={spinStyle(rotationSpeeds.coreSec, mult, paused)}>
            <polygon points={starPoints(11, 4.5, 4, 0)} fill={palette.core} />
            <circle
              cx={CX}
              cy={CY + 6}
              r="4.8"
              fill={palette.primary}
              fillOpacity="0.45"
              stroke={palette.core}
              strokeWidth="1"
            />
          </g>
        </g>
      )}
    </g>
  );
}

/**
 * Compact `viewBox="0 0 32 32"` monochrome `currentColor` vector glyphs for
 * Minimal, Classic, Manga, and Nexus badge chrome across the entire archive.
 */
export function DomainCompactGlyph({ id }: { id: DomainId }) {
  switch (id) {
    case "cyan_sigil":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.4" />
          <circle cx="16" cy="16" r="8.8" strokeWidth="1" opacity="0.78" />
          <polygon points="16,8 23,19.5 9,19.5" strokeWidth="1.15" />
          <polygon points="16,24 9,12.5 23,12.5" strokeWidth="1.15" />
          <circle cx="16" cy="3.5" r="1.4" fill="currentColor" stroke="none" />
          <circle cx="28.5" cy="16" r="1.4" fill="currentColor" stroke="none" />
          <circle cx="16" cy="28.5" r="1.4" fill="currentColor" stroke="none" />
          <circle cx="3.5" cy="16" r="1.4" fill="currentColor" stroke="none" />
        </>
      );
    case "violet_lotus":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.2" opacity="0.82" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <path
              key={deg}
              d="M16 16c-3-4-3-8.5 0-11 3 2.5 3 7 0 11Z"
              transform={`rotate(${deg} 16 16)`}
              fill="currentColor"
              fillOpacity="0.16"
              strokeWidth="1.05"
            />
          ))}
          <circle cx="16" cy="16" r="1.8" fill="currentColor" stroke="none" />
        </>
      );
    case "dual_polarity_core":
      return (
        <>
          <circle cx="16" cy="16" r="10.5" strokeWidth="1.3" />
          <path d="M16 2.5v3M16 26.5v3M2.5 16h3M26.5 16h3" strokeWidth="1.5" />
          <circle
            cx="16"
            cy="16"
            r="5.5"
            fill="currentColor"
            fillOpacity="0.14"
            strokeWidth="1.2"
          />
          <path d="M16 10.5a2.75 2.75 0 0 1 0 5.5 2.75 2.75 0 0 0 0 5.5" strokeWidth="1.2" />
          <circle cx="16" cy="13.2" r="0.95" fill="currentColor" stroke="none" />
          <circle cx="16" cy="18.8" r="0.95" />
        </>
      );
    case "crimson_flame":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.35" strokeDasharray="3.2 1.8" />
          <polygon points="16,5.5 25,21.5 7,21.5" strokeWidth="1.15" />
          <polygon points="16,26.5 7,10.5 25,10.5" strokeWidth="1.15" />
          <path
            d="M16 10.5c2 3 3.5 4.6 3.5 7a3.5 3.5 0 0 1-7 0c0-2.1 1.4-3.7 2.2-5 .3 1.2 1 1.6 1.3 1 .1-1 0-2 0-3Z"
            fill="currentColor"
            fillOpacity="0.35"
            strokeWidth="1.1"
          />
        </>
      );
    case "arcane_aqua_seal":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.35" />
          <polygon points="16,4.5 26,22 6,22" strokeWidth="1.2" />
          <polygon points="16,27.5 6,10 26,10" strokeWidth="1.2" />
          <circle cx="16" cy="16" r="5" strokeWidth="1.1" />
          <circle cx="16" cy="16" r="2" fill="currentColor" stroke="none" />
        </>
      );
    case "black_box_domain":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.3" strokeDasharray="6 2.5" />
          <polygon
            points="16,5.5 25,10.5 25,21.5 16,26.5 7,21.5 7,10.5"
            fill="currentColor"
            fillOpacity="0.2"
            strokeWidth="1.25"
          />
          <path d="M16 16v10.5M16 16l9-5.5M16 16l-9-5.5" strokeWidth="1.1" />
          <rect
            x="13"
            y="13"
            width="6"
            height="6"
            transform="rotate(45 16 16)"
            fill="currentColor"
            fillOpacity="0.35"
            strokeWidth="1"
          />
        </>
      );
    case "aldercrest_eclipse_domain":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.3" />
          <polygon points="16,5.5 24.5,20.5 7.5,20.5" strokeWidth="1.1" />
          <polygon points="16,26.5 7.5,11.5 24.5,11.5" strokeWidth="1.1" />
          <path
            d="M19.5 10.2a6.6 6.6 0 1 0 0 11.6 5.2 5.2 0 1 1 0-11.6Z"
            fill="currentColor"
            fillOpacity="0.45"
            stroke="none"
          />
        </>
      );
    case "binding_shrine_domain":
      return (
        <>
          <circle cx="16" cy="16" r="12.5" strokeWidth="1.35" />
          <path d="M8.5 12Q16 10 23.5 12M10 15.5h12M12 12v10M20 12v10" strokeWidth="1.45" />
          <circle cx="16" cy="20" r="1.9" fill="currentColor" stroke="none" />
        </>
      );
  }
}
