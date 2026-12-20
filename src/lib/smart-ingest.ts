import { codexCanon, codexCastName, type CodexCanonCharacter } from "./codex-canon";
import { canonicalCharacterName } from "./adminLoreSync";
import {
  normalize,
  type EntityKind,
  type Extraction,
  type ProposedEntity,
  type ProposedEvent,
  type ProposedUpdate,
} from "./lore-merge";
import { codexChronicle, type CodexStoryEdits } from "./story-dataset";

export type SmartItemKind = "entity" | "update" | "event";
export type SmartItemAction = "create" | "update" | "conflict" | "unchanged";
export type SmartResolution = "incoming" | "merge" | "fill_missing" | "keep";

export interface SmartEntitySnapshot {
  id: string;
  kind: string;
  name: string;
  alias: string | null;
  role: string | null;
  status: string;
  category: string | null;
  description: string;
  locked_fields: string[] | null;
}

export interface SmartEventSnapshot {
  id: string;
  title: string;
  era: string | null;
  description: string;
  series: string | null;
}

export interface SmartUiPresence {
  archive: boolean;
  codex: boolean;
}

export interface SmartIngestItem {
  id: string;
  itemKind: SmartItemKind;
  action: SmartItemAction;
  /** Human-readable title (character, group, or event name). */
  label: string;
  entityKind?: EntityKind;
  /** Canonical name to target in archive/Codex. */
  targetName: string;
  targetEntityId?: string;
  targetCodexName?: string;
  /** Specific conflict or cross-UI gap reasons for the popup resolver. */
  reasons: string[];
  lockedFields: string[];
  presence: SmartUiPresence;
  /** Side-by-side comparison text for the popup dialog. */
  incoming: {
    summary: string;
    status?: string | null;
    alias?: string | null;
    role?: string | null;
    era?: string | null;
    quote: string;
  };
  archiveCurrent: {
    summary: string;
    status?: string | null;
    alias?: string | null;
    role?: string | null;
    era?: string | null;
  } | null;
  codexCurrent: {
    summary: string;
    status?: string | null;
    alias?: string | null;
    era?: string | null;
  } | null;
  /** Allowed resolution choices for this item. */
  choices: SmartResolution[];
  /** Recommended default choice before user review. */
  defaultResolution: SmartResolution;
  /** Raw payload forwarded to applySmartLore. */
  rawEntity?: ProposedEntity;
  rawUpdate?: ProposedUpdate;
  rawEvent?: ProposedEvent;
}

export interface SmartIngestPlan {
  items: SmartIngestItem[];
  counts: {
    create: number;
    update: number;
    conflict: number;
    unchanged: number;
  };
}

const CAST_BY_NORM = new Map<string, CodexCanonCharacter>(
  codexCanon.cast.map((c) => [normalize(c.name), c]),
);

function canonStatusWord(c?: CodexCanonCharacter | null): string | null {
  if (!c) return null;
  if (c.status === "dead") return "Dead";
  if (c.status === "returned") return "Returned";
  if (c.status === "alive") return "Alive";
  return null;
}

function sameStatus(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return true;
  const na = a.trim().toLowerCase();
  const nb = b.trim().toLowerCase();
  if (na === nb) return true;
  // Treat Codex "Returned" as compatible with Archive "Alive" only when not conflicting with Dead.
  if ((na === "returned" && nb === "alive") || (na === "alive" && nb === "returned")) return true;
  return false;
}

function textAlreadyContains(haystack: string | null | undefined, needle: string | null | undefined): boolean {
  const h = normalize(haystack ?? "");
  const n = normalize(needle ?? "");
  if (!n) return true;
  if (!h) return false;
  return h.includes(n);
}

/** Infer Codex era ID from a free-text era string. */
export function inferCodexEraId(era: string | null | undefined): string {
  const e = normalize(era ?? "");
  if (!e) return "sentinels";
  if (/\bancient|myth|bc\b/.test(e)) return "ancient";
  if (/\bmedieval|14\d\d|15\d\d|16\d\d|rome|istanbul/.test(e)) return "medieval";
  if (/\bearly|17\d\d|18\d\d|19\d\d/.test(e)) return "early";
  if (/\b20th|hwks|c20/.test(e)) return "c20";
  if (/\bmodern|200\d|201\d|before sentinels/.test(e)) return "modern";
  if (/\bredline/.test(e)) return "redline";
  if (/\bbetween worlds|between\b/.test(e)) return "between";
  if (/\bbloodline/.test(e)) return "bloodline";
  if (/\bbeast/.test(e)) return "beasts";
  if (/\bsentinel|season\s*\d|\bs\d\b/.test(e)) return "sentinels";
  return "archive";
}

function readCodexNewCast(edits?: CodexStoryEdits | null): Map<string, string[]> {
  const map = new Map<string, string[]>();
  const raw = edits?.["newCast"];
  if (!Array.isArray(raw)) return map;
  for (const row of raw) {
    if (Array.isArray(row) && typeof row[0] === "string" && row[0].trim()) {
      map.set(normalize(row[0]), row.map((x) => (typeof x === "string" ? x : "")));
    }
  }
  return map;
}

function readCodexCastOverrides(
  edits?: CodexStoryEdits | null,
): Record<string, { real?: string; title?: string; blood?: string; abil?: string; group?: string }> {
  const raw = edits?.["cast"];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return raw as Record<
    string,
    { real?: string; title?: string; blood?: string; abil?: string; group?: string }
  >;
}

/**
 * Compares extracted lore items against BOTH the live Supabase archive and Codex
 * (canon + shared codex_edits) so contradictions and cross-UI gaps trigger the
 * Conflict & Gap Resolver popup before pushing.
 */
export function buildSmartIngestPlan(
  extraction: Extraction,
  archiveEntities: readonly SmartEntitySnapshot[],
  archiveEvents: readonly SmartEventSnapshot[],
  codexEdits?: CodexStoryEdits | null,
): SmartIngestPlan {
  const entityByNorm = new Map<string, SmartEntitySnapshot>();
  for (const e of archiveEntities) {
    entityByNorm.set(normalize(e.name), e);
    const cast = codexCastName(e.name, e.alias);
    if (cast && !entityByNorm.has(normalize(cast))) entityByNorm.set(normalize(cast), e);
  }

  const codexNewCast = readCodexNewCast(codexEdits);
  const codexCastOv = readCodexCastOverrides(codexEdits);
  const chronicle = codexChronicle(codexEdits);
  const codexEvByNorm = new Map(chronicle.map((ev) => [normalize(ev.title), ev]));
  const archiveEvByNorm = new Map(archiveEvents.map((ev) => [normalize(ev.title), ev]));

  const findArchiveEntity = (name: string, alias?: string | null): SmartEntitySnapshot | undefined => {
    const direct = entityByNorm.get(normalize(name));
    if (direct) return direct;
    const canon = canonicalCharacterName(name);
    const byCanon = entityByNorm.get(normalize(canon));
    if (byCanon) return byCanon;
    const cast = codexCastName(name, alias ?? null);
    if (cast) return entityByNorm.get(normalize(cast));
    return undefined;
  };

  const findCodexCast = (name: string, alias?: string | null) => {
    const castName = codexCastName(name, alias ?? null) ?? name;
    const base = CAST_BY_NORM.get(normalize(castName)) ?? CAST_BY_NORM.get(normalize(name));
    const ov = base ? codexCastOv[base.name] : codexCastOv[castName];
    const added = codexNewCast.get(normalize(castName)) ?? codexNewCast.get(normalize(name));
    if (!base && !added && !ov) return null;
    const finalName = base?.name ?? added?.[0] ?? castName;
    const title = ov?.title || base?.codename || added?.[2] || null;
    const desc = ov?.abil || base?.desc || added?.[4] || "";
    const status = canonStatusWord(base);
    return { name: finalName, title, desc, status, isBase: Boolean(base) };
  };

  const items: SmartIngestItem[] = [];

  // 1. Proposed new entities
  extraction.new_entities.forEach((ent, idx) => {
    const archiveHit = findArchiveEntity(ent.name, ent.alias);
    const codexHit = findCodexCast(ent.name, ent.alias);
    const locked = archiveHit?.locked_fields ?? [];
    const reasons: string[] = [];

    if (!archiveHit && !codexHit) {
      items.push({
        id: `ent-${idx}-${normalize(ent.name)}`,
        itemKind: "entity",
        action: "create",
        label: ent.name,
        entityKind: ent.kind,
        targetName: ent.name,
        reasons: [],
        lockedFields: [],
        presence: { archive: false, codex: false },
        incoming: {
          summary: ent.description,
          status: ent.status,
          alias: ent.alias,
          role: ent.role,
          quote: ent.quote,
        },
        archiveCurrent: null,
        codexCurrent: null,
        choices: ["incoming", "keep"],
        defaultResolution: "incoming",
        rawEntity: ent,
      });
      return;
    }

    if (archiveHit && !codexHit) {
      reasons.push("Exists in Archive (Classic/Nexus/Manga/Minimal) but missing from Codex");
    } else if (!archiveHit && codexHit) {
      reasons.push("Exists in Codex canon but missing from the live Archive database");
    } else {
      reasons.push(`"${ent.name}" already exists — review before overwriting or merging`);
    }

    if (ent.status && archiveHit && !sameStatus(ent.status, archiveHit.status)) {
      reasons.push(`Status differs: incoming "${ent.status}" vs Archive "${archiveHit.status}"`);
    }
    if (ent.status && codexHit?.status && !sameStatus(ent.status, codexHit.status)) {
      reasons.push(`Status differs: incoming "${ent.status}" vs Codex "${codexHit.status}"`);
    }
    if (archiveHit && codexHit?.status && !sameStatus(archiveHit.status, codexHit.status)) {
      reasons.push(`UIs disagree on status: Archive "${archiveHit.status}" vs Codex "${codexHit.status}"`);
    }
    if (locked.length > 0) {
      reasons.push(`Staff-locked fields on Archive card: ${locked.join(", ")}`);
    }

    items.push({
      id: `ent-${idx}-${normalize(ent.name)}`,
      itemKind: "entity",
      action: "conflict",
      label: ent.name,
      entityKind: ent.kind,
      targetName: archiveHit?.name ?? codexHit?.name ?? ent.name,
      ...(archiveHit ? { targetEntityId: archiveHit.id } : {}),
      ...(codexHit ? { targetCodexName: codexHit.name } : {}),
      reasons,
      lockedFields: locked,
      presence: { archive: Boolean(archiveHit), codex: Boolean(codexHit) },
      incoming: {
        summary: ent.description,
        status: ent.status,
        alias: ent.alias,
        role: ent.role,
        quote: ent.quote,
      },
      archiveCurrent: archiveHit
        ? {
            summary: archiveHit.description,
            status: archiveHit.status,
            alias: archiveHit.alias,
            role: archiveHit.role,
          }
        : null,
      codexCurrent: codexHit
        ? {
            summary: codexHit.desc,
            status: codexHit.status,
            alias: codexHit.title,
          }
        : null,
      choices:
        Boolean(archiveHit) !== Boolean(codexHit)
          ? ["fill_missing", "merge", "incoming", "keep"]
          : ["merge", "incoming", "keep"],
      defaultResolution: Boolean(archiveHit) !== Boolean(codexHit) ? "fill_missing" : "merge",
      rawEntity: ent,
    });
  });

  // 2. Proposed updates to existing entries
  extraction.updates.forEach((upd, idx) => {
    const archiveHit = findArchiveEntity(upd.existing_name);
    const codexHit = findCodexCast(upd.existing_name);
    const locked = archiveHit?.locked_fields ?? [];
    const reasons: string[] = [];

    const hasNewFact =
      Boolean(upd.new_facts.trim()) &&
      (!archiveHit || !textAlreadyContains(archiveHit.description, upd.new_facts)) &&
      (!codexHit || !textAlreadyContains(codexHit.desc, upd.new_facts));
    const statusDiffArchive = Boolean(
      upd.status && archiveHit && !sameStatus(upd.status, archiveHit.status),
    );
    const statusDiffCodex = Boolean(
      upd.status && codexHit?.status && !sameStatus(upd.status, codexHit.status),
    );
    const crossUiStatusGap = Boolean(
      archiveHit && codexHit?.status && !sameStatus(archiveHit.status, codexHit.status),
    );
    const onlyOneUi = Boolean(archiveHit) !== Boolean(codexHit);

    if (!archiveHit && !codexHit) {
      items.push({
        id: `upd-${idx}-${normalize(upd.existing_name)}`,
        itemKind: "update",
        action: "create",
        label: upd.existing_name,
        targetName: upd.existing_name,
        reasons: [],
        lockedFields: [],
        presence: { archive: false, codex: false },
        incoming: { summary: upd.new_facts, status: upd.status, quote: upd.quote },
        archiveCurrent: null,
        codexCurrent: null,
        choices: ["incoming", "keep"],
        defaultResolution: "incoming",
        rawUpdate: upd,
      });
      return;
    }

    if (onlyOneUi) {
      reasons.push(
        archiveHit
          ? "Present in Archive only — missing in Codex"
          : "Present in Codex only — missing from live Archive database",
      );
    }
    if (statusDiffArchive) {
      reasons.push(
        `Status contradicts Archive: incoming "${upd.status}" vs "${archiveHit?.status}"`,
      );
      if (locked.includes("status")) {
        reasons.push("Archive status field is staff-locked");
      }
    }
    if (statusDiffCodex) {
      reasons.push(
        `Status contradicts Codex: incoming "${upd.status}" vs "${codexHit?.status}"`,
      );
    }
    if (crossUiStatusGap) {
      reasons.push(
        `Archive (${archiveHit?.status}) and Codex (${codexHit?.status}) currently disagree on status`,
      );
    }
    if (locked.includes("description") && upd.new_facts.trim()) {
      reasons.push("Archive description is staff-locked");
    }

    if (!hasNewFact && !statusDiffArchive && !statusDiffCodex && !crossUiStatusGap && !onlyOneUi) {
      items.push({
        id: `upd-${idx}-${normalize(upd.existing_name)}`,
        itemKind: "update",
        action: "unchanged",
        label: archiveHit?.name ?? codexHit?.name ?? upd.existing_name,
        targetName: archiveHit?.name ?? codexHit?.name ?? upd.existing_name,
        ...(archiveHit ? { targetEntityId: archiveHit.id } : {}),
        ...(codexHit ? { targetCodexName: codexHit.name } : {}),
        reasons: ["Already synced across all UIs"],
        lockedFields: locked,
        presence: { archive: Boolean(archiveHit), codex: Boolean(codexHit) },
        incoming: { summary: upd.new_facts, status: upd.status, quote: upd.quote },
        archiveCurrent: archiveHit
          ? {
              summary: archiveHit.description,
              status: archiveHit.status,
              alias: archiveHit.alias,
              role: archiveHit.role,
            }
          : null,
        codexCurrent: codexHit
          ? { summary: codexHit.desc, status: codexHit.status, alias: codexHit.title }
          : null,
        choices: ["keep"],
        defaultResolution: "keep",
        rawUpdate: upd,
      });
      return;
    }

    const isConflict = reasons.length > 0;
    items.push({
      id: `upd-${idx}-${normalize(upd.existing_name)}`,
      itemKind: "update",
      action: isConflict ? "conflict" : "update",
      label: archiveHit?.name ?? codexHit?.name ?? upd.existing_name,
      targetName: archiveHit?.name ?? codexHit?.name ?? upd.existing_name,
      ...(archiveHit ? { targetEntityId: archiveHit.id } : {}),
      ...(codexHit ? { targetCodexName: codexHit.name } : {}),
      reasons,
      lockedFields: locked,
      presence: { archive: Boolean(archiveHit), codex: Boolean(codexHit) },
      incoming: { summary: upd.new_facts, status: upd.status, quote: upd.quote },
      archiveCurrent: archiveHit
        ? {
            summary: archiveHit.description,
            status: archiveHit.status,
            alias: archiveHit.alias,
            role: archiveHit.role,
          }
        : null,
      codexCurrent: codexHit
        ? { summary: codexHit.desc, status: codexHit.status, alias: codexHit.title }
        : null,
      choices: onlyOneUi
        ? ["merge", "fill_missing", "incoming", "keep"]
        : ["merge", "incoming", "keep"],
      defaultResolution: isConflict ? (onlyOneUi ? "merge" : "incoming") : "merge",
      rawUpdate: upd,
    });
  });

  // 3. Proposed timeline events
  extraction.events.forEach((ev, idx) => {
    const key = normalize(ev.title);
    const archEv = archiveEvByNorm.get(key);
    const codexEv = codexEvByNorm.get(key);

    if (!archEv && !codexEv) {
      items.push({
        id: `ev-${idx}-${key}`,
        itemKind: "event",
        action: "create",
        label: ev.title,
        targetName: ev.title,
        reasons: [],
        lockedFields: [],
        presence: { archive: false, codex: false },
        incoming: { summary: ev.description, era: ev.era, quote: ev.quote },
        archiveCurrent: null,
        codexCurrent: null,
        choices: ["incoming", "keep"],
        defaultResolution: "incoming",
        rawEvent: ev,
      });
      return;
    }

    const reasons: string[] = [];
    const onlyOneUi = Boolean(archEv) !== Boolean(codexEv);
    if (onlyOneUi) {
      reasons.push(
        archEv
          ? "Event exists in Archive timeline only — missing from Codex Chronicle"
          : "Event exists in Codex Chronicle only — missing from Archive timeline",
      );
    }
    const descDiffers =
      (archEv && ev.description.trim() && !textAlreadyContains(archEv.description, ev.description)) ||
      (codexEv && ev.description.trim() && !textAlreadyContains(codexEv.text, ev.description));
    if (descDiffers && !onlyOneUi) {
      reasons.push("Incoming event details add to or differ from the existing event");
    }

    if (!onlyOneUi && !descDiffers) {
      items.push({
        id: `ev-${idx}-${key}`,
        itemKind: "event",
        action: "unchanged",
        label: ev.title,
        targetName: ev.title,
        reasons: ["Already synced across Archive & Codex"],
        lockedFields: [],
        presence: { archive: true, codex: true },
        incoming: { summary: ev.description, era: ev.era, quote: ev.quote },
        archiveCurrent: archEv ? { summary: archEv.description, era: archEv.era } : null,
        codexCurrent: codexEv ? { summary: codexEv.text, era: codexEv.era } : null,
        choices: ["keep"],
        defaultResolution: "keep",
        rawEvent: ev,
      });
      return;
    }

    items.push({
      id: `ev-${idx}-${key}`,
      itemKind: "event",
      action: onlyOneUi ? "conflict" : "update",
      label: ev.title,
      targetName: codexEv?.title ?? archEv?.title ?? ev.title,
      reasons,
      lockedFields: [],
      presence: { archive: Boolean(archEv), codex: Boolean(codexEv) },
      incoming: { summary: ev.description, era: ev.era, quote: ev.quote },
      archiveCurrent: archEv ? { summary: archEv.description, era: archEv.era } : null,
      codexCurrent: codexEv ? { summary: codexEv.text, era: codexEv.era } : null,
      choices: onlyOneUi ? ["fill_missing", "merge", "incoming", "keep"] : ["merge", "incoming", "keep"],
      defaultResolution: onlyOneUi ? "fill_missing" : "merge",
      rawEvent: ev,
    });
  });

  const counts = { create: 0, update: 0, conflict: 0, unchanged: 0 };
  for (const it of items) counts[it.action]++;
  return { items, counts };
}
