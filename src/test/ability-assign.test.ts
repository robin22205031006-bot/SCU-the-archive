import { describe, expect, it } from "vitest";
import {
  abilityChildren,
  abilityParent,
  canonHoldersForAbility,
  canonTier,
  carryOverCandidates,
  categoryRankLabel,
  compareSeason,
  confirmedChains,
  findLevelDowngrades,
  planAssignments,
  suggestLowerAbilities,
  suggestRank,
  suggestSeason,
  type AssignRow,
  type UpgradeChain,
} from "@/lib/ability-assign";
import { FX_LINEAGES } from "@/lib/ability-fx";
import { codexCanon } from "@/lib/codex-canon";

const groups = [
  {
    name: "Earth Awakening",
    branch: "Earth",
    tier: "Exceptional",
    holders: ["Rowan"],
    leaves: ["Stone Skin", "Quake Step*"],
  },
  { name: "Wind Guardian Mode", branch: "Wind", tier: "Guardian", holders: ["Ethan"], leaves: [] },
];

const chains: UpgradeChain[] = [
  { id: "wind", label: "Wind → Wind Guardian", steps: ["wind", "wind_guardian"] },
  {
    id: "lightning",
    label: "Lightning ascension",
    steps: ["lightning", "astrapo_electrokinesis", "purple_lightning", "red_lightning"],
  },
  {
    id: "vampire",
    label: "Vampiric blood (order unconfirmed)",
    steps: ["vampire", "vampire_hybrid"],
  },
  {
    id: "duskmoor",
    label: "Duskmoor gifts (related, not an upgrade)",
    steps: ["duskmoor_blue_flame", "corruption_separation"],
  },
];

const S1 = "series-sentinels";
const S2 = "series-redline";
const order = [S1, S2];

const row = (p: Partial<AssignRow> & Pick<AssignRow, "entity_id" | "ability_key">): AssignRow => ({
  level: 1,
  series_id: null,
  season_number: null,
  note: null,
  ...p,
});

describe("sub abilities from the Codex tree", () => {
  it("finds a technique's parent ability, and none for top-level abilities", () => {
    expect(abilityParent("Stone Skin", groups)).toEqual({
      name: "Earth Awakening",
      branch: "Earth",
      tier: "Exceptional",
    });
    expect(abilityParent("Quake Step", groups)?.name).toBe("Earth Awakening");
    expect(abilityParent("Earth Awakening", groups)).toBeNull();
    expect(abilityParent("Nothing Here", groups)).toBeNull();
  });

  it("lists techniques inside an ability and gives techniques their parent's tier", () => {
    expect(abilityChildren("Earth Awakening", groups)).toEqual(["Stone Skin", "Quake Step"]);
    expect(abilityChildren("Stone Skin", groups)).toEqual([]);
    expect(canonTier("Stone Skin", groups)).toBe("Exceptional");
    expect(canonTier("Wind Guardian Mode", groups)).toBe("Guardian");
  });

  it("works on the exported Codex canon tree", () => {
    const g = codexCanon.groups.find((x) => x.leaves.length > 0)!;
    expect(abilityParent(g.leaves[0]!, codexCanon.groups)?.name).toBeTruthy();
    expect(abilityChildren(g.name, codexCanon.groups).length).toBe(g.leaves.length);
  });

  it("offers parent holders who do not hold the sub ability yet, carrying season and rank", () => {
    const rows = [
      row({
        entity_id: "rowan",
        ability_key: "Earth Awakening",
        series_id: S2,
        season_number: 3,
        level: 2,
      }),
      row({
        entity_id: "rowan",
        ability_key: "Earth Awakening",
        series_id: S1,
        season_number: 2,
        level: 4,
      }),
      row({ entity_id: "tess", ability_key: "Stone Skin" }),
    ];
    const out = carryOverCandidates({
      parentHolderIds: ["rowan", "tess", "mira", "rowan"],
      subHolderIds: [],
      rows,
      parent: "Earth Awakening",
      sub: "Stone Skin",
      seriesOrder: order,
    });
    expect(out.map((p) => p.entityId)).toEqual(["rowan", "mira"]);
    expect(out[0]!.from).toEqual({ seriesId: S1, seasonNumber: 2 });
    expect(out[0]!.level).toBe(2); // latest placement (Redline S3)
    expect(out[1]).toEqual({
      entityId: "mira",
      from: { seriesId: null, seasonNumber: null },
      level: null,
    });
  });
});

describe("upgrade chains", () => {
  it("drops unconfirmed and related chains", () => {
    expect(confirmedChains(chains).map((c) => c.id)).toEqual(["wind", "lightning"]);
    expect(confirmedChains(FX_LINEAGES).some((c) => /unconfirmed/i.test(c.label))).toBe(false);
  });

  it("orders seasons: global, then series order, then series-wide before season numbers", () => {
    const list = [
      { seriesId: S2, seasonNumber: 1 },
      { seriesId: S1, seasonNumber: 3 },
      { seriesId: S1, seasonNumber: null },
      { seriesId: null, seasonNumber: null },
    ].sort((a, b) => compareSeason(a, b, order));
    expect(list).toEqual([
      { seriesId: null, seasonNumber: null },
      { seriesId: S1, seasonNumber: null },
      { seriesId: S1, seasonNumber: 3 },
      { seriesId: S2, seasonNumber: 1 },
    ]);
  });

  it("suggests the earliest season a higher step is held", () => {
    const rows = [
      row({ entity_id: "ethan", ability_key: "wind_guardian", series_id: S2, season_number: 4 }),
      row({ entity_id: "ethan", ability_key: "Wind Guardian", series_id: S1, season_number: 2 }),
      row({ entity_id: "other", ability_key: "wind_guardian", series_id: S1, season_number: 1 }),
    ];
    const s = suggestSeason({
      entityId: "ethan",
      ability: "Wind",
      rows,
      chains,
      seriesOrder: order,
    });
    expect(s).toMatchObject({ seriesId: S1, seasonNumber: 2, higher: "Wind Guardian" });
    // the apex has nothing higher
    expect(suggestSeason({ entityId: "ethan", ability: "wind_guardian", rows, chains })).toBeNull();
  });

  it("never suggests from unconfirmed chains", () => {
    const rows = [
      row({ entity_id: "v", ability_key: "vampire_hybrid", series_id: S1, season_number: 1 }),
    ];
    expect(suggestSeason({ entityId: "v", ability: "vampire", rows, chains })).toBeNull();
    expect(
      suggestLowerAbilities({ entityId: "v", ability: "vampire_hybrid", rows, chains }),
    ).toEqual([]);
  });

  it("suggests lower steps the character does not hold, nearest first", () => {
    const rows = [row({ entity_id: "zayn", ability_key: "lightning" })];
    const out = suggestLowerAbilities({
      entityId: "zayn",
      ability: "purple_lightning",
      rows,
      heldNames: ["Astrapo Electrokinesis"],
      chains,
    });
    expect(out).toEqual([]);
    const out2 = suggestLowerAbilities({
      entityId: "zayn",
      ability: "red_lightning",
      rows: [],
      chains,
    });
    expect(out2.map((x) => x.ability)).toEqual([
      "purple_lightning",
      "astrapo_electrokinesis",
      "lightning",
    ]);
  });
});

describe("rank suggestion", () => {
  const tierOf = (n: string) => (/lightning|astrapo/.test(n) ? "Legendary" : "Standard");
  it("prefers the same ability, then the nearest chain step, then the category, then Rank I", () => {
    const rows = [
      row({
        entity_id: "z",
        ability_key: "purple_lightning",
        level: 3,
        series_id: S1,
        season_number: 1,
      }),
      row({
        entity_id: "z",
        ability_key: "purple_lightning",
        level: 4,
        series_id: S2,
        season_number: 1,
      }),
      row({ entity_id: "z", ability_key: "lightning", level: 2 }),
      row({ entity_id: "z", ability_key: "storm_call", level: 5 }),
    ];
    expect(
      suggestRank({
        entityId: "z",
        ability: "purple_lightning",
        rows,
        chains,
        tierOf,
        seriesOrder: order,
      }),
    ).toEqual({
      rank: 4,
      source: "same",
      from: "purple_lightning",
    });
    expect(
      suggestRank({
        entityId: "z",
        ability: "red_lightning",
        rows,
        chains,
        tierOf,
        seriesOrder: order,
      }),
    ).toMatchObject({
      rank: 4,
      source: "chain",
    });
    expect(suggestRank({ entityId: "z", ability: "wind", rows, chains, tierOf })).toMatchObject({
      rank: 5,
      source: "category",
      from: "storm_call",
    });
    expect(suggestRank({ entityId: "nobody", ability: "wind", rows, chains, tierOf })).toEqual({
      rank: 1,
      source: "default",
    });
  });

  it("labels the category and in-category rank", () => {
    expect(categoryRankLabel("Mythic", 2)).toBe("Mythic · Rank II");
    expect(categoryRankLabel("Godly", 9)).toBe("Godly · Rank V");
  });
});

describe("write plan", () => {
  const existing = [
    row({
      id: "r1",
      entity_id: "a",
      ability_key: "wind",
      series_id: S1,
      season_number: 2,
      level: 2,
    }),
    row({ id: "r2", entity_id: "a", ability_key: "wind", level: 1 }),
  ];
  it("inserts new ties, allows several seasons, and updates changed ranks only when asked", () => {
    const plan = planAssignments(
      existing,
      [
        { entityId: "a", abilityKey: "Wind", seriesId: S1, seasonNumber: 2, level: 3 },
        { entityId: "a", abilityKey: "wind", seriesId: S1, seasonNumber: 3, level: 3 },
        { entityId: "a", abilityKey: "wind", seriesId: null, seasonNumber: 7, level: 1 },
        { entityId: "b", abilityKey: "wind", seriesId: S2, seasonNumber: 1, level: 1 },
        { entityId: "b", abilityKey: "wind", seriesId: S2, seasonNumber: 1, level: 2 },
      ],
      { updateExisting: true },
    );
    expect(plan.updates).toEqual([expect.objectContaining({ id: "r1", level: 3 })]);
    expect(plan.inserts.map((w) => `${w.entityId}:${w.seasonNumber}:${w.level}`)).toEqual([
      "a:3:3",
      "b:1:2",
    ]);
    // global tie with a stray season number is the same global tie, already stored
    expect(plan.skipped).toHaveLength(1);
  });

  it("skips existing ties for carry-overs", () => {
    const plan = planAssignments(existing, [
      { entityId: "a", abilityKey: "wind", seriesId: S1, seasonNumber: 2, level: 5 },
    ]);
    expect(plan.updates).toEqual([]);
    expect(plan.inserts).toEqual([]);
    expect(plan.skipped).toHaveLength(1);
  });
});

describe("Codex feed ties", () => {
  it("sends season-placed assignments to the Codex, and none while abilities are masked", async () => {
    const { buildCodexFeed } = await import("@/lib/codex-feed");
    const base = {
      entities: [{ id: "e1", name: "Ethan Thorne", kind: "character", abilities: ["wind"] }],
      series: [{ id: S2, title: "Redline", season_count: 3, season_names: [] }],
      abilities: [],
      staff: true,
      mode: "codex",
      modes: [],
      abilityRows: [
        { entity_id: "e1", ability_key: "wind", level: 3, series_id: S2, season_number: 2 },
        { entity_id: "e1", ability_key: "wind", level: 1, series_id: null, season_number: null },
      ],
    };
    const feed = buildCodexFeed(base);
    expect(feed.ties).toEqual([{ a: "Wind", c: "Ethan Thorne", s: "Redline", n: 2, l: 3 }]);
    const masked = buildCodexFeed({
      ...base,
      masked: { characters: false, abilities: true, archive: false, series: false },
    });
    expect(masked.ties).toEqual([]);
  });
});

describe("Codex canon holder lookup", () => {
  it("returns deduplicated canon holders for an ability and falls back to parent for leaves", () => {
    const sample = [
      {
        name: "Water",
        branch: "Water",
        tier: "Legendary",
        holders: ["Nilanjona", "nilanjona", "Other"],
        leaves: ["Flow Command", "Tide Bind"],
      },
    ];
    expect(canonHoldersForAbility("Water", sample)).toEqual(["Nilanjona", "Other"]);
    expect(canonHoldersForAbility("Tide Bind", sample)).toEqual(["Nilanjona", "Other"]);
    expect(canonHoldersForAbility("Unknown Power", sample)).toEqual([]);
  });
});

describe("level downgrade detection", () => {
  it("flags lower level compared to an earlier season/series", () => {
    const rows = [
      row({
        id: "r1",
        entity_id: "nilanjona",
        ability_key: "water",
        series_id: S1,
        season_number: 3,
        level: 4,
      }),
    ];
    const hits = findLevelDowngrades({
      ability: "Water",
      wanted: [{ entityId: "nilanjona", seriesId: S1, seasonNumber: 4, level: 2 }],
      rows,
      seriesOrder: order,
    });
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({
      entityId: "nilanjona",
      prevLevel: 4,
      nextLevel: 2,
      fromEarlierSeason: true,
    });
  });

  it("does not flag equal or higher levels in later seasons", () => {
    const rows = [
      row({
        id: "r1",
        entity_id: "nilanjona",
        ability_key: "water",
        series_id: S1,
        season_number: 3,
        level: 2,
      }),
    ];
    expect(
      findLevelDowngrades({
        ability: "Water",
        wanted: [
          { entityId: "nilanjona", seriesId: S1, seasonNumber: 4, level: 2 },
          { entityId: "nilanjona", seriesId: S2, seasonNumber: 1, level: 4 },
        ],
        rows,
        seriesOrder: order,
      }),
    ).toEqual([]);
  });

  it("flags downgrades on the exact same tie or against a higher global row", () => {
    const rows = [
      row({ id: "r1", entity_id: "e1", ability_key: "water", level: 4 }),
      row({
        id: "r2",
        entity_id: "e2",
        ability_key: "water",
        series_id: S1,
        season_number: 2,
        level: 3,
      }),
    ];
    const hits = findLevelDowngrades({
      ability: "Water",
      wanted: [
        { entityId: "e1", seriesId: S1, seasonNumber: 1, level: 2 },
        { entityId: "e2", seriesId: S1, seasonNumber: 2, level: 1 },
      ],
      rows,
      seriesOrder: order,
    });
    expect(hits).toHaveLength(2);
    expect(hits[0]!.prevLevel).toBe(4);
    expect(hits[1]!.prevLevel).toBe(3);
  });
});
