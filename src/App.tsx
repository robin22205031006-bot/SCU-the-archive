import { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { LoreExplorer } from "@/components/LoreExplorer";
import { ArchivistChat } from "@/components/ArchivistChat";
import { NexusNavigation, type NexusNavLink } from "@/components/NexusNavigation";
import {
  UIStateProvider,
  applyHtmlUIStateAttributes,
  useUIState,
  type UIMode,
} from "@/context/UIStateContext";
import { applyUiModeCss } from "@/hooks/use-ui-mode";
import { useAppMotion } from "@/hooks/use-app-motion";
import { usePreloadUIFeedback, useUIFeedback } from "@/hooks/use-ui-feedback";
import { MangaSfxLayer } from "@/components/manga-sfx";
import { HeaderThemeSelect } from "@/components/header-theme-select";
import { triggerTierSwitchHitstop } from "@/lib/tier-hitstop";

const APP_NAV_LINKS: readonly NexusNavLink[] = [
  { to: "/archive", label: "Lore Explorer", icon: "archive" },
  { to: "/ai", label: "Archivist AI", icon: "ai" },
];

const VIEW_TABS = [
  { id: "explorer", to: "/archive", label: "Lore Explorer" },
  { id: "chat", to: "/ai", label: "Archivist AI" },
] as const;

type AppViewId = (typeof VIEW_TABS)[number]["id"];

const VIEW_ORDER: Record<AppViewId, number> = {
  explorer: 0,
  chat: 1,
};

const TAB_TRANSITION_EASE = [0.22, 1, 0.36, 1] as const;

function AppContent() {
  const { mode, setMode, activeNav, setActiveNav, modes } = useUIState();
  const { triggerFeedback } = useUIFeedback({ mode });
  const { isMinimal, motionActive, spec } = useAppMotion();
  usePreloadUIFeedback();
  const activeView: AppViewId = activeNav === "/ai" ? "chat" : "explorer";
  const [direction, setDirection] = useState(1);

  const selectView = (nextNav: string) => {
    const nextView: AppViewId = nextNav === "/ai" ? "chat" : "explorer";
    if (nextView !== activeView) {
      setDirection(VIEW_ORDER[nextView] > VIEW_ORDER[activeView] ? 1 : -1);
    }
    setActiveNav(nextNav);
  };

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    applyUiModeCss(mode, true, root);
    applyHtmlUIStateAttributes(mode, root);
  }, [mode]);

  const viewVariants = motionActive
    ? {
        enter: (dir: number) => ({
          opacity: 0,
          x: dir > 0 ? 28 : -28,
          scale: 0.99,
        }),
        center: {
          opacity: 1,
          x: 0,
          scale: 1,
          transition: { duration: 0.28, ease: TAB_TRANSITION_EASE },
        },
        exit: (dir: number) => ({
          opacity: 0,
          x: dir > 0 ? -24 : 24,
          scale: 0.99,
          transition: { duration: 0.2, ease: TAB_TRANSITION_EASE },
        }),
      }
    : {
        enter: { opacity: 1, x: 0, scale: 1 },
        center: { opacity: 1, x: 0, scale: 1, transition: { duration: 0 } },
        exit: { opacity: 1, x: 0, scale: 1, transition: { duration: 0 } },
      };

  return (
    <MotionConfig
      reducedMotion={isMinimal || !motionActive ? "always" : "user"}
      transition={motionActive ? spec.transition : { duration: 0 }}
    >
      <div
        className="min-h-screen bg-background text-foreground flex flex-col"
        data-motion-state={motionActive ? "active" : isMinimal ? "minimal-off" : "paused"}
      >
        {mode === "manga" && <MangaSfxLayer />}
        {/* Navigation Header */}
        <header className="glass border-b border-border px-6 py-4 flex flex-wrap justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-lg font-bold tracking-widest text-primary">
              SCU - SENTINELS
            </h1>
            <span
              data-testid="active-ui-mode-badge"
              className="rounded-md border border-border px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground"
            >
              {mode}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex space-x-2" role="tablist" aria-label="Archive views">
              {VIEW_TABS.map((tab) => {
                const isActive = activeView === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={(e) => {
                      triggerFeedback("nav", mode, e);
                      selectView(tab.to);
                    }}
                    aria-current={isActive ? "page" : undefined}
                    className={`scu-tactile relative overflow-hidden px-4 py-2 rounded text-sm font-semibold transition-colors ${
                      isActive
                        ? "text-primary-foreground"
                        : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="app-view-active-pill"
                        aria-hidden="true"
                        className="absolute inset-0 rounded bg-primary"
                        transition={
                          motionActive
                            ? { type: "spring", stiffness: 420, damping: 34 }
                            : { duration: 0 }
                        }
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <HeaderThemeSelect />

            <div className="flex items-center gap-1" role="group" aria-label="Application UI Mode">
              {modes.map((opt) => {
                const selected = mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={(e) => {
                      const nextMode = opt.id as UIMode;
                      triggerFeedback("click", nextMode, e);
                      triggerTierSwitchHitstop(nextMode);
                      setMode(nextMode);
                    }}
                    aria-pressed={selected}
                    className={`scu-tactile rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                      selected
                        ? "border-primary bg-primary/15 text-foreground"
                        : "border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {/* Main View Area */}
        <main className="relative flex-1 overflow-x-clip overflow-y-hidden">
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={activeView}
              custom={direction}
              variants={viewVariants}
              initial="enter"
              animate="center"
              exit="exit"
              data-testid={`app-view-${activeView}`}
              className="h-full will-change-transform"
            >
              {activeView === "chat" ? <ArchivistChat /> : <LoreExplorer />}
            </motion.div>
          </AnimatePresence>
        </main>

        <NexusNavigation links={APP_NAV_LINKS} onNavigate={(link) => selectView(link.to)} />
      </div>
    </MotionConfig>
  );
}

export function App() {
  return (
    <UIStateProvider initialNav="/archive" applyAttributesToHtml={false}>
      <AppContent />
    </UIStateProvider>
  );
}

export default App;
