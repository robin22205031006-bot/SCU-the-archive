import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { codexAbilitiesFor, codexCanon, codexCastName } from "./codex-canon";
import { normalize } from "./lore-merge";
import { canonStatusLabel, canonTitleParts } from "./story-dataset";
import { canonFirstAbilities } from "./sync-fixes";

/**
 * Staff-only resolver for locked-field conflicts between an archive card and
 * Codex canon. Nothing runs automatically — staff locks always win until a
 * staff member explicitly picks "Use canon" or "Unlock" for a specific card.
 */

export type ConflictField = "title" | "status" | "real name" | "bloodline" | "abilities";
export type ConflictResolution = "use-canon" | "use-canon-exact" | "unlock";

export interface LockedConflictItem {
  id: string;
  entityId: string;
  entityName: string;
  canonName: string;
  field: ConflictField;
  lockKey: "alias" | "status" | "stats" | "abilities";
  archiveValue: string;
  canonValue: string;
  /** True when non-Codex styles and Codex currently show different values to readers. */
  stylesDiffer: boolean;
  lockedFields: string[];
  rawStats: unknown;
  rawAbilities: string[];
}

export interface ConflictEntityRow {
  id: string;
  kind: string;
  name: string;
  alias?: string | null;
  status?: string | null;
  abilities?: string[] | null;
  stats?: unknown;
  locked_fields?: string[] | null;
}

const asRecord = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

const titleKey = (s: string) => normalize(s).replace(/^the\s+/, "");
const same = (a: string, b: string) => normalize(a) === normalize(b);

const abilityNorm = (s: string) =>
  normalize(s.replace(/\*$/, ""))
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

function pickPrimary(rows: ConflictEntityRow[], canonName: string): ConflictEntityRow | undefined {
  return rows.find((r) => same(r.name, canonName)) ?? rows[0];
}

/** Collects every character-level locked field conflict for the staff conflict picker. */
export function buildLockedConflicts(db: readonly ConflictEntityRow[]): LockedConflictItem[] {
  const byCast = new Map<string, ConflictEntityRow[]>();
  for (const e of db) {
    if (e.kind !== "character") continue;
    const c = codexCastName(e.name, e.alias ?? null);
    if (c) byCast.set(c, [...(byCast.get(c) ?? []), e]);
  }

  const out: LockedConflictItem[] = [];
  for (const c of codexCanon.cast) {
    const dbRows = byCast.get(c.name) ?? [];
    const card = pickPrimary(dbRows, c.name);
    if (!card) continue;
    const locks = card.locked_fields ?? [];
    const lockSet = new Set(locks);
    const stats = asRecord(card.stats);

    // Title (alias)
    if (lockSet.has("alias") && c.codename.trim()) {
      const aliasKeys = new Set(
        (card.alias ?? "")
          .split(/\s*[·,]\s*/)
          .map(titleKey)
          .filter(Boolean),
      );
      const canonParts = canonTitleParts(c.codename);
      const differs = canonParts.some(
        (p) => !aliasKeys.has(titleKey(p)) && !same(p, card.name),
      );
      if (differs) {
        out.push({
          id: `${card.id}:title`,
          entityId: card.id,
          entityName: card.name,
          canonName: c.name,
          field: "title",
          lockKey: "alias",
          archiveValue: str(card.alias) || "(empty)",
          canonValue: c.codename,
          stylesDiffer: false, // locked alias wins in every style including Codex
          lockedFields: locks,
          rawStats: card.stats,
          rawAbilities: card.abilities ?? [],
        });
      }
    }

    // Status
    const canonStatus = canonStatusLabel(c);
    if (lockSet.has("status") && canonStatus && !same(card.status ?? "", canonStatus)) {
      out.push({
        id: `${card.id}:status`,
        entityId: card.id,
        entityName: card.name,
        canonName: c.name,
        field: "status",
        lockKey: "status",
        archiveValue: str(card.status) || "(empty)",
        canonValue: canonStatus,
        stylesDiffer: false, // locked status wins in every style including Codex
        lockedFields: locks,
        rawStats: card.stats,
        rawAbilities: card.abilities ?? [],
      });
    }

    // Real name & Bloodline (share the "stats" lock; DB value wins outside Codex)
    for (const [field, key, canonVal] of [
      ["real name", "real_name", c.realName],
      ["bloodline", "bloodline", c.bloodline],
    ] as const) {
      const own = str(stats[key]);
      if (lockSet.has("stats") && canonVal.trim() && own && !same(own, canonVal)) {
        out.push({
          id: `${card.id}:${field}`,
          entityId: card.id,
          entityName: card.name,
          canonName: c.name,
          field,
          lockKey: "stats",
          archiveValue: own,
          canonValue: canonVal,
          stylesDiffer: true,
          lockedFields: locks,
          rawStats: card.stats,
          rawAbilities: card.abilities ?? [],
        });
      }
    }

    // Abilities
    const canonAb = codexAbilitiesFor(c.name);
    if (lockSet.has("abilities") && canonAb.length) {
      const ownArr = card.abilities ?? [];
      const ownKeys = new Set(ownArr.map(abilityNorm));
      const lack = canonAb.filter((a) => {
        const k = abilityNorm(a);
        return ![...ownKeys].some((o) => o === k || o.startsWith(`${k}_`) || k.startsWith(`${o}_`));
      });
      if (lack.length) {
        out.push({
          id: `${card.id}:abilities`,
          entityId: card.id,
          entityName: card.name,
          canonName: c.name,
          field: "abilities",
          lockKey: "abilities",
          archiveValue: ownArr.join(", ") || "(empty)",
          canonValue: canonAb.join(", "),
          stylesDiffer: true,
          lockedFields: locks,
          rawStats: card.stats,
          rawAbilities: ownArr,
        });
      }
    }
  }
  return out;
}

/** Applies a staff member's explicit choice for one locked conflict via RLS. */
export async function resolveLockedConflict(
  item: LockedConflictItem,
  action: ConflictResolution,
): Promise<string> {
  // Always re-read fresh locks/stats/abilities so concurrent edits aren't overwritten.
  const { data: fresh, error: readErr } = await supabase
    .from("entities")
    .select("id, alias, status, abilities, stats, locked_fields")
    .eq("id", item.entityId)
    .single();
  if (readErr) throw readErr;

  const locks = (fresh.locked_fields ?? []) as string[];
  const withoutLock = (key: string) => locks.filter((f) => f !== key);

  if (action === "unlock") {
    const nextLocks = withoutLock(item.lockKey);
    const { error } = await supabase
      .from("entities")
      .update({ locked_fields: nextLocks })
      .eq("id", item.entityId);
    if (error) throw error;
    return `Unlocked ${item.field === "real name" || item.field === "bloodline" ? "stats" : item.field} on ${item.entityName}.`;
  }

  if (item.field === "title") {
    const { error } = await supabase
      .from("entities")
      .update({
        alias: item.canonValue,
        locked_fields: withoutLock("alias"),
      })
      .eq("id", item.entityId);
    if (error) throw error;
    return `Updated ${item.entityName}'s title to canon.`;
  }

  if (item.field === "status") {
    const { error } = await supabase
      .from("entities")
      .update({
        status: item.canonValue,
        locked_fields: withoutLock("status"),
      })
      .eq("id", item.entityId);
    if (error) throw error;
    return `Updated ${item.entityName}'s status to ${item.canonValue}.`;
  }

  if (item.field === "real name" || item.field === "bloodline") {
    const statKey = item.field === "real name" ? "real_name" : "bloodline";
    const nextStats = { ...asRecord(fresh.stats), [statKey]: item.canonValue };
    const { error } = await supabase
      .from("entities")
      .update({ stats: nextStats as unknown as NonNullable<Json> })
      .eq("id", item.entityId);
    if (error) throw error;
    return `Updated ${item.entityName}'s ${item.field} to canon.`;
  }

  // Abilities
  const canonAb = codexAbilitiesFor(item.canonName);
  const nextAb =
    action === "use-canon-exact"
      ? canonAb
      : canonFirstAbilities(canonAb, (fresh.abilities ?? []) as string[]);
  const { error } = await supabase
    .from("entities")
    .update({ abilities: nextAb })
    .eq("id", item.entityId);
  if (error) throw error;
  return action === "use-canon-exact"
    ? `Replaced ${item.entityName}'s abilities with Codex canon.`
    : `Ordered ${item.entityName}'s abilities canon-first (extras kept).`;
}
