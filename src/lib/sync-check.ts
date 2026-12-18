import storyDossiers from "@/generated/story-dossiers.json";
import { normalize } from "./lore-merge";
import {
  codexAbilitiesFor,
  codexCanon,
  codexCastName,
  type CodexCanonCharacter,
} from "./codex-canon";
import { SCU_CAST, type CastMember } from "./scu-cast";
import {
  SUPERSEDED_TITLES,
  canonStatusLabel,
  canonTitleParts,
  codexChronicle,
  isCanonOnlyId,
  type CodexStoryEdits,
} from "./story-dataset";
import { canonizeRetiredNames } from "./retired-names";
import {
  CARD_MERGES,
  FIELD_RULINGS,
  FOLDED_SOURCE_PREFIX,
  applyEventRulings,
  foldedInto,
  placementFromLabel,
} from "./sync-fixes";

/**
 * Admin "Sync check" (read-only): explains why a character, event or organization reads
 * differently between UI styles. Pure and browser-safe; the admin page loads the rows with the
 * signed-in client (RLS intact) and passes them in. Nothing here writes.
 *
 * Sources compared per character: the Codex canon (src/generated/codex-canon.json, what the Codex
 * draws), the archive row (`entities`), the merged story dataset every other style reads
 * (unifiedEntities in src/lib/entities.ts) and the cast chart (src/lib/scu-cast.ts).
 */

export type SyncCause =
  | "db-missing"
  | "db-differs"
  | "locked"
  | "archive-only"
  | "codex-only"
  | "cast-differs"
  | "unplaced"
  | "shared-setting"
  | "device-local";

export const CAUSE_LABEL: Record<SyncCause, string> = {
  "db-missing": "DB missing canon row",
  "db-differs": "DB text differs from canon (not locked)",
  locked: "Locked by staff (intentional)",
  "archive-only": "Archive-only (not in canon)",
  "codex-only": "Codex-only",
  "cast-differs": "Cast chart differs from Codex",
  unplaced: "No series placement",
  "shared-setting": "Shared setting changes what readers see",
  "device-local": "Device-local setting",
};

export type SyncArea = "character" | "event" | "organization" | "setting";

export interface SyncIssue {
  id: string;
  area: SyncArea;
  cause: SyncCause;
  subject: string;
  field?: string;
  /** True when styles show different values to readers (not only a stale database row). */
  visible: boolean;
  values?: Partial<Record<"codex" | "db" | "merged" | "cast", string>>;
  note: string;
}

/** Minimal archive row shapes (entities, timeline_events, series). */
export interface DbEntity {
  id: string;
  kind: string;
  name: string;
  alias?: string | null;
  role?: string | null;
  status?: string | null;
  abilities?: string[] | null;
  stats?: unknown;
  locked_fields?: string[] | null;
  created_at?: string | null;
}
export interface DbEvent {
  id: string;
  title: string;
  description?: string | null;
  era?: string | null;
  series?: string | null;
  created_at?: string | null;
  source?: string | null;
}
export interface DbSeries {
  id: string;
  title: string;
}
export interface CodexOrg {
  name: string;
  kind: string;
  aka: string[];
}

const asRecord = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const titleKey = (s: string) => normalize(s).replace(/^the\s+/, "");
const same = (a: string, b: string) => normalize(a) === normalize(b);
const lockedSet = (e: DbEntity) => new Set(e.locked_fields ?? []);
const statsOf = (e: DbEntity | undefined) => asRecord(e?.stats);
export function dossierStoryOf(e: DbEntity | undefined): string {
  return str(asRecord(asRecord(statsOf(e)["dossier"])["all"])["story"]);
}
const DOSSIERS = storyDossiers as Record<string, unknown>;

/* ---------------- Migration detection ---------------- */

export type MigrationState = "applied" | "partial" | "missing";
export interface MigrationEvidence {
  label: string;
  ok: boolean;
  detail: string;
}
export interface MigrationCheck {
  id: string;
  title: string;
  state: MigrationState;
  evidence: MigrationEvidence[];
  action: string;
}

/** Placeholder cards 0019 renames to their canon names (old card name -> new card name). */
export const RENAMED_IN_0019: Readonly<Record<string, string>> = {
  "maverick #3": "Idris",
  pride: "Takamori",
  greed: "Kanemori",
  lust: "Shigure",
  sloth: "Zenji",
  envy: "Kuzuha",
  gluttony: "Ine",
  "arashi's wife": "Amane",
  "corvani's wife": "Nerina",
  "corvani's son": "Tito",
  "the judgement bearer": "Balam",
  "niharo's parents and sister": "Edric",
  "agnus's wife and daughter": "Wajda",
};
/** Characters and organizations 0019 adds (names no earlier migration lists). */
export const ADDED_IN_0019 = [
  "Ansel",
  "Asim",
  "Malice",
  "Elith",
  "Liora",
  "Wren",
  "Tayma",
  "Elara Maddox",
  "Julian Maddox",
  "Ayo",
] as const;
export const ORGS_ADDED_IN_0019 = [
  "Forgotten Ones",
  "The Unwritten",
  "The seven families",
  "The Thread",
] as const;
/** Fixed series ids 0017 inserts. */
export const SERIES_ADDED_IN_0017 = {
  "00000000-0000-4000-a000-000000000006": "Between Worlds",
  "00000000-0000-4000-a000-000000000007": "Nur's demon-realm arc",
} as const;
/** Canon names that ship in 0019, not 0018 (renamed placeholders and new characters). */
export const CANON_NAMES_FROM_0019: ReadonlySet<string> = new Set(
  [...Object.values(RENAMED_IN_0019), ...ADDED_IN_0019].map((n) => normalize(n)),
);

export interface MigrationSnapshot {
  entities: readonly DbEntity[];
  /** entity_name_aliases.alias_norm values, or null when the table could not be read. */
  aliasNorms: readonly string[] | null;
  series: readonly DbSeries[] | null;
  /** Raw timeline rows and the shared Codex edits (for the 0020 and 0021 markers). */
  events?: readonly DbEvent[] | null;
  edits?: CodexStoryEdits | null;
}

function ratioState(hit: number, total: number): MigrationState {
  if (!total) return "missing";
  const r = hit / total;
  return r >= 0.9 ? "applied" : r <= 0.1 ? "missing" : "partial";
}
function combine(evidence: MigrationEvidence[], states?: MigrationState[]): MigrationState {
  const s = states ?? evidence.map((e) => (e.ok ? "applied" : "missing"));
  if (s.every((x) => x === "applied")) return "applied";
  if (s.every((x) => x === "missing")) return "missing";
  return "partial";
}
const ask = (id: string) =>
  `Ask Lovable to apply migration ${id} (drizzle/migrations); it is idempotent and lock-safe, so re-running it is harmless.`;

/** Detects from observable rows which lore migrations ran on the live database. */
export function checkMigrations(snap: MigrationSnapshot): MigrationCheck[] {
  const byName = new Map<string, DbEntity[]>();
  for (const e of snap.entities) {
    const k = normalize(e.name);
    byName.set(k, [...(byName.get(k) ?? []), e]);
  }
  const has = (name: string, kind?: (k: string) => boolean) =>
    (byName.get(normalize(name)) ?? []).some((e) => !kind || kind(e.kind));
  const isChar = (k: string) => k === "character";
  const notChar = (k: string) => k !== "character";
  const aliases = snap.aliasNorms ? new Set(snap.aliasNorms.map((a) => normalize(a))) : null;
  const aliasEv = (a: string): MigrationEvidence =>
    aliases
      ? {
          label: `Merge alias "${a}"`,
          ok: aliases.has(normalize(a)),
          detail: aliases.has(normalize(a)) ? "present" : "not found",
        }
      : { label: `Merge alias "${a}"`, ok: false, detail: "entity_name_aliases unreadable" };
  const characters = snap.entities.filter((e) => isChar(e.kind));
  const castCovered = new Set<string>();
  for (const e of characters) {
    const c = codexCastName(e.name, e.alias ?? null);
    if (c) castCovered.add(c);
  }
  const out: MigrationCheck[] = [];

  // 0014: SCU Cast chart seed.
  {
    const cast = SCU_CAST.filter((m) => !CANON_NAMES_FROM_0019.has(normalize(m.name)));
    const hit = cast.filter((m) => {
      const c = codexCastName(m.name, m.title);
      return (c && castCovered.has(c)) || has(m.name, isChar);
    }).length;
    const coverage = ratioState(hit, cast.length);
    const ev = [aliasEv("david (dawood)"), aliasEv("ayesha (khalid's mother)")];
    ev.push({
      label: "Cast chart characters with a card",
      ok: coverage === "applied",
      detail: `${hit} of ${cast.length}`,
    });
    const state = combine(ev, [
      ...ev.slice(0, 2).map((e) => (e.ok ? "applied" : "missing")),
      coverage,
    ] as MigrationState[]);
    out.push({
      id: "0014",
      title: "Seed the SCU Cast chart",
      state,
      evidence: ev,
      action: ask("0014"),
    });
  }

  // 0017: lore update 11 Dec.
  {
    const ev: MigrationEvidence[] = [aliasEv("agnus el-mansur"), aliasEv("lucen vale")];
    const ids = new Set((snap.series ?? []).map((s) => s.id));
    for (const [id, title] of Object.entries(SERIES_ADDED_IN_0017)) {
      ev.push({
        label: `Series "${title}" (${id.slice(-1)})`,
        ok: ids.has(id),
        detail: snap.series ? (ids.has(id) ? "present" : "not found") : "series unreadable",
      });
    }
    for (const n of ["Altan El-Mansur", "Lucan Vale"]) {
      ev.push({
        label: `Card "${n}"`,
        ok: has(n, isChar),
        detail: has(n, isChar) ? "present" : "not found",
      });
    }
    out.push({
      id: "0017",
      title: "Lore update of 11 Dec",
      state: combine(ev),
      evidence: ev,
      action: ask("0017"),
    });
  }

  // 0018: unified story dataset (fills canon real names / bloodlines, adds canon characters).
  {
    const canon = codexCanon.cast.filter((c) => !CANON_NAMES_FROM_0019.has(normalize(c.name)));
    const covered = canon.filter((c) => castCovered.has(c.name)).length;
    const withReal = canon.filter((c) => c.realName.trim());
    const filled = withReal.filter((c) =>
      characters.some(
        (e) => codexCastName(e.name, e.alias ?? null) === c.name && str(statsOf(e)["real_name"]),
      ),
    ).length;
    const s1 = ratioState(covered, canon.length);
    const s2 = ratioState(filled, withReal.length);
    const ev: MigrationEvidence[] = [
      {
        label: "Canon characters with a card",
        ok: s1 === "applied",
        detail: `${covered} of ${canon.length}`,
      },
      {
        label: "Cards with the canon real name filled (stats.real_name)",
        ok: s2 === "applied",
        detail: `${filled} of ${withReal.length}`,
      },
      {
        label: "Realtime publication and codex_edits staff policy",
        ok: true,
        detail: "not observable from the browser; implied when the rows above are in place",
      },
    ];
    out.push({
      id: "0018",
      title: "Unified story dataset",
      state: combine(ev, [s1, s2]),
      evidence: ev,
      action: ask("0018"),
    });
  }

  // 0019: lore update 16 Dec.
  {
    const ev: MigrationEvidence[] = [];
    const renamed = Object.entries(RENAMED_IN_0019);
    const renamedHit = renamed.filter(([, n]) => has(n, isChar)).length;
    const leftover = renamed.filter(([old]) => has(old, isChar)).map(([old]) => old);
    const sRen = ratioState(renamedHit, renamed.length);
    ev.push({
      label: "Renamed cards (Takamori, Idris, Amane, Balam, …)",
      ok: sRen === "applied",
      detail: `${renamedHit} of ${renamed.length}${leftover.length ? `; old names still on cards: ${leftover.join(", ")}` : ""}`,
    });
    const addHit = ADDED_IN_0019.filter((n) => has(n, isChar)).length;
    const sAdd = ratioState(addHit, ADDED_IN_0019.length);
    ev.push({
      label: "New characters",
      ok: sAdd === "applied",
      detail: `${addHit} of ${ADDED_IN_0019.length}`,
    });
    const orgHit = ORGS_ADDED_IN_0019.filter((n) => has(n, notChar)).length;
    const sOrg = ratioState(orgHit, ORGS_ADDED_IN_0019.length);
    ev.push({
      label: "New organizations",
      ok: sOrg === "applied",
      detail: `${orgHit} of ${ORGS_ADDED_IN_0019.length}`,
    });
    const expected = Object.keys(DOSSIERS).length;
    const withStory = characters.filter((e) => dossierStoryOf(e)).length;
    const sDos = ratioState(Math.min(withStory, expected), expected);
    ev.push({
      label: "Cards with a story dossier (stats.dossier.all.story)",
      ok: sDos === "applied",
      detail: `${withStory} cards; ${expected} dossiers ship in 0019`,
    });
    const nur = (snap.series ?? []).find((s) => s.id === "00000000-0000-4000-a000-000000000007");
    const nurOk = !!nur && !same(nur.title, "Nur's demon-realm arc");
    ev.push({
      label: 'Series 7 renamed "To the Darkness"',
      ok: nurOk,
      detail: nur ? `title is "${nur.title}"` : "series 7 not found",
    });
    out.push({
      id: "0019",
      title: "Lore update of 16 Dec",
      state: combine(ev, [sRen, sAdd, sOrg, sDos, nurOk ? "applied" : "missing"]),
      evidence: ev,
      action: ask("0019"),
    });
  }

  // 0020: retired draft/real names out of story text (observable on timeline titles).
  if (snap.events) {
    const rows = snap.events.filter((r) => !isCanonOnlyId(r.id));
    const left = rows.filter((r) => canonizeRetiredNames(r.title) !== r.title);
    const ev: MigrationEvidence[] = [
      {
        label: "Timeline titles still using retired names (John, Rifat, Liam, Ayman, …)",
        ok: left.length === 0,
        detail: left.length
          ? `${left.length} left, e.g. ${left
              .slice(0, 3)
              .map((r) => `"${r.title}"`)
              .join(", ")}`
          : "none",
      },
    ];
    out.push({
      id: "0020",
      title: "Retired names and open answers",
      state: combine(ev),
      evidence: ev,
      action: ask("0020"),
    });
  }

  // 0021: Sync check fixes of 18 Dec (merged duplicates, field rulings, folds, dossiers, placement).
  {
    const ev: MigrationEvidence[] = [];
    const states: MigrationState[] = [];
    const push = (e: MigrationEvidence, st?: MigrationState) => {
      ev.push(e);
      states.push(st ?? (e.ok ? "applied" : "missing"));
    };
    const drops = CARD_MERGES.flatMap((m) => m.drop).filter((d) => has(d, isChar));
    const anyCards = characters.length > 0;
    push(
      {
        label: "Duplicate cards merged (Ghost, Arashi, Alter David, Xinea Vale, Arvin Solace, …)",
        ok: drops.length === 0,
        detail: drops.length ? `still separate: ${drops.join(", ")}` : "none left",
      },
      anyCards && !drops.length ? "applied" : "missing",
    );
    const pending = FIELD_RULINGS.filter((r) =>
      (byName.get(normalize(r.name)) ?? []).some((e) => {
        if (e.kind !== "character") return false;
        if (r.field === "alias")
          return same(e.alias ?? "", r.old) && (r.old !== "" || lockedSet(e).has("alias"));
        if (r.field === "status") return same(e.status ?? "", r.old);
        return same(str(statsOf(e)["bloodline"]), r.old);
      }),
    );
    push(
      {
        label: "Locked fields ruled to canon (Grace, Dorian, Eldrich, Norman, …)",
        ok: pending.length === 0,
        detail: pending.length
          ? `${pending.length} of ${FIELD_RULINGS.length} still hold the old value`
          : `${FIELD_RULINGS.length} of ${FIELD_RULINGS.length}`,
      },
      anyCards && !pending.length ? "applied" : "missing",
    );
    push({
      label: 'Organization "Forgotten Ones"',
      ok: has("Forgotten Ones", notChar),
      detail: has("Forgotten Ones", notChar) ? "present" : "not found",
    });
    const withCards = Object.keys(DOSSIERS).filter((n) => has(n, isChar));
    const filled = withCards.filter((n) =>
      (byName.get(normalize(n)) ?? []).some((e) => !!dossierStoryOf(e)),
    ).length;
    const sDos = ratioState(filled, withCards.length);
    push(
      {
        label: "Story dossiers on cards with a 0019 dossier",
        ok: sDos === "applied",
        detail: `${filled} of ${withCards.length}`,
      },
      sDos,
    );
    if (snap.events) {
      const rows = snap.events.filter((r) => !isCanonOnlyId(r.id));
      const ruled = rows.filter((r) => foldedInto({ title: r.title, source: null }));
      const marked = ruled.filter((r) => (r.source ?? "").startsWith(FOLDED_SOURCE_PREFIX)).length;
      const sFold = ruled.length ? ratioState(marked, ruled.length) : "applied";
      push(
        {
          label: "Archive events folded into Chronicle events",
          ok: sFold === "applied",
          detail: `${marked} of ${ruled.length} marked`,
        },
        sFold,
      );
      const chronicle = new Set(codexChronicle(snap.edits ?? null).map((e) => normalize(e.title)));
      const evSer = (snap.edits?.evSer ?? {}) as Record<string, unknown>;
      const placeable = rows.filter((r) => {
        if ((r.source ?? "").startsWith(FOLDED_SOURCE_PREFIX) || foldedInto(r)) return false;
        if (str(r.series)) return false;
        const t = applyEventRulings({ title: canonizeRetiredNames(r.title) }).title;
        if (chronicle.has(normalize(t))) return false;
        return !!placementFromLabel(t, r.era);
      });
      const placed = placeable.filter(
        (r) => applyEventRulings({ title: canonizeRetiredNames(r.title) }).title in evSer,
      ).length;
      const sPl = placeable.length ? ratioState(placed, placeable.length) : "applied";
      push(
        {
          label: "Events placed from their season labels",
          ok: sPl === "applied",
          detail: `${placed} of ${placeable.length}`,
        },
        sPl,
      );
      const robin = rows.filter((r) => /\bRobin\b/.test(r.title) && !foldedInto(r)).length;
      ev.push({
        label: 'Event titles naming "Robin" (needs a person to choose Ethan or Elizah)',
        ok: robin === 0,
        detail: robin ? `${robin} left` : "none",
      });
    }
    out.push({
      id: "0022",
      title: "Sync check fixes of 18 Dec",
      state: combine(ev, states),
      evidence: ev,
      action: ask("0022"),
    });
  }
  return out;
}

/* ---------------- Character comparison ---------------- */

export interface CharacterRow {
  key: string;
  name: string;
  inCanon: boolean;
  inDb: number;
  inCast: boolean;
  inMerged: boolean;
  dossier: boolean;
}

function castFor(c: CodexCanonCharacter): CastMember | undefined {
  return SCU_CAST.find((m) => codexCastName(m.name, m.title) === c.name || same(m.name, c.name));
}

function pickPrimary(rows: DbEntity[], canonName: string): DbEntity | undefined {
  return rows.find((r) => same(r.name, canonName)) ?? rows[0];
}

const abilityNorm = (s: string) =>
  normalize(s.replace(/\*$/, ""))
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

export interface CharacterInput {
  /** Raw `entities` character rows. */
  db: readonly DbEntity[];
  /** The merged story dataset (unifiedEntities) every non-Codex style reads. */
  merged: readonly DbEntity[];
}

export function compareCharacters(input: CharacterInput): {
  rows: CharacterRow[];
  issues: SyncIssue[];
} {
  const issues: SyncIssue[] = [];
  const rows: CharacterRow[] = [];
  const byCast = new Map<string, DbEntity[]>();
  const archiveOnly: DbEntity[] = [];
  for (const e of input.db) {
    if (e.kind !== "character") continue;
    const c = codexCastName(e.name, e.alias ?? null);
    if (c) byCast.set(c, [...(byCast.get(c) ?? []), e]);
    else archiveOnly.push(e);
  }
  const mergedByCast = new Map<string, DbEntity>();
  for (const e of input.merged) {
    if (e.kind !== "character") continue;
    const c = codexCastName(e.name, e.alias ?? null);
    if (c && !mergedByCast.has(c)) mergedByCast.set(c, e);
  }
  const add = (i: Omit<SyncIssue, "id" | "area">) =>
    issues.push({ ...i, area: "character", id: `character:${i.subject}:${i.field ?? i.cause}` });

  for (const c of codexCanon.cast) {
    const dbRows = byCast.get(c.name) ?? [];
    const db = pickPrimary(dbRows, c.name);
    const merged = mergedByCast.get(c.name);
    const cast = castFor(c);
    rows.push({
      key: c.name,
      name: c.name,
      inCanon: true,
      inDb: dbRows.length,
      inCast: !!cast,
      inMerged: !!merged,
      dossier: !!dossierStoryOf(db) || (!db && c.name in DOSSIERS),
    });
    if (!cast)
      add({
        cause: "cast-differs",
        subject: c.name,
        field: "chart",
        visible: true,
        note: "In the Codex but not in scu-cast.ts, so story order and group filters skip it outside the Codex.",
      });
    else {
      const pairs: Array<[string, string, string]> = [
        ["title", c.codename, cast.title],
        ["real name", c.realName, cast.realName],
        ["bloodline", c.bloodline, cast.bloodline],
        ["group", c.group, cast.group],
      ];
      for (const [field, a, b] of pairs)
        if (!same(a, b))
          add({
            cause: "cast-differs",
            subject: c.name,
            field: `cast ${field}`,
            visible: field === "group",
            values: { codex: a, cast: b },
            note:
              field === "group"
                ? "Group filters and the Minimal cast view use scu-cast.ts; the Codex uses its own group."
                : "scu-cast.ts and the Codex canon disagree; cast changes go to both together.",
          });
    }
    if (!db) {
      add({
        cause: "db-missing",
        subject: c.name,
        field: "card",
        visible: false,
        values: { codex: c.name },
        note: "No archive card: every style shows a read-only canon card (codex:char) until a migration or the first staff edit creates it.",
      });
      continue;
    }
    if (dbRows.length > 1)
      add({
        cause: "db-differs",
        subject: c.name,
        field: "duplicate cards",
        visible: false,
        values: { db: dbRows.map((r) => r.name).join(", ") },
        note: `${dbRows.length} archive cards count as this person; every style folds them into one, but edits may land on either card.`,
      });
    const locked = lockedSet(db);
    const stats = statsOf(db);
    const mStats = statsOf(merged);

    // title (alias)
    const aliasKeys = new Set(
      (db.alias ?? "")
        .split(/\s*[·,]\s*/)
        .map(titleKey)
        .filter(Boolean),
    );
    const missing = canonTitleParts(c.codename).filter(
      (p) => !aliasKeys.has(titleKey(p)) && !same(p, db.name),
    );
    const retired = (SUPERSEDED_TITLES[c.name] ?? []).filter((t) => aliasKeys.has(titleKey(t)));
    if (missing.length || retired.length) {
      const isLocked = locked.has("alias");
      add({
        cause: isLocked ? "locked" : "db-differs",
        subject: c.name,
        field: "title",
        visible: isLocked,
        values: { codex: c.codename, db: db.alias ?? "", merged: merged?.alias ?? "" },
        note: isLocked
          ? "Staff locked the title: every style, the Codex included, shows the card's title."
          : `Database alias ${missing.length ? `lacks ${missing.join(", ")}` : ""}${missing.length && retired.length ? " and " : ""}${retired.length ? `still has retired ${retired.join(", ")}` : ""}; every style shows the canon title, so only the row is stale.`,
      });
    }
    // status
    const canonStatus = canonStatusLabel(c);
    if (canonStatus && !same(db.status ?? "", canonStatus)) {
      const isLocked = locked.has("status");
      add({
        cause: isLocked ? "locked" : "db-differs",
        subject: c.name,
        field: "status",
        visible: isLocked,
        values: { codex: canonStatus, db: db.status ?? "", merged: merged?.status ?? "" },
        note: isLocked
          ? "Staff locked the status: every style, the Codex included, shows the card's status."
          : "Every style shows the canon status; only the database row is stale.",
      });
    }
    // real name, bloodline: the archive value wins outside the Codex when it is filled.
    for (const [field, key, canonVal] of [
      ["real name", "real_name", c.realName],
      ["bloodline", "bloodline", c.bloodline],
    ] as const) {
      const own = str(stats[key]);
      if (!canonVal.trim() || !own || same(own, canonVal)) continue;
      const isLocked = locked.has("stats");
      add({
        cause: isLocked ? "locked" : "db-differs",
        subject: c.name,
        field,
        visible: true,
        values: { codex: canonVal, db: own, merged: str(mStats[key]) },
        note: isLocked
          ? "Staff locked stats: Classic, Nexus, Manga and Minimal show the card's value; the Codex shows its canon."
          : "Classic, Nexus, Manga and Minimal show the database value; the Codex shows its canon. Edit the card (or the canon) so they agree.",
      });
    }
    // abilities
    const canonAb = codexAbilitiesFor(c.name);
    if (canonAb.length) {
      const own = new Set((db.abilities ?? []).map(abilityNorm));
      const lack = canonAb.filter((a) => {
        const k = abilityNorm(a);
        return ![...own].some((o) => o === k || o.startsWith(`${k}_`) || k.startsWith(`${o}_`));
      });
      if (lack.length) {
        const isLocked = locked.has("abilities");
        add({
          cause: isLocked ? "locked" : "db-differs",
          subject: c.name,
          field: "abilities",
          visible: isLocked,
          values: {
            codex: canonAb.join(", "),
            db: (db.abilities ?? []).join(", "),
            merged: (merged?.abilities ?? []).join(", "),
          },
          note: isLocked
            ? `Staff locked the ability list, so styles other than the Codex omit ${lack.join(", ")}.`
            : `Database list lacks ${lack.join(", ")}; every style adds the canon abilities, so only the row is stale.`,
        });
      }
    }
    // dossier
    if (!dossierStoryOf(db) && c.name in DOSSIERS)
      add({
        cause: "db-missing",
        subject: c.name,
        field: "story dossier",
        visible: true,
        note: "Migration 0019 ships a story dossier for this character, but the card has none, so its story menu is empty.",
      });
  }

  for (const e of archiveOnly) {
    rows.push({
      key: `db:${e.id}`,
      name: e.name,
      inCanon: false,
      inDb: 1,
      inCast: !!SCU_CAST.find((m) => same(m.name, e.name)),
      inMerged: input.merged.some((m) => m.id === e.id),
      dossier: !!dossierStoryOf(e),
    });
    add({
      cause: "archive-only",
      subject: e.name,
      field: "card",
      visible: false,
      values: { db: e.name },
      note: "Archive card the Codex canon does not know; the Codex feed adds it to the Codex, so it shows everywhere.",
    });
  }
  return { rows, issues };
}

/* ---------------- Timeline ---------------- */

export interface EventInput {
  db: readonly DbEvent[];
  /** mergeTimelineWithCodex result (what every style lists). */
  merged: readonly DbEvent[];
  edits: CodexStoryEdits | null;
  baselineAt: string;
}

export function compareEvents(input: EventInput): { chronicle: number; issues: SyncIssue[] } {
  const issues: SyncIssue[] = [];
  const chronicle = codexChronicle(input.edits);
  const dbByTitle = new Map<string, DbEvent[]>();
  for (const r of input.db) {
    const k = normalize(r.title);
    dbByTitle.set(k, [...(dbByTitle.get(k) ?? []), r]);
  }
  const add = (i: Omit<SyncIssue, "id" | "area">) =>
    issues.push({ ...i, area: "event", id: `event:${i.subject}:${i.field ?? i.cause}` });
  const chronicleTitles = new Set(chronicle.map((e) => normalize(e.title)));
  for (const e of chronicle) {
    const rows = dbByTitle.get(normalize(e.title)) ?? [];
    if (!rows.length) {
      add({
        cause: "codex-only",
        subject: e.title,
        field: "event",
        visible: false,
        values: { codex: e.when },
        note: "Chronicle event with no timeline row; every style lists it from the canon.",
      });
      continue;
    }
    const fresh = rows.filter((r) => !!r.created_at && r.created_at > input.baselineAt);
    if (fresh.length)
      add({
        cause: "db-differs",
        subject: e.title,
        field: "duplicate",
        visible: true,
        values: { codex: e.text, db: fresh[0]?.description ?? "" },
        note: "A staff timeline row has the same title as a Chronicle event, so timelines list it twice. Rename or delete one.",
      });
    else if (rows.some((r) => normalize(r.description ?? "") !== normalize(e.text)))
      add({
        cause: "db-differs",
        subject: e.title,
        field: "text",
        visible: false,
        values: { codex: e.text, db: rows[0]?.description ?? "" },
        note: "Older timeline row with different text; it is hidden behind the Chronicle event, so readers see the canon text.",
      });
  }
  for (const r of input.db) {
    if (chronicleTitles.has(normalize(r.title))) continue;
    // folded into a Chronicle event or another archive row (0021): listed once, not archive-only
    if (foldedInto(r)) continue;
    add({
      cause: "archive-only",
      subject: r.title,
      field: "event",
      visible: false,
      values: { db: [r.era, r.series].filter(Boolean).join(" · ") },
      note: 'Timeline row the Chronicle does not have; the Codex shows it in "From the archive" or the era its names match.',
    });
  }
  for (const r of input.merged) {
    if (str(r.series)) continue;
    add({
      cause: "unplaced",
      subject: r.title,
      field: "series",
      visible: true,
      values: { db: str(r.era) },
      note: "No series or season placement, so it sits under “No series” in the Series and timeline views.",
    });
  }
  return { chronicle: chronicle.length, issues };
}

/* ---------------- Organizations ---------------- */

const orgKey = (s: string) =>
  normalize(s)
    .replace(/^the\s+/, "")
    .replace(/[’']s\b/g, "s")
    .replace(/[^a-z0-9]+/g, "");

/** The Codex's built-in organization list (ORGS0 in the built Codex page). */
export function parseCodexOrgs(html: string): CodexOrg[] | null {
  const m = html.match(/const ORGS0=(\[[\s\S]*?\]);\s*\n/);
  if (!m) return null;
  try {
    const list = JSON.parse(m[1] ?? "[]") as unknown[];
    return list.flatMap((a) =>
      Array.isArray(a) && typeof a[1] === "string"
        ? [
            {
              name: a[1],
              kind: typeof a[2] === "string" ? a[2] : "",
              aka: Array.isArray(a[3])
                ? a[3].filter((x): x is string => typeof x === "string")
                : [],
            },
          ]
        : [],
    );
  } catch {
    return null;
  }
}

/** Codex organizations after shared staff edits (codex_edits.orgs replaces the built-in list). */
export function codexOrgsWithEdits(
  base: CodexOrg[] | null,
  edits: CodexStoryEdits | null,
): CodexOrg[] | null {
  const ed = edits?.["orgs"];
  if (!Array.isArray(ed)) return base;
  return ed.flatMap((o) => {
    const r = asRecord(o);
    const name = str(r["name"]);
    return name
      ? [
          {
            name,
            kind: str(r["kind"]),
            aka: Array.isArray(r["aka"])
              ? r["aka"].filter((x): x is string => typeof x === "string")
              : [],
          },
        ]
      : [];
  });
}

export function compareOrganizations(
  db: readonly DbEntity[],
  codex: CodexOrg[] | null,
): { codex: number; db: number; issues: SyncIssue[] } {
  const groups = db.filter((e) => e.kind !== "character");
  const issues: SyncIssue[] = [];
  if (!codex) return { codex: 0, db: groups.length, issues };
  const add = (i: Omit<SyncIssue, "id" | "area">) =>
    issues.push({ ...i, area: "organization", id: `organization:${i.subject}:${i.cause}` });
  const dbKeys = new Map<string, DbEntity>();
  for (const g of groups)
    for (const n of [g.name, ...(g.alias ?? "").split(/\s*[·,]\s*/)]) {
      const k = orgKey(n);
      if (k && !dbKeys.has(k)) dbKeys.set(k, g);
    }
  const matched = new Set<string>();
  for (const o of codex) {
    const hit = [o.name, ...o.aka]
      .map(orgKey)
      .map((k) => dbKeys.get(k))
      .find(Boolean);
    if (hit) matched.add(hit.id);
    else
      add({
        cause: "codex-only",
        subject: o.name,
        visible: true,
        values: { codex: o.kind },
        note: "Listed on the Codex Organizations page but has no archive card, so other styles have no page for it.",
      });
  }
  for (const g of groups) {
    if (matched.has(g.id)) continue;
    add({
      cause: "archive-only",
      subject: g.name,
      visible: true,
      values: { db: g.kind },
      note: "Archive group the Codex list does not have; the Codex shows it only through the feed when it has members.",
    });
  }
  return { codex: codex.length, db: groups.length, issues };
}

/* ---------------- Shared and device-local settings ---------------- */

export interface DeviceSetting {
  key: string;
  /** Kept in IndexedDB, not localStorage (not read here). */
  idb?: boolean;
  label: string;
  note: string;
}

/** Per-device keys (localStorage/IndexedDB) that never reach other devices or readers. */
export const DEVICE_LOCAL_SETTINGS: readonly DeviceSetting[] = [
  {
    key: "scu-codex-v1",
    label: "Codex saved state",
    note: "Ability assignments, emblem style, reveal position and ability drafts. Shared story edits (codex_edits) replace its edit layer on load; everything else stays on this device.",
  },
  { key: "scu-ui-style", label: "UI style", note: "Which style this device opens." },
  {
    key: "scu-layout-mode",
    label: "Layout mode",
    note: "Auto / PC / Phone layout on this device.",
  },
  {
    key: "scu-codex-card-view",
    label: "Codex card view",
    note: "Banners or Cinematic cards on the Codex Cast tab.",
  },
  {
    key: "scu-card-view",
    label: "Classic card view",
    note: "Grid or list cards in Classic sections.",
  },
  {
    key: "scu-nexus-static-emblems",
    label: "Emblem motion",
    note: "Follow device or Always static emblems.",
  },
  {
    key: "scu-reading-mode",
    label: "Reading mode",
    note: "Larger body text and dimmed ambient layers.",
  },
  {
    key: "scu-view-as-reader",
    label: "View as reader",
    note: "Hides staff tools and applies the seal on this device only.",
  },
  {
    key: "scu_lore_explorer_overrides_v1",
    label: "Lore Explorer overrides",
    note: "Tier/status edits made in the Lore Explorer are saved only in this browser, and the Explorer reads raw archive rows without the canon merge, so it can disagree with every style.",
  },
  {
    key: "scu_custom_abilities",
    label: "Custom abilities (local copy)",
    note: "Local copy of admin-defined abilities; another device may hold an older copy.",
  },
  {
    key: "scu-rq-idb-cache-v1",
    idb: true,
    label: "Offline archive cache (IndexedDB)",
    note: "Archive answers cached for up to 24 h; open pages refresh on live updates, but a device that was offline can show older data until it reloads.",
  },
];

export interface DeviceSettingState extends DeviceSetting {
  /** null when it lives in IndexedDB and is not read here. */
  present: boolean | null;
  bytes: number;
}

export function readDeviceSettings(storage: Pick<Storage, "getItem"> | null): DeviceSettingState[] {
  return DEVICE_LOCAL_SETTINGS.map((s) => {
    if (s.idb) return { ...s, present: null, bytes: 0 };
    let raw: string | null = null;
    try {
      raw = storage?.getItem(s.key) ?? null;
    } catch {
      raw = null;
    }
    return { ...s, present: raw !== null, bytes: raw?.length ?? 0 };
  });
}

/** Shared settings that make readers see a different set than staff (seal, masks, missing edits row). */
export function sharedSettingIssues(opts: {
  spoiler: {
    characters?: boolean;
    abilities?: boolean;
    archive?: boolean;
    series?: boolean;
    seal?: string | null;
  } | null;
  codexEditsRow: boolean;
  localCodexEditKeys: readonly string[];
}): SyncIssue[] {
  const out: SyncIssue[] = [];
  const add = (subject: string, cause: SyncCause, note: string, visible = true) =>
    out.push({ id: `setting:${subject}`, area: "setting", cause, subject, visible, note });
  const sp = opts.spoiler;
  if (sp?.seal)
    add(
      "Story seal",
      "shared-setting",
      `The seal is at "${sp.seal}": readers (and staff viewing as reader) do not see later events, people who first appear later, or later deaths.`,
    );
  const masks = (["characters", "abilities", "archive", "series"] as const).filter((k) => sp?.[k]);
  if (masks.length)
    add(
      "Spoiler masks",
      "shared-setting",
      `Masks on: ${masks.join(", ")}. Masked parts are blurred or left out for readers in every style.`,
    );
  if (!opts.codexEditsRow)
    add(
      "codex_edits row",
      "device-local",
      "There is no shared codex_edits row yet, so each device's Codex keeps its own story edits. Saving any story edit in the Codex as staff creates it.",
    );
  if (!opts.codexEditsRow && opts.localCodexEditKeys.length)
    add(
      "Codex edits on this device",
      "device-local",
      `This device's Codex holds local edits (${opts.localCodexEditKeys.join(", ")}) that no other device sees.`,
    );
  return out;
}

/** Story-edit keys present in this device's Codex state (scu-codex-v1 .ed). */
export function localCodexEditKeys(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const ed = asRecord(asRecord(JSON.parse(raw))["ed"]);
    return Object.keys(ed).filter((k) => {
      const v = ed[k];
      return Array.isArray(v)
        ? v.length > 0
        : v && typeof v === "object"
          ? Object.keys(v).length > 0
          : !!v;
    });
  } catch {
    return [];
  }
}

/* ---------------- Report ---------------- */

export interface SyncReportInput {
  db: readonly DbEntity[];
  mergedCharacters: readonly DbEntity[];
  dbEvents: readonly DbEvent[];
  mergedEvents: readonly DbEvent[];
  edits: CodexStoryEdits | null;
  aliasNorms: readonly string[] | null;
  series: readonly DbSeries[] | null;
  codexOrgs: CodexOrg[] | null;
  baselineAt: string;
  settingIssues?: SyncIssue[];
}

export interface SyncReport {
  migrations: MigrationCheck[];
  characters: CharacterRow[];
  issues: SyncIssue[];
  counts: {
    canonCharacters: number;
    castCharacters: number;
    dbCharacters: number;
    mergedCharacters: number;
    chronicleEvents: number;
    dbEvents: number;
    mergedEvents: number;
    codexOrgs: number;
    dbOrgs: number;
    byCause: Record<SyncCause, number>;
    visible: number;
  };
}

export function buildSyncReport(input: SyncReportInput): SyncReport {
  const migrations = checkMigrations({
    entities: input.db,
    aliasNorms: input.aliasNorms,
    series: input.series,
    events: input.dbEvents,
    edits: input.edits,
  });
  const ch = compareCharacters({ db: input.db, merged: input.mergedCharacters });
  const ev = compareEvents({
    db: input.dbEvents.filter((r) => !isCanonOnlyId(r.id)),
    merged: input.mergedEvents,
    edits: input.edits,
    baselineAt: input.baselineAt,
  });
  const org = compareOrganizations(input.db, codexOrgsWithEdits(input.codexOrgs, input.edits));
  const issues = [...(input.settingIssues ?? []), ...ch.issues, ...ev.issues, ...org.issues];
  const byCause = Object.fromEntries(Object.keys(CAUSE_LABEL).map((k) => [k, 0])) as Record<
    SyncCause,
    number
  >;
  for (const i of issues) byCause[i.cause]++;
  return {
    migrations,
    characters: ch.rows,
    issues,
    counts: {
      canonCharacters: codexCanon.cast.length,
      castCharacters: SCU_CAST.length,
      dbCharacters: input.db.filter((e) => e.kind === "character").length,
      mergedCharacters: input.mergedCharacters.filter((e) => e.kind === "character").length,
      chronicleEvents: ev.chronicle,
      dbEvents: input.dbEvents.length,
      mergedEvents: input.mergedEvents.length,
      codexOrgs: org.codex,
      dbOrgs: org.db,
      byCause,
      visible: issues.filter((i) => i.visible).length,
    },
  };
}

const STATE_LABEL: Record<MigrationState, string> = {
  applied: "Applied",
  partial: "Partial",
  missing: "Not applied",
};
export const migrationStateLabel = (s: MigrationState) => STATE_LABEL[s];

/** Plain-text report for pasting into a chat. */
export function formatSyncReport(
  r: SyncReport,
  opts: {
    issues?: readonly SyncIssue[];
    devices?: readonly DeviceSettingState[];
    when?: string;
  } = {},
): string {
  const c = r.counts;
  const lines: string[] = [`SCU sync check${opts.when ? ` (${opts.when})` : ""}`, ""];
  lines.push(
    `Characters: Codex canon ${c.canonCharacters}, cast chart ${c.castCharacters}, archive rows ${c.dbCharacters}, shown in styles ${c.mergedCharacters}`,
    `Events: Chronicle ${c.chronicleEvents}, archive rows ${c.dbEvents}, shown in styles ${c.mergedEvents}`,
    `Organizations: Codex ${c.codexOrgs}, archive ${c.dbOrgs}`,
    `Mismatches seen by readers: ${c.visible} of ${r.issues.length}`,
    "",
    "Migrations:",
  );
  for (const m of r.migrations) {
    lines.push(`- ${m.id} ${m.title}: ${STATE_LABEL[m.state]}`);
    for (const e of m.evidence) lines.push(`    ${e.ok ? "ok " : "no "} ${e.label}: ${e.detail}`);
    if (m.state !== "applied") lines.push(`    -> ${m.action}`);
  }
  lines.push("", "Mismatches by cause:");
  for (const [k, n] of Object.entries(c.byCause))
    if (n) lines.push(`- ${CAUSE_LABEL[k as SyncCause]}: ${n}`);
  const list = opts.issues ?? r.issues;
  const grouped = new Map<SyncCause, SyncIssue[]>();
  for (const i of list) grouped.set(i.cause, [...(grouped.get(i.cause) ?? []), i]);
  for (const [cause, items] of grouped) {
    lines.push("", `## ${CAUSE_LABEL[cause]} (${items.length})`);
    for (const i of items) {
      const vals = Object.entries(i.values ?? {})
        .filter(([, v]) => v)
        .map(([k, v]) => `${k}="${String(v).slice(0, 120)}"`)
        .join(" ");
      lines.push(
        `- [${i.area}] ${i.subject}${i.field ? ` / ${i.field}` : ""}${i.visible ? " (readers see it)" : ""}${vals ? ` ${vals}` : ""}`,
      );
    }
  }
  if (opts.devices?.length) {
    lines.push("", "Device-local settings on this device (never synced):");
    for (const d of opts.devices)
      lines.push(
        `- ${d.label} (${d.key}): ${d.present === null ? "IndexedDB" : d.present ? `set, ${d.bytes} chars` : "not set"}`,
      );
  }
  return lines.join("\n");
}
