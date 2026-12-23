import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  Clock,
  Compass,
  FileLock,
  Home,
  MonitorSmartphone,
  Shield,
  Sparkles,
  Star,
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
import { useSession } from "@/hooks/use-admin";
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

const PAGES = [
  { to: "/", label: "Home", icon: Home },
  { to: "/characters", label: "Characters", icon: Users },
  { to: "/abilities", label: "Abilities & FX", icon: Zap },
  { to: "/compare", label: "Compare characters", icon: Users },
  { to: "/atlas", label: "Atlas Map", icon: Compass },
  { to: "/orgs", label: "Orgs & Bloodlines", icon: Shield },
  { to: "/timeline", label: "Timeline", icon: Clock },
  { to: "/fandom", label: "Fandom", icon: Sparkles },
  { to: "/vault", label: "PDF Vault", icon: FileLock },
  { to: "/reader", label: "Reader Mode", icon: BookOpen },
] as const;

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
  const { triggerClick: playClick } = useUIFeedback();
  const qc = useQueryClient();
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

  const { entityName, entitiesById } = useMemo(() => {
    const names = new Map<string, string>();
    const byId = new Map<string, { id: string; name: string; kind: string }>();
    for (const e of data?.entities ?? []) {
      names.set(e.id, e.name);
      byId.set(e.id, e);
    }
    return { entityName: names, entitiesById: byId };
  }, [data?.entities]);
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
                    const next = togglePin(here, title);
                    setPins(next);
                    toast.success(
                      next.some((p) => p.path === here)
                        ? `Pinned ${title}`
                        : `Unpinned ${title}`,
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
