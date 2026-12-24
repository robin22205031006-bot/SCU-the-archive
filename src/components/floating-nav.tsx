import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Archive,
  BookMarked,
  BookOpen,
  Bot,
  Castle,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Clock,
  Compass,
  FileLock,
  Flame,
  Swords,
  Home,
  Map,
  MessagesSquare,
  Network,
  Palette,
  Shield,
  Sparkles,
  User,
  Users,
  WandSparkles,
} from "lucide-react";
import { TABS, STAFF_TAB } from "@/lib/nav";
import { useNavMode } from "@/lib/nav-mode";
import { useIsStaff, useSession } from "@/hooks/use-admin";
import { useOptionalAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Dialog, DialogPortal, DialogTrigger, DialogTitle } from "@/components/ui/dialog";
import { ThemeDrawer } from "./theme-drawer-lazy";
import { UiStylePicker } from "./ui-style-picker";
import { HeaderUiModeSelect } from "./header-ui-mode-select";
import { useNavHidden } from "@/lib/nav-visibility";
import { useAnimationsEnabled } from "@/lib/animations";
import { useVisualMode } from "@/hooks/use-ui-mode";
import { useOptionalUIState } from "@/context/UIStateContext";
import { useUIFeedback } from "@/hooks/use-ui-feedback";
import { NexusNavGlyph } from "./nexus-nav-glyph";
export { navMode, setNavMode, hudNavEnabled, setHudNav, type NavMode } from "@/lib/nav-mode";

const icons = {
  home: Home,
  chars: Users,
  abilities: WandSparkles,
  fx: Flame,
  action: Swords,
  archive: Archive,
  book: BookOpen,
  map: Map,
  fandom: MessagesSquare,
  ai: Bot,
  vault: FileLock,
  admin: Sparkles,
  series: BookMarked,
  orgs: Shield,
  time: Clock,
  graph: Network,
  clans: Castle,
  profile: User,
  theme: Palette,
};
const extraTabs = [
  { to: "/atlas", label: "World Atlas", icon: "map" },
  { to: "/series", label: "Series", icon: "series" },
  { to: "/orgs", label: "Organizations", icon: "orgs" },
  { to: "/timeline", label: "Timeline", icon: "time" },
  { to: "/graph", label: "Graph", icon: "graph" },
  { to: "/clans", label: "Clans", icon: "clans" },
  { to: "/compare", label: "Compare", icon: "action" },
  { to: "/silk", label: "Silk Studio", icon: "admin" },
] as const;

/** A viewport-bound arc: five visible entries, with scroll/swipe access to every page. */
export function FloatingNav() {
  const mode = useNavMode();
  const { pathname } = useLocation();
  const auth = useOptionalAuth();
  const { data: queryUser } = useSession();
  const user = auth?.user ?? queryUser ?? null;
  const staff = useIsStaff();
  const hidden = useNavHidden();
  const deviceReduced = useReducedMotion();
  const animations = useAnimationsEnabled();
  const style = useVisualMode();
  const reduce = deviceReduced || !animations || style === "minimal";
  const uiState = useOptionalUIState();
  const { triggerNavigation: playSnap, triggerClick: playClick } = useUIFeedback();
  const [localOpen, setLocalOpen] = useState(false);
  const setUiNavOpen = uiState?.setNavOpen;
  const setUiActiveNav = uiState?.setActiveNav;
  const open = uiState ? uiState.navOpen : localOpen;
  const setOpen = useCallback(
    (next: boolean) => {
      if (setUiNavOpen) {
        setUiNavOpen(next);
      } else {
        setLocalOpen((prev) => (prev === next ? prev : next));
      }
    },
    [setUiNavOpen],
  );
  const [themeOpen, setThemeOpen] = useState(false);
  const [start, setStart] = useState(0);
  const touch = useRef<number | null>(null);
  const wheelAt = useRef(0);
  const { data: visibility } = useQuery({
    queryKey: ["app-settings", "nav_visibility"],
    staleTime: 1000 * 60 * 15,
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
  const items = useMemo(
    () =>
      [
        ...TABS,
        ...extraTabs,
        ...(staff ? [STAFF_TAB] : []),
        user
          ? { to: "/profile", label: "Profile", icon: "profile" }
          : { to: "/auth", label: "Sign in", icon: "profile" },
        { to: "#theme", label: "Theme", icon: "theme" },
      ].filter((t) => visibility?.[t.to] ?? true),
    [staff, user, visibility],
  );
  const max = Math.max(0, items.length - 5);
  const first = Math.min(start, max);
  const activeIndex = items.findIndex((t) => t.to === pathname);
  const slide = (delta: number) => {
    setStart((v) => {
      const next = Math.max(0, Math.min(max, v + delta));
      if (next !== v) playClick();
      return next;
    });
  };
  useEffect(() => {
    setUiActiveNav?.(pathname);
    setOpen(false);
  }, [pathname, setUiActiveNav, setOpen]);
  useEffect(() => {
    if (activeIndex >= 0) {
      setStart((prev) => {
        const next = Math.max(0, Math.min(max, activeIndex - 2));
        return prev === next ? prev : next;
      });
    }
  }, [activeIndex, max]);
  useEffect(() => {
    if (mode !== "hud" || hidden) setOpen(false);
  }, [mode, hidden, setOpen]);
  if (mode !== "hud" || pathname === "/auth" || pathname === "/install") return null;
  const expanded = open && !hidden;
  return (
    <>
      {!hidden && style !== "manga" && (
        <div className="fixed right-4 top-4 z-40">
          <HeaderUiModeSelect variant={style === "nexus" ? "nexus" : "default"} />
        </div>
      )}
      <Dialog
        open={expanded}
        onOpenChange={(next) => {
          playSnap();
          setOpen(next);
        }}
      >
        <DialogTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="hud-toggle fixed z-40 h-11 w-11 touch-manipulation"
            aria-label="Expand HUD"
            title="Open navigation"
          >
            <Compass />
          </Button>
        </DialogTrigger>
        <AnimatePresence>
          {expanded && (
            <DialogPortal forceMount>
              <DialogPrimitive.Overlay asChild forceMount>
                <motion.div
                  className="hud-backdrop fixed inset-0 z-50"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.18 }}
                />
              </DialogPrimitive.Overlay>
              <DialogPrimitive.Content asChild forceMount aria-describedby={undefined}>
                <motion.div
                  data-no-swipe
                  data-hud-style={style}
                  className="hud-navigation fixed left-0 top-1/2 z-50 -translate-y-1/2"
                  initial={{ opacity: 0, x: reduce ? 0 : -80 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: reduce ? 0 : -80 }}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : style === "nexus"
                        ? { type: "spring", stiffness: 320, damping: 32 }
                        : { duration: 0.18 }
                  }
                  onWheel={(e) => {
                    if (Date.now() - wheelAt.current < 180 || Math.abs(e.deltaY) < 4) return;
                    wheelAt.current = Date.now();
                    slide(e.deltaY > 0 ? 1 : -1);
                  }}
                  onTouchStart={(e) => {
                    touch.current = e.touches[0]?.clientY ?? null;
                  }}
                  onTouchEnd={(e) => {
                    const end = e.changedTouches[0]?.clientY;
                    if (
                      touch.current !== null &&
                      end !== undefined &&
                      Math.abs(end - touch.current) > 35
                    )
                      slide(end < touch.current ? 1 : -1);
                    touch.current = null;
                  }}
                >
                  <DialogTitle className="sr-only">HUD navigation</DialogTitle>
                  <nav aria-label="HUD tabs" className="hud-arc-panel">
                    <div className="hud-arc-track" aria-hidden="true" />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="hud-scroll hud-scroll-up h-10 w-10 touch-manipulation"
                      aria-label="Previous HUD tabs"
                      disabled={first === 0}
                      onClick={() => slide(-1)}
                      title="Previous tabs"
                    >
                      <ChevronUp />
                    </Button>
                    <div className="hud-arc-items">
                      <AnimatePresence mode="sync" initial={false}>
                        {items.slice(first, first + 5).map((item, slot) => {
                          const Icon = icons[item.icon as keyof typeof icons] ?? Compass;
                          const active = item.to === pathname;
                          return (
                            <motion.div
                              key={item.to}
                              className={`hud-entry hud-slot-${slot}`}
                              initial={{ opacity: 0, y: reduce ? 0 : 12 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: reduce ? 0 : -12 }}
                              transition={{ duration: reduce ? 0 : 0.18 }}
                            >
                              <Button
                                asChild={item.to !== "#theme"}
                                variant="ghost"
                                className={`hud-tab ${active ? "hud-tab-active" : ""}`}
                                {...(item.to === "#theme"
                                  ? {
                                      onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
                                        playClick(e);
                                        setOpen(false);
                                        setThemeOpen(true);
                                      },
                                      "aria-label": "Theme",
                                    }
                                  : {})}
                              >
                                {item.to === "#theme" ? (
                                  <>
                                    <span className="hud-node">
                                      {style === "nexus" ? (
                                        <NexusNavGlyph to="#theme" className="h-6 w-6" />
                                      ) : (
                                        <Icon />
                                      )}
                                    </span>
                                    <span className="hud-label">Theme</span>
                                  </>
                                ) : (
                                  <Link
                                    to={item.to}
                                    preload="intent"
                                    onClick={(e) => {
                                      playSnap(e);
                                      setOpen(false);
                                    }}
                                    aria-current={active ? "page" : undefined}
                                  >
                                    <span className="hud-node">
                                      {style === "nexus" ? (
                                        <NexusNavGlyph to={item.to} className="h-6 w-6" />
                                      ) : (
                                        <Icon />
                                      )}
                                    </span>
                                    <span className="hud-label">{item.label}</span>
                                  </Link>
                                )}
                              </Button>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="hud-scroll hud-scroll-down h-10 w-10 touch-manipulation"
                      aria-label="Next HUD tabs"
                      disabled={first === max}
                      onClick={() => slide(1)}
                      title="Next tabs"
                    >
                      <ChevronDown />
                    </Button>
                    <div className="hud-counter" aria-hidden="true">
                      {String(first + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
                    </div>
                    <div className="mt-2 border-t border-border/50 pt-2">
                      <UiStylePicker />
                    </div>
                  </nav>
                  <Button
                    variant="outline"
                    size="icon"
                    className="hud-toggle h-11 w-11 touch-manipulation"
                    aria-label="Collapse HUD"
                    onClick={() => setOpen(false)}
                    title="Close navigation"
                  >
                    <ChevronLeft />
                  </Button>
                </motion.div>
              </DialogPrimitive.Content>
            </DialogPortal>
          )}
        </AnimatePresence>
      </Dialog>
      {themeOpen && <ThemeDrawer open={themeOpen} onOpenChange={setThemeOpen} />}
    </>
  );
}
