import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RelicEmblem } from "@/components/relic-emblem";
import {
  RELIC_SHEETS,
  RELIC_SPRITES,
  isMajorRelicMatch,
  relicCropStyle,
  relicSpriteById,
  resolveRelicEmblem,
} from "@/lib/relic-emblems";
import { RELIC_VECTOR_MAP } from "@/lib/relic-vectors";

describe("relic-emblems", () => {
  it("keeps every sprite anchored to a valid unaltered sheet with positive bounds", () => {
    const ids = new Set<string>();
    expect(RELIC_SPRITES.length).toBeGreaterThanOrEqual(90);

    for (const sprite of RELIC_SPRITES) {
      expect(ids.has(sprite.id), `duplicate sprite id: ${sprite.id}`).toBe(false);
      ids.add(sprite.id);

      const sheet = RELIC_SHEETS[sprite.sheet];
      expect(sheet, `missing sheet for ${sprite.id}`).toBeDefined();
      expect(sheet.src.startsWith("/assets/aistudio/")).toBe(true);
      expect(sprite.cx).toBeGreaterThan(0);
      expect(sprite.cy).toBeGreaterThan(0);
      expect(sprite.d).toBeGreaterThan(0);
      expect(sprite.glow).toMatch(/^#[0-9a-f]{6}$/i);

      // Verify Overwatch watermarked sheet is never referenced
      expect(sheet.src).not.toContain("89e5e6bbb3a8b9b710ec222100724c32");
    }
  });

  it("preserves exact source image aspect ratio in relicCropStyle", () => {
    const wind = relicSpriteById("wind_guardian_crest")!;
    const crop = relicCropStyle(wind);
    const wPct = parseFloat(crop.width);
    const hPct = parseFloat(crop.height);
    const sheet = RELIC_SHEETS.windHero;

    expect(crop.src).toBe(sheet.src);
    expect(wPct / hPct).toBeCloseTo(sheet.w / sheet.h, 2);
    expect(Number.isFinite(parseFloat(crop.left))).toBe(true);
    expect(Number.isFinite(parseFloat(crop.top))).toBe(true);
  });

  it("matches abilities by name and explanation across domains, magic, seals, and guardians", () => {
    expect(resolveRelicEmblem("Domain Expansion: Infinite Court")?.id).toBe("geo_magenta_grid");
    expect(resolveRelicEmblem("Hand Seal: Quiet Cast")?.id).toBe("hand_wind");
    expect(resolveRelicEmblem("Quiet Cast", "Activated through a single hand seal")?.id).toBe(
      "hand_wind",
    );
    expect(resolveRelicEmblem("Shadow Seal")?.id).toBe("magic_curse_violet");
    expect(resolveRelicEmblem("Shadow Step", "Moves through darkness")?.id).toBe("orb_dark");
    expect(resolveRelicEmblem("Athena's Judgement")?.id).toBe("gold_hex_halo");
    expect(resolveRelicEmblem("Aether Dominion")?.id).toBe("gold_metatron");
    expect(resolveRelicEmblem("Wind Guardian")?.id).toBe("wind_guardian_crest");
    expect(resolveRelicEmblem("Water Guardian")?.id).toBe("water_guardian_crest");
    expect(resolveRelicEmblem("Blood Curse Ritual")?.id).toBe("magic_blood_eye");
    expect(resolveRelicEmblem("Chrono Loop", "Slows time around the target")?.id).toBe(
      "st_hourglass",
    );
    expect(resolveRelicEmblem("Tesseract Prison", "Locks foes in spatial geometry")?.id).toBe(
      "st_tesseract",
    );
    expect(resolveRelicEmblem("Crimson Dragon", "Ancient wyrm totem")?.id).toBe("beast_dragon");
    expect(resolveRelicEmblem("Solar Flare", "Pure fire blast")?.id).toBe("orb_fire");
  });

  it("flags domain, magic, seal, spacetime, astral, and guardian matches for Nexus", () => {
    const domain = resolveRelicEmblem("Domain Expansion");
    expect(isMajorRelicMatch(domain, "Domain Expansion")).toBe(true);

    const magic = resolveRelicEmblem("Blood Curse");
    expect(isMajorRelicMatch(magic, "Blood Curse")).toBe(true);

    const chrono = resolveRelicEmblem("Chrono Loop");
    expect(isMajorRelicMatch(chrono, "Chrono Loop")).toBe(true);

    const fire = resolveRelicEmblem("Solar Flare", "Simple flame burst");
    expect(isMajorRelicMatch(fire, "Solar Flare", "Simple flame burst")).toBe(false);
  });

  it("maps every sprite ID to a crisp vector archetype and renders pure SVG with zero <img>", () => {
    for (const sprite of RELIC_SPRITES) {
      expect(RELIC_VECTOR_MAP[sprite.id], `missing vector mapping for ${sprite.id}`).toBeDefined();
    }

    const sampleIds = [
      "seal_balance_yinyang",
      "orb_ice",
      "magic_blood_eye",
      "gold_hex_halo",
      "orb_dark",
      "wind_guardian_crest",
      "water_guardian_crest",
    ];
    for (const id of sampleIds) {
      const sprite = relicSpriteById(id)!;
      const html = renderToStaticMarkup(createElement(RelicEmblem, { sprite }));
      expect(html).toContain("<svg");
      expect(html).toContain('viewBox="0 0 240 240"');
      expect(html).not.toContain("<img");
      expect(html).toContain(`data-relic-emblem="${id}"`);
    }

    const staticHtml = renderToStaticMarkup(
      createElement(RelicEmblem, { sprite: relicSpriteById("orb_ice")!, staticMode: true }),
    );
    expect(staticHtml).toContain('data-relic-anim="static"');
    expect(staticHtml).not.toContain("relic-spin-");
  });
});
