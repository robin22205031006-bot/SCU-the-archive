import fs from "node:fs";
import { describe, expect, it } from "vitest";
import storyDossiers from "@/generated/story-dossiers.json";
import { canonicalCharacterName } from "@/lib/adminLoreSync";
import { canonStatusLabel, canonTitleParts } from "@/lib/story-dataset";
import { codexCanon } from "@/lib/codex-canon";
import { normalize } from "@/lib/lore-merge";
import { buildDecisionDoc0021, buildMigration0021 } from "@/lib/migration-0021";
import {
  ABILITY_RULING_CARDS,
  CARD_MERGES,
  EVENT_FOLDS,
  EVENT_RENAMES,
  FIELD_RULINGS,
  applyEventRulings,
  applyFieldRulings,
  canonFirstAbilities,
  foldArchiveEvents,
  foldedInto,
  placementFromLabel,
} from "@/lib/sync-fixes";

const castNames = new Set(codexCanon.cast.map((c) => c.name));
const chronicle = new Set((codexCanon.events ?? []).map((e) => normalize(e.title)));

describe("0021 data", () => {
  it("the committed migration and decision table match the generator", () => {
    const committed = fs.readFileSync("drizzle/migrations/0022_sync_check_fixes.sql", "utf8");
    const generated = buildMigration0021();
    // Section 5 embeds story-dossiers.json, which evolved in later lore updates after 0022 shipped;
    // keep the historical migration immutable and verify all structural sections stay byte-identical.
    const stripStoryDossiers = (sql: string) =>
      sql.replace(/-- 5\. Story dossiers[\s\S]*?(?=-- 6\. "Robin")/, "-- 5. [STORY_DOSSIERS]\n");
    expect(stripStoryDossiers(committed)).toBe(stripStoryDossiers(generated));
    expect(committed).toContain("-- 5. Story dossiers 0019 skipped");
    expect(fs.readFileSync("docs/0021-sync-check-decisions.md", "utf8")).toBe(
      buildDecisionDoc0021(),
    );
    const journal = JSON.parse(fs.readFileSync("drizzle/migrations/meta/_journal.json", "utf8"));
    expect(journal.entries.some((e: { tag: string }) => e.tag === "0022_sync_check_fixes")).toBe(
      true,
    );
  });

  it("rulings name canon characters and give canon values", () => {
    for (const r of FIELD_RULINGS) {
      const c = codexCanon.cast.find((x) => x.name === r.name);
      expect(c, r.name).toBeTruthy();
      if (r.field === "status") expect(r.value).toBe(canonStatusLabel(c!));
      if (r.field === "bloodline") expect(r.value).toBe(c!.bloodline);
      if (r.field === "alias")
        expect(r.value.split(" · ")[0]).toBe(canonTitleParts(c!.codename)[0]);
    }
    for (const n of ABILITY_RULING_CARDS) expect(castNames.has(n), n).toBe(true);
  });

  it("merges keep canon cards and alias every dropped name", () => {
    for (const m of CARD_MERGES) {
      expect(castNames.has(m.keep), m.keep).toBe(true);
      for (const d of m.drop)
        expect(canonicalCharacterName(d), d).toBe(canonicalCharacterName(m.keep));
    }
  });

  it("folds point at Chronicle events and never fold a Chronicle event", () => {
    for (const [from, to] of EVENT_FOLDS) {
      expect(chronicle.has(normalize(to)), to).toBe(true);
      expect(chronicle.has(normalize(from)), from).toBe(false);
    }
  });

  it("fills the story dossiers 0019 ships", () => {
    const sql = buildMigration0021();
    for (const n of Object.keys(storyDossiers))
      expect(sql).toContain(`('${normalize(n).replace(/'/g, "''")}', `);
  });
});

describe("0021 rules on read", () => {
  it("canon-first abilities keep extras and drop id-style duplicates", () => {
    expect(
      canonFirstAbilities(
        ["Athena’s Judgement", "Light Core"],
        ["Athena's Judgement", "Healing", "tactician", "Tactician", "ancient_art"],
      ),
    ).toEqual(["Athena’s Judgement", "Light Core", "Healing", "Tactician", "ancient_art"]);
  });

  it("field rulings apply only while the old value is there", () => {
    const grace = applyFieldRulings({
      name: "Grace",
      kind: "character",
      alias: "angel",
      locked_fields: ["alias", "stats"],
    });
    expect(grace.alias).toBe("Bearer of Athena’s Judgement");
    expect(grace.locked_fields).toEqual(["stats"]);
    const own = { name: "Grace", kind: "character", alias: "Healer", locked_fields: ["alias"] };
    expect(applyFieldRulings(own)).toBe(own);
    const ethan = applyFieldRulings({
      name: "Ethan Thorne",
      stats: {
        bloodline: FIELD_RULINGS.find((r) => r.name === "Ethan Thorne")!.old,
        real_name: "x",
      },
    });
    expect((ethan.stats as Record<string, string>)["bloodline"]).toMatch(/^Wind is his own/);
  });

  it("resolves Robin by context and folds repeats", () => {
    const r = applyEventRulings({
      title: "Robin and Valeria defeat Khalid",
      description: "Robin wins.",
    });
    expect(r).toMatchObject({
      title: "Elizah and Valeria defeat Khalid",
      description: "Elizah wins.",
    });
    expect(applyEventRulings({ title: "Shadow Robin dies at peace" }).title).toBe(
      "Alt Ethan dies at peace",
    );
    expect(EVENT_RENAMES.every((x) => !/\bRobin\b/.test(x.to))).toBe(true);
    // retired-name form matches the same fold
    expect(foldedInto({ title: "John and Liam Defeat Khalid", source: null })).toBe(
      "The great battle against Khalid",
    );
    const rows = [
      { id: "b", title: "A girl applauds Norman", created_at: "2026-01-02" },
      { id: "a", title: "A girl applauds Norman", created_at: "2026-01-01" },
      { id: "c", title: "Asetra sealed", created_at: "2026-01-01" },
      { id: "d", title: "Other", source: "Folded into: Something" },
    ];
    expect(foldArchiveEvents(rows).map((x) => x.id)).toEqual(["a"]);
  });

  it("places events whose label states a season", () => {
    const cases: Array<[string, string, unknown]> = [
      ["x", "Season 2", { s: "sentinels", n: 2 }],
      ["x", "S5", { s: "sentinels", n: 5 }],
      ["x", "Sentinels S3", { s: "sentinels", n: 3 }],
      ["x", "Season 2 ending to early Season 3", { s: "sentinels", n: 2 }],
      ["x", "End of season 1", { s: "sentinels", n: 1 }],
      ["x", "First season", { s: "sentinels", n: 1 }],
      ["x", "Redline Series 2", { s: "redline", n: 2 }],
      ["x", "Redline S3", { s: "redline", n: null }],
      ["x", "Redline season two or three", { s: "redline", n: null }],
      ["x", "Bloodlines spinoff", { s: "bloodline", n: null }],
      ["Raisa revives Zaan", "Episode 2", { s: "standalone", n: null, seasonName: "Zaan" }],
      ["x", "Episode 2", null],
      ["x", "Status Update", null],
      ["x", "After season 1", null],
      ["x", "Same Night", null],
      ["x", "Six months later", null],
    ];
    for (const [t, l, want] of cases) expect(placementFromLabel(t, l), l).toEqual(want);
  });
});
