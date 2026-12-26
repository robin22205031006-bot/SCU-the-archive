import type { AstralEmblemConfig, AstralResolvedColors, AstralState } from "@/data/astralEmblems";

export interface AstralSvgProps {
  config: AstralEmblemConfig;
  colors: AstralResolvedColors;
  state: AstralState;
  speed: number;
  staticMode: boolean;
  uid: string;
}

function dur(base: number, speed: number, state: AstralState): string {
  const mult = state === "release" ? 0.45 : state === "charge" ? 0.6 : 1;
  return `${Math.max(1.2, (base * mult) / Math.max(0.25, speed)).toFixed(2)}s`;
}

function flareStarPath(cx: number, cy: number, outer: number, inner: number, points = 4): string {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / points - Math.PI / 2;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return `M${pts.join("L")}Z`;
}

function polyPath(cx: number, cy: number, r: number, sides: number, rotDeg = 0): string {
  const pts: string[] = [];
  const off = (rotDeg * Math.PI) / 180 - Math.PI / 2;
  for (let i = 0; i < sides; i++) {
    const a = off + (i * Math.PI * 2) / sides;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return `M${pts.join("L")}Z`;
}

function spiralArm(
  cx: number,
  cy: number,
  rStart: number,
  rEnd: number,
  turns: number,
  startDeg: number,
  steps = 28,
): string {
  const pts: string[] = [];
  const a0 = (startDeg * Math.PI) / 180;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = rStart + (rEnd - rStart) * Math.pow(t, 1.15);
    const a = a0 + t * turns * Math.PI * 2;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return `M${pts.join("L")}`;
}

/**
 * All 27 Astral & VFX Emblems rebuilt with a pure white-hot core and parameterized
 * color pipeline (primary / secondary / core / glow / intensity). Zero locked gold.
 */
export function AstralSvgArtwork({
  config,
  colors,
  state,
  speed,
  staticMode,
  uid,
}: AstralSvgProps) {
  const gid = (s: string) => `as-${uid}-${s}`;
  const anim = !staticMode;
  const spinSlow = dur(26, speed, state);
  const spinMed = dur(16, speed, state);
  const pulseDur = dur(3.2, speed, state);
  const blurVal = (state === "release" ? 8.5 : state === "charge" ? 6.2 : 4.2) * colors.intensity;

  const p = colors.primary;
  const s = colors.secondary;
  const c = colors.core;

  const defs = (
    <defs>
      <radialGradient id={gid("core")} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={c} stopOpacity="1" />
        <stop offset="22%" stopColor={s} stopOpacity="0.9" />
        <stop offset="52%" stopColor={p} stopOpacity={Math.min(0.65, 0.42 * colors.intensity)} />
        <stop offset="100%" stopColor={p} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={gid("beam")} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={c} />
        <stop offset="38%" stopColor={s} />
        <stop offset="76%" stopColor={p} />
        <stop offset="100%" stopColor={p} stopOpacity="0.3" />
      </linearGradient>
      <linearGradient id={gid("fade")} x1="0%" y1="50%" x2="100%" y2="50%">
        <stop offset="0%" stopColor={p} stopOpacity="0.05" />
        <stop offset="45%" stopColor={s} stopOpacity="0.9" />
        <stop offset="100%" stopColor={c} stopOpacity="1" />
      </linearGradient>
      <linearGradient id={gid("facet")} x1="20%" y1="0%" x2="80%" y2="100%">
        <stop offset="0%" stopColor={c} stopOpacity="0.72" />
        <stop offset="50%" stopColor={s} stopOpacity="0.35" />
        <stop offset="100%" stopColor={p} stopOpacity="0.16" />
      </linearGradient>
      <filter id={gid("glow")} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation={blurVal.toFixed(1)} result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  );

  const coreFlare = (cx = 120, cy = 120, r = 56, star = 22) => (
    <g className="astral-core">
      <circle cx={cx} cy={cy} r={r} fill={`url(#${gid("core")})`} />
      <path d={flareStarPath(cx, cy, star, star * 0.14, 4)} fill={c} opacity="0.96" />
      <circle cx={cx} cy={cy} r={Math.max(3, star * 0.22)} fill={c} />
    </g>
  );

  let art: React.ReactNode = null;

  switch (config.id) {
    /* ---------------- SHEET 1 (12) ---------------- */
    case "orbital_rune_rings":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <circle cx="120" cy="120" r="68" fill={`url(#${gid("core")})`} opacity="0.38" />
          {[
            { rx: 86, ry: 48, rot: -26, dash: "none", sw: 2.2, col: c },
            { rx: 80, ry: 52, rot: -12, dash: "3 7 18 8", sw: 1.6, col: s },
            { rx: 72, ry: 42, rot: 20, dash: "none", sw: 1.5, col: p },
            { rx: 90, ry: 34, rot: -38, dash: "2 9", sw: 2.4, col: s },
          ].map((e, i) => (
            <ellipse
              key={i}
              cx="120"
              cy="120"
              rx={e.rx}
              ry={e.ry}
              fill="none"
              stroke={e.col}
              strokeWidth={e.sw}
              strokeDasharray={e.dash}
              transform={`rotate(${e.rot} 120 120)`}
              opacity="0.9"
              style={
                anim
                  ? {
                      transformOrigin: "120px 120px",
                      animation: `astral-dash ${i % 2 === 0 ? spinSlow : spinMed} linear infinite ${i % 2 === 0 ? "" : "reverse"}`,
                    }
                  : undefined
              }
            />
          ))}
        </g>
      );
      break;

    case "six_point_radiance_star":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <circle cx="120" cy="120" r="78" fill={`url(#${gid("core")})`} opacity="0.6" />
          <g
            style={
              anim
                ? {
                    transformOrigin: "120px 120px",
                    animation: `astral-pulse ${pulseDur} ease-in-out infinite`,
                  }
                : undefined
            }
          >
            <path
              d={flareStarPath(120, 120, 96, 17, 6)}
              fill="none"
              stroke={p}
              strokeWidth="3.2"
              strokeOpacity="0.65"
            />
            <path
              d={flareStarPath(120, 120, 92, 16, 6)}
              fill={`url(#${gid("facet")})`}
              stroke={c}
              strokeWidth="1.6"
            />
            <path d={flareStarPath(120, 120, 56, 8, 6)} fill={c} opacity="0.82" />
            <line x1="20" y1="120" x2="220" y2="120" stroke={c} strokeWidth="0.9" opacity="0.55" />
            <line x1="120" y1="20" x2="120" y2="220" stroke={c} strokeWidth="0.9" opacity="0.55" />
          </g>
          {coreFlare(120, 120, 42, 26)}
        </g>
      );
      break;

    case "swirling_vortex":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <g
            style={
              anim
                ? {
                    transformOrigin: "120px 120px",
                    animation: `astral-spin ${spinMed} linear infinite`,
                  }
                : undefined
            }
          >
            {[0, 72, 144, 216, 288].map((deg, i) => (
              <path
                key={deg}
                d={spiralArm(120, 120, 8, 86, 0.72, deg)}
                fill="none"
                stroke={i % 2 === 0 ? c : s}
                strokeWidth={i % 2 === 0 ? 3.2 : 1.8}
                strokeLinecap="round"
                opacity="0.92"
              />
            ))}
            <circle
              cx="120"
              cy="120"
              r="88"
              fill="none"
              stroke={s}
              strokeWidth="2.2"
              strokeDasharray="3 8 6 10"
              opacity="0.85"
            />
          </g>
          {coreFlare(120, 120, 50, 20)}
        </g>
      );
      break;

    case "shattered_prism_shards":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          {coreFlare(120, 120, 72, 28)}
          {[
            "82,118 118,86 124,132",
            "58,92 86,80 78,108",
            "144,72 184,82 156,112",
            "166,138 196,154 158,176",
            "62,158 102,154 88,194",
            "118,162 148,186 106,204",
            "44,126 70,118 58,144",
            "178,108 204,116 186,136",
          ].map((pts, i) => (
            <polygon
              key={i}
              points={pts}
              fill={`url(#${gid("facet")})`}
              stroke={i % 2 === 0 ? c : s}
              strokeWidth={i === 0 ? 1.8 : 1.2}
              style={
                anim
                  ? {
                      transformOrigin: "120px 120px",
                      animation: `astral-float ${dur(3.2 + (i % 4) * 0.5, speed, state)} ease-in-out ${(i * 0.14).toFixed(2)}s infinite`,
                    }
                  : undefined
              }
            />
          ))}
          <circle
            cx="176"
            cy="150"
            r="10"
            fill={`url(#${gid("core")})`}
            stroke={c}
            strokeWidth="1"
          />
          <circle
            cx="72"
            cy="64"
            r="6"
            fill={`url(#${gid("core")})`}
            stroke={s}
            strokeWidth="0.9"
          />
          <circle cx="144" cy="48" r="5" fill={c} opacity="0.9" />
        </g>
      );
      break;

    case "runic_ribbon_stream":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <path
            d="M42 204 C92 178, 162 152, 134 118 C110 88, 152 62, 198 46"
            fill="none"
            stroke={`url(#${gid("fade")})`}
            strokeWidth="22"
            strokeLinecap="round"
            opacity="0.28"
          />
          <path
            d="M46 206 C96 178, 164 150, 134 116 C108 86, 150 62, 196 46"
            fill="none"
            stroke={c}
            strokeWidth="2.8"
            strokeLinecap="round"
            style={
              anim
                ? {
                    strokeDasharray: "26 10",
                    animation: `astral-dash ${spinMed} linear infinite`,
                  }
                : undefined
            }
          />
          <path
            d="M74 212 C126 184, 182 154, 150 118 C124 88, 158 66, 200 50"
            fill="none"
            stroke={s}
            strokeWidth="2"
            strokeDasharray="4 10 14 8"
            strokeLinecap="round"
          />
          <path
            d="M32 192 C82 168, 144 146, 120 118 C98 92, 138 66, 184 48"
            fill="none"
            stroke={p}
            strokeWidth="1.6"
            strokeDasharray="2 7"
          />
          {coreFlare(134, 128, 36, 14)}
        </g>
      );
      break;

    case "square_starburst_seal":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <circle cx="120" cy="120" r="80" fill={`url(#${gid("core")})`} opacity="0.52" />
          <g
            style={
              anim
                ? {
                    transformOrigin: "120px 120px",
                    animation: `astral-spin ${spinSlow} linear infinite`,
                  }
                : undefined
            }
          >
            <rect x="66" y="66" width="108" height="108" fill="none" stroke={s} strokeWidth="1.8" />
            <rect
              x="66"
              y="66"
              width="108"
              height="108"
              fill="none"
              stroke={c}
              strokeWidth="1.8"
              transform="rotate(45 120 120)"
            />
            <circle
              cx="120"
              cy="120"
              r="68"
              fill="none"
              stroke={p}
              strokeWidth="1.2"
              strokeDasharray="3 7"
            />
          </g>
          {coreFlare(120, 120, 62, 46)}
        </g>
      );
      break;

    case "core_galaxy_spiral":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <g
            style={
              anim
                ? {
                    transformOrigin: "120px 120px",
                    animation: `astral-spin ${spinMed} linear infinite`,
                  }
                : undefined
            }
          >
            {[0, 120, 240].map((deg, i) => (
              <path
                key={deg}
                d={spiralArm(120, 120, 26, 94, 0.85, deg)}
                fill="none"
                stroke={i === 0 ? c : s}
                strokeWidth={i === 0 ? 3.2 : 2.1}
                strokeDasharray={i === 2 ? "4 7" : "none"}
                strokeLinecap="round"
              />
            ))}
          </g>
          <circle
            cx="120"
            cy="120"
            r="24"
            fill={`url(#${gid("core")})`}
            stroke={c}
            strokeWidth="1.8"
          />
          <ellipse
            cx="120"
            cy="120"
            rx="22"
            ry="9"
            fill="none"
            stroke={c}
            strokeWidth="1.1"
            transform="rotate(-22 120 120)"
          />
          <ellipse
            cx="120"
            cy="120"
            rx="22"
            ry="9"
            fill="none"
            stroke={s}
            strokeWidth="1.1"
            transform="rotate(34 120 120)"
          />
          <circle cx="120" cy="120" r="6" fill={c} />
        </g>
      );
      break;

    case "perspective_portal_vortex":
      art = (
        <g filter={`url(#${gid("glow")})`} transform="rotate(-34 120 120)">
          {[88, 72, 56, 40, 26].map((r, i) => (
            <ellipse
              key={r}
              cx={120 + (i - 2) * 5}
              cy={120 + (i - 2) * 4}
              rx={r}
              ry={r * 0.56}
              fill="none"
              stroke={i % 2 === 0 ? c : s}
              strokeWidth={i === 0 || i === 4 ? 2.4 : 1.5}
              strokeDasharray={i === 1 ? "3 6 14 6" : i === 3 ? "2 6" : "none"}
              style={
                anim
                  ? {
                      transformOrigin: "120px 120px",
                      animation: `astral-dash ${spinMed} linear infinite ${i % 2 === 0 ? "" : "reverse"}`,
                    }
                  : undefined
              }
            />
          ))}
          <ellipse cx="120" cy="120" rx="46" ry="25" fill={`url(#${gid("core")})`} opacity="0.65" />
        </g>
      );
      break;

    case "comet_meteor_orb":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <path
            d="M28 202 C68 170, 108 138, 154 96 C138 118, 114 146, 86 168 C68 182, 48 194, 28 202 Z"
            fill={`url(#${gid("fade")})`}
            opacity="0.72"
          />
          <path
            d="M42 192 C78 158, 118 128, 160 88"
            fill="none"
            stroke={c}
            strokeWidth="3.6"
            strokeLinecap="round"
            opacity="0.9"
          />
          <path
            d="M62 204 C98 174, 132 146, 170 108"
            fill="none"
            stroke={s}
            strokeWidth="2.2"
            strokeDasharray="16 8 6 10"
            strokeLinecap="round"
          />
          <circle
            cx="164"
            cy="84"
            r="34"
            fill={`url(#${gid("core")})`}
            stroke={s}
            strokeWidth="2.2"
          />
          <circle
            cx="164"
            cy="84"
            r="22"
            fill={`url(#${gid("core")})`}
            stroke={c}
            strokeWidth="1.6"
          />
          {coreFlare(164, 84, 24, 16)}
        </g>
      );
      break;

    case "crescent_rune_arc":
      art = (
        <g filter={`url(#${gid("glow")})`} transform="rotate(-18 120 120)">
          <path
            d="M152 44 A76 76 0 1 0 152 196 A60 60 0 1 1 152 44 Z"
            fill={`url(#${gid("facet")})`}
            stroke={c}
            strokeWidth="2.2"
          />
          <path
            d="M164 52 A84 84 0 1 0 164 188"
            fill="none"
            stroke={s}
            strokeWidth="1.8"
            strokeDasharray="3 8 12 7"
            style={
              anim
                ? {
                    transformOrigin: "120px 120px",
                    animation: `astral-dash ${spinSlow} linear infinite`,
                  }
                : undefined
            }
          />
          {coreFlare(92, 92, 24, 12)}
        </g>
      );
      break;

    case "shockwave_ring_burst":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <circle cx="120" cy="120" r="64" fill={`url(#${gid("core")})`} opacity="0.58" />
          <circle
            cx="120"
            cy="120"
            r="56"
            fill="none"
            stroke={s}
            strokeWidth="10"
            strokeOpacity="0.28"
          />
          <circle
            cx="120"
            cy="120"
            r="56"
            fill="none"
            stroke={c}
            strokeWidth="2.2"
            strokeDasharray="14 8 6 12"
          />
          {[-24, 24].map((deg, i) => (
            <ellipse
              key={deg}
              cx="120"
              cy="120"
              rx="88"
              ry="34"
              fill="none"
              stroke={i === 0 ? c : s}
              strokeWidth="1.4"
              transform={`rotate(${deg} 120 120)`}
              opacity="0.82"
              style={
                anim
                  ? {
                      transformOrigin: "120px 120px",
                      animation: `astral-pulse ${pulseDur} ease-in-out infinite`,
                    }
                  : undefined
              }
            />
          ))}
          <polygon points="56,112 68,104 64,122" fill={c} />
          <polygon points="184,96 196,88 192,108" fill={s} />
          <polygon points="148,176 160,168 156,188" fill={c} />
          {coreFlare(120, 120, 46, 26)}
        </g>
      );
      break;

    case "isometric_rune_cube":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <circle cx="120" cy="120" r="76" fill={`url(#${gid("core")})`} opacity="0.4" />
          <polygon
            points="120,34 196,76 196,164 120,206 44,164 44,76"
            fill={`url(#${gid("facet")})`}
            stroke={c}
            strokeWidth="2.8"
          />
          <path
            d="M120 34 V120 M120 120 L196 76 M120 120 L44 76 M120 120 V206 M44 164 L120 120 L196 164"
            stroke={s}
            strokeWidth="1.8"
          />
          <polygon
            points="120,56 176,86 120,116 64,86"
            fill="none"
            stroke={c}
            strokeWidth="1.2"
            strokeDasharray="3 5"
          />
          <polygon points="120,120 162,96 144,158" fill="none" stroke={p} strokeWidth="1.3" />
          <polygon points="120,120 78,96 96,158" fill="none" stroke={p} strokeWidth="1.3" />
          {coreFlare(120, 120, 42, 22)}
        </g>
      );
      break;

    /* ---------------- SHEET 2 (15) ---------------- */
    case "twin_comet_spiral":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <g
            style={
              anim
                ? {
                    transformOrigin: "120px 120px",
                    animation: `astral-spin ${spinMed} linear infinite`,
                  }
                : undefined
            }
          >
            {[0, 180].map((deg) => (
              <g key={deg} transform={`rotate(${deg} 120 120)`}>
                <path
                  d={spiralArm(120, 120, 14, 92, 0.78, 0)}
                  fill="none"
                  stroke={c}
                  strokeWidth="3.8"
                  strokeLinecap="round"
                />
                <path
                  d={spiralArm(120, 120, 14, 86, 0.72, 24)}
                  fill="none"
                  stroke={s}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  opacity="0.82"
                />
                <circle cx="192" cy="74" r="7.5" fill={c} />
                <circle cx="192" cy="74" r="16" fill={`url(#${gid("core")})`} />
              </g>
            ))}
          </g>
          {coreFlare(120, 120, 40, 14)}
        </g>
      );
      break;

    case "atomic_rune_rings":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <circle
            cx="120"
            cy="120"
            r="72"
            fill="none"
            stroke={s}
            strokeWidth="1.4"
            strokeDasharray="3 6"
          />
          {[0, 60, 120].map((deg, i) => (
            <ellipse
              key={deg}
              cx="120"
              cy="120"
              rx="86"
              ry="34"
              fill="none"
              stroke={i === 0 ? c : s}
              strokeWidth={i === 0 ? 2.2 : 1.7}
              transform={`rotate(${deg} 120 120)`}
              style={
                anim
                  ? {
                      transformOrigin: "120px 120px",
                      animation: `astral-dash ${spinSlow} linear infinite ${i % 2 === 0 ? "" : "reverse"}`,
                    }
                  : undefined
              }
            />
          ))}
          <circle cx="120" cy="120" r="34" fill="none" stroke={c} strokeWidth="1.6" />
          {coreFlare(120, 120, 40, 22)}
        </g>
      );
      break;

    case "elliptical_galaxy_ring":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          {[0, 180].map((deg) => (
            <g
              key={deg}
              transform={`translate(120 120) scale(1 0.48) rotate(${deg}) translate(-120 -120)`}
            >
              <path
                d={spiralArm(120, 120, 26, 98, 0.9, 0)}
                fill="none"
                stroke={c}
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              <path
                d={spiralArm(120, 120, 32, 92, 0.85, 65)}
                fill="none"
                stroke={s}
                strokeWidth="2.4"
                strokeDasharray="4 9"
                strokeLinecap="round"
              />
            </g>
          ))}
          <ellipse
            cx="120"
            cy="120"
            rx="96"
            ry="44"
            fill="none"
            stroke={p}
            strokeWidth="1.4"
            strokeDasharray="5 9"
          />
          <circle cx="120" cy="120" r="22" fill="none" stroke={c} strokeWidth="2.2" />
          {coreFlare(120, 120, 34, 16)}
        </g>
      );
      break;

    case "jagged_impact_burst":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <ellipse
            cx="120"
            cy="120"
            rx="94"
            ry="32"
            fill="none"
            stroke={s}
            strokeWidth="1.6"
            strokeDasharray="6 6"
            transform="rotate(-14 120 120)"
          />
          <path
            d={flareStarPath(120, 120, 88, 22, 12)}
            fill={`url(#${gid("facet")})`}
            stroke={c}
            strokeWidth="1.8"
          />
          <path d={flareStarPath(120, 120, 62, 14, 10)} fill={c} opacity="0.82" />
          {coreFlare(120, 120, 56, 36)}
        </g>
      );
      break;

    case "deep_inward_vortex":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <g
            style={
              anim
                ? {
                    transformOrigin: "120px 120px",
                    animation: `astral-spin ${dur(12, speed, state)} linear infinite`,
                  }
                : undefined
            }
          >
            {[0, 90, 180, 270].map((deg, i) => (
              <path
                key={deg}
                d={spiralArm(120, 120, 4, 88, 0.96, deg)}
                fill="none"
                stroke={i % 2 === 0 ? c : s}
                strokeWidth={i % 2 === 0 ? 3 : 1.7}
                strokeDasharray={i === 3 ? "2 6" : "none"}
                strokeLinecap="round"
              />
            ))}
          </g>
          {coreFlare(120, 120, 56, 22)}
        </g>
      );
      break;

    case "compass_starburst":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <circle
            cx="120"
            cy="120"
            r="76"
            fill="none"
            stroke={s}
            strokeWidth="1.3"
            strokeOpacity="0.72"
          />
          <circle
            cx="120"
            cy="120"
            r="56"
            fill="none"
            stroke={c}
            strokeWidth="1.4"
            strokeDasharray="3 5"
          />
          <path d={polyPath(120, 120, 64, 3, 0)} fill="none" stroke={p} strokeWidth="1.4" />
          <path d={polyPath(120, 120, 64, 3, 180)} fill="none" stroke={p} strokeWidth="1.4" />
          <path
            d={flareStarPath(120, 120, 96, 12, 8)}
            fill={`url(#${gid("facet")})`}
            stroke={c}
            strokeWidth="1.2"
            opacity="0.88"
          />
          {coreFlare(120, 120, 48, 30)}
        </g>
      );
      break;

    case "octagonal_rune_seal":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <path d={polyPath(120, 120, 86, 8, 22.5)} fill="none" stroke={c} strokeWidth="3.8" />
          <path d={polyPath(120, 120, 74, 8, 22.5)} fill="none" stroke={s} strokeWidth="1.8" />
          <circle
            cx="120"
            cy="120"
            r="62"
            fill="none"
            stroke={c}
            strokeWidth="2.2"
            strokeDasharray="4 7"
          />
          <circle
            cx="120"
            cy="120"
            r="46"
            fill="none"
            stroke={p}
            strokeWidth="1.4"
            strokeDasharray="2 5"
          />
          {coreFlare(120, 120, 44, 16)}
        </g>
      );
      break;

    case "constellation_network": {
      const nodes: [number, number, number][] = [
        [44, 108, 4.5],
        [76, 118, 5.5],
        [96, 152, 6.2],
        [116, 114, 5.8],
        [148, 92, 5.4],
        [156, 134, 4.8],
        [194, 122, 6.4],
        [134, 156, 4.2],
      ];
      const links: [number, number][] = [
        [0, 1],
        [1, 2],
        [1, 3],
        [2, 3],
        [3, 4],
        [3, 5],
        [4, 6],
        [5, 6],
        [2, 7],
        [5, 7],
      ];
      art = (
        <g filter={`url(#${gid("glow")})`}>
          {links.map(([a, b], i) => (
            <line
              key={i}
              x1={nodes[a][0]}
              y1={nodes[a][1]}
              x2={nodes[b][0]}
              y2={nodes[b][1]}
              stroke={i % 2 === 0 ? c : s}
              strokeWidth="1.7"
              strokeOpacity="0.88"
            />
          ))}
          {nodes.map(([x, y, r], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r={r * 3.1} fill={`url(#${gid("core")})`} opacity="0.65" />
              <circle cx={x} cy={y} r={r} fill={c} />
            </g>
          ))}
        </g>
      );
      break;
    }

    case "tailed_sigil_circle":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <path
            d="M118 118 C156 124, 184 100, 218 112 C192 126, 168 148, 130 132 Z"
            fill={`url(#${gid("fade")})`}
            opacity="0.72"
          />
          <path
            d="M118 118 C156 126, 186 98, 222 110"
            fill="none"
            stroke={c}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M118 126 C158 138, 192 118, 216 128"
            fill="none"
            stroke={s}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <circle cx="88" cy="120" r="46" fill="none" stroke={c} strokeWidth="2.4" />
          <circle
            cx="88"
            cy="120"
            r="38"
            fill="none"
            stroke={s}
            strokeWidth="1.2"
            strokeDasharray="3 5"
          />
          <path d={polyPath(88, 120, 38, 3, 0)} fill="none" stroke={c} strokeWidth="1.3" />
          <path d={polyPath(88, 120, 38, 3, 180)} fill="none" stroke={c} strokeWidth="1.3" />
          {coreFlare(88, 120, 28, 12)}
        </g>
      );
      break;

    case "crystal_cluster_arc":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <ellipse
            cx="120"
            cy="128"
            rx="84"
            ry="38"
            fill="none"
            stroke={c}
            strokeWidth="1.8"
            transform="rotate(-22 120 128)"
          />
          <ellipse
            cx="120"
            cy="128"
            rx="84"
            ry="38"
            fill="none"
            stroke={s}
            strokeWidth="1.8"
            transform="rotate(22 120 128)"
          />
          {[
            "120,56 144,126 120,164 96,126",
            "86,88 106,136 92,162 72,130",
            "154,88 172,130 148,162 134,136",
            "62,126 84,154 74,166 54,148",
            "178,126 186,148 166,166 156,154",
          ].map((pts, i) => (
            <polygon
              key={i}
              points={pts}
              fill={`url(#${gid("facet")})`}
              stroke={c}
              strokeWidth="1.6"
            />
          ))}
          {coreFlare(120, 146, 48, 22)}
        </g>
      );
      break;

    case "dark_core_singularity":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <g
            style={
              anim
                ? {
                    transformOrigin: "120px 120px",
                    animation: `astral-spin ${spinMed} linear infinite`,
                  }
                : undefined
            }
          >
            {[0, 60, 120, 180, 240, 300].map((deg, i) => (
              <path
                key={deg}
                d={spiralArm(120, 120, 32, 92, 0.65, deg)}
                fill="none"
                stroke={i % 2 === 0 ? c : s}
                strokeWidth={i % 2 === 0 ? 3 : 1.6}
                strokeDasharray={i === 5 ? "3 7" : "none"}
                strokeLinecap="round"
              />
            ))}
          </g>
          <circle cx="120" cy="120" r="30" fill="#020306" stroke={c} strokeWidth="2.8" />
          <circle
            cx="120"
            cy="120"
            r="34"
            fill="none"
            stroke={p}
            strokeWidth="1.6"
            opacity="0.65"
          />
        </g>
      );
      break;

    case "floating_rune_shards": {
      const tablets: [number, number, number, number][] = [
        [54, 124, 16, 40],
        [86, 102, 20, 50],
        [120, 134, 22, 46],
        [154, 108, 22, 54],
        [188, 126, 16, 38],
      ];
      art = (
        <g filter={`url(#${gid("glow")})`}>
          {tablets.map(([cx, cy, w, h], i) => (
            <g
              key={i}
              style={
                anim
                  ? {
                      transformOrigin: `${cx}px ${cy}px`,
                      animation: `astral-float ${dur(3.2 + (i % 3) * 0.6, speed, state)} ease-in-out ${(i * 0.22).toFixed(2)}s infinite`,
                    }
                  : undefined
              }
            >
              <polygon
                points={`${cx},${cy - h} ${cx + w},${cy - h * 0.3} ${cx + w * 0.78},${cy + h * 0.55} ${cx},${cy + h} ${cx - w * 0.78},${cy + h * 0.55} ${cx - w},${cy - h * 0.3}`}
                fill={`url(#${gid("facet")})`}
                stroke={c}
                strokeWidth="1.8"
              />
              <path
                d={`M${cx - w * 0.3} ${cy - h * 0.28} L${cx + w * 0.28} ${cy} L${cx - w * 0.2} ${cy + h * 0.32}`}
                fill="none"
                stroke={c}
                strokeWidth="1.5"
              />
            </g>
          ))}
        </g>
      );
      break;
    }

    case "helix_tornado_vortex":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          {[
            { cy: 64, rx: 64, ry: 20 },
            { cy: 96, rx: 52, ry: 16 },
            { cy: 126, rx: 40, ry: 13 },
            { cy: 156, rx: 28, ry: 10 },
            { cy: 184, rx: 16, ry: 7 },
          ].map((ring, i) => (
            <ellipse
              key={i}
              cx="120"
              cy={ring.cy}
              rx={ring.rx}
              ry={ring.ry}
              fill="none"
              stroke={i % 2 === 0 ? c : s}
              strokeWidth={2.4 - i * 0.2}
              strokeDasharray={i === 1 || i === 3 ? "4 7 16 6" : "none"}
              style={
                anim
                  ? {
                      transformOrigin: `120px ${ring.cy}px`,
                      animation: `astral-dash ${dur(10 + i * 2, speed, state)} linear infinite ${i % 2 === 0 ? "" : "reverse"}`,
                    }
                  : undefined
              }
            />
          ))}
          <path
            d="M58 64 C94 114, 152 134, 120 198 C88 134, 146 114, 182 64"
            fill="none"
            stroke={p}
            strokeWidth="1.5"
            opacity="0.82"
          />
        </g>
      );
      break;

    case "star_atom_lattice":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <ellipse
            cx="120"
            cy="120"
            rx="92"
            ry="34"
            fill="none"
            stroke={s}
            strokeWidth="2"
            transform="rotate(-28 120 120)"
          />
          <ellipse
            cx="120"
            cy="120"
            rx="92"
            ry="34"
            fill="none"
            stroke={s}
            strokeWidth="2"
            transform="rotate(28 120 120)"
          />
          <path
            d={flareStarPath(120, 120, 62, 24, 8)}
            fill={`url(#${gid("facet")})`}
            stroke={c}
            strokeWidth="2"
          />
          {coreFlare(120, 120, 44, 28)}
        </g>
      );
      break;

    case "geometric_tesseract_cube":
      art = (
        <g filter={`url(#${gid("glow")})`}>
          <circle cx="120" cy="120" r="82" fill={`url(#${gid("core")})`} opacity="0.42" />
          <path
            d={polyPath(120, 120, 86, 6, 0)}
            fill={`url(#${gid("facet")})`}
            stroke={c}
            strokeWidth="2.8"
          />
          <path d={polyPath(120, 120, 56, 6, 30)} fill="none" stroke={s} strokeWidth="1.8" />
          <path d={polyPath(120, 120, 86, 3, 0)} fill="none" stroke={c} strokeWidth="1.6" />
          <path d={polyPath(120, 120, 86, 3, 180)} fill="none" stroke={c} strokeWidth="1.6" />
          <path
            d="M120 34 V206 M45 77 L195 163 M195 77 L45 163"
            stroke={s}
            strokeWidth="1.3"
            opacity="0.82"
          />
          {coreFlare(120, 120, 50, 32)}
        </g>
      );
      break;
  }

  return (
    <g className={`astral-svg-root astral-${config.id}`}>
      {defs}
      {art}
    </g>
  );
}
