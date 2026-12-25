import { beforeEach, describe, expect, it } from "vitest";
import { annotateGlossaryTerms, searchGlossary } from "@/lib/scu-glossary";
import { findRelationshipPath } from "@/lib/relationship-path";
import { collectArchiveQuotes, filterArchiveQuotes } from "@/lib/quotes-index";
import {
  readCompletedArcs,
  suggestedShieldFromArcs,
  toggleArcCompleted,
} from "@/lib/arc-checklist";
import type { Entity } from "@/lib/entities";

function mkChar(id: string, name: string, story = ""): Entity {
  return {
    id,
    name,
    kind: "character",
    alias: null,
    role: null,
    category: null,
    status: "alive",
    description: "",
    image_url: null,
    theme_color: null,
    accent_glow: null,
    character_tier: null,
    abilities: [],
    stats: story ? { dossier: { all: { story } } } : {},
    locked_fields: [],
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  } as unknown as Entity;
}

describe("scu-glossary", () => {
  it("annotates inline lore terms and supports category search", () => {
    const segs = annotateGlossaryTerms("Her Aether resonates with the Nullborn order.");
    expect(segs.some((s) => s.term?.id === "aether")).toBe(true);
    expect(segs.some((s) => s.term?.id === "nullborn")).toBe(true);

    const relics = searchGlossary("", "relic");
    expect(relics.some((t) => t.id === "kara-yazgi")).toBe(true);
  });
});

describe("relationship-path", () => {
  it("finds shortest bond chain across persisted relations", () => {
    const a = mkChar("a", "Ethan");
    const b = mkChar("b", "Xinea");
    const c = mkChar("c", "Arashi");
    const path = findRelationshipPath(
      "a",
      "c",
      [a, b, c],
      [
        { source_id: "a", target_id: "b", label: "ally" },
        { source_id: "b", target_id: "c", label: "spared" },
      ],
    );
    expect(path.found).toBe(true);
    expect(path.degrees).toBe(2);
    expect(path.nodes.map((n) => n.name)).toEqual(["Ethan", "Xinea", "Arashi"]);
  });
});

describe("quotes-index", () => {
  it("extracts and filters quotes from dossier records", () => {
    const ethan = mkChar(
      "ethan",
      "Ethan",
      'Summary text.\n\nQuotes: "I will protect everyone here."; "Hold the line."',
    );
    const quotes = collectArchiveQuotes([ethan]);
    expect(quotes.length).toBeGreaterThanOrEqual(1);
    expect(filterArchiveQuotes(quotes, "protect").length).toBeGreaterThanOrEqual(1);
    expect(filterArchiveQuotes(quotes, "nonexistent-xyz")).toHaveLength(0);
  });
});

describe("arc-checklist", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("persists completed arcs and suggests matching reader shield preset", () => {
    expect(suggestedShieldFromArcs([])).toBe("pre-sentinels");
    const after1 = toggleArcCompleted("s1");
    expect(after1).toEqual(["s1"]);
    expect(readCompletedArcs()).toEqual(["s1"]);
    expect(suggestedShieldFromArcs(after1)).toBe("s1");

    const after2 = toggleArcCompleted("redline", after1);
    expect(suggestedShieldFromArcs(after2)).toBe("redline");

    const afterUncheck = toggleArcCompleted("redline", after2);
    expect(afterUncheck).toEqual(["s1"]);
  });
});
