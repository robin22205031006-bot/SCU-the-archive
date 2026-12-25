import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Quote, RefreshCw, ScrollText, Sparkles } from "lucide-react";
import { entitiesQuery, timelineQuery } from "@/lib/entities";
import { collectArchiveQuotes, filterArchiveQuotes } from "@/lib/quotes-index";
import { readStoryDossier } from "@/lib/story-dossier";
import { computeReaderSeal, useReaderShield } from "@/lib/reader-shield";
import { applySealToCharacters } from "@/lib/spoiler-settings";
import { useSpoilerSettings } from "@/lib/spoiler-mask";
import { useIsStaff } from "@/hooks/use-admin";
import { CAST_GROUPS, castMemberFor, type CastGroup } from "@/lib/scu-cast";

/**
 * Spoiler-safe discovery strip featuring:
 * 1. Daily / Random Spotlight (encouraging exploration of deeper cast entries)
 * 2. Quotes & Iconic Moments Gallery (extracted purely from real dossiers)
 * 3. Canon Chronicle Snapshot (latest visible timeline events)
 */
export function DiscoverArchivePanels({ panelClass }: { panelClass: string }) {
  const [shieldPreset] = useReaderShield();
  const isStaff = useIsStaff();
  const spoilers = useSpoilerSettings();
  const allowQuotes = isStaff || !spoilers.characters;
  const allowTimeline = isStaff || (!spoilers.archive && !spoilers.seal);

  const { data: rawChars = [] } = useQuery(entitiesQuery(["character"]));
  const { data: events = [] } = useQuery({ ...timelineQuery, enabled: allowTimeline });

  const readerSeal = useMemo(() => computeReaderSeal(shieldPreset), [shieldPreset]);
  const chars = useMemo(
    () => (readerSeal ? applySealToCharacters(rawChars, readerSeal) : rawChars),
    [rawChars, readerSeal],
  );

  // Daily deterministic seed that can also be shuffled on tap
  const [shuffleOffset, setShuffleOffset] = useState(0);
  const spotlightPool = useMemo(() => {
    // Prefer entries beyond the first 10 main leads so deeper lore shines
    const deeper = chars.filter((c) => {
      const m = castMemberFor(c.name);
      return !m || m.order >= 10;
    });
    return deeper.length >= 5 ? deeper : chars;
  }, [chars]);

  const spotlight = useMemo(() => {
    if (!spotlightPool.length) return null;
    const daySeed = Math.floor(Date.now() / 86_400_000);
    const idx = Math.abs(daySeed + shuffleOffset) % spotlightPool.length;
    return spotlightPool[idx] ?? null;
  }, [spotlightPool, shuffleOffset]);

  const spotlightDossier = useMemo(
    () => (spotlight ? readStoryDossier(spotlight) : null),
    [spotlight],
  );

  // Quotes Gallery
  const [quoteQuery, setQuoteQuery] = useState("");
  const [quoteGroup, setQuoteGroup] = useState<CastGroup | "all">("all");
  const allQuotes = useMemo(
    () => (allowQuotes ? collectArchiveQuotes(chars) : []),
    [allowQuotes, chars],
  );
  const visibleQuotes = useMemo(
    () => filterArchiveQuotes(allQuotes, quoteQuery, quoteGroup).slice(0, 6),
    [allQuotes, quoteQuery, quoteGroup],
  );

  // Latest visible chronicle milestones
  const recentEvents = useMemo(
    () =>
      allowTimeline
        ? [...events].sort((a, b) => (b.sort_order ?? 0) - (a.sort_order ?? 0)).slice(0, 5)
        : [],
    [allowTimeline, events],
  );

  return (
    <div className="grid gap-4">
      {spotlight && (
        <section
          aria-label="Archive spotlight"
          data-spoiler="char"
          className={`grid gap-3 p-4 sm:p-5 ${panelClass}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-medium text-foreground">
              <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
              Discover spotlight
            </h2>
            <button
              type="button"
              onClick={() => setShuffleOffset((n) => n + 1)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border/80 bg-background/65 px-3 text-xs font-medium text-foreground hover:border-accent hover:text-accent"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Another entry
            </button>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <Link
                to="/character"
                search={{ e: spotlight.id }}
                className="text-base font-semibold text-foreground hover:text-accent hover:underline"
              >
                {spotlight.name}
              </Link>
              {spotlight.alias && allowQuotes && (
                <p className="text-xs text-muted-foreground">{spotlight.alias}</p>
              )}
              {(spotlightDossier?.summary || spotlight.role) && (
                <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                  {spotlightDossier?.summary || spotlight.role}
                </p>
              )}
            </div>
            <Link
              to="/character"
              search={{ e: spotlight.id }}
              className="inline-flex h-8 shrink-0 items-center rounded-full border border-accent/50 bg-accent/10 px-3 text-xs font-medium text-accent hover:bg-accent/20"
            >
              Open dossier
            </Link>
          </div>
        </section>
      )}

      {allowQuotes && allQuotes.length > 0 && (
        <section
          aria-label="Quotes and iconic moments"
          data-spoiler="char"
          className={`grid gap-3 p-4 sm:p-5 ${panelClass}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-medium text-foreground">
              <Quote className="h-4 w-4 text-accent" aria-hidden="true" />
              Quotes &amp; moments ({allQuotes.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={quoteQuery}
                onChange={(e) => setQuoteQuery(e.target.value)}
                placeholder="Search quotes…"
                aria-label="Search quotes"
                className="h-8 w-40 rounded-lg border border-border/70 bg-background/70 px-2.5 text-xs text-foreground placeholder:text-muted-foreground"
              />
              <select
                aria-label="Filter quotes by cast group"
                value={quoteGroup}
                onChange={(e) => setQuoteGroup(e.target.value as CastGroup | "all")}
                className="h-8 rounded-lg border border-border/70 bg-background/70 px-2 text-xs text-foreground"
              >
                <option value="all">All groups</option>
                {CAST_GROUPS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {visibleQuotes.length === 0 ? (
            <p className="text-xs text-muted-foreground">No quotes match your current filter.</p>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {visibleQuotes.map((q) => (
                <blockquote
                  key={q.id}
                  className="grid content-between gap-2 rounded-xl border border-border/60 bg-background/50 p-3 text-xs leading-relaxed text-foreground/90"
                >
                  <p className="italic">“{q.text.replace(/^["“]|["”]$/g, "")}”</p>
                  <footer className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <Link
                      to="/character"
                      search={{ e: q.entityId }}
                      className="font-semibold text-accent hover:underline"
                    >
                      {q.characterName}
                    </Link>
                    <span>{q.groupLabel}</span>
                  </footer>
                </blockquote>
              ))}
            </div>
          )}
        </section>
      )}

      {recentEvents.length > 0 && (
        <section
          aria-label="Latest chronicle updates"
          className={`grid gap-3 p-4 sm:p-5 ${panelClass}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-medium text-foreground">
              <ScrollText className="h-4 w-4 text-accent" aria-hidden="true" />
              Latest chronicle milestones
            </h2>
            <Link to="/timeline" className="text-xs font-medium text-accent hover:underline">
              Full timeline
            </Link>
          </div>
          <ul className="grid gap-1.5">
            {recentEvents.map((ev) => (
              <li
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/55 bg-background/45 px-3 py-2 text-xs"
              >
                <span className="font-medium text-foreground">{ev.title}</span>
                {ev.era && (
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    {ev.era}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
