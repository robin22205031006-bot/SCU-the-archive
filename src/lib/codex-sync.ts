/**
 * Codex -> archive sync planning (pure, tested). Staff edits saved inside the Codex are turned
 * into the smallest archive change; writes then go through the app's existing checked paths
 * (saveSeasonTitles for seasons, the RLS-protected client for character cards).
 */

/**
 * New positional season titles for an archive series, or null when nothing changes. Only
 * seasons the archive already has are touched (adding seasons stays a Series-page action), and
 * a blank Codex title never erases an archive title.
 */
export function planSeasonTitles(
  current: readonly string[],
  codexSeasons: ReadonlyArray<{ n: number; name: string }>,
): string[] | null {
  const next = [...current];
  let changed = false;
  for (const s of codexSeasons) {
    const i = s.n - 1;
    const name = (s.name ?? "").trim();
    if (i < 0 || i >= next.length || !name) continue;
    if ((next[i] ?? "").trim() !== name) {
      next[i] = name;
      changed = true;
    }
  }
  return changed ? next : null;
}

export interface CharacterCardPatch {
  alias?: string;
  description?: string;
  stats?: Record<string, unknown>;
  locked_fields: string[];
}

/**
 * Card fields a Codex character edit changes. Title/codename maps to alias, the "who they
 * are" text to description, and real name / bloodline to stats.real_name / stats.bloodline
 * (the fields every style's dossier reads); changed fields are locked so imports never
 * overwrite them. Returns null when nothing differs. Blank Codex values never erase archive text.
 */
export function planCharacterPatch(
  card: {
    alias: string | null;
    description: string | null;
    locked_fields: string[] | null;
    stats?: unknown;
  },
  edit: {
    title?: string | undefined;
    abil?: string | undefined;
    real?: string | undefined;
    blood?: string | undefined;
  },
): CharacterCardPatch | null {
  const patch: CharacterCardPatch = { locked_fields: [...(card.locked_fields ?? [])] };
  const lock = (f: string) => {
    if (!patch.locked_fields.includes(f)) patch.locked_fields.push(f);
  };
  const title = (edit.title ?? "").trim();
  const desc = (edit.abil ?? "").trim();
  if (title && title !== (card.alias ?? "").trim()) {
    patch.alias = title;
    lock("alias");
  }
  if (desc && desc !== (card.description ?? "").trim()) {
    patch.description = desc;
    lock("description");
  }
  const stats =
    card.stats && typeof card.stats === "object" && !Array.isArray(card.stats)
      ? (card.stats as Record<string, unknown>)
      : {};
  const next = { ...stats };
  let statsChanged = false;
  for (const [key, raw] of [
    ["real_name", edit.real],
    ["bloodline", edit.blood],
  ] as const) {
    const v = (raw ?? "").trim();
    if (v && v !== (typeof stats[key] === "string" ? (stats[key] as string).trim() : "")) {
      next[key] = v;
      statsChanged = true;
    }
  }
  if (statsChanged) {
    patch.stats = next;
    lock("stats");
  }
  return patch.alias === undefined && patch.description === undefined && !patch.stats
    ? null
    : patch;
}
