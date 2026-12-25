import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  EyeOff,
  FileLock,
  Home,
  Lock,
  MonitorSmartphone,
  Shield,
  Sparkles,
  Star,
  User,
  Users,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { supabase } from "@/integrations/supabase/client";
import { useIsStaff, useSession } from "@/hooks/use-admin";
import { mergeCharacterCards, timelineQuery } from "@/lib/entities";
import { useUIFeedback } from "@/hooks/use-ui-feedback";
import {
  readPins,
  readRecent,
  shouldTrack,
  togglePin,
  type RecentVisit,
} from "@/lib/recent-visits";
import { readReadingMode, setReadingMode } from "@/lib/reading-mode";
import { LAYOUT_MODES, readLayoutMode, setLayoutMode, type LayoutMode } from "@/lib/layout-mode";
import { useSpoilerSettings } from "@/lib/spoiler-mask";
import {
  normalizeTrackerKey,
  onReadingTrackerChange,
  readAllTrackerEntries,
  type ReadingTrackerMap,
} from "@/lib/reading-tracker";
import {
  deleteSearchPreset,
  readSearchPresets,
  saveSearchPreset,
  type SearchPreset,
} from "@/lib/search-presets";

const PAGES = [
  { to: "/", label: "Home", icon: Home },
  { to: "/characters", label: "Characters", icon: Users },
  { to: "/abilities", label: "Abilities & FX", icon: Zap },
  { to: "/compare", label: "Compare characters", icon: Users },
  { to: "/silk", label: "Silk Studio", icon: Sparkles },
  { to: "/atlas", label: "Atlas Map", icon: Compass },
  { to: "/orgs", label: "Orgs & Bloodlines", icon: Shield },
  { to: "/timeline", label: "Timeline", icon: Clock },
  { to: "/profile", label: "Reading Hub & Profile", icon: User },
  { to: "/fandom", label: "Fandom", icon: Sparkles },
  { to: "/vault", label: "PDF Vault", icon: FileLock },
  { to: "/reader", label: "Reader Mode", icon: BookOpen },
] as const;

type SearchFilter =
  "all" | "characters" | "orgs" | "events" | "lore" | "saved" | "reading" | "read" | "pages";

const FILTERS: ReadonlyArray<{ id: SearchFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "characters", label: "Characters" },
  { id: "orgs", label: "Orgs" },
  { id: "events", label: "Events" },
  { id: "lore", label: "Lore" },
  { id: "saved", label: "Saved" },
  { id: "reading", label: "Reading" },
  { id: "read", label: "Read" },
  { id: "pages", label: "Pages" },
];

/** The palette itself (loaded on first open by UniversalSearch, which owns the shortcuts). */
export function UniversalSearchPalette({
  open,
  setOpen,
}: {
  open: boolean;
  setOpen: (o: boolean) => void;
}) {
  const [recent, setRecent] = useState<RecentVisit[]>([]);
  const [pins, setPins] = useState<RecentVisit[]>([]);
  const [here, setHere] = useState("");
  const [reading, setReading] = useState(false);
  const [layout, setLayout] = useState<LayoutMode>("auto");
  const [filter, setFilter] = useState<SearchFilter>("all");
  const [query, setQuery] = useState("");
  const [presets, setPresets] = useState<SearchPreset[]>([]);
  const [tracker, setTracker] = useState<ReadingTrackerMap>(() => readAllTrackerEntries());

  useEffect(() => {
    if (!open) return;
    setRecent(readRecent());
    setPins(readPins());
    setHere(window.location.pathname);
    setReading(readReadingMode());
    setLayout(readLayoutMode());
    setPresets(readSearchPresets());
    setTracker(readAllTrackerEntries());
    return onReadingTrackerChange(() => setTracker(readAllTrackerEntries()));
  }, [open]);

  const herePinned = pins.some((p) => p.path === here);
  const nav = useNavigate();
  const { data: user } = useSession();
  const isStaff = useIsStaff();
  const spoilers = useSpoilerSettings();
  const { triggerClick: playClick } = useUIFeedback();
  const qc = useQueryClient();

  const hideCharMeta = !isStaff && spoilers.characters;
  const hideArchive = !isStaff && spoilers.archive;
  const storySealed = !isStaff && Boolean(spoilers.seal);

  const { data } = useQuery({
    queryKey: ["search-index", user?.id],
    staleTime: 120_000,
    enabled: open && !!user,
    queryFn: async () => {
      const [e, events, d, n] = await Promise.all([
        supabase.from("entities").select("id, name, alias, kind"),
        qc.fetchQuery(timelineQuery),
        supabase.from("vault_documents").select("id, title"),
        supabase.from("lore_notes").select("entity_id, text"),
      ]);
      for (const result of [e, d, n]) if (result.error) throw result.error;
      const rawEntities = (e.data ?? []) as Array<{
        id: string;
        name: string;
        alias: string | null;
        kind: string;
      }>;
      return {
        entities: mergeCharacterCards(rawEntities as never) as unknown as typeof rawEntities,
        events,
        docs: d.data ?? [],
        notes: n.data ?? [],
      };
    },
  });

  const { entityName, entitiesById, characters, orgs } = useMemo(() => {
    const names = new Map<string, string>();
    const byId = new Map<
      string,
      { id: string; name: string; alias: string | null; kind: string }
    >();
    const chars: Array<{ id: string; name: string; alias: string | null; kind: string }> = [];
    const grp: Array<{ id: string; name: string; alias: string | null; kind: string }> = [];
    for (const e of data?.entities ?? []) {
      names.set(e.id, e.name);
      byId.set(e.id, e);
      if (e.kind === "character") chars.push(e);
      else grp.push(e);
    }
    return { entityName: names, entitiesById: byId, characters: chars, orgs: grp };
  }, [data?.entities]);

  const trackerCounts = useMemo(() => {
    let saved = 0;
    let readingCount = 0;
    let readCount = 0;
    for (const c of characters) {
      const entry = tracker[normalizeTrackerKey(c.name)];
      if (!entry) continue;
      if (entry.bookmarked) saved++;
      if (entry.status === "reading") readingCount++;
      if (entry.status === "read") readCount++;
    }
    return { saved, reading: readingCount, read: readCount };
  }, [characters, tracker]);

  const visibleCharacters = useMemo(() => {
    if (filter === "saved") {
      return characters.filter((c) => tracker[normalizeTrackerKey(c.name)]?.bookmarked);
    }
    if (filter === "reading") {
      return characters.filter((c) => tracker[normalizeTrackerKey(c.name)]?.status === "reading");
    }
    if (filter === "read") {
      return characters.filter((c) => tracker[normalizeTrackerKey(c.name)]?.status === "read");
    }
    return characters;
  }, [characters, filter, tracker]);

  const visibleNotes = useMemo(() => {
    if (!data || hideArchive) return [];
    return data.notes
      .filter((n) => {
        if (!hideCharMeta) return true;
        const ent = entitiesById.get(n.entity_id);
        return ent ? ent.kind !== "character" : false;
      })
      .slice(0, 200);
  }, [data, hideArchive, hideCharMeta, entitiesById]);

  const goEntity = (e: { id: string; name: string; kind: string }) => {
    playClick();
    setOpen(false);
    nav({
      to: e.kind === "character" ? "/characters" : "/orgs",
      search: { q: e.name, open: e.id },
    });
  };

  const showComfort = filter === "all";
  const showPins = filter === "all" || filter === "pages";
  const showRecent = filter === "all" || filter === "pages";
  const showPages = filter === "all" || filter === "pages";
  const showChars =
    filter === "all" ||
    filter === "characters" ||
    filter === "saved" ||
    filter === "reading" ||
    filter === "read";
  const showOrgs = filter === "all" || filter === "orgs";
  const showLore = filter === "all" || filter === "lore";
  const showEvents = filter === "all" || filter === "events";
  const showDocs = filter === "all" || filter === "lore";

  return (
    <>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder={
            user ? "Search characters, orgs, events, lore, saved…" : "Sign in to search the archive"
          }
        />
        {user && (
          <div className="flex flex-col gap-1.5 border-b border-border/60 bg-background/60 px-3 py-2">
            <div
              className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]"
              role="tablist"
              aria-label="Filter search results"
            >
              {FILTERS.map((f) => {
                const active = filter === f.id;
                const count =
                  f.id === "saved"
                    ? trackerCounts.saved
                    : f.id === "reading"
                      ? trackerCounts.reading
                      : f.id === "read"
                        ? trackerCounts.read
                        : null;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      playClick();
                      setFilter(f.id);
                    }}
                    className={`shrink-0 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? "border-accent bg-accent/20 text-accent"
                        : "border-border/70 bg-secondary/40 text-muted-foreground hover:border-accent/50 hover:text-foreground"
                    }`}
                  >
                    {f.label}
                    {count !== null && count > 0 ? (
                      <span className="ml-1 tabular-nums opacity-80">{count}</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            {(presets.length > 0 || filter !== "all" || query.trim().length > 0) && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Presets
                </span>
                {presets.map((p) => {
                  const active =
                    filter === p.filter && query.trim().toLowerCase() === p.query.toLowerCase();
                  return (
                    <span
                      key={p.id}
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] transition-colors ${
                        active
                          ? "border-accent bg-accent/15 text-accent"
                          : "border-border/70 bg-background/60 text-muted-foreground hover:border-accent/50 hover:text-foreground"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          playClick();
                          setFilter(p.filter);
                          setQuery(p.query);
                        }}
                        className="max-w-[140px] truncate"
                        title={`Apply preset: ${p.label}`}
                      >
                        {p.label}
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove preset ${p.label}`}
                        onClick={() => {
                          playClick();
                          setPresets(deleteSearchPreset(p.id, presets));
                        }}
                        className="opacity-70 hover:opacity-100"
                      >
                        <X className="h-2.5 w-2.5" aria-hidden="true" />
                      </button>
                    </span>
                  );
                })}
                {(filter !== "all" || query.trim().length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      const next = saveSearchPreset({ filter, query }, presets);
                      setPresets(next);
                      toast.success("Search preset saved");
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-dashed border-accent/50 px-2 py-0.5 text-[10px] font-medium text-accent hover:bg-accent/10"
                  >
                    + Save filter
                  </button>
                )}
              </div>
            )}
            {(hideCharMeta || hideArchive || storySealed) && (
              <p className="flex items-center gap-1.5 text-[11px] text-accent/90">
                {storySealed && !hideCharMeta && !hideArchive ? (
                  <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-3 w-3 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {hideArchive || hideCharMeta
                    ? "Spoiler mask active — hidden notes, aliases, and vault titles are filtered out."
                    : "Story seal active — later timeline events are hidden."}
                </span>
              </p>
            )}
          </div>
        )}
        <CommandList>
          <CommandEmpty>No matching results.</CommandEmpty>
          {showComfort && (
            <CommandGroup heading="Comfort">
              <CommandItem
                value="reading mode comfort larger text"
                onSelect={() => {
                  playClick();
                  setReadingMode(!reading);
                  setReading(!reading);
                }}
              >
                <BookOpen className="mr-2 h-3.5 w-3.5 text-accent" />
                {reading ? "Turn reading mode off" : "Turn reading mode on"}
              </CommandItem>
              {LAYOUT_MODES.map((m) => (
                <CommandItem
                  key={m.id}
                  value={`layout ${m.label} ${m.desc} pc phone desktop mobile`}
                  onSelect={() => {
                    playClick();
                    setLayoutMode(m.id);
                    setLayout(m.id);
                  }}
                >
                  <MonitorSmartphone className="mr-2 h-3.5 w-3.5 text-accent" />
                  Layout: {m.label}
                  <span className="ml-2 text-xs text-muted-foreground">
                    {layout === m.id ? "· in use" : `· ${m.desc}`}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {user && showPins && (pins.length > 0 || shouldTrack(here)) && (
            <CommandGroup heading="Pinned">
              {shouldTrack(here) && (
                <CommandItem
                  value={`pin this page ${here}`}
                  onSelect={() => {
                    playClick();
                    const title = document.title.replace(/\s*[|·—-]\s*SCU.*$/i, "").trim() || here;
                    const next = togglePin(here, title);
                    setPins(next);
                    toast.success(
                      next.some((p) => p.path === here) ? `Pinned ${title}` : `Unpinned ${title}`,
                    );
                  }}
                >
                  <Star
                    className={`mr-2 h-3.5 w-3.5 ${herePinned ? "fill-current text-accent" : "text-accent"}`}
                  />
                  {herePinned ? "Unpin this page" : "Pin this page"}
                </CommandItem>
              )}
              {pins.map((r) => (
                <CommandItem
                  key={`pin-${r.path}`}
                  value={`pinned ${r.title} ${r.path}`}
                  onSelect={() => {
                    playClick();
                    setOpen(false);
                    nav({ to: r.path as never });
                  }}
                >
                  <Star className="mr-2 h-3.5 w-3.5 shrink-0 fill-current text-accent" />
                  <span className="truncate">{r.title}</span>
                  <span className="ml-auto hidden truncate pl-3 text-xs text-muted-foreground sm:inline">
                    {r.path}
                  </span>
                  <button
                    type="button"
                    aria-label={`Unpin ${r.title}`}
                    title={`Unpin ${r.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      playClick();
                      setPins(togglePin(r.path, r.title));
                      toast.success(`Unpinned ${r.title}`);
                    }}
                    className="ml-2 grid h-6 w-6 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {user && showRecent && recent.length > 0 && (
            <CommandGroup heading="Continue reading">
              {recent.map((r) => (
                <CommandItem
                  key={r.path}
                  value={`recent ${r.title} ${r.path}`}
                  onSelect={() => {
                    playClick();
                    setOpen(false);
                    nav({ to: r.path as never });
                  }}
                >
                  <Clock className="mr-2 h-3.5 w-3.5 text-accent" />
                  {r.title}
                  <span className="ml-auto truncate pl-3 text-xs text-muted-foreground">
                    {r.path}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {user && showPages && (
            <CommandGroup heading="Go to">
              {PAGES.map((p) => {
                const Icon = p.icon;
                return (
                  <CommandItem
                    key={p.to}
                    value={`page ${p.label}`}
                    onSelect={() => {
                      playClick();
                      setOpen(false);
                      nav({ to: p.to });
                    }}
                  >
                    <Icon className="mr-2 h-3.5 w-3.5 text-accent" />
                    {p.label}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          )}
          {user && data && (
            <>
              {showChars && visibleCharacters.length > 0 && (
                <CommandGroup
                  heading={
                    filter === "saved"
                      ? "Saved characters"
                      : filter === "reading"
                        ? "Currently reading"
                        : filter === "read"
                          ? "Finished reading"
                          : "Characters"
                  }
                >
                  {visibleCharacters.map((e) => {
                    const entry = tracker[normalizeTrackerKey(e.name)];
                    const searchVal = hideCharMeta
                      ? `${e.name} character`
                      : `${e.name} ${e.alias ?? ""} character`;
                    return (
                      <CommandItem key={e.id} value={searchVal} onSelect={() => goEntity(e)}>
                        <span className="truncate">{e.name}</span>
                        <span className="ml-auto flex shrink-0 items-center gap-1.5 text-[11px] text-muted-foreground">
                          {entry?.bookmarked && (
                            <Bookmark
                              className="h-3 w-3 fill-amber-400 text-amber-400"
                              aria-label="Saved"
                            />
                          )}
                          {entry?.status === "reading" && (
                            <span className="inline-flex items-center gap-0.5 text-amber-300">
                              <BookOpen className="h-3 w-3" aria-hidden="true" />
                              Reading
                            </span>
                          )}
                          {entry?.status === "read" && (
                            <span className="inline-flex items-center gap-0.5 text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              Read
                            </span>
                          )}
                        </span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              )}
              {showOrgs && orgs.length > 0 && (
                <CommandGroup heading="Orgs & Bloodlines">
                  {orgs.map((e) => (
                    <CommandItem
                      key={e.id}
                      value={`${e.name} ${e.alias ?? ""} ${e.kind}`}
                      onSelect={() => goEntity(e)}
                    >
                      <span className="truncate">{e.name}</span>
                      <span className="ml-auto shrink-0 text-xs capitalize text-muted-foreground">
                        {e.kind}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {showLore && visibleNotes.length > 0 && (
                <CommandGroup heading="Lore notes">
                  {visibleNotes.map((n, i) => {
                    const name = entityName.get(n.entity_id) ?? "Unknown";
                    const snippet = n.text.replace(/\s+/g, " ").slice(0, 90);
                    return (
                      <CommandItem
                        key={`${n.entity_id}-${i}`}
                        value={`${name} ${n.text}`}
                        onSelect={() => {
                          const ent = entitiesById.get(n.entity_id);
                          if (ent) goEntity(ent);
                        }}
                      >
                        <span className="truncate">
                          {name} — {snippet}
                          {n.text.length > 90 ? "…" : ""}
                        </span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              )}
              {showEvents && data.events.length > 0 && (
                <CommandGroup heading="Timeline">
                  {data.events.map((e) => (
                    <CommandItem
                      key={e.id}
                      value={`${e.title} ${e.era ?? ""}`}
                      onSelect={() => {
                        playClick();
                        setOpen(false);
                        nav({ to: "/timeline" });
                      }}
                    >
                      <span className="truncate">{e.title}</span>
                      <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                        {e.era}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {showDocs && !hideArchive && data.docs.length > 0 && (
                <CommandGroup heading="PDF Vault">
                  {data.docs.map((d) => (
                    <CommandItem
                      key={d.id}
                      value={d.title}
                      onSelect={() => {
                        playClick();
                        setOpen(false);
                        nav({ to: "/vault" });
                      }}
                    >
                      {d.title}
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}
