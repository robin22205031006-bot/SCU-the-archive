import type { CSSProperties } from "react";
import type { RelicSprite } from "@/lib/relic-emblems";
import {
  chordWebPath,
  polyPoints,
  ptXY,
  relicVectorMeta,
  starPoints,
  ticksPath,
  type RelicArchetype,
} from "@/lib/relic-vectors";

function MiniYinYang({
  cx,
  cy,
  r,
  p,
  s,
}: {
  cx: number;
  cy: number;
  r: number;
  p: string;
  s: string;
}) {
  const h = r / 2;
  const d = `M${cx} ${cy - r}A${r} ${r} 0 0 1 ${cx} ${cy + r}A${h} ${h} 0 0 1 ${cx} ${cy}A${h} ${h} 0 0 0 ${cx} ${cy - r}Z`;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#070a14" stroke={s} strokeWidth={1.8} />
      <path d={d} fill={s} />
      <circle cx={cx} cy={cy - h} r={+(r * 0.16).toFixed(1)} fill="#070a14" />
      <circle cx={cx} cy={cy + h} r={+(r * 0.16).toFixed(1)} fill={p} />
    </g>
  );
}

function RelicSvgArtwork({
  arch,
  p,
  s,
  staticMode,
}: {
  arch: RelicArchetype;
  p: string;
  s: string;
  staticMode: boolean;
}) {
  const spinSlow = staticMode ? undefined : "relic-spin-slow";
  const spinMed = staticMode ? undefined : "relic-spin-med";
  const spinRev = staticMode ? undefined : "relic-spin-rev";
  const pulseCore = staticMode ? undefined : "relic-pulse-core";

  switch (arch) {
    case "balance_sovereign":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={98} stroke={p} strokeWidth={3.2} />
            <circle cx={120} cy={120} r={91} stroke={s} strokeWidth={1.2} strokeOpacity={0.65} />
            <path
              d={ticksPath(24, 83, 90)}
              stroke={s}
              strokeWidth={1.3}
              strokeOpacity={0.55}
              strokeLinecap="round"
            />
            <path
              d="M120 12 L129 30 L120 26 L111 30 Z M228 120 L210 129 L214 120 L210 111 Z M120 228 L111 210 L120 214 L129 210 Z M12 120 L30 111 L26 120 L30 129 Z"
              fill={s}
            />
            <MiniYinYang cx={120} cy={32} r={13} p={p} s={s} />
            <MiniYinYang cx={208} cy={120} r={13} p={p} s={s} />
            <MiniYinYang cx={120} cy={208} r={13} p={p} s={s} />
            <MiniYinYang cx={32} cy={120} r={13} p={p} s={s} />
          </g>
          <g className={spinRev}>
            <polygon
              points={starPoints(12, 68, 44, -90)}
              fill={p}
              fillOpacity={0.2}
              stroke={s}
              strokeWidth={2}
              strokeLinejoin="round"
            />
            <circle cx={120} cy={120} r={42} stroke={p} strokeWidth={2.4} />
          </g>
          <g className={pulseCore}>
            <MiniYinYang cx={120} cy={120} r={26} p={p} s="#ffffff" />
          </g>
        </>
      );

    case "aether_hex":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={98} stroke={p} strokeWidth={3} />
            <circle
              cx={120}
              cy={120}
              r={88}
              stroke={s}
              strokeWidth={1.2}
              strokeDasharray="4 5"
              strokeOpacity={0.75}
            />
            <circle cx={120} cy={24} r={9} fill="#070a14" stroke={s} strokeWidth={2} />
            <circle cx={216} cy={120} r={9} fill="#070a14" stroke={s} strokeWidth={2} />
            <circle cx={120} cy={216} r={9} fill="#070a14" stroke={s} strokeWidth={2} />
            <circle cx={24} cy={120} r={9} fill="#070a14" stroke={s} strokeWidth={2} />
          </g>
          <g className={spinRev}>
            <polygon points={polyPoints(4, 72, -90)} stroke={p} strokeWidth={2.2} />
            <polygon
              points={polyPoints(4, 72, -45)}
              stroke={s}
              strokeWidth={1.8}
              strokeOpacity={0.8}
            />
          </g>
          <polygon
            points={polyPoints(3, 46, -90)}
            fill={p}
            fillOpacity={0.18}
            stroke={s}
            strokeWidth={2.4}
          />
          <polygon
            points={polyPoints(3, 46, 90)}
            fill={p}
            fillOpacity={0.12}
            stroke={p}
            strokeWidth={2.4}
          />
          <circle cx={120} cy={120} r={7} fill="#fff" />
        </>
      );

    case "lotus_mandala":
      return (
        <>
          <circle cx={120} cy={120} r={100} stroke={p} strokeWidth={2.4} strokeOpacity={0.75} />
          <circle
            cx={120}
            cy={120}
            r={93}
            stroke={s}
            strokeWidth={1.1}
            strokeDasharray="2 7"
            strokeOpacity={0.7}
          />
          <g className={spinSlow}>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
              <g key={idx} transform={`rotate(${idx * 45} 120 120)`}>
                <path
                  d="M120 120 C96 86 98 44 120 22 C142 44 144 86 120 120Z"
                  fill={p}
                  fillOpacity={idx % 2 === 0 ? 0.22 : 0.13}
                  stroke={s}
                  strokeWidth={2}
                />
                <path
                  d="M120 112 C106 86 108 56 120 38 C132 56 134 86 120 112Z"
                  stroke={p}
                  strokeWidth={1.3}
                  strokeOpacity={0.75}
                />
              </g>
            ))}
          </g>
          <g className={pulseCore}>
            <circle
              cx={120}
              cy={120}
              r={16}
              fill={p}
              fillOpacity={0.55}
              stroke="#fff"
              strokeWidth={2}
            />
            <circle cx={120} cy={120} r={6} fill="#fff" />
          </g>
        </>
      );

    case "fire_hexagram":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={98} stroke={p} strokeWidth={3.2} />
            <circle
              cx={120}
              cy={120}
              r={88}
              stroke={s}
              strokeWidth={1.4}
              strokeDasharray="8 6"
              strokeOpacity={0.75}
            />
            <path
              d={ticksPath(18, 82, 87)}
              stroke={p}
              strokeWidth={1.8}
              strokeOpacity={0.55}
              strokeLinecap="round"
            />
          </g>
          <g className={spinRev}>
            <polygon
              points={polyPoints(3, 78, -90)}
              fill={p}
              fillOpacity={0.12}
              stroke={s}
              strokeWidth={2.8}
              strokeLinejoin="round"
            />
            <polygon
              points={polyPoints(3, 78, 90)}
              stroke={p}
              strokeWidth={2.8}
              strokeLinejoin="round"
            />
          </g>
          <g className={pulseCore}>
            <path
              d="M120 76 C136 100 148 114 148 132 A28 28 0 1 1 92 132 C92 114 102 104 109 92 C110 104 115 106 120 100 C119 90 120 82 120 76Z"
              fill={p}
              fillOpacity={0.85}
              stroke={s}
              strokeWidth={2}
            />
            <path
              d="M120 106 C128 118 132 124 132 132 A12 12 0 1 1 108 132 C108 124 112 116 120 106Z"
              fill="#fff"
            />
          </g>
        </>
      );

    case "arcane_star":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={99} stroke={p} strokeWidth={3} />
            <circle cx={120} cy={120} r={90} stroke={s} strokeWidth={1.4} strokeOpacity={0.8} />
            <path
              d={ticksPath(12, 84, 96)}
              stroke={s}
              strokeWidth={2}
              strokeOpacity={0.75}
              strokeLinecap="round"
            />
          </g>
          <polygon
            points={polyPoints(3, 82, -90)}
            fill={p}
            fillOpacity={0.14}
            stroke={s}
            strokeWidth={2.8}
          />
          <polygon
            points={polyPoints(3, 82, 90)}
            fill={p}
            fillOpacity={0.1}
            stroke={p}
            strokeWidth={2.8}
          />
          <g className={spinRev}>
            <polygon
              points={starPoints(8, 42, 24, -90)}
              fill={s}
              fillOpacity={0.28}
              stroke={s}
              strokeWidth={1.8}
            />
          </g>
          <circle cx={120} cy={120} r={14} stroke="#fff" strokeWidth={2.2} />
          <circle cx={120} cy={120} r={6} fill="#fff" />
        </>
      );

    case "wind_guardian":
      return (
        <>
          <g className={pulseCore}>
            <path
              d="M120 156 C86 130 62 106 68 82 C72 64 96 60 120 82 C144 60 168 64 172 82 C178 106 154 130 120 156Z"
              fill={p}
              fillOpacity={0.28}
              stroke={s}
              strokeWidth={3.6}
              strokeLinejoin="round"
            />
            <path
              d="M108 134 C96 122 92 104 102 94 C98 108 106 116 116 118 Z M132 134 C144 122 148 104 138 94 C142 108 134 116 124 118 Z"
              fill={s}
            />
            <path d="M120 50 L127 66 L120 74 L113 66 Z" fill={s} />
            <path
              d="M74 68 L62 60 M166 68 L178 60 M62 96 L48 92 M178 96 L192 92"
              stroke={s}
              strokeWidth={3}
              strokeLinecap="round"
            />
          </g>
          <path
            d="M62 118 C36 106 24 80 34 52 C42 74 58 88 78 94 M178 118 C204 106 216 80 206 52 C198 74 182 88 162 94"
            stroke={p}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <path
            d="M74 146 C44 146 28 168 32 192 C48 172 68 166 86 168 M166 146 C196 146 212 168 208 192 C192 172 172 166 154 168"
            stroke={s}
            strokeWidth={3.2}
            strokeLinecap="round"
          />
          <path
            d="M98 170 C80 184 78 202 90 214 M142 170 C160 184 162 202 150 214"
            stroke={p}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <circle cx={120} cy={112} r={5} fill="#fff" />
        </>
      );

    case "water_guardian":
      return (
        <>
          <g className={spinSlow}>
            <path
              d="M120 34 C156 34 186 58 194 90 C176 74 160 72 148 80 C156 58 138 46 120 46 Z"
              fill={p}
              fillOpacity={0.85}
            />
            <path
              d="M206 120 C206 156 182 186 150 194 C166 176 168 160 160 148 C182 156 194 138 194 120 Z"
              fill={s}
              fillOpacity={0.8}
            />
            <path
              d="M120 206 C84 206 54 182 46 150 C64 166 80 168 92 160 C84 182 102 194 120 194 Z"
              fill={p}
              fillOpacity={0.85}
            />
            <path
              d="M34 120 C34 84 58 54 90 46 C74 64 72 80 80 92 C58 84 46 102 46 120 Z"
              fill={s}
              fillOpacity={0.8}
            />
            <circle cx={56} cy={48} r={5} fill={s} />
            <circle cx={192} cy={58} r={4} fill={p} />
            <circle cx={188} cy={190} r={6} fill={s} />
            <circle cx={48} cy={182} r={4} fill={p} />
          </g>
          <g className={pulseCore}>
            <circle
              cx={120}
              cy={120}
              r={44}
              stroke={p}
              strokeWidth={5}
              strokeDasharray="90 52"
              strokeLinecap="round"
            />
            <circle
              cx={120}
              cy={120}
              r={30}
              stroke={s}
              strokeWidth={4.5}
              strokeDasharray="56 36"
              strokeLinecap="round"
            />
            <circle cx={120} cy={120} r={14} fill={s} />
            <circle cx={115} cy={115} r={5} fill="#fff" />
          </g>
        </>
      );

    case "frost_sphere":
      return (
        <>
          <g className={spinSlow}>
            <circle
              cx={120}
              cy={120}
              r={96}
              stroke={p}
              strokeWidth={2.6}
              strokeDasharray="28 10 8 10"
              strokeLinecap="round"
            />
            <circle cx={120} cy={120} r={84} stroke={s} strokeWidth={1.4} strokeOpacity={0.65} />
          </g>
          <g className={spinRev}>
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <g key={idx} transform={`rotate(${idx * 60} 120 120)`}>
                <path
                  d="M120 120 V42 M120 66 L104 52 M120 66 L136 52 M120 88 L108 78 M120 88 L132 78"
                  stroke={s}
                  strokeWidth={3.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx={120} cy={40} r={3.6} fill="#fff" />
              </g>
            ))}
          </g>
          <polygon
            points={polyPoints(6, 24, -90)}
            fill={p}
            fillOpacity={0.45}
            stroke="#fff"
            strokeWidth={2.4}
          />
          <circle cx={120} cy={120} r={7} fill="#fff" />
        </>
      );

    case "void_vortex":
      return (
        <>
          <g className={spinMed}>
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <path
                key={idx}
                d="M120 26 C176 32 204 82 184 128 C170 156 144 166 130 154 C156 150 170 124 164 96 C158 68 140 50 120 46 Z"
                fill={idx % 2 === 0 ? p : s}
                fillOpacity={idx % 2 === 0 ? 0.38 : 0.2}
                transform={`rotate(${idx * 60} 120 120)`}
              />
            ))}
          </g>
          <circle cx={120} cy={120} r={46} fill="#05070e" stroke={s} strokeWidth={3.2} />
          <circle cx={120} cy={120} r={36} stroke={p} strokeWidth={2} strokeDasharray="6 6" />
          <path
            d="M104 102 L126 120 L104 138 M120 102 L142 120 L120 138"
            stroke="#fff"
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );

    case "blood_eye":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={98} stroke={p} strokeWidth={3.2} />
            <circle cx={120} cy={120} r={88} stroke={s} strokeWidth={1.3} strokeDasharray="5 5" />
            <path
              d={ticksPath(16, 80, 96)}
              stroke={p}
              strokeWidth={2}
              strokeOpacity={0.7}
              strokeLinecap="round"
            />
          </g>
          <polygon
            points={polyPoints(3, 80, -90)}
            fill={p}
            fillOpacity={0.12}
            stroke={p}
            strokeWidth={2.2}
          />
          <polygon points={polyPoints(3, 80, 90)} stroke={s} strokeWidth={2} />
          <g className={pulseCore}>
            <path
              d="M62 120 Q120 72 178 120 Q120 168 62 120 Z"
              fill="#0a050b"
              stroke={s}
              strokeWidth={3.4}
            />
            <circle cx={120} cy={120} r={21} fill={p} stroke="#fff" strokeWidth={2} />
            <ellipse cx={120} cy={120} rx={5.5} ry={15} fill="#09040a" />
            <circle cx={114} cy={113} r={4} fill="#fff" />
          </g>
        </>
      );

    case "blood_vortex":
      return (
        <>
          <g className={spinMed}>
            <path
              d="M120 26 C174 26 210 68 206 122 C188 76 156 54 120 56 Z"
              fill={p}
              fillOpacity={0.8}
            />
            <path
              d="M214 120 C214 174 172 210 118 206 C164 188 186 156 184 120 Z"
              fill={s}
              fillOpacity={0.6}
            />
            <path
              d="M120 214 C66 214 30 172 34 118 C52 164 84 186 120 184 Z"
              fill={p}
              fillOpacity={0.8}
            />
            <path
              d="M26 120 C26 66 68 30 122 34 C76 52 54 84 56 120 Z"
              fill={s}
              fillOpacity={0.6}
            />
          </g>
          <circle cx={120} cy={120} r={56} stroke={s} strokeWidth={2} strokeDasharray="6 6" />
          <g className={pulseCore}>
            <path
              d="M120 76 C140 104 150 118 150 134 A30 30 0 1 1 90 134 C90 118 100 104 120 76Z"
              fill={p}
              stroke={s}
              strokeWidth={2.6}
            />
            <circle cx={111} cy={134} r={6} fill="#fff" fillOpacity={0.85} />
          </g>
        </>
      );

    case "rune_halo":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={98} stroke={p} strokeWidth={3.2} />
            <path
              d={ticksPath(32, 86, 95)}
              stroke={s}
              strokeWidth={2}
              strokeOpacity={0.72}
              strokeLinecap="round"
            />
            <polygon points={polyPoints(8, 84, -90)} stroke={s} strokeWidth={2.4} />
            <polygon points={polyPoints(8, 84, -67.5)} stroke={p} strokeWidth={2} />
          </g>
          <g className={spinRev}>
            <polygon
              points={polyPoints(4, 56, -90)}
              fill={p}
              fillOpacity={0.14}
              stroke={s}
              strokeWidth={2.6}
            />
            <polygon points={polyPoints(4, 56, -45)} stroke={p} strokeWidth={2.2} />
          </g>
          <circle cx={120} cy={120} r={18} stroke="#fff" strokeWidth={2.4} />
          <path
            d="M120 96 L126 114 L144 120 L126 126 L120 144 L114 126 L96 120 L114 114 Z"
            fill="#fff"
          />
        </>
      );

    case "metatron":
      return (
        <>
          <g className={spinSlow}>
            <polygon points={polyPoints(6, 96, -90)} stroke={p} strokeWidth={2.8} />
            <path d={chordWebPath(6, 96, 2)} stroke={s} strokeOpacity={0.72} strokeWidth={1.8} />
            <path d={chordWebPath(6, 96, 3)} stroke={p} strokeOpacity={0.65} strokeWidth={1.6} />
          </g>
          <circle cx={120} cy={120} r={52} stroke={s} strokeWidth={1.8} strokeOpacity={0.8} />
          <polygon
            points={polyPoints(6, 48, -60)}
            fill={p}
            fillOpacity={0.2}
            stroke="#fff"
            strokeWidth={2.4}
          />
          {[
            [120, 24],
            [203, 72],
            [203, 168],
            [120, 216],
            [37, 168],
            [37, 72],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r={5} fill="#fff" />
          ))}
          <circle cx={120} cy={120} r={8} fill="#fff" />
        </>
      );

    case "astrolabe":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={98} stroke={p} strokeWidth={2.6} />
            <circle cx={120} cy={120} r={86} stroke={s} strokeWidth={1.4} />
            <path
              d={ticksPath(24, 86, 96)}
              stroke={s}
              strokeWidth={1.4}
              strokeOpacity={0.75}
              strokeLinecap="round"
            />
          </g>
          <polygon
            points={starPoints(5, 62, 26, -90)}
            fill={p}
            fillOpacity={0.16}
            stroke={s}
            strokeWidth={2.4}
          />
          <path
            d="M90 144 A30 30 0 1 0 120 184 A22 22 0 1 1 90 144Z"
            fill={s}
            stroke={p}
            strokeWidth={1.4}
          />
          <g className={pulseCore}>
            <circle cx={164} cy={68} r={10} fill="#fff" stroke={p} strokeWidth={2} />
            <circle cx={120} cy={120} r={6} fill="#fff" />
          </g>
        </>
      );

    case "chaos_wheel":
      return (
        <>
          <g className={spinSlow}>
            <path
              d="M120 120 L120 26 M106 42 L120 24 L134 42"
              stroke={s}
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M120 120 L201 167 M180 172 L203 168 L195 147"
              stroke={s}
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M120 120 L39 167 M45 147 L37 168 L60 172"
              stroke={s}
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx={120} cy={60} r={22} stroke={p} strokeWidth={3.2} />
            <circle cx={172} cy={150} r={22} stroke={p} strokeWidth={3.2} />
            <circle cx={68} cy={150} r={22} stroke={p} strokeWidth={3.2} />
          </g>
          <circle cx={120} cy={120} r={18} fill="#070a14" stroke="#fff" strokeWidth={3.2} />
          <circle cx={120} cy={120} r={6} fill="#fff" />
        </>
      );

    case "knot_crest":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={96} stroke={p} strokeWidth={3} />
            <path
              d="M120 34 C172 60 186 122 146 164 C112 198 62 178 60 132 C76 154 114 156 134 128 C154 100 144 62 120 34Z"
              fill={s}
              fillOpacity={0.22}
              stroke={s}
              strokeWidth={2.6}
            />
            <path
              d="M120 34 C172 60 186 122 146 164 C112 198 62 178 60 132 C76 154 114 156 134 128 C154 100 144 62 120 34Z"
              transform="rotate(120 120 120)"
              fill={p}
              fillOpacity={0.2}
              stroke={p}
              strokeWidth={2.6}
            />
            <path
              d="M120 34 C172 60 186 122 146 164 C112 198 62 178 60 132 C76 154 114 156 134 128 C154 100 144 62 120 34Z"
              transform="rotate(240 120 120)"
              fill={s}
              fillOpacity={0.16}
              stroke={s}
              strokeWidth={2.6}
            />
          </g>
          <circle cx={120} cy={120} r={10} fill="#fff" />
        </>
      );

    case "solar_triad":
      return (
        <>
          <circle cx={120} cy={120} r={96} stroke={p} strokeWidth={3.4} />
          <circle cx={120} cy={120} r={84} stroke={s} strokeWidth={1.3} strokeDasharray="10 6" />
          <g className={spinSlow}>
            <polygon
              points={polyPoints(3, 80, -90)}
              fill={p}
              fillOpacity={0.14}
              stroke={s}
              strokeWidth={4}
              strokeLinejoin="round"
            />
            <circle cx={120} cy={68} r={10} fill="#070a14" stroke={s} strokeWidth={2.6} />
            <circle cx={165} cy={146} r={10} fill="#070a14" stroke={s} strokeWidth={2.6} />
            <circle cx={75} cy={146} r={10} fill="#070a14" stroke={s} strokeWidth={2.6} />
          </g>
          <circle cx={120} cy={120} r={24} stroke="#fff" strokeWidth={3} />
          <circle cx={120} cy={120} r={7} fill="#fff" />
        </>
      );

    case "domain_matrix":
      return (
        <>
          <circle cx={120} cy={120} r={98} stroke={p} strokeWidth={3} />
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={76} stroke={s} strokeWidth={1.6} />
            <polygon points={polyPoints(8, 56, -67.5)} stroke={p} strokeWidth={2} />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => {
              const [x, y] = ptXY(-90 + idx * 45, 76);
              return (
                <g key={idx}>
                  <line
                    x1={120}
                    y1={120}
                    x2={x}
                    y2={y}
                    stroke={p}
                    strokeWidth={1.8}
                    strokeOpacity={0.75}
                  />
                  <circle cx={x} cy={y} r={8} fill="#070a14" stroke={s} strokeWidth={2.4} />
                </g>
              );
            })}
          </g>
          <circle cx={120} cy={120} r={22} fill="#070a14" stroke={s} strokeWidth={3} />
          <circle cx={120} cy={120} r={7} fill="#fff" />
        </>
      );

    case "verdant_moon":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={98} stroke={p} strokeWidth={3.6} />
            <path
              d={ticksPath(28, 86, 94)}
              stroke={s}
              strokeWidth={1.8}
              strokeOpacity={0.75}
              strokeLinecap="round"
            />
          </g>
          <polygon points={polyPoints(3, 80, -90)} stroke={p} strokeWidth={2.8} />
          <polygon points={polyPoints(3, 80, 90)} stroke={s} strokeWidth={2.8} />
          <path d="M138 82 A38 38 0 1 0 138 158 A28 28 0 1 1 138 82Z" fill={s} />
        </>
      );

    case "crimson_web":
      return (
        <>
          <circle cx={120} cy={120} r={98} stroke={p} strokeWidth={3} />
          <g className={spinSlow}>
            <path d={chordWebPath(12, 92, 5)} stroke={s} strokeOpacity={0.7} strokeWidth={1.4} />
            <path d={chordWebPath(12, 92, 3)} stroke={p} strokeOpacity={0.55} strokeWidth={1.2} />
          </g>
          <circle cx={120} cy={120} r={14} fill="#070a14" stroke="#fff" strokeWidth={2.4} />
          <circle cx={120} cy={120} r={5} fill="#fff" />
        </>
      );

    case "hex_shield":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={98} stroke={p} strokeWidth={3.2} />
            <circle cx={120} cy={120} r={88} stroke={s} strokeWidth={1.3} strokeDasharray="6 4" />
          </g>
          <polygon
            points={polyPoints(6, 76, -90)}
            stroke={p}
            strokeWidth={2.2}
            strokeOpacity={0.85}
          />
          <polygon
            points={polyPoints(6, 62, -60)}
            stroke={s}
            strokeWidth={1.4}
            strokeOpacity={0.55}
          />
          <polygon
            points={polyPoints(6, 44, -90)}
            fill={p}
            fillOpacity={0.22}
            stroke={s}
            strokeWidth={2.8}
          />
          <polygon points={polyPoints(6, 22, -60)} fill="#fff" fillOpacity={0.9} />
        </>
      );

    case "dual_law":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={98} stroke={p} strokeWidth={3} />
            <path d={chordWebPath(16, 94, 5)} stroke={s} strokeOpacity={0.55} strokeWidth={1.2} />
          </g>
          <MiniYinYang cx={120} cy={120} r={56} p={p} s={s} />
        </>
      );

    case "eldritch_eye":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={98} stroke={p} strokeWidth={2.6} />
            <path
              d={ticksPath(24, 86, 97)}
              stroke={s}
              strokeWidth={1.5}
              strokeOpacity={0.8}
              strokeLinecap="round"
            />
            <polygon points={polyPoints(3, 86, -90)} stroke={s} strokeWidth={2} />
          </g>
          <g className={pulseCore}>
            <path
              d="M56 120 Q120 68 184 120 Q120 172 56 120 Z"
              fill="#070a14"
              stroke="#fff"
              strokeWidth={3.4}
            />
            <circle cx={120} cy={120} r={22} stroke={s} strokeWidth={2.4} />
            <circle cx={120} cy={120} r={10} fill="#fff" />
          </g>
        </>
      );

    case "curse_hex":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={98} stroke={p} strokeWidth={3} />
            <circle cx={120} cy={120} r={88} stroke={s} strokeWidth={1.3} strokeDasharray="3 6" />
          </g>
          <polygon
            points={starPoints(5, 80, 32, 90)}
            fill={p}
            fillOpacity={0.18}
            stroke={s}
            strokeWidth={2.8}
            strokeLinejoin="round"
          />
          <circle cx={120} cy={120} r={22} fill="#070a14" stroke={p} strokeWidth={2.4} />
          <path d="M128 106 A16 16 0 1 0 128 134 A11 11 0 1 1 128 106Z" fill="#fff" />
        </>
      );

    case "rune_bind":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={98} stroke={p} strokeWidth={3} />
            <path
              d={ticksPath(12, 74, 96)}
              stroke={s}
              strokeWidth={3.2}
              strokeOpacity={0.85}
              strokeLinecap="round"
            />
          </g>
          <g className={spinRev}>
            <polygon points={polyPoints(4, 68, -90)} stroke={s} strokeWidth={3} />
            <polygon
              points={polyPoints(4, 68, -45)}
              fill={p}
              fillOpacity={0.18}
              stroke={p}
              strokeWidth={2.4}
            />
          </g>
          <circle cx={120} cy={120} r={14} fill="#fff" />
        </>
      );

    case "alchemy_law":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={98} stroke={s} strokeWidth={2.6} />
            <circle cx={120} cy={120} r={88} stroke={p} strokeWidth={1.4} />
            <path
              d={ticksPath(12, 88, 98)}
              stroke={p}
              strokeWidth={2}
              strokeOpacity={0.8}
              strokeLinecap="round"
            />
          </g>
          <polygon points={polyPoints(4, 84, -45)} stroke={s} strokeWidth={2.4} />
          <polygon points={polyPoints(3, 62, -90)} stroke={p} strokeWidth={2.8} />
          <circle cx={120} cy={128} r={24} stroke="#fff" strokeWidth={2.4} />
          <circle cx={120} cy={128} r={6} fill="#fff" />
        </>
      );

    case "crimson_ring":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={96} stroke={p} strokeWidth={3.2} />
            <polygon
              points={starPoints(12, 102, 84, -90)}
              stroke={p}
              strokeWidth={1.8}
              strokeOpacity={0.75}
            />
          </g>
          <path
            d="M62 62 L178 178 M178 62 L62 178"
            stroke={s}
            strokeWidth={5.5}
            strokeLinecap="round"
          />
          <path
            d="M54 80 L80 54 M160 54 L186 80 M54 160 L80 186 M160 186 L186 160"
            stroke={p}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <circle cx={120} cy={120} r={14} fill="#070a14" stroke="#fff" strokeWidth={3} />
          <circle cx={120} cy={120} r={5} fill={p} />
        </>
      );

    case "scarlet_verdict":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={98} stroke={p} strokeWidth={3} strokeDasharray="58 18" />
            <circle cx={120} cy={120} r={82} stroke={s} strokeWidth={1.6} strokeDasharray="40 16" />
          </g>
          <g className={spinRev}>
            <polygon
              points={starPoints(8, 84, 24, -90)}
              fill={p}
              fillOpacity={0.28}
              stroke={s}
              strokeWidth={2.4}
              strokeLinejoin="round"
            />
          </g>
          <circle cx={120} cy={120} r={10} fill="#fff" />
        </>
      );

    case "abyss_ring":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={96} stroke={p} strokeWidth={4} strokeDasharray="22 8" />
            <polygon points={starPoints(10, 84, 62, -90)} stroke={s} strokeWidth={2} />
          </g>
          <circle cx={120} cy={120} r={46} fill="#050308" stroke={p} strokeWidth={4} />
          <circle cx={120} cy={120} r={24} stroke={s} strokeWidth={2} strokeDasharray="4 6" />
        </>
      );

    case "galaxy_swirl":
      return (
        <>
          <g className={spinMed}>
            <path
              d="M120 120 C120 76 172 52 204 82 C178 72 146 84 136 120 Z"
              fill={s}
              fillOpacity={0.85}
            />
            <path
              d="M120 120 C120 164 68 188 36 158 C62 168 94 156 104 120 Z"
              fill={p}
              fillOpacity={0.85}
            />
            <ellipse
              cx={120}
              cy={120}
              rx={86}
              ry={38}
              transform="rotate(-24 120 120)"
              stroke={p}
              strokeWidth={2.4}
              strokeDasharray="32 14"
            />
            <circle cx={198} cy={84} r={5} fill="#fff" />
            <circle cx={42} cy={156} r={5} fill="#fff" />
          </g>
          <circle cx={120} cy={120} r={18} fill={p} fillOpacity={0.6} />
          <circle cx={120} cy={120} r={9} fill="#fff" />
        </>
      );

    case "orbit_astrolabe":
      return (
        <>
          <g className={spinSlow}>
            <ellipse cx={120} cy={120} rx={94} ry={42} stroke={p} strokeWidth={2.6} />
            <ellipse
              cx={120}
              cy={120}
              rx={94}
              ry={42}
              transform="rotate(60 120 120)"
              stroke={s}
              strokeWidth={2.4}
            />
            <ellipse
              cx={120}
              cy={120}
              rx={94}
              ry={42}
              transform="rotate(120 120 120)"
              stroke={p}
              strokeWidth={2.2}
              strokeDasharray="10 6"
            />
          </g>
          <circle cx={120} cy={120} r={24} stroke="#fff" strokeWidth={2} />
          <circle cx={120} cy={120} r={10} fill="#fff" />
        </>
      );

    case "blackhole":
      return (
        <>
          <g className={spinMed}>
            <circle cx={120} cy={120} r={92} stroke={p} strokeWidth={3.2} strokeDasharray="62 22" />
            <circle cx={120} cy={120} r={72} stroke={s} strokeWidth={2.8} strokeDasharray="48 18" />
            <circle cx={120} cy={120} r={54} stroke={p} strokeWidth={2.4} strokeDasharray="30 14" />
          </g>
          <circle cx={120} cy={120} r={34} fill="#04050a" stroke="#fff" strokeWidth={3.4} />
        </>
      );

    case "nova_flare":
      return (
        <>
          <g className={pulseCore}>
            <polygon
              points={starPoints(8, 102, 26, -90)}
              fill={p}
              fillOpacity={0.35}
              stroke={s}
              strokeWidth={2.4}
              strokeLinejoin="round"
            />
            <polygon points={starPoints(4, 96, 16, -45)} fill="#fff" fillOpacity={0.85} />
          </g>
          <circle cx={120} cy={120} r={14} fill="#fff" />
        </>
      );

    case "constellation":
      return (
        <>
          <path
            d="M50 150 L92 92 L134 118 L184 68 M92 92 L144 62 M134 118 L178 158 L96 174 Z"
            stroke={p}
            strokeWidth={2.2}
            strokeOpacity={0.85}
          />
          <circle cx={50} cy={150} r={7} fill="#fff" />
          <circle cx={92} cy={92} r={9} fill="#fff" />
          <circle cx={134} cy={118} r={8} fill={s} />
          <circle cx={184} cy={68} r={10} fill="#fff" />
          <circle cx={144} cy={62} r={6} fill={s} />
          <circle cx={178} cy={158} r={7} fill={p} />
          <circle cx={96} cy={174} r={6} fill={s} />
        </>
      );

    case "crystal_reactor":
      return (
        <>
          <g className={spinSlow}>
            <ellipse
              cx={120}
              cy={120}
              rx={92}
              ry={38}
              transform="rotate(-18 120 120)"
              stroke={s}
              strokeWidth={2}
              strokeDasharray="14 8"
            />
            <ellipse
              cx={120}
              cy={120}
              rx={92}
              ry={38}
              transform="rotate(24 120 120)"
              stroke={p}
              strokeWidth={2}
            />
          </g>
          <polygon
            points="120,42 150,104 134,192 106,192 90,104"
            fill={p}
            fillOpacity={0.42}
            stroke="#fff"
            strokeWidth={2.8}
            strokeLinejoin="round"
          />
          <polygon
            points="84,88 100,126 88,176 68,136"
            fill={s}
            fillOpacity={0.45}
            stroke={s}
            strokeWidth={2}
          />
          <polygon
            points="156,88 140,126 152,176 172,136"
            fill={s}
            fillOpacity={0.45}
            stroke={s}
            strokeWidth={2}
          />
          <path d="M120 42 V192" stroke="#fff" strokeWidth={1.8} strokeOpacity={0.85} />
        </>
      );

    case "eight_star":
      return (
        <>
          <g className={spinSlow}>
            <ellipse
              cx={120}
              cy={120}
              rx={96}
              ry={34}
              transform="rotate(28 120 120)"
              stroke={s}
              strokeWidth={1.8}
            />
            <ellipse
              cx={120}
              cy={120}
              rx={96}
              ry={34}
              transform="rotate(-28 120 120)"
              stroke={p}
              strokeWidth={1.8}
            />
          </g>
          <polygon
            points={starPoints(8, 86, 36, -90)}
            fill={p}
            fillOpacity={0.24}
            stroke={s}
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          <polygon points={starPoints(4, 62, 16, -90)} fill="#fff" />
        </>
      );

    case "tesseract":
      return (
        <g className={pulseCore}>
          <polygon points={polyPoints(6, 86, -90)} stroke={p} strokeWidth={2.8} />
          <polygon
            points={polyPoints(6, 48, -90)}
            fill={p}
            fillOpacity={0.24}
            stroke={s}
            strokeWidth={2.6}
          />
          <path
            d="M120 34 V72 M194 77 L162 96 M194 163 L162 144 M120 206 V168 M46 163 L78 144 M46 77 L78 96"
            stroke={s}
            strokeWidth={2.2}
          />
          <path
            d="M120 120 V72 M120 120 L162 144 M120 120 L78 144"
            stroke="#fff"
            strokeWidth={2.4}
          />
          <circle cx={120} cy={120} r={6} fill="#fff" />
        </g>
      );

    case "hourglass":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={98} stroke={p} strokeWidth={2.4} strokeDasharray="6 6" />
            <path
              d={ticksPath(12, 86, 95)}
              stroke={s}
              strokeWidth={2.2}
              strokeOpacity={0.85}
              strokeLinecap="round"
            />
          </g>
          <path d="M78 58 H162 M78 182 H162" stroke={s} strokeWidth={6} strokeLinecap="round" />
          <path
            d="M88 62 H152 L124 120 L152 178 H88 L116 120 Z"
            fill={p}
            fillOpacity={0.18}
            stroke={s}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <polygon points="98,74 142,74 120,112" fill={s} fillOpacity={0.75} />
          <polygon points="100,174 140,174 120,144" fill={p} fillOpacity={0.85} />
          <line
            x1={120}
            y1={112}
            x2={120}
            y2={146}
            stroke="#fff"
            strokeWidth={2.4}
            strokeLinecap="round"
          />
        </>
      );

    case "quantum_atom":
      return (
        <>
          <g className={spinSlow}>
            <ellipse cx={120} cy={120} rx={92} ry={34} stroke={p} strokeWidth={3} />
            <ellipse
              cx={120}
              cy={120}
              rx={92}
              ry={34}
              transform="rotate(60 120 120)"
              stroke={s}
              strokeWidth={3}
            />
            <ellipse
              cx={120}
              cy={120}
              rx={92}
              ry={34}
              transform="rotate(120 120 120)"
              stroke={p}
              strokeWidth={3}
            />
            <circle cx={212} cy={120} r={7} fill="#fff" />
            <circle cx={74} cy={40} r={7} fill={s} />
            <circle cx={74} cy={200} r={7} fill={p} />
          </g>
          <circle cx={120} cy={120} r={16} fill={p} stroke="#fff" strokeWidth={3} />
          <circle cx={120} cy={120} r={6} fill="#fff" />
        </>
      );

    case "flame_core":
      return (
        <>
          <g className={spinMed}>
            <circle
              cx={120}
              cy={120}
              r={92}
              stroke={p}
              strokeWidth={3}
              strokeDasharray="44 18"
              strokeLinecap="round"
            />
            <circle
              cx={120}
              cy={120}
              r={76}
              stroke={s}
              strokeWidth={1.8}
              strokeDasharray="28 22"
              strokeLinecap="round"
            />
          </g>
          <g className={pulseCore}>
            <path
              d="M120 44 C144 82 168 106 168 138 A48 48 0 1 1 72 138 C72 110 88 94 98 76 C100 94 110 98 116 90 C115 72 118 58 120 44Z"
              fill={p}
              fillOpacity={0.85}
              stroke={s}
              strokeWidth={3}
            />
            <path
              d="M120 96 C134 116 142 126 142 140 A22 22 0 1 1 98 140 C98 126 106 112 120 96Z"
              fill="#fff"
            />
          </g>
        </>
      );

    case "lightning_core":
      return (
        <>
          <g className={spinSlow}>
            <circle
              cx={120}
              cy={120}
              r={96}
              stroke={p}
              strokeWidth={3}
              strokeDasharray="22 10 8 10"
            />
            <circle cx={120} cy={120} r={82} stroke={s} strokeWidth={1.6} strokeOpacity={0.75} />
          </g>
          <g className={pulseCore}>
            <polygon
              points="134,38 72,128 114,128 96,204 170,104 126,104"
              fill={p}
              fillOpacity={0.85}
              stroke="#fff"
              strokeWidth={3.2}
              strokeLinejoin="round"
            />
            <polygon
              points="130,60 90,120 118,120 108,176 154,112 122,112"
              fill="#fff"
              fillOpacity={0.9}
            />
          </g>
        </>
      );

    case "light_orb":
      return (
        <>
          <g className={spinSlow}>
            <polygon
              points={starPoints(12, 98, 54, -90)}
              fill={p}
              fillOpacity={0.22}
              stroke={s}
              strokeWidth={1.8}
            />
            <circle cx={120} cy={120} r={68} stroke={p} strokeWidth={2.4} strokeDasharray="6 6" />
          </g>
          <polygon points={starPoints(4, 72, 18, -90)} fill="#fff" />
          <circle cx={120} cy={120} r={18} fill="#fff" />
        </>
      );

    case "earth_core":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={96} stroke={p} strokeWidth={4} strokeDasharray="36 14" />
            <polygon points={polyPoints(6, 78, -90)} stroke={s} strokeWidth={2.2} />
          </g>
          <polygon
            points={polyPoints(6, 58, -90)}
            fill={p}
            fillOpacity={0.35}
            stroke={s}
            strokeWidth={3.4}
          />
          <path d="M120 62 L170 91 L120 120 L70 91 Z" fill={s} fillOpacity={0.55} />
          <path d="M120 120 V178" stroke="#fff" strokeWidth={2.8} />
        </>
      );

    case "flora_lotus":
    case "nature_spiral":
      return (
        <>
          <circle cx={120} cy={120} r={96} stroke={p} strokeWidth={2.6} strokeDasharray="18 8" />
          <g className={spinSlow}>
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <path
                key={idx}
                d="M120 120 C102 84 106 46 120 26 C134 46 138 84 120 120Z"
                fill={p}
                fillOpacity={idx % 2 === 0 ? 0.38 : 0.2}
                stroke={s}
                strokeWidth={2.4}
                transform={`rotate(${idx * 60} 120 120)`}
              />
            ))}
          </g>
          <circle cx={120} cy={120} r={14} fill={s} />
          <circle cx={120} cy={120} r={6} fill="#fff" />
        </>
      );

    case "portal_gate":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={96} stroke={p} strokeWidth={3.6} strokeDasharray="32 10" />
            <circle cx={120} cy={120} r={78} stroke={s} strokeWidth={2.6} strokeDasharray="22 14" />
          </g>
          <g className={spinRev}>
            <ellipse cx={120} cy={120} rx={58} ry={86} stroke={s} strokeWidth={2.4} />
            <ellipse cx={120} cy={120} rx={86} ry={58} stroke={p} strokeWidth={2.4} />
          </g>
          <circle cx={120} cy={120} r={18} fill="#fff" />
        </>
      );

    case "comet_strike":
      return (
        <>
          <circle cx={120} cy={120} r={94} stroke={p} strokeWidth={2.4} strokeDasharray="14 8" />
          <path
            d="M40 198 L168 70 M62 204 L176 90 M36 176 L148 64"
            stroke={s}
            strokeWidth={4}
            strokeLinecap="round"
            strokeOpacity={0.85}
          />
          <circle cx={168} cy={70} r={18} fill={p} stroke="#fff" strokeWidth={3} />
          <circle cx={168} cy={70} r={8} fill="#fff" />
        </>
      );

    case "crescent_ring":
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={98} stroke={p} strokeWidth={2.4} />
            <path
              d={ticksPath(24, 88, 96)}
              stroke={s}
              strokeWidth={1.5}
              strokeOpacity={0.7}
              strokeLinecap="round"
            />
          </g>
          <path d="M148 56 A66 66 0 1 0 148 184 A48 48 0 1 1 148 56Z" fill={s} />
          <polygon points={starPoints(4, 18, 6, -90)} transform="translate(52 -24)" fill="#fff" />
        </>
      );

    case "beast_eagle":
      return (
        <>
          <circle cx={120} cy={120} r={96} stroke={p} strokeWidth={2.6} strokeDasharray="28 8" />
          <g className={pulseCore}>
            <path
              d="M120 82 L152 60 L196 58 L168 92 L188 106 L146 118 L120 158 L94 118 L52 106 L72 92 L44 58 L88 60 Z"
              fill={p}
              fillOpacity={0.35}
              stroke={s}
              strokeWidth={3}
              strokeLinejoin="round"
            />
          </g>
        </>
      );

    case "beast_phoenix":
      return (
        <>
          <circle cx={120} cy={120} r={96} stroke={p} strokeWidth={2.6} strokeDasharray="28 8" />
          <g className={pulseCore}>
            <path
              d="M120 50 C142 74 166 74 196 60 C178 96 158 110 138 118 C156 142 152 174 120 198 C88 174 84 142 102 118 C82 110 62 96 44 60 C74 74 98 74 120 50Z"
              fill={p}
              fillOpacity={0.3}
              stroke={s}
              strokeWidth={3}
              strokeLinejoin="round"
            />
          </g>
        </>
      );

    case "beast_dragon":
      return (
        <>
          <circle cx={120} cy={120} r={96} stroke={p} strokeWidth={2.6} strokeDasharray="28 8" />
          <g className={pulseCore}>
            <path
              d="M150 56 C188 76 196 130 162 162 C128 194 76 184 62 144 C50 108 76 74 112 72 C136 72 150 92 140 116 C132 134 108 134 104 116"
              stroke={s}
              strokeWidth={6}
              strokeLinecap="round"
            />
            <polygon points="150,48 164,68 140,66" fill="#fff" />
          </g>
        </>
      );

    case "beast_wave_moon":
      return (
        <>
          <circle cx={120} cy={120} r={96} stroke={p} strokeWidth={2.6} strokeDasharray="28 8" />
          <g className={pulseCore}>
            <path
              d="M54 142 C82 108 116 108 142 132 C160 148 182 142 192 126"
              stroke={p}
              strokeWidth={7}
              strokeLinecap="round"
            />
            <path d="M148 64 A34 34 0 1 0 148 118 A24 24 0 1 1 148 64Z" fill={s} />
          </g>
        </>
      );

    case "beast_tiger":
      return (
        <>
          <circle cx={120} cy={120} r={96} stroke={p} strokeWidth={2.6} strokeDasharray="28 8" />
          <g className={pulseCore}>
            <path
              d="M74 68 L96 86 L120 72 L144 86 L166 68 L168 128 L120 176 L72 128 Z"
              fill={p}
              fillOpacity={0.28}
              stroke={s}
              strokeWidth={3.2}
              strokeLinejoin="round"
            />
            <path
              d="M92 114 L106 122 M148 114 L134 122 M108 148 L120 136 L132 148"
              stroke="#fff"
              strokeWidth={3.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </>
      );

    case "hand_seal":
    default:
      return (
        <>
          <g className={spinSlow}>
            <circle cx={120} cy={120} r={96} stroke={p} strokeWidth={2.8} strokeDasharray="16 8" />
            <path
              d={ticksPath(12, 82, 92)}
              stroke={s}
              strokeWidth={2}
              strokeOpacity={0.75}
              strokeLinecap="round"
            />
          </g>
          <g className={pulseCore}>
            <path
              d="M120 48 C144 68 158 94 158 122 A38 38 0 1 1 82 122 C82 94 96 68 120 48Z"
              fill={p}
              fillOpacity={0.26}
              stroke={s}
              strokeWidth={3}
            />
            <polygon points={polyPoints(4, 24, -90)} fill="#fff" fillOpacity={0.92} />
          </g>
        </>
      );
  }
}

/**
 * Frameless vector Relic Sigil renderer.
 * Renders pure declarative JSX <svg> magic circles, domain mandalas, guardian
 * crests, and elemental vortex seals with zero raster photo crops, zero borders,
 * and zero boxes/frames. GPU-composited animations strictly pivot around SVG
 * center (120px 120px) and pause in static, motion-off, minimal, or reduced-motion modes.
 */
export function RelicEmblem({
  sprite,
  className = "h-8 w-8",
  staticMode = false,
  phaseDelay = "0s",
  accentColor,
  secondaryColor,
}: {
  sprite: RelicSprite;
  className?: string;
  staticMode?: boolean;
  phaseDelay?: string;
  accentColor?: string;
  secondaryColor?: string;
}) {
  const meta = relicVectorMeta(sprite.id);
  const arch = meta.arch;
  const sec = secondaryColor || meta.sec;
  const glow = accentColor || sprite.glow;
  return (
    <span
      aria-hidden="true"
      data-relic-emblem={sprite.id}
      data-relic-arch={arch}
      data-relic-anim={staticMode ? "static" : sprite.anim}
      className={`relic-emblem ${className}`}
      style={
        {
          "--re-glow": glow,
          "--re-sec": sec,
          "--re-delay": phaseDelay,
        } as CSSProperties
      }
    >
      <span className="relic-emblem-halo" />
      <svg className="relic-emblem-svg" viewBox="0 0 240 240" fill="none" aria-hidden="true">
        <RelicSvgArtwork arch={arch} p={glow} s={sec} staticMode={staticMode} />
      </svg>
    </span>
  );
}
