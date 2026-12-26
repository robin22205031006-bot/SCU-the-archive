import { useId } from "react";
import elementalAtlas from "@/assets/nexus-ability-symbols.webp";
import skillAtlas from "@/assets/nexus-skill-symbols.webp";
import vampire from "@/assets/nexus-vampire.webp";
import dominion from "@/assets/nexus-aether-dominion.webp";
import omni from "@/assets/nexus-omni-ergon.webp";
import combatCrests from "@/assets/nexus-combat-crests.webp";
import techniqueCrests from "@/assets/nexus-technique-crests.webp";
import powerCrests from "@/assets/nexus-power-crests.webp";
import { nexusDistinctTile } from "@/lib/nexus-distinct-art";
import { NEXUS_ABILITY_ART, nexusAbilityArt } from "@/lib/nexus-ability-art";
import { NexusSign } from "@/components/nexus-sign";
import { useNexusSymbolSettings } from "@/hooks/use-nexus-symbol-settings";
import { resolveSymbolStyle, tintMatrix } from "@/lib/nexus-symbol-settings";
import { abilityDef, getAbilityOverrides } from "@/lib/abilities";
import { useAbilityRegistryVersion } from "@/hooks/use-ability-registry";
import { ABILITY_RANKS, abilityRankMeta, parseAbilityRank } from "@/lib/ability-rank";
import { RoleEmblemGlyph } from "@/components/role-emblem";
import { roleEmblemDef } from "@/lib/role-emblems";
import { resolveCustomAbilityEmblem } from "@/lib/ability-emblem-resolver";
import { emblemCatalogEntry } from "@/lib/emblem-catalog";
import { AbilityCustomEmblem } from "@/components/ability-custom-emblem";
import { RelicEmblem } from "@/components/relic-emblem";
import { isMajorRelicMatch, resolveRelicEmblem } from "@/lib/relic-emblems";
import { getDomainConfig, isDomainEmblemId } from "@/data/domains";
import { DomainSvgArtwork } from "@/components/domains/domain-svg-layers";
import { getCastingEmblem, isCastingEmblemId } from "@/data/castingEmblems";
import { CastingSvgArtwork } from "@/components/casting/casting-svg-layers";
import {
  getCharacterAbilityColor,
  useCharacterAbilityColors,
} from "@/lib/character-ability-colors";

/** Legacy painted Nexus crests kept on their SVG atlas path for established test/style contracts. */
const NEXUS_LEGACY_CREST_KEYS = new Set<string>([
  "sky_guardian",
  "wind_guardian",
  "reality_bend",
  "aether_dominion",
  "omni_ergon",
  "vampire",
  "shishjutsu",
]);

/** Bespoke crests that deserve their own glowing Nexus vector emblem instead of sharing a generic atlas tile. */
const NEXUS_BESPOKE_VECTOR_EMBLEMS = new Set<string>([
  "bestia-crown",
  "wolf-howl",
  "panther-stalk",
  "bear-roar",
  "fox-kitsune",
  "draconic-flame",
  "phoenix-wing",
  "griffin-crest",
  "hydra-crest",
  "leviathan-fin",
  "cobra-hood",
  "viper-strike",
  "neurotoxin",
  "cytotoxin",
  "hemotoxin",
  "viper-sense",
  "acid-drop",
  "plague-mist",
  "venom-coil",
  "spider-web",
  "scorpion-tail",
  "dog-crest",
  "hound-track",
  "mastiff-guard",
  "jackal-crest",
  "eagle-wing",
  "owl-gaze",
  "raven-crest",
  "bat-wing",
  "shark-fin",
  "whale-tide",
  "stag-antler",
  "boar-tusk",
  "ape-crest",
  "mantis-scythe",
  "horse-crest",
  "vampire-hybrid",
  "vampiric-shift",
  "blood-resonance",
  "paleborne-crown",
  "azure-revenant",
  "mind-puppet",
  "dream-spiral",
  "atom-ring",
  "curse-bind",
  "spirit-flame",
  "purify-halo",
  "prism-shift",
  "hyper-eye",
  "reality-fracture",
  "role-captain",
  "role-director",
  "role-founder",
  "role-lead",
  "role-antagonist",
  "role-antivillain",
  "sun-sigil",
  "moon-sigil",
  "gravity-well",
  "star-forge",
  "crystal-shard",
  "athletic-sprint",
  "valor-brave",
  "science-genius",
  "brutal-impact",
  "strategist-chess",
  "charisma-crest",
  "cunning-mask",
  "medic-cross",
  "hacker-node",
  "marksman-scope",
  "martial-yin",
  "survivor-pulse",
  "calm-lotus",
  "engineer-wrench",
  "role-leader",
  "role-assassin",
  "role-spy",
  "role-combat",
  "role-tactician",
  "role-support",
  "energy-absorb",
  "energy-store",
  "energy-convert",
  "energy-release",
  "energy-transfer",
  "energy-recycle",
  "softcore-plate",
  "null-core",
  "scarlet-orb",
  "mind-enhance",
  "conduit-pylon",
  "red-tempest",
  "smoke-shade",
  "warden-mote",
  "beast-communion",
  "beast-conquest",
  "spirit-kinship",
  "corrosive-mist",
  "blight-spore",
  "toxin-blood",
  "sword-master",
  "cyan_sigil",
  "violet_lotus",
  "dual_polarity_core",
  "crimson_flame",
  "arcane_aqua_seal",
  "black_box_domain",
  "aldercrest_eclipse_domain",
  "binding_shrine_domain",
  "crimson_eye_ritual",
  "monochrome_eldritch_star",
  "magenta_hexagram_seal",
  "violet_pentagram_matrix",
  "white_alchemical_clockwork",
  "scarlet_dragon_crest",
  "crimson_dual_ring_hexagram",
  "blood_pentagram_seal",
  "cyan_sun_crescent",
  "green_chaos_arrows",
  "gold_celtic_knot",
  "solar_orange_triangle",
  "amethyst_circuit_mandala",
  "emerald_crescent_hexagram",
  "rose_web_matrix",
  "aqua_honeycomb_seal",
  "indigo_yinyang_lattice",
]);

/** Nexus-only illustrated artwork; renders bespoke crests and elemental/skill atlas emblems with optional Rank 1-5 constellation ring. */
export function NexusAbilitySymbol({
  name,
  label,
  iconName = "",
  description,
  rank,
  className = "h-8 w-8",
  masked = false,
  previewColor,
  previewAnime,
  characterName,
  extraCharNames,
}: {
  name: string;
  label?: string | undefined;
  iconName?: string | undefined;
  description?: string | undefined;
  rank?: number | undefined;
  className?: string | undefined;
  masked?: boolean | undefined;
  previewColor?: string | undefined;
  previewAnime?: boolean | undefined;
  characterName?: string | undefined;
  extraCharNames?: ReadonlyArray<string | null | undefined> | undefined;
}) {
  const id = useId();
  useAbilityRegistryVersion();
  const settings = useNexusSymbolSettings();
  const charColorMap = useCharacterAbilityColors();
  const appearance = resolveSymbolStyle(settings, name);
  const resolvedRank = parseAbilityRank(rank);
  const rankMeta = resolvedRank ? abilityRankMeta(resolvedRank) : null;
  if (masked) return <span aria-hidden className={`nexus-mark ${className}`} />;
  const preDef = abilityDef(name);
  const charColor = characterName
    ? getCharacterAbilityColor(charColorMap, characterName, name, extraCharNames, [
        label,
        preDef.label,
        preDef.key,
      ])
    : null;
  const roleDef = roleEmblemDef(name);
  if (roleDef) {
    const rColor = previewColor ?? charColor?.primary ?? roleDef.color;
    const rBg = charColor?.primary ? `${charColor.primary}24` : roleDef.bgTint;
    const rBorder = charColor?.primary ? `${charColor.primary}66` : roleDef.borderTint;
    return (
      <NexusSign
        symbolName={name}
        anime={previewAnime ?? appearance.anime}
        className={`nexus-ability-symbol inline-grid place-items-center rounded-full border ${className}`}
      >
        <span
          className="grid h-full w-full place-items-center rounded-full border"
          style={{
            borderColor: rBorder,
            backgroundColor: rBg,
            color: rColor,
            boxShadow: `0 0 12px ${rBg}`,
          }}
        >
          <RoleEmblemGlyph role={roleDef.label} className="h-[64%] w-[64%]" />
        </span>
      </NexusSign>
    );
  }
  const def = abilityDef(name);
  const effectiveDescription = description ?? def.description ?? "";
  const adminEmblem = getAbilityOverrides()[def.key]?.emblem;
  const resolvedCustom = resolveCustomAbilityEmblem(
    `${def.key} ${def.label}`,
    effectiveDescription,
    adminEmblem,
  );
  const useBespokeVector =
    Boolean(adminEmblem && resolvedCustom) ||
    Boolean(resolvedCustom && NEXUS_BESPOKE_VECTOR_EMBLEMS.has(resolvedCustom));
  const art = nexusAbilityArt(name, iconName, effectiveDescription);
  const distinct = nexusDistinctTile(art);
  const catalogDefaultColor = resolvedCustom
    ? emblemCatalogEntry(resolvedCustom)?.defaultColor
    : undefined;
  const color =
    previewColor ??
    charColor?.primary ??
    appearance.color ??
    (art === "lightning" || /(?:red|blue|white|purple)[_ -](?:flame|fire)/i.test(name)
      ? def.color
      : useBespokeVector
        ? def.color || catalogDefaultColor
        : undefined);
  const index = NEXUS_ABILITY_ART.indexOf(art);
  const tile = distinct?.tile ?? index % 16;
  const x = (tile % 4) * 384,
    y = Math.floor(tile / 4) * 384;
  const special =
    art === "vampire"
      ? vampire
      : art === "aether-dominion"
        ? dominion
        : art === "omni-ergon"
          ? omni
          : null;
  const atlas = distinct
    ? [powerCrests, combatCrests, techniqueCrests][distinct.sheet]
    : index < 16
      ? elementalAtlas
      : skillAtlas;
  const emblemStage = resolvedRank ?? 0;
  // Stable per-emblem phase so a roster of emblems never sweeps in lockstep.
  let phaseSeed = 0;
  for (const ch of name) phaseSeed = (phaseSeed * 31 + ch.charCodeAt(0)) % 997;
  const sweepDelay = `-${((phaseSeed % 70) / 10).toFixed(1)}s`;

  const domainConfig = isDomainEmblemId(resolvedCustom)
    ? getDomainConfig(resolvedCustom)
    : undefined;
  const castingConfig = isCastingEmblemId(resolvedCustom)
    ? getCastingEmblem(resolvedCustom)
    : undefined;
  const relicSprite =
    !adminEmblem && !domainConfig && !castingConfig && !NEXUS_LEGACY_CREST_KEYS.has(def.key)
      ? resolveRelicEmblem(label ?? def.label ?? name, effectiveDescription)
      : null;
  const useRelic = Boolean(
    relicSprite && isMajorRelicMatch(relicSprite, label ?? def.label ?? name, effectiveDescription),
  );
  if (castingConfig) {
    const castLabel = rankMeta
      ? `${label ?? def.label} (${rankMeta.label})`
      : label
        ? label
        : undefined;
    const tintedCasting =
      previewColor || charColor?.primary
        ? {
            ...castingConfig,
            theme: {
              ...castingConfig.theme,
              accent: previewColor ?? charColor!.primary,
              secondary: charColor?.secondary ?? previewColor ?? charColor!.primary,
              core: "#ffffff",
              dim: `${previewColor ?? charColor!.primary}33`,
            },
          }
        : castingConfig;
    return (
      <NexusSign
        symbolName={name}
        anime={previewAnime ?? appearance.anime}
        className={`nexus-ability-symbol nexus-ability-symbol-casting ${className}`}
      >
        <svg
          viewBox="0 0 240 240"
          data-casting-emblem={castingConfig.id}
          data-ability-rank={resolvedRank}
          aria-label={castLabel}
          aria-hidden={!castLabel}
          className="h-full w-full"
        >
          <CastingSvgArtwork
            config={tintedCasting}
            state={resolvedRank && resolvedRank >= 4 ? "channeling" : "idle"}
            speed={1}
            staticMode={false}
            uid={id.replace(/:/g, "")}
          />
        </svg>
      </NexusSign>
    );
  }
  if (domainConfig) {
    const domLabel = rankMeta
      ? `${label ?? def.label} (${rankMeta.label})`
      : label
        ? label
        : undefined;
    const tintedDomain =
      previewColor || charColor?.primary
        ? {
            ...domainConfig,
            palette: {
              ...domainConfig.palette,
              primary: previewColor ?? charColor!.primary,
              secondary: charColor?.secondary ?? previewColor ?? charColor!.primary,
              glow: previewColor ?? charColor!.primary,
              dim: `${previewColor ?? charColor!.primary}33`,
            },
          }
        : domainConfig;
    return (
      <NexusSign
        symbolName={name}
        anime={previewAnime ?? appearance.anime}
        className={`nexus-ability-symbol nexus-ability-symbol-domain ${className}`}
      >
        <svg
          viewBox="0 0 240 240"
          data-domain-emblem={domainConfig.id}
          data-ability-rank={resolvedRank}
          aria-label={domLabel}
          aria-hidden={!domLabel}
          className="h-full w-full"
        >
          <DomainSvgArtwork
            domain={tintedDomain}
            state={resolvedRank && resolvedRank >= 4 ? "charging" : "idle"}
            speed={1}
            staticMode={false}
            uid={id.replace(/:/g, "")}
          />
        </svg>
      </NexusSign>
    );
  }
  if (useRelic && relicSprite) {
    const relicLabel = rankMeta
      ? `${label ?? def.label} (${rankMeta.label})`
      : label
        ? label
        : undefined;
    return (
      <NexusSign
        symbolName={name}
        anime={previewAnime ?? appearance.anime}
        className={`nexus-ability-symbol nexus-ability-symbol-relic ${className}`}
      >
        <span
          className="relative inline-grid h-full w-full place-items-center"
          data-relic-match={relicSprite.id}
          data-ability-rank={resolvedRank}
          role={relicLabel ? "img" : undefined}
          aria-label={relicLabel}
        >
          <RelicEmblem
            sprite={relicSprite}
            className="h-full w-full"
            phaseDelay={sweepDelay}
            accentColor={previewColor ?? charColor?.primary ?? appearance.color}
            secondaryColor={charColor?.secondary}
          />
          {resolvedRank && rankMeta && (
            <svg
              viewBox="0 0 100 100"
              aria-hidden="true"
              data-nexus-rank-arc={resolvedRank}
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              {ABILITY_RANKS.map((n, idx) => {
                const deg = 54 + idx * 18;
                const rad = (deg * Math.PI) / 180;
                const cx = 50 + Math.cos(rad) * 47;
                const cy = 50 + Math.sin(rad) * 47;
                const filled = n <= resolvedRank;
                return (
                  <circle
                    key={n}
                    cx={cx}
                    cy={cy}
                    r={filled ? "3.2" : "1.9"}
                    fill={filled ? rankMeta.ringColor : "#0f172a"}
                    fillOpacity={filled ? 1 : 0.7}
                    stroke={filled ? "#ffffff" : rankMeta.ringColor}
                    strokeOpacity={filled ? 0.85 : 0.45}
                    strokeWidth="0.9"
                  />
                );
              })}
            </svg>
          )}
        </span>
      </NexusSign>
    );
  }
  // Arts that rotate or sway (see styles.css) carry a square tile whose corners
  // would swing outside the round emblem, so they also get a circular clip.
  const turningArt = ["wind", "aether", "water", "spirit"].includes(art);
  const rankHaloRadius =
    rankMeta && rankMeta.glowRadiusPx > 0
      ? // Stays inside the 100-unit viewBox so the rank-4/5 round clip never cuts it.
        Math.min(50, 44 + rankMeta.glowRadiusPx * 0.34)
      : 0;

  return (
    <NexusSign
      symbolName={name}
      anime={previewAnime ?? appearance.anime}
      className={`nexus-ability-symbol ${className}`}
    >
      <svg
        viewBox="0 0 100 100"
        data-ability-art={art}
        data-ability-rank={resolvedRank}
        data-emblem-rank-stage={emblemStage || undefined}
        aria-label={
          rankMeta ? `${label ?? def.label} (${rankMeta.label})` : label ? label : undefined
        }
        className="h-full w-full"
        aria-hidden={!rankMeta && !label}
      >
        <defs>
          <clipPath id={id}>
            <circle cx="50" cy="50" r="43" />
          </clipPath>
          <clipPath id={`${id}-tile`}>
            <rect x="6" y="6" width="88" height="88" />
          </clipPath>
          <clipPath id={`${id}-turn`}>
            <circle cx="50" cy="50" r="44" />
          </clipPath>
          <radialGradient id={`${id}-halo`}>
            <stop offset="0.35" className="nexus-emblem-halo-stop" stopOpacity="0.55" />
            <stop offset="1" className="nexus-emblem-halo-stop" stopOpacity="0" />
          </radialGradient>
          {rankHaloRadius > 0 && rankMeta && (
            <radialGradient id={`${id}-rank-halo`}>
              <stop offset="0.72" stopColor={rankMeta.ringColor} stopOpacity="0" />
              <stop offset="0.86" stopColor={rankMeta.ringColor} stopOpacity="0.5" />
              <stop offset="1" stopColor={rankMeta.ringColor} stopOpacity="0" />
            </radialGradient>
          )}
          <linearGradient id={`${id}-sweep`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <filter id={`${id}-tint`} colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values={color ? tintMatrix(color) : "1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0"}
            />
          </filter>
        </defs>
        {rankHaloRadius > 0 && (
          <circle
            className="nexus-emblem-rank-halo"
            cx="50"
            cy="50"
            r={rankHaloRadius}
            fill={`url(#${id}-rank-halo)`}
          />
        )}
        <circle className="nexus-emblem-halo" cx="50" cy="50" r="50" fill={`url(#${id}-halo)`} />
        <g
          filter={!useBespokeVector && color ? `url(#${id}-tint)` : undefined}
          clipPath={turningArt ? `url(#${id}-turn)` : undefined}
        >
          <g clipPath={`url(#${id}-tile)`} className="nexus-emblem-art">
            {useBespokeVector && resolvedCustom ? (
              <>
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill={color || catalogDefaultColor || "#93B6FF"}
                  fillOpacity="0.16"
                  stroke={color || catalogDefaultColor || "#93B6FF"}
                  strokeOpacity="0.55"
                  strokeWidth="1.6"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="33"
                  fill="none"
                  stroke={color || catalogDefaultColor || "#93B6FF"}
                  strokeOpacity="0.28"
                  strokeWidth="0.9"
                  strokeDasharray="3 3"
                />
                <svg
                  x="17"
                  y="17"
                  width="66"
                  height="66"
                  viewBox="0 0 32 32"
                  style={{ color: color || catalogDefaultColor || "#E2E8F0" }}
                >
                  <AbilityCustomEmblem kind={resolvedCustom} className="h-full w-full" />
                </svg>
              </>
            ) : special ? (
              <image href={special} x="6" y="6" width="88" height="88" />
            ) : (
              <image
                href={atlas}
                x={6 - (x * 88) / 384}
                y={6 - (y * 88) / 384}
                width="352"
                height="352"
              />
            )}
          </g>
        </g>
        <g clipPath={`url(#${id})`} className="nexus-emblem-cel">
          <path
            className="nexus-emblem-current"
            d="M25 68 Q40 50 48 23 Q53 47 68 40 Q60 61 75 75 Q54 64 48 83 Q35 63 25 68Z"
          />
          <circle className="nexus-emblem-particle" cx="37" cy="57" r="1.6" />
          <circle className="nexus-emblem-particle" cx="63" cy="69" r="1.2" />
        </g>
        <g clipPath={`url(#${id})`} className="nexus-emblem-sweep-clip">
          {/* Rests off-emblem, so a disabled animation leaves no frozen band. */}
          <rect
            className="nexus-emblem-sweep"
            x="-46"
            y="-10"
            width="26"
            height="120"
            fill={`url(#${id}-sweep)`}
            style={{ animationDelay: sweepDelay }}
          />
        </g>
        <path
          className="nexus-emblem-glint"
          opacity={emblemStage === 1 ? 0.35 : emblemStage >= 4 ? 1 : 0.7}
          d="M50 8 L52 15 L59 17 L52 19 L50 26 L48 19 L41 17 L48 15Z"
        />
        {resolvedRank && rankMeta && (
          <g data-emblem-rank-stage={resolvedRank} aria-hidden="true">
            {/* Rank 2+: Inner dashed harmonic ring */}
            {resolvedRank >= 2 && (
              <circle
                cx="50"
                cy="50"
                r="41.5"
                fill="none"
                stroke={rankMeta.ringColor}
                strokeOpacity={0.35 + resolvedRank * 0.1}
                strokeWidth={resolvedRank >= 4 ? "1.3" : "0.9"}
                strokeDasharray={resolvedRank >= 3 ? "5 3" : "3 4"}
              />
            )}
            {/* Rank 3+: 4 cardinal geometric diamond ticks */}
            {resolvedRank >= 3 &&
              [0, 90, 180, 270].map((deg) => (
                <polygon
                  key={deg}
                  points="50,1 52.8,5 50,9 47.2,5"
                  fill={rankMeta.ringColor}
                  stroke="#ffffff"
                  strokeWidth="0.4"
                  transform={`rotate(${deg} 50 50)`}
                />
              ))}
            {/* Rank 4+: Master octagonal inner bezel + 8 radial flare rays */}
            {resolvedRank >= 4 && (
              <>
                <circle
                  cx="50"
                  cy="50"
                  r="43.5"
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity="0.35"
                  strokeWidth="0.8"
                />
                {[45, 135, 225, 315].map((deg) => (
                  <line
                    key={deg}
                    x1="50"
                    y1="3"
                    x2="50"
                    y2="10"
                    stroke={rankMeta.ringColor}
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    transform={`rotate(${deg} 50 50)`}
                  />
                ))}
              </>
            )}
            {/* Rank 5 (Apex): Sovereign crown crest + diagonal star nodes */}
            {resolvedRank >= 5 && (
              <>
                <path
                  d="M40 9 L44 2 L50 6.5 L56 2 L60 9 Z"
                  fill={rankMeta.ringColor}
                  stroke="#ffffff"
                  strokeWidth="0.7"
                  strokeLinejoin="round"
                />
                {[45, 135, 225, 315].map((deg) => (
                  <polygon
                    key={`apex-${deg}`}
                    points="50,2 52.2,5 50,8 47.8,5"
                    fill="#ffffff"
                    transform={`rotate(${deg} 50 50)`}
                  />
                ))}
              </>
            )}
          </g>
        )}
        {resolvedRank && rankMeta && (
          <g data-nexus-rank-arc={resolvedRank}>
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke={rankMeta.ringColor}
              strokeOpacity={0.35 + resolvedRank * 0.12}
              strokeWidth={resolvedRank >= 4 ? "2.4" : resolvedRank >= 2 ? "1.8" : "1.2"}
            />
            {ABILITY_RANKS.map((n, idx) => {
              const deg = 54 + idx * 18;
              const rad = (deg * Math.PI) / 180;
              const cx = 50 + Math.cos(rad) * 46;
              const cy = 50 + Math.sin(rad) * 46;
              const filled = n <= resolvedRank;
              return (
                <circle
                  key={n}
                  cx={cx}
                  cy={cy}
                  r={filled ? "3.4" : "2.1"}
                  fill={filled ? rankMeta.ringColor : "#0f172a"}
                  fillOpacity={filled ? 1 : 0.7}
                  stroke={filled ? "#ffffff" : rankMeta.ringColor}
                  strokeOpacity={filled ? 0.85 : 0.45}
                  strokeWidth="0.9"
                />
              );
            })}
          </g>
        )}
      </svg>
    </NexusSign>
  );
}
