/**
 * Spoiler-safe quotes gallery extractor reading real `quotes` sections from
 * visible character dossiers. Never invents dialogue.
 */
import type { Entity } from "@/lib/entities";
import { readStoryDossier } from "@/lib/story-dossier";
import { castGroupMeta, castMemberFor, type CastGroup } from "@/lib/scu-cast";

export interface ArchiveQuote {
  id: string;
  entityId: string;
  characterName: string;
  group: CastGroup | "others";
  groupLabel: string;
  text: string;
}

/** Collects deduplicated quotes from currently visible (already spoiler-filtered) characters. */
export function collectArchiveQuotes(chars: readonly Entity[]): ArchiveQuote[] {
  const out: ArchiveQuote[] = [];
  const seen = new Set<string>();

  for (const c of chars) {
    const dossier = readStoryDossier(c);
    const quoteSec = dossier?.sections.find((s) => s.key === "quotes");
    if (!quoteSec?.items.length) continue;
    const cast = castMemberFor(c.name);
    const group = cast?.group ?? "others";
    const groupLabel = castGroupMeta(group)?.label ?? "Others";

    quoteSec.items.forEach((raw, idx) => {
      const cleaned = raw.replace(/\s+/g, " ").trim();
      if (cleaned.length < 4) return;
      const dedupeKey = `${c.name.toLowerCase()}::${cleaned.toLowerCase()}`;
      if (seen.has(dedupeKey)) return;
      seen.add(dedupeKey);
      out.push({
        id: `${c.id}-q-${idx}`,
        entityId: c.id,
        characterName: c.name,
        group,
        groupLabel,
        text: cleaned,
      });
    });
  }

  return out;
}

export function filterArchiveQuotes(
  quotes: readonly ArchiveQuote[],
  query: string,
  group: CastGroup | "all" = "all",
): ArchiveQuote[] {
  const q = query.trim().toLowerCase();
  return quotes.filter((item) => {
    if (group !== "all" && item.group !== group) return false;
    if (!q) return true;
    return (
      item.text.toLowerCase().includes(q) ||
      item.characterName.toLowerCase().includes(q) ||
      item.groupLabel.toLowerCase().includes(q)
    );
  });
}
