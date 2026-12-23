import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Clock, Shield, Sparkles, Swords, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MotionPage, MotionSection } from "@/components/app-motion";
import { sanitizeSitePublic, sitePublicQuery, splitTitle } from "@/lib/site-customize";
import { entitiesQuery } from "@/lib/entities";
import { useUiMode, VISUAL_UI_MODES } from "@/hooks/use-ui-mode";
import { MangaChapterBanner } from "@/components/manga-primitives";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SCU - The Archive" },
      {
        name: "description",
        content:
          "The interactive archive and lore explorer for the Sentinels Cinematic Universe (SCU).",
      },
    ],
  }),
  component: HomePage,
});

const SECTORS = [
  {
    to: "/characters" as const,
    code: "01",
    label: "Characters",
    desc: "Browse dossiers, codenames, affiliations, and story arcs.",
    icon: Users,
  },
  {
    to: "/abilities" as const,
    code: "02",
    label: "Abilities",
    desc: "Explore powers, lineages, ranks, and combat motifs.",
    icon: Swords,
  },
  {
    to: "/timeline" as const,
    code: "03",
    label: "Timeline",
    desc: "Trace canon events across eras and series.",
    icon: Clock,
  },
  {
    to: "/series" as const,
    code: "04",
    label: "Series",
    desc: "Inspect seasons, sagas, and roster placements.",
    icon: BookOpen,
  },
  {
    to: "/orgs" as const,
    code: "05",
    label: "Orgs & Bloodlines",
    desc: "Factions, clans, orders, and ancestral trees.",
    icon: Shield,
  },
  {
    to: "/ai" as const,
    code: "06",
    label: "AI Box",
    desc: "Ask archive-grounded questions across the SCU canon.",
    icon: Sparkles,
  },
];

function HomePage() {
  const { mode, setMode } = useUiMode();
  const { data: rawSite } = useQuery(sitePublicQuery);
  const site = useMemo(() => sanitizeSitePublic(rawSite), [rawSite]);
  const { data: characters = [] } = useQuery({
    ...entitiesQuery(["character"]),
    enabled: site.featuredCharacterIds.length > 0,
  });

  const featured = useMemo(() => {
    if (!site.featuredCharacterIds.length || !characters.length) return [];
    const byId = new Map(characters.map((c) => [c.id, c]));
    return site.featuredCharacterIds
      .map((id) => byId.get(id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
  }, [site.featuredCharacterIds, characters]);

  const [lead, rest] = splitTitle(site.siteTitle);
  const isManga = mode === "manga";
  const isNexus = mode === "nexus";
  const customAccent = site.perStyleAccents[mode];

  return (
    <MotionPage
      as="main"
      className={`mx-auto max-w-6xl px-4 pb-24 sm:px-6 ${isManga ? "pt-8" : "pt-28"}`}
      style={customAccent ? ({ "--accent": customAccent } as React.CSSProperties) : undefined}
    >
      {/* Style picker above H1 per roadmap Visual 2 */}
      <MotionSection className="mb-8 flex flex-wrap items-center justify-center gap-1.5">
        {VISUAL_UI_MODES.map((m) => {
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              aria-pressed={active}
              className={`scu-tactile px-3 py-1.5 text-xs font-medium transition-colors ${
                isManga
                  ? `manga-ink-btn font-mono uppercase ${active ? "bg-foreground text-background" : "bg-card text-foreground"}`
                  : `rounded-full border ${active ? "border-accent bg-accent/15 text-foreground" : "border-border text-muted-foreground hover:border-accent/50 hover:text-foreground"}`
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </MotionSection>

      {/* Style-aware hero reading live site_public branding */}
      <MotionSection delay={0.03}>
        {isManga ? (
          <MangaChapterBanner
            chapter={site.kicker.toUpperCase()}
            jp="記録庫"
            title={site.siteTitle}
            subtitle={site.tagline}
            stamp="正史"
          />
        ) : (
          <div className="text-center">
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-accent">
              {site.kicker}
            </p>
            <h1 className="mt-4 text-5xl font-semibold tracking-tight glow-text sm:text-6xl lg:text-7xl">
              <span className={isNexus ? "text-primary" : ""}>{lead}</span>
              {rest ? (
                <>
                  {" "}
                  <span className="font-normal opacity-90">{rest}</span>
                </>
              ) : null}
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {site.tagline}
            </p>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button
            asChild
            size="lg"
            className={`scu-tactile ${isManga ? "manga-ink-btn rounded-none font-mono uppercase" : ""}`}
          >
            <Link to="/characters">
              Open Archive
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className={`scu-tactile ${isManga ? "manga-ink-btn rounded-none font-mono uppercase" : ""}`}
          >
            <Link to="/auth">Sign in</Link>
          </Button>
        </div>
      </MotionSection>

      {/* Sector grid with distinct per-style borders */}
      <MotionSection delay={0.06} className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SECTORS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              data-plate={isManga ? item.code : undefined}
              className={`scu-tactile group relative flex flex-col gap-3 overflow-hidden p-6 transition-colors ${
                isManga
                  ? "manga-panel manga-plate bg-card text-card-foreground"
                  : isNexus
                    ? "nexus-card-holo rounded-2xl hover:border-primary/60"
                    : "glass rounded-2xl hover:border-primary/50"
              }`}
            >
              {!isManga && <div className="scu-spotlight" aria-hidden="true" />}
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2">
                  <Icon
                    className={`h-5 w-5 ${isManga ? "text-foreground" : "text-primary"}`}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                    {item.code}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-foreground" />
              </div>
              <h2 className="text-xl font-medium">{item.label}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{item.desc}</p>
            </Link>
          );
        })}
      </MotionSection>

      {/* Featured cast (configured in Admin → Customize) */}
      {featured.length > 0 && (
        <MotionSection delay={0.09} className="mt-16">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-accent">
                Spotlight
              </p>
              <h2 className="mt-1 text-3xl font-medium">Featured Characters</h2>
            </div>
            <Link
              to="/characters"
              className="text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground"
            >
              View all →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((c) => (
              <Link
                key={c.id}
                to="/character"
                search={{ e: c.id }}
                className={`scu-tactile flex flex-col overflow-hidden p-4 ${
                  isManga ? "manga-panel" : isNexus ? "nexus-card-holo rounded-2xl" : "glass rounded-2xl"
                }`}
              >
                {c.image_url ? (
                  <img
                    src={c.image_url}
                    alt={c.name}
                    loading="lazy"
                    className={`mb-3 aspect-[4/3] w-full object-cover ${isManga ? "border border-foreground manga-portrait-ink" : "rounded-xl"}`}
                  />
                ) : null}
                <h3 className="text-lg font-medium">{c.name}</h3>
                {(c.alias || c.role) && (
                  <p className="mt-0.5 text-xs text-muted-foreground">{c.alias || c.role}</p>
                )}
              </Link>
            ))}
          </div>
        </MotionSection>
      )}
    </MotionPage>
  );
}
