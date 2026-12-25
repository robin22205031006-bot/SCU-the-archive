import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { entitiesQuery, timelineQuery, type Entity } from "@/lib/entities";
import {
  charactersNamingGroup,
  createCharacterResolver,
  linkStoryText,
  readStoryDossier,
  type StorySection,
  type StorySegment,
} from "@/lib/story-dossier";
import { groupEventsByEra, matchCharacterTimelineEvents } from "@/lib/character-chronicle";
import { useSpoilerSettings } from "@/lib/spoiler-mask";
import { useIsStaff } from "@/hooks/use-admin";
import { GlossaryText } from "@/components/glossary-text";
import { castGroupMeta, castMemberFor } from "@/lib/scu-cast";

/**
 * The narrative story dossier (Origin, Personality, Relationships, Abilities, Key events,
 * Quotes, Status) in each style's own look. Data and parsing are shared (src/lib/story-dossier.ts);
 * this file only decides presentation. No motion: it is static text in every style.
 */
export type DossierVariant = "classic" | "nexus" | "manga" | "minimal";

const LOOK: Record<
  DossierVariant,
  { box: string; title: string; label: string; body: string; link: string; quote: string }
> = {
  classic: {
    box: "space-y-4 rounded-2xl border border-border/60 bg-secondary/20 p-4",
    title: "text-xs font-semibold uppercase tracking-widest text-accent",
    label: "text-[11px] uppercase tracking-widest text-muted-foreground",
    body: "text-sm leading-relaxed text-foreground/85",
    link: "text-accent underline-offset-2 hover:underline",
    quote: "border-l-2 border-accent/60 pl-3 italic",
  },
  nexus: {
    box: "space-y-4 border-l border-accent/50 pl-4",
    title: "text-[10px] uppercase tracking-[0.4em] text-accent",
    label: "text-[10px] uppercase tracking-[0.3em] text-muted-foreground",
    body: "text-sm leading-relaxed text-foreground/90",
    link: "text-accent hover:underline",
    quote: "border-l border-accent/40 pl-3 text-foreground/80",
  },
  manga: {
    box: "manga-panel space-y-3 border-[3px] border-foreground bg-card p-3",
    title: "font-display text-2xl uppercase tracking-wide",
    label: "font-mono text-[11px] font-bold uppercase text-[#b91c1c]",
    body: "text-sm leading-relaxed",
    link: "font-bold underline decoration-2 underline-offset-2",
    quote: "border-2 border-foreground bg-background px-2 py-1 font-semibold",
  },
  minimal: {
    box: "space-y-3",
    title: "text-sm font-medium",
    label: "text-sm font-medium",
    body: "text-sm",
    link: "underline",
    quote: "",
  },
};

function useCharacterResolver() {
  const { data: chars } = useQuery(entitiesQuery(["character"]));
  return useMemo(() => createCharacterResolver(chars ?? []), [chars]);
}

function Segments({ segs, linkClass }: { segs: StorySegment[]; linkClass: string }) {
  return (
    <>
      {segs.map((s, i) =>
        s.target ? (
          <Link key={i} to="/character" search={{ e: s.target.id }} className={linkClass}>
            {s.text}
          </Link>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
    </>
  );
}

function SectionBody({
  section,
  variant,
  resolve,
  selfId,
}: {
  section: StorySection;
  variant: DossierVariant;
  resolve: ReturnType<typeof createCharacterResolver>;
  selfId: string;
}) {
  const look = LOOK[variant];
  const render = (text: string) =>
    section.key === "relationships" ? (
      <Segments segs={linkStoryText(text, resolve, selfId)} linkClass={look.link} />
    ) : (
      <GlossaryText text={text} />
    );
  if (section.key === "quotes") {
    return (
      <div className="grid gap-1.5">
        {section.items.map((q, i) =>
          variant === "minimal" ? (
            <p key={i} className={look.body}>
              {q}
            </p>
          ) : (
            <blockquote key={i} className={`${look.body} ${look.quote}`}>
              {q}
            </blockquote>
          ),
        )}
      </div>
    );
  }
  if (section.items.length > 1) {
    return (
      <ul className={`${look.body} ${variant === "minimal" ? "list-disc pl-5" : "grid gap-1"}`}>
        {section.items.map((item, i) => (
          <li key={i} className={variant === "nexus" ? "flex gap-2" : undefined}>
            {variant === "nexus" && (
              <span aria-hidden="true" className="text-accent">
                ·
              </span>
            )}
            {variant === "manga" && (
              <span aria-hidden="true" className="mr-1.5 font-mono font-bold">
                ▸
              </span>
            )}
            {variant === "classic" && (
              <span aria-hidden="true" className="mr-1.5 text-accent">
                •
              </span>
            )}
            <span>{render(item)}</span>
          </li>
        ))}
      </ul>
    );
  }
  return <p className={`whitespace-pre-line ${look.body}`}>{render(section.text)}</p>;
}

/** Narrative dossier of a character card; renders nothing when the card has none. */
export function StoryDossierPanel({
  entity,
  variant,
  title = "Dossier",
  showSummary = true,
}: {
  entity: Pick<Entity, "id" | "name" | "alias" | "status" | "stats" | "kind">;
  variant: DossierVariant;
  title?: string;
  showSummary?: boolean;
}) {
  const dossier = useMemo(
    () => readStoryDossier(entity),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [entity.id, entity.name, entity.alias, entity.status, entity.stats, entity.kind],
  );
  const resolve = useCharacterResolver();
  const isStaff = useIsStaff();
  const spoilers = useSpoilerSettings();
  const allowTimeline =
    entity.kind === "character" && (isStaff || (!spoilers.archive && !spoilers.seal));
  const { data: timelineEvents = [] } = useQuery({
    ...timelineQuery,
    enabled: allowTimeline,
  });
  const [showAllEvents, setShowAllEvents] = useState(false);
  const matchedEvents = useMemo(
    () =>
      allowTimeline
        ? matchCharacterTimelineEvents(entity, timelineEvents, {
            allowAlias: isStaff || !spoilers.characters,
          })
        : [],
    [allowTimeline, entity, timelineEvents, isStaff, spoilers.characters],
  );
  const visibleEvents = showAllEvents ? matchedEvents : matchedEvents.slice(0, 6);
  const eventGroups = useMemo(() => groupEventsByEra(visibleEvents), [visibleEvents]);
  if (!dossier && !matchedEvents.length) return null;
  const look = LOOK[variant];
  const sectionDomId = (key: string) =>
    `dossier-${entity.id.replace(/[^a-zA-Z0-9_-]/g, "")}-${key}`;
  const jumpChip =
    variant === "manga"
      ? "border border-foreground px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase hover:bg-foreground hover:text-background"
      : variant === "minimal"
        ? "text-xs underline text-muted-foreground hover:text-foreground"
        : variant === "nexus"
          ? "rounded-sm border border-accent/30 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground hover:border-accent hover:text-accent"
          : "rounded-full border border-border/70 bg-background/60 px-2 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground hover:border-accent hover:text-accent";
  const factionAccent =
    variant !== "minimal" && entity.kind === "character"
      ? (() => {
          const cast = castMemberFor(entity.name);
          const meta = castGroupMeta(cast?.group);
          if (!meta) return undefined;
          return variant === "manga" ? meta.light : meta.dark;
        })()
      : undefined;
  return (
    <section
      data-spoiler="char"
      aria-label={`${entity.name} story dossier`}
      className={look.box}
      style={
        factionAccent
          ? variant === "nexus"
            ? { borderLeftColor: factionAccent }
            : { borderTopColor: factionAccent, borderTopWidth: variant === "manga" ? 4 : 2 }
          : undefined
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {variant === "minimal" ? (
          <h3 className={look.title}>{title}</h3>
        ) : (
          <p className={look.title}>{title}</p>
        )}
        {entity.kind === "character" && (
          <Link to="/compare" search={{ a: entity.id }} className={jumpChip}>
            Compare
          </Link>
        )}
      </div>
      {dossier && dossier.sections.length >= 3 && (
        <nav aria-label="Dossier sections" className="flex flex-wrap gap-1.5">
          {dossier.sections.map((s) => (
            <a key={s.key} href={`#${sectionDomId(s.key)}`} className={jumpChip}>
              {s.label}
            </a>
          ))}
        </nav>
      )}
      {dossier && showSummary && dossier.summary && (
        <p className={`whitespace-pre-line ${look.body}`}>
          <GlossaryText text={dossier.summary} />
        </p>
      )}
      {dossier &&
        dossier.sections.map((s) => (
          <div key={s.key} id={sectionDomId(s.key)} className="grid scroll-mt-24 gap-1.5">
            <h4 className={look.label}>{s.label}</h4>
            <SectionBody section={s} variant={variant} resolve={resolve} selfId={entity.id} />
          </div>
        ))}
      {dossier && dossier.status && (
        <div className="grid gap-1">
          <h4 className={look.label}>Status</h4>
          <p className={look.body}>{dossier.status}</p>
        </div>
      )}
      {eventGroups.length > 0 && (
        <div className="grid gap-2 border-t border-border/50 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className={look.label}>Chronicle &amp; arcs ({matchedEvents.length})</h4>
            <Link to="/timeline" className={jumpChip}>
              Open timeline
            </Link>
          </div>
          <div className="grid gap-2">
            {eventGroups.map((grp) => (
              <div key={grp.era} className="grid gap-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {grp.era}
                </p>
                <ul className="grid gap-1">
                  {grp.events.map((ev) => (
                    <li key={ev.id} className="text-xs leading-snug text-foreground/85">
                      <Link to="/timeline" className={`font-medium ${look.link}`}>
                        {ev.title}
                      </Link>
                      {ev.series && ev.series !== grp.era ? (
                        <span className="ml-1.5 text-[10px] text-muted-foreground">
                          ({ev.series})
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {matchedEvents.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAllEvents((v) => !v)}
              className="w-fit text-[11px] font-medium text-accent underline-offset-2 hover:underline"
            >
              {showAllEvents ? "Show fewer events" : `Show all ${matchedEvents.length} events`}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * Characters whose records name a group or arc (shared helper), excluding cards already listed
 * as members. Hidden when nobody is named: nothing is invented.
 */
export function NamedAlongside({
  group,
  variant,
  excludeIds,
  label = "Named alongside it",
  onOpen,
}: {
  group: { name: string; alias?: string | null };
  variant: DossierVariant;
  excludeIds?: ReadonlySet<string>;
  label?: string;
  onOpen?: (target: Entity) => void;
}) {
  const { data: chars } = useQuery(entitiesQuery(["character"]));
  const named = useMemo(
    () => charactersNamingGroup(group, chars ?? []).filter((c) => !excludeIds?.has(c.id)),
    [group, chars, excludeIds],
  );
  if (!named.length) return null;
  const look = LOOK[variant];
  const chip =
    variant === "manga"
      ? "border-2 border-foreground px-2 py-0.5 font-mono text-xs font-bold uppercase"
      : variant === "minimal"
        ? "underline text-sm"
        : variant === "nexus"
          ? "rounded-sm border border-accent/40 px-2 py-0.5 text-xs hover:border-accent hover:text-accent"
          : "rounded-md border border-border bg-background/70 px-2 py-0.5 text-xs hover:border-accent hover:text-accent";
  return (
    <div data-spoiler="char" className="grid gap-1.5">
      <h4 className={look.label}>{label}</h4>
      <div className="flex flex-wrap gap-1.5">
        {named.map((c) =>
          onOpen ? (
            <button key={c.id} type="button" className={chip} onClick={() => onOpen(c)}>
              {c.name}
            </button>
          ) : (
            <Link key={c.id} to="/character" search={{ e: c.id }} className={chip}>
              {c.name}
            </Link>
          ),
        )}
      </div>
      <p className="text-[11px] text-muted-foreground">
        From the canon and character records, not a confirmed membership.
      </p>
    </div>
  );
}
