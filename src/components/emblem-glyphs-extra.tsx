import type { AbilityCustomEmblemKind } from "@/lib/ability-emblem-resolver";
import { DomainCompactGlyph } from "@/components/domains/domain-svg-layers";
import { CastingCompactGlyph } from "@/components/casting/casting-svg-layers";

/**
 * Bespoke geometric SVG crests (`viewBox="0 0 32 32"`, `currentColor` strokes/fills)
 * for all Beast species, Snake/Venom sub-types, Vampire & Vampire Hybrid variants,
 * future-ready canines/animals, missing story powers/skills/roles, and extra emblems.
 * Shared cleanly by Classic, Minimal, Manga, and Nexus's glowing vector shell.
 */
export function EmblemGlyphExtra({ kind }: { kind: AbilityCustomEmblemKind }) {
  switch (kind) {
    // ---- Beasts · Predators ----
    case "bestia-crown":
      return (
        <>
          <path d="M6 21 8 10l5 4 3-7 3 7 5-4 2 11Z" fill="currentColor" fillOpacity="0.16" />
          <circle cx="11" cy="24" r="1.6" fill="currentColor" stroke="none" />
          <circle cx="16" cy="26" r="1.8" fill="currentColor" stroke="none" />
          <circle cx="21" cy="24" r="1.6" fill="currentColor" stroke="none" />
        </>
      );
    case "wolf-howl":
      return (
        <>
          <path d="M9 26 7 15 9 6l5 6h4l5-6 2 9-2 11-7 3Z" fill="currentColor" fillOpacity="0.16" />
          <path d="M12 16l2 1M20 16l-2 1M16 19v5M13.5 22h5" />
          <circle cx="12.5" cy="14" r="1" fill="currentColor" stroke="none" />
          <circle cx="19.5" cy="14" r="1" fill="currentColor" stroke="none" />
        </>
      );
    case "tiger-stripe":
      return (
        <>
          <path
            d="M6 13c0-4 4-7 10-7s10 3 10 7c0 6-4 12-10 14-6-2-10-8-10-14Z"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <path d="M16 6v5M10 9l3 3M22 9l-3 3M8 16l4 1M24 16l-4 1M13 21h6" />
        </>
      );
    case "lion-mane":
      return (
        <>
          <path
            d="M16 3l3 4 5-1 1 5 4 3-3 4 1 5-5 1-3 4-3-4-5-1 1-5-3-4 4-3 1-5 5 1Z"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <circle cx="16" cy="16" r="5.5" />
          <path d="M14 15h1M17 15h1M16 17v2" />
        </>
      );
    case "hyena-jaw":
      return (
        <>
          <path
            d="M6 12c4-5 16-5 20 0l-3 12c-4 3-10 3-14 0Z"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <path d="M9 17l3 4 2-3 2 3 2-3 2 3 3-4" />
          <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="20" cy="12" r="1.2" fill="currentColor" stroke="none" />
        </>
      );
    case "panther-stalk":
      return (
        <>
          <path d="M6 15l4-7 6 3 6-3 4 7-4 10-6 2-6-2Z" fill="currentColor" fillOpacity="0.16" />
          <path d="M10 15l4 1M22 15l-4 1M13 21l3-2 3 2" />
        </>
      );
    case "bear-roar":
      return (
        <>
          <circle cx="9.5" cy="9" r="3" />
          <circle cx="22.5" cy="9" r="3" />
          <path
            d="M7 15c0-4 4-7 9-7s9 3 9 7c0 6-3 11-9 12-6-1-9-6-9-12Z"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <path d="M12 20c1.5-2 6.5-2 8 0M16 17v2" />
        </>
      );
    case "fox-kitsune":
      return (
        <>
          <path d="M6 6l6 5h8l6-5-2 12-8 9-8-9Z" fill="currentColor" fillOpacity="0.16" />
          <path d="M11 16l3 2M21 16l-3 2M16 21v4" />
        </>
      );

    // ---- Beasts · Dragons & Mythic ----
    case "draconic-flame":
      return (
        <>
          <path
            d="M16 3c3 5 9 8 9 15a9 9 0 1 1-18 0c0-4 2-7 4-9 0 2 1 3 2 3 0-4 1-6 3-9Z"
            fill="currentColor"
            fillOpacity="0.18"
          />
          <path d="M11 17l5-5 5 5-5 6Z" fill="currentColor" fillOpacity="0.3" />
        </>
      );
    case "phoenix-wing":
      return (
        <>
          <path
            d="M16 26c-2-5-8-9-12-16 5 1 9 4 12 9 3-5 7-8 12-9-4 7-10 11-12 16Z"
            fill="currentColor"
            fillOpacity="0.18"
          />
          <path d="M16 5l2.5 6L16 17l-2.5-6Z" fill="currentColor" fillOpacity="0.3" />
        </>
      );
    case "griffin-crest":
      return (
        <>
          <path
            d="M6 12l6-4 4 2 4-2 6 4-4 4 2 8-8 3-8-3 2-8Z"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <path d="M13 15l3 4 3-4" />
        </>
      );
    case "hydra-crest":
      return (
        <>
          <path
            d="M16 26V11M16 11l-3-5h6ZM9 22c-3-4-4-8-2-12l3 2M23 22c3-4 4-8 2-12l-3 2"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <path d="M11 26h10" />
        </>
      );
    case "leviathan-fin":
      return (
        <>
          <path
            d="M5 20c3-7 9-12 19-13-3 5-5 9-4 14 2 1 5 0 7-2-2 6-8 9-14 7-4-1-6-3-8-6Z"
            fill="currentColor"
            fillOpacity="0.18"
          />
          <path d="M12 16c2-2 5-3 7-3" />
        </>
      );

    // ---- Beasts · Snakes & Venoms ----
    case "cobra-hood":
      return (
        <>
          <path
            d="M16 5c6 0 11 5 10 11-1 4-4 6-6 7v4h-8v-4c-2-1-5-3-6-7C5 10 10 5 16 5Z"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <circle cx="12.5" cy="13" r="1.4" />
          <circle cx="19.5" cy="13" r="1.4" />
          <path d="M16 17v6M13 21h6" />
        </>
      );
    case "viper-strike":
      return (
        <>
          <path d="M7 9h18l-5 8-4 10-4-10Z" fill="currentColor" fillOpacity="0.16" />
          <path d="M12 12l1.5 5M20 12l-1.5 5M16 20v3" />
        </>
      );
    case "neurotoxin":
      return (
        <>
          <circle cx="16" cy="16" r="4" fill="currentColor" fillOpacity="0.22" />
          <path d="M16 4v8M16 20v8M5.6 10l6.9 4M19.5 18l6.9 4M26.4 10l-6.9 4M12.5 18l-6.9 4" />
          <circle cx="16" cy="4" r="1.6" fill="currentColor" stroke="none" />
          <circle cx="5.6" cy="22" r="1.6" fill="currentColor" stroke="none" />
          <circle cx="26.4" cy="22" r="1.6" fill="currentColor" stroke="none" />
        </>
      );
    case "cytotoxin":
      return (
        <>
          <path
            d="M16 5l4 4 6 1-2 6 3 5-6 2-2 5-6-2-6 1-1-6-4-4 5-4 1-6 6 2Z"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <circle cx="16" cy="16" r="3" />
          <path d="M13 13l6 6M19 13l-6 6" opacity="0.7" />
        </>
      );
    case "hemotoxin":
      return (
        <>
          <path
            d="M16 4c4 6 8 10 8 15a8 8 0 1 1-16 0c0-5 4-9 8-15Z"
            fill="currentColor"
            fillOpacity="0.18"
          />
          <path d="M12 17l3 5M20 17l-3 5M13 14h6" />
        </>
      );
    case "viper-sense":
      return (
        <>
          <path
            d="M4 16s5-8 12-8 12 8 12 8-5 8-12 8-12-8-12-8Z"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <path d="M16 9c1.8 4 1.8 10 0 14-1.8-4-1.8-10 0-14Z" fill="currentColor" />
          <path d="M16 3v3M16 26v3M6 7l2 2M26 7l-2 2" opacity="0.7" />
        </>
      );
    case "acid-drop":
      return (
        <>
          <path
            d="M16 4c3.5 5 7 8.5 7 13a7 7 0 1 1-14 0c0-4.5 3.5-8 7-13Z"
            fill="currentColor"
            fillOpacity="0.2"
          />
          <circle cx="14" cy="17" r="1.4" fill="currentColor" stroke="none" />
          <circle cx="18.5" cy="19.5" r="1" fill="currentColor" stroke="none" />
          <path d="M8 27h16" />
        </>
      );
    case "plague-mist":
      return (
        <>
          <path
            d="M7 19a4 4 0 0 1 1-7.8 6 6 0 0 1 11.4-2A5 5 0 0 1 25 14a4 4 0 0 1-1 7.8Z"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <circle cx="11" cy="25" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="16" cy="27" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="21" cy="25" r="1.5" fill="currentColor" stroke="none" />
        </>
      );
    case "venom-coil":
      return (
        <>
          <path d="M8 24c0-4 16-4 16-8s-16-4-16-8 6-3 12-3" />
          <polygon points="20,2 25,5 20,8" fill="currentColor" stroke="none" />
          <circle cx="8" cy="24" r="2" fill="currentColor" fillOpacity="0.3" />
        </>
      );
    case "spider-web":
      return (
        <>
          <circle cx="16" cy="16" r="11" opacity="0.65" />
          <circle cx="16" cy="16" r="6" opacity="0.65" />
          <path d="M16 5v22M5 16h22M8 8l16 16M24 8 8 24" />
          <circle cx="16" cy="16" r="2.2" fill="currentColor" stroke="none" />
        </>
      );
    case "scorpion-tail":
      return (
        <>
          <path
            d="M8 24c5 2 13 0 15-6s0-12-7-12c-2 0-3 1-3 3"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <polygon points="10,7 14,10 10,13" fill="currentColor" stroke="none" />
          <path d="M6 19l4 2M7 22l4 1" />
        </>
      );

    // ---- Beasts · Canines & Extra Animals ----
    case "dog-crest":
      return (
        <>
          <path d="M9 10l3-4 2 4h4l2-4 3 4 1 7-8 9-8-9Z" fill="currentColor" fillOpacity="0.16" />
          <circle cx="13" cy="15" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="19" cy="15" r="1.1" fill="currentColor" stroke="none" />
          <polygon points="14,19 18,19 16,22" fill="currentColor" stroke="none" />
        </>
      );
    case "hound-track":
      return (
        <>
          <path d="M6 14l5-6 10 2 5 6-5 3-3 7-5-3-7-2Z" fill="currentColor" fillOpacity="0.16" />
          <circle cx="17" cy="13" r="1.1" fill="currentColor" stroke="none" />
          <path d="M4 26h24" opacity="0.6" />
        </>
      );
    case "mastiff-guard":
      return (
        <>
          <path
            d="M6 10l4 3h12l4-3v10c0 5-5 8-10 8s-10-3-10-8Z"
            fill="currentColor"
            fillOpacity="0.18"
          />
          <path d="M10 18h12M16 14v9" />
          <circle cx="12" cy="15.5" r="1" fill="currentColor" stroke="none" />
          <circle cx="20" cy="15.5" r="1" fill="currentColor" stroke="none" />
        </>
      );
    case "jackal-crest":
      return (
        <>
          <path d="M10 4l4 8h4l4-8 1 13-7 11-7-11Z" fill="currentColor" fillOpacity="0.16" />
          <path d="M12 16l2 1M20 16l-2 1M16 20v4" />
        </>
      );
    case "eagle-wing":
      return (
        <>
          <path
            d="M4 12c5 0 9 3 12 7 3-4 7-7 12-7-2 5-6 9-12 11-6-2-10-6-12-11Z"
            fill="currentColor"
            fillOpacity="0.18"
          />
          <path d="M16 7l3 5-3 2-3-2Z" fill="currentColor" stroke="none" />
        </>
      );
    case "owl-gaze":
      return (
        <>
          <path d="M9 8l3 3h8l3-3 1 10-8 9-8-9Z" fill="currentColor" fillOpacity="0.14" />
          <circle cx="12.5" cy="16" r="2.6" />
          <circle cx="19.5" cy="16" r="2.6" />
          <path d="M15 20l1 2 1-2" />
        </>
      );
    case "raven-crest":
      return (
        <>
          <path
            d="M6 19c3-8 10-12 19-11l-4 4 4 2c-4 6-11 9-19 11l3-6Z"
            fill="currentColor"
            fillOpacity="0.18"
          />
          <circle cx="18" cy="12" r="1" fill="currentColor" stroke="none" />
        </>
      );
    case "bat-wing":
      return (
        <>
          <path
            d="M3 16c4-6 8-7 10-3 1-3 2-5 3-6 1 1 2 3 3 6 2-4 6-3 10 3-4 1-6 4-7 7-3-3-5-3-6-1-1-2-3-2-6 1-1-3-3-6-7-7Z"
            fill="currentColor"
            fillOpacity="0.2"
          />
        </>
      );
    case "shark-fin":
      return (
        <>
          <path d="M7 22c2-9 7-14 14-16-2 6-1 11 2 16Z" fill="currentColor" fillOpacity="0.2" />
          <path d="M4 24c4-2 8 2 12 0s8-2 12 0" />
        </>
      );
    case "whale-tide":
      return (
        <>
          <path
            d="M16 14v12M16 15c-5-6-10-4-11 1 3 1 8 1 11-1Zm0 0c5-6 10-4 11 1-3 1-8 1-11-1Z"
            fill="currentColor"
            fillOpacity="0.18"
          />
          <path d="M11 8c2-2 4-2 5 0 1-2 3-2 5 0" opacity="0.7" />
        </>
      );
    case "stag-antler":
      return (
        <>
          <path d="M16 27V15M12 18l4-3 4 3M16 15c-5-2-8-6-8-10M11 9l-3-1M16 15c5-2 8-6 8-10M21 9l3-1" />
          <circle cx="16" cy="21" r="2.2" fill="currentColor" fillOpacity="0.28" />
        </>
      );
    case "boar-tusk":
      return (
        <>
          <path d="M9 12h14l2 10-9 5-9-5Z" fill="currentColor" fillOpacity="0.15" />
          <path d="M9 21C5 20 4 16 5 12M23 21c4-1 5-5 4-9" />
          <circle cx="13" cy="17" r="1" fill="currentColor" stroke="none" />
          <circle cx="19" cy="17" r="1" fill="currentColor" stroke="none" />
        </>
      );
    case "ape-crest":
      return (
        <>
          <path
            d="M8 12c0-4 4-7 8-7s8 3 8 7l2 6c0 5-4 9-10 9S6 23 6 18Z"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <path d="M11 13h4M17 13h4M12 21h8" />
        </>
      );
    case "mantis-scythe":
      return (
        <>
          <path d="M16 6l-5 8 5 3 5-3Z" fill="currentColor" fillOpacity="0.18" />
          <path d="M16 17v10M11 14l-5 5 3 4M21 14l5 5-3 4" />
        </>
      );
    case "horse-crest":
      return (
        <>
          <path d="M11 26V15l2-9 5 4 6 3-3 5-4-1-1 9Z" fill="currentColor" fillOpacity="0.18" />
          <circle cx="17.5" cy="12" r="1" fill="currentColor" stroke="none" />
        </>
      );

    // ---- Vampire & Blood Curse ----
    case "vampire-fang":
      return (
        <>
          <path d="M6 10c4-4 16-4 20 0" />
          <path d="M10 11l2.2 14L14.5 11Z" fill="currentColor" fillOpacity="0.28" />
          <path d="M17.5 11l2.3 14L22 11Z" fill="currentColor" fillOpacity="0.28" />
          <circle cx="16" cy="24" r="1.4" fill="currentColor" stroke="none" />
        </>
      );
    case "vampire-hybrid":
      return (
        <>
          <path
            d="M16 4l10 6v10c0 4-5 7-10 8-5-1-10-4-10-8V10Z"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <path d="M11 11l1.8 11 1.7-11M17.5 11l1.7 11 1.8-11" />
          <path d="M6 18h20" opacity="0.55" />
          <circle cx="16" cy="7.5" r="1.3" fill="currentColor" stroke="none" />
        </>
      );
    case "vampiric-shift":
      return (
        <>
          <path
            d="M4 17c4-6 8-7 10-3l2-6 2 6c2-4 6-3 10 3-4 2-6 6-7 9-3-3-5-3-5-1 0-2-2-2-5 1-1-3-3-7-7-9Z"
            fill="currentColor"
            fillOpacity="0.18"
          />
          <path d="M14 14l1 5M18 14l-1 5" />
        </>
      );
    case "blood-resonance":
      return (
        <>
          <path
            d="M16 6c3 4.5 6 7.5 6 11a6 6 0 1 1-12 0c0-3.5 3-6.5 6-11Z"
            fill="currentColor"
            fillOpacity="0.22"
          />
          <path d="M6 12a11 11 0 0 0 0 10M26 12a11 11 0 0 1 0 10" />
        </>
      );
    case "sanguine-shift":
      return (
        <>
          <ellipse cx="16" cy="16" rx="11" ry="6" transform="rotate(-35 16 16)" opacity="0.65" />
          <path
            d="M16 5c3 4 5.5 6.5 5.5 10a5.5 5.5 0 1 1-11 0c0-3.5 2.5-6 5.5-10Z"
            fill="currentColor"
            fillOpacity="0.25"
          />
        </>
      );
    case "demonic-hemo":
      return (
        <>
          <path d="M8 5c-2 5 0 8 3 10M24 5c2 5 0 8-3 10" />
          <path
            d="M16 7c4 5 7 9 7 13a7 7 0 1 1-14 0c0-4 3-8 7-13Z"
            fill="currentColor"
            fillOpacity="0.22"
          />
          <path d="M16 14v9M12.5 19h7" />
        </>
      );
    case "paleborne-crown":
      return (
        <>
          <path
            d="M6 23 8 11l4.5 4L16 6l3.5 9L24 11l2 12Z"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <path d="M12 23l1.5 5M20 23l-1.5 5" />
        </>
      );
    case "azure-revenant":
      return (
        <>
          <path
            d="M16 4c6 0 10 5 10 11 0 6-3 11-10 13-7-2-10-7-10-13 0-6 4-11 10-11Z"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <path d="M10 14l4 1M22 14l-4 1M13 21l3-2 3 2" />
        </>
      );

    // ---- Story Powers, Skills & Roles ----
    case "mind-puppet":
      return (
        <>
          <path d="M6 7h20M10 7l2 11M16 7v11M22 7l-2 11" opacity="0.65" />
          <circle cx="16" cy="22" r="5" fill="currentColor" fillOpacity="0.2" />
          <circle cx="14.5" cy="21" r="0.9" fill="currentColor" stroke="none" />
          <circle cx="17.5" cy="21" r="0.9" fill="currentColor" stroke="none" />
        </>
      );
    case "dream-spiral":
      return (
        <>
          <path d="M21 6a9 9 0 1 0 5 13 7 7 0 0 1-5-13Z" fill="currentColor" fillOpacity="0.16" />
          <path d="M14 14a3 3 0 1 1 3 3c-2 0-4-1.5-4-4" />
        </>
      );
    case "atom-ring":
      return (
        <>
          <circle cx="16" cy="16" r="2.6" fill="currentColor" stroke="none" />
          <ellipse cx="16" cy="16" rx="12" ry="4.6" />
          <ellipse cx="16" cy="16" rx="12" ry="4.6" transform="rotate(60 16 16)" />
          <ellipse cx="16" cy="16" rx="12" ry="4.6" transform="rotate(-60 16 16)" />
        </>
      );
    case "curse-bind":
      return (
        <>
          <circle cx="16" cy="16" r="10.5" fill="currentColor" fillOpacity="0.12" />
          <path d="M8 8l16 16M24 8 8 24" />
          <rect x="12" y="12" width="8" height="8" transform="rotate(45 16 16)" />
        </>
      );
    case "spirit-flame":
      return (
        <>
          <path
            d="M16 4c4 6 7 9 7 15a7 7 0 1 1-14 0c0-6 3-9 7-15Z"
            fill="currentColor"
            fillOpacity="0.18"
          />
          <path
            d="M16 11c2 3 3.5 5 3.5 8a3.5 3.5 0 1 1-7 0c0-3 1.5-5 3.5-8Z"
            fill="currentColor"
            fillOpacity="0.3"
          />
          <circle cx="8" cy="10" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="24" cy="13" r="1" fill="currentColor" stroke="none" />
        </>
      );
    case "purify-halo":
      return (
        <>
          <ellipse cx="16" cy="10" rx="9" ry="3.5" />
          <path d="M16 14v13M10 21h12M12 24l4-4 4 4" fill="currentColor" fillOpacity="0.14" />
        </>
      );
    case "prism-shift":
      return (
        <>
          <polygon points="16,4 28,16 16,28 4,16" fill="currentColor" fillOpacity="0.16" />
          <polygon points="16,9 23,16 16,23 9,16" />
          <path d="M4 16h5M23 16h5M16 4v5M16 23v5" />
        </>
      );
    case "hyper-eye":
      return (
        <>
          <path d="M3 16s5-8 13-8 13 8 13 8-5 8-13 8-13-8-13-8Z" />
          <circle cx="16" cy="16" r="4" fill="currentColor" fillOpacity="0.24" />
          <path d="M16 2v4M16 26v4M5 6l3 3M27 6l-3 3M5 26l3-3M27 26l-3-3" opacity="0.7" />
        </>
      );
    case "reality-fracture":
      return (
        <>
          <circle cx="16" cy="16" r="11" fill="currentColor" fillOpacity="0.12" />
          <path d="M17 4l-4 8 6 3-5 6 4 7M13 12 6 14M19 15l7 2" />
        </>
      );
    case "role-captain":
      return (
        <>
          <polygon
            points="16,4 19,12 28,12 21,17 23,26 16,21 9,26 11,17 4,12 13,12"
            fill="currentColor"
            fillOpacity="0.2"
          />
          <path d="M11 28h10" />
        </>
      );
    case "role-director":
      return (
        <>
          <polygon
            points="16,4 27,10 27,22 16,28 5,22 5,10"
            fill="currentColor"
            fillOpacity="0.15"
          />
          <circle cx="16" cy="16" r="4" />
          <path d="M16 4v8M16 20v8" />
        </>
      );
    case "role-founder":
      return (
        <>
          <path
            d="M16 4 26 9v8c0 5-4 9-10 11C10 26 6 22 6 17V9Z"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <polygon
            points="16,9 18,14 23,14 19,17 20.5,22 16,19 11.5,22 13,17 9,14 14,14"
            fill="currentColor"
            stroke="none"
          />
        </>
      );
    case "role-lead":
      return (
        <>
          <path
            d="M16 3l3.5 9.5L29 16l-9.5 3.5L16 29l-3.5-9.5L3 16l9.5-3.5Z"
            fill="currentColor"
            fillOpacity="0.2"
          />
          <circle cx="16" cy="16" r="3" fill="currentColor" stroke="none" />
        </>
      );
    case "role-antagonist":
      return (
        <>
          <path d="M5 7l11 9L27 7M5 25l11-9 11 9" />
          <polygon points="16,4 21,16 16,28 11,16" fill="currentColor" fillOpacity="0.2" />
        </>
      );
    case "role-antivillain":
      return (
        <>
          <path d="M16 4 26 16 16 28 6 16Z" />
          <path d="M16 4v24" />
          <path d="M16 4 26 16 16 28Z" fill="currentColor" fillOpacity="0.28" stroke="none" />
        </>
      );

    // ---- Extra Future Emblems ----
    case "sun-sigil":
      return (
        <>
          <circle cx="16" cy="16" r="6" fill="currentColor" fillOpacity="0.22" />
          <path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M25.2 6.8l-2.8 2.8M9.6 22.4l-2.8 2.8" />
        </>
      );
    case "moon-sigil":
      return (
        <>
          <path
            d="M21 6a10.5 10.5 0 1 0 5 15 8.5 8.5 0 0 1-5-15Z"
            fill="currentColor"
            fillOpacity="0.2"
          />
          <path
            d="M23 6l1 2.5L26.5 9.5 24 10.5 23 13l-1-2.5L19.5 9.5 22 8.5Z"
            fill="currentColor"
            stroke="none"
          />
        </>
      );
    case "gravity-well":
      return (
        <>
          <circle cx="16" cy="16" r="3.5" fill="currentColor" stroke="none" />
          <circle cx="16" cy="16" r="7.5" strokeDasharray="3 2" />
          <path d="M5 16a11 11 0 0 1 11-11M27 16a11 11 0 0 1-11 11" />
        </>
      );
    case "star-forge":
      return (
        <>
          <path
            d="M16 4l2.5 8.5L27 15l-8.5 2.5L16 26l-2.5-8.5L5 15l8.5-2.5Z"
            fill="currentColor"
            fillOpacity="0.18"
          />
          <circle cx="8" cy="7" r="1.4" fill="currentColor" stroke="none" />
          <circle cx="25" cy="23" r="1.4" fill="currentColor" stroke="none" />
        </>
      );
    case "crystal-shard":
      return (
        <>
          <polygon points="16,3 25,13 16,29 7,13" fill="currentColor" fillOpacity="0.18" />
          <path d="M16 3v26M7 13h18M11.5 13 16 29l4.5-16" opacity="0.65" />
        </>
      );
    case "athletic-sprint":
      return (
        <>
          <circle cx="20" cy="7.5" r="2.5" fill="currentColor" stroke="none" />
          <path d="M9 14l6-2 4 4 5-1M15 12l-2 7 6 4-2 5M13 19l-6 5" />
          <path d="M4 11h5M3 16h4" opacity="0.65" />
        </>
      );
    case "valor-brave":
      return (
        <>
          <path
            d="M16 4 25 8v7c0 6.2-4 10.6-9 13-5-2.4-9-6.8-9-13V8Z"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <path
            d="M16 9.5l2 4.5 4.8.5-3.6 3.2 1 4.8L16 19.8l-4.2 2.7 1-4.8-3.6-3.2 4.8-.5Z"
            fill="currentColor"
            stroke="none"
          />
        </>
      );
    case "science-genius":
      return (
        <>
          <ellipse cx="16" cy="16" rx="12" ry="4.5" transform="rotate(-30 16 16)" />
          <ellipse cx="16" cy="16" rx="12" ry="4.5" transform="rotate(30 16 16)" />
          <ellipse cx="16" cy="16" rx="12" ry="4.5" transform="rotate(90 16 16)" />
          <circle cx="16" cy="16" r="2.6" fill="currentColor" stroke="none" />
        </>
      );
    case "brutal-impact":
      return (
        <>
          <polygon
            points="16,4 19,11 27,8 22,15 28,20 20,21 21,28 15,23 9,28 11,21 4,19 10,14 6,7 13,11"
            fill="currentColor"
            fillOpacity="0.2"
          />
          <circle cx="16" cy="16" r="2.8" fill="currentColor" stroke="none" />
        </>
      );
    case "strategist-chess":
      return (
        <>
          <path
            d="M10 26h12M12 22h8l-1-9 3-4-4-2-2 2-2-2-4 2 3 4Z"
            fill="currentColor"
            fillOpacity="0.18"
          />
          <circle cx="16" cy="6" r="1.8" fill="currentColor" stroke="none" />
        </>
      );
    case "charisma-crest":
      return (
        <>
          <path
            d="M16 5 18.8 11.2 26 12l-5.2 4.8L22.2 24 16 20.5 9.8 24l1.4-7.2L6 12l7.2-.8Z"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <path d="M5 6h3M24 6h3M16 2v2" opacity="0.7" />
        </>
      );
    case "cunning-mask":
      return (
        <>
          <path
            d="M6 12c3.5-3 7-3 10 0 3-3 6.5-3 10 0l-2 9c-3 4-5.5 5-8 5s-5-1-8-5Z"
            fill="currentColor"
            fillOpacity="0.18"
          />
          <path d="M10 16l3.5 1.5M22 16l-3.5 1.5M12 22c2 1.2 6 1.2 8 0" />
        </>
      );
    case "medic-cross":
      return (
        <>
          <rect
            x="13"
            y="5"
            width="6"
            height="22"
            rx="1.5"
            fill="currentColor"
            fillOpacity="0.22"
          />
          <rect
            x="5"
            y="13"
            width="22"
            height="6"
            rx="1.5"
            fill="currentColor"
            fillOpacity="0.22"
          />
        </>
      );
    case "hacker-node":
      return (
        <>
          <rect x="5" y="7" width="22" height="18" rx="3" fill="currentColor" fillOpacity="0.12" />
          <path d="M10 13l3.5 3L10 19M16 19h6" />
        </>
      );
    case "marksman-scope":
      return (
        <>
          <circle cx="16" cy="16" r="10" />
          <circle cx="16" cy="16" r="4.5" strokeDasharray="2 2" />
          <path d="M16 3v5M16 24v5M3 16h5M24 16h5" />
          <circle cx="16" cy="16" r="1.6" fill="currentColor" stroke="none" />
        </>
      );
    case "martial-yin":
      return (
        <>
          <circle cx="16" cy="16" r="11" />
          <path
            d="M16 5a5.5 5.5 0 0 1 0 11 5.5 5.5 0 0 0 0 11 11 11 0 0 0 0-22Z"
            fill="currentColor"
            fillOpacity="0.32"
          />
          <circle cx="16" cy="10.5" r="1.7" fill="currentColor" stroke="none" />
          <circle cx="16" cy="21.5" r="1.7" fill="none" />
        </>
      );
    case "survivor-pulse":
      return (
        <>
          <path d="M3 17h5l3-7 4 13 3-8 2 2h9" />
          <circle cx="16" cy="16" r="12" opacity="0.35" strokeDasharray="3 3" />
        </>
      );
    case "calm-lotus":
      return (
        <>
          <path d="M16 7c2.8 4 4 8 0 14-4-6-2.8-10 0-14Z" fill="currentColor" fillOpacity="0.22" />
          <path d="M16 21c-4.5-1-8.5-4.5-9.5-9 4.5 1 7.5 3.5 9.5 9ZM16 21c4.5-1 8.5-4.5 9.5-9-4.5 1-7.5 3.5-9.5 9Z" />
          <path d="M7 25h18" opacity="0.7" />
        </>
      );
    case "engineer-wrench":
      return (
        <>
          <path
            d="M21 6a5 5 0 0 0-5.8 6.4L7 20.6l4.4 4.4 8.2-8.2A5 5 0 0 0 26 11l-3 3-3-3Z"
            fill="currentColor"
            fillOpacity="0.18"
          />
        </>
      );
    case "role-leader":
      return (
        <>
          <path
            d="M5 23 7 10l5.5 5L16 7l3.5 8L25 10l2 13Z"
            fill="currentColor"
            fillOpacity="0.22"
          />
          <path d="M6 26h20" />
        </>
      );
    case "role-assassin":
      return (
        <>
          <path d="M16 4l4 10-4 14-4-14Z" fill="currentColor" fillOpacity="0.22" />
          <path d="M10 14h12M13 6l3 2 3-2" />
        </>
      );
    case "role-spy":
      return (
        <>
          <path
            d="M4 16s5-7 12-7 12 7 12 7-5 7-12 7-12-7-12-7Z"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <circle cx="16" cy="16" r="3.4" />
          <path d="M7 25 25 7" opacity="0.75" />
        </>
      );
    case "role-combat":
      return (
        <>
          <path d="M7 25 24 8M19 7h6v6M25 25 8 8M13 7H7v6" />
          <circle cx="16" cy="16" r="3" fill="currentColor" stroke="none" />
        </>
      );
    case "role-tactician":
      return (
        <>
          <path d="M5 7h22v18H5Z" fill="currentColor" fillOpacity="0.1" />
          <circle cx="10" cy="12" r="2" fill="currentColor" stroke="none" />
          <circle cx="22" cy="20" r="2" fill="currentColor" stroke="none" />
          <path d="M12 12h4l4 6M19 11l3 3-3 3" />
        </>
      );
    case "role-support":
      return (
        <>
          <path
            d="M16 5 25 9v7c0 5.8-4 9.5-9 11-5-1.5-9-5.2-9-11V9Z"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <path d="M16 11v9M11.5 15.5h9" />
        </>
      );
    case "omni-ergon-core":
      return (
        <>
          <circle cx="16" cy="16" r="11" strokeDasharray="3 2" />
          <polygon points="16,5 25,16 16,27 7,16" fill="currentColor" fillOpacity="0.18" />
          <circle cx="16" cy="16" r="3.4" fill="currentColor" stroke="none" />
        </>
      );
    case "energy-absorb":
      return (
        <>
          <circle cx="16" cy="16" r="4" fill="currentColor" fillOpacity="0.3" />
          <path d="M16 3v7M16 29v-7M3 16h7M29 16h-7" />
          <path d="M13 8l3 3 3-3M13 24l3-3 3 3M8 13l3 3-3 3M24 13l-3 3 3 3" />
        </>
      );
    case "energy-store":
      return (
        <>
          <rect x="8" y="6" width="16" height="20" rx="3" fill="currentColor" fillOpacity="0.14" />
          <path d="M12 22h8M12 17h8M12 12h8" />
          <path d="M13 6V4h6v2" />
        </>
      );
    case "energy-convert":
      return (
        <>
          <path d="M8 12a9 9 0 0 1 14-3M24 20a9 9 0 0 1-14 3" />
          <path d="M22 5v4h-4M10 27v-4h4" />
          <polygon points="16,12 19,16 16,20 13,16" fill="currentColor" stroke="none" />
        </>
      );
    case "energy-release":
      return (
        <>
          <circle cx="16" cy="16" r="4" fill="currentColor" stroke="none" />
          <path d="M16 3v5M16 24v5M3 16h5M24 16h5M7 7l3.5 3.5M21.5 21.5 25 25M25 7l-3.5 3.5M10.5 21.5 7 25" />
        </>
      );
    case "energy-transfer":
      return (
        <>
          <circle cx="7" cy="16" r="3.5" fill="currentColor" fillOpacity="0.24" />
          <circle cx="25" cy="16" r="3.5" fill="currentColor" fillOpacity="0.24" />
          <path d="M11 16h10M17 12l4 4-4 4" />
        </>
      );
    case "energy-recycle":
      return (
        <>
          <path
            d="M16 5l5 8h-10ZM26 23H16l5-8ZM6 23l5-8 5 8Z"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <circle cx="16" cy="18" r="2" fill="currentColor" stroke="none" />
        </>
      );
    case "softcore-plate":
      return (
        <>
          <path
            d="M16 4 26 9v8c0 5.5-4.5 9.5-10 11-5.5-1.5-10-5.5-10-11V9Z"
            fill="currentColor"
            fillOpacity="0.15"
          />
          <rect x="11" y="11" width="10" height="10" rx="2" strokeDasharray="2 1.5" />
        </>
      );
    case "null-core":
      return (
        <>
          <circle cx="16" cy="16" r="10.5" fill="currentColor" fillOpacity="0.12" />
          <circle cx="16" cy="16" r="5" />
          <path d="M6.5 25.5 25.5 6.5" />
        </>
      );
    case "scarlet-orb":
      return (
        <>
          <circle cx="16" cy="16" r="9.5" fill="currentColor" fillOpacity="0.24" />
          <path
            d="M16 10c3 3.5 4 5.8 4 7.5a4 4 0 0 1-8 0c0-1.7 1-4 4-7.5Z"
            fill="currentColor"
            stroke="none"
          />
        </>
      );
    case "mind-enhance":
      return (
        <>
          <circle cx="16" cy="17" r="7.5" fill="currentColor" fillOpacity="0.16" />
          <path d="M16 4v4M8 8l2.5 2.5M24 8l-2.5 2.5M12 17h8M16 13v8" />
        </>
      );
    case "conduit-pylon":
      return (
        <>
          <path d="M17 4l-7 12h6l-1 12 8-13h-6Z" fill="currentColor" fillOpacity="0.26" />
          <circle cx="16" cy="16" r="12" strokeDasharray="3 3" opacity="0.5" />
        </>
      );
    case "red-tempest":
      return (
        <>
          <path d="M5 10c5-4 17-4 22 0M7 16c4-3 14-3 18 0M10 22c3-2 9-2 12 0" />
          <path d="M18 4l-5 10h5l-3 13" />
        </>
      );
    case "smoke-shade":
      return (
        <>
          <path
            d="M7 22c0-4 3-6 6-6 1-4 5-6 9-4 3 1.5 4 4.5 3 7.5 1 1 1 2.5-.5 2.5Z"
            fill="currentColor"
            fillOpacity="0.22"
          />
          <path d="M10 26h12" opacity="0.65" />
        </>
      );
    case "warden-mote":
      return (
        <>
          <circle cx="16" cy="16" r="3" fill="currentColor" stroke="none" />
          <circle cx="8" cy="10" r="2" fill="currentColor" fillOpacity="0.7" stroke="none" />
          <circle cx="24" cy="11" r="1.8" fill="currentColor" fillOpacity="0.7" stroke="none" />
          <circle cx="11" cy="24" r="1.8" fill="currentColor" fillOpacity="0.7" stroke="none" />
          <circle cx="23" cy="23" r="2.2" fill="currentColor" fillOpacity="0.7" stroke="none" />
        </>
      );
    case "beast-communion":
      return (
        <>
          <circle cx="10" cy="11" r="2.2" fill="currentColor" stroke="none" />
          <circle cx="16" cy="8.5" r="2.2" fill="currentColor" stroke="none" />
          <circle cx="22" cy="11" r="2.2" fill="currentColor" stroke="none" />
          <path
            d="M11 20c0-3 2.2-5 5-5s5 2 5 5c0 2.8-2 4.5-5 4.5S11 22.8 11 20Z"
            fill="currentColor"
            fillOpacity="0.2"
          />
          <circle cx="16" cy="16" r="12" strokeDasharray="3 3" opacity="0.45" />
        </>
      );
    case "beast-conquest":
      return (
        <>
          <path d="M6 12l4 3 6-8 6 8 4-3-2 10H8Z" fill="currentColor" fillOpacity="0.22" />
          <path d="M10 25l3 2 3-2 3 2 3-2" />
        </>
      );
    case "spirit-kinship":
      return (
        <>
          <path
            d="M16 5c4 4 6 8 6 12a6 6 0 0 1-12 0c0-4 2-8 6-12Z"
            fill="currentColor"
            fillOpacity="0.2"
          />
          <circle cx="13.5" cy="16" r="1.3" fill="currentColor" stroke="none" />
          <circle cx="18.5" cy="16" r="1.3" fill="currentColor" stroke="none" />
          <path d="M10 26c3-1.5 9-1.5 12 0" opacity="0.65" />
        </>
      );
    case "corrosive-mist":
      return (
        <>
          <path
            d="M16 5c3.5 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2.5-6 6-11Z"
            fill="currentColor"
            fillOpacity="0.2"
          />
          <path d="M6 26h20M9 22h3M20 22h3" />
        </>
      );
    case "blight-spore":
      return (
        <>
          <circle cx="16" cy="16" r="5" fill="currentColor" fillOpacity="0.24" />
          <path d="M16 4v7M16 21v7M4 16h7M21 16h7M8 8l4 4M20 20l4 4M24 8l-4 4M12 20l-4 4" />
        </>
      );
    case "toxin-blood":
      return (
        <>
          <path
            d="M16 4c5 6 8 10 8 14a8 8 0 0 1-16 0c0-4 3-8 8-14Z"
            fill="currentColor"
            fillOpacity="0.2"
          />
          <path d="M12.5 18l7-7M19.5 18l-7-7" />
        </>
      );
    case "sword-master":
      return (
        <>
          <path d="M16 3l2.5 5v12h-5V8Z" fill="currentColor" fillOpacity="0.22" />
          <path d="M9 20h14M16 20v8M12 27h8" />
        </>
      );
    case "cyan_sigil":
    case "violet_lotus":
    case "dual_polarity_core":
    case "crimson_flame":
    case "arcane_aqua_seal":
    case "black_box_domain":
    case "aldercrest_eclipse_domain":
    case "binding_shrine_domain":
      return <DomainCompactGlyph id={kind} />;
    case "crimson_eye_ritual":
    case "monochrome_eldritch_star":
    case "magenta_hexagram_seal":
    case "violet_pentagram_matrix":
    case "white_alchemical_clockwork":
    case "scarlet_dragon_crest":
    case "crimson_dual_ring_hexagram":
    case "blood_pentagram_seal":
    case "cyan_sun_crescent":
    case "green_chaos_arrows":
    case "gold_celtic_knot":
    case "solar_orange_triangle":
    case "amethyst_circuit_mandala":
    case "emerald_crescent_hexagram":
    case "rose_web_matrix":
    case "aqua_honeycomb_seal":
    case "indigo_yinyang_lattice":
      return <CastingCompactGlyph id={kind} />;
    default:
      return null;
  }
}
