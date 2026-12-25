import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Clock,
  Compass,
  GitBranch,
  History,
  MapPin,
  Pin,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from "lucide-react";
import { CANON_ERAS, CANON_EVENTS } from "@/lib/reading-hub";
import { readPins, readRecent, type RecentVisit } from "@/lib/recent-visits";
import { DiscoverArchivePanels } from "@/components/discover-spotlight";
import { PWAInstallButton } from "@/components/pwa-controls";

export interface ProfileArchiveWorldsProps {
  totalChars: number;
  savedCount: number;
  panelClass: string;
}

const WORLDS = [
  {
    id: "timeline",
    title: "Timeline & Story Arcs",
    description:
      "Walk through every canon era from the ancient world through Between Worlds, with spoiler-safe progress and era breakdowns.",
    icon: History,
    accent: "#E2AE4A",
    links: [
      { label: "Timeline", to: "/timeline" as const },
      { label: "Series & Seasons", to: "/series" as const },
      { label: "Story", to: "/story" as const },
    ],
  },
  {
    id: "abilities",
    title: "Abilities & Upgrade Chains",
    description:
      "Inspect ability trees, cel FX choreography, combat reference sequences, and side-by-side power comparisons.",
    icon: Zap,
    accent: "#38BDF8",
    links: [
      { label: "Abilities", to: "/abilities" as const },
      { label: "Ability FX Lab", to: "/ability-fx" as const },
      { label: "Ability in Action", to: "/ability-action" as const },
    ],
  },
  {
    id: "graph",
    title: "Relationship Graph & Clans",
    description:
      "Trace bloodlines, contracts, rivalries, and shared factions across the entire cast and jump straight into matchups.",
    icon: GitBranch,
    accent: "#A88BEA",
    links: [
      { label: "Graph", to: "/graph" as const },
      { label: "Clans", to: "/clans" as const },
      { label: "Organizations", to: "/orgs" as const },
    ],
  },
  {
    id: "atlas",
    title: "Atlas, Arsenal & Silk Studio",
    description:
      "Explore scenic locations across eras, inspect relics and weapons in 3D, and audition living Silk themes.",
    icon: Compass,
    accent: "#4FCB97",
    links: [
      { label: "Atlas", to: "/atlas" as const },
      { label: "Arsenal", to: "/arsenal" as const },
      { label: "Silk Studio", to: "/silk" as const },
    ],
  },
] as const;

export function ProfileArchiveWorlds({
  totalChars,
  savedCount,
  panelClass,
}: ProfileArchiveWorldsProps) {
  const [recent, setRecent] = useState<RecentVisit[]>([]);
  const [pins, setPins] = useState<RecentVisit[]>([]);

  useEffect(() => {
    setRecent(readRecent());
    setPins(readPins());
  }, []);

  return (
    <div className="grid gap-6">
      <section aria-label="Archive worlds overview" className="grid gap-4 sm:grid-cols-2">
        {WORLDS.map((w) => {
          const Icon = w.icon;
          const badge =
            w.id === "timeline"
              ? `${CANON_ERAS.length} eras · ${CANON_EVENTS.length} events`
              : w.id === "graph"
                ? `${totalChars} cast nodes`
                : w.id === "abilities"
                  ? "FX & chains"
                  : `${savedCount} saved dossiers`;

          return (
            <article
              key={w.id}
              className={`relative flex flex-col justify-between gap-4 overflow-hidden p-5 ${panelClass}`}
              style={{
                background: `radial-gradient(80% 90% at 10% 10%, ${w.accent}24, transparent 68%), color-mix(in oklab, var(--card) 86%, transparent)`,
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="grid h-9 w-9 place-items-center rounded-xl border border-border/70 bg-background/65"
                    style={{ color: w.accent }}
                  >
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <span className="rounded-full border border-border/70 bg-background/60 px-2.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                    {badge}
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-medium text-foreground">{w.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {w.description}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {w.links.map((lnk) => (
                  <Link
                    key={lnk.to}
                    to={lnk.to}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-border/80 bg-background/70 px-3 text-xs font-medium text-foreground transition hover:border-accent hover:text-accent"
                  >
                    {lnk.label}
                    <ArrowRight className="h-3 w-3 opacity-70" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </article>
          );
        })}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section aria-label="Continue reading" className={`grid gap-3 p-4 sm:p-5 ${panelClass}`}>
          <h2 className="flex items-center gap-2 text-base font-medium text-foreground">
            <Clock className="h-4 w-4 text-accent" aria-hidden="true" />
            Continue reading
          </h2>
          {recent.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Pages you visit across the archive appear here for quick resuming.
            </p>
          ) : (
            <ul className="grid gap-2">
              {recent.map((v) => (
                <li key={v.path}>
                  <Link
                    to={v.path}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-background/45 px-3 py-2 text-xs text-foreground transition hover:border-accent hover:text-accent"
                  >
                    <span className="truncate font-medium">{v.title}</span>
                    <ArrowRight className="h-3 w-3 shrink-0 opacity-60" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-label="Pinned pages" className={`grid gap-3 p-4 sm:p-5 ${panelClass}`}>
          <h2 className="flex items-center gap-2 text-base font-medium text-foreground">
            <Pin className="h-4 w-4 text-accent" aria-hidden="true" />
            Pinned pages
          </h2>
          {pins.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Pin favorite pages from the command palette (Ctrl/Cmd + K) to keep them handy here.
            </p>
          ) : (
            <ul className="grid gap-2">
              {pins.map((v) => (
                <li key={v.path}>
                  <Link
                    to={v.path}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-background/45 px-3 py-2 text-xs text-foreground transition hover:border-accent hover:text-accent"
                  >
                    <span className="truncate font-medium">{v.title}</span>
                    <ArrowRight className="h-3 w-3 shrink-0 opacity-60" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section
        aria-label="Quick tools"
        className={`flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5 ${panelClass}`}
      >
        <div className="flex items-center gap-2 text-sm text-foreground">
          <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>Jump directly to interactive sandboxes</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/compare"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-3 text-xs font-medium text-foreground hover:border-accent hover:text-accent"
          >
            <Swords className="h-3.5 w-3.5" aria-hidden="true" /> Compare
          </Link>
          <Link
            to="/map"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-3 text-xs font-medium text-foreground hover:border-accent hover:text-accent"
          >
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> Map
          </Link>
          <Link
            to="/vault"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-3 text-xs font-medium text-foreground hover:border-accent hover:text-accent"
          >
            <Shield className="h-3.5 w-3.5" aria-hidden="true" /> Vault
          </Link>
          <PWAInstallButton />
        </div>
      </section>

      <DiscoverArchivePanels panelClass={panelClass} />
    </div>
  );
}
