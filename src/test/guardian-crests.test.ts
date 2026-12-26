import { describe, expect, it } from "vitest";
import {
  GUARDIANS,
  GUARDIAN_IDS,
  getGuardianConfig,
  isGuardianId,
  serializeGuardianConfig,
} from "@/data/guardians";

describe("Elemental Guardian Crests", () => {
  it("defines all 7 apex elemental guardians with unique IDs", () => {
    expect(GUARDIANS).toHaveLength(7);
    expect(GUARDIAN_IDS).toEqual([
      "water",
      "nature",
      "fire",
      "wind",
      "earth",
      "lightning",
      "celestial",
    ]);
    const unique = new Set(GUARDIANS.map((g) => g.id));
    expect(unique.size).toBe(7);
  });

  it("includes both user reference assets on Water and Nature", () => {
    const water = getGuardianConfig("water");
    const nature = getGuardianConfig("nature");
    expect(water?.referenceAsset).toBe(
      "/assets/aistudio/998a24f7ada33358a56eae4dc60d35fe_4c88d694.jpg",
    );
    expect(nature?.referenceAsset).toBe(
      "/assets/aistudio/41bf9a94e14a7c7b4970dbb116eaae1e_365cf1c2.jpg",
    );
  });

  it("provides valid palettes, audio synth configs, and particle settings for every guardian", () => {
    for (const g of GUARDIANS) {
      expect(isGuardianId(g.id)).toBe(true);
      expect(g.palette.primary).toMatch(/^#/);
      expect(g.palette.secondary).toMatch(/^#/);
      expect(g.palette.beam).toMatch(/^#/);
      expect(g.particles.baseCount).toBeGreaterThan(20);
      expect(g.audio.baseFreq).toBeGreaterThan(40);
      expect(g.audio.harmonicFreq).toBeGreaterThan(g.audio.baseFreq);
    }
    expect(isGuardianId("unknown")).toBe(false);
  });

  it("serializes clean JSON configs for copy/export", () => {
    const parsed = JSON.parse(serializeGuardianConfig(GUARDIANS[0]));
    expect(parsed.id).toBe("water");
    expect(parsed.palette.beam).toBe(GUARDIANS[0].palette.beam);
    expect(parsed.audio.baseFreq).toBe(GUARDIANS[0].audio.baseFreq);
  });
});
