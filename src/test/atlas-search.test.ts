import { describe, expect, it } from "vitest";
import { Sparkles } from "lucide-react";
import {
  buildLocationMatchTerms,
  findLinkedCharactersForLocation,
  findLinkedEventsForLocation,
  getLocationFactions,
  searchAtlasLocations,
} from "@/lib/atlas-search";
import {
  collectAvailableMotifs,
  filterAndSortFxAbilities,
  formatMotifLabel,
} from "@/lib/ability-fx-filter";
import type { AtlasLocation } from "@/lib/nexus-atlas";
import type { AbilityDef } from "@/lib/abilities";
import type { FxMotif } from "@/lib/ability-fx";

const SAMPLE_LOCATIONS: AtlasLocation[] = [
  {
    id: "nilanjona",
    name: "Nilanjona's Realm",
    epithet: "The water kingdom called a village",
    worldX: 52,
    worldY: 12,
    transition: "growth",
    top: {
      image: "",
      width: 100,
      height: 100,
      era: "Present",
      landmarks: [
        {
          id: "pearl-gate",
          name: "Pearl Gate",
          x: 50,
          y: 40,
          note: "Guarded entrance over the lagoon.",
          characters: ["Nilanjona"],
          faction: "Water Court",
        },
      ],
    },
    eras: [
      {
        id: "pre",
        label: "Pre-Asetra",
        image: "",
        width: 100,
        height: 100,
        summary: "Quiet lakeside settlement before the great pact.",
        fx: ["mist"],
        landmarks: [
          {
            id: "old-shrine",
            name: "Tidewater Shrine",
            x: 20,
            y: 30,
            note: "Where Nytheris kept vigil.",
            characters: ["Nytheris"],
          },
        ],
      },
    ],
  },
  {
    id: "istanbul-1417",
    name: "Istanbul (1417)",
    epithet: "City of crossed blades and shadowed streets",
    worldX: 30,
    worldY: 60,
    transition: "war",
    top: {
      image: "",
      width: 100,
      height: 100,
      era: "1417",
      landmarks: [
        {
          id: "citadel",
          name: "Golden Horn Citadel",
          x: 45,
          y: 55,
          note: "Stronghold where Aeric and Marcello clashed.",
          characters: ["Aeric Valenheart", "Marcello Corvani"],
          faction: "Blood Covenant",
        },
      ],
    },
    eras: [
      {
        id: "e1",
        label: "1417 Siege",
        image: "",
        width: 100,
        height: 100,
        summary: "Factions collide across the harbor.",
        fx: ["embers"],
        landmarks: [],
      },
    ],
  },
];

describe("atlas-search", () => {
  it("filters by realm name, landmark, character, and faction", () => {
    expect(searchAtlasLocations(SAMPLE_LOCATIONS, "nilanjona").map((l) => l.id)).toEqual([
      "nilanjona",
    ]);
    expect(searchAtlasLocations(SAMPLE_LOCATIONS, "Tidewater Shrine").map((l) => l.id)).toEqual([
      "nilanjona",
    ]);
    expect(searchAtlasLocations(SAMPLE_LOCATIONS, "marcello").map((l) => l.id)).toEqual([
      "istanbul-1417",
    ]);
    expect(searchAtlasLocations(SAMPLE_LOCATIONS, "blood covenant").map((l) => l.id)).toEqual([
      "istanbul-1417",
    ]);
  });

  it("filters by transition type and empty query returns all", () => {
    expect(searchAtlasLocations(SAMPLE_LOCATIONS, "", "all")).toHaveLength(2);
    expect(searchAtlasLocations(SAMPLE_LOCATIONS, "", "war").map((l) => l.id)).toEqual([
      "istanbul-1417",
    ]);
    expect(searchAtlasLocations(SAMPLE_LOCATIONS, "nilanjona", "war")).toEqual([]);
  });

  it("collects unique factions per realm", () => {
    expect(getLocationFactions(SAMPLE_LOCATIONS[0]!)).toEqual(["Water Court"]);
    expect(getLocationFactions(SAMPLE_LOCATIONS[1]!)).toEqual(["Blood Covenant"]);
  });

  it("builds distinctive match terms without generic filler words", () => {
    const terms = buildLocationMatchTerms(SAMPLE_LOCATIONS[1]!);
    expect(terms).toContain("Istanbul");
    expect(terms).toContain("Golden Horn Citadel");
    expect(terms).not.toContain("1417");
  });

  it("links characters explicitly first and respects sealed inputs", () => {
    const chars = [
      { id: "c1", name: "Aeric Valenheart", aliases: ["Aeric"] },
      { id: "c2", name: "Marcello Corvani", aliases: [] },
      { id: "c3", name: "Unrelated Hero", aliases: [] },
    ];
    const res = findLinkedCharactersForLocation(SAMPLE_LOCATIONS[1]!, chars);
    expect(res.matched.map((c) => c.id)).toEqual(["c1", "c2"]);

    // When caller passes spoiler-sealed characters omitting Marcello, he never appears.
    const sealed = findLinkedCharactersForLocation(SAMPLE_LOCATIONS[1]!, [chars[0]!]);
    expect(sealed.matched.map((c) => c.id)).toEqual(["c1"]);
  });

  it("links timeline events ranked by title/era/description match", () => {
    const events = [
      { id: "e1", title: "Fall of Rome", era: "15th Century", description: "Quiet aftermath." },
      {
        id: "e2",
        title: "Duel at Golden Horn Citadel",
        era: "1417",
        description: "Aeric faced Marcello in Istanbul.",
      },
      {
        id: "e3",
        title: "Council Meeting",
        era: "Modern",
        description: "Someone briefly mentioned Istanbul.",
      },
    ];
    const linked = findLinkedEventsForLocation(SAMPLE_LOCATIONS[1]!, events);
    expect(linked.map((e) => e.id)).toEqual(["e2", "e3"]);
  });
});

describe("ability-fx-filter", () => {
  const DEFS: AbilityDef[] = [
    {
      key: "spark",
      label: "Spark",
      tier: "Standard",
      group: "element",
      color: "#fff",
      icon: Sparkles,
    },
    {
      key: "red_lightning",
      label: "Red Lightning",
      tier: "Mythic",
      group: "element",
      color: "#f00",
      icon: Sparkles,
    },
    {
      key: "jade_gale",
      label: "Jade Gale",
      tier: "Rare",
      group: "element",
      color: "#0f0",
      icon: Sparkles,
    },
  ];
  const RECIPES: Record<string, { motif: FxMotif; power: number; note: string }> = {
    spark: { motif: "lightning", power: 2, note: "Raw yellow arcs." },
    red_lightning: { motif: "lightning", power: 8, note: "Crimson apex bolts." },
    jade_gale: { motif: "wind", power: 5, note: "Emerald slipstreams." },
  };
  const getRecipe = (k: string) => RECIPES[k] ?? { motif: "arcane", power: 1, note: "" };

  it("formats motif labels and collects sorted available motifs", () => {
    expect(formatMotifLabel("lightning")).toBe("Lightning");
    expect(collectAvailableMotifs(DEFS, getRecipe)).toEqual(["lightning", "wind"]);
  });

  it("filters by motif and sorts by power or name", () => {
    const byMotif = filterAndSortFxAbilities(DEFS, {
      query: "",
      tier: "all",
      group: "all",
      motif: "lightning",
      sort: "power",
      holdersMasked: false,
      getRecipe,
    });
    expect(byMotif.map((d) => d.key)).toEqual(["red_lightning", "spark"]);

    const byName = filterAndSortFxAbilities(DEFS, {
      query: "",
      tier: "all",
      group: "all",
      motif: "all",
      sort: "name",
      holdersMasked: false,
      getRecipe,
    });
    expect(byName.map((d) => d.key)).toEqual(["jade_gale", "red_lightning", "spark"]);
  });

  it("hides wielder matches when holdersMasked is true", () => {
    const unmasked = filterAndSortFxAbilities(DEFS, {
      query: "dorian",
      tier: "all",
      group: "all",
      motif: "all",
      sort: "tier",
      holdersMasked: false,
      getRecipe,
      getWielderNames: (nk) => (nk === "red_lightning" ? ["Dorian"] : []),
    });
    expect(unmasked.map((d) => d.key)).toEqual(["red_lightning"]);

    const masked = filterAndSortFxAbilities(DEFS, {
      query: "dorian",
      tier: "all",
      group: "all",
      motif: "all",
      sort: "tier",
      holdersMasked: true,
      getRecipe,
      getWielderNames: (nk) => (nk === "red_lightning" ? ["Dorian"] : []),
    });
    expect(masked).toEqual([]);
  });
});
