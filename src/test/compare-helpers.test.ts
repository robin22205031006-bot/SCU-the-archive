import { describe, expect, it } from "vitest";
import type { Entity } from "@/lib/entities";
import {
  analyzeDirectBonds,
  availableSeasonKeys,
  dossierAffiliations,
  numericStats,
} from "@/routes/_authenticated/compare";

function makeChar(overrides: Partial<Entity> & { id: string; name: string }): Entity {
  return {
    kind: "character",
    alias: null,
    role: null,
    status: "Alive",
    category: null,
    description: "",
    image_url: null,
    abilities: [],
    beast_traits: null,
    character_tier: null,
    animation_style: null,
    theme_color: null,
    accent_glow: null,
    card_theme: null,
    stats: null,
    parent_id: null,
    locked_fields: [],
    sketches: null,
    theme_song_url: null,
    created_at: "",
    updated_at: "",
    ...overrides,
  } as Entity;
}

describe("Compare view helpers", () => {
  it("extracts only finite top-level numeric stats and excludes dossier", () => {
    expect(
      numericStats({
        strength: 88,
        speed: 72,
        label: "fast",
        broken: Number.NaN,
        dossier: { all: { stats: { strength: 99 } } },
      }),
    ).toEqual({ strength: 88, speed: 72 });
  });

  it("collects unique season keys that contain stat profiles", () => {
    const a = makeChar({
      id: "a",
      name: "Ethan",
      stats: {
        dossier: {
          all: { stats: { power: 50 } },
          "s1:1": { stats: { power: 40 } },
          "s1:2": { codename: "Wind" },
        },
      },
    });
    const b = makeChar({
      id: "b",
      name: "Elizah",
      stats: {
        dossier: {
          "s1:1": { stats: { power: 45 } },
          "s1:3": { stats: { power: 70 } },
        },
      },
    });

    expect(availableSeasonKeys(a, b)).toEqual(["s1:1", "s1:3"]);
  });

  it("gathers organizations and bloodlines across dossier seasons", () => {
    const c = makeChar({
      id: "c",
      name: "Aria",
      stats: {
        dossier: {
          all: { organizations: ["Sentinels"], bloodline: "House Vale" },
          "s1:2": { organizations: ["Sentinels", "Vanguard"] },
        },
      },
    });
    expect(dossierAffiliations(c)).toEqual({
      organizations: ["Sentinels", "Vanguard"],
      bloodlines: ["House Vale"],
    });
  });

  it("detects direct dossier mentions and mutual connections", () => {
    const alpha = makeChar({
      id: "alpha",
      name: "Ethan Sterling",
      stats: {
        dossier: {
          all: {
            story:
              "Leader of the squad.\n\nRelationships: Fought alongside Elizah Vance; mentored by Marcus Thorne.",
          },
        },
      },
    });
    const beta = makeChar({
      id: "beta",
      name: "Elizah Vance",
      stats: {
        dossier: {
          all: {
            story:
              "Tactician.\n\nRelationships: Trusts Ethan Sterling; trained under Marcus Thorne.",
          },
        },
      },
    });
    const mentor = makeChar({ id: "mentor", name: "Marcus Thorne" });

    const analysis = analyzeDirectBonds(alpha, beta, [alpha, beta, mentor]);
    expect(analysis.leftMentionsRight.length).toBe(1);
    expect(analysis.rightMentionsLeft.length).toBe(1);
    expect(analysis.mutualConnections.map((m) => m.id)).toEqual(["mentor"]);
  });
});
