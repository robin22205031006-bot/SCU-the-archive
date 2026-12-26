import type { GuardianConfig, GuardianState } from "@/data/guardians";

export interface GuardianSvgProps {
  config: GuardianConfig;
  state: GuardianState;
  speed: number;
  showAura: boolean;
  staticMode: boolean;
  uid: string;
}

function dur(baseSec: number, speed: number, state: GuardianState): string {
  const stateMult = state === "unleashed" ? 0.52 : state === "resonating" ? 0.72 : 1;
  const eff = Math.max(0.25, speed);
  return `${Math.max(1.4, (baseSec * stateMult) / eff).toFixed(2)}s`;
}

export function GuardianSvgArtwork({
  config,
  state,
  speed,
  showAura,
  staticMode,
  uid,
}: GuardianSvgProps) {
  const p = config.palette;
  const gid = (s: string) => `g-${uid}-${s}`;
  const anim = !staticMode;

  const breathDur = dur(config.motion.breathSec, speed, state);
  const swirlDur = dur(config.motion.swirlSec, speed, state);
  const pulseDur = dur(config.motion.pulseSec, speed, state);

  const glowStrength = !showAura
    ? 0
    : state === "unleashed"
      ? 11
      : state === "resonating"
        ? 7.5
        : 4.5;
  const auraOpacity = !showAura
    ? 0
    : state === "unleashed"
      ? 0.92
      : state === "resonating"
        ? 0.68
        : 0.42;

  const renderSharedDefs = () => (
    <defs>
      <radialGradient id={gid("aura")} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={p.bright} stopOpacity={state === "unleashed" ? 0.58 : 0.34} />
        <stop
          offset="30%"
          stopColor={p.secondary}
          stopOpacity={state === "unleashed" ? 0.42 : 0.22}
        />
        <stop offset="62%" stopColor={p.primary} stopOpacity="0.12" />
        <stop offset="100%" stopColor={p.deep} stopOpacity="0" />
      </radialGradient>

      <linearGradient id={gid("ink-grad")} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={p.bright} />
        <stop offset="28%" stopColor={p.secondary} />
        <stop offset="56%" stopColor={p.primary} />
        <stop offset="86%" stopColor={p.ink} />
        <stop offset="100%" stopColor="#020307" />
      </linearGradient>

      <linearGradient id={gid("ink-vert")} x1="50%" y1="0%" x2="50%" y2="100%">
        <stop offset="0%" stopColor={p.bright} />
        <stop offset="25%" stopColor={p.secondary} />
        <stop offset="58%" stopColor={p.ink} />
        <stop offset="100%" stopColor={p.primary} />
      </linearGradient>

      <linearGradient id={gid("leaf-grad")} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={p.ink} />
        <stop offset="48%" stopColor={p.primary} />
        <stop offset="100%" stopColor={p.secondary} />
      </linearGradient>

      <linearGradient id={gid("core-grad")} x1="30%" y1="10%" x2="70%" y2="95%">
        <stop offset="0%" stopColor={p.bright} />
        <stop offset="42%" stopColor={p.secondary} />
        <stop offset="80%" stopColor={p.primary} />
        <stop offset="100%" stopColor={p.ink} />
      </linearGradient>

      <radialGradient id={gid("drop-grad")} cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor={p.bright} stopOpacity="0.95" />
        <stop offset="35%" stopColor={p.secondary} />
        <stop offset="76%" stopColor={p.primary} />
        <stop offset="100%" stopColor={p.ink} />
      </radialGradient>

      <linearGradient id={gid("beam-grad")} x1="0%" y1="50%" x2="100%" y2="50%">
        <stop offset="0%" stopColor={p.beam} stopOpacity="0" />
        <stop offset="28%" stopColor={p.beam} stopOpacity={state === "unleashed" ? 0.65 : 0.28} />
        <stop offset="50%" stopColor={p.bright} stopOpacity={state === "unleashed" ? 0.96 : 0.72} />
        <stop offset="72%" stopColor={p.beam} stopOpacity={state === "unleashed" ? 0.65 : 0.28} />
        <stop offset="100%" stopColor={p.beam} stopOpacity="0" />
      </linearGradient>

      {showAura && (
        <filter id={gid("glow")} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation={glowStrength} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      )}

      <filter id={gid("soft-bloom")} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation={state === "unleashed" ? 18 : 12} />
      </filter>
    </defs>
  );

  const renderBackdrop = () =>
    showAura ? (
      <g className="pointer-events-none" opacity={auraOpacity}>
        <circle cx="180" cy="180" r="145" fill={`url(#${gid("aura")})`} />
        <ellipse
          cx="180"
          cy="180"
          rx={state === "unleashed" ? 176 : 162}
          ry={state === "unleashed" ? 4.2 : 1.9}
          fill={`url(#${gid("beam-grad")})`}
        />
        <ellipse
          cx="180"
          cy="180"
          rx="142"
          ry={state === "unleashed" ? 14 : 6.5}
          fill={`url(#${gid("beam-grad")})`}
          opacity="0.45"
          filter={`url(#${gid("soft-bloom")})`}
        />
      </g>
    ) : null;

  if (config.id === "water") {
    const droplets: [number, number, number][] = [
      [188, 52, 5.2],
      [220, 96, 3.6],
      [234, 118, 2.4],
      [116, 110, 4.4],
      [98, 128, 3.2],
      [250, 146, 5.8],
      [268, 174, 3.4],
      [286, 198, 6.2],
      [304, 198, 3.2],
      [72, 194, 5.4],
      [88, 224, 3.0],
      [112, 246, 4.1],
      [252, 232, 3.5],
      [228, 256, 2.8],
      [150, 290, 4.6],
      [136, 306, 3.4],
      [172, 314, 5.2],
      [114, 168, 2.6],
    ];
    return (
      <g className="guardian-svg-root guardian-water">
        {renderSharedDefs()}
        {renderBackdrop()}

        <g
          className="wings-flourish"
          filter={showAura ? `url(#${gid("glow")})` : undefined}
          style={
            anim
              ? {
                  transformOrigin: "180px 180px",
                  animation: `guardian-surge ${breathDur} ease-in-out infinite`,
                }
              : undefined
          }
        >
          {/* Sweeping asymmetrical obsidian-cobalt-cyan liquid splash ribbons (Ref: Image 2) */}
          <path
            d="M192 126 C214 96, 200 72, 188 60 C198 84, 182 104, 164 114 C142 124, 134 150, 134 168 C118 144, 136 106, 168 92 C180 86, 184 68, 190 56 C212 72, 222 106, 198 134 Z"
            fill={`url(#${gid("ink-vert")})`}
            stroke={p.secondary}
            strokeWidth="1.2"
            strokeOpacity="0.65"
          />
          <path
            d="M118 190 C90 198, 76 184, 82 174 C94 160, 118 164, 126 182 C136 206, 116 232, 92 222 C74 214, 78 196, 98 192 C110 190, 114 200, 110 206 C122 206, 126 196, 118 190 Z"
            fill={`url(#${gid("ink-grad")})`}
            stroke={p.secondary}
            strokeWidth="1"
            strokeOpacity="0.58"
          />
          <path
            d="M226 176 C244 164, 266 172, 262 192 C258 216, 232 216, 222 238 C212 260, 194 282, 168 294 C150 302, 134 294, 142 280 C154 260, 178 274, 196 250 C212 228, 206 196, 226 176 Z"
            fill={`url(#${gid("ink-vert")})`}
            stroke={p.secondary}
            strokeWidth="1.2"
            strokeOpacity="0.7"
          />
          <path
            d="M152 246 C142 266, 118 264, 120 246 C122 232, 138 226, 148 232 C156 238, 158 242, 152 246 Z"
            fill={`url(#${gid("drop-grad")})`}
            stroke={p.bright}
            strokeWidth="0.6"
            strokeOpacity="0.5"
          />
          <path
            d="M222 128 C236 116, 256 122, 248 140 C242 152, 228 146, 220 138 C214 132, 216 130, 222 128 Z"
            fill={`url(#${gid("ink-grad")})`}
            stroke={p.secondary}
            strokeWidth="0.9"
            strokeOpacity="0.55"
          />
          <path
            d="M106 146 C96 134, 80 136, 82 148 C84 158, 98 160, 108 156 C114 154, 112 150, 106 146 Z"
            fill={`url(#${gid("ink-grad")})`}
            stroke={p.secondary}
            strokeWidth="0.8"
            strokeOpacity="0.5"
          />
        </g>

        <g className="elemental-splashes">
          {/* Drifting concentric water ripples */}
          <circle
            cx="180"
            cy="180"
            r="68"
            fill="none"
            stroke={p.secondary}
            strokeWidth="0.9"
            strokeDasharray="16 24 8 28"
            strokeOpacity="0.45"
            style={
              anim
                ? {
                    transformOrigin: "180px 180px",
                    animation: `guardian-spin ${swirlDur} linear infinite`,
                  }
                : undefined
            }
          />
          <circle
            cx="180"
            cy="180"
            r="96"
            fill="none"
            stroke={p.primary}
            strokeWidth="0.7"
            strokeDasharray="6 18 22 24"
            strokeOpacity="0.32"
            style={
              anim
                ? {
                    transformOrigin: "180px 180px",
                    animation: `guardian-spin-rev ${swirlDur} linear infinite`,
                  }
                : undefined
            }
          />
          {droplets.map(([cx, cy, r], i) => (
            <g
              key={i}
              style={
                anim
                  ? {
                      transformOrigin: `${cx}px ${cy}px`,
                      animation: `guardian-float ${dur(3.2 + (i % 5) * 0.6, speed, state)} ease-in-out ${(i * 0.14).toFixed(2)}s infinite`,
                    }
                  : undefined
              }
            >
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill={`url(#${gid("drop-grad")})`}
                stroke={p.secondary}
                strokeWidth="0.5"
                strokeOpacity="0.55"
              />
              <circle
                cx={cx - r * 0.3}
                cy={cy - r * 0.3}
                r={Math.max(0.7, r * 0.25)}
                fill={p.bright}
                opacity="0.88"
              />
            </g>
          ))}
        </g>

        <g
          className="core"
          filter={showAura ? `url(#${gid("glow")})` : undefined}
          style={
            anim
              ? {
                  transformOrigin: "180px 180px",
                  animation: `guardian-breath ${pulseDur} ease-in-out infinite`,
                }
              : undefined
          }
        >
          {/* Central spiraling ocean/wave whorl (Ref: Image 2) */}
          <path
            d="M150 162 C164 142, 198 140, 212 162 C226 182, 214 214, 186 218 C164 221, 148 206, 152 186 C156 170, 174 166, 184 176 C194 185, 186 198, 176 196 C196 206, 208 188, 200 172 C192 156, 166 156, 154 172 C148 168, 148 165, 150 162 Z"
            fill={`url(#${gid("core-grad")})`}
            stroke={p.bright}
            strokeWidth="0.7"
            strokeOpacity="0.6"
          />
          <path
            d="M148 148 C170 128, 208 134, 220 160 C232 186, 216 218, 190 226 C206 214, 214 192, 206 172 C198 150, 172 142, 150 156 Z"
            fill={`url(#${gid("core-grad")})`}
          />
          {/* Three crescent water droplet nodes on left side of whorl */}
          <circle
            cx="144"
            cy="176"
            r="5.2"
            fill={`url(#${gid("drop-grad")})`}
            stroke={p.bright}
            strokeWidth="0.6"
          />
          <circle
            cx="139"
            cy="196"
            r="7.2"
            fill={`url(#${gid("drop-grad")})`}
            stroke={p.bright}
            strokeWidth="0.6"
          />
          <circle
            cx="152"
            cy="212"
            r="4.6"
            fill={`url(#${gid("drop-grad")})`}
            stroke={p.bright}
            strokeWidth="0.6"
          />
          <circle cx="177" cy="184" r="3" fill={p.bright} opacity="0.95" />
        </g>
      </g>
    );
  }

  if (config.id === "nature") {
    const VineWing = () => (
      <g>
        {/* Tall graceful main arching vine stem */}
        <path
          d="M120 278 C116 244, 108 214, 88 188 C68 160, 74 128, 92 98"
          fill="none"
          stroke={`url(#${gid("leaf-grad")})`}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M138 294 C132 252, 120 220, 96 196 C78 178, 70 152, 82 114"
          fill="none"
          stroke={`url(#${gid("ink-vert")})`}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Sweeping drooping outer lanceolate leaves */}
        <path
          d="M112 116 C96 132, 106 164, 96 184 C88 170, 82 142, 102 122 Z"
          fill={`url(#${gid("leaf-grad")})`}
          stroke={p.secondary}
          strokeWidth="0.7"
          strokeOpacity="0.65"
        />
        <path
          d="M84 140 C66 154, 70 184, 58 202 C54 186, 56 158, 76 144 Z"
          fill={`url(#${gid("ink-vert")})`}
          stroke={p.secondary}
          strokeWidth="0.65"
          strokeOpacity="0.58"
        />
        <path
          d="M100 188 C82 200, 82 232, 68 248 C68 228, 70 202, 92 192 Z"
          fill={`url(#${gid("leaf-grad")})`}
          stroke={p.secondary}
          strokeWidth="0.7"
          strokeOpacity="0.65"
        />
        <path
          d="M126 206 C104 202, 96 226, 114 238 C108 224, 118 214, 134 218 C142 214, 136 208, 126 206 Z"
          fill={`url(#${gid("ink-grad")})`}
          stroke={p.secondary}
          strokeWidth="0.7"
          strokeOpacity="0.65"
        />
        <path
          d="M116 238 C98 250, 102 280, 90 296 C88 274, 90 250, 112 242 Z"
          fill={`url(#${gid("leaf-grad")})`}
          stroke={p.secondary}
          strokeWidth="0.7"
          strokeOpacity="0.6"
        />
        {/* Graceful curling inner & lower tendrils */}
        <path
          d="M152 296 C158 268, 146 244, 124 230 C110 220, 100 204, 110 190"
          fill="none"
          stroke={`url(#${gid("leaf-grad")})`}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M148 254 C162 244, 160 226, 148 224 C140 222, 136 232, 142 238"
          fill="none"
          stroke={p.secondary}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M84 198 C66 206, 54 198, 56 184 C58 176, 66 174, 70 180"
          fill="none"
          stroke={p.secondary}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M134 294 C132 308, 122 316, 112 312"
          fill="none"
          stroke={p.secondary}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M116 146 C128 134, 132 118, 122 104"
          fill="none"
          stroke={p.primary}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          d="M126 178 C110 168, 108 154, 118 142"
          fill="none"
          stroke={p.secondary}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>
    );
    return (
      <g className="guardian-svg-root guardian-nature">
        {renderSharedDefs()}
        {renderBackdrop()}

        <g
          className="wings-flourish"
          filter={showAura ? `url(#${gid("glow")})` : undefined}
          style={
            anim
              ? {
                  transformOrigin: "180px 180px",
                  animation: `guardian-breath ${breathDur} ease-in-out infinite`,
                }
              : undefined
          }
        >
          <VineWing />
          <g transform="translate(360 0) scale(-1 1)">
            <VineWing />
          </g>
        </g>

        <g className="elemental-splashes">
          {/* Fine outer sacred arc & floating pollen glints */}
          <path
            d="M72 178 A108 108 0 0 1 288 178"
            fill="none"
            stroke={p.secondary}
            strokeWidth="0.7"
            strokeDasharray="6 18 14 22"
            strokeOpacity="0.32"
            style={
              anim
                ? {
                    transformOrigin: "180px 180px",
                    animation: `guardian-dash ${swirlDur} linear infinite`,
                  }
                : undefined
            }
          />
          {[
            [180, 92, 2.8],
            [134, 124, 2.1],
            [226, 124, 2.1],
            [108, 168, 2.4],
            [252, 168, 2.4],
            [148, 272, 2.2],
            [212, 272, 2.2],
            [180, 294, 2.6],
          ].map(([cx, cy, r], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={r}
              fill={i % 2 === 0 ? p.bright : p.secondary}
              opacity="0.82"
              style={
                anim
                  ? {
                      transformOrigin: `${cx}px ${cy}px`,
                      animation: `guardian-float ${dur(4 + (i % 3) * 0.7, speed, state)} ease-in-out ${(i * 0.25).toFixed(2)}s infinite`,
                    }
                  : undefined
              }
            />
          ))}
        </g>

        <g
          className="core"
          filter={showAura ? `url(#${gid("glow")})` : undefined}
          style={
            anim
              ? {
                  transformOrigin: "180px 176px",
                  animation: `guardian-breath ${pulseDur} ease-in-out infinite`,
                }
              : undefined
          }
        >
          {/* Crowned leaf bud at apex + 4 sprouting radial buds (Ref: Image 1) */}
          <path
            d="M180 112 C188 124, 190 136, 180 144 C170 136, 172 124, 180 112 Z"
            fill={`url(#${gid("leaf-grad")})`}
            stroke={p.bright}
            strokeWidth="0.9"
          />
          <path
            d="M148 134 C150 124, 160 122, 160 134 Z"
            fill={`url(#${gid("leaf-grad")})`}
            stroke={p.secondary}
            strokeWidth="0.7"
          />
          <path
            d="M212 134 C210 124, 200 122, 200 134 Z"
            fill={`url(#${gid("leaf-grad")})`}
            stroke={p.secondary}
            strokeWidth="0.7"
          />
          <path
            d="M132 162 C122 158, 120 148, 134 150 Z"
            fill={`url(#${gid("leaf-grad")})`}
            stroke={p.secondary}
            strokeWidth="0.7"
          />
          <path
            d="M228 162 C238 158, 240 148, 226 150 Z"
            fill={`url(#${gid("leaf-grad")})`}
            stroke={p.secondary}
            strokeWidth="0.7"
          />

          {/* Royal Heart / Seed outer frame */}
          <path
            d="M180 148 C166 128, 134 134, 138 168 C142 198, 168 214, 180 230 C192 214, 218 198, 222 168 C226 134, 194 128, 180 148 Z"
            fill={p.deep}
            fillOpacity="0.65"
            stroke={`url(#${gid("core-grad")})`}
            strokeWidth="5.2"
            strokeLinejoin="round"
          />
          {/* Inner glowing heart sheen */}
          <path
            d="M180 156 C170 140, 146 144, 148 168 C150 190, 170 202, 180 216 C190 202, 210 190, 212 168 C214 144, 190 140, 180 156 Z"
            fill={`url(#${gid("aura")})`}
            stroke={p.secondary}
            strokeWidth="1.2"
            strokeOpacity="0.7"
          />
          {/* Twin inward-curling thorn/sprout flourishes inside the heart */}
          <path
            d="M170 158 C158 158, 152 172, 158 186 C164 198, 174 202, 176 206 C166 196, 162 182, 166 172 C170 164, 176 164, 170 158 Z"
            fill={`url(#${gid("leaf-grad")})`}
            stroke={p.bright}
            strokeWidth="0.6"
          />
          <path
            d="M190 158 C202 158, 208 172, 202 186 C196 198, 186 202, 184 206 C194 196, 198 182, 194 172 C190 164, 184 164, 190 158 Z"
            fill={`url(#${gid("leaf-grad")})`}
            stroke={p.bright}
            strokeWidth="0.6"
          />
          <circle cx="180" cy="178" r="4" fill={p.bright} opacity="0.92" />
        </g>
      </g>
    );
  }

  if (config.id === "fire") {
    const PhoenixWing = () => (
      <g>
        {/* Sweeping curling phoenix flame wing plumes */}
        <path
          d="M140 196 C104 192, 74 162, 62 114 C78 134, 96 142, 114 140 C90 120, 82 94, 90 66 C104 94, 122 114, 144 128 C126 106, 124 88, 134 72 C142 100, 154 122, 160 152 Z"
          fill={`url(#${gid("ink-vert")})`}
          stroke={p.bright}
          strokeWidth="1"
          strokeOpacity="0.58"
        />
        <path
          d="M138 206 C98 208, 70 232, 60 264 C78 248, 102 246, 120 256 C102 268, 96 286, 106 306 C118 282, 136 266, 152 242 C146 260, 146 276, 154 288 C164 264, 164 236, 158 214 Z"
          fill={`url(#${gid("ink-grad")})`}
          stroke={p.secondary}
          strokeWidth="0.95"
          strokeOpacity="0.6"
        />
        <path
          d="M124 176 C84 182, 54 174, 38 156 C56 164, 78 164, 98 156 C112 150, 120 158, 124 176 Z"
          fill={`url(#${gid("core-grad")})`}
          stroke={p.bright}
          strokeWidth="0.8"
          strokeOpacity="0.5"
        />
      </g>
    );
    return (
      <g className="guardian-svg-root guardian-fire">
        {renderSharedDefs()}
        {renderBackdrop()}

        <g
          className="wings-flourish"
          filter={showAura ? `url(#${gid("glow")})` : undefined}
          style={
            anim
              ? {
                  transformOrigin: "180px 180px",
                  animation: `guardian-flicker ${breathDur} ease-in-out infinite`,
                }
              : undefined
          }
        >
          <PhoenixWing />
          <g transform="translate(360 0) scale(-1 1)">
            <PhoenixWing />
          </g>
        </g>

        <g className="elemental-splashes">
          <circle
            cx="180"
            cy="180"
            r="84"
            fill="none"
            stroke={p.secondary}
            strokeWidth="1"
            strokeDasharray="12 18 4 22"
            strokeOpacity="0.45"
            style={
              anim
                ? {
                    transformOrigin: "180px 180px",
                    animation: `guardian-spin ${swirlDur} linear infinite`,
                  }
                : undefined
            }
          />
          {[
            [180, 56, 3.6],
            [142, 82, 2.8],
            [218, 82, 2.8],
            [62, 134, 3.2],
            [298, 134, 3.2],
            [86, 226, 2.8],
            [274, 226, 2.8],
            [136, 294, 3.1],
            [224, 294, 3.1],
            [180, 310, 3.8],
          ].map(([cx, cy, r], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={r}
              fill={`url(#${gid("drop-grad")})`}
              style={
                anim
                  ? {
                      transformOrigin: `${cx}px ${cy}px`,
                      animation: `guardian-rise ${dur(2.2 + (i % 4) * 0.4, speed, state)} ease-in-out ${(i * 0.16).toFixed(2)}s infinite`,
                    }
                  : undefined
              }
            />
          ))}
        </g>

        <g
          className="core"
          filter={showAura ? `url(#${gid("glow")})` : undefined}
          style={
            anim
              ? {
                  transformOrigin: "180px 186px",
                  animation: `guardian-breath ${pulseDur} ease-in-out infinite`,
                }
              : undefined
          }
        >
          {/* Blazing flame-lotus heart */}
          <path
            d="M180 108 C206 138, 226 160, 222 192 C218 220, 198 236, 180 236 C162 236, 142 220, 138 192 C134 160, 154 138, 180 108 Z"
            fill={`url(#${gid("ink-vert")})`}
            stroke={p.bright}
            strokeWidth="1.6"
          />
          <path
            d="M180 132 C196 154, 210 172, 206 196 C202 214, 192 224, 180 224 C168 224, 158 214, 154 196 C150 172, 164 154, 180 132 Z"
            fill={`url(#${gid("core-grad")})`}
          />
          <path
            d="M180 156 C190 172, 196 184, 194 198 C192 208, 186 214, 180 214 C174 214, 168 208, 166 198 C164 184, 170 172, 180 156 Z"
            fill={p.bright}
          />
          <path
            d="M140 202 C126 188, 128 164, 146 150 C140 166, 142 182, 150 194 Z M220 202 C234 188, 232 164, 214 150 C220 166, 218 182, 210 194 Z"
            fill={p.secondary}
          />
        </g>
      </g>
    );
  }

  if (config.id === "wind") {
    const GaleWing = () => (
      <g>
        <path
          d="M150 156 C112 132, 74 114, 42 118 C64 134, 92 146, 118 158 C84 154, 58 156, 36 170 C68 172, 100 172, 134 176 Z"
          fill={`url(#${gid("ink-grad")})`}
          stroke={p.bright}
          strokeWidth="1"
          strokeOpacity="0.65"
        />
        <path
          d="M142 192 C104 202, 74 222, 52 248 C82 238, 110 226, 136 214 C110 236, 94 258, 88 286 C112 264, 136 242, 158 214 Z"
          fill={`url(#${gid("leaf-grad")})`}
          stroke={p.secondary}
          strokeWidth="0.9"
          strokeOpacity="0.68"
        />
        <path
          d="M134 132 C104 94, 78 76, 56 80 C82 96, 108 118, 134 146"
          fill="none"
          stroke={p.secondary}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </g>
    );
    return (
      <g className="guardian-svg-root guardian-wind">
        {renderSharedDefs()}
        {renderBackdrop()}

        <g
          className="wings-flourish"
          filter={showAura ? `url(#${gid("glow")})` : undefined}
          style={
            anim
              ? {
                  transformOrigin: "180px 180px",
                  animation: `guardian-surge ${breathDur} ease-in-out infinite`,
                }
              : undefined
          }
        >
          <GaleWing />
          <g transform="translate(360 0) scale(-1 1)">
            <GaleWing />
          </g>
        </g>

        <g className="elemental-splashes">
          {/* Aerodynamic sonic gale rings & trailing ribbons */}
          <ellipse
            cx="180"
            cy="180"
            rx="118"
            ry="52"
            fill="none"
            stroke={p.secondary}
            strokeWidth="1.2"
            strokeDasharray="48 24 14 26"
            strokeOpacity="0.58"
            transform="rotate(-18 180 180)"
            style={
              anim
                ? {
                    transformOrigin: "180px 180px",
                    animation: `guardian-dash ${swirlDur} linear infinite`,
                  }
                : undefined
            }
          />
          <ellipse
            cx="180"
            cy="180"
            rx="106"
            ry="44"
            fill="none"
            stroke={p.bright}
            strokeWidth="0.9"
            strokeDasharray="24 36 10 24"
            strokeOpacity="0.48"
            transform="rotate(24 180 180)"
            style={
              anim
                ? {
                    transformOrigin: "180px 180px",
                    animation: `guardian-dash ${dur(config.motion.swirlSec * 0.85, speed, state)} linear infinite reverse`,
                  }
                : undefined
            }
          />
          {[
            [110, 96, 2.4],
            [250, 96, 2.4],
            [64, 198, 2.8],
            [296, 198, 2.8],
            [126, 286, 2.2],
            [234, 286, 2.2],
            [180, 68, 3.0],
          ].map(([cx, cy, r], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={r}
              fill={p.bright}
              opacity="0.82"
              style={
                anim
                  ? {
                      transformOrigin: `${cx}px ${cy}px`,
                      animation: `guardian-float ${dur(2.8 + (i % 3) * 0.5, speed, state)} ease-in-out ${(i * 0.18).toFixed(2)}s infinite`,
                    }
                  : undefined
              }
            />
          ))}
        </g>

        <g
          className="core"
          filter={showAura ? `url(#${gid("glow")})` : undefined}
          style={
            anim
              ? {
                  transformOrigin: "180px 180px",
                  animation: `guardian-spin ${swirlDur} linear infinite`,
                }
              : undefined
          }
        >
          {/* Central 3-blade swirling tempest spiral + wind-vane feathers */}
          {[0, 120, 240].map((ang) => (
            <path
              key={ang}
              transform={`rotate(${ang} 180 180)`}
              d="M180 132 C206 132, 224 152, 218 176 C214 192, 198 198, 186 190 C198 184, 204 170, 198 158 C192 146, 178 144, 166 150 C168 140, 174 134, 180 132 Z"
              fill={`url(#${gid("core-grad")})`}
              stroke={p.bright}
              strokeWidth="0.9"
            />
          ))}
          <circle cx="180" cy="180" r="14" fill={p.deep} stroke={p.bright} strokeWidth="2" />
          <path
            d="M180 168 L184 178 L194 180 L184 182 L180 192 L176 182 L166 180 L176 178 Z"
            fill={p.bright}
          />
        </g>
      </g>
    );
  }

  if (config.id === "earth") {
    const CrystalWing = () => (
      <g>
        {/* Heavy symmetrical crystalline monolith wing formations */}
        <polygon
          points="146,158 68,108 50,148 112,178"
          fill={`url(#${gid("ink-grad")})`}
          stroke={p.secondary}
          strokeWidth="1.6"
        />
        <polygon
          points="132,184 44,186 68,220 124,204"
          fill={`url(#${gid("leaf-grad")})`}
          stroke={p.bright}
          strokeWidth="1.3"
        />
        <polygon
          points="146,208 78,248 96,282 148,236"
          fill={`url(#${gid("ink-vert")})`}
          stroke={p.secondary}
          strokeWidth="1.5"
        />
        {/* Glowing magma/amber fissure veins */}
        <path
          d="M140 162 L96 138 L78 144 M126 192 L72 196 M142 214 L106 244 L102 262"
          fill="none"
          stroke={p.bright}
          strokeWidth="1.2"
          strokeOpacity="0.72"
        />
        {/* Floating runic tectonic shards */}
        <polygon
          points="82,82 96,74 92,94"
          fill={`url(#${gid("core-grad")})`}
          stroke={p.bright}
          strokeWidth="0.7"
        />
        <polygon
          points="36,156 48,148 42,168"
          fill={`url(#${gid("drop-grad")})`}
          stroke={p.bright}
          strokeWidth="0.7"
        />
        <polygon
          points="118,296 132,286 128,308"
          fill={`url(#${gid("core-grad")})`}
          stroke={p.bright}
          strokeWidth="0.7"
        />
      </g>
    );
    return (
      <g className="guardian-svg-root guardian-earth">
        {renderSharedDefs()}
        {renderBackdrop()}

        <g
          className="wings-flourish"
          filter={showAura ? `url(#${gid("glow")})` : undefined}
          style={
            anim
              ? {
                  transformOrigin: "180px 180px",
                  animation: `guardian-hum ${breathDur} ease-in-out infinite`,
                }
              : undefined
          }
        >
          <CrystalWing />
          <g transform="translate(360 0) scale(-1 1)">
            <CrystalWing />
          </g>
        </g>

        <g className="elemental-splashes">
          {/* Sacred octagonal monolith arch + seismic shockwave line */}
          <polygon
            points="180,58 266,94 302,180 266,266 180,302 94,266 58,180 94,94"
            fill="none"
            stroke={p.secondary}
            strokeWidth="1"
            strokeDasharray="18 22"
            strokeOpacity="0.45"
            style={
              anim
                ? {
                    transformOrigin: "180px 180px",
                    animation: `guardian-dash ${swirlDur} linear infinite`,
                  }
                : undefined
            }
          />
          <polygon
            points="180,76 254,106 284,180 254,254 180,284 106,254 76,180 106,106"
            fill="none"
            stroke={p.primary}
            strokeWidth="0.9"
            strokeOpacity="0.42"
          />
        </g>

        <g
          className="core"
          filter={showAura ? `url(#${gid("glow")})` : undefined}
          style={
            anim
              ? {
                  transformOrigin: "180px 180px",
                  animation: `guardian-breath ${pulseDur} ease-in-out infinite`,
                }
              : undefined
          }
        >
          {/* Central angular sacred geode/diamond sigil */}
          <polygon
            points="180,104 226,154 218,216 180,256 142,216 134,154"
            fill={`url(#${gid("ink-vert")})`}
            stroke={p.bright}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="180,118 212,158 180,242 148,158"
            fill={`url(#${gid("core-grad")})`}
            stroke={p.deep}
            strokeWidth="1.2"
          />
          <polygon
            points="180,136 198,176 180,222 162,176"
            fill={p.deep}
            stroke={p.bright}
            strokeWidth="1.4"
          />
          <polygon points="180,158 190,180 180,202 170,180" fill={p.bright} />
        </g>
      </g>
    );
  }

  if (config.id === "lightning") {
    return (
      <g className="guardian-svg-root guardian-lightning">
        {renderSharedDefs()}
        {renderBackdrop()}

        <g
          className="wings-flourish"
          filter={showAura ? `url(#${gid("glow")})` : undefined}
          style={
            anim
              ? {
                  transformOrigin: "180px 180px",
                  animation: `guardian-crackle ${dur(1.9, speed, state)} steps(6, end) infinite`,
                }
              : undefined
          }
        >
          {/* Sharp crackling asymmetric thunderbolt wings */}
          <path
            d="M148 160 L96 112 L114 134 L52 104 L88 148 L36 154 L116 182 Z"
            fill={`url(#${gid("ink-grad")})`}
            stroke={p.secondary}
            strokeWidth="1.6"
            strokeLinejoin="miter"
          />
          <path
            d="M212 160 L272 102 L252 132 L316 98 L272 148 L328 158 L244 184 Z"
            fill={`url(#${gid("ink-grad")})`}
            stroke={p.secondary}
            strokeWidth="1.6"
            strokeLinejoin="miter"
          />
          <path
            d="M146 202 L82 238 L108 228 L68 274 L126 244 L116 278 L162 222 Z"
            fill={`url(#${gid("core-grad")})`}
            stroke={p.bright}
            strokeWidth="1.3"
          />
          <path
            d="M214 202 L278 242 L248 232 L292 276 L232 246 L246 282 L198 224 Z"
            fill={`url(#${gid("core-grad")})`}
            stroke={p.bright}
            strokeWidth="1.3"
          />
        </g>

        <g className="elemental-splashes">
          {/* Ionic arc tendrils & plasma spikes */}
          <path
            d="M180 42 L170 78 L192 92 L178 118 M180 318 L194 282 L170 264 L182 240"
            fill="none"
            stroke={p.bright}
            strokeWidth="2.2"
            strokeLinecap="square"
            strokeLinejoin="miter"
            style={
              anim
                ? {
                    animation: `guardian-flash ${dur(1.4, speed, state)} ease-in-out infinite`,
                  }
                : undefined
            }
          />
          <circle
            cx="180"
            cy="180"
            r="96"
            fill="none"
            stroke={p.secondary}
            strokeWidth="1.1"
            strokeDasharray="10 14 28 16"
            strokeOpacity="0.6"
            style={
              anim
                ? {
                    transformOrigin: "180px 180px",
                    animation: `guardian-spin ${swirlDur} linear infinite`,
                  }
                : undefined
            }
          />
          {[
            [62, 106, 3.2],
            [308, 102, 3.2],
            [44, 158, 2.8],
            [322, 160, 2.8],
            [74, 272, 3.0],
            [286, 274, 3.0],
            [180, 44, 3.6],
            [180, 316, 3.6],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill={i % 2 === 0 ? p.bright : p.secondary} />
          ))}
        </g>

        <g
          className="core"
          filter={showAura ? `url(#${gid("glow")})` : undefined}
          style={
            anim
              ? {
                  transformOrigin: "180px 180px",
                  animation: `guardian-breath ${pulseDur} ease-in-out infinite`,
                }
              : undefined
          }
        >
          {/* Central jagged storm-eye sigil */}
          <polygon
            points="180,114 202,148 242,180 202,212 180,246 158,212 118,180 158,148"
            fill={p.deep}
            stroke={`url(#${gid("core-grad")})`}
            strokeWidth="4.2"
          />
          <polygon
            points="180,136 218,180 180,224 142,180"
            fill={`url(#${gid("core-grad")})`}
            opacity="0.92"
          />
          <path d="M180 144 L170 182 H182 L176 216 L194 176 H180 Z" fill={p.bright} />
        </g>
      </g>
    );
  }

  /* Guardian 7: Celestial / Void (Aether / Cosmos) */
  const AstralWing = () => (
    <g>
      <path
        d="M142 154 C106 122, 68 100, 34 114 C60 128, 88 144, 114 162 C78 158, 48 164, 28 184 C64 182, 96 184, 128 190 Z"
        fill={`url(#${gid("ink-grad")})`}
        stroke={p.secondary}
        strokeWidth="1.1"
        strokeOpacity="0.72"
      />
      <path
        d="M138 202 C98 214, 68 238, 48 268 C78 256, 108 240, 134 222 C110 248, 96 276, 94 306 C118 278, 138 250, 156 220 Z"
        fill={`url(#${gid("ink-vert")})`}
        stroke={p.bright}
        strokeWidth="0.95"
        strokeOpacity="0.6"
      />
      {/* Constellation nodes & linking hairlines */}
      <path
        d="M58 118 L92 142 L68 176 M78 242 L114 232 L106 286"
        fill="none"
        stroke={p.bright}
        strokeWidth="0.7"
        strokeOpacity="0.5"
      />
      <circle cx="58" cy="118" r="2.6" fill={p.bright} />
      <circle cx="92" cy="142" r="2" fill={p.secondary} />
      <circle cx="68" cy="176" r="2.6" fill={p.bright} />
      <circle cx="78" cy="242" r="2.2" fill={p.secondary} />
      <circle cx="106" cy="286" r="2.8" fill={p.bright} />
    </g>
  );
  return (
    <g className="guardian-svg-root guardian-celestial">
      {renderSharedDefs()}
      {renderBackdrop()}

      <g
        className="wings-flourish"
        filter={showAura ? `url(#${gid("glow")})` : undefined}
        style={
          anim
            ? {
                transformOrigin: "180px 180px",
                animation: `guardian-breath ${breathDur} ease-in-out infinite`,
              }
            : undefined
        }
      >
        <AstralWing />
        <g transform="translate(360 0) scale(-1 1)">
          <AstralWing />
        </g>
      </g>

      <g className="elemental-splashes">
        {/* Orbiting tilted astral rings */}
        <ellipse
          cx="180"
          cy="180"
          rx="116"
          ry="34"
          fill="none"
          stroke={p.secondary}
          strokeWidth="1.3"
          strokeDasharray="36 16 8 18"
          strokeOpacity="0.72"
          transform="rotate(-24 180 180)"
          style={
            anim
              ? {
                  transformOrigin: "180px 180px",
                  animation: `guardian-dash ${swirlDur} linear infinite`,
                }
              : undefined
          }
        />
        <ellipse
          cx="180"
          cy="180"
          rx="108"
          ry="30"
          fill="none"
          stroke={p.primary}
          strokeWidth="1"
          strokeDasharray="20 22"
          strokeOpacity="0.62"
          transform="rotate(28 180 180)"
          style={
            anim
              ? {
                  transformOrigin: "180px 180px",
                  animation: `guardian-dash ${dur(config.motion.swirlSec * 1.15, speed, state)} linear infinite reverse`,
                }
              : undefined
          }
        />
        <circle
          cx="180"
          cy="180"
          r="92"
          fill="none"
          stroke={p.bright}
          strokeWidth="0.65"
          strokeDasharray="2 10"
          strokeOpacity="0.45"
          style={
            anim
              ? {
                  transformOrigin: "180px 180px",
                  animation: `guardian-spin ${swirlDur} linear infinite`,
                }
              : undefined
          }
        />
      </g>

      <g
        className="core"
        filter={showAura ? `url(#${gid("glow")})` : undefined}
        style={
          anim
            ? {
                transformOrigin: "180px 180px",
                animation: `guardian-breath ${pulseDur} ease-in-out infinite`,
              }
            : undefined
        }
      >
        {/* Eclipse singularity core with luminous cosmic eye star */}
        <circle cx="180" cy="180" r="46" fill={`url(#${gid("aura")})`} />
        <circle
          cx="180"
          cy="180"
          r="34"
          fill="#03020a"
          stroke={`url(#${gid("core-grad")})`}
          strokeWidth="3.6"
        />
        <path
          d="M148 180 C162 162, 198 162, 212 180 C198 198, 162 198, 148 180 Z"
          fill="none"
          stroke={p.bright}
          strokeWidth="1.6"
        />
        <circle cx="180" cy="180" r="10" fill={p.secondary} />
        <path
          d="M180 152 L183 177 L208 180 L183 183 L180 208 L177 183 L152 180 L177 177 Z"
          fill={p.bright}
        />
        <circle cx="180" cy="180" r="3.4" fill="#ffffff" />
      </g>
    </g>
  );
}
