#!/usr/bin/env node
// Extracts grounded, verbatim ability/power/skill clues from lore-export/*.pdf.json
// and src/generated/story-dossiers.json into src/generated/pdf-lore-clues.json.
// Never invents quotes, tiers, or abilities — every entry preserves its exact source.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const loreDir = resolve(root, "src/data/lore-export-raw");
const dossiersPath = resolve(root, "src/generated/story-dossiers.json");
const canonPath = resolve(root, "src/generated/codex-canon.json");
const outPath = resolve(root, "src/generated/pdf-lore-clues.json");

// Mirrors CHARACTER_ALIAS_MAP in src/lib/adminLoreSync.ts (key -> canonical lowercase name).
const ALIAS_MAP = {
  "silas eldercrest": "silas duskmoor",
  "silas aldercrest": "silas duskmoor",
  "khalid ibn kharif": "khalid",
  "khalid ibn sharif": "khalid",
  "khalid el mansur": "khalid",
  "ethan thorne": "ethan",
  robin: "ethan",
  "zaynab al-ahd": "issabela al-ahd",
  zaynab: "issabela al-ahd",
  "nasab ibn khalil": "francisco",
  kelvan: "khalid",
  "alt david": "alter david",
  "covenant leader": "alter david",
  "agnus el-mansur": "altan el-mansur",
  "fahad duskmoor": "rowan colloway",
  "liam aldercrest": "eldrich aldercrest",
  "rohan aldercrest": "damian brown",
  robi: "elizah",
  vanguard: "derek miles",
  "alter ethan": "alt ethan",
  rowan: "rowan colloway",
  "rowan duskmoor": "rowan colloway",
  "rowan calloway": "rowan colloway",
  victor: "william victor",
  hisam: "hisham",
  ravenblade: "valeria",
  bunny: "ethan",
  zayn: "zayn hayes",
  jubayer: "zayn hayes",
  marufa: "xinea",
  nyxia: "xinea",
  "nyxia vale": "xinea",
  nawshin: "valeria",
  nisha: "nilanjona",
  ela: "grace",
  rafi: "weston hale",
  weston: "weston hale",
  rohan: "damian brown",
  fahad: "rowan colloway",
  sammam: "samuel sterling",
  ghost: "samuel sterling",
  tamim: "david",
  dawood: "david",
  luba: "maliha",
  ariyan: "aariz maddox",
  nusrat: "saya",
  madhobi: "nytheris",
  humayra: "amaya",
  shakti: "yoshiko arashi",
  rifat: "derek miles",
  john: "dorian cross",
  "john liam": "dorian cross",
  liam: "eldrich aldercrest",
  agnus: "altan el-mansur",
  mubasshir: "evan grant",
  aeric: "aeric valenheart",
  "alistair graye": "alistair quinn",
  maverick: "sean stone",
  shina: "shina nasrin",
  "major general stitch": "stitch",
  jessy: "asetra",
  "anna la sarta": "anna al-ahd",
  "zaan al-murad": "zaan",
  mashiho: "mashiho kurohana",
  kazumi: "kazumi kurahana",
  "kurahana kazumi": "kazumi kurahana",
  ayaan: "ayaan siddique",
  issabela: "issabela al-ahd",
  ayman: "ayaan siddique",
  echan: "ethan",
  pristine: "elizabeth pristine",
  elina: "elina quins",
  arashi: "kensho arashi",
  "the guardian": "steven aldercrest",
  mephistopheles: "mephisto",
  ramij: "ramiz al-ahd",
};

const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const clip = (s, n = 220) => {
  const t = String(s || "").replace(/\s+/g, " ").trim();
  return t.length <= n ? t : t.slice(0, n - 1).trimEnd() + "…";
};

const POWER_RE =
  /\b(kinesis|magic|manipulat|alter\w*\s+minds?|minds?\s+alter\w*|memor(?:y|ies)\s+alter\w*|teleport|portal|shadow\s+step|blue\s+flame|flame|pyro|cryo|ice\s+(?:power|magic|blast)|hydro|water\s+(?:power|magic|guardian)|tide|wind\s+(?:surge|power|magic)|aero|lightning|astrapo|thunder|earth\s+(?:power|magic|awakening|guardian)|blood\s+magic|hemokinesis|sanguine|blood\s+resonance|blood\s+regeneration|poison|venom|curse[ds]?|kara\s+yazg|ofuda|talisman|shish[ōo]jutsu|dagger\s+specialist|daggers,\s*sword|sword\s*(?:smanship|mastery|technique)|blades?\s+arts?|weapon\s+mastery|martial|combat\s+identity|structural\s+warfare|softcore|hardened\s+tie|silent\s+kill|stealth|assassin|serum|ichor|a-iv|anthony\s+chip|sentinel\s+frame|tech\s+genius|oneiro|nightmare|memory\s+manipulat|fear\s+bloom|time\s+run|dimensional\s+run|black\s+box|king\s+card|card\s+magic|pact\s+summon|chaos\s+(?:mind|break|command)|qahr\s+al-wujud|gladiokinesis|call\s+of\s+sharpness|aether|judgement|golden\s+eye|golden\s+court|divine\s+healing|guardian|omni-ergon|regenerat\w*|predator\s+sense|ghost\s+sense|threat\s+threading|bestiakinesis|hyperkinesis|raven\s+arts|vampiric|pure\s+dragon|dragon\s+blood|abyssal\s+blood|umbrakinesis|white\s+lightning|lament\s+bite|azure\s+revenant|vessel\s+shift)\b/i;

// Ordered branch inference rules based solely on explicit keyword presence in the clue text.
const BRANCH_RULES = [
  [/aether/i, { branch: "Aether", sector: "ability", tier: "Godly" }],
  [/judgement|golden court|golden eye|divine healing/i, { branch: "Judgement", sector: "ability", tier: "Godly" }],
  [/white lightning|time run/i, { branch: "Time", sector: "ability", tier: "Exceptional" }],
  [/qahr al-wujud/i, { branch: "Order", sector: "ability", tier: "Laws" }],
  [/chaos\s+(?:mind|break|command|magic)/i, { branch: "Chaos", sector: "ability", tier: "Laws" }],
  [/mind\w*\s+alter|alter\w*\s+mind|memory\s+(?:alter|manipulat)|oneiro|nightmare|dream\s+(?:dominion|collapse|magic)/i, { branch: "Mind and Dream", sector: "ability", tier: "Laws" }],
  [/portal|dimensional run|rift|void|teleport/i, { branch: "Space", sector: "ability", tier: "Laws" }],
  [/black box|domain/i, { branch: "Domain Expansion", sector: "ability", tier: "Laws" }],
  [/curse[ds]?|kara yazg|lament\s+bite/i, { branch: "Curse", sector: "ability", tier: "Laws" }],
  [/guardian/i, { branch: "Guardians", sector: "ability", tier: "Primary" }],
  [/blue flame|pyro|flame|fire\b/i, { branch: "Fire", sector: "ability", tier: "Primary" }],
  [/hydro|cryo|water\s+(?:guardian|power|magic)|tide\b/i, { branch: "Water", sector: "ability", tier: "Primary" }],
  [/\bearth\b(?!\s+prime)/i, { branch: "Earth", sector: "ability", tier: "Primary" }],
  [/wind\s+(?:surge|power|magic)|aero|gale\b/i, { branch: "Air", sector: "ability", tier: "Primary" }],
  [/astrapo|lightning|thunder|electro/i, { branch: "Lightning", sector: "ability", tier: "Primary" }],
  [/shadow step|umbrakinesis|shadow\s+(?:blade|thread|magic|power)/i, { branch: "Shadow", sector: "ability", tier: "Primary" }],
  [/hemokinesis|sanguine|blood magic|blood resonance|blood regeneration|abyssal blood/i, { branch: "Blood", sector: "ability", tier: "Primary" }],
  [/bestiakinesis|predator sense|vampiric|raven\s+arts|pure\s+dragon|dragon\s+blood/i, { branch: "Beast", sector: "ability", tier: "Primary" }],
  [/poison|venom/i, { branch: "Venom", sector: "ability", tier: "Primary" }],
  [/card magic|pact summon|aldercrest magic|demonic magic|omni-ergon|arcane/i, { branch: "Arcane", sector: "ability", tier: "Primary" }],
  [/gladiokinesis|call of sharpness|hyperkinesis|kinetic/i, { branch: "Energy", sector: "ability", tier: "Primary" }],
  [/ghost sense|threat threading/i, { branch: "Resonance", sector: "ability", tier: "Primary" }],
  [/ichor|a-iv|serum|anthony chip|sentinel frame|tech genius/i, { branch: "Tech and Serum", sector: "skill", tier: "Skills" }],
  [/ofuda|talisman|shish[ōo]jutsu|cursed-weapon binding/i, { branch: "Seal Arts", sector: "skill", tier: "Skills" }],
  [/daggers?,\s*sword|dagger\s+specialist|swordsmanship|katana|fate draw|blade\s+arts|weapon\s+mastery/i, { branch: "Blade Arts", sector: "skill", tier: "Skills" }],
  [/silent kill|assassin|stealth/i, { branch: "Assassin Arts", sector: "skill", tier: "Skills" }],
  [/martial|structural warfare|softcore|hardened tie|vanguard\s+pistol|combat\s+identity/i, { branch: "Soldier Arts", sector: "skill", tier: "Skills" }],
];

const inferBranch = (text) => {
  for (const [re, meta] of BRANCH_RULES) {
    if (re.test(text)) return meta;
  }
  return { branch: "From the Archive", sector: "ability", tier: "Skills" };
};

const canon = JSON.parse(readFileSync(canonPath, "utf8"));
const dossiers = JSON.parse(readFileSync(dossiersPath, "utf8"));

// Find the closest canon group match by name/leaf/holder token overlap.
const findCanonGroup = (text, holderName) => {
  const low = norm(text);
  const holderNorm = norm(holderName);
  const holderCanon = ALIAS_MAP[holderNorm] || holderNorm;
  // Exact group name or leaf name match inside the clue text first
  let best = null;
  let bestScore = 0;
  for (const g of canon.groups) {
    const gNorm = norm(g.name);
    let score = 0;
    if (gNorm.length >= 4 && low.includes(gNorm)) score += 10;
    if (g.name === "Covenant Mind Alteration" && /alter\w*\s+minds?|mind\s+alter|memory\s+alter/.test(low)) {
      score += 8;
    }
    for (const lf of g.leaves || []) {
      const lNorm = norm(lf);
      if (lNorm.length >= 5 && low.includes(lNorm)) score += 6;
    }
    const hasHolder = (g.holders || []).some((h) => {
      const hn = norm(h);
      const hc = ALIAS_MAP[hn] || hn;
      return hn === holderNorm || hc === holderCanon;
    });
    if (hasHolder && score > 0) score += 3;
    if (score > bestScore) {
      bestScore = score;
      best = g;
    }
  }
  return bestScore >= 6 ? best : null;
};

const clues = [];
const seen = new Set();

const addClue = (item) => {
  const key = `${norm(item.character)}::${item.source}::${norm(item.clueText).slice(0, 48)}`;
  if (seen.has(key)) return;
  seen.add(key);

  const rawNorm = norm(item.character);
  const aliasTarget = ALIAS_MAP[rawNorm] && ALIAS_MAP[rawNorm] !== rawNorm ? ALIAS_MAP[rawNorm] : null;
  const matchedGroup = findCanonGroup(item.clueText + " " + (item.quote || ""), item.character);
  const inferred = matchedGroup
    ? {
        branch: matchedGroup.branch,
        sector: matchedGroup.tier === "Skills" ? "skill" : matchedGroup.tier === "Roles" ? "role" : "ability",
        tier: matchedGroup.tier,
      }
    : inferBranch(item.clueText + " " + (item.quote || ""));

  clues.push({
    character: item.character,
    aliasOf: aliasTarget,
    source: item.source,
    sourceKind: item.sourceKind,
    suggestedAbility: matchedGroup ? matchedGroup.name : null,
    suggestedBranch: inferred.branch,
    suggestedSector: inferred.sector,
    suggestedTier: inferred.tier,
    clueText: clip(item.clueText, 240),
    quote: clip(item.quote, 220),
  });
};

// 1. All explicit "Abilities:" sections from story-dossiers.json (23 canon dossiers).
for (const [name, entry] of Object.entries(dossiers)) {
  const m = (entry?.story || "").match(/^Abilities:\s*(.+)$/m);
  if (!m) continue;
  addClue({
    character: name,
    source: "story-dossiers.json",
    sourceKind: "dossier",
    clueText: m[1].trim(),
    quote: `Abilities: ${m[1].trim()}`,
  });
}

// 2. Character descriptions & updates from lore-export/*.pdf.json
const pdfFiles = readdirSync(loreDir)
  .filter((f) => f.endsWith(".pdf.json"))
  .sort();

for (const file of pdfFiles) {
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(join(loreDir, file), "utf8"));
  } catch {
    continue;
  }
  const pdfName = parsed.file || file.replace(/\.json$/, "");

  for (const e of parsed.entities || []) {
    if (e.kind !== "character") continue;
    const desc = String(e.description || "").trim();
    const quote = String(e.quote || "").trim();
    if (!desc || !POWER_RE.test(desc)) continue;
    // Skip generic boilerplate with no character name
    if (!e.name || e.name.length > 48) continue;
    addClue({
      character: e.name.trim(),
      source: pdfName,
      sourceKind: "pdf",
      clueText: desc,
      quote: quote || desc,
    });
  }

  for (const u of parsed.updates || []) {
    const target = String(u.existing_name || "").trim();
    const facts = String(u.new_facts || "").trim();
    const quote = String(u.quote || "").trim();
    if (!target || !facts || !POWER_RE.test(facts)) continue;
    if (target.length > 48) continue;
    addClue({
      character: target,
      source: pdfName,
      sourceKind: "pdf",
      clueText: facts,
      quote: quote || facts,
    });
  }
}

mkdirSync(dirname(outPath), { recursive: true });
const payload = {
  generatedFrom: `${pdfFiles.length} PDF exports + ${Object.keys(dossiers).length} story dossiers`,
  pdfCount: pdfFiles.length,
  dossierCount: Object.keys(dossiers).length,
  clues,
};
writeFileSync(outPath, JSON.stringify(payload, null, 1) + "\n");
console.log(
  `build-pdf-lore-clues: ${clues.length} clues (${clues.filter((c) => c.sourceKind === "dossier").length} dossier, ${clues.filter((c) => c.sourceKind === "pdf").length} pdf) -> ${outPath}`,
);
