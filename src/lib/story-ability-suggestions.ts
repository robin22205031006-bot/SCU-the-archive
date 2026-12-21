import pdfCluesData from "@/generated/pdf-lore-clues.json";
import {
  codexAbilitiesFor,
  codexCanon,
  codexCastName,
  type CodexCanonGroup,
} from "@/lib/codex-canon";
import { canonicalCharacterName } from "@/lib/adminLoreSync";
import type { Entity } from "@/lib/entities";

export interface RawPdfLoreClue {
  character: string;
  aliasOf: string | null;
  source: string;
  sourceKind: "dossier" | "pdf";
  suggestedAbility: string | null;
  suggestedBranch: string;
  suggestedSector: "ability" | "skill" | "role";
  suggestedTier: string;
  clueText: string;
  quote: string;
}

export interface PdfLoreCluesPayload {
  generatedFrom: string;
  pdfCount: number;
  dossierCount: number;
  clues: RawPdfLoreClue[];
}

export type SuggestionStatus = "unmapped" | "mapped" | "alias";

export interface StoryAbilitySuggestion extends RawPdfLoreClue {
  id: string;
  /** Resolved Codex cast name when matched, otherwise null. */
  castName: string | null;
  /** Matched archive entity id when live entities are passed. */
  entityId: string | null;
  /** Current canon abilities held by this character (via codexCastName). */
  currentAbilities: string[];
  /** Status relative to canon + alias map. */
  status: SuggestionStatus;
  /** Whether the clue points to an alias rather than a separate person. */
  isAlias: boolean;
}

export interface UnattachedCanonGroup extends CodexCanonGroup {
  sector: "ability" | "skill" | "role";
}

export interface StoryAbilitySuggestionsSummary {
  generatedFrom: string;
  pdfCount: number;
  dossierCount: number;
  suggestions: StoryAbilitySuggestion[];
  unattachedGroups: UnattachedCanonGroup[];
  counts: {
    total: number;
    unmapped: number;
    mapped: number;
    alias: number;
    unattachedGroups: number;
  };
}

const PAYLOAD = pdfCluesData as PdfLoreCluesPayload;

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const tierToSector = (tier: string): "ability" | "skill" | "role" => {
  const t = tier.toLowerCase();
  if (t === "skills") return "skill";
  if (t === "roles") return "role";
  return "ability";
};

/**
 * Pure, browser-safe builder combining real PDF/dossier clues with Codex canon
 * and (optionally) live archive entities. Never invents lore, quotes, or tiers.
 */
export function buildStoryAbilitySuggestions(
  entities: readonly Entity[] = [],
): StoryAbilitySuggestionsSummary {
  const entityByKey = new Map<string, Entity>();
  for (const e of entities) {
    if (e.kind !== "character") continue;
    const k1 = canonicalCharacterName(e.name);
    if (k1 && !entityByKey.has(k1)) entityByKey.set(k1, e);
    for (const part of (e.alias ?? "").split(/[,/]/)) {
      const ka = canonicalCharacterName(part);
      if (ka && !entityByKey.has(ka)) entityByKey.set(ka, e);
    }
  }

  const branchByGroup = new Map<string, string>();
  for (const g of codexCanon.groups) {
    branchByGroup.set(norm(g.name), g.branch);
  }

  const suggestions: StoryAbilitySuggestion[] = PAYLOAD.clues.map((raw, idx) => {
    const castName = codexCastName(raw.character, raw.aliasOf ?? undefined);
    const lookupName = castName ?? raw.aliasOf ?? raw.character;
    const entity =
      entityByKey.get(canonicalCharacterName(lookupName)) ??
      entityByKey.get(canonicalCharacterName(raw.character)) ??
      null;

    const currentSet = new Set<string>(codexAbilitiesFor(lookupName));
    if (entity?.abilities?.length) {
      for (const a of entity.abilities) {
        if (a && a.trim()) currentSet.add(a.trim());
      }
    }
    const currentAbilities = [...currentSet];

    const isAlias = !!raw.aliasOf;
    const hasExactAbility = raw.suggestedAbility
      ? currentAbilities.some((a) => norm(a) === norm(raw.suggestedAbility!))
      : false;
    const hasSameBranchAbility =
      !raw.suggestedAbility &&
      raw.suggestedBranch !== "From the Archive" &&
      currentAbilities.some(
        (a) => norm(branchByGroup.get(norm(a)) ?? "") === norm(raw.suggestedBranch),
      );

    const alreadyMapped = hasExactAbility || hasSameBranchAbility;
    const status: SuggestionStatus = alreadyMapped ? "mapped" : isAlias ? "alias" : "unmapped";

    return {
      ...raw,
      id: `${raw.sourceKind}-${idx}-${norm(raw.character).replace(/\s+/g, "-")}`,
      castName,
      entityId: entity?.id ?? null,
      currentAbilities,
      status,
      isAlias,
    };
  });

  // Sort: unmapped first (dossier before pdf), then alias notes, then mapped.
  const statusOrder: Record<SuggestionStatus, number> = {
    unmapped: 0,
    alias: 1,
    mapped: 2,
  };
  suggestions.sort((a, b) => {
    const s = statusOrder[a.status] - statusOrder[b.status];
    if (s !== 0) return s;
    if (a.sourceKind !== b.sourceKind) return a.sourceKind === "dossier" ? -1 : 1;
    return a.character.localeCompare(b.character);
  });

  const unattachedGroups: UnattachedCanonGroup[] = codexCanon.groups
    .filter((g) => (g.holders?.length ?? 0) === 0)
    .map((g) => ({
      ...g,
      sector: tierToSector(g.tier),
    }));

  return {
    generatedFrom: PAYLOAD.generatedFrom,
    pdfCount: PAYLOAD.pdfCount,
    dossierCount: PAYLOAD.dossierCount,
    suggestions,
    unattachedGroups,
    counts: {
      total: suggestions.length,
      unmapped: suggestions.filter((s) => s.status === "unmapped").length,
      mapped: suggestions.filter((s) => s.status === "mapped").length,
      alias: suggestions.filter((s) => s.status === "alias").length,
      unattachedGroups: unattachedGroups.length,
    },
  };
}

export interface SuggestionFilters {
  query?: string;
  status?: "all" | SuggestionStatus;
  sector?: "all" | "ability" | "skill" | "role";
}

export function filterStoryAbilitySuggestions(
  items: readonly StoryAbilitySuggestion[],
  filters: SuggestionFilters,
): StoryAbilitySuggestion[] {
  const q = (filters.query ?? "").trim().toLowerCase();
  const status = filters.status ?? "all";
  const sector = filters.sector ?? "all";
  return items.filter((item) => {
    if (status !== "all" && item.status !== status) return false;
    if (sector !== "all" && item.suggestedSector !== sector) return false;
    if (!q) return true;
    return (
      item.character.toLowerCase().includes(q) ||
      (item.castName ?? "").toLowerCase().includes(q) ||
      (item.aliasOf ?? "").toLowerCase().includes(q) ||
      (item.suggestedAbility ?? "").toLowerCase().includes(q) ||
      item.suggestedBranch.toLowerCase().includes(q) ||
      item.source.toLowerCase().includes(q) ||
      item.clueText.toLowerCase().includes(q) ||
      item.quote.toLowerCase().includes(q)
    );
  });
}
