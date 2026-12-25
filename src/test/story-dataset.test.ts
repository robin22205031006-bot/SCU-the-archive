import fs from "node:fs";
import { describe, expect, it } from "vitest";
import entitiesJson from "../data/lore-export/entities.json";
import type { Tables } from "@/integrations/supabase/types";
import { unifiedEntities, withEntitySummaryDefaults } from "@/lib/entities";
import { codexCanon, codexCastName, CODEX_BASELINE } from "@/lib/codex-canon";
import { buildCodexFeed } from "@/lib/codex-feed";
import {
  archiveOnlyEvents,
  canonOnlyCharacterById,
  canonOnlyStubs,
  codexChronicle,
  hydrateStoryCharacter,
  isCanonOnlyId,
  mergeAliasWithCanon,
  mergeTimelineWithCodex,
  SUPERSEDED_TITLES,
} from "@/lib/story-dataset";
import { sanitizeCodexEdits } from "@/lib/codex-edits";
import { planCharacterPatch } from "@/lib/codex-sync";

type Entity = Tables<"entities">;
type TimelineEvent = Tables<"timeline_events">;

let n = 0;
const card = (over: Partial<Entity>): Entity =>
  withEntitySummaryDefaults({
    id: `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`,
    kind: "character",
    alias: null,
    role: null,
    status: "Alive",
    category: null,
    image_url: null,
    abilities: [],
    stats: {},
    locked_fields: [],
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    ...over,
  } as Partial<Entity>);

/** An archive like the live one: the bundled export, a few duplicate/alias cards, archive extras. */
function sampleArchive(): Entity[] {
  const base = (entitiesJson as Array<Partial<Entity>>)
    .filter((e) => e.kind === "character")
    .map((e) => card({ name: e.name ?? "", alias: e.alias ?? null, status: e.status ?? "Alive" }));
  return [
    ...base,
    card({ name: "Ethan Thorne", status: "Dead" }), // duplicate of Ethan by the alias map
    card({ name: "Nyxia" }), // codename card of Xinea
    card({ name: "Omen" }), // codename card of Elizah: the Codex counts it as Elizah
    card({ name: "Grace", role: "angel", status: "Retired" }),
    card({ name: "Zz Archive Only", description: "Only in the archive." }),
  ];
}

/** Runs the real Codex head bridge (codex/bridge-head.js) against a feed; returns the Codex cast. */
function codexCastAfterMerge(feed: unknown): string[] {
  const src = fs.readFileSync("codex/bridge-head.js", "utf8");
  const store: Record<string, string> = {};
  const parent = { __SCU_CODEX_FEED__: feed, __SCU_CODEX_HOST__: { motion: true } };
  const win: Record<string, unknown> = {
    parent,
    addEventListener: () => {},
    removeEventListener: () => {},
    localStorage: {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => {
        store[k] = v;
      },
    },
  };
  new Function("window", src)(win);
  const CAST = codexCanon.cast.map((c) => [
    c.name,
    c.realName,
    c.codename,
    c.bloodline,
    c.desc,
    c.group,
  ]);
  (win["__codexHook"] as (stage: string, ctx: unknown) => void)("cast", { CAST });
  return CAST.map((r) => r[0] as string);
}

describe("unified story dataset", () => {
  it("gives every style the same character count as the Codex", () => {
    const shown = unifiedEntities(sampleArchive(), ["character"]);
    const feed = buildCodexFeed({
      entities: shown,
      series: [],
      abilities: [],
      staff: false,
      mode: "codex",
      modes: [],
    });
    const codex = codexCastAfterMerge(feed);
    // Classic, Nexus, Manga and Minimal all list entitiesQuery(["character"]) = unifiedEntities.
    expect(shown.length).toBe(codex.length);
    expect(new Set(codex).size).toBe(codex.length);
    // every canon character is present, plus the archive-only card
    for (const c of codexCanon.cast) expect(codex).toContain(c.name);
    expect(codex).toContain("Zz Archive Only");
    expect(shown.some((e) => e.name === "Zz Archive Only")).toBe(true);
  });

  it("never shows a person twice", () => {
    const shown = unifiedEntities(sampleArchive(), ["character"]);
    const perCast = new Map<string, number>();
    for (const e of shown) {
      const cast = codexCastName(e.name, e.alias) ?? `archive:${e.name}`;
      perCast.set(cast, (perCast.get(cast) ?? 0) + 1);
    }
    expect([...perCast].filter(([, v]) => v > 1)).toEqual([]);
    expect(new Set(shown.map((e) => e.id)).size).toBe(shown.length);
    // the duplicate Ethan card folded into Ethan; codename cards folded too
    expect(shown.some((e) => e.name === "Ethan Thorne" && !isCanonOnlyId(e.id))).toBe(false);
    expect(shown.some((e) => e.name === "Omen")).toBe(false);
  });

  it("adds canon characters with no card as read-only canon entries", () => {
    const shown = unifiedEntities([card({ name: "Ethan" })], ["character"]);
    expect(shown).toHaveLength(codexCanon.cast.length);
    const canonOnly = shown.filter((e) => isCanonOnlyId(e.id));
    expect(canonOnly).toHaveLength(codexCanon.cast.length - 1);
    const grace = canonOnly.find((e) => e.name === "Grace")!;
    expect(canonOnlyCharacterById(grace.id)?.name).toBe("Grace");
    expect(grace.status).toBe("Alive");
    expect(grace.alias).toBe("Bearer of Athena’s Judgement");
    // a reader who cannot read archive characters gets no canon characters either
    expect(unifiedEntities([], ["character"])).toEqual([]);
    expect(canonOnlyStubs([])).toEqual([]);
  });

  it("lets the canon win on contradictions but keeps every staff-locked field", () => {
    const ethan = hydrateStoryCharacter(
      card({ name: "Ethan", status: "Dead", description: "" }),
      true,
    );
    expect(ethan.status).toBe("Alive"); // dies at the Redline 1 ending, restored by Grace
    expect(ethan.alias?.startsWith("Gale Warden")).toBe(true);
    expect(ethan.description.length).toBeGreaterThan(50);

    const damian = hydrateStoryCharacter(
      card({ name: "Damian Brown", alias: "Rohan Aldercrest · The Arcane Tactician" }),
    );
    // 0021 ruling: the retired real name Rohan Aldercrest is dropped from the title
    expect(damian.alias).toBe("The Card Mage");

    const lockedCard = card({
      name: "Damian Brown",
      alias: "The Arcane Tactician",
      status: "Alive",
      description: "Staff text.",
      role: "Support",
      stats: { real_name: "Custom" },
      locked_fields: ["alias", "status", "description", "stats"],
    });
    const locked = hydrateStoryCharacter(lockedCard, true);
    expect(locked.alias).toBe("The Arcane Tactician");
    expect(locked.status).toBe("Alive");
    expect(locked.description).toBe("Staff text.");
    expect(locked.stats).toEqual({ real_name: "Custom" });
    expect(locked.role).toBe("Support");

    // hand-entered text is kept below the canon text, never dropped
    const grace = hydrateStoryCharacter(
      card({ name: "Grace", description: "Archive note." }),
      true,
    );
    expect(grace.description.endsWith("Archive note.")).toBe(true);
    // the Codex shows locked archive fields too
    const feed = buildCodexFeed({
      entities: [lockedCard],
      series: [],
      abilities: [],
      staff: false,
      mode: "codex",
      modes: [],
    });
    expect(feed.characters[0]).toMatchObject({
      locked: ["title", "text", "status", "realName"],
      title: "The Arcane Tactician",
      text: "Staff text.",
      status: "alive",
    });
  });

  it("keeps archive alias parts the canon does not retire", () => {
    expect(
      mergeAliasWithCanon(
        "Nyxia · Marufa",
        { name: "Xinea", codename: "Nyxia, Nyxia Prime" },
        "Xinea",
      ),
    ).toBe("Nyxia · Nyxia Prime · Marufa");
  });

  it("ships every canon character in migration 0018, never deleting or touching locks", () => {
    const sql = fs.readFileSync("drizzle/migrations/0018_unified_story_dataset.sql", "utf8");
    // characters named or added by the 12-16 Dec update ship in 0019 (0018 is never edited)
    const later = fs.readFileSync("drizzle/migrations/0019_lore_update_16_dec.sql", "utf8");
    const post0019 = new Set([
      "Mrs. Okoro",
      "Mr. Adeyemi",
      "Mr. Haldane",
      "Big Joseph",
      "Kwabena",
      "Leo Mensah",
    ]);
    for (const c of codexCanon.cast) {
      if (post0019.has(c.name)) continue;
      const row = `('${c.name.replace(/'/g, "''")}', ARRAY[`;
      expect(sql.includes(row) || later.includes(row)).toBe(true);
    }
    for (const titles of Object.values(SUPERSEDED_TITLES))
      for (const t of titles) expect(sql).toContain(`'${t.replace(/'/g, "''")}'`);
    expect(sql).toContain("NOT ('alias' = ANY (locked))");
    expect(sql).toContain("NOT ('status' = ANY (locked))");
    expect(sql).toContain("NOT ('description' = ANY (locked))");
    expect(sql).not.toMatch(/\b(DELETE FROM public\.entities|DROP TABLE|TRUNCATE)\b/);
    expect(sql).not.toMatch(/SET locked_fields/);
  });
});

describe("lore update of 12-16 Dec 2026 (migration 0019)", () => {
  const sql = fs.readFileSync("drizzle/migrations/0019_lore_update_16_dec.sql", "utf8");

  it("renames placeholder cards and marks the new canon deaths, respecting locks", () => {
    for (const [name, old] of [
      ["Takamori", "pride"],
      ["Idris", "maverick #3"],
      ["Amane", "arashi's wife"],
      ["Balam", "the judgement bearer"],
    ]) {
      expect(sql).toContain(`('${name}', ARRAY[`);
      expect(sql).toContain(`ARRAY['${old!.replace(/'/g, "''")}']`);
    }
    const dead = codexCanon.cast.filter((c) => c.status === "dead").map((c) => c.name);
    for (const n of ["Niharo", "Jada", "Isaac Ezekiel", "Anna", "Elara Maddox", "Ansel"])
      expect(dead).toContain(n);
    expect(sql).toContain("NOT ('name' = ANY (locked))");
    expect(sql).toContain("NOT ('status' = ANY (locked))");
    expect(sql).toContain("NOT ('description' = ANY (locked))");
    expect(sql).toContain("NOT ('stats' = ANY (locked))");
    expect(sql).toContain("NOT ('alias' = ANY (locked))");
    expect(sql).not.toMatch(/\b(DELETE FROM public\.entities|DROP TABLE|TRUNCATE)\b/);
    expect(sql).not.toMatch(/SET locked_fields/);
  });

  it("keeps Robin's rulings in the Chronicle", () => {
    const ev = (t: string) => codexCanon.events!.find((e) => e.title === t)!;
    // Matches current codex-canon.json event text for Between Worlds 2
    expect(ev("The legends return").text).toContain("Damian uses the King card");
    expect(ev("The legends return").text).not.toContain("Aeric");
    expect(ev("Ethan ends Isaac").text).not.toContain("except the witches");
    expect(codexCanon.cast.find((c) => c.name === "Tedmond Duskmoor")?.status).toBe("alive");
    expect(codexCanon.cast.find((c) => c.name === "Nur")?.desc).toContain("To the Darkness");
  });
});

describe("shared timeline", () => {
  const row = (over: Partial<TimelineEvent>): TimelineEvent => ({
    id: "11111111-1111-4111-8111-111111111111",
    title: "",
    era: null,
    series: null,
    description: "",
    impact: 5,
    sort_order: 1,
    source: null,
    created_at: "2026-01-01T00:00:00.000Z",
    ...over,
  });

  it("shows the Codex Chronicle and the archive's own events once each", () => {
    const first = codexCanon.events![0]!;
    const rows = [
      row({ title: first.title }), // older copy of a Chronicle event: hidden
      row({ id: "22222222-2222-4222-8222-222222222222", title: "Archive only event" }),
      row({
        id: "33333333-3333-4333-8333-333333333333",
        title: first.title,
        created_at: "2099-01-01T00:00:00.000Z", // staff edit after the baseline: kept
      }),
    ];
    const merged = mergeTimelineWithCodex(rows);
    expect(merged.filter((e) => isCanonOnlyId(e.id))).toHaveLength(codexCanon.events!.length);
    expect(merged.some((e) => e.title === "Archive only event")).toBe(true);
    expect(merged.filter((e) => e.id === rows[0]!.id)).toHaveLength(0);
    expect(merged.some((e) => e.id === rows[2]!.id)).toBe(true);
    expect(archiveOnlyEvents(rows).map((e) => e.title)).toEqual(["Archive only event"]);
    expect(CODEX_BASELINE < "2099").toBe(true);
  });

  it("applies the Codex's shared event edits", () => {
    const first = codexCanon.events![0]!;
    const second = codexCanon.events![1]!;
    const list = codexChronicle({
      ev: { [first.title]: { x: "Edited text." } },
      delEv: [second.title],
      newEv: [{ k: "n1", after: first.title, ev: { t: "New event", y: "2026", e: "sentinels" } }],
    });
    expect(list[0]!.text).toBe("Edited text.");
    expect(list[1]!.title).toBe("New event");
    expect(list.some((e) => e.title === second.title)).toBe(false);
  });
});

describe("Codex edit write-through", () => {
  it("shares only story edits, sanitized", () => {
    const out = sanitizeCodexEdits({
      deaths: { Ethan: "Ethan dies" },
      drafts: [{ id: "d1" }],
      ["__proto__"]: { polluted: true },
      ev: { a: { x: "y".repeat(20_000) } },
    }) as Record<string, unknown>;
    expect(Object.keys(out).sort()).toEqual(["deaths", "ev"]);
    expect((out["ev"] as Record<string, { x: string }>)["a"]!.x.length).toBe(8000);
  });

  it("writes real names and bloodlines to the fields every dossier reads", () => {
    const patch = planCharacterPatch(
      { alias: null, description: "", locked_fields: [], stats: { gender: "Male" } },
      { real: "Robin", blood: "Zaan" },
    );
    expect(patch).toEqual({
      stats: { gender: "Male", real_name: "Robin", bloodline: "Zaan" },
      locked_fields: ["stats"],
    });
  });
});
