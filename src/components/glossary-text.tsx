import { useMemo, useState } from "react";
import { BookOpen, Search } from "lucide-react";
import {
  GLOSSARY_CATEGORY_LABELS,
  annotateGlossaryTerms,
  searchGlossary,
  type GlossaryTerm,
} from "@/lib/scu-glossary";

/**
 * Renders plain dossier text with subtle dotted underlines on SCU lore terms.
 * Tap or focus any underlined term to reveal a spoiler-safe inline definition.
 */
export function GlossaryText({ text }: { text: string }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const segs = useMemo(() => annotateGlossaryTerms(text), [text]);
  const activeTerm = segs.find((s) => s.term?.id === openId)?.term ?? null;

  return (
    <>
      {segs.map((s, i) =>
        s.term ? (
          <button
            key={`${s.term.id}-${i}`}
            type="button"
            onClick={() => setOpenId((cur) => (cur === s.term!.id ? null : s.term!.id))}
            title={s.term.definition}
            className="inline cursor-help border-b border-dotted border-accent/70 text-left font-medium text-foreground hover:text-accent"
          >
            {s.text}
          </button>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
      {activeTerm && (
        <span
          role="note"
          className="mt-1.5 block rounded-lg border border-accent/35 bg-accent/10 px-2.5 py-1.5 text-[11px] leading-snug text-foreground"
        >
          <strong className="font-semibold text-accent">{activeTerm.term}</strong>
          <span className="ml-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
            {GLOSSARY_CATEGORY_LABELS[activeTerm.category]}
          </span>
          <span className="mt-0.5 block text-foreground/85">{activeTerm.definition}</span>
        </span>
      )}
    </>
  );
}

/** Compact searchable SCU Glossary panel suitable for drawers, Start Here, or Reading Hub. */
export function GlossaryPanel({ compact = false }: { compact?: boolean }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const results = useMemo(() => searchGlossary(query, category), [query, category]);
  const cats: Array<["all" | GlossaryTerm["category"], string]> = [
    ["all", "All"],
    ["power", "Powers"],
    ["clan", "Clans"],
    ["order", "Orders"],
    ["relic", "Relics"],
    ["realm", "Realms"],
    ["concept", "Concepts"],
  ];

  return (
    <div className={`grid gap-2.5 ${compact ? "text-xs" : "text-sm"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[180px] flex-1">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter glossary terms…"
            aria-label="Filter glossary terms"
            className="h-8 w-full rounded-lg border border-border/70 bg-background/70 pl-8 pr-2.5 text-xs text-foreground placeholder:text-muted-foreground"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {cats.map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setCategory(id)}
              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                category === id
                  ? "border-accent bg-accent/15 text-accent"
                  : "border-border/60 bg-background/50 text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {results.length === 0 ? (
        <p className="py-3 text-center text-xs text-muted-foreground">No matching lore terms.</p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((t) => (
            <article
              key={t.id}
              className="grid content-start gap-1 rounded-xl border border-border/60 bg-background/55 p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="inline-flex items-center gap-1 text-xs font-semibold text-foreground">
                  <BookOpen className="h-3 w-3 shrink-0 text-accent" aria-hidden="true" />
                  {t.term}
                </h4>
                <span className="shrink-0 text-[9px] uppercase tracking-wider text-muted-foreground">
                  {GLOSSARY_CATEGORY_LABELS[t.category]}
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">{t.definition}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
