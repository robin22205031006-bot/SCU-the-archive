import { describe, expect, it } from "vitest";
import { codexCanon } from "@/lib/codex-canon";
import {
  buildStoryAbilitySuggestions,
  filterStoryAbilitySuggestions,
} from "@/lib/story-ability-suggestions";

describe("Codex canon story attachments", () => {
  it("attaches Issabela (Al-Ahd Combat Arts) and Alt David / Stitch (Covenant Mind Alteration)", () => {
    const alAhd = codexCanon.groups.find((g) => g.name === "Al-Ahd Combat Arts");
    expect(alAhd).toBeDefined();
    expect(alAhd?.branch).toBe("Blade Arts");
    expect(alAhd?.tier).toBe("Skills");
    expect(alAhd?.holders).toContain("Issabela");

    const covenant = codexCanon.groups.find((g) => g.name === "Covenant Mind Alteration");
    expect(covenant).toBeDefined();
    expect(covenant?.branch).toBe("Mind and Dream");
    expect(covenant?.tier).toBe("Laws");
    expect(covenant?.holders).toContain("Alt David");
    expect(covenant?.holders).toContain("Stitch");

    // Baseline timestamp must remain intact so fresh staff edits keep priority.
    expect(codexCanon.baselineAt).toBeTruthy();
  });
});

describe("buildStoryAbilitySuggestions", () => {
  it("surfaces grounded dossier and PDF clues, detects mapped vs alias, and lists empty canon groups", () => {
    const summary = buildStoryAbilitySuggestions();

    expect(summary.counts.total).toBeGreaterThan(40);
    expect(summary.dossierCount).toBeGreaterThanOrEqual(23);
    expect(summary.pdfCount).toBeGreaterThan(50);

    const issabelaDossier = summary.suggestions.find(
      (s) => s.character === "Issabela" && s.sourceKind === "dossier",
    );
    expect(issabelaDossier?.status).toBe("mapped");
    expect(issabelaDossier?.suggestedAbility).toBe("Al-Ahd Combat Arts");

    const stitchPdf = summary.suggestions.find(
      (s) => s.character === "Stitch" && s.source === "Alt david.pdf",
    );
    expect(stitchPdf?.status).toBe("mapped");
    expect(stitchPdf?.suggestedAbility).toBe("Covenant Mind Alteration");

    const altDavidPdf = summary.suggestions.find(
      (s) => s.character === "Alt David" && s.source === "Alt david.pdf",
    );
    expect(altDavidPdf?.status).toBe("mapped");
    expect(altDavidPdf?.suggestedAbility).toBe("Covenant Mind Alteration");

    const bunny = summary.suggestions.find((s) => s.character === "Bunny");
    expect(bunny?.isAlias).toBe(true);
    expect(bunny?.aliasOf).toBe("ethan");

    const emptyNames = summary.unattachedGroups.map((g) => g.name);
    expect(emptyNames).toEqual(
      expect.arrayContaining([
        "Tide",
        "Black Magic",
        "Fire Guardian",
        "Earth Guardian",
        "Lightning Guardian",
      ]),
    );
  });

  it("filters by query, status, and sector", () => {
    const summary = buildStoryAbilitySuggestions();
    const mappedOnly = filterStoryAbilitySuggestions(summary.suggestions, { status: "mapped" });
    expect(mappedOnly.every((s) => s.status === "mapped")).toBe(true);

    const skillSearch = filterStoryAbilitySuggestions(summary.suggestions, {
      query: "Al-Ahd",
      sector: "skill",
    });
    expect(skillSearch.some((s) => s.character === "Issabela")).toBe(true);
  });
});
