import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  Clock,
  FileLock,
  Home,
  MonitorSmartphone,
  Search,
  Shield,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-admin";
import { mergeCharacterCards } from "@/lib/entities";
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

const PAGES = [
  { to: "/", label: "Home", icon: Home },
  { to: "/characters", label: "Characters", icon: Users },
  { to: "/compare", label: "Compare characters", icon: Users },
  { to: "/orgs", label: "Orgs & Bloodlines", icon: Shield },
  { to: "/timeline", label: "Timeline", icon: Clock },
  { to: "/fandom", label: "Fandom", icon: Sparkles },
  { to: "/vault", label: "PDF Vault", icon: FileLock },
  { to: "/reader", label: "Reader Mode", icon: BookOpen },
] as const;

export const OPEN_SEARCH_EVENT = "scu:open-search";

/** Command palette: Ctrl/Cmd+K or "/" anywhere (not while typing), or the OPEN_SEARCH_EVENT. */
export function UniversalSearch({ showTrigger = true }: { showTrigger?: boolean } = {}) {
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<RecentVisit[]>([]);
  const [pins, setPins] = useState<RecentVisit[]>([]);
  const [here, setHere] = useState("");
  useEffect(() => {
    if (!open) return;
    setRecent(readRecent());
    setPins(readPins());
    setHere(window.location.pathname);
    setReading(readReadingMode());
    setLayout(readLayoutMode());
  }, [open]);
  const [reading, setReading] = useState(false);
  const [layout, setLayout] = useState<LayoutMode>("auto");
  const herePinned = pins.some((p) => p.path === here);
  const nav = useNavigate();
  const { data: user } = useSession();
  const { triggerNavigation: playSnap, triggerClick: playClick } = useUIFeedback();
  const { data } = useQuery({
    queryKey: ["search-index", user?.id],
    staleTime: 60_000,
    enabled: open && !!user,
    queryFn: async () => {
      const [e, t, d, n] = await Promise.all([
        supabase.from("entities").select("id, name, alias, kind"),
        supabase.from("timeline_events").select("id, title, era"),
        supabase.from("vault_documents").select("id, title"),
        supabase.from("lore_notes").select("entity_id, text"),
      ]);
      for (const result of [e, t, d, n]) if (result.error) throw result.error;
      const rawEntities = (e.data ?? []) as Array<{
        id: string;
        name: string;
        alias: string | null;
        kind: string;
      }>;
      return {
        entities: mergeCharacterCards(rawEntities as never) as unknown as typeof rawEntities,
        events: t.data ?? [],
        docs: d.data ?? [],
        notes: n.data ?? [],
      };
    },
  });

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        playSnap();
        setOpen((o) => !o);
        return;
      }
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        playSnap();
        setOpen(true);
      }
    };
    const openIt = () => setOpen(true);
    window.addEventListener("keydown", k);
    window.addEventListener(OPEN_SEARCH_EVENT, openIt);
    return () => {
      window.removeEventListener("keydown", k);
      window.removeEventListener(OPEN_SEARCH_EVENT, openIt);
    };
  }, [playSnap]);

  const entityName = new Map((data?.entities ?? []).map((e) => [e.id, e.name]));
  const goEntity = (e: { id: string; name: string; kind: string }) => {
    playClick();
    setOpen(false);
    nav({
      to: e.kind === "character" ? "/characters" : "/orgs",
      search: { q: e.name, open: e.id },
    });
  };

  return (
    <>
      {showTrigger && (
        <button
          onClick={(e) => {
            playSnap(e);
            setOpen(true);
          }}
          aria-label="Search the universe (Ctrl+K or /)"
          title="Search (Ctrl+K or /)"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground"
        >
          <Search className="h-3.5 w-3.5" />
        </button>
      )}
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          placeholder={
            user
              ? "Search characters, orgs, events, lore, documents…"
              : "Sign in to search the archive"
          }
        />
        <CommandList>
          <CommandEmpty>No results.</CommandEmpty>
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
          {user && (pins.length > 0 || shouldTrack(here)) && (
            <CommandGroup heading="Pinned">
              {shouldTrack(here) && (
                <CommandItem
                  value={`pin this page ${here}`}
                  onSelect={() => {
                    playClick();
                    const title = document.title.replace(/\s*[|·—-]\s*SCU.*$/i, "").trim() || here;
                    setPins(togglePin(here, title));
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
                  <Star className="mr-2 h-3.5 w-3.5 fill-current text-accent" />
                  {r.title}
                  <span className="ml-auto truncate pl-3 text-xs text-muted-foreground">
                    {r.path}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {user && recent.length > 0 && (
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
          {user && (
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
              <CommandGroup heading="Archive">
                {data.entities.map((e) => (
                  <CommandItem
                    key={e.id}
                    value={`${e.name} ${e.alias ?? ""} ${e.kind}`}
                    onSelect={() => goEntity(e)}
                  >
                    {e.name}{" "}
                    <span className="ml-auto text-xs capitalize text-muted-foreground">
                      {e.kind}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandGroup heading="Lore notes">
                {data.notes.slice(0, 200).map((n, i) => {
                  const name = entityName.get(n.entity_id) ?? "Unknown";
                  const snippet = n.text.replace(/\s+/g, " ").slice(0, 90);
                  return (
                    <CommandItem
                      key={`${n.entity_id}-${i}`}
                      value={`${name} ${n.text}`}
                      onSelect={() => {
                        const ent = data.entities.find((x) => x.id === n.entity_id);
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
                    {e.title} <span className="ml-auto text-xs text-muted-foreground">{e.era}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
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
            </>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}
