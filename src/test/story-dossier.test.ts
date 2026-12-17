import { describe, expect, it } from "vitest";
import fs from "node:fs";
import type { Tables } from "@/integrations/supabase/types";
import { unifiedEntities, withEntitySummaryDefaults } from "@/lib/entities";
import { canonCharacterId } from "@/lib/story-dataset";
import { buildCodexFeed } from "@/lib/codex-feed";
import {
  charactersNamingGroup,
  createCharacterResolver,
  linkStoryText,
  parseStoryDossier,
  readStoryDossier,
  relationshipLinks,
  splitTopLevel,
} from "@/lib/story-dossier";
import storyFallback from "@/generated/story-dossiers.json";

type Entity = Tables<"entities">;
let n = 0;
const card = (over: Partial<Entity>): Entity =>
  withEntitySummaryDefaults({
    id: `00000000-0000-4000-9000-${String(++n).padStart(12, "0")}`,
    kind: "character",
    alias: null,
    ...over,
  });

const FALLBACK = storyFallback as Record<string, { story: string; status?: string }>;
const AARIZ_STORY = FALLBACK["Aariz Maddox"]!.story;

describe("story dossier parsing", () => {
  it("splits the summary and the known sections in canonical order", () => {
    const d = parseStoryDossier(AARIZ_STORY, "Alive");
    expect(d.summary).toMatch(/^“The Loud Boy and the Wolf Beneath”/);
    expect(d.sections.map((s) => s.key)).toEqual([
      "origin",
      "personality",
      "relationships",
      "abilities",
      "events",
      "quotes",
    ]);
    expect(d.status).toBe("Alive");
    const rel = d.sections.find((s) => s.key === "relationships")!;
    expect(rel.items).toContain("Ethan (teacher; sent him away)");
    expect(rel.items).toContain("half-brother Ayo");
  });

  it("drops empty sections and keeps the written abilities heading", () => {
    const d = parseStoryDossier(
      "Tagline.\n\nOrigin:\n\nAbilities by season: S1 none; S2 wind.\n\nKey quotes: “A; B.”",
    );
    expect(d.sections.map((s) => s.key)).toEqual(["abilities", "quotes"]);
    expect(d.sections[0]!.label).toBe("Abilities by season");
    expect(d.sections[1]!.items).toEqual(["“A; B.”"]);
  });

  it("splits only on top-level semicolons", () => {
    expect(splitTopLevel("Xinea (ex; she ended it); later her good friend.")).toEqual([
      "Xinea (ex; she ended it)",
      "later her good friend",
    ]);
  });

  it("returns null when a card has no narrative dossier (no placeholder lore)", () => {
    expect(readStoryDossier(card({ name: "Nobody", stats: {} }))).toBeNull();
    expect(
      readStoryDossier(card({ name: "Nobody", stats: { dossier: { all: { status: "Alive" } } } })),
    ).toBeNull();
    expect(readStoryDossier(card({ kind: "organization", name: "The Thread" }))).toBeNull();
  });

  it("reads stats.dossier.all and falls back to the migration text only for canon-only rows", () => {
    const own = readStoryDossier(
      card({ name: "Aariz Maddox", stats: { dossier: { all: { story: "Own text." } } } }),
    );
    expect(own?.summary).toBe("Own text.");
    // an archive card without a story is not filled from the export (staff may have cleared it)
    expect(readStoryDossier(card({ name: "Aariz Maddox", stats: {} }))).toBeNull();
    const canonOnly = readStoryDossier({
      id: canonCharacterId("Aariz Maddox"),
      name: "Aariz Maddox",
      kind: "character",
      stats: {},
    });
    expect(canonOnly?.sections.length).toBeGreaterThan(3);
  });

  it("the exported fallback matches migration 0019", () => {
    const sql = fs.readFileSync("drizzle/migrations/0019_lore_update_16_dec.sql", "utf8");
    expect(Object.keys(FALLBACK)).toHaveLength(37);
    for (const [, v] of Object.entries(FALLBACK)) {
      const probe = v.story.slice(0, 40).replace(/'/g, "''");
      expect(sql.includes(JSON.stringify(probe).slice(1, -1))).toBe(true);
    }
  });
});

describe("relationship links", () => {
  const chars = unifiedEntities(
    [card({ name: "Aariz Maddox" }), card({ name: "Xinea" })],
    ["character"],
  );
  const resolve = createCharacterResolver(chars);
  const aariz = chars.find((c) => c.name === "Aariz Maddox")!;

  it("links Aariz's family to their cards", () => {
    const d = parseStoryDossier(AARIZ_STORY);
    const links = relationshipLinks(
      d.sections.find((s) => s.key === "relationships")!,
      resolve,
      aariz.id,
    )
      .flat()
      .filter((s) => s.target)
      .map((s) => s.target!.name);
    expect(links).toContain("Ayo");
    expect(links).toContain("Ethan Thorne");
    expect(links).toContain("Nur");
    const origin = linkStoryText("Mother Elara, a shapeshifter; father Julian.", resolve, aariz.id)
      .filter((s) => s.target)
      .map((s) => s.target!.name);
    expect(origin).toEqual(["Elara Maddox", "Julian Maddox"]);
  });

  it("links Evan to Xinea and keeps the rest as text", () => {
    const segs = linkStoryText("Xinea (ex; she ended it)", resolve);
    expect(segs[0]).toMatchObject({ text: "Xinea", target: { name: "Xinea" } });
    expect(segs.map((s) => s.text).join("")).toBe("Xinea (ex; she ended it)");
  });

  it("leaves unresolved names, quoted nicknames and the card itself as plain text", () => {
    const segs = linkStoryText("Colonel Biscuit; Aariz; Samuel (“Ghost Boy”)", resolve, aariz.id);
    expect(segs.map((s) => s.text).join("")).toBe("Colonel Biscuit; Aariz; Samuel (“Ghost Boy”)");
    const linked = segs.filter((s) => s.target).map((s) => s.text);
    expect(linked).toEqual(["Samuel"]);
  });
});

describe("groups and arcs named in the records", () => {
  const chars = unifiedEntities([card({ name: "Nur" })], ["character"]);
  const names = (g: { name: string; alias?: string }) =>
    charactersNamingGroup(g, chars).map((c) => c.name);

  it("finds the characters the canon names with the new organizations and arc", () => {
    expect(names({ name: "Forgotten Ones" })).toEqual(expect.arrayContaining(["Abbas", "Dirham"]));
    expect(names({ name: "The Unwritten" })).toContain("Isaac Ezekiel");
    expect(names({ name: "The seven families" })).toEqual(
      expect.arrayContaining(["Samuel Sterling", "Marcello Corvani", "Arvin"]),
    );
    expect(names({ name: "To the Darkness" })).toContain("Nur");
    // canon names nobody for The Thread yet: nothing is invented
    expect(names({ name: "The Thread" })).toEqual([]);
  });
});

describe("codex feed story dossiers", () => {
  it("sends parsed dossiers with Codex-name links, and nothing under the characters mask", () => {
    const aariz = card({
      name: "Aariz Maddox",
      stats: { dossier: { all: { story: AARIZ_STORY, status: "Alive" } } },
    });
    const entities = unifiedEntities([aariz], ["character"]);
    const base = {
      entities,
      series: [],
      abilities: [],
      staff: false,
      mode: "codex",
      modes: [],
    };
    const feed = buildCodexFeed(base);
    const story = feed.story?.["Aariz Maddox"];
    expect(story?.sections.map((s) => s.key)).toContain("relationships");
    const rel = story!.sections.find((s) => s.key === "relationships")!;
    expect(rel.links?.flat().some((s) => s.to === "Ayo")).toBe(true);
    const masked = buildCodexFeed({
      ...base,
      masked: { characters: true, abilities: false, archive: false, series: false },
    });
    expect(masked.story ?? {}).toEqual({});
  });
});
