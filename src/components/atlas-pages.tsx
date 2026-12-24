import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarClock,
  Film,
  Map as MapIcon,
  MapPin,
  Mountain,
  Search,
  Shield,
  Users,
  X,
} from "lucide-react";
import {
  ATLAS,
  WORLD_IMAGE_HEIGHT,
  WORLD_IMAGE_WIDTH,
  WORLD_TOP,
  type AtlasLocation,
} from "@/lib/nexus-atlas";
import {
  findLinkedCharactersForLocation,
  findLinkedEventsForLocation,
  getLocationFactions,
  searchAtlasLocations,
  type AtlasCharacterRef,
  type AtlasEventRef,
  type AtlasTransitionFilter,
} from "@/lib/atlas-search";
import { entitiesQuery, timelineQuery } from "@/lib/entities";
import { codexEditsQuery } from "@/lib/codex-edits";
import { computeReaderSeal, useReaderShield } from "@/lib/reader-shield";
import { applySealToCharacters, applySealToTimeline } from "@/lib/spoiler-settings";
import { AtlasOverlay, type AtlasMode } from "@/components/nexus-atlas";
import { AtlasSimulation } from "@/components/atlas-simulation";
import { Input } from "@/components/ui/input";
import { Link, useHydrated } from "@tanstack/react-router";
import { useAppMotion } from "@/hooks/use-app-motion";

const TRANSITION_FILTERS: ReadonlyArray<{ id: AtlasTransitionFilter; label: string }> = [
  { id: "all", label: "All realms" },
  { id: "war", label: "War" },
  { id: "quake", label: "Quake" },
  { id: "growth", label: "Growth" },
  { id: "calm", label: "Calm" },
];

function useSealedAtlasLinks() {
  const { data: allCharacters = [] } = useQuery(entitiesQuery(["character"]));
  const { data: allEvents = [] } = useQuery(timelineQuery);
  const { data: codexEdits = null } = useQuery(codexEditsQuery);
  const [shieldPreset] = useReaderShield();
  const readerSeal = useMemo(
    () => computeReaderSeal(shieldPreset, codexEdits),
    [shieldPreset, codexEdits],
  );
  const visibleCharacters = useMemo(
    () => (readerSeal ? applySealToCharacters(allCharacters, readerSeal) : allCharacters),
    [allCharacters, readerSeal],
  );
  const visibleEvents = useMemo(
    () => (readerSeal ? applySealToTimeline(allEvents, readerSeal) : allEvents),
    [allEvents, readerSeal],
  );
  return { visibleCharacters, visibleEvents };
}

function LocationLinksBlock({
  loc,
  characters,
  events,
  compact = false,
}: {
  loc: AtlasLocation;
  characters: readonly AtlasCharacterRef[];
  events: readonly AtlasEventRef[];
  compact?: boolean;
}) {
  const { matched: linkedChars } = useMemo(
    () => findLinkedCharactersForLocation(loc, characters, compact ? 6 : 12),
    [loc, characters, compact],
  );
  const linkedEvents = useMemo(
    () => findLinkedEventsForLocation(loc, events, compact ? 3 : 6),
    [loc, events, compact],
  );
  const factions = useMemo(() => getLocationFactions(loc), [loc]);

  if (linkedChars.length === 0 && linkedEvents.length === 0 && factions.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2.5 pt-1">
      {factions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
            <Shield className="h-3 w-3 text-accent" aria-hidden="true" />
            Factions
          </span>
          {factions.slice(0, compact ? 3 : 6).map((f) => (
            <span
              key={f}
              className="rounded-full border border-border/70 bg-secondary/40 px-2.5 py-0.5 text-[11px] text-foreground"
            >
              {f}
            </span>
          ))}
        </div>
      )}
      {linkedChars.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5" data-spoiler="char">
          <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
            <Users className="h-3 w-3 text-accent" aria-hidden="true" />
            Characters
          </span>
          {linkedChars.map((ch) => (
            <Link
              key={ch.id}
              to="/character"
              search={{ e: ch.id }}
              className="rounded-full border border-border/80 bg-secondary/60 px-2.5 py-0.5 text-[11px] text-foreground transition-colors hover:border-accent hover:text-accent"
            >
              {ch.name}
            </Link>
          ))}
        </div>
      )}
      {linkedEvents.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
            <CalendarClock className="h-3 w-3 text-accent" aria-hidden="true" />
            Events
          </span>
          {linkedEvents.map((ev) => (
            <Link
              key={ev.id}
              to="/timeline"
              className="max-w-full truncate rounded-full border border-border/70 bg-background/70 px-2.5 py-0.5 text-[11px] text-muted-foreground transition-colors hover:border-accent hover:text-foreground"
              title={ev.era ? `${ev.title} (${ev.era})` : ev.title}
            >
              {ev.title}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

const activeReveal = {
  initial: { opacity: 0, y: 32 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] as const },
};

/**
 * Map frames are `w-auto` boxes sized by their image, so before an image loads they collapse to
 * 0x0 and every lazy map on the page counts as in view (a phone downloaded ~10 MB on /atlas).
 * Giving the frame the width it settles at once loaded (container, natural width, or the
 * max-height cap times the ratio, whichever is smallest) keeps the same layout, lets lazy
 * loading work, and stops the page from jumping as maps arrive.
 */
function mapFrame(width: number, height: number, maxDvh: number) {
  return {
    aspectRatio: `${width} / ${height}`,
    width: `min(100%, ${width}px, calc(${maxDvh}dvh * ${width} / ${height}))`,
  };
}

function OpenButtons({
  loc,
  open,
}: {
  loc: AtlasLocation;
  open: (id: string, m: AtlasMode) => void;
}) {
  const b =
    "flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-3 py-2 text-xs backdrop-blur hover:border-primary whitespace-nowrap shrink-0";
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={b} onClick={() => open(loc.id, "illustrated")}>
        <Mountain className="h-3.5 w-3.5" />
        Scenic map
      </button>
      <button type="button" className={b} onClick={() => open(loc.id, "top")}>
        <MapIcon className="h-3.5 w-3.5" />
        Top view
      </button>
      <button type="button" className={b} onClick={() => open(loc.id, "sim")}>
        <Film className="h-3.5 w-3.5" />
        Simulate
      </button>
    </div>
  );
}

/** /atlas: whole world plus all realms in fit-to-screen proportions. */
export function WorldAtlasSections() {
  const { motionActive } = useAppMotion();
  const reveal = motionActive ? activeReveal : {};
  const { visibleCharacters, visibleEvents } = useSealedAtlasLinks();
  const [open, setOpen] = useState<{ id: string; mode?: AtlasMode | undefined } | null>(null);
  const [query, setQuery] = useState("");
  const [transition, setTransition] = useState<AtlasTransitionFilter>("all");

  const filteredLocations = useMemo(
    () => searchAtlasLocations(ATLAS, query, transition),
    [query, transition],
  );
  const hasFilter = query.trim().length > 0 || transition !== "all";
  const clearFilters = () => {
    setQuery("");
    setTransition("all");
  };

  return (
    <div className="space-y-16">
      <motion.section
        {...reveal}
        className="relative flex justify-center overflow-hidden rounded-3xl border border-border bg-card/40 p-3 sm:p-5"
      >
        <img
          src={WORLD_TOP}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-2xl"
        />
        <div
          style={mapFrame(WORLD_IMAGE_WIDTH, WORLD_IMAGE_HEIGHT, 78)}
          className="relative max-h-[78dvh] w-auto max-w-full overflow-hidden rounded-2xl border border-border/60 shadow-2xl"
        >
          <img
            src={WORLD_TOP}
            alt="The whole world map"
            width={WORLD_IMAGE_WIDTH}
            height={WORLD_IMAGE_HEIGHT}
            className="h-full w-full object-contain"
          />
          <div className="atlas-vignette pointer-events-none absolute inset-0" />
          {ATLAS.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              style={{ left: `${l.worldX}%`, top: `${l.worldY}%` }}
              className="atlas-banner absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap px-2.5 py-1 text-[10px] font-medium hover:border-accent hover:text-accent sm:text-[11px]"
            >
              {l.name}
            </a>
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 bg-gradient-to-t from-background via-background/80 to-transparent p-5">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-accent">The known world</p>
            <h2 className="text-3xl font-medium glow-text">{ATLAS.length} Realms</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/timeline"
              className="rounded-full border border-border/80 bg-background/75 px-3 py-2 text-xs text-foreground backdrop-blur hover:border-accent hover:text-accent"
            >
              Timeline
            </Link>
            <Link
              to="/story"
              className="rounded-full border border-border/80 bg-background/75 px-3 py-2 text-xs text-foreground backdrop-blur hover:border-accent hover:text-accent"
            >
              Story
            </Link>
            <Link
              to="/compare"
              className="rounded-full border border-border/80 bg-background/75 px-3 py-2 text-xs text-foreground backdrop-blur hover:border-accent hover:text-accent"
            >
              Compare
            </Link>
            <button
              type="button"
              onClick={() => setOpen({ id: "world" })}
              className="rounded-full bg-primary px-4 py-2 text-xs text-primary-foreground"
            >
              Explore full screen
            </button>
          </div>
        </div>
      </motion.section>

      <section
        aria-label="Filter Atlas realms"
        className="flex flex-col gap-3 rounded-2xl border border-border bg-card/60 p-4 backdrop-blur-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
      >
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search realms, eras, landmarks, or characters…"
            aria-label="Search Atlas places"
            className="h-10 rounded-full pl-9 pr-9 text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {TRANSITION_FILTERS.map((f) => {
            const active = transition === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTransition(f.id)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-accent bg-accent/15 text-foreground"
                    : "border-border bg-background/60 text-muted-foreground hover:border-primary hover:text-foreground"
                }`}
              >
                {f.label}
              </button>
            );
          })}
          {hasFilter && (
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-full border border-border px-3 py-1.5 text-xs text-primary hover:border-primary"
            >
              Reset
            </button>
          )}
          <span className="ml-1 text-xs tabular-nums text-muted-foreground">
            {filteredLocations.length}/{ATLAS.length}
          </span>
        </div>
      </section>

      {filteredLocations.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card/40 p-10 text-center">
          <p className="text-sm text-muted-foreground">
            No realms, eras, or landmarks match &ldquo;{query.trim() || transition}&rdquo;.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-full border border-accent bg-accent/15 px-4 py-2 text-xs font-medium text-foreground hover:bg-accent/25"
          >
            Clear filters
          </button>
        </div>
      ) : (
        filteredLocations.map((loc, i) => {
          const latest = loc.eras[loc.eras.length - 1]!;
          const realmIndex = ATLAS.findIndex((a) => a.id === loc.id) + 1;
          return (
            <motion.section key={loc.id} id={loc.id} {...reveal} className="scroll-mt-24">
              <div
                className={`grid items-center gap-6 md:grid-cols-2 ${i % 2 ? "md:[&>*:first-child]:order-2" : ""}`}
              >
                <button
                  type="button"
                  onClick={() => setOpen({ id: loc.id })}
                  className="group relative flex items-center justify-center overflow-hidden rounded-3xl border border-border bg-card/40 p-3"
                >
                  <img
                    src={latest.image}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-xl"
                  />
                  <div
                    style={mapFrame(latest.width, latest.height, 62)}
                    className="relative max-h-[62dvh] w-auto max-w-full overflow-hidden rounded-2xl"
                  >
                    <img
                      src={latest.image}
                      alt={`${loc.name} map`}
                      loading="lazy"
                      width={latest.width}
                      height={latest.height}
                      className="h-full w-full object-contain transition duration-700 group-hover:scale-[1.03]"
                    />
                    <div className="atlas-vignette pointer-events-none absolute inset-0" />
                  </div>
                  <img
                    src={loc.top.image}
                    alt=""
                    loading="lazy"
                    width={loc.top.width}
                    height={loc.top.height}
                    style={{ aspectRatio: `${loc.top.width} / ${loc.top.height}` }}
                    className="absolute bottom-4 right-4 max-h-24 w-auto max-w-28 rounded-lg border border-border bg-background/80 object-contain shadow-lg"
                  />
                </button>
                <div className="space-y-4">
                  <p className="text-[10px] uppercase tracking-[0.3em] text-accent">
                    Realm {realmIndex} · {loc.epithet}
                  </p>
                  <h2 className="text-4xl font-medium glow-text">{loc.name}</h2>
                  <p className="text-sm text-muted-foreground">{latest.summary}</p>
                  <p className="text-xs font-medium text-muted-foreground">
                    Eras: {loc.eras.map((e) => e.label).join(" · ")}
                  </p>
                  <LocationLinksBlock
                    loc={loc}
                    characters={visibleCharacters}
                    events={visibleEvents}
                    compact
                  />
                  <OpenButtons loc={loc} open={(id, mode) => setOpen({ id, mode })} />
                  <Link
                    to="/atlas/$place"
                    params={{ place: loc.id }}
                    className="inline-flex items-center gap-1.5 text-sm text-primary"
                  >
                    Open {loc.name} section <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </motion.section>
          );
        })
      )}
      <AnimatePresence>
        {open && <AtlasOverlay start={open.id} mode={open.mode} onClose={() => setOpen(null)} />}
      </AnimatePresence>
    </div>
  );
}

/** /atlas/$place: one realm with eras, top view and an inline fit-to-screen simulation. */
export function PlaceAtlasSections({ loc }: { loc: AtlasLocation }) {
  const { motionActive } = useAppMotion();
  const reveal = motionActive ? activeReveal : {};
  const hydrated = useHydrated();
  const { visibleCharacters, visibleEvents } = useSealedAtlasLinks();
  const [open, setOpen] = useState<{ id: string; mode?: AtlasMode | undefined } | null>(null);
  const simEra = loc.eras[loc.eras.length - 1] ?? loc.eras[0]!;
  return (
    <div className="space-y-16">
      <div className="space-y-4">
        <OpenButtons loc={loc} open={(id, mode) => setOpen({ id, mode })} />
        <div className="rounded-2xl border border-border bg-card/40 p-4">
          <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.24em] text-accent">
            Archive links for {loc.name}
          </p>
          <LocationLinksBlock
            loc={loc}
            characters={visibleCharacters}
            events={visibleEvents}
          />
        </div>
      </div>
      <section className="space-y-6">
        <h2 className="text-2xl font-medium">Eras</h2>
        {loc.eras.map((e, i) => (
          <motion.article
            key={e.id}
            {...reveal}
            className="grid items-start gap-5 rounded-3xl border border-border bg-card/40 p-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
          >
            <button
              type="button"
              onClick={() => setOpen({ id: loc.id, mode: "illustrated" })}
              className="relative flex w-full items-center justify-center overflow-hidden rounded-2xl bg-background/60 p-2"
            >
              <div
                style={mapFrame(e.width, e.height, 65)}
                className="relative max-h-[65dvh] w-auto max-w-full overflow-hidden rounded-xl"
              >
                <img
                  src={e.image}
                  alt={`${loc.name} — ${e.label}`}
                  loading="lazy"
                  width={e.width}
                  height={e.height}
                  className="h-full w-full object-contain transition duration-700 hover:scale-[1.03]"
                />
                <span className="atlas-banner absolute left-3 top-3 px-2 py-1 text-[10px]">
                  Era {i + 1}
                </span>
              </div>
            </button>
            <div className="space-y-3">
              <h3 className="text-xl font-medium">{e.label}</h3>
              <p className="text-sm text-muted-foreground">{e.summary}</p>
              <ul className="grid gap-2 sm:grid-cols-2">
                {e.landmarks.map((l) => (
                  <li key={l.id} className="rounded-xl border border-border p-2.5 text-sm">
                    <span className="flex items-center gap-1.5 font-medium">
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      {l.name}
                    </span>
                    {l.faction && (
                      <span className="mt-1 inline-block rounded-full border border-border/70 bg-secondary/40 px-2 py-0.5 text-[10px] text-muted-foreground">
                        {l.faction}
                      </span>
                    )}
                    <span className="mt-0.5 block text-xs text-muted-foreground">{l.note}</span>
                    {l.characters && l.characters.length > 0 && (
                      <span className="mt-1.5 flex flex-wrap gap-1" data-spoiler="char">
                        {l.characters.map((ch) => (
                          <span
                            key={ch}
                            className="rounded-full bg-secondary/60 px-2 py-0.5 text-[10px] text-foreground"
                          >
                            {ch}
                          </span>
                        ))}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </motion.article>
        ))}
      </section>
      <motion.section {...reveal} className="space-y-4">
        <h2 className="text-2xl font-medium">Top view · {loc.top.era}</h2>
        <button
          type="button"
          onClick={() => setOpen({ id: loc.id, mode: "top" })}
          className="relative flex w-full items-center justify-center overflow-hidden rounded-3xl border border-border bg-card/40 p-3"
        >
          <div
            style={mapFrame(loc.top.width, loc.top.height, 78)}
            className="relative max-h-[78dvh] w-auto max-w-full overflow-hidden rounded-2xl"
          >
            <img
              src={loc.top.image}
              alt={`${loc.name} top-down map`}
              loading="lazy"
              width={loc.top.width}
              height={loc.top.height}
              className="h-full w-full object-contain"
            />
            {loc.top.landmarks.map((l) => (
              <span
                key={l.id}
                style={{ left: `${l.x}%`, top: `${l.y}%` }}
                className="atlas-label absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap px-2 text-[10px]"
              >
                {l.name}
              </span>
            ))}
          </div>
        </button>
      </motion.section>
      <motion.section {...reveal} className="space-y-4">
        <h2 className="text-2xl font-medium">Frame-by-frame simulation</h2>
        <p className="text-sm text-muted-foreground">
          {loc.eras.length > 1
            ? "Watch the realm change from era to era. Pause and step one frame at a time."
            : "One known era, so this plays a full atmospheric cycle."}
        </p>
        <div
          style={{ aspectRatio: `${simEra.width} / ${simEra.height}` }}
          className="relative mx-auto max-h-[82dvh] w-full max-w-5xl overflow-hidden rounded-3xl border border-border"
        >
          {hydrated && <AtlasSimulation loc={loc} />}
        </div>
      </motion.section>
      <AnimatePresence>
        {open && <AtlasOverlay start={open.id} mode={open.mode} onClose={() => setOpen(null)} />}
      </AnimatePresence>
    </div>
  );
}
