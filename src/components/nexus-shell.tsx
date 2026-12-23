import { useNexusTilt } from "@/hooks/use-nexus-tilt";
import { LayoutModePicker, LayoutModeSelect } from "@/components/layout-mode-select";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { useNexusMotion } from "@/hooks/use-nexus-motion";
import { useEscapeClose } from "@/hooks/use-escape-close";
import { BatteryLow, Compass, LogIn, Palette, Search, Sparkles, User, X } from "lucide-react";
import { OPEN_SEARCH_EVENT } from "@/components/universal-search";
import { useLightweightMode } from "@/lib/lightweight-mode";
import { useIsStaff } from "@/hooks/use-admin";
import { useOptionalAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { TABS, STAFF_TAB } from "@/lib/nav";
import { useAnimationsEnabled, setAnimationsEnabled } from "@/lib/animations";
import { Button } from "@/components/ui/button";
import { ThemeDrawer } from "@/components/theme-drawer-lazy";
import { HeaderThemeSelect } from "@/components/header-theme-select";
import { HeaderUiModeSelect } from "@/components/header-ui-mode-select";
import { UiStylePicker } from "@/components/ui-style-picker";
import { NexusSectionRail } from "@/components/nexus-section-rail";
import { NexusFxLayer } from "@/components/lazy-three";
import { useNexusTheme, useNexus3dFxEnabled } from "@/hooks/use-nexus-theme";
import { NexusNavGlyph } from "@/components/nexus-nav-glyph";
import { useNavMode } from "@/lib/nav-mode";
import { useNexusSymbolSettings } from "@/hooks/use-nexus-symbol-settings";
import { useUIFeedback } from "@/hooks/use-ui-feedback";

const APP_SETTINGS_STALE_MS = 1000 * 60 * 15;

export function NexusChrome() {
  const { pathname } = useLocation();
  const hud = useNavMode() === "hud";
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const isStaff = useIsStaff();
  const enabled = useAnimationsEnabled();
  const [lightweight, setLightweight] = useLightweightMode();
  const moving = useNexusMotion();
  const nexusTheme = useNexusTheme();
  const fx3dEnabled = useNexus3dFxEnabled();
  const anime = useNexusSymbolSettings().anime ?? false;
  const { triggerNavigation: playSnap, triggerClick: playClick } = useUIFeedback({ mode: "nexus" });
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  useEscapeClose(open, () => setOpen(false), menuButtonRef);
  const [themeOpen, setThemeOpen] = useState(false);
  const { data: visibility } = useQuery({
    queryKey: ["app-settings", "nav_visibility"],
    staleTime: APP_SETTINGS_STALE_MS,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", "nav_visibility")
        .maybeSingle();
      if (error) throw error;
      return (data?.value ?? {}) as Record<string, boolean>;
    },
  });
  useEffect(() => {
    document.documentElement.dataset["nexusMotion"] = moving ? "on" : "off";
    document.documentElement.dataset["nexusTheme"] = nexusTheme;
    document.documentElement.dataset["nexusAnime"] = anime ? "on" : "off";
    document.documentElement.dataset["nexus3dFx"] = fx3dEnabled ? "on" : "off";
    return () => {
      delete document.documentElement.dataset["nexusMotion"];
      delete document.documentElement.dataset["nexusTheme"];
      delete document.documentElement.dataset["nexusAnime"];
      delete document.documentElement.dataset["nexus3dFx"];
    };
  }, [moving, nexusTheme, anime, fx3dEnabled]);
  useEffect(() => setOpen(false), [pathname]);
  const tabs = [
    ...TABS,
    { to: "/series", label: "Series", icon: "series" },
    { to: "/orgs", label: "Organizations", icon: "orgs" },
    { to: "/timeline", label: "Timeline", icon: "time" },
    { to: "/graph", label: "Graph", icon: "graph" },
    { to: "/clans", label: "Clans", icon: "clans" },
    ...(isStaff ? [STAFF_TAB] : []),
  ].filter((t) => visibility?.[t.to] ?? true);

  return (
    <>
      <NexusFxLayer>{null}</NexusFxLayer>
      {!hud && (
        <header
          className={`nexus-command scu-hdr fixed z-40 flex min-w-0 items-center gap-1 rounded-2xl border border-cyan-400/35 bg-slate-950/92 px-2 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.5)] backdrop-blur-md sm:gap-2 sm:p-2.5 ${pathname === "/character" ? "bottom-3 right-3 max-w-[calc(100vw-1.5rem)] sm:bottom-4 sm:right-4 sm:max-w-[calc(100vw-2rem)]" : "left-3 right-3 top-3 sm:left-4 sm:right-4 sm:top-4"}`}
        >
          {pathname !== "/character" && (
            <Link
              to="/"
              onClick={(e) => playClick(e)}
              aria-label="SCU Nexus home"
              className="mr-auto hidden shrink-0 items-center gap-2 font-mono text-xs tracking-widest text-cyan-300 transition-colors hover:text-amber-300 sm:flex"
            >
              <Compass
                className={`h-5 w-5 shrink-0 ${moving ? "animate-[spin_25s_linear_infinite]" : ""}`}
              />
              <span className="truncate">SCU / NEXUS</span>
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]"
              />
            </Link>
          )}
          <Button
            variant="ghost"
            size="icon"
            ref={menuButtonRef}
            aria-label="Nexus navigation"
            aria-expanded={open}
            onClick={(e) => {
              playSnap(e);
              setOpen((v) => !v);
            }}
            title="Navigation"
            className="mr-auto shrink-0 transition-colors hover:bg-nexus-glow/20 hover:text-nexus-fg sm:mr-0"
          >
            {open ? <X /> : <Compass />}
          </Button>
          <HeaderUiModeSelect variant="nexus" />
          {/* Below 400px the layout select lives in the Nexus menu; below sm the visual theme
              select lives in the Appearance drawer (palette). */}
          <LayoutModeSelect variant="nexus" className="shrink-0 max-[400px]:hidden" />
          <HeaderThemeSelect variant="nexus" className="hidden shrink-0 sm:inline-flex" />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Theme"
            title="Theme"
            onClick={(e) => {
              playClick(e);
              setThemeOpen(true);
            }}
            className="shrink-0 transition-colors hover:bg-nexus-glow/20 hover:text-nexus-fg"
          >
            <Palette />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Search archive"
            title="Search"
            onClick={(e) => {
              playClick(e);
              window.dispatchEvent(new CustomEvent(OPEN_SEARCH_EVENT));
            }}
            className="h-9 shrink-0 gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-2.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20 hover:text-white"
          >
            <Search className="h-4 w-4" />
            <span className="hidden min-[460px]:inline">Search</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={lightweight ? "Turn off battery saver" : "Turn on battery saver"}
            aria-pressed={lightweight}
            title={lightweight ? "Battery saver: On" : "Battery saver: Off"}
            onClick={(e) => {
              playClick(e);
              setLightweight(!lightweight);
            }}
            className={`shrink-0 transition-colors hover:bg-nexus-glow/20 hover:text-nexus-fg ${lightweight ? "border border-emerald-400/50 bg-emerald-500/15 text-emerald-300" : ""}`}
          >
            <BatteryLow className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={enabled ? "Pause animations" : "Enable animations"}
            aria-pressed={enabled}
            title="Animations"
            onClick={(e) => {
              playClick(e);
              setAnimationsEnabled(!enabled);
            }}
            className="hidden sm:inline-flex hover:bg-nexus-glow/20 hover:text-nexus-fg transition-colors"
          >
            <Sparkles className={enabled ? "text-nexus-glow" : ""} />
          </Button>
          {user ? (
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="hover:bg-nexus-glow/20 hover:text-nexus-fg transition-colors"
            >
              <Link
                to="/profile"
                aria-label="Profile"
                title="Profile"
                onClick={(e) => playClick(e)}
              >
                <User />
              </Link>
            </Button>
          ) : (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="shrink-0 border-cyan-400/45 bg-cyan-500/10 px-2 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20 hover:text-white sm:px-3"
            >
              <Link to="/auth" aria-label="Sign in" title="Sign in" onClick={(e) => playClick(e)}>
                <LogIn className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign in</span>
              </Link>
            </Button>
          )}
        </header>
      )}
      <AnimatePresence>
        {open && !hud && (
          <motion.nav
            aria-label="Nexus pages"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: moving ? 0.16 : 0, ease: [0.16, 1, 0.3, 1] }}
            className={`fixed inset-x-3 z-50 max-h-[72dvh] overflow-y-auto overscroll-contain rounded-2xl border border-cyan-400/40 bg-slate-950/96 p-3.5 shadow-[0_16px_40px_rgba(0,0,0,0.72)] will-change-transform sm:inset-x-4 sm:p-4 ${pathname === "/character" ? "bottom-[4.5rem] sm:bottom-20" : "top-[4.25rem] sm:top-20"}`}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-cyan-400/20 pb-3">
              <span className="font-mono text-[10px] uppercase tracking-widest text-cyan-300/80">
                Interface UI
              </span>
              <UiStylePicker />
            </div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-cyan-400/20 pb-3">
              <span className="font-mono text-[10px] uppercase tracking-widest text-cyan-300/80">
                Layout
              </span>
              <LayoutModePicker />
            </div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-cyan-400/20 pb-3">
              <div className="flex flex-col">
                <span className="font-mono text-[10px] uppercase tracking-widest text-cyan-300/80">
                  Battery saver
                </span>
                <span className="text-[11px] text-slate-400">
                  Pauses background shaders, blur &amp; motion on this device.
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-pressed={lightweight}
                onClick={(e) => {
                  playClick(e);
                  setLightweight(!lightweight);
                }}
                className={
                  lightweight
                    ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                    : "border-cyan-400/35 bg-slate-900 text-slate-200 hover:bg-slate-800"
                }
              >
                <BatteryLow className="mr-1.5 h-3.5 w-3.5" />
                {lightweight ? "On" : "Off"}
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {tabs.map((t) => (
                <Button
                  key={t.to}
                  asChild
                  variant="ghost"
                  className="nexus-nav-link group h-20 w-full justify-start whitespace-normal rounded-xl border border-cyan-400/25 bg-slate-900/85 p-3 text-left transition-colors hover:border-amber-400/70 hover:bg-slate-900"
                >
                  <Link
                    to={t.to}
                    onClick={(e) => playSnap(e)}
                    aria-current={pathname === t.to ? "page" : undefined}
                  >
                    <NexusNavGlyph
                      to={t.to}
                      className="h-9 w-9 transition-transform group-hover:scale-110"
                    />
                    <span className="font-medium text-foreground transition-colors group-hover:text-cyan-300">
                      {t.label}
                    </span>
                  </Link>
                </Button>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
      <ThemeDrawer open={themeOpen} onOpenChange={setThemeOpen} />
    </>
  );
}

export function NexusShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const moving = useNexusMotion();
  const tiltRoot = useRef<HTMLDivElement>(null);
  useNexusTilt(tiltRoot, moving);
  return (
    <MotionConfig
      reducedMotion={moving ? "user" : "always"}
      transition={{ duration: moving ? 0.55 : 0 }}
    >
      <div ref={tiltRoot} className="nexus-shell relative min-h-dvh">
        <NexusChrome />
        <div data-nexus-page={pathname.slice(1) || "home"} className="nexus-page relative z-[1]">
          {["/admin", "/profile", "/reader", "/ingest", "/ai"].includes(pathname) ? (
            <NexusSectionRail>{children}</NexusSectionRail>
          ) : (
            children
          )}
        </div>
      </div>
    </MotionConfig>
  );
}
