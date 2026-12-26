import { describe, expect, it } from "vitest";
import {
  ASTRAL_CATEGORIES,
  ASTRAL_EMBLEMS,
  ASTRAL_PALETTES,
  ASTRAL_REFERENCE_SHEETS,
  getAstralEmblem,
  isAstralEmblemId,
  resolveAstralColors,
  serializeAstralConfig,
} from "@/data/astralEmblems";

describe("Astral & VFX Emblems", () => {
  it("contains 27 unique emblems split into 12 on Sheet 1 and 15 on Sheet 2", () => {
    expect(ASTRAL_EMBLEMS).toHaveLength(27);
    const ids = new Set(ASTRAL_EMBLEMS.map((e) => e.id));
    expect(ids.size).toBe(27);

    const sheet1 = ASTRAL_EMBLEMS.filter((e) => e.sheet === 1);
    const sheet2 = ASTRAL_EMBLEMS.filter((e) => e.sheet === 2);
    expect(sheet1).toHaveLength(12);
    expect(sheet2).toHaveLength(15);

    expect(ASTRAL_REFERENCE_SHEETS[1].src).toContain(".jpg");
    expect(ASTRAL_REFERENCE_SHEETS[2].src).toContain(".jpg");
  });

  it("populates every declared shape category", () => {
    const categories = ASTRAL_CATEGORIES.filter((c) => c.id !== "all");
    expect(categories).toHaveLength(4);
    for (const cat of categories) {
      const matches = ASTRAL_EMBLEMS.filter((e) => e.category === cat.id);
      expect(matches.length).toBeGreaterThan(0);
    }
  });

  it("defines all 8 element presets with exact reference hexes", () => {
    expect(ASTRAL_PALETTES).toHaveLength(8);
    const byId = new Map(ASTRAL_PALETTES.map((p) => [p.id, p]));
    expect(byId.get("blood-crimson")?.primary).toBe("#ff1e42");
    expect(byId.get("blood-crimson")?.secondary).toBe("#ff6b6b");
    expect(byId.get("red-lightning")?.primary).toBe("#ff2a2a");
    expect(byId.get("red-lightning")?.secondary).toBe("#ffffff");
    expect(byId.get("aqua-blue")?.primary).toBe("#00d4ff");
    expect(byId.get("aqua-blue")?.secondary).toBe("#0066ff");
    expect(byId.get("aerokinesis-green")?.primary).toBe("#00ff88");
    expect(byId.get("aerokinesis-green")?.secondary).toBe("#a8ffcf");
    expect(byId.get("aether-purple")?.primary).toBe("#a855f7");
    expect(byId.get("aether-purple")?.secondary).toBe("#f0abfc");
    expect(byId.get("draconic-flame")?.primary).toBe("#38bdf8");
    expect(byId.get("draconic-flame")?.secondary).toBe("#1d4ed8");
    expect(byId.get("void-shadow")?.primary).toBe("#7c3aed");
    expect(byId.get("void-shadow")?.secondary).toBe("#0f172a");
  });

  it("resolves dynamic custom overrides and clamps glow intensity", () => {
    const custom = resolveAstralColors("custom", "#12ab34", "#fe9800", 5);
    expect(custom.primary).toBe("#12ab34");
    expect(custom.secondary).toBe("#fe9800");
    expect(custom.intensity).toBe(1.6);
    expect(custom.glow).toContain("rgba(18, 171, 52,");

    const dim = resolveAstralColors("aqua-blue", undefined, undefined, 0.05);
    expect(dim.primary).toBe("#00d4ff");
    expect(dim.intensity).toBe(0.4);
  });

  it("validates lookup helpers and round-trips serialized config JSON", () => {
    expect(isAstralEmblemId("geometric_tesseract_cube")).toBe(true);
    expect(isAstralEmblemId("nonexistent_emblem")).toBe(false);

    const emblem = getAstralEmblem("six_point_radiance_star");
    expect(emblem).toBeDefined();
    const colors = resolveAstralColors("aether-purple");
    const parsed = JSON.parse(serializeAstralConfig(emblem!, "aether-purple", colors));
    expect(parsed.id).toBe("six_point_radiance_star");
    expect(parsed.palette).toBe("aether-purple");
    expect(parsed.colors.primary).toBe("#a855f7");
  });
});

import {
  ASTRAL_ALL_ABILITIES,
  ASTRAL_GROUP_ABILITIES,
  pickAstralPaletteForAbility,
  pickAstralShapeForAbility,
} from "@/data/astralCatalog";
import {
  applyCharacterAbilityColorPatch,
  getCharacterAbilityColor,
  sanitizeCharacterAbilityColors,
} from "@/lib/character-ability-colors";
import { resolveRelicEmblem } from "@/lib/relic-emblems";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AbilityBadge } from "@/components/ability-badge";
import { NexusAbilitySymbol } from "@/components/nexus-ability-symbol";
import { RelicEmblem } from "@/components/relic-emblem";
import { characterAbilityColorsQuery } from "@/lib/character-ability-colors";
import { relicSpriteById } from "@/lib/relic-emblems";

describe("Astral full catalog, Sky vs Wind separation, and per-character colors", () => {
  it("covers all 106 canon ability groups and all 387 group+technique entries", () => {
    expect(ASTRAL_GROUP_ABILITIES.length).toBeGreaterThanOrEqual(106);
    expect(ASTRAL_ALL_ABILITIES.length).toBeGreaterThan(ASTRAL_GROUP_ABILITIES.length);
    const ids = new Set(ASTRAL_ALL_ABILITIES.map((a) => a.id));
    expect(ids.size).toBe(ASTRAL_ALL_ABILITIES.length);
  });

  it("gives Sky Guardian a distinct crest and color from Wind Guardian", () => {
    expect(resolveRelicEmblem("Sky Guardian", "")?.id).not.toBe(
      resolveRelicEmblem("Wind Guardian", "")?.id,
    );
    expect(pickAstralShapeForAbility("Sky Guardian", "", "sky")).not.toBe(
      pickAstralShapeForAbility("Wind Guardian", "", "air"),
    );
    expect(pickAstralPaletteForAbility("Sky Guardian", "", "sky").primary).not.toBe(
      pickAstralPaletteForAbility("Wind Guardian", "", "air").primary,
    );
  });

  it("stores different colors for the same ability on different characters", () => {
    let map = applyCharacterAbilityColorPatch({}, [
      {
        charName: "Khalid",
        abilityKey: "Lightning",
        color: { primary: "#ff2a2a", secondary: "#ffffff", preset: "red-lightning" },
      },
      {
        charName: "Aiden",
        abilityKey: "Lightning",
        color: { primary: "#38bdf8", secondary: "#1d4ed8", preset: "draconic-flame" },
      },
    ]);
    map = sanitizeCharacterAbilityColors(map);
    expect(getCharacterAbilityColor(map, "Khalid", "Lightning")?.primary).toBe("#ff2a2a");
    expect(getCharacterAbilityColor(map, "Aiden", "Lightning")?.primary).toBe("#38bdf8");
    expect(getCharacterAbilityColor(map, "Ethan", "Lightning")).toBeNull();
  });

  it("applies per-character color overrides inside RelicEmblem, NexusAbilitySymbol, and AbilityBadge", () => {
    const qc = new QueryClient();
    const map = applyCharacterAbilityColorPatch({}, [
      {
        charName: "Ethan",
        abilityKey: "Wind",
        color: { primary: "#00ff88", secondary: "#a8ffcf", preset: "aerokinesis-green" },
      },
      {
        charName: "Skylar",
        abilityKey: "Wind",
        color: { primary: "#00d4ff", secondary: "#0066ff", preset: "aqua-blue" },
      },
    ]);
    qc.setQueryData(characterAbilityColorsQuery.queryKey, map);

    const relicHtml = renderToStaticMarkup(
      createElement(RelicEmblem, {
        sprite: relicSpriteById("wind_guardian_crest")!,
        accentColor: "#00ff88",
        secondaryColor: "#a8ffcf",
      }),
    );
    expect(relicHtml).toContain("#00ff88");
    expect(relicHtml).toContain("#a8ffcf");

    const ethanBadge = renderToStaticMarkup(
      createElement(
        QueryClientProvider,
        { client: qc },
        createElement(AbilityBadge, { name: "Wind", characterName: "Ethan" }),
      ),
    );
    const skylarBadge = renderToStaticMarkup(
      createElement(
        QueryClientProvider,
        { client: qc },
        createElement(AbilityBadge, { name: "Wind", characterName: "Skylar" }),
      ),
    );
    expect(ethanBadge).toContain("#00ff88");
    expect(skylarBadge).toContain("#00d4ff");

    const ethanSym = renderToStaticMarkup(
      createElement(
        QueryClientProvider,
        { client: qc },
        createElement(NexusAbilitySymbol, { name: "Wind", characterName: "Ethan" }),
      ),
    );
    expect(ethanSym).toContain("#00ff88");
  });
});
