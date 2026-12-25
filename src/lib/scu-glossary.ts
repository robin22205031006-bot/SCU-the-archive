/**
 * Canon-grounded SCU Glossary & inline term matching helpers.
 * Strictly spoiler-safe definitions drawn from the archive's core worldbuilding;
 * late-season twists and deaths are intentionally excluded.
 */

export interface GlossaryTerm {
  id: string;
  term: string;
  aliases?: readonly string[];
  category: "power" | "clan" | "order" | "relic" | "realm" | "concept";
  definition: string;
}

export const SCU_GLOSSARY: readonly GlossaryTerm[] = [
  {
    id: "aether",
    term: "Aether",
    aliases: ["Aether Dominion"],
    category: "power",
    definition:
      "The foundational layer between matter and soul—capable of phasing, soul-touch, and void erasure.",
  },
  {
    id: "balance-host",
    term: "Balance Host",
    aliases: ["Balance host"],
    category: "concept",
    definition:
      "A rare vessel connected to the equilibrium between matter, soul, and cosmic forces across the SCU.",
  },
  {
    id: "judgement",
    term: "Athena's Judgement",
    aliases: ["Golden Court", "Judicium Aureum"],
    category: "power",
    definition:
      "Mythic verdict authority weighing moral weight to deliver guilty, dual fault, or innocent rulings at a cost.",
  },
  {
    id: "omni-ergon",
    term: "Omni-Ergon",
    category: "power",
    definition:
      "Mythic energy vessel ability that absorbs, stores, converts, and releases incoming energies.",
  },
  {
    id: "wind-guardian",
    term: "Wind Guardian",
    aliases: ["Sky Guardian"],
    category: "power",
    definition:
      "Elemental guardianship over wind, gales, and sky—manifesting in high-stakes states.",
  },
  {
    id: "water-guardian",
    term: "Water Guardian",
    aliases: ["Aqua Guardian"],
    category: "power",
    definition:
      "Elemental guardianship over water's flow and pressure, unlocking Cryokinesis in guardian state.",
  },
  {
    id: "kara-yazgi",
    term: "Kara Yazgı",
    aliases: ["Kara Yazgi"],
    category: "relic",
    definition:
      "A storied relic blade passed down through chosen guardians and heirs rather than forged by modern hands.",
  },
  {
    id: "nezha",
    term: "The Nezha",
    aliases: ["Nezha"],
    category: "clan",
    definition: "The ancient water clan linked to hydrokinesis and the Water Guardian lineage.",
  },
  {
    id: "el-mansur",
    term: "El-Mansur",
    category: "clan",
    definition:
      "A prominent bloodline tied to storm, leadership, and legacy conflicts across generations.",
  },
  {
    id: "al-ahd",
    term: "Al-Ahd",
    category: "clan",
    definition:
      "An historic lineage famed for incorruptible resolve, silent blade work, and peak human mastery.",
  },
  {
    id: "kurohana",
    term: "Kurohana",
    category: "clan",
    definition: "A storied clan whose history intertwines with Kara and modern sword traditions.",
  },
  {
    id: "nullborn",
    term: "Nullborn",
    category: "order",
    definition:
      "A secretive, centuries-old order whose operatives and cells have shaped hidden conflicts across eras.",
  },
  {
    id: "dew",
    term: "DEW",
    category: "order",
    definition:
      "A covert tactical organization tied to operative training, experimental programs, and Redline history.",
  },
  {
    id: "ichor",
    term: "Ichor",
    category: "concept",
    definition:
      "An enhancement program pushing human strength, speed, and recovery to peak operational output.",
  },
  {
    id: "sentinels",
    term: "Sentinels",
    category: "order",
    definition: "The core heroic team around which Seasons 1–5 of the primary timeline revolve.",
  },
  {
    id: "redline",
    term: "Redline",
    category: "order",
    definition:
      "A sharper post-Sentinels tactical unit and story chapter operating in the fallout of earlier arcs.",
  },
  {
    id: "aethmos",
    term: "Aethmos",
    category: "realm",
    definition:
      "A key location linked to signal contact and higher-order conflicts in Between Worlds.",
  },
  {
    id: "siphon-stone",
    term: "Aether Siphon Stone",
    aliases: ["siphon stone"],
    category: "relic",
    definition:
      "A rare stone capable of capping or channeling Aether energy when wielded or paired with tech.",
  },
];

export const GLOSSARY_CATEGORY_LABELS: Record<GlossaryTerm["category"], string> = {
  power: "Power",
  clan: "Clan & Bloodline",
  order: "Order & Team",
  relic: "Relic",
  realm: "Realm & Place",
  concept: "Concept",
};

export interface GlossarySegment {
  text: string;
  term?: GlossaryTerm;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const MATCHER_TABLE = (() => {
  const pairs: Array<{ phrase: string; term: GlossaryTerm }> = [];
  for (const t of SCU_GLOSSARY) {
    pairs.push({ phrase: t.term, term: t });
    for (const a of t.aliases ?? []) {
      pairs.push({ phrase: a, term: t });
    }
  }
  pairs.sort((a, b) => b.phrase.length - a.phrase.length);
  const byLower = new Map<string, GlossaryTerm>();
  const parts: string[] = [];
  for (const p of pairs) {
    const key = p.phrase.toLowerCase();
    if (!byLower.has(key)) {
      byLower.set(key, p.term);
      parts.push(escapeRegExp(p.phrase));
    }
  }
  return {
    byLower,
    regex: parts.length ? new RegExp(`\\b(${parts.join("|")})\\b`, "gi") : null,
  };
})();

/** Splits plain text into segments with matched SCU glossary terms annotated. */
export function annotateGlossaryTerms(text: string, maxUnique = 6): GlossarySegment[] {
  if (!text || !MATCHER_TABLE.regex) return [{ text }];
  const re = new RegExp(MATCHER_TABLE.regex.source, "gi");
  const seen = new Set<string>();
  const out: GlossarySegment[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    const hit = match[0];
    const term = MATCHER_TABLE.byLower.get(hit.toLowerCase());
    if (!term || seen.has(term.id) || seen.size >= maxUnique) continue;
    if (match.index > last) out.push({ text: text.slice(last, match.index) });
    out.push({ text: hit, term });
    seen.add(term.id);
    last = match.index + hit.length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out.length ? out : [{ text }];
}

export function searchGlossary(query: string, category = "all"): GlossaryTerm[] {
  const q = query.trim().toLowerCase();
  return SCU_GLOSSARY.filter((t) => {
    if (category !== "all" && t.category !== category) return false;
    if (!q) return true;
    return (
      t.term.toLowerCase().includes(q) ||
      t.definition.toLowerCase().includes(q) ||
      (t.aliases ?? []).some((a) => a.toLowerCase().includes(q))
    );
  });
}
