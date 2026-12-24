import { describe, expect, it } from "vitest";
import {
  isElizahBloodDossier,
  isXineaAetherDossier,
  resolveAetherPalette,
} from "@/components/dossier-ability-actions";
import { DOSSIER_PRESET_CATALOG } from "@/lib/dossier-presets";
import type { DossierTheme } from "@/lib/dossier-theme";

const baseAetherTheme: DossierTheme = {
  primary: "#6d4ad8",
  secondary: "#e5dbff",
  glow: "#a982ff",
  ink: "#090616",
  waveSpeed: 0.64,
  waveAmp: 0.74,
  motifStyle: "sigils",
  worldStyle: "astral",
  physics: "aether",
  alignment: "hero",
};

describe("dossier ability actions", () => {
  it("detects Elizah and blood-physics dossiers", () => {
    expect(isElizahBloodDossier("Elizah")).toBe(true);
    expect(isElizahBloodDossier("Elijah Vane")).toBe(true);
    expect(isElizahBloodDossier("Custom Blood Mage", "blood")).toBe(true);
    expect(isElizahBloodDossier("Zayn", "lightning")).toBe(false);
  });

  it("detects Xinea, Nyxia, and aether-physics dossiers", () => {
    expect(isXineaAetherDossier("Xinea")).toBe(true);
    expect(isXineaAetherDossier("Nyxia")).toBe(true);
    expect(isXineaAetherDossier("Custom Weaver", "aether")).toBe(true);
    expect(isXineaAetherDossier("Nytherie", "nature")).toBe(false);
  });

  it("morphs aether palette cleanly between true and chaos states", () => {
    const chaos = resolveAetherPalette(baseAetherTheme, "chaos");
    expect(chaos.alignment).toBe("villain");
    expect(chaos.primary).toBe("#8c1728");
    expect(chaos.glow).toBe("#ff3b5c");

    const backToTrue = resolveAetherPalette(chaos, "true");
    expect(backToTrue.alignment).toBe("hero");
    expect(backToTrue.primary).toBe("#6d4ad8");
    expect(backToTrue.glow).toBe("#a982ff");
  });

  it("includes ice, shadow, steel, blood, and aether presets with valid hex tokens", () => {
    const ids = new Set(DOSSIER_PRESET_CATALOG.map((p) => p.id));
    for (const required of ["ice", "shadow", "steel", "blood", "aether"]) {
      expect(ids.has(required as never)).toBe(true);
    }
    const hex = /^#[0-9a-f]{6}$/i;
    for (const preset of DOSSIER_PRESET_CATALOG) {
      expect(hex.test(preset.theme.primary)).toBe(true);
      expect(hex.test(preset.theme.secondary)).toBe(true);
      expect(hex.test(preset.theme.glow)).toBe(true);
      expect(hex.test(preset.theme.ink)).toBe(true);
    }
  });
});
