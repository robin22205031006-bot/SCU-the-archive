import { describe, expect, it } from "vitest";
import {
  archiveEventEra,
  followArchiveSeries,
  placeEvents,
  placementLabel,
  placementOf,
  placementSeriesList,
  renameSeason,
  renameSeries,
  restorePlacements,
  savedPlacements,
} from "@/lib/series-placement";
import { mergeTimelineWithCodex } from "@/lib/story-dataset";
import { canonizeRetiredNames, retiredNamesIn } from "@/lib/retired-names";
import canon from "@/generated/codex-canon.json";
import dossiers from "@/generated/story-dossiers.json";
import { SCU_CAST as cast } from "@/lib/scu-cast";

const row = (title: string, extra: Record<string, unknown> = {}) => ({
  id: `db-${title}`,
  title,
  description: "",
  era: null,
  series: null,
  impact: 5,
  sort_order: 1,
  source: null,
  created_at: "2026-01-01T00:00:00Z",
  ...extra,
});

describe("series placement (shared by every style and the Codex)", () => {
  it("mirrors the Codex defaults and archive series merge", () => {
    const list = placementSeriesList(null, [
      { title: "The Sentinels", season_names: ["Awakening"], season_count: 5 },
      { title: "Shadow Files", season_names: ["One", "Two"] },
    ]);
    expect(list.find((s) => s.id === "sentinels")?.seasons[0]?.name).toBe("Awakening");
    const extra = list.find((s) => s.id === "app-shadow-files");
    expect(extra?.seasons.map((z) => z.n)).toEqual([1, 2]);
    expect(placementOf({ key: "x", era: "sentinels", when: "Season 3" }, null, list)).toEqual({
      s: "sentinels",
      n: 3,
    });
    expect(placementOf({ key: "x", era: "ancient", when: "380 BC" }, null, list).s).toBe("");
    expect(archiveEventEra({ era: null, series: "Redline" })).toBe("redline");
    expect(archiveEventEra({ era: "After the Sentinels disband", series: null })).toBe("archive");
  });

  it("places, moves and unplaces events in bulk without losing other placements", () => {
    const list = placementSeriesList(null);
    let ed = placeEvents(null, list, ["A", "B"], { s: "between", n: 2 });
    ed = placeEvents(ed, list, ["C"], { s: "redline", n: null });
    expect(placementOf({ key: "A", era: "ancient", when: "" }, ed, list)).toEqual({
      s: "between",
      n: 2,
    });
    ed = placeEvents(ed, list, ["A"], { s: "", n: null });
    expect(placementOf({ key: "A", era: "sentinels", when: "Season 1" }, ed, list).s).toBe("");
    expect(placementOf({ key: "C", era: "ancient", when: "" }, ed, list).s).toBe("redline");
    expect(() => placeEvents(ed, list, ["A"], { s: "nope", n: null })).toThrow();
    expect(() => placeEvents(ed, list, ["A"], { s: "between", n: 9 })).toThrow();
  });

  it("undo puts back the earlier placements exactly", () => {
    const list = placementSeriesList(null);
    const first = placeEvents(null, list, ["A"], { s: "redline", n: 1 });
    const prev = savedPlacements(first, ["A", "B"]);
    const moved = placeEvents(first, list, ["A", "B"], { s: "between", n: 2 });
    const back = restorePlacements(moved, prev);
    expect(placementOf({ key: "A", era: "", when: "" }, back, list)).toEqual({
      s: "redline",
      n: 1,
    });
    expect(placementOf({ key: "B", era: "sentinels", when: "Season 4" }, back, list)).toEqual({
      s: "sentinels",
      n: 4,
    });
  });

  it("renames series and seasons; placements follow the id", () => {
    const list = placementSeriesList(null);
    let ed = placeEvents(null, list, ["A"], { s: "between", n: 1 });
    ed = renameSeries(ed, list, "between", "Worlds Apart");
    ed = renameSeason(ed, placementSeriesList(ed), "between", 1, "The Crossing");
    const now = placementSeriesList(ed);
    const p = placementOf({ key: "A", era: "", when: "" }, ed, now);
    expect(placementLabel(p, now)).toBe("Worlds Apart · Season 1 · The Crossing");
    expect(() => renameSeries(ed, now, "between", "  ")).toThrow();
  });

  it("follows an archive rename into the Codex list", () => {
    const list = placementSeriesList(null);
    const ed = renameSeason(null, list, "redline", 1, "");
    const next = followArchiveSeries(ed, "Redline", {
      title: "Redline Files",
      seasonNames: ["Ichor", "Kara"],
    });
    const s = placementSeriesList(next).find((x) => x.id === "redline");
    expect(s?.name).toBe("Redline Files");
    expect(s?.seasons.map((z) => z.name)).toEqual(["Ichor", "Kara"]);
    expect(followArchiveSeries(null, "Redline", { title: "X" })).toBeNull();
  });

  it("timeline series labels follow placements and renames", () => {
    const list = placementSeriesList(null);
    let ed = placeEvents(null, list, ["Grace comes to heal Ayaan"], { s: "redline", n: 1 });
    ed = renameSeries(ed, list, "redline", "Redline Files");
    const rows = mergeTimelineWithCodex([row("Grace comes to heal Ayman")], ed);
    const mine = rows.find((r) => r.id === "db-Grace comes to heal Ayman");
    expect(mine?.title).toBe("Grace comes to heal Ayaan");
    expect(mine?.series).toBe("Redline Files");
    const sentinel = rows.find((r) => r.id.startsWith("codex:ev:") && r.series === "Sentinels");
    expect(sentinel).toBeDefined();
  });
});

describe("retired names (Chronicle v1.12)", () => {
  it("swaps whole words only", () => {
    expect(canonizeRetiredNames("John’s last stand")).toBe("Dorian’s last stand");
    expect(canonizeRetiredNames("Ayman defeats the corrupted program")).toBe(
      "Ayaan defeats the corrupted program",
    );
    expect(canonizeRetiredNames("Johnson and Elara met Ela")).toBe("Johnson and Elara met Grace");
    expect(canonizeRetiredNames("Rifat and Liam")).toBe("Derek and Eldrich");
  });

  it("no story text in the canon, dossiers, Codex page or cast uses a retired name", async () => {
    const events = JSON.stringify(canon.events);
    expect(retiredNamesIn(events)).toEqual([]);
    expect(retiredNamesIn(JSON.stringify(dossiers))).toEqual([]);
    const castText = canon.cast.map((c) => JSON.stringify({ ...c, realName: "" })).join("\n");
    expect(retiredNamesIn(castText)).toEqual([]);
    const { readFileSync } = await import("node:fs");
    const page = readFileSync("codex/codex.base.html", "utf8").replace(
      /\["[^"]+", "[^"]*", "/g,
      '["',
    );
    expect(retiredNamesIn(page)).toEqual([]);
    for (const m of cast) {
      const text = [m.name, m.title, m.bloodline, m.abilities].join(" ");
      expect(retiredNamesIn(text), m.name).toEqual([]);
    }
  });
});

describe("migration 0020 (retired names, answered questions)", () => {
  it("applies every retired name and the Elizah answers", async () => {
    const { readFileSync } = await import("node:fs");
    const sql = readFileSync("drizzle/migrations/0020_retired_names_and_open_answers.sql", "utf8");
    const { RETIRED_STORY_NAMES } = await import("@/lib/retired-names");
    for (const [from, to] of RETIRED_STORY_NAMES)
      expect(sql).toContain(`regexp_replace(t, '\\m${from}\\M', '${to}', 'g')`);
    const fixes = (await import("@/lib/story-dossier-fixes.json")).default as unknown as Record<
      string,
      [string, string][]
    >;
    for (const [from, to] of fixes["Elizah"] ?? []) {
      expect(sql).toContain(from.replace(/'/g, "''"));
      expect(sql).toContain(to.replace(/'/g, "''"));
    }
    expect(sql).toMatch(/NOT \('description' = ANY/);
    expect(sql).toMatch(/NOT \('stats' = ANY/);
  });
});
