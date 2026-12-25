import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { LayoutModeSelect } from "@/components/layout-mode-select";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  BookMarked,
  BookOpen,
  Bot,
  Castle,
  Clock,
  EyeOff,
  FileLock,
  Home,
  LogOut,
  Map as MapIcon,
  MessagesSquare,
  Music,
  Network,
  Palette,
  Shield,
  Sparkles,
  User,
  Users,
  Volume2,
  VolumeX,
  WandSparkles,
  ZoomIn,
  ZoomOut,
  Flame,
  Swords,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { LayoutGroup, motion } from "framer-motion";
import { useAppMotion } from "@/hooks/use-app-motion";
import { useIsStaff, useSession } from "@/hooks/use-admin";
import { useOptionalAuth } from "@/context/AuthContext";
import { useScuMute } from "@/hooks/use-scu-audio";
import { setAnimationsEnabled, useAnimationsEnabled } from "@/lib/animations";
import { useAppearance } from "@/hooks/use-appearance";
import { supabase } from "@/integrations/supabase/client";
import { STAFF_TAB, TABS, tabIndex } from "@/lib/nav";
import {
  ambientPlaying,
  ambientStart,
  ambientStop,
  onMuteChange,
  setAudioFiles,
  setMuted,
} from "@/lib/scu-audio";
import { useNavHidden } from "@/lib/nav-visibility";
import { navMode } from "./floating-nav";
import { DayNightToggle } from "./day-night-toggle";
import { ThemeDrawer } from "./theme-drawer-lazy";
import { UniversalSearch } from "./universal-search";
import { MobileMenu } from "./mobile-menu";
import { HeaderThemeSelect } from "./header-theme-select";
import { HeaderUiModeSelect } from "./header-ui-mode-select";
import { Download } from "lucide-react";
import { useUIFeedback } from "@/hooks/use-ui-feedback";

const ICONS = {
  home: Home,
  orgs: Shield,
  chars: Users,
  abilities: WandSparkles,
  fx: Flame,
  action: Swords,
  archive: Archive,
  series: BookMarked,
  book: BookOpen,
  time: Clock,
  map: MapIcon,
  graph: Network,
  clans: Castle,
  fandom: MessagesSquare,
  ai: Bot,
  vault: FileLock,
  admin: Sparkles,
};

export function SiteNav() {
  const isStaff = useIsStaff();
  const auth = useOptionalAuth();
  const { data: queryUser } = useSession();
  const user = auth?.user ?? queryUser ?? null;
  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user?.id,
    staleTime: 1000 * 60 * 15,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", user!.id)
        .maybeSingle();
      return data;
    },
  });
  // Load admin-uploaded audio clips once for the session. This caches the full
  // settings object under the same key AdminAudio uses (a files-only copy here made
  // AdminAudio read "no clips" and save an empty list over them).
  const { data: audioSettings } = useQuery({
    queryKey: ["app-settings", "audio_settings", "full"],
    staleTime: 1000 * 60 * 15,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data } = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", "audio_settings")
        .maybeSingle();
      return (data?.value ?? null) as { files?: Record<string, string> } | null;
    },
  });
  // Applied from data (not inside queryFn) so clips also load from the offline cache.
  useEffect(() => {
    setAudioFiles(audioSettings?.files);
  }, [audioSettings]);
  const { muted, toggleMute } = useScuMute();
  const { triggerNavigation: playSnap, triggerClick: playClick } = useUIFeedback();
  const animOn = useAnimationsEnabled();
  const { motionActive, spec } = useAppMotion();
  const [ambient, setAmbient] = useState(false);
  const toggleAmbient = () => {
    if (ambientPlaying() || ambient) {
      ambientStop();
      setAmbient(false);
    } else {
      ambientStart();
      setAmbient(true);
    }
  };
  const { zoom } = useAppearance();
  const [themeOpen, setThemeOpen] = useState(false);
  const qc = useQueryClient();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const { data: navHidden } = useQuery({
    queryKey: ["app-settings", "nav_visibility"],
    staleTime: 1000 * 60 * 15,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data } = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", "nav_visibility")
        .maybeSingle();
      return (data?.value ?? {}) as Record<string, boolean>;
    },
  });
  const tabs = useMemo(() => {
    const base = isStaff ? [...TABS, STAFF_TAB] : [...TABS];
    const hidden = navHidden ?? {};
    return base.filter((t) => hidden[t.to] ?? true);
  }, [isStaff, navHidden]);
  const active = tabIndex(pathname, tabs);
  const refs = useRef<(HTMLAnchorElement | null)[]>([]);

  useEffect(() => {
    const el = refs.current[active];
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    }
  }, [active, tabs.length]);

  // Swipe left/right anywhere to move between adjacent tabs.
  useEffect(() => {
    let sx = 0,
      sy = 0,
      skip = false;
    const start = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      sx = t.clientX;
      sy = t.clientY;
      skip =
        e.touches.length !== 1 ||
        !(e.target instanceof Element) ||
        !!e.target.closest("[data-no-swipe], input, textarea, select, [role=dialog]");
    };
    const end = (e: TouchEvent) => {
      if (skip) return;
      const t = e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - sx,
        dy = t.clientY - sy;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
      const next = tabs[active + (dx < 0 ? 1 : -1)];
      if (active >= 0 && next) {
        playSnap();
        nav({ to: next.to });
      }
    };
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchend", end, { passive: true });
    return () => {
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchend", end);
    };
  }, [active, tabs, nav, playSnap]);

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    nav({ to: "/auth", replace: true });
  };

  const progress = tabs.length > 1 && active >= 0 ? (active / (tabs.length - 1)) * 100 : 0;

  const autoHidden = useNavHidden();
  const [hudMode, setHudMode] = useState(navMode() === "hud");
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    const sync = () => setHudMode(navMode() === "hud");
    window.addEventListener("scu-nav-mode", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("scu-nav-mode", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  // Dossier route has its own full-screen header — hide global nav there.
  if (pathname === "/character") return null;

  // Render an empty shell until mounted: nav depends on localStorage/auth state
  // that differs between SSR and the client — rendering real content pre-mount
  // caused hydration mismatches.
  if (!mounted) {
    return (
      <nav className="fixed inset-x-0 top-3 z-40 flex justify-center" aria-hidden="true">
        <div className="h-11 w-64" />
      </nav>
    );
  }

  return (
    <motion.nav
      initial={motionActive ? { opacity: 0, y: -10 } : false}
      animate={{ opacity: autoHidden || hudMode ? 0 : 1, y: autoHidden || hudMode ? -56 : 0 }}
      transition={motionActive ? spec.transition : { duration: 0 }}
      className={`fixed inset-x-0 top-3 z-40 flex flex-col items-center gap-1.5 px-2 ${autoHidden || hudMode ? "pointer-events-none" : ""}`}
      aria-hidden={autoHidden || hudMode ? true : undefined}
    >
      {/* scu-hdr: compact 36px touch controls. Below lg (1024px) the tab strip gives way to the menu (it had
          no room left on phones); below 400px the layout select and Appearance move into the menu. */}
      <div className="scu-hdr glass glow-ring flex w-full max-w-full min-w-0 md:w-auto items-center justify-between gap-0.5 rounded-full px-1.5 py-1 sm:justify-start sm:py-1.5">
        <LayoutGroup id="site-nav-tabs">
          <div className="relative hidden min-w-0 flex-1 items-center overflow-x-auto [scrollbar-width:none] lg:flex">
            {tabs.map((t, i) => {
              const Icon = ICONS[t.icon];
              const on = i === active;
              return (
                <Link
                  key={t.to}
                  to={t.to}
                  preload="intent"
                  onClick={(e) => playSnap(e)}
                  aria-label={t.label}
                  title={t.label}
                  ref={(el) => {
                    refs.current[i] = el;
                  }}
                  className={`scu-tactile isolate relative flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors ${on ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {on &&
                    (motionActive ? (
                      <motion.span
                        layoutId="site-nav-active-pill"
                        transition={spec.tabIndicatorTransition}
                        className="absolute inset-0 -z-10 rounded-full bg-secondary shadow-sm"
                        aria-hidden="true"
                      />
                    ) : (
                      <span
                        className="absolute inset-0 -z-10 rounded-full bg-secondary"
                        aria-hidden="true"
                      />
                    ))}
                  <Icon className={`h-3.5 w-3.5 ${on ? "text-accent" : ""}`} />
                  {/* Inactive labels only on very wide screens: with every label shown the strip
                      overflowed at 768–1440px and cut tabs off mid-word. Icons keep a title. */}
                  <span aria-hidden="true" className={on ? "" : "hidden 2xl:inline"}>
                    {t.label}
                  </span>
                  {on &&
                    (motionActive ? (
                      <motion.span
                        layoutId="site-nav-active-dot"
                        transition={spec.tabIndicatorTransition}
                        className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent glow-ring"
                        aria-hidden="true"
                      />
                    ) : (
                      <span
                        className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent"
                        aria-hidden="true"
                      />
                    ))}
                </Link>
              );
            })}
          </div>
        </LayoutGroup>
        <span className="mx-1 hidden h-4 w-px shrink-0 bg-border lg:block" />
        <MobileMenu
          main={tabs.map((t) => ({ to: t.to, label: t.label, icon: ICONS[t.icon] }))}
          extra={[
            { to: "/series", label: "Series", icon: BookMarked },
            { to: "/orgs", label: "Organizations", icon: Shield },
            { to: "/install", label: "Install app", icon: Download },
          ]}
          tools={[
            { label: "Zoom out text", icon: ZoomOut, onClick: () => zoom(-1) },
            { label: "Zoom in text", icon: ZoomIn, onClick: () => zoom(1) },
            {
              label: muted ? "Unmute sounds" : "Mute sounds",
              icon: muted ? VolumeX : Volume2,
              onClick: toggleMute,
            },
            {
              label: animOn ? "Animations on" : "Animations off",
              icon: Sparkles,
              onClick: () => setAnimationsEnabled(!animOn),
              on: animOn,
            },
            {
              label: ambient ? "Ambient music on" : "Ambient music off",
              icon: Music,
              onClick: toggleAmbient,
              on: ambient,
            },
            {
              label: "Appearance",
              icon: Palette,
              onClick: () => setThemeOpen(true),
              closeMenu: true,
            },
          ]}
        />
        <Link
          to="/install"
          aria-label="Install app"
          title="Install app"
          onClick={(e) => playClick(e)}
          className="hidden h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground md:grid"
        >
          <Download className="h-3.5 w-3.5" />
        </Link>
        <UniversalSearch />
        <HeaderUiModeSelect />
        <LayoutModeSelect className="max-[400px]:hidden" />
        <HeaderThemeSelect className="hidden sm:inline-flex" />
        <ThemeDrawer
          open={themeOpen}
          onOpenChange={setThemeOpen}
          triggerClassName="max-[400px]:hidden"
        />
        <button
          aria-label="Zoom out text"
          onClick={(e) => {
            playClick(e);
            zoom(-1);
          }}
          className="hidden md:grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <button
          aria-label="Zoom in text"
          onClick={(e) => {
            playClick(e);
            zoom(1);
          }}
          className="hidden md:grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        <DayNightToggle />
        <button
          aria-label={muted ? "Unmute sounds" : "Mute sounds"}
          title={muted ? "Unmute" : "Mute"}
          onClick={(e) => {
            toggleMute();
            playClick(e);
          }}
          className="hidden md:grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground"
        >
          {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
        </button>
        <button
          aria-label={animOn ? "Disable cinematic animations" : "Enable cinematic animations"}
          title={animOn ? "Animations on" : "Animations off"}
          onClick={(e) => {
            playClick(e);
            setAnimationsEnabled(!animOn);
          }}
          className={`hidden md:grid h-7 w-7 shrink-0 place-items-center rounded-full ${animOn ? "text-accent" : "text-muted-foreground hover:text-foreground"}`}
        >
          <Sparkles className="h-3.5 w-3.5" />
        </button>
        <button
          aria-label={ambient ? "Stop ambient music" : "Play ambient music"}
          title={ambient ? "Ambient off" : "Ambient on"}
          onClick={(e) => {
            playClick(e);
            toggleAmbient();
          }}
          className={`hidden md:grid h-7 w-7 shrink-0 place-items-center rounded-full ${ambient ? "text-accent" : "text-muted-foreground hover:text-foreground"}`}
        >
          <Music className="h-3.5 w-3.5" />
        </button>
        {user ? (
          <>
            <Link
              to="/profile"
              aria-label="Profile"
              title={profile?.display_name ?? "Profile"}
              onClick={(e) => playClick(e)}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground"
            >
              <User className="h-3.5 w-3.5" />
            </Link>
            <button
              aria-label="Sign out"
              onClick={(e) => {
                playClick(e);
                void signOut();
              }}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <Link
            to="/auth"
            onClick={(e) => playClick(e)}
            className="shrink-0 whitespace-nowrap rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground"
          >
            Sign in
          </Link>
        )}
      </div>
      <div className="h-0.5 w-40 overflow-hidden rounded-full bg-border" aria-hidden>
        <div
          className="h-full w-full origin-left rounded-full bg-accent transition-transform duration-500"
          style={{ transform: `scaleX(${Math.max(progress, 6)}%)` }}
        />
      </div>
    </motion.nav>
  );
}
