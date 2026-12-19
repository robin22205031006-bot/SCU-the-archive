import type { Tables } from "@/integrations/supabase/types";
import { normalize } from "./lore-merge";
import { CODEX_BASELINE } from "./codex-canon";
import type { CodexStoryEdits } from "./story-dataset";

type Entity = Tables<"entities">;
export type GroupKind = "organization" | "clan" | "bloodline" | "faction";

export interface CodexOrgRecord {
  id: string;
  name: string;
  kind: "bloodline" | "clan" | "org" | "cult" | "faction" | "unsorted";
  aka: string[];
  house?: string;
  desc: string;
}

export const CANON_ORG_PREFIX = "codex:org:";

/** Codex canon organizations, bloodlines, clans, cults, and factions (mirroring codex/codex.base.html ORGS0). */
export const CODEX_ORGS: readonly CodexOrgRecord[] = [
  { id: "alahd", name: "Al-Ahd", kind: "bloodline", aka: ["The Oath"], house: "alahd", desc: "" },
  {
    id: "aldercrest",
    name: "Aldercrest",
    kind: "bloodline",
    aka: ["Crest of the Old Trees"],
    house: "aldercrest",
    desc: "",
  },
  { id: "beast", name: "Beast Clan", kind: "bloodline", aka: [], house: "", desc: "" },
  { id: "dragonic", name: "Dragonic", kind: "bloodline", aka: [], house: "dragonic", desc: "" },
  {
    id: "duskmoor",
    name: "Duskmoor",
    kind: "bloodline",
    aka: ["Duskmoor clan", "Duskmoors", "Moor of Twilight"],
    house: "duskmoor",
    desc: "",
  },
  {
    id: "elmansur",
    name: "El-Mansur",
    kind: "bloodline",
    aka: ["The Victorious"],
    house: "elmansur",
    desc: "",
  },
  { id: "elf", name: "Elf Clan", kind: "bloodline", aka: [], house: "", desc: "" },
  { id: "kara", name: "Kara", kind: "bloodline", aka: [], house: "kara", desc: "" },
  { id: "khalidb", name: "Khalid’s Bloodline", kind: "bloodline", aka: [], house: "", desc: "" },
  {
    id: "nine",
    name: "Nine Clans",
    kind: "bloodline",
    aka: ["The 9 bloodlines", "The 9 clans", "The Ancient Ones"],
    house: "",
    desc: "",
  },
  { id: "normanb", name: "Norman’s Bloodline", kind: "bloodline", aka: [], house: "", desc: "" },
  { id: "zaanb", name: "Zaan’s Bloodline", kind: "bloodline", aka: [], house: "", desc: "" },
  {
    id: "demon",
    name: "Demonic Clan",
    kind: "clan",
    aka: ["Demon clan"],
    house: "demon",
    desc: "",
  },
  { id: "kurohana", name: "Kurohana", kind: "clan", aka: [], house: "", desc: "" },
  { id: "spirit", name: "Spirit Clan", kind: "clan", aka: [], house: "", desc: "" },
  { id: "circo", name: "Circo del Miracolo", kind: "org", aka: [], house: "", desc: "" },
  { id: "defense", name: "Defense force", kind: "org", aka: [], house: "", desc: "" },
  {
    id: "ecap",
    name: "ECAP",
    kind: "org",
    aka: ["E.C.A.P.", "Enhanced Cognition & Applied Phenomena"],
    house: "",
    desc: "Stitch is its public chairperson; Victor held the real authority after 2005. ECAP and DEW both ran the Sentinels. Divisions (org breakdown): Medical and Mutation, Combat Tech, and Psychological, where Ethan’s psych file originated.",
  },
  {
    id: "hidden",
    name: "Hidden Ones",
    kind: "org",
    aka: ["The Hidden Ones"],
    house: "",
    desc: "Hidden Ones assassins are already active around 1455, when they kill Nasab. The modern camp is human-only; Valeria outranks Samuel there.",
  },
  {
    id: "forgotten",
    name: "Forgotten Ones",
    kind: "org",
    aka: ["The Forgotten Ones"],
    house: "",
    desc: "A community that included Dirham and Abbas, destroyed by the Ottomans. Not the Hidden Ones.",
  },
  {
    id: "unwritten",
    name: "The Unwritten",
    kind: "org",
    aka: ["Unwritten"],
    house: "",
    desc: "Isaac Ezekiel’s organisation.",
  },
  {
    id: "thread",
    name: "The Thread",
    kind: "org",
    aka: [],
    house: "",
    desc: "Ethan’s students plus the new generation; not the Sentinels. Members are undecided.",
  },
  {
    id: "iias",
    name: "Imperial Institute of Advanced Sciences",
    kind: "org",
    aka: [],
    house: "",
    desc: "",
  },
  { id: "newsent", name: "New Sentinels", kind: "org", aka: [], house: "", desc: "" },
  { id: "ottoman", name: "Ottoman Guards", kind: "org", aka: [], house: "", desc: "" },
  { id: "sentinels", name: "Sentinels", kind: "org", aka: ["OG Sentinels"], house: "", desc: "" },
  { id: "agency", name: "The agency", kind: "org", aka: [], house: "", desc: "" },
  { id: "theorg", name: "The org", kind: "org", aka: [], house: "", desc: "" },
  {
    id: "nullborn",
    name: "Nullborn",
    kind: "cult",
    aka: ["Nullborn cult"],
    house: "",
    desc: "Founded in 1417 by Al-Ahd and a second, secret clan. Its Rome cell ran from 1458 to 1461; later a Borgia puppet, until Anthony rebuilt it on “One mistake. One strike. No forgiveness.” Arashi refused its order to kill the child Xinea.",
  },
  {
    id: "corvt",
    name: "Corvani’s team",
    kind: "faction",
    aka: [],
    house: "",
    desc: "It has no name. It formed unplanned, from people acting solo against hybrids who later worked as a team, until Arvin brought the news of the seven families. Evan Grant’s money sponsors it in Redline.",
  },
  {
    id: "dew",
    name: "DEW",
    kind: "faction",
    aka: ["D.E.W.", "Division of Experimental Warfare", "The Old Order"],
    house: "",
    desc: "Built on the Old Order, active by 1682. Programs named in the org breakdown include the Errorcore Prototype (Khalid’s corrupted blood) and “Perfect Sentinels”.",
  },
  {
    id: "hwks",
    name: "HWKS",
    kind: "faction",
    aka: ["H.A.W.K.S.", "Hybrid Warfare and Kinetic Specialists"],
    house: "",
    desc: "Founded in the mid-1970s by Sean Stone, a British captain of 43; it ends with Maverick #1’s death.",
  },
  {
    id: "sevenfam",
    name: "The seven families",
    kind: "faction",
    aka: ["Seven families"],
    house: "",
    desc: "Ultimate human villains, modelled on real banking dynasties. They killed Mira and Corvani. Their names and the third leader are not decided.",
  },
  { id: "nezha", name: "Nezha", kind: "faction", aka: ["The Observers"], house: "", desc: "" },
  { id: "rab", name: "RAB", kind: "faction", aka: ["Elite unit"], house: "", desc: "" },
  { id: "redline", name: "Redline", kind: "faction", aka: [], house: "", desc: "" },
  {
    id: "covenant",
    name: "The Covenant",
    kind: "unsorted",
    aka: ["Covenant"],
    house: "",
    desc: "Founded around the Season 1 window by Alt David, not from DEW. Its sigil is six-pointed (Man, Machine, Spirit, Blood, Mind, Void); its creed is “One Mind, One Motion”; Ethereal Splicing.",
  },
  {
    id: "obsidians",
    name: "The Obsidians",
    kind: "unsorted",
    aka: ["The Umbral", "Umbral"],
    house: "",
    desc: "",
  },
];

export function codexOrgKindToEntityKind(kind: string | null | undefined): GroupKind {
  switch ((kind ?? "").toLowerCase()) {
    case "bloodline":
    case "house":
      return "bloodline";
    case "clan":
      return "clan";
    case "faction":
    case "cult":
    case "unsorted":
      return "faction";
    default:
      return "organization";
  }
}

const orgKey = (s: string) =>
  normalize(String(s || "").replace(/[\u2018\u2019]/g, "'")).replace(/^the\s+/, "");

const slug = (s: string) =>
  orgKey(s)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Resolve the live Codex org list: shared staff edits in `codex_edits.orgs` win over built-in defaults. */
export function resolveCodexOrgs(edits?: CodexStoryEdits | null): CodexOrgRecord[] {
  const raw = edits?.["orgs"];
  if (Array.isArray(raw) && raw.length > 0) {
    const out: CodexOrgRecord[] = [];
    for (const item of raw) {
      if (!item || typeof item !== "object" || Array.isArray(item)) continue;
      const o = item as Record<string, unknown>;
      const name = typeof o["name"] === "string" ? o["name"].trim() : "";
      if (!name) continue;
      out.push({
        id: typeof o["id"] === "string" && o["id"].trim() ? o["id"].trim() : slug(name) || name,
        name,
        kind: (typeof o["kind"] === "string" ? o["kind"] : "org") as CodexOrgRecord["kind"],
        aka: Array.isArray(o["aka"])
          ? o["aka"].filter((a): a is string => typeof a === "string" && !!a.trim())
          : [],
        house: typeof o["house"] === "string" ? o["house"] : "",
        desc: typeof o["desc"] === "string" ? o["desc"].trim() : "",
      });
    }
    if (out.length) return out;
  }
  return [...CODEX_ORGS];
}

function orgIndex(list: readonly CodexOrgRecord[]): Map<string, CodexOrgRecord> {
  const map = new Map<string, CodexOrgRecord>();
  for (const o of list) {
    for (const cand of [o.name, ...o.aka]) {
      const k = orgKey(cand);
      if (k && !map.has(k)) map.set(k, o);
    }
  }
  return map;
}

export function canonOrgId(o: Pick<CodexOrgRecord, "id" | "name">): string {
  return `${CANON_ORG_PREFIX}${slug(o.id || o.name) || "group"}`;
}

export function canonOnlyOrg(o: CodexOrgRecord): Entity {
  return {
    id: canonOrgId(o),
    kind: codexOrgKindToEntityKind(o.kind),
    name: o.name,
    alias: o.aka.length ? o.aka.join(" · ") : null,
    role: o.kind === "cult" ? "Cult" : o.kind === "unsorted" ? "Group" : null,
    status: "Active",
    category: null,
    description: o.desc,
    image_url: null,
    abilities: [],
    beast_traits: [],
    character_tier: null,
    animation_style: null,
    theme_color: null,
    accent_glow: null,
    card_theme: null,
    stats: {},
    parent_id: null,
    locked_fields: [],
    model_3d_url: null,
    sketches: [],
    theme_song_url: null,
    created_at: CODEX_BASELINE,
    updated_at: CODEX_BASELINE,
  };
}

export function canonOnlyOrgById(id: string, edits?: CodexStoryEdits | null): Entity | null {
  if (!id.startsWith(CANON_ORG_PREFIX)) return null;
  const hit = resolveCodexOrgs(edits).find((o) => canonOrgId(o) === id);
  return hit ? canonOnlyOrg(hit) : null;
}

/** Hydrate one archive group entity with the most updated Codex org record (unless locked in the archive). */
export function hydrateGroupWithCodex<T extends Entity>(
  entity: T,
  edits?: CodexStoryEdits | null,
  full = false,
  preIndex?: Map<string, CodexOrgRecord>,
): T {
  if (
    entity.kind === "character" ||
    entity.id.startsWith(CANON_ORG_PREFIX) ||
    entity.id.startsWith("codex:")
  )
    return entity;
  const idx = preIndex ?? orgIndex(resolveCodexOrgs(edits));
  const cands = [entity.name, ...(entity.alias ?? "").split(/\s*[·,/]\s*/)].filter(Boolean);
  let hit: CodexOrgRecord | undefined;
  for (const c of cands) {
    hit = idx.get(orgKey(c));
    if (hit) break;
  }
  if (!hit) return entity;

  const locked = new Set(entity.locked_fields ?? []);
  const next: T = { ...entity };
  let changed = false;

  if (!locked.has("alias") && hit.aka.length) {
    const merged: string[] = [];
    const seen = new Set<string>();
    const add = (s: string) => {
      const t = s.trim();
      const k = orgKey(t);
      if (!t || !k || k === orgKey(entity.name) || seen.has(k)) return;
      seen.add(k);
      merged.push(t);
    };
    hit.aka.forEach(add);
    (entity.alias ?? "").split(/\s*[·,]\s*/).forEach(add);
    const alias = merged.length ? merged.join(" · ") : null;
    if (alias !== entity.alias) {
      next.alias = alias;
      changed = true;
    }
  }
  if (!locked.has("description") && hit.desc) {
    const own = (entity.description ?? "").trim();
    if (!own) {
      if (full || !entity.description) {
        next.description = hit.desc;
        changed = true;
      }
    } else if (full && !normalize(own).includes(normalize(hit.desc))) {
      next.description = `${hit.desc}\n\n${own}`;
      changed = true;
    }
  }
  return changed ? next : entity;
}

/**
 * Unify archive group rows (`organization`, `clan`, `bloodline`, `faction`) with the most updated
 * Codex org directory (incl. `codex_edits.orgs`), appending any Codex orgs missing from the DB
 * that match the requested `kinds`.
 */
export function mergeGroupsWithCodex<T extends Entity>(
  raw: readonly T[],
  kinds: readonly string[],
  edits?: CodexStoryEdits | null,
): T[] {
  const wantKinds = new Set(kinds);
  const orgs = resolveCodexOrgs(edits);
  const idx = orgIndex(orgs);
  const out = raw.map((e) => hydrateGroupWithCodex(e, edits, false, idx));
  const covered = new Set<string>();
  for (const e of out) {
    if (e.kind === "character") continue;
    for (const c of [e.name, ...(e.alias ?? "").split(/\s*[·,/]\s*/)]) {
      const hit = idx.get(orgKey(c));
      if (hit) {
        covered.add(hit.id);
        break;
      }
    }
  }
  for (const o of orgs) {
    if (covered.has(o.id)) continue;
    const ek = codexOrgKindToEntityKind(o.kind);
    if (!wantKinds.has(ek)) continue;
    out.push(canonOnlyOrg(o) as T);
  }
  return out;
}
