import { describe, expect, it } from "vitest";
import {
  CASTING_EMBLEMS,
  CASTING_EMBLEM_IDS,
  getCastingEmblem,
  isCastingEmblemId,
  serializeCastingConfig,
} from "@/data/castingEmblems";
import { EMBLEM_CATALOG, EMBLEM_CATEGORIES } from "@/lib/emblem-catalog";
import { resolveCustomAbilityEmblem } from "@/lib/ability-emblem-resolver";

describe("Magic Casting Emblems", () => {
  it("contains all 8 gothic/occult and 9 elemental/arcane casting emblems (17 total)", () => {
    expect(CASTING_EMBLEMS).toHaveLength(17);
    expect(CASTING_EMBLEM_IDS).toHaveLength(17);

    const gothic = CASTING_EMBLEMS.filter((c) => c.collection === "gothic-occult");
    const elemental = CASTING_EMBLEMS.filter((c) => c.collection === "elemental-arcane");
    expect(gothic).toHaveLength(8);
    expect(elemental).toHaveLength(9);

    for (const id of CASTING_EMBLEM_IDS) {
      expect(isCastingEmblemId(id)).toBe(true);
      expect(getCastingEmblem(id)?.codexMot).toMatch(/^cst/);
    }
  });

  it("registers all 17 emblems in EMBLEM_CATALOG under both casting categories", () => {
    expect(EMBLEM_CATEGORIES).toContain("Magic Casting · Gothic & Occult");
    expect(EMBLEM_CATEGORIES).toContain("Magic Casting · Elemental & Arcane");

    const catalogEntries = EMBLEM_CATALOG.filter(
      (e) =>
        e.category === "Magic Casting · Gothic & Occult" ||
        e.category === "Magic Casting · Elemental & Arcane",
    );
    expect(catalogEntries).toHaveLength(17);

    for (const cfg of CASTING_EMBLEMS) {
      const entry = catalogEntries.find((e) => e.id === cfg.id);
      expect(entry).toBeDefined();
      expect(entry?.codexMot).toBe(cfg.codexMot);
    }
  });

  it("replaces matching existing SCU ability emblems accurately", () => {
    expect(resolveCustomAbilityEmblem("Omen Sight")).toBe("crimson_eye_ritual");
    expect(resolveCustomAbilityEmblem("Paleborne Nightmare Dominion")).toBe(
      "monochrome_eldritch_star",
    );
    expect(resolveCustomAbilityEmblem("Rune Magic")).toBe("magenta_hexagram_seal");
    expect(resolveCustomAbilityEmblem("Dark Magic")).toBe("violet_pentagram_matrix");
    expect(resolveCustomAbilityEmblem("Ancient Art")).toBe("white_alchemical_clockwork");
    expect(resolveCustomAbilityEmblem("Draconic Flame")).toBe("scarlet_dragon_crest");
    expect(resolveCustomAbilityEmblem("Demonic Hemokinesis")).toBe("crimson_dual_ring_hexagram");
    expect(resolveCustomAbilityEmblem("Blood Art")).toBe("blood_pentagram_seal");
    expect(resolveCustomAbilityEmblem("Bloodbinding")).toBe("blood_pentagram_seal");
    expect(resolveCustomAbilityEmblem("Oneirokinesis")).toBe("cyan_sun_crescent");
    expect(resolveCustomAbilityEmblem("Chaos Magic")).toBe("green_chaos_arrows");
    expect(resolveCustomAbilityEmblem("Authority")).toBe("gold_celtic_knot");
    expect(resolveCustomAbilityEmblem("Qahr al-Wujud")).toBe("authority-crown");
    expect(resolveCustomAbilityEmblem("Red Flame Magic")).toBe("solar_orange_triangle");
    expect(resolveCustomAbilityEmblem("Arcane Magic")).toBe("amethyst_circuit_mandala");
    expect(resolveCustomAbilityEmblem("Healing")).toBe("emerald_crescent_hexagram");
    expect(resolveCustomAbilityEmblem("Psychological Manipulation")).toBe("rose_web_matrix");
    expect(resolveCustomAbilityEmblem("Aldercrest Arcane Discipline")).toBe("aqua_honeycomb_seal");
    expect(resolveCustomAbilityEmblem("Chaos & Order")).toBe("indigo_yinyang_lattice");
  });

  it("serializes all 17 casting configs as valid JSON with unified theme tokens", () => {
    for (const cfg of CASTING_EMBLEMS) {
      const parsed = JSON.parse(serializeCastingConfig(cfg)) as {
        id: string;
        theme: { accent: string; secondary: string; auraGradient: string; particleType: string };
      };
      expect(parsed.id).toBe(cfg.id);
      expect(parsed.theme.accent).toMatch(/^#/);
      expect(parsed.theme.secondary).toMatch(/^#/);
      expect(parsed.theme.auraGradient).toContain("radial-gradient");
      expect(parsed.theme.particleType.length).toBeGreaterThan(0);
    }
  });
});
