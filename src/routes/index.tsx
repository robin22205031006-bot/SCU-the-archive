import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Clock, Shield, Sparkles, Swords, Users } from "lucide-react";
import { LayoutGroup, motion, useScroll, useTransform } from "framer-motion";
import { Button } from "@/components/ui/button";
import { MotionPage, MotionPresence, MotionSection } from "@/components/app-motion";
import { useAppMotion } from "@/hooks/use-app-motion";
import { sanitizeSitePublic, sitePublicQuery, splitTitle } from "@/lib/site-customize";
import { entitiesQuery } from "@/lib/entities";
import { useUiMode, VISUAL_UI_MODES } from "@/hooks/use-ui-mode";
import { MangaChapterBanner } from "@/components/manga-primitives";
import heroAstrolabe from "@/assets/images/home_hero_astrolabe_1798182290229.jpg";
import heroNexus from "@/assets/images/home_hero_nexus_1798182290165.jpg";
import heroManga from "@/assets/images/home_hero_manga_1798182291762.jpg";
import dossierFallbackPlate from "@/assets/images/dossier_fallback_plate_1798182289486.jpg";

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
  const isMinimal = mode === "minimal";
  const { motionActive, spec } = useAppMotion();
  const { scrollY } = useScroll();
  const heroParallaxY = useTransform(scrollY, [0, 520], [0, 44]);
  const heroParallaxScale = useTransform(scrollY, [0, 520], [1.02, 1.09]);
  const customAccent = site.perStyleAccents[mode];
  const heroArt = isManga ? heroManga : isNexus ? heroNexus : heroAstrolabe;
  const heroKey = isManga ? "manga" : isMinimal ? "minimal" : isNexus ? "nexus" : "classic";

  return (
    <MotionPage
      as="main"
      className={`mx-auto max-w-6xl px-4 pb-24 sm:px-6 ${isManga ? "pt-8" : "pt-24 sm:pt-28"}`}
      style={customAccent ? ({ "--accent": customAccent } as React.CSSProperties) : undefined}
    >
      {/* Style switcher segmented control with shared-element indicator */}
      <MotionSection className="mb-6 flex flex-wrap items-center justify-center">
        <LayoutGroup id="home-style-switcher">
          <div
            role="group"
            aria-label="Archive visual style"
            className={`inline-flex flex-wrap items-center justify-center gap-1 p-1 ${
              isManga
                ? "border-2 border-foreground bg-card"
                : "rounded-xl border border-border/80 bg-card/80 backdrop-blur-md"
            }`}
          >
            {VISUAL_UI_MODES.map((m) => {
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  aria-pressed={active}
                  className={`scu-tactile isolate relative whitespace-nowrap px-3 py-1.5 text-xs font-medium transition-colors duration-200 ${
                    isManga
                      ? `font-mono ${active ? "text-background" : "text-foreground hover:bg-muted"}`
                      : `rounded-lg ${active ? "text-background" : "text-muted-foreground hover:text-foreground"}`
                  }`}
                >
                  {active &&
                    (motionActive ? (
                      <motion.span
                        layoutId="home-style-pill"
                        transition={spec.tabIndicatorTransition}
                        className={`absolute inset-0 -z-10 ${isManga ? "bg-foreground" : "rounded-lg bg-foreground shadow-sm"}`}
                        aria-hidden="true"
                      />
                    ) : (
                      <span
                        className={`absolute inset-0 -z-10 ${isManga ? "bg-foreground" : "rounded-lg bg-foreground shadow-sm"}`}
                        aria-hidden="true"
                      />
                    ))}
                  {m.label}
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      </MotionSection>

      {/* Art-directed style-aware hero with cross-fade choreography */}
      <MotionSection delay={0.03}>
        <MotionPresence mode="wait" initial={false}>
          <motion.div
            key={heroKey}
            initial={motionActive ? { opacity: 0, y: 10, scale: 0.992 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={motionActive ? { opacity: 0, y: -6, scale: 0.995 } : undefined}
            transition={
              motionActive ? { duration: 0.28, ease: [0.16, 1, 0.3, 1] } : { duration: 0 }
            }
          >
            {isManga ? (
              <div className="space-y-4">
                <MangaChapterBanner
                  chapter={site.kicker}
                  jp="記録庫"
                  title={site.siteTitle}
                  subtitle={site.tagline}
                  stamp="正史"
                />
                <div className="relative overflow-hidden border-2 border-foreground bg-card shadow-[6px_6px_0_0_var(--foreground)]">
                  <motion.div
                    className="will-change-transform"
                    style={motionActive ? { y: heroParallaxY } : undefined}
                  >
                    <img
                      src={heroArt}
                      alt="Monochrome ink citadel overlooking the Sentinels archive horizon"
                      referrerPolicy="no-referrer"
                      className="aspect-[21/9] w-full object-cover object-center transition-transform duration-700 ease-out hover:scale-[1.03] motion-reduce:transition-none"
                    />
                  </motion.div>
                  <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-foreground bg-card px-5 py-4 sm:px-7">
                    <p className="text-xs font-medium tracking-wide text-muted-foreground">
                      Canonical Record · Characters · Abilities · Timeline
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <Button
                        asChild
                        size="default"
                        className="scu-tactile manga-ink-btn rounded-none font-mono"
                      >
                        <Link to="/characters">
                          Open Archive
                          <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                        </Link>
                      </Button>
                      <Button
                        asChild
                        variant="outline"
                        size="default"
                        className="scu-tactile manga-ink-btn rounded-none font-mono"
                      >
                        <Link to="/auth">Sign in</Link>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ) : isMinimal ? (
              <div className="border-y border-border py-14 text-center sm:py-20">
                <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground">
                  {site.kicker}
                </p>
                <h1 className="mx-auto mt-4 max-w-3xl text-balance text-5xl font-semibold tracking-tight text-foreground sm:text-6xl">
                  {site.siteTitle}
                </h1>
                <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                  {site.tagline}
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <Button asChild size="lg" className="scu-tactile whitespace-nowrap">
                    <Link to="/characters">
                      Open Archive
                      <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="scu-tactile whitespace-nowrap"
                  >
                    <Link to="/auth">Sign in</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-slate-950 shadow-2xl">
                <motion.img
                  src={heroArt}
                  alt={
                    isNexus
                      ? "Obsidian glass and brushed titanium archival atrium at twilight"
                      : "Monumental antique brass celestial astrolabe in an archival library vault"
                  }
                  referrerPolicy="no-referrer"
                  style={motionActive ? { y: heroParallaxY, scale: heroParallaxScale } : undefined}
                  className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-1000 ease-out will-change-transform hover:scale-[1.04] motion-reduce:transition-none"
                />
                {/* Measured scrim preserving contrast in both light and dark themes */}
                <div
                  className={`absolute inset-0 ${
                    isNexus
                      ? "bg-gradient-to-r from-slate-950/92 via-slate-950/72 to-slate-950/35"
                      : "bg-gradient-to-t from-slate-950/92 via-slate-950/58 to-slate-950/42"
                  }`}
                  aria-hidden="true"
                />
                <div
                  className={`relative px-6 py-16 sm:px-12 sm:py-24 lg:py-28 ${
                    isNexus ? "max-w-3xl text-left" : "mx-auto max-w-4xl text-center"
                  }`}
                >
                  <p className="text-xs font-medium tracking-[0.26em] text-amber-200/90">
                    {site.kicker}
                  </p>
                  <h1
                    className={`mt-4 text-balance font-display text-5xl font-semibold tracking-tight text-white sm:text-6xl lg:text-7xl ${
                      isNexus ? "" : "mx-auto"
                    }`}
                  >
                    <span className={isNexus ? "text-slate-100" : "text-amber-50"}>{lead}</span>
                    {rest ? (
                      <>
                        {" "}
                        <span className="font-normal text-white/90">{rest}</span>
                      </>
                    ) : null}
                  </h1>
                  <p
                    className={`mt-5 max-w-2xl text-base leading-relaxed text-slate-200/90 sm:text-lg ${
                      isNexus ? "" : "mx-auto"
                    }`}
                  >
                    {site.tagline}
                  </p>
                  <div
                    className={`mt-8 flex flex-wrap items-center gap-3 ${
                      isNexus ? "justify-start" : "justify-center"
                    }`}
                  >
                    <Button
                      asChild
                      size="lg"
                      className="scu-tactile whitespace-nowrap bg-white text-slate-950 hover:bg-amber-50"
                    >
                      <Link to="/characters">
                        Open Archive
                        <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      size="lg"
                      className="scu-tactile whitespace-nowrap border-white/35 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20 hover:text-white"
                    >
                      <Link to="/auth">Sign in</Link>
                    </Button>
                  </div>
                  <p className="mt-10 text-xs tracking-wide text-slate-300/80">
                    Characters · Abilities · Timeline · Series · Bloodlines
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        </MotionPresence>
      </MotionSection>

      {/* Editorial sector directory with staggered choreography */}
      <MotionSection delay={0.07} className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SECTORS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.to}
              initial={motionActive ? { opacity: 0, y: 14 } : false}
              animate={{ opacity: 1, y: 0 }}
              whileHover={motionActive ? { y: -3 } : undefined}
              whileTap={motionActive ? { scale: 0.985 } : undefined}
              transition={
                motionActive
                  ? {
                      duration: 0.28,
                      delay: Math.min(idx * 0.04, 0.2),
                      ease: [0.22, 1, 0.36, 1],
                    }
                  : { duration: 0 }
              }
            >
              <Link
                to={item.to}
                data-plate={isManga ? item.code : undefined}
                className={`scu-tactile group relative flex h-full flex-col gap-3 overflow-hidden p-6 transition-colors duration-200 ${
                  isManga
                    ? "manga-panel manga-plate bg-card text-card-foreground"
                    : isNexus
                      ? "nexus-card-holo rounded-2xl border border-border/70 bg-card/75 backdrop-blur-md hover:border-primary/60"
                      : "glass rounded-2xl border border-border/70 hover:border-primary/50"
                }`}
              >
                {!isManga && !isMinimal && <div className="scu-spotlight" aria-hidden="true" />}
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${isManga ? "text-foreground" : "text-primary"}`}
                      aria-hidden="true"
                    />
                    <span className="font-mono">{item.code}</span>
                  </span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-1 group-hover:text-foreground"
                    aria-hidden="true"
                  />
                </div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-foreground">
                  {item.label}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.desc}</p>
              </Link>
            </motion.div>
          );
        })}
      </MotionSection>

      {/* Featured cast (configured in Admin → Customize) */}
      {featured.length > 0 && (
        <MotionSection delay={0.1} className="mt-16">
          <div className="mb-6 flex items-end justify-between gap-4 border-b border-border/70 pb-3">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground">
                Curated Spotlight
              </p>
              <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-foreground">
                Featured Characters
              </h2>
            </div>
            <Link
              to="/characters"
              className="whitespace-nowrap text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              View all →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((c, idx) => (
              <motion.div
                key={c.id}
                initial={motionActive ? { opacity: 0, y: 16, scale: 0.985 } : false}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                whileHover={motionActive ? { y: -4 } : undefined}
                whileTap={motionActive ? { scale: 0.985 } : undefined}
                transition={
                  motionActive
                    ? {
                        duration: 0.32,
                        delay: Math.min(idx * 0.045, 0.22),
                        ease: [0.16, 1, 0.3, 1],
                      }
                    : { duration: 0 }
                }
              >
                <Link
                  to="/character"
                  search={{ e: c.id }}
                  className={`scu-tactile group flex flex-col overflow-hidden ${
                    isManga
                      ? "manga-panel border-2 border-foreground bg-card"
                      : isNexus
                        ? "nexus-card-holo rounded-2xl border border-border/70 bg-card/75"
                        : "glass rounded-2xl border border-border/70"
                  }`}
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
                    <img
                      src={c.image_url || dossierFallbackPlate}
                      alt={c.name}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className={`h-full w-full object-cover object-top ${
                        isMinimal
                          ? ""
                          : "transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
                      } ${isManga ? "manga-portrait-ink" : ""}`}
                    />
                    <div
                      className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
                      aria-hidden="true"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-4">
                      <h3 className="font-display text-xl font-semibold leading-tight text-white">
                        {c.name}
                      </h3>
                      {(c.alias || c.role) && (
                        <p className="mt-0.5 truncate text-xs text-slate-200/90">
                          {c.alias || c.role}
                        </p>
                      )}
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </MotionSection>
      )}
    </MotionPage>
  );
}
