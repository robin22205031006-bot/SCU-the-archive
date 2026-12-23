import { type ReactNode, useId } from "react";
import { motion } from "framer-motion";
import { CODEX_FX_EASE, type CodexFxAbility, type CodexFxPhaseId } from "./codex-fx-data";

interface ArtProps {
  c1: string;
  c2: string;
  phase: CodexFxPhaseId;
  active: boolean;
  dur: number;
}

const CENTER = { transformBox: "view-box" as const, transformOrigin: "140px 140px" };

function AstrolabeFrame({
  c1,
  c2,
  phase,
  active,
  dur,
  compact,
  gradId,
}: ArtProps & { compact?: boolean; gradId: string }) {
  const glowOpacity =
    phase === "release" ? 0.42 : phase === "resonance" ? 0.28 : phase === "invoke" ? 0.22 : 0.16;

  return (
    <g>
      <defs>
        <radialGradient id={gradId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={c1} stopOpacity={glowOpacity} />
          <stop offset="55%" stopColor={c2} stopOpacity={glowOpacity * 0.35} />
          <stop offset="100%" stopColor={c1} stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="140" cy="140" r="126" fill={`url(#${gradId})`} />

      {/* Outer rotating calibration ring */}
      <motion.g
        style={CENTER}
        animate={active ? { rotate: 360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 4.2, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      >
        <circle
          cx="140"
          cy="140"
          r="122"
          fill="none"
          stroke={c1}
          strokeOpacity="0.32"
          strokeWidth={compact ? "1.6" : "1"}
          strokeDasharray="4 10"
        />
        <path
          d="M140 12 L144 21 L140 25 L136 21 Z M140 268 L144 259 L140 255 L136 259 Z M12 140 L21 144 L25 140 L21 136 Z M268 140 L259 144 L255 140 L259 136 Z"
          fill={c2}
          fillOpacity="0.65"
        />
      </motion.g>

      {/* Inner counter-rotating ring */}
      {!compact && (
        <motion.g
          style={CENTER}
          animate={active ? { rotate: -360 } : { rotate: 0 }}
          transition={
            active ? { duration: dur * 3.1, repeat: Infinity, ease: "linear" } : { duration: 0 }
          }
        >
          <circle
            cx="140"
            cy="140"
            r="104"
            fill="none"
            stroke={c2}
            strokeOpacity="0.24"
            strokeWidth="0.9"
            strokeDasharray="24 14"
          />
        </motion.g>
      )}

      {/* Drawn hairline circle */}
      <motion.circle
        cx="140"
        cy="140"
        r="90"
        fill="none"
        stroke={c1}
        strokeOpacity="0.28"
        strokeWidth="1"
        initial={active ? { pathLength: 0 } : { pathLength: 1 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: active ? 0.9 : 0, ease: CODEX_FX_EASE }}
      />
    </g>
  );
}

function AthenasJudgementArt({ c1, c2, phase, active, dur }: ArtProps) {
  const tilt = phase === "invoke" ? -6 : phase === "resonance" ? 7 : phase === "release" ? 0 : -2;
  const beamScale = phase === "release" ? 1 : phase === "resonance" ? 0.42 : 0.18;

  return (
    <g>
      {/* Dual-fault outer court ring */}
      <motion.circle
        cx="140"
        cy="140"
        r="74"
        fill="none"
        stroke={c2}
        strokeWidth="1.4"
        strokeDasharray="6 6"
        initial={active ? { pathLength: 0 } : { pathLength: 1 }}
        animate={{ pathLength: 1, opacity: phase === "aftermath" ? 0.45 : 0.85 }}
        transition={{ duration: active ? 0.85 : 0, ease: CODEX_FX_EASE }}
      />

      {/* Crimson verdict plumb beam */}
      <motion.line
        x1="140"
        y1="52"
        x2="140"
        y2="228"
        stroke={c1}
        strokeWidth={phase === "release" ? "4" : "2"}
        strokeLinecap="round"
        style={{ transformBox: "view-box", transformOrigin: "140px 52px" }}
        animate={{
          scaleY: beamScale,
          opacity: phase === "release" ? [0.75, 1, 0.75] : 0.65,
        }}
        transition={
          active && phase === "release"
            ? { duration: dur * 0.45, repeat: Infinity, ease: "easeInOut" }
            : { duration: 0.45, ease: CODEX_FX_EASE }
        }
      />

      {/* Central pillar */}
      <path
        d="M140 76 L140 202 M118 202 L162 202 M126 196 L154 196"
        fill="none"
        stroke={c2}
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Tilting balance beam & pans */}
      <motion.g
        style={{ transformBox: "view-box", transformOrigin: "140px 104px" }}
        animate={active && phase === "resonance" ? { rotate: [-8, 8, -8] } : { rotate: tilt }}
        transition={
          active && phase === "resonance"
            ? { duration: dur * 0.7, repeat: Infinity, ease: "easeInOut" }
            : { duration: 0.55, ease: CODEX_FX_EASE }
        }
      >
        <path
          d="M78 104 Q140 94 202 104"
          fill="none"
          stroke={c2}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Left pan */}
        <path d="M88 104 L74 148 M88 104 L102 148" stroke={c2} strokeWidth="1.2" opacity="0.8" />
        <path
          d="M68 148 Q88 164 108 148 Z"
          fill={c2}
          fillOpacity="0.22"
          stroke={c2}
          strokeWidth="1.8"
        />
        {/* Right pan */}
        <path d="M192 104 L178 148 M192 104 L206 148" stroke={c2} strokeWidth="1.2" opacity="0.8" />
        <path
          d="M172 148 Q192 164 212 148 Z"
          fill={c1}
          fillOpacity={phase === "release" ? "0.42" : "0.22"}
          stroke={c1}
          strokeWidth="1.8"
        />
      </motion.g>

      {/* Golden Eye crown */}
      <motion.g
        animate={{ scale: phase === "release" ? 1.12 : 1 }}
        style={{ transformBox: "view-box", transformOrigin: "140px 80px" }}
        transition={{ duration: 0.45, ease: CODEX_FX_EASE }}
      >
        <path
          d="M116 80 Q140 60 164 80 Q140 100 116 80 Z"
          fill="#0b0d14"
          fillOpacity="0.7"
          stroke={c2}
          strokeWidth="2"
        />
        <circle cx="140" cy="80" r="7" fill={c1} />
        <circle cx="140" cy="80" r="2.6" fill="#fff7e6" />
      </motion.g>
    </g>
  );
}

function heptagonPath(radius: number, rotationDeg = 0): string {
  const pts: string[] = [];
  for (let i = 0; i < 7; i++) {
    const idx = (i * 2) % 7;
    const rad = ((idx * 360) / 7 - 90 + rotationDeg) * (Math.PI / 180);
    pts.push(
      `${(140 + Math.cos(rad) * radius).toFixed(1)},${(140 + Math.sin(rad) * radius).toFixed(1)}`,
    );
  }
  return `M${pts.join(" L")} Z`;
}

function AetherDominionArt({ c1, c2, phase, active, dur }: ArtProps) {
  const slitWidth =
    phase === "release" ? 18 : phase === "resonance" ? 11 : phase === "invoke" ? 5 : 8;
  const shards = [
    { x: 90, y: 84, r: 5 },
    { x: 192, y: 92, r: 4 },
    { x: 84, y: 190, r: 4.5 },
    { x: 196, y: 186, r: 5.5 },
  ];

  return (
    <g>
      {/* Outer counter-rotating heptagram */}
      <motion.path
        d={heptagonPath(76, 0)}
        fill="none"
        stroke={c1}
        strokeWidth="1.6"
        strokeOpacity={phase === "resonance" ? 0.6 : 0.85}
        style={CENTER}
        animate={active ? { rotate: 360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 3.4, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      />

      {/* Inner sheared heptagram */}
      <motion.path
        d={heptagonPath(50, 26)}
        fill="none"
        stroke={c2}
        strokeWidth="1.4"
        strokeOpacity="0.8"
        style={CENTER}
        animate={active ? { rotate: -360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 2.4, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      />

      {/* Pure void slit */}
      <motion.ellipse
        cx="140"
        cy="140"
        rx={slitWidth}
        ry="74"
        fill="#05060b"
        stroke={c2}
        strokeWidth="1.8"
        animate={{ rx: slitWidth, opacity: phase === "aftermath" ? 0.72 : 1 }}
        transition={{ duration: 0.45, ease: CODEX_FX_EASE }}
      />

      {/* Phasing void blade */}
      <motion.line
        x1="62"
        y1="204"
        x2="218"
        y2="76"
        stroke={c2}
        strokeWidth={phase === "release" ? "3.2" : "1.6"}
        strokeLinecap="round"
        initial={active ? { pathLength: 0 } : { pathLength: 1 }}
        animate={{
          pathLength: 1,
          opacity: phase === "release" ? [0.6, 1, 0.6] : 0.55,
        }}
        transition={
          active && phase === "release"
            ? { duration: dur * 0.45, repeat: Infinity, ease: "easeInOut" }
            : { duration: 0.7, ease: CODEX_FX_EASE }
        }
      />

      {/* Drifting absence shards */}
      {shards.map((s, i) => (
        <motion.rect
          key={i}
          x={s.x - s.r}
          y={s.y - s.r}
          width={s.r * 2}
          height={s.r * 2}
          transform={`rotate(45 ${s.x} ${s.y})`}
          fill={i % 2 === 0 ? c2 : c1}
          fillOpacity="0.65"
          animate={active ? { y: [0, -6, 0], opacity: [0.35, 0.9, 0.35] } : { y: 0, opacity: 0.7 }}
          transition={{
            duration: dur * (0.55 + i * 0.12),
            repeat: active ? Infinity : 0,
            ease: "easeInOut",
          }}
        />
      ))}
    </g>
  );
}

function OmniErgonArt({ c1, c2, phase, active, dur }: ArtProps) {
  const streams = [
    { color: "#f97316", d: "M140 42 C118 76, 126 102, 140 120" },
    { color: "#38bdf8", d: "M225 91 C190 92, 174 114, 158 130" },
    { color: "#a78bfa", d: "M225 189 C192 174, 172 158, 158 150" },
    { color: "#34d399", d: "M140 238 C162 204, 154 178, 140 160" },
    { color: "#f43f5e", d: "M55 189 C88 188, 106 166, 122 150" },
    { color: "#fde047", d: "M55 91 C88 106, 108 122, 122 130" },
  ];

  const hex = "M140 100 L175 120 L175 160 L140 180 L105 160 L105 120 Z";

  return (
    <g>
      {/* 6 colored intake streams */}
      {streams.map((st, idx) => (
        <motion.path
          key={idx}
          d={st.d}
          fill="none"
          stroke={st.color}
          strokeWidth={phase === "resonance" ? "2.8" : "2"}
          strokeLinecap="round"
          strokeDasharray="16 10"
          animate={
            active
              ? {
                  strokeDashoffset: phase === "release" ? [0, 52] : [52, 0],
                  opacity: phase === "aftermath" ? 0.45 : 0.92,
                }
              : { opacity: 0.78 }
          }
          transition={{
            duration: dur * 0.65,
            repeat: active ? Infinity : 0,
            ease: "linear",
          }}
        />
      ))}

      {/* Hexagonal capacitor vessel */}
      <motion.path
        d={hex}
        fill={c1}
        fillOpacity={phase === "release" ? 0.24 : 0.1}
        stroke={c1}
        strokeWidth="2.2"
        style={CENTER}
        animate={active ? { rotate: 360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 4.5, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      />

      {/* Inner prism triangle */}
      <motion.polygon
        points="140,114 162,152 118,152"
        fill="none"
        stroke={c2}
        strokeWidth="1.6"
        style={CENTER}
        animate={active ? { rotate: -360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 3.2, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      />

      {/* White-gold core */}
      <motion.circle
        cx="140"
        cy="140"
        r={phase === "release" ? 14 : phase === "resonance" ? 11 : 8}
        fill={c2}
        animate={
          active
            ? {
                scale: phase === "release" ? [1, 1.25, 1] : [0.95, 1.08, 0.95],
              }
            : { scale: 1 }
        }
        style={CENTER}
        transition={{
          duration: active ? dur * 0.5 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
      <circle cx="140" cy="140" r="5" fill="#ffffff" />
    </g>
  );
}

function WindGuardianArt({ c1, c2, phase, active, dur }: ArtProps) {
  return (
    <g>
      <motion.g
        style={CENTER}
        animate={active ? { rotate: 360 } : { rotate: 0 }}
        transition={
          active
            ? {
                duration: dur * (phase === "release" ? 1.15 : 2.1),
                repeat: Infinity,
                ease: "linear",
              }
            : { duration: 0 }
        }
      >
        {[0, 120, 240].map((deg) => (
          <path
            key={deg}
            transform={`rotate(${deg} 140 140)`}
            d="M140 62 C192 64, 214 110, 198 154 C188 180, 162 192, 146 178 C138 171, 142 158, 152 154"
            fill="none"
            stroke={deg === 120 ? c2 : c1}
            strokeWidth={deg === 0 ? "3.2" : "2.2"}
            strokeLinecap="round"
            strokeOpacity={deg === 240 ? 0.65 : 0.92}
          />
        ))}
      </motion.g>

      {/* Wind-rose compass eye */}
      <motion.g
        style={CENTER}
        animate={
          active ? { scale: phase === "release" ? [1, 1.1, 1] : [0.96, 1.04, 0.96] } : { scale: 1 }
        }
        transition={{
          duration: active ? dur * 0.7 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      >
        <path
          d="M140 108 L148 132 L172 140 L148 148 L140 172 L132 148 L108 140 L132 132 Z"
          fill={c1}
          fillOpacity="0.2"
          stroke={c2}
          strokeWidth="1.6"
        />
        <circle cx="140" cy="140" r="7" fill="#090b11" stroke={c1} strokeWidth="2" />
      </motion.g>
    </g>
  );
}

function WaterGuardianArt({ c1, c2, phase, active, dur }: ArtProps) {
  const locked = phase === "release";

  return (
    <g>
      {/* Tidal ripple rings */}
      {[34, 54, 74].map((r, i) => (
        <motion.circle
          key={r}
          cx="140"
          cy="140"
          r={r}
          fill="none"
          stroke={i === 1 ? c2 : c1}
          strokeWidth={locked ? "1.8" : "1.2"}
          strokeOpacity={locked ? 0.75 : 0.45}
          strokeDasharray={locked ? "none" : "10 6"}
          animate={
            active && !locked
              ? { scale: [0.94, 1.05, 0.94], opacity: [0.35, 0.75, 0.35] }
              : { scale: 1, opacity: locked ? 0.78 : 0.55 }
          }
          style={CENTER}
          transition={{
            duration: dur * (0.7 + i * 0.12),
            repeat: active && !locked ? Infinity : 0,
            ease: "easeInOut",
          }}
        />
      ))}

      {/* Six-pointed cryo-lotus */}
      <motion.g
        style={CENTER}
        animate={active ? { rotate: locked ? 30 : 360 } : { rotate: 0 }}
        transition={
          active
            ? locked
              ? { duration: 0.45, ease: CODEX_FX_EASE }
              : { duration: dur * 3.8, repeat: Infinity, ease: "linear" }
            : { duration: 0 }
        }
      >
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <path
            key={deg}
            transform={`rotate(${deg} 140 140)`}
            d="M140 72 L151 112 L140 132 L129 112 Z"
            fill={locked ? c2 : c1}
            fillOpacity={locked ? 0.38 : 0.16}
            stroke={c2}
            strokeWidth="1.5"
          />
        ))}
      </motion.g>

      <circle cx="140" cy="140" r="10" fill={c2} fillOpacity="0.9" />
      <circle cx="140" cy="140" r="4" fill="#0b1526" />
    </g>
  );
}

function FireGuardianArt({ c1, c2, phase, active, dur }: ArtProps) {
  return (
    <g>
      <motion.g
        style={CENTER}
        animate={active ? { rotate: 360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 3.1, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      >
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <path
            key={deg}
            transform={`rotate(${deg} 140 140)`}
            d="M140 62 C158 84, 160 112, 140 124 C120 112, 122 84, 140 62 Z"
            fill={deg % 120 === 0 ? c1 : c2}
            fillOpacity={phase === "release" ? 0.55 : 0.28}
            stroke={deg % 120 === 0 ? c2 : c1}
            strokeWidth="1.6"
          />
        ))}
      </motion.g>

      {/* Rising ember diamonds */}
      {[
        { x: 112, y: 78 },
        { x: 168, y: 84 },
        { x: 140, y: 54 },
      ].map((pt, i) => (
        <motion.rect
          key={i}
          x={pt.x - 4}
          y={pt.y - 4}
          width="8"
          height="8"
          transform={`rotate(45 ${pt.x} ${pt.y})`}
          fill={c2}
          animate={active ? { y: [0, -10, -18], opacity: [0, 1, 0] } : { y: 0, opacity: 0.7 }}
          transition={{
            duration: dur * (0.6 + i * 0.12),
            repeat: active ? Infinity : 0,
            ease: "easeOut",
          }}
        />
      ))}

      {/* Central solar teardrop */}
      <motion.path
        d="M140 108 C160 132, 160 164, 140 172 C120 164, 120 132, 140 108 Z"
        fill={c2}
        stroke="#fff7e6"
        strokeWidth="1.6"
        style={CENTER}
        animate={
          active ? { scale: phase === "release" ? [1, 1.12, 1] : [0.96, 1.04, 0.96] } : { scale: 1 }
        }
        transition={{
          duration: active ? dur * 0.65 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
      <circle cx="140" cy="148" r="8" fill="#ffffff" fillOpacity="0.88" />
    </g>
  );
}

function NatureGuardianArt({ c1, c2, phase, active, dur }: ArtProps) {
  return (
    <g>
      <motion.g
        style={CENTER}
        animate={active ? { rotate: 360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 4.2, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      >
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 140 140)`}>
            <circle
              cx="140"
              cy="104"
              r={phase === "release" ? "38" : "34"}
              fill={c1}
              fillOpacity="0.09"
              stroke={deg % 120 === 0 ? c1 : c2}
              strokeWidth="1.5"
            />
            <line
              x1="140"
              y1="132"
              x2="140"
              y2="74"
              stroke={c2}
              strokeOpacity="0.68"
              strokeWidth="1.2"
            />
          </g>
        ))}
      </motion.g>

      {/* Pollen motes */}
      {[
        { x: 96, y: 102 },
        { x: 184, y: 106 },
        { x: 102, y: 178 },
        { x: 178, y: 174 },
      ].map((m, i) => (
        <motion.circle
          key={i}
          cx={m.x}
          cy={m.y}
          r="3.2"
          fill={c2}
          animate={active ? { y: [0, -6, 0], opacity: [0.35, 0.95, 0.35] } : { opacity: 0.7 }}
          transition={{
            duration: dur * (0.65 + i * 0.11),
            repeat: active ? Infinity : 0,
            ease: "easeInOut",
          }}
        />
      ))}

      <circle cx="140" cy="140" r="10" fill={c1} stroke={c2} strokeWidth="2" />
    </g>
  );
}

function SkyGuardianArt({ c1, c2, phase, active, dur }: ArtProps) {
  return (
    <g>
      {/* Horizon vault arcs */}
      <path
        d="M68 156 A72 72 0 0 1 212 156"
        fill="none"
        stroke={c2}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeOpacity="0.88"
      />
      <path
        d="M86 156 A54 54 0 0 1 194 156"
        fill="none"
        stroke={c1}
        strokeWidth="1.7"
        strokeDasharray="6 6"
      />

      {/* Twin lightning needles */}
      <motion.g
        animate={
          active ? { opacity: phase === "release" ? [0.55, 1, 0.55] : 0.78 } : { opacity: 0.85 }
        }
        transition={{
          duration: active ? dur * 0.4 : 0,
          repeat: active && phase === "release" ? Infinity : 0,
          ease: "easeInOut",
        }}
      >
        <path
          d="M114 96 L104 134 L118 134 L106 184"
          fill="none"
          stroke={c2}
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d="M166 96 L176 134 L162 134 L174 184"
          fill="none"
          stroke={c2}
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </motion.g>

      {/* Cloud bank lines */}
      <path
        d="M90 182 Q140 166 190 182"
        fill="none"
        stroke={c2}
        strokeOpacity="0.6"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M110 198 Q140 188 170 198"
        fill="none"
        stroke={c1}
        strokeOpacity="0.65"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Zenith sun-eye */}
      <motion.g
        style={{ transformBox: "view-box", transformOrigin: "140px 88px" }}
        animate={
          active ? { scale: phase === "release" ? [1, 1.15, 1] : [0.96, 1.04, 0.96] } : { scale: 1 }
        }
        transition={{
          duration: active ? dur * 0.6 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      >
        <circle cx="140" cy="88" r="14" fill="#090b11" stroke={c1} strokeWidth="2.2" />
        <circle cx="140" cy="88" r="6" fill={c2} />
      </motion.g>
    </g>
  );
}

function octagonPath(r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const a = ((i * 45 + 22.5) * Math.PI) / 180;
    pts.push(`${(140 + Math.cos(a) * r).toFixed(1)},${(140 + Math.sin(a) * r).toFixed(1)}`);
  }
  return `M${pts.join(" L")} Z`;
}

function EarthGuardianArt({ c1, c2, phase, active, dur }: ArtProps) {
  const lift = phase === "release" ? 8 : phase === "resonance" ? 4 : 0;

  return (
    <g>
      {/* Stepped bedrock octagons */}
      <path d={octagonPath(78)} fill="none" stroke={c2} strokeWidth="2.4" strokeOpacity="0.82" />
      <path d={octagonPath(58)} fill={c2} fillOpacity="0.12" stroke={c1} strokeWidth="1.8" />

      {/* Four lifting monolith slabs */}
      {[
        { x: 126, y: 66, dx: 0, dy: -lift },
        { x: 126, y: 186, dx: 0, dy: lift },
        { x: 66, y: 126, dx: -lift, dy: 0 },
        { x: 186, y: 126, dx: lift, dy: 0 },
      ].map((slab, i) => (
        <motion.rect
          key={i}
          x={slab.x}
          y={slab.y}
          width="28"
          height="28"
          rx="3"
          fill="#1b140d"
          stroke={c1}
          strokeWidth="1.8"
          animate={{ x: slab.x + slab.dx, y: slab.y + slab.dy }}
          transition={{ duration: 0.45, ease: CODEX_FX_EASE }}
        />
      ))}

      {/* Glowing amber fault core */}
      <motion.rect
        x="120"
        y="120"
        width="40"
        height="40"
        transform="rotate(45 140 140)"
        fill={c1}
        fillOpacity={phase === "release" ? 0.52 : 0.25}
        stroke={c1}
        strokeWidth="2.2"
        style={CENTER}
        animate={
          active ? { scale: phase === "release" ? [1, 1.1, 1] : [0.97, 1.03, 0.97] } : { scale: 1 }
        }
        transition={{
          duration: active ? dur * 0.72 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
      <circle cx="140" cy="140" r="6" fill="#fef3c7" />
    </g>
  );
}

function BloodArtEmblem({ c1, c2, phase, active, dur }: ArtProps) {
  return (
    <g>
      {/* Rotating forged iron crescents */}
      <motion.g
        style={CENTER}
        animate={active ? { rotate: 360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 4.5, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      >
        <path
          d="M140 62 A78 78 0 0 1 218 140 A66 66 0 0 0 140 76 Z"
          fill="#450a0a"
          stroke={c1}
          strokeWidth="1.5"
        />
        <path
          d="M140 218 A78 78 0 0 1 62 140 A66 66 0 0 0 140 204 Z"
          fill="#450a0a"
          stroke={c1}
          strokeWidth="1.5"
        />
      </motion.g>

      {/* Arterial diamond knot */}
      <path
        d="M140 84 L196 140 L140 196 L84 140 Z"
        fill="none"
        stroke={c2}
        strokeWidth="1.5"
        strokeOpacity="0.68"
      />
      <path
        d="M140 100 L180 140 L140 180 L100 140 Z"
        fill={c1}
        fillOpacity="0.16"
        stroke={c1}
        strokeWidth="2"
      />

      {/* Lineage drop with double heartbeat pulse */}
      <motion.path
        d="M140 108 C158 134, 160 154, 140 166 C120 154, 122 134, 140 108 Z"
        fill={c1}
        stroke={c2}
        strokeWidth="1.6"
        style={CENTER}
        animate={active ? { scale: [1, 1.07, 1, 1.13, 1] } : { scale: 1 }}
        transition={{
          duration: active ? dur * 0.65 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
      <path
        d="M135 128 C131 138, 132 146, 137 151"
        fill="none"
        stroke={c2}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />
    </g>
  );
}

function AncientArtEmblem({ c1, c2, phase, active, dur }: ArtProps) {
  const squareRot = phase === "release" ? 45 : 0;

  return (
    <g>
      {/* Carved ink circle */}
      <motion.circle
        cx="140"
        cy="140"
        r="76"
        fill="none"
        stroke={c1}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeDasharray="190 12 110 10 90 14"
        initial={active ? { pathLength: 0 } : { pathLength: 1 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: active ? 1.1 : 0, ease: CODEX_FX_EASE }}
      />

      {/* Four bronze seal brackets */}
      {[
        "M74 92 L74 74 L92 74",
        "M188 74 L206 74 L206 92",
        "M206 188 L206 206 L188 206",
        "M92 206 L74 206 L74 188",
      ].map((d, i) => (
        <path key={i} d={d} fill="none" stroke={c2} strokeWidth="2.2" strokeLinecap="square" />
      ))}

      {/* Inner sacred square rotating to 45° on release */}
      <motion.rect
        x="100"
        y="100"
        width="80"
        height="80"
        fill={c2}
        fillOpacity="0.1"
        stroke={c1}
        strokeWidth="2"
        style={CENTER}
        animate={{ rotate: squareRot }}
        transition={{ duration: 0.65, ease: CODEX_FX_EASE }}
      />

      {/* Fixed counterpart square forming an octet on release */}
      <rect x="112" y="112" width="56" height="56" fill="none" stroke={c2} strokeWidth="1.6" />

      <motion.circle
        cx="140"
        cy="140"
        r="9"
        fill={c2}
        style={CENTER}
        animate={active ? { scale: [0.95, 1.08, 0.95] } : { scale: 1 }}
        transition={{
          duration: active ? dur * 0.8 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
    </g>
  );
}

// ---- 10 Bespoke Legendary Emblems ----

function QahrAlWujudArt({ c1, c2, phase, active, dur }: ArtProps) {
  const compression = phase === "release" ? 0.72 : phase === "resonance" ? 0.88 : 1;

  return (
    <g>
      {/* Compressing command rings */}
      {[78, 60, 42].map((r, i) => (
        <motion.circle
          key={r}
          cx="140"
          cy="140"
          r={r}
          fill="none"
          stroke={i === 0 ? c1 : c2}
          strokeWidth={phase === "release" ? "2.4" : "1.5"}
          strokeOpacity={phase === "aftermath" ? 0.45 : 0.85 - i * 0.14}
          style={CENTER}
          animate={
            active
              ? {
                  scale:
                    phase === "release"
                      ? [compression, compression + 0.08, compression]
                      : compression,
                }
              : { scale: 1 }
          }
          transition={{
            duration: active ? dur * 0.65 : 0.45,
            repeat: active && phase === "release" ? Infinity : 0,
            ease: CODEX_FX_EASE,
          }}
        />
      ))}

      {/* Downward gravity decree bars */}
      {[100, 140, 180].map((x) => (
        <motion.line
          key={x}
          x1={x}
          y1="62"
          x2={x}
          y2={phase === "release" ? "214" : "178"}
          stroke={c1}
          strokeOpacity="0.45"
          strokeWidth="1.2"
          strokeDasharray="6 6"
          animate={{ opacity: phase === "release" ? 0.9 : 0.4 }}
          transition={{ duration: 0.4 }}
        />
      ))}

      {/* Sovereign three-point crown */}
      <motion.g
        style={{ transformBox: "view-box", transformOrigin: "140px 132px" }}
        animate={
          active ? { y: phase === "release" ? 10 : phase === "resonance" ? -3 : 0 } : { y: 0 }
        }
        transition={{ duration: 0.5, ease: CODEX_FX_EASE }}
      >
        <path
          d="M96 154 L106 106 L128 128 L140 88 L152 128 L174 106 L184 154 Z"
          fill={c1}
          fillOpacity="0.22"
          stroke={c2}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <line
          x1="92"
          y1="166"
          x2="188"
          y2="166"
          stroke={c1}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="140" cy="88" r="4.5" fill={c2} />
      </motion.g>
    </g>
  );
}

function OmniArgonArt({ c1, c2, phase, active, dur }: ArtProps) {
  const rays = [
    { angle: 0, color: "#38bdf8" },
    { angle: 60, color: "#a78bfa" },
    { angle: 120, color: "#f472b6" },
    { angle: 180, color: "#fb923c" },
    { angle: 240, color: "#34d399" },
    { angle: 300, color: "#fde047" },
  ];

  return (
    <g>
      {/* Six prismatic rays */}
      {rays.map((ray, i) => (
        <motion.line
          key={ray.angle}
          x1="140"
          y1="140"
          x2="140"
          y2={phase === "release" ? "46" : "66"}
          transform={`rotate(${ray.angle} 140 140)`}
          stroke={ray.color}
          strokeWidth={phase === "release" ? "3" : "1.8"}
          strokeLinecap="round"
          animate={
            active
              ? { opacity: phase === "release" ? [0.65, 1, 0.65] : [0.4, 0.8, 0.4] }
              : { opacity: 0.72 }
          }
          transition={{
            duration: dur * (0.55 + i * 0.06),
            repeat: active ? Infinity : 0,
            ease: "easeInOut",
          }}
        />
      ))}

      {/* Rotating octagonal prism lens */}
      <motion.path
        d={octagonPath(56)}
        fill={c1}
        fillOpacity="0.14"
        stroke={c2}
        strokeWidth="2.2"
        style={CENTER}
        animate={active ? { rotate: 360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 4.4, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      />
      <motion.path
        d={octagonPath(34)}
        fill="none"
        stroke={c1}
        strokeWidth="1.6"
        style={CENTER}
        animate={active ? { rotate: -360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 2.8, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      />
      <circle cx="140" cy="140" r="10" fill={c2} />
      <circle cx="140" cy="140" r="4.5" fill="#ffffff" />
    </g>
  );
}

function RealityBendArt({ c1, c2, phase, active, dur }: ArtProps) {
  const skew = phase === "release" ? 14 : phase === "resonance" ? 8 : 0;

  return (
    <g>
      {/* Warped hyperbolic grid planes */}
      <motion.g
        style={CENTER}
        animate={{ skewX: skew }}
        transition={{ duration: 0.55, ease: CODEX_FX_EASE }}
      >
        <path
          d="M72 96 Q140 60 208 96 Q172 140 208 184 Q140 220 72 184 Q108 140 72 96 Z"
          fill={c1}
          fillOpacity="0.14"
          stroke={c1}
          strokeWidth="2"
        />
        <path
          d="M96 72 Q140 108 184 72 Q220 140 184 208 Q140 172 96 208 Q60 140 96 72 Z"
          fill="none"
          stroke={c2}
          strokeWidth="1.5"
          strokeDasharray="8 6"
        />
      </motion.g>

      {/* Fault slash */}
      <motion.line
        x1="56"
        y1="140"
        x2="224"
        y2="140"
        stroke={c2}
        strokeWidth={phase === "release" ? "2.6" : "1.2"}
        strokeOpacity="0.85"
        style={CENTER}
        animate={
          active ? { rotate: phase === "release" ? [0, -18, 0] : [0, 8, -8, 0] } : { rotate: 0 }
        }
        transition={{
          duration: active ? dur * 0.8 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />

      {/* Inverted singularity iris */}
      <motion.circle
        cx="140"
        cy="140"
        r="20"
        fill="#05060b"
        stroke={c1}
        strokeWidth="2.4"
        style={CENTER}
        animate={
          active ? { scale: phase === "release" ? [1, 1.24, 1] : [0.94, 1.06, 0.94] } : { scale: 1 }
        }
        transition={{
          duration: active ? dur * 0.6 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
      <circle cx="140" cy="140" r="6" fill={c2} />
    </g>
  );
}

function AstrapoArt({ c1, c2, phase, active, dur }: ArtProps) {
  return (
    <g>
      {/* Capacitor arc tracks */}
      <motion.g
        style={CENTER}
        animate={active ? { rotate: 360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 2.6, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      >
        <path
          d="M72 140 A68 68 0 0 1 140 72"
          fill="none"
          stroke={c1}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M208 140 A68 68 0 0 1 140 208"
          fill="none"
          stroke={c2}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </motion.g>

      {/* Center sovereign bolt spear */}
      <motion.path
        d="M150 58 L108 144 L138 144 L126 222 L176 128 L144 128 Z"
        fill={phase === "release" ? c2 : c1}
        fillOpacity={phase === "release" ? 0.92 : 0.68}
        stroke="#ffffff"
        strokeWidth="1.5"
        strokeLinejoin="round"
        style={CENTER}
        animate={
          active
            ? {
                scale: phase === "release" ? [1, 1.12, 0.98, 1] : [0.96, 1.03, 0.96],
                opacity: phase === "release" ? [0.75, 1, 0.85, 1] : 0.92,
              }
            : { scale: 1 }
        }
        transition={{
          duration: active ? dur * 0.42 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
    </g>
  );
}

function AetherArt({ c1, c2, phase, active, dur }: ArtProps) {
  const offset = phase === "release" ? 14 : phase === "resonance" ? 8 : 3;

  return (
    <g>
      {[-1, 0, 1].map((idx) => (
        <motion.rect
          key={idx}
          x="96"
          y="96"
          width="88"
          height="88"
          transform="rotate(45 140 140)"
          fill={idx === 0 ? c1 : "none"}
          fillOpacity={idx === 0 ? 0.14 : 0}
          stroke={idx === 0 ? c2 : c1}
          strokeWidth={idx === 0 ? "2" : "1.4"}
          strokeOpacity={idx === 0 ? 0.92 : 0.52}
          animate={{ x: 96 + idx * offset, y: 96 - idx * offset * 0.5 }}
          transition={{ duration: 0.55, ease: CODEX_FX_EASE }}
        />
      ))}

      <motion.path
        d="M140 106 L149 131 L174 140 L149 149 L140 174 L131 149 L106 140 L131 131 Z"
        fill={c2}
        style={CENTER}
        animate={
          active ? { scale: phase === "release" ? [1, 1.18, 1] : [0.95, 1.05, 0.95] } : { scale: 1 }
        }
        transition={{
          duration: active ? dur * 0.65 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
    </g>
  );
}

function BloodManipulationArt({ c1, c2, phase, active, dur }: ArtProps) {
  const thrust = phase === "release" ? 12 : 0;

  return (
    <g>
      {/* Vascular orbiting ring */}
      <motion.circle
        cx="140"
        cy="140"
        r="58"
        fill="none"
        stroke={c1}
        strokeWidth="2.4"
        strokeDasharray="36 12 18 10"
        style={CENTER}
        animate={active ? { rotate: 360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 2.5, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      />

      {/* Four crossing crimson lances */}
      {[0, 90, 180, 270].map((deg) => (
        <motion.path
          key={deg}
          transform={`rotate(${deg} 140 140)`}
          d={`M140 ${48 - thrust} L148 118 L140 132 L132 118 Z`}
          fill={c1}
          fillOpacity="0.82"
          stroke={c2}
          strokeWidth="1.2"
          transition={{ duration: 0.4 }}
        />
      ))}

      <circle cx="140" cy="140" r="14" fill="#450a0a" stroke={c2} strokeWidth="1.8" />
      <circle cx="140" cy="140" r="6" fill={c1} />
    </g>
  );
}

function RedLightningArt({ c1, c2, phase, active, dur }: ArtProps) {
  return (
    <g>
      {/* Cracked bloodline crest ring */}
      <circle
        cx="140"
        cy="140"
        r="64"
        fill="none"
        stroke={c1}
        strokeWidth="2"
        strokeDasharray="22 8 10 8"
      />

      {/* Three jagged volatile scarlet forks */}
      {[0, 120, 240].map((deg, i) => (
        <motion.path
          key={deg}
          transform={`rotate(${deg} 140 140)`}
          d="M140 124 L132 98 L148 86 L136 52"
          fill="none"
          stroke={i === 1 ? c2 : c1}
          strokeWidth={phase === "release" ? "3" : "2.2"}
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={
            active
              ? {
                  opacity: phase === "release" ? [0.4, 1, 0.2, 1] : [0.55, 0.95, 0.55],
                }
              : { opacity: 0.9 }
          }
          transition={{
            duration: dur * (0.28 + i * 0.08),
            repeat: active ? Infinity : 0,
            ease: "easeInOut",
          }}
        />
      ))}

      <motion.circle
        cx="140"
        cy="140"
        r="16"
        fill={c1}
        stroke={c2}
        strokeWidth="2"
        style={CENTER}
        animate={active ? { scale: [1, 1.18, 0.96, 1.12, 1] } : { scale: 1 }}
        transition={{
          duration: active ? dur * 0.45 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
      <circle cx="140" cy="140" r="6" fill="#fff1f2" />
    </g>
  );
}

function DemonicArt({ c1, c2, phase, active, dur }: ArtProps) {
  return (
    <g>
      {/* Abyssal hex curse sigil */}
      <motion.path
        d="M140 72 L198 106 L198 174 L140 208 L82 174 L82 106 Z"
        fill={c1}
        fillOpacity="0.14"
        stroke={c1}
        strokeWidth="1.8"
        style={CENTER}
        animate={active ? { rotate: -360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 4.2, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      />

      {/* Sweeping obsidian horns */}
      <path
        d="M84 98 C72 146, 98 188, 140 198 C108 176, 94 142, 102 108 Z"
        fill="#1a091f"
        stroke={c2}
        strokeWidth="1.6"
      />
      <path
        d="M196 98 C208 146, 182 188, 140 198 C172 176, 186 142, 178 108 Z"
        fill="#1a091f"
        stroke={c2}
        strokeWidth="1.6"
      />

      {/* Crimson core slit eye */}
      <motion.g
        style={CENTER}
        animate={
          active ? { scale: phase === "release" ? [1, 1.14, 1] : [0.96, 1.04, 0.96] } : { scale: 1 }
        }
        transition={{
          duration: active ? dur * 0.68 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      >
        <path
          d="M114 140 Q140 116 166 140 Q140 164 114 140 Z"
          fill="#09050d"
          stroke={c2}
          strokeWidth="2"
        />
        <ellipse cx="140" cy="140" rx="5" ry="13" fill={c2} />
      </motion.g>
    </g>
  );
}

function DraconicFlameArt({ c1, c2, phase, active, dur }: ArtProps) {
  return (
    <g>
      {/* Sweeping dragon-wing thermal arcs */}
      <motion.path
        d="M66 168 C62 110, 98 76, 134 90 C108 106, 98 134, 112 162 Z"
        fill={c1}
        fillOpacity={phase === "release" ? 0.56 : 0.3}
        stroke={c2}
        strokeWidth="1.8"
        style={{ transformBox: "view-box", transformOrigin: "120px 145px" }}
        animate={
          active ? { rotate: phase === "release" ? [-6, 6, -6] : [-2, 2, -2] } : { rotate: 0 }
        }
        transition={{
          duration: active ? dur * 0.6 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
      <motion.path
        d="M214 168 C218 110, 182 76, 146 90 C172 106, 182 134, 168 162 Z"
        fill={c1}
        fillOpacity={phase === "release" ? 0.56 : 0.3}
        stroke={c2}
        strokeWidth="1.8"
        style={{ transformBox: "view-box", transformOrigin: "160px 145px" }}
        animate={active ? { rotate: phase === "release" ? [6, -6, 6] : [2, -2, 2] } : { rotate: 0 }}
        transition={{
          duration: active ? dur * 0.6 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />

      {/* Roaring central breath plume */}
      <motion.path
        d="M140 54 C168 104, 166 154, 140 198 C114 154, 112 104, 140 54 Z"
        fill={c2}
        fillOpacity="0.88"
        stroke={c1}
        strokeWidth="2"
        style={CENTER}
        animate={
          active
            ? { scaleY: phase === "release" ? [1, 1.14, 1] : [0.95, 1.05, 0.95] }
            : { scaleY: 1 }
        }
        transition={{
          duration: active ? dur * 0.52 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
      <path
        d="M140 96 C152 124, 150 154, 140 176 C130 154, 128 124, 140 96 Z"
        fill="#ffffff"
        fillOpacity="0.8"
      />
    </g>
  );
}

function DestructiveArt({ c1, c2, phase, active, dur }: ArtProps) {
  const spread = phase === "release" ? 16 : phase === "resonance" ? 6 : 0;

  return (
    <g>
      {/* Fracturing radial slabs */}
      {[
        { dx: -spread, dy: -spread, d: "M134 134 L82 134 L94 94 L134 82 Z" },
        { dx: spread, dy: -spread, d: "M146 134 L198 134 L186 94 L146 82 Z" },
        { dx: -spread, dy: spread, d: "M134 146 L82 146 L94 186 L134 198 Z" },
        { dx: spread, dy: spread, d: "M146 146 L198 146 L186 186 L146 198 Z" },
      ].map((piece, i) => (
        <motion.path
          key={i}
          d={piece.d}
          fill="#1f1210"
          stroke={i % 2 === 0 ? c1 : c2}
          strokeWidth="2"
          animate={{ x: piece.dx, y: piece.dy }}
          transition={{ duration: 0.42, ease: CODEX_FX_EASE }}
        />
      ))}

      {/* Shockwave burst ring */}
      <motion.circle
        cx="140"
        cy="140"
        r="52"
        fill="none"
        stroke={c2}
        strokeWidth="2"
        style={CENTER}
        animate={
          active && phase === "release"
            ? { scale: [0.6, 1.5], opacity: [0.95, 0] }
            : { scale: 1, opacity: 0.45 }
        }
        transition={{
          duration: dur * 0.58,
          repeat: active && phase === "release" ? Infinity : 0,
          ease: "easeOut",
        }}
      />

      <circle cx="140" cy="140" r="14" fill={c2} />
      <circle cx="140" cy="140" r="6" fill="#ffffff" />
    </g>
  );
}

// ---- 10 Bespoke Unique Emblems ----

function PrismorphArt({ c1, c2, phase, active, dur }: ArtProps) {
  const spread = phase === "release" ? 10 : phase === "resonance" ? 5 : 0;

  return (
    <g>
      <motion.polygon
        points="140,68 194,168 86,168"
        fill={c1}
        fillOpacity="0.14"
        stroke={c1}
        strokeWidth="2"
        style={CENTER}
        animate={active ? { rotate: 360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 3.8, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      />
      <motion.polygon
        points="140,212 86,112 194,112"
        fill={c2}
        fillOpacity="0.1"
        stroke={c2}
        strokeWidth="1.6"
        style={CENTER}
        animate={active ? { rotate: -360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 3.1, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      />
      <motion.rect
        x={124 - spread * 0.25}
        y={124 - spread * 0.25}
        width={32 + spread * 0.5}
        height={32 + spread * 0.5}
        transform="rotate(45 140 140)"
        fill="#0b0d14"
        stroke={c2}
        strokeWidth="2"
      />
      <circle cx="140" cy="140" r="6" fill={c1} />
    </g>
  );
}

function AzureRevenantArt({ c1, c2, phase, active, dur }: ArtProps) {
  return (
    <g>
      <motion.circle
        cx="140"
        cy="140"
        r="68"
        fill="none"
        stroke={c2}
        strokeWidth="1.6"
        strokeDasharray="18 10"
        style={CENTER}
        animate={active ? { rotate: 360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 4.2, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      />
      <motion.path
        d="M98 164 C90 120, 114 82, 140 72 C122 98, 118 128, 128 156 Z"
        fill={c1}
        fillOpacity="0.28"
        stroke={c1}
        strokeWidth="1.8"
      />
      <motion.path
        d="M182 164 C190 120, 166 82, 140 72 C158 98, 162 128, 152 156 Z"
        fill={c2}
        fillOpacity="0.24"
        stroke={c2}
        strokeWidth="1.8"
      />
      <motion.circle
        cx="140"
        cy="144"
        r={phase === "release" ? 18 : 13}
        fill={c1}
        fillOpacity="0.88"
        stroke="#ecfeff"
        strokeWidth="1.6"
        style={CENTER}
        animate={active ? { scale: [0.95, 1.09, 0.95] } : { scale: 1 }}
        transition={{
          duration: active ? dur * 0.72 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
    </g>
  );
}

function PaleborneArt({ c1, c2, phase, active, dur }: ArtProps) {
  return (
    <g>
      {/* Jagged Paleborne seven-peak crown */}
      <path
        d="M72 156 L84 96 L108 126 L124 88 L140 118 L156 88 L172 126 L196 96 L208 156 Z"
        fill="#19130a"
        stroke={c1}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <line
        x1="78"
        y1="168"
        x2="202"
        y2="168"
        stroke={c1}
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Crimson nightmare eye */}
      <motion.g
        style={{ transformBox: "view-box", transformOrigin: "140px 146px" }}
        animate={
          active ? { scale: phase === "release" ? [1, 1.12, 1] : [0.97, 1.03, 0.97] } : { scale: 1 }
        }
        transition={{
          duration: active ? dur * 0.8 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      >
        <path
          d="M112 146 Q140 124 168 146 Q140 168 112 146 Z"
          fill="#09070a"
          stroke={c2}
          strokeWidth="1.9"
        />
        <circle cx="140" cy="146" r="7" fill={c2} />
        <circle cx="140" cy="146" r="2.5" fill="#fff1f2" />
      </motion.g>
    </g>
  );
}

function OmenSightArt({ c1, c2, phase, active, dur }: ArtProps) {
  return (
    <g>
      {/* Outer fate-dot markers */}
      {[0, 120, 240].map((deg) => (
        <circle key={deg} cx="140" cy="68" r="4" transform={`rotate(${deg} 140 140)`} fill={c2} />
      ))}
      {/* Fracture hairline seam */}
      <motion.path
        d="M140 58 L134 102 L148 136 L132 178 L142 222"
        fill="none"
        stroke={c2}
        strokeWidth={phase === "release" ? "2.4" : "1.4"}
        strokeLinecap="round"
        strokeLinejoin="round"
        animate={{ opacity: phase === "release" ? 1 : 0.68 }}
        transition={{ duration: 0.4 }}
      />
      {/* Crimson foresight eye */}
      <motion.path
        d="M78 140 Q140 88 202 140 Q140 192 78 140 Z"
        fill={c1}
        fillOpacity="0.14"
        stroke={c1}
        strokeWidth="2.2"
        style={CENTER}
        animate={active ? { scaleY: [0.95, 1.04, 0.95] } : { scaleY: 1 }}
        transition={{
          duration: active ? dur * 0.78 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
      <circle cx="140" cy="140" r="14" fill="#18050b" stroke={c2} strokeWidth="1.8" />
      <circle cx="140" cy="140" r="5" fill={c1} />
    </g>
  );
}

function BloodResonanceArt({ c1, c2, phase, active, dur }: ArtProps) {
  return (
    <g>
      <motion.circle
        cx="124"
        cy="140"
        r="46"
        fill="none"
        stroke={c1}
        strokeWidth="2"
        style={CENTER}
        animate={active ? { scale: [0.94, 1.06, 0.94], opacity: [0.55, 0.95, 0.55] } : { scale: 1 }}
        transition={{
          duration: active ? dur * 0.75 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
      <motion.circle
        cx="156"
        cy="140"
        r="46"
        fill="none"
        stroke={c2}
        strokeWidth="2"
        style={CENTER}
        animate={active ? { scale: [1.06, 0.94, 1.06], opacity: [0.55, 0.95, 0.55] } : { scale: 1 }}
        transition={{
          duration: active ? dur * 0.75 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
      <motion.path
        d="M140 108 C156 134, 158 152, 140 166 C122 152, 124 134, 140 108 Z"
        fill={phase === "release" ? c2 : c1}
        fillOpacity="0.88"
        stroke="#ffffff"
        strokeWidth="1.4"
      />
    </g>
  );
}

function AtomokinesisArt({ c1, c2, phase, active, dur }: ArtProps) {
  return (
    <g>
      {[0, 60, -60].map((deg, i) => (
        <motion.g
          key={deg}
          transform={`rotate(${deg} 140 140)`}
          style={CENTER}
          animate={active ? { rotate: deg + (i % 2 === 0 ? 360 : -360) } : { rotate: deg }}
          transition={
            active
              ? { duration: dur * (2.6 + i * 0.6), repeat: Infinity, ease: "linear" }
              : { duration: 0 }
          }
        >
          <ellipse
            cx="140"
            cy="140"
            rx="72"
            ry="24"
            fill="none"
            stroke={i === 1 ? c2 : c1}
            strokeWidth="1.6"
            strokeOpacity="0.82"
          />
          <circle cx="212" cy="140" r={phase === "release" ? "5.2" : "4"} fill={c2} />
        </motion.g>
      ))}
      <motion.circle
        cx="140"
        cy="140"
        r="12"
        fill={c2}
        stroke="#ffffff"
        strokeWidth="2"
        style={CENTER}
        animate={active ? { scale: [0.92, 1.12, 0.92] } : { scale: 1 }}
        transition={{
          duration: active ? dur * 0.6 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
    </g>
  );
}

function OneirokinesisArt({ c1, c2, phase, active, dur }: ArtProps) {
  return (
    <g>
      <motion.g
        style={CENTER}
        animate={active ? { rotate: 360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 4.8, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      >
        <path
          d="M140 68 A72 72 0 1 1 78 176"
          fill="none"
          stroke={c1}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M140 90 A50 50 0 1 0 186 160"
          fill="none"
          stroke={c2}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </motion.g>
      {/* Crescent moon */}
      <motion.path
        d="M148 112 A28 28 0 1 0 148 168 A20 20 0 1 1 148 112 Z"
        fill={c2}
        fillOpacity={phase === "release" ? 0.95 : 0.78}
        stroke={c1}
        strokeWidth="1.4"
      />
      <circle cx="158" cy="140" r="3.5" fill="#ffffff" />
    </g>
  );
}

function PsychologicalDominionArt({ c1, c2, phase, active, dur }: ArtProps) {
  const split = phase === "release" ? 8 : 3;

  return (
    <g>
      {/* Split mirror halves */}
      <motion.path
        d={`M${136 - split} 74 L${88 - split} 118 L${88 - split} 162 L${136 - split} 206 Z`}
        fill={c1}
        fillOpacity="0.22"
        stroke={c2}
        strokeWidth="1.9"
        transition={{ duration: 0.45 }}
      />
      <motion.path
        d={`M${144 + split} 74 L${192 + split} 118 L${192 + split} 162 L${144 + split} 206 Z`}
        fill={c2}
        fillOpacity="0.16"
        stroke={c1}
        strokeWidth="1.9"
        transition={{ duration: 0.45 }}
      />
      <motion.circle
        cx="140"
        cy="140"
        r="10"
        fill={c2}
        style={CENTER}
        animate={active ? { scale: [0.92, 1.15, 0.92] } : { scale: 1 }}
        transition={{
          duration: active ? dur * 0.7 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
    </g>
  );
}

function ShishjutsuArt({ c1, c2, phase, active, dur }: ArtProps) {
  return (
    <g>
      {/* Crimson binding ring */}
      <circle cx="140" cy="140" r="68" fill="none" stroke={c1} strokeWidth="2" />
      {/* Three vertical paper ofuda strips */}
      {[-34, 0, 34].map((dx, i) => (
        <motion.g
          key={dx}
          style={{ transformBox: "view-box", transformOrigin: `${140 + dx}px 82px` }}
          animate={
            active
              ? { rotate: [i === 1 ? 0 : -2, i === 1 ? 1.5 : 2, i === 1 ? 0 : -2] }
              : { rotate: 0 }
          }
          transition={{
            duration: active ? dur * (0.9 + i * 0.14) : 0,
            repeat: active ? Infinity : 0,
            ease: "easeInOut",
          }}
        >
          <rect
            x={128 + dx}
            y={i === 1 ? 78 : 92}
            width="24"
            height={i === 1 ? 124 : 96}
            rx="2"
            fill={c2}
            fillOpacity="0.92"
            stroke={c1}
            strokeWidth="1.6"
          />
          <line
            x1={140 + dx}
            y1={i === 1 ? 94 : 106}
            x2={140 + dx}
            y2={i === 1 ? 186 : 172}
            stroke={c1}
            strokeWidth={phase === "release" ? "3" : "2"}
            strokeDasharray="10 6 4 6"
          />
        </motion.g>
      ))}
    </g>
  );
}

function CorruptionSeparationArt({ c1, c2, phase, active, dur }: ArtProps) {
  const part = phase === "release" ? 14 : phase === "resonance" ? 8 : 3;

  return (
    <g>
      {/* Parting pure azure crescents */}
      <motion.path
        d="M132 72 A68 68 0 0 0 132 208 A52 52 0 0 1 132 72 Z"
        fill={c1}
        fillOpacity="0.45"
        stroke={c2}
        strokeWidth="1.8"
        animate={{ x: -part }}
        transition={{ duration: 0.6, ease: CODEX_FX_EASE }}
      />
      <motion.path
        d="M148 72 A68 68 0 0 1 148 208 A52 52 0 0 0 148 72 Z"
        fill={c1}
        fillOpacity="0.45"
        stroke={c2}
        strokeWidth="1.8"
        animate={{ x: part }}
        transition={{ duration: 0.6, ease: CODEX_FX_EASE }}
      />
      {/* Pure cleansing flame core */}
      <motion.path
        d="M140 96 C158 124, 156 156, 140 176 C124 156, 122 124, 140 96 Z"
        fill={c2}
        stroke={c1}
        strokeWidth="1.8"
        style={CENTER}
        animate={active ? { scale: [0.95, 1.1, 0.95] } : { scale: 1 }}
        transition={{
          duration: active ? dur * 0.8 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
    </g>
  );
}

// ---- Procedural Codex Astrolabe Template for Remaining Archive Abilities ----

function polygonPath(sides: number, radius: number, offsetDeg = -90): string {
  const pts: string[] = [];
  for (let i = 0; i < sides; i++) {
    const rad = ((i * 360) / sides + offsetDeg) * (Math.PI / 180);
    pts.push(
      `${(140 + Math.cos(rad) * radius).toFixed(1)},${(140 + Math.sin(rad) * radius).toFixed(1)}`,
    );
  }
  return `M${pts.join(" L")} Z`;
}

function ProceduralCodexArt({
  c1,
  c2,
  phase,
  active,
  dur,
  seedKey,
}: ArtProps & { seedKey: string }) {
  let h = 0;
  for (let i = 0; i < seedKey.length; i++) h = (h * 31 + seedKey.charCodeAt(i)) | 0;
  h = Math.abs(h);
  const sides = 5 + (h % 4); // 5..8
  const spokes = 4 + (h % 3) * 2; // 4, 6, 8

  return (
    <g>
      <motion.path
        d={polygonPath(sides, 68, -90)}
        fill={c1}
        fillOpacity="0.1"
        stroke={c1}
        strokeWidth="1.9"
        style={CENTER}
        animate={active ? { rotate: 360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 4.2, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      />

      <motion.path
        d={polygonPath(sides, 46, -90 + 180 / sides)}
        fill="none"
        stroke={c2}
        strokeWidth="1.4"
        strokeDasharray="10 6"
        style={CENTER}
        animate={active ? { rotate: -360 } : { rotate: 0 }}
        transition={
          active ? { duration: dur * 2.8, repeat: Infinity, ease: "linear" } : { duration: 0 }
        }
      />

      {Array.from({ length: spokes }, (_, i) => {
        const deg = (i * 360) / spokes;
        return (
          <line
            key={deg}
            x1="140"
            y1={phase === "release" ? "58" : "76"}
            x2="140"
            y2="112"
            transform={`rotate(${deg} 140 140)`}
            stroke={i % 2 === 0 ? c2 : c1}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeOpacity="0.72"
          />
        );
      })}

      <motion.circle
        cx="140"
        cy="140"
        r="12"
        fill={c1}
        stroke={c2}
        strokeWidth="2"
        style={CENTER}
        animate={
          active ? { scale: phase === "release" ? [1, 1.22, 1] : [0.95, 1.06, 0.95] } : { scale: 1 }
        }
        transition={{
          duration: active ? dur * 0.7 : 0,
          repeat: active ? Infinity : 0,
          ease: "easeInOut",
        }}
      />
      <circle cx="140" cy="140" r="4" fill="#ffffff" fillOpacity="0.88" />
    </g>
  );
}

export function CodexFxEmblem({
  ability,
  phase,
  playing,
  speed,
  animated,
  className,
  compact = false,
}: {
  ability: CodexFxAbility;
  phase: CodexFxPhaseId;
  playing: boolean;
  speed: number;
  animated: boolean;
  replayKey?: number;
  className?: string;
  compact?: boolean;
}) {
  const reactId = useId();
  const gradId = `cx-glow-${reactId.replace(/:/g, "")}`;
  const active = animated && playing && !compact;
  const dur = ability.tempo / Math.max(0.25, speed);
  const props: ArtProps = {
    c1: ability.c1,
    c2: ability.c2,
    phase,
    active,
    dur,
  };

  let art: ReactNode;
  switch (ability.key) {
    case "athenas_judgement":
      art = <AthenasJudgementArt {...props} />;
      break;
    case "aether_dominion":
      art = <AetherDominionArt {...props} />;
      break;
    case "omni_ergon":
      art = <OmniErgonArt {...props} />;
      break;
    case "wind_guardian":
      art = <WindGuardianArt {...props} />;
      break;
    case "water_guardian":
      art = <WaterGuardianArt {...props} />;
      break;
    case "fire_guardian":
      art = <FireGuardianArt {...props} />;
      break;
    case "nature_guardian":
      art = <NatureGuardianArt {...props} />;
      break;
    case "sky_guardian":
      art = <SkyGuardianArt {...props} />;
      break;
    case "earth_guardian":
      art = <EarthGuardianArt {...props} />;
      break;
    case "blood_art":
      art = <BloodArtEmblem {...props} />;
      break;
    case "ancient_art":
      art = <AncientArtEmblem {...props} />;
      break;
    case "qahr_al_wujud":
      art = <QahrAlWujudArt {...props} />;
      break;
    case "omni_argon":
      art = <OmniArgonArt {...props} />;
      break;
    case "reality_bend":
      art = <RealityBendArt {...props} />;
      break;
    case "astrapo_electrokinesis":
      art = <AstrapoArt {...props} />;
      break;
    case "aether":
      art = <AetherArt {...props} />;
      break;
    case "blood_manipulation":
      art = <BloodManipulationArt {...props} />;
      break;
    case "red_lightning":
      art = <RedLightningArt {...props} />;
      break;
    case "demonic":
      art = <DemonicArt {...props} />;
      break;
    case "draconic_flame":
      art = <DraconicFlameArt {...props} />;
      break;
    case "destructive_legendary":
      art = <DestructiveArt {...props} />;
      break;
    case "prismorph":
      art = <PrismorphArt {...props} />;
      break;
    case "azure_revenant_state":
      art = <AzureRevenantArt {...props} />;
      break;
    case "paleborne_nightmare":
      art = <PaleborneArt {...props} />;
      break;
    case "omen_sight":
      art = <OmenSightArt {...props} />;
      break;
    case "blood_resonance":
      art = <BloodResonanceArt {...props} />;
      break;
    case "atomokinesis":
      art = <AtomokinesisArt {...props} />;
      break;
    case "oneirokinesis":
      art = <OneirokinesisArt {...props} />;
      break;
    case "psychological_dominion":
      art = <PsychologicalDominionArt {...props} />;
      break;
    case "shishjutsu":
      art = <ShishjutsuArt {...props} />;
      break;
    case "corruption_separation":
      art = <CorruptionSeparationArt {...props} />;
      break;
    default:
      art = <ProceduralCodexArt {...props} seedKey={ability.key} />;
      break;
  }

  return (
    <svg
      viewBox="0 0 280 280"
      role="img"
      aria-label={`${ability.label} animated Codex emblem`}
      className={className}
    >
      <AstrolabeFrame {...props} compact={compact} gradId={gradId} />
      {art}
    </svg>
  );
}
