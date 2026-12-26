import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LiveGradient } from "@/components/live-gradient";
import { RouteStage } from "@/components/route-stage";
import { ArchiveSkeleton } from "@/components/archive-skeleton";
import { ReadingProgress } from "@/components/reading-progress";
import {
  Outlet,
  createRootRouteWithContext,
  useLocation,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  redirect,
} from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { WifiOff } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";
import { SiteNav } from "@/components/site-nav";
import { UniversalSearch } from "@/components/universal-search";
import { recordVisit } from "@/lib/recent-visits";
import { applyReadingMode, readReadingMode } from "@/lib/reading-mode";
import {
  DEFAULT_VIEWPORT,
  LAYOUT_KEY,
  PHONE_FRAME_NAME,
  PC_VIEWPORT_WIDTH,
} from "@/lib/layout-mode";
import { useLayoutMode, usePhoneFrame } from "@/hooks/use-layout-mode";
import { LayoutModeEffects, PhoneLayoutFrame } from "@/components/layout-frame";
import { FloatingNav } from "@/components/floating-nav";
import { AmbientField } from "@/components/ambient-field";
import { ScrollProgress } from "@/components/scroll-progress";
import { AppearanceProvider } from "@/hooks/use-appearance";
import { TypographyProvider } from "@/hooks/use-typography";
import { UiModeProvider, useUiMode } from "@/hooks/use-ui-mode";
import { AuthProvider } from "@/context/AuthContext";
import { AbilityProvider } from "@/context/AbilityContext";
import { UIStateProvider } from "@/context/UIStateContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { useScuAudioGlobal } from "@/hooks/use-scu-audio";
import { usePreloadUIFeedback } from "@/hooks/use-ui-feedback";
import { useAmbientAtmosphereSync } from "@/lib/ambient-atmosphere";
import { ErrorBoundary } from "@/components/error-boundary";
import { ArchiveErrorState, ArchiveNotFound } from "@/components/archive-error-state";
import { AdminWelcomeGate } from "@/components/admin-welcome-gate";
import { AbilityAssignRoot } from "@/components/ability-assign-root";
import { ArchiveRealtime } from "@/components/archive-realtime";
import { SealSync } from "@/lib/spoiler-mask";
import { ReaderViewChip } from "@/components/role-view-switch";
import { AnnouncementBanner } from "@/components/announcement-banner";
import { SiteDefaultsSync } from "@/components/site-defaults-sync";
import { MotionConfig } from "framer-motion";
import { useAppMotion } from "@/hooks/use-app-motion";
import { useCardSpotlight } from "@/hooks/use-card-spotlight";
import { useCodexActive } from "@/hooks/use-codex-active";
import { useRef } from "react";
import { initSentry } from "@/lib/sentry";

import appCss from "../styles.css?url";

// Mode-specific chrome and decorative FX are not needed for first paint, so they
// load in their own chunks instead of blocking the initial bundle.
const NexusChrome = lazy(() =>
  import("@/components/nexus-shell").then((m) => ({ default: m.NexusChrome })),
);
const MangaChrome = lazy(() =>
  import("@/components/manga-shell").then((m) => ({ default: m.MangaChrome })),
);
const StyleEntry = lazy(() => import("@/components/style-entry"));
async function loadCodexShell() {
  try {
    return await import("@/components/codex-shell");
  } catch {
    await new Promise((r) => setTimeout(r, 600));
    return import("@/components/codex-shell");
  }
}
const CodexStage = lazy(() => loadCodexShell().then((m) => ({ default: m.CodexStage })));
const CodexReturnBar = lazy(() => loadCodexShell().then((m) => ({ default: m.CodexReturnBar })));
const NexusSectionRailAside = lazy(() =>
  import("@/components/nexus-section-rail").then((m) => ({ default: m.NexusSectionRailAside })),
);
const PlexusWallpaper = lazy(() =>
  import("@/components/plexus-wallpaper").then((m) => ({ default: m.PlexusWallpaper })),
);
const WelcomeVfx = lazy(() =>
  import("@/components/welcome-vfx").then((m) => ({ default: m.WelcomeVfx })),
);
const AmbientStudioParticles = lazy(() =>
  import("@/components/ambient-studio-particles").then((m) => ({
    default: m.AmbientStudioParticles,
  })),
);
const AnimeActionOverlay = lazy(() =>
  import("@/components/anime-action-overlay").then((m) => ({ default: m.AnimeActionOverlay })),
);
const AppVersionChecker = lazy(() =>
  import("@/components/AppVersionChecker").then((m) => ({ default: m.AppVersionChecker })),
);

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: ({ location }) => {
    if (
      location.pathname === "/index" ||
      location.pathname === "/index/" ||
      location.pathname === "/index.html"
    ) {
      throw redirect({ to: "/" });
    }
  },
  // SPA mode: the app is fully client-rendered. SSR 500s on TanStack Start
  // are eliminated because no route renders on the server; server functions
  // (auth-gated ingest/AI/roles) still work over fetch.
  ssr: false,
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: DEFAULT_VIEWPORT },
      { title: "SCU - The Archive" },
      {
        name: "description",
        content:
          "The interactive archive and lore explorer for the Sentinels Cinematic Universe (SCU).",
      },
      { property: "og:title", content: "SCU - The Archive" },
      {
        property: "og:description",
        content:
          "The interactive archive and lore explorer for the Sentinels Cinematic Universe (SCU).",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "theme-color", content: "#0a0d14" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Sentinels" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/icons/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        media: "print",
        "data-async-font": "",
        href: "https://fonts.googleapis.com/css2?family=Google+Sans:wght@500&display=swap",
      },
      {
        rel: "stylesheet",
        media: "print",
        "data-async-font": "",
        href: "https://fonts.googleapis.com/css2?family=Bangers&family=Cinzel:wght@600;700;800&family=Comic+Neue:ital,wght@0,400;0,700;1,700&family=Cormorant+Garamond:wght@400;500;600&family=Figtree:wght@400;500;600&family=Manrope:wght@400;500;600&family=Montserrat:wght@700;800;900&family=Nunito:wght@400;600;700&family=Oswald:wght@500;700&family=Rajdhani:wght@400;500;600;700&family=Shippori+Mincho:wght@600;800&family=Space+Grotesk:wght@400;500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: ArchiveNotFound,
  errorComponent: ArchiveErrorState,
});

// Recovers from a white screen caused by an outdated cached copy after an update:
// if app files fail to load, clear caches and reload once (at most every 60s). Not while
// offline: a lazy chunk that cannot download offline is not stale, and the reload would
// replace the open archive with the browser's offline error page.
const STALE_RECOVERY = `(function(){var K="scu-stale-reload";function go(){if(navigator.onLine===false)return;try{var t=+sessionStorage.getItem(K)||0;if(Date.now()-t<60000)return;sessionStorage.setItem(K,String(Date.now()));}catch(e){}var done=function(){var u=new URL(location.href);u.searchParams.set("r",String(Date.now()));location.replace(u.toString());};try{var p=[];if(window.caches)p.push(caches.keys().then(function(k){return Promise.all(k.map(function(x){return caches.delete(x)}))}));if(navigator.serviceWorker)p.push(navigator.serviceWorker.getRegistrations().then(function(r){return Promise.all(r.map(function(x){return x.unregister()}))}));Promise.all(p).then(done,done);}catch(e){done();}}window.addEventListener("vite:preloadError",function(e){e.preventDefault();go();});window.addEventListener("error",function(e){var t=e.target;if(t&&(t.tagName==="SCRIPT"||t.tagName==="LINK")&&/\\/assets\\//.test(t.src||t.href||""))go();},true);window.addEventListener("unhandledrejection",function(e){var m=String(e.reason&&e.reason.message||e.reason||"");if(/dynamically imported module|Importing a module script failed|error loading dynamically/i.test(m))go();});setTimeout(function(){var b=document.body;if(b&&!b.innerText.trim()&&!document.querySelector("canvas,img,svg"))go();},12000);})();`;

// Layout mode before first paint: PC widens the viewport so a phone renders the desktop layout;
// every other mode restores the device-width viewport (a phone always fits its own screen).
const LAYOUT_EARLY = `(function(){try{var m=null;try{m=localStorage.getItem(${JSON.stringify(LAYOUT_KEY)});}catch(e){}var h=document.documentElement;if(m==="pc"||m==="phone")h.setAttribute("data-layout",m);else h.removeAttribute("data-layout");if(window.name===${JSON.stringify(PHONE_FRAME_NAME)})return;var c=m==="pc"?"width=${PC_VIEWPORT_WIDTH}, viewport-fit=cover":${JSON.stringify(DEFAULT_VIEWPORT)};document.querySelectorAll('meta[name="viewport"]').forEach(function(v){if(v.getAttribute("content")!==c)v.setAttribute("content",c);});}catch(e){}})();`;

const PRE_THEME_STYLE =
  "html:not([data-theme]),html:not([data-theme]) body{background-color:#020408;color-scheme:dark}#scu-boot-splash{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#020408;color:#e2e8f0;font-family:system-ui,-apple-system,sans-serif;pointer-events:none;transition:opacity .22s ease}#scu-boot-splash .scu-boot-ring{width:38px;height:38px;border-radius:999px;border:2px solid rgba(148,163,184,.2);border-top-color:#d4af37;animation:scu-boot-spin .9s linear infinite}#scu-boot-splash .scu-boot-label{font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:#94a3b8}@keyframes scu-boot-spin{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){#scu-boot-splash .scu-boot-ring{animation:none;border-color:#d4af37}}";

function RootShell({ children }: { children: ReactNode }) {
  const [booting, setBooting] = useState(true);
  // Google Fonts stylesheets ship with media="print" so initial paint isn't blocked.
  // Flip them to media="all" after hydration so React never sees a pre-hydration attribute mismatch.
  useEffect(() => {
    setBooting(false);
    document.querySelectorAll<HTMLLinkElement>("link[data-async-font]").forEach((link) => {
      const enable = () => {
        link.media = "all";
      };
      if (link.sheet) enable();
      else link.addEventListener("load", enable, { once: true });
    });
  }, []);

  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head suppressHydrationWarning>
        <HeadContent />
        {/* Dark first paint only until appearance settings load (they set data-theme);
            after that the theme tokens paint html/body, so Light mode works in every style. */}
        <style>{PRE_THEME_STYLE}</style>
        <script dangerouslySetInnerHTML={{ __html: STALE_RECOVERY }} />
        <script dangerouslySetInnerHTML={{ __html: LAYOUT_EARLY }} />
      </head>
      <body suppressHydrationWarning>
        {booting && (
          <div id="scu-boot-splash" aria-hidden="true">
            <div className="scu-boot-ring" />
            <span className="scu-boot-label">SCU Archive</span>
          </div>
        )}
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootContent({ offline }: { offline: boolean }) {
  const { mode } = useUiMode();
  const { pathname } = useLocation();
  const isInitialRoutePending = useRouterState({
    select: (s) =>
      s.status === "pending" &&
      !s.matches.some((m) => m.routeId !== "__root__" && m.status === "success"),
  });
  const { isMinimal, motionActive, spec } = useAppMotion();
  const pageContainerRef = useRef<HTMLDivElement>(null);
  useCardSpotlight((mode === "classic" || mode === "codex") && motionActive);
  const codexCovers = useCodexActive();
  const outletContainerRef = useRef<HTMLDivElement>(null);
  const pageSlug = pathname.slice(1) || "home";
  const showNexusRail =
    mode === "nexus" && ["/admin", "/profile", "/reader", "/ingest", "/ai"].includes(pathname);

  return (
    <MotionConfig
      reducedMotion={isMinimal || !motionActive ? "always" : "user"}
      transition={motionActive ? spec.transition : { duration: 0 }}
    >
      <div
        data-ui-mode={mode}
        data-motion={motionActive ? "on" : "off"}
        className={`relative min-h-screen ${
          mode === "minimal"
            ? "minimal-shell"
            : mode === "nexus"
              ? "nexus-shell isolate min-h-dvh"
              : mode === "manga"
                ? "manga-root manga-shell min-h-dvh text-foreground selection:bg-foreground selection:text-background"
                : mode === "codex"
                  ? "codex-shell min-h-dvh"
                  : "ambient-bg"
        }`}
      >
        {/* First tab stop in every style: jumps past the header and style controls. */}
        {!codexCovers && (
          <a
            href="#main-content"
            onClick={(e) => {
              // Prefer the page's own <main> (some pages draw their own header inside the outlet).
              const target =
                document.querySelector<HTMLElement>("#main-content main") ??
                document.getElementById("main-content");
              if (!target) return;
              e.preventDefault();
              if (!target.hasAttribute("tabindex")) {
                target.setAttribute("tabindex", "-1");
                target.style.outline = "none";
              }
              target.focus();
            }}
            className="sr-only z-[100] rounded-md bg-background px-4 py-2 text-sm font-medium text-foreground shadow-lg ring-2 ring-ring focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
          >
            Skip to content
          </a>
        )}
        {mode === "classic" && <AmbientField />}
        <Suspense fallback={null}>
          {mode === "classic" && <PlexusWallpaper />}
          {mode === "nexus" && (
            <LiveGradient
              moving={motionActive}
              colors={["#22d3ee", "#f59e0b", "#7c3aed"]}
              className="pointer-events-none fixed inset-0 -z-10"
            />
          )}
          {mode === "nexus" && <NexusChrome />}
          {mode === "manga" && <MangaChrome pageRef={pageContainerRef} />}
          {mode === "codex" && <CodexStage />}
          {mode === "codex" && <CodexReturnBar />}
          {mode !== "minimal" && <AmbientStudioParticles />}
          {mode !== "minimal" && <AnimeActionOverlay />}
        </Suspense>
        {!codexCovers && <ScrollProgress />}
        {mode !== "nexus" && mode !== "manga" && !codexCovers && <SiteNav />}
        {(mode === "nexus" || mode === "manga") && !codexCovers && (
          <UniversalSearch showTrigger={false} />
        )}
        <VisitRecorder path={pathname} />
        <LayoutModeEffects />
        <ArchiveRealtime />
        <SealSync />
        <SiteDefaultsSync />
        {!codexCovers && <ReadingProgress />}
        {!codexCovers && <FloatingNav />}
        <Suspense fallback={null}>{mode === "classic" && <WelcomeVfx />}</Suspense>
        <Suspense fallback={null}>
          <StyleEntry mode={mode} />
        </Suspense>
        <AdminWelcomeGate />
        <AbilityAssignRoot />
        <ReaderViewChip />
        {!offline && <AnnouncementBanner />}
        {offline && (
          <div className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-500/40 bg-zinc-950/95 px-4 py-2 text-xs font-medium text-amber-200 shadow-lg">
            <WifiOff className="h-3.5 w-3.5" />
            Offline — showing cached archive data
          </div>
        )}
        <div
          ref={pageContainerRef}
          id="main-content"
          tabIndex={-1}
          style={{ outline: "none" }}
          data-classic-page={mode === "classic" ? pageSlug : undefined}
          data-minimal-page={isMinimal ? pageSlug : undefined}
          data-nexus-page={mode === "nexus" ? pageSlug : undefined}
          data-manga-page={mode === "manga" ? pageSlug : undefined}
          data-codex-page={mode === "codex" ? pageSlug : undefined}
          className={
            mode === "nexus"
              ? `nexus-page relative z-[1] ${showNexusRail ? "nexus-tool-layout mx-auto max-w-7xl lg:grid lg:grid-cols-[180px_minmax(0,1fr)]" : ""}`
              : mode === "manga"
                ? "manga-page relative z-[1]"
                : mode === "codex"
                  ? "codex-page relative z-[1]"
                  : "relative"
          }
        >
          {showNexusRail ? (
            <Suspense fallback={<aside aria-hidden="true" />}>
              <NexusSectionRailAside containerRef={outletContainerRef} />
            </Suspense>
          ) : null}
          <div ref={outletContainerRef} className={showNexusRail ? "min-w-0" : undefined}>
            {isInitialRoutePending ? (
              <ArchiveSkeleton />
            ) : codexCovers ? null : (
              <RouteStage key={pathname} routeKey={pathname} mode={mode} animate={motionActive}>
                <Outlet />
              </RouteStage>
            )}
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}

/** Phone layout on a wide screen shows the app inside a phone column instead of mounting it here. */
function RootComponent() {
  const layout = useLayoutMode();
  const framed = usePhoneFrame(layout);
  const router = useRouter();
  const wasFramed = useRef(false);
  useEffect(() => {
    // The frame mirrored its address into this page's URL; resync the router when it closes.
    if (wasFramed.current && !framed) {
      void router.navigate({
        href: window.location.pathname + window.location.search + window.location.hash,
        replace: true,
      });
    }
    wasFramed.current = framed;
  }, [framed, router]);
  if (framed) return <PhoneLayoutFrame />;
  return <RootApp />;
}

function RootApp() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  const [offline, setOffline] = useState(false);
  useScuAudioGlobal();
  usePreloadUIFeedback();
  useAmbientAtmosphereSync();
  useEffect(() => {
    // No-op unless VITE_SENTRY_DSN is set; the SDK is a lazy chunk loaded only then.
    void initSentry();
  }, []);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker
        .getRegistrations()
        .then((rs) => rs.forEach((r) => void r.unregister()))
        .catch(() => {});
    }
  }, []);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onOnline = () => {
      if (timer !== undefined) clearTimeout(timer);
      timer = setTimeout(() => {
        void queryClient.invalidateQueries({ refetchType: "active" });
        void router.invalidate();
      }, 1000);
    };
    window.addEventListener("online", onOnline);
    return () => {
      if (timer !== undefined) clearTimeout(timer);
      window.removeEventListener("online", onOnline);
    };
  }, [queryClient, router]);
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <AppearanceProvider>
            <TypographyProvider>
              <UiModeProvider>
                <ThemeProvider>
                  <UIStateProvider applyAttributesToHtml={false}>
                    <AbilityProvider>
                      <ErrorBoundary>
                        <RootContent offline={offline} />
                        <Suspense fallback={null}>
                          <AppVersionChecker />
                        </Suspense>
                      </ErrorBoundary>
                      <Toaster />
                    </AbilityProvider>
                  </UIStateProvider>
                </ThemeProvider>
              </UiModeProvider>
            </TypographyProvider>
          </AppearanceProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

/** Remembers the page for "Continue reading" once its title has settled. */
function VisitRecorder({ path }: { path: string }) {
  useEffect(() => {
    applyReadingMode(readReadingMode());
  }, []);
  useEffect(() => {
    const t = window.setTimeout(() => recordVisit(path, document.title), 800);
    return () => window.clearTimeout(t);
  }, [path]);
  return null;
}
