#!/usr/bin/env node
/**
 * Exports the narrative character dossiers that migration 0019 writes into
 * entities.stats.dossier.all (section G of the 16 Dec lore update) to
 * src/generated/story-dossiers.json, so read-only `codex:char:` rows (canon characters with no
 * archive card yet) show the same dossier text. The migration stays the source of truth:
 * run `node scripts/export-story-dossiers.mjs` after changing it.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sql = readFileSync(resolve(root, "drizzle/migrations/0019_lore_update_16_dec.sql"), "utf8");

// One VALUES row per character: ('Name', ARRAY[...], ..., '{"story":...}'::jsonb | NULL::jsonb)
const ROW = /\n\s*\('((?:[^']|'')*)', ARRAY[\s\S]*?, ('(?:[^']|'')*'::jsonb|NULL::jsonb)\)[,\n]/g;
const out = {};
for (const m of sql.matchAll(ROW)) {
  const raw = m[2];
  if (raw.startsWith("NULL")) continue;
  const json = JSON.parse(raw.slice(1, -"'::jsonb".length).replace(/''/g, "'"));
  if (typeof json.story !== "string" || !json.story.trim()) continue;
  const keep = {};
  for (const k of ["story", "status", "codename", "organizations"]) {
    if (json[k] !== undefined) keep[k] = json[k];
  }
  out[m[1].replace(/''/g, "'")] = keep;
}

// Owner answers and retired names applied after 0019 (migration 0020 does the same in the
// database): exact text fixes per character, then retired draft/real names -> canon names.
const FIXES = JSON.parse(readFileSync(resolve(root, "src/lib/story-dossier-fixes.json"), "utf8"));
const RETIRED = JSON.parse(readFileSync(resolve(root, "src/lib/retired-names.json"), "utf8"));
for (const [name, pairs] of Object.entries(FIXES)) {
  const d = out[name];
  if (!d) continue;
  for (const [from, to] of pairs) if (!d.story.includes(to)) d.story = d.story.replace(from, to);
}
for (const d of Object.values(out)) {
  for (const [from, to] of RETIRED)
    d.story = d.story.replace(new RegExp(`(?<![\\p{L}\\p{N}])${from}(?![\\p{L}\\p{N}])`, "gu"), to);
}
writeFileSync(
  resolve(root, "src/generated/story-dossiers.json"),
  `${JSON.stringify(out, null, 1)}\n`,
);
console.log(`story dossiers: ${Object.keys(out).length}`);
