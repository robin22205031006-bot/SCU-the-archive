import { describe, expect, it } from "vitest";
import {
  clampDossierTheme,
  hexToRgb01,
  normalizeHex,
  resolveDossierTheme,
  SIGNATURE_DOSSIER_THEMES,
} from "@/lib/dossier-theme";
import { DOSSIER_PRESET_CATALOG } from "@/lib/dossier-presets";

describe("dossier-theme", () => {
  it("resolves signature themes for flagship heroes and villains", () => {
    const nytheris = resolveDossierTheme({ name: "Nytheris" });
    expect(nytheris.worldStyle).toBe("nature");
    expect(nytheris.motifStyle).toBe("vines");
    expect(nytheris.alignment).toBe("hero");

    const zayn = resolveDossierTheme({ name: "Zayn" });
    expect(zayn.worldStyle).toBe("lightning");
    expect(zayn.motifStyle).toBe("shards");

    const ethan = resolveDossierTheme({ name: "Ethan Thorne" });
    expect(ethan.alignment).toBe("hero");
    expect(ethan.worldStyle).toBe("wind");
    expect(ethan.primary).toBe(SIGNATURE_DOSSIER_THEMES["ethan thorne"].primary);

    const khalid = resolveDossierTheme({ name: "Khalid" });
    expect(khalid.alignment).toBe("villain");
    expect(khalid.motifStyle).toBe("embers");

    const nilanjona = resolveDossierTheme({ name: "Nilanjona" });
    expect(nilanjona.worldStyle).toBe("water");
    expect(nilanjona.secondaryWorld).toBe("ice");

    const weston = resolveDossierTheme({ name: "Weston Hale" });
    expect(weston.worldStyle).toBe("lightning");
    expect(weston.secondaryWorld).toBe("wind");

    const elizah = resolveDossierTheme({ name: "Elizah" });
    expect(elizah.worldStyle).toBe("blood");
    expect(elizah.secondaryWorld).toBe("wind");
  });

  it("maps ability-specific physics families and dual-power blends", () => {
    expect(resolveDossierTheme({ name: "Elizah" }).physics).toBe("blood");
    expect(resolveDossierTheme({ name: "Zayn" }).physics).toBe("lightning");
    expect(resolveDossierTheme({ name: "Alt Zayn" }).physics).toBe("red-lightning");
    expect(resolveDossierTheme({ name: "Ethan Thorne" }).physics).toBe("wind");
    expect(resolveDossierTheme({ name: "Alt Ethan" }).physics).toBe("green-wind-legendary");
    expect(resolveDossierTheme({ name: "Xinea" }).physics).toBe("aether");
    expect(resolveDossierTheme({ name: "Grace" }).physics).toBe("justice");
    expect(resolveDossierTheme({ name: "Nilanjona" }).physics).toBe("aqua");
    expect(resolveDossierTheme({ name: "Samuel Sterling" }).physics).toBe("martial");
    expect(resolveDossierTheme({ name: "Mara Duskmoor" }).physics).toBe("vampiric");
    expect(resolveDossierTheme({ name: "Azwar" }).physics).toBe("blue-flame");
    expect(resolveDossierTheme({ name: "Diablo" }).physics).toBe("draconic-flame");

    const valeria = resolveDossierTheme({ name: "Valeria" });
    expect(valeria.physics).toBe("assassin");
    expect(valeria.secondaryPhysics).toBe("katana");

    const damian = resolveDossierTheme({ name: "Damian" });
    expect(damian.physics).toBe("arcane");
    expect(damian.secondaryPhysics).toBe("dark-magic");

    const ids = new Set(DOSSIER_PRESET_CATALOG.map((p) => p.id));
    expect(ids.size).toBe(DOSSIER_PRESET_CATALOG.length);
    expect(ids.has("blood")).toBe(true);
    expect(ids.has("red-lightning")).toBe(true);
    expect(ids.has("green-wind-legendary")).toBe(true);
    expect(ids.has("order-chaos")).toBe(true);
    expect(ids.has("curse")).toBe(true);
  });

  it("derives deterministic custom themes for unlisted characters", () => {
    const a = resolveDossierTheme({ name: "Original Wanderer", element: "ice", group: "others" });
    const b = resolveDossierTheme({ name: "Original Wanderer", element: "ice", group: "others" });
    expect(a).toEqual(b);
    expect(a.motifStyle).toBe("shards");
    expect(a.alignment).toBe("hero");
    expect(a.physics).toBe("beast-divine-wolf");

    const v = resolveDossierTheme({
      name: "Unknown Warlord",
      role: "Main Antagonist",
      style: "umbra",
    });
    expect(v.alignment).toBe("villain");
    expect(v.primary).toBe("#7a2c4a");
  });

  it("normalizes, converts, and clamps unsafe token values", () => {
    expect(normalizeHex("#abc", "#000000")).toBe("#aabbcc");
    expect(normalizeHex("not-a-color", "#123456")).toBe("#123456");
    const [r, g, b] = hexToRgb01("#ff8000");
    expect(r).toBeCloseTo(1, 2);
    expect(g).toBeCloseTo(0.502, 2);
    expect(b).toBeCloseTo(0, 2);

    const clamped = clampDossierTheme({
      primary: "bad",
      secondary: "#fff",
      glow: "#0f0",
      ink: "#111",
      waveSpeed: 9,
      waveAmp: -2,
      motifStyle: "sigils",
      physics: "blood",
      alignment: "hero",
    });
    expect(clamped.waveSpeed).toBe(1.6);
    expect(clamped.waveAmp).toBe(0.25);
    expect(clamped.secondary).toBe("#ffffff");
    expect(clamped.physics).toBe("blood");
  });
});
