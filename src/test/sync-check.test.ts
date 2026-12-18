import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { codexAbilitiesFor, codexCanon } from "@/lib/codex-canon";
import { canonStatusLabel, canonTitleParts } from "@/lib/story-dataset";
import { normalize } from "@/lib/lore-merge";
import {
  ADDED_IN_0019,
  ORGS_ADDED_IN_0019,
  RENAMED_IN_0019,
  SERIES_ADDED_IN_0017,
  buildSyncReport,
  checkMigrations,
  compareCharacters,
  compareEvents,
  compareOrganizations,
  formatSyncReport,
  localCodexEditKeys,
  parseCodexOrgs,
  readDeviceSettings,
  sharedSettingIssues,
  type DbEntity,
} from "@/lib/sync-check";

const sql = (f: string) => fs.readFileSync(`drizzle/migrations/${f}`, "utf8");
const names = (text: string) =>
  [...text.matchAll(/^ {4}\('((?:[^']|'')*)',/gm)].map((m) => (m[1] ?? "").replace(/''/g, "'"));
const sqlLit = (s: string) => s.replace(/'/g, "''");

/** An archive that ran every migration: one canon card per character, orgs and series. */
function appliedArchive(): {
  entities: DbEntity[];
  aliasNorms: string[];
  series: { id: string; title: string }[];
} {
  const entities: DbEntity[] = codexCanon.cast.map((c, i) => ({
    id: `c${i}`,
    kind: "character",
    name: c.name,
    alias: canonTitleParts(c.codename).join(" · "),
    status: canonStatusLabel(c) ?? "Alive",
    abilities: codexAbilitiesFor(c.name),
    stats: { real_name: c.realName, bloodline: c.bloodline, dossier: { all: { story: "Story." } } },
    locked_fields: [],
  }));
  ORGS_ADDED_IN_0019.forEach((n, i) =>
    entities.push({ id: `o${i}`, kind: "organization", name: n }),
  );
  return {
    entities,
    aliasNorms: ["david (dawood)", "ayesha (khalid's mother)", "agnus el-mansur", "lucen vale"],
    series: [
      { id: "00000000-0000-4000-a000-000000000006", title: "Between Worlds" },
      { id: "00000000-0000-4000-a000-000000000007", title: "To the Darkness" },
    ],
  };
}

describe("sync check migration markers come from the migrations themselves", () => {
  it("0014 and 0017 aliases and 0017 series ids", () => {
    expect(sql("0014_seed_scu_cast.sql")).toContain("('david (dawood)', 'david')");
    expect(sql("0014_seed_scu_cast.sql")).toContain("('ayesha (khalid''s mother)', 'ayesha')");
    const s17 = sql("0017_lore_update_11_dec.sql");
    expect(s17).toContain("('agnus el-mansur', 'altan el-mansur')");
    expect(s17).toContain("('lucen vale', 'lucan vale')");
    for (const id of Object.keys(SERIES_ADDED_IN_0017)) expect(s17).toContain(`('${id}'`);
  });

  it("0019 renames, new characters and organizations", () => {
    const s19 = sql("0019_lore_update_16_dec.sql");
    const lines = s19.split("\n");
    for (const [old, nm] of Object.entries(RENAMED_IN_0019)) {
      const line = lines.find((l) => l.startsWith(`    ('${sqlLit(nm)}', ARRAY[`)) ?? "";
      expect(line, nm).toContain(`ARRAY['${sqlLit(old)}']`);
    }
    for (const o of ORGS_ADDED_IN_0019) expect(s19).toContain(`('${sqlLit(o)}', ARRAY[`);
    const earlier = new Set(
      [
        "0014_seed_scu_cast.sql",
        "0017_lore_update_11_dec.sql",
        "0018_unified_story_dataset.sql",
      ].flatMap((f) => names(sql(f))),
    );
    const fresh = names(s19).filter((n) => !earlier.has(n));
    const listed = [...Object.values(RENAMED_IN_0019), ...ADDED_IN_0019, ...ORGS_ADDED_IN_0019];
    expect(new Set(fresh)).toEqual(new Set(listed));
  });
});

describe("checkMigrations", () => {
  it("reports Not applied on an empty archive", () => {
    const res = checkMigrations({ entities: [], aliasNorms: [], series: [] });
    expect(res.map((m) => m.id)).toEqual(["0014", "0017", "0018", "0019", "0022"]);
    expect(res.every((m) => m.state === "missing")).toBe(true);
    expect(res[0]?.action).toMatch(/apply migration 0014/);
  });

  it("reports Applied when every marker is present", () => {
    const res = checkMigrations(appliedArchive());
    expect(res.map((m) => [m.id, m.state])).toEqual([
      ["0014", "applied"],
      ["0017", "applied"],
      ["0018", "applied"],
      ["0019", "applied"],
      ["0022", "applied"],
    ]);
  });

  it("reads the 0020 and 0021 markers from the timeline and the cards", () => {
    const a = appliedArchive();
    const ev = (title: string, source: string | null = null, era: string | null = null) => ({
      id: `id-${title}`,
      title,
      era,
      series: null,
      source,
    });
    const before = checkMigrations({
      ...a,
      entities: [
        ...a.entities,
        { id: "g", kind: "character", name: "Ghost" },
        { id: "gr", kind: "character", name: "Grace", alias: "angel", locked_fields: ["alias"] },
      ],
      events: [
        ev("John and Liam Defeat Khalid"),
        ev("Asetra sealed", null, "380 BC"),
        ev("Elizah vs Stitch", null, "Season 2"),
      ],
      edits: null,
    });
    expect(before.find((m) => m.id === "0020")?.state).toBe("missing");
    const m21 = before.find((m) => m.id === "0022")!;
    expect(m21.state).toBe("partial");
    expect(m21.evidence.map((e) => e.ok)).toEqual([false, false, true, true, false, false, true]);

    const after = checkMigrations({
      ...a,
      events: [
        ev("Dorian and Eldrich Defeat Khalid", "Folded into: The great battle against Khalid"),
        ev("Asetra sealed", "Folded into: The Nine Clans seal Asetra", "380 BC"),
        ev("Elizah vs Stitch", null, "Season 2"),
      ],
      edits: { evSer: { "Elizah vs Stitch": { s: "sentinels", n: 2 } } },
    });
    expect(after.find((m) => m.id === "0020")?.state).toBe("applied");
    expect(after.find((m) => m.id === "0022")?.state).toBe("applied");
  });

  it("reports Partial for 0019 when placeholder cards were not renamed", () => {
    const a = appliedArchive();
    const renamed = new Set(Object.values(RENAMED_IN_0019).map(normalize));
    a.entities = a.entities.map((e) =>
      renamed.has(normalize(e.name))
        ? {
            ...e,
            name: Object.entries(RENAMED_IN_0019).find(
              ([, n]) => normalize(n) === normalize(e.name),
            )![0],
          }
        : e,
    );
    const m19 = checkMigrations(a).find((m) => m.id === "0019")!;
    expect(m19.state).toBe("partial");
    expect(m19.evidence[0]?.detail).toMatch(/old names still on cards/);
  });

  it("does not trust an unreadable alias table", () => {
    const a = appliedArchive();
    const m17 = checkMigrations({ ...a, aliasNorms: null }).find((m) => m.id === "0017")!;
    expect(m17.state).toBe("partial");
  });
});

describe("compareCharacters", () => {
  const ethan = codexCanon.cast.find((c) => c.name === "Ethan Thorne")!;
  const row = (over: Partial<DbEntity>): DbEntity => ({
    id: "e1",
    kind: "character",
    name: ethan.name,
    alias: canonTitleParts(ethan.codename).join(" · "),
    status: canonStatusLabel(ethan) ?? "Alive",
    abilities: codexAbilitiesFor(ethan.name),
    stats: {
      real_name: ethan.realName,
      bloodline: ethan.bloodline,
      dossier: { all: { story: "x" } },
    },
    locked_fields: [],
    ...over,
  });
  const forEthan = (db: DbEntity[]) =>
    compareCharacters({ db, merged: db }).issues.filter((i) => i.subject === ethan.name);

  it("has no character issue when the card matches the canon", () => {
    expect(forEthan([row({})]).filter((i) => i.cause !== "cast-differs")).toEqual([]);
  });

  it("flags a missing canon card", () => {
    const issues = forEthan([]);
    expect(issues.some((i) => i.cause === "db-missing" && i.field === "card")).toBe(true);
  });

  it("splits styles when an unlocked real name differs, and marks locked ones intentional", () => {
    const open = forEthan([
      row({ stats: { real_name: "Someone", dossier: { all: { story: "x" } } } }),
    ]);
    expect(open.find((i) => i.field === "real name")).toMatchObject({
      cause: "db-differs",
      visible: true,
    });
    const locked = forEthan([
      row({
        stats: { real_name: "Someone", dossier: { all: { story: "x" } } },
        locked_fields: ["stats"],
      }),
    ]);
    expect(locked.find((i) => i.field === "real name")?.cause).toBe("locked");
  });

  it("treats a stale unlocked status as hidden and a locked one as intentional", () => {
    const stale = forEthan([row({ status: "Dead" })]).find((i) => i.field === "status");
    expect(stale).toMatchObject({ cause: "db-differs", visible: false });
    const locked = forEthan([row({ status: "Dead", locked_fields: ["status"] })]).find(
      (i) => i.field === "status",
    );
    expect(locked).toMatchObject({ cause: "locked", visible: true });
  });

  it("lists archive-only cards", () => {
    const res = compareCharacters({
      db: [{ id: "x", kind: "character", name: "Nobody From The Canon Zz" }],
      merged: [],
    });
    expect(res.issues.find((i) => i.subject === "Nobody From The Canon Zz")?.cause).toBe(
      "archive-only",
    );
    expect(res.rows.find((r) => r.name === "Nobody From The Canon Zz")?.inCanon).toBe(false);
  });
});

describe("compareEvents", () => {
  const first = codexCanon.events![0]!;
  it("flags staff duplicates of Chronicle events, archive-only rows and unplaced events", () => {
    const db = [
      { id: "1", title: first.title, description: "Other", created_at: "2099-01-01T00:00:00Z" },
      { id: "2", title: "Only in the archive", description: "", series: "Sentinels" },
    ];
    const { issues, chronicle } = compareEvents({
      db,
      merged: [{ id: "2", title: "Only in the archive", series: "" }],
      edits: null,
      baselineAt: codexCanon.baselineAt!,
    });
    expect(chronicle).toBe(codexCanon.events!.length);
    expect(issues.find((i) => i.subject === first.title)).toMatchObject({
      cause: "db-differs",
      field: "duplicate",
      visible: true,
    });
    expect(
      issues.find((i) => i.subject === "Only in the archive" && i.cause === "archive-only"),
    ).toBeTruthy();
    expect(issues.find((i) => i.cause === "unplaced")?.subject).toBe("Only in the archive");
  });
});

describe("organizations", () => {
  it("parses the Codex's built-in organization list", () => {
    const orgs = parseCodexOrgs(fs.readFileSync("public/codex/index.html", "utf8"));
    expect(orgs && orgs.length).toBeGreaterThan(20);
    expect(orgs!.some((o) => o.name === "Hidden Ones")).toBe(true);
    expect(parseCodexOrgs("<html></html>")).toBeNull();
  });

  it("matches by name or aka ignoring punctuation and a leading 'the'", () => {
    const res = compareOrganizations(
      [
        { id: "a", kind: "organization", name: "The Hidden Ones" },
        { id: "b", kind: "faction", name: "Only Archive Group" },
      ],
      [
        { name: "Hidden Ones", kind: "org", aka: [] },
        { name: "Codex Only Group", kind: "org", aka: [] },
      ],
    );
    expect(res.issues.map((i) => [i.subject, i.cause])).toEqual([
      ["Codex Only Group", "codex-only"],
      ["Only Archive Group", "archive-only"],
    ]);
  });
});

describe("settings and report", () => {
  it("reads device-local keys safely", () => {
    const states = readDeviceSettings({ getItem: (k) => (k === "scu-layout-mode" ? "pc" : null) });
    expect(states.find((s) => s.key === "scu-layout-mode")).toMatchObject({
      present: true,
      bytes: 2,
    });
    expect(states.find((s) => s.key === "scu-rq-idb-cache-v1")?.present).toBeNull();
    const throwing = readDeviceSettings({
      getItem: () => {
        throw new Error("blocked");
      },
    });
    expect(throwing.filter((s) => s.present === true)).toEqual([]);
  });

  it("finds this device's own Codex edits and the missing shared row", () => {
    const keys = localCodexEditKeys(
      JSON.stringify({ ed: { ev: { a: {} }, cast: {}, delEv: ["x"] } }),
    );
    expect(keys).toEqual(["ev", "delEv"]);
    expect(localCodexEditKeys("{bad")).toEqual([]);
    const issues = sharedSettingIssues({
      spoiler: { seal: "Some event", characters: true },
      codexEditsRow: false,
      localCodexEditKeys: keys,
    });
    expect(issues.map((i) => i.subject)).toEqual([
      "Story seal",
      "Spoiler masks",
      "codex_edits row",
      "Codex edits on this device",
    ]);
  });

  it("builds counts and a plain-text report", () => {
    const a = appliedArchive();
    const report = buildSyncReport({
      db: a.entities,
      mergedCharacters: a.entities,
      dbEvents: [],
      mergedEvents: [],
      edits: null,
      aliasNorms: a.aliasNorms,
      series: a.series,
      codexOrgs: [{ name: "Hidden Ones", kind: "org", aka: [] }],
      baselineAt: codexCanon.baselineAt!,
    });
    expect(report.counts.canonCharacters).toBe(codexCanon.cast.length);
    expect(report.counts.dbCharacters).toBe(codexCanon.cast.length);
    expect(report.counts.byCause["db-missing"]).toBe(0);
    const text = formatSyncReport(report, { devices: readDeviceSettings(null) });
    expect(text).toContain("SCU sync check");
    expect(text).toContain("0019 Lore update of 16 Dec: Applied");
    expect(text).toContain("Device-local settings");
  });
});
