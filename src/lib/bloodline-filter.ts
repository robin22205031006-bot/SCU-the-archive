/**
 * Interactive bloodline & faction filter helpers derived strictly from canon cast
 * metadata and dossier entries (no invented lineages).
 */
import { readDossier } from "@/lib/nexus-season";
import { castMemberFor } from "@/lib/scu-cast";

export interface BloodlineBucket {
  id: string;
  label: string;
  count: number;
}

const KNOWN_BLOODLINE_PATTERNS: ReadonlyArray<{ id: string; label: string; re: RegExp }> = [
  { id: "el-mansur", label: "El-Mansur", re: /\bel[- ]?mansur\b/i },
  { id: "nezha", label: "The Nezha", re: /\bnezha\b/i },
  { id: "al-ahd", label: "Al-Ahd", re: /\bal[- ]?ahd\b/i },
  { id: "kurohana", label: "Kurohana", re: /\bkurohana\b/i },
  { id: "kara", label: "Kara", re: /\bkara\b/i },
  { id: "zaan", label: "Zaan line", re: /\bzaan\b/i },
  { id: "khalid", label: "Khalid line", re: /\bkhalid\b/i },
  { id: "nullborn", label: "Nullborn", re: /\bnullborn\b/i },
  { id: "divine-beast", label: "Divine Beast", re: /\bdivine beast\b/i },
  { id: "balance-host", label: "Balance Host", re: /\bbalance host\b/i },
  { id: "celestial", label: "Celestial", re: /\bcelestial\b/i },
  { id: "draconic", label: "Dragon / Draconic", re: /\bdragon|draconic\b/i },
  { id: "phantom", label: "Phantom / Demon", re: /\bphantom|demonic|demon\b/i },
];

export function rawBloodlineText(entity: { name: string; stats?: unknown }): string {
  const parts: string[] = [];
  const cast = castMemberFor(entity.name);
  if (cast?.bloodline) parts.push(cast.bloodline);
  const dossier = readDossier(entity.stats);
  for (const entry of Object.values(dossier)) {
    if (entry && typeof entry === "object" && typeof entry.bloodline === "string") {
      parts.push(entry.bloodline);
    }
  }
  return parts.join(" · ").trim();
}

/** Extracts normalized bloodline bucket IDs matching a character's canon record. */
export function extractBloodlineIds(entity: { name: string; stats?: unknown }): string[] {
  const text = rawBloodlineText(entity);
  if (!text) return [];
  const hits: string[] = [];
  for (const rule of KNOWN_BLOODLINE_PATTERNS) {
    if (rule.re.test(text)) hits.push(rule.id);
  }
  return hits;
}

/** Returns bloodline filter options present in the currently visible cast list. */
export function collectBloodlineBuckets(
  entities: ReadonlyArray<{ name: string; kind?: string; stats?: unknown }>,
): BloodlineBucket[] {
  const counts = new Map<string, number>();
  for (const e of entities) {
    if (e.kind && e.kind !== "character") continue;
    for (const id of extractBloodlineIds(e)) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  return KNOWN_BLOODLINE_PATTERNS.filter((r) => (counts.get(r.id) ?? 0) > 0)
    .map((r) => ({ id: r.id, label: r.label, count: counts.get(r.id) ?? 0 }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function matchesBloodline(
  entity: { name: string; stats?: unknown },
  bloodlineId: string,
): boolean {
  if (!bloodlineId || bloodlineId === "all") return true;
  return extractBloodlineIds(entity).includes(bloodlineId);
}
