import { lazy, Suspense, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { useUIFeedback } from "@/hooks/use-ui-feedback";

export const OPEN_SEARCH_EVENT = "scu:open-search";

// The palette (cmdk, search index, archive cards) loads on first open, so the shortcuts and
// trigger stay in the shell without shipping the palette in the entry bundle.
const loadPalette = () => import("@/components/universal-search-palette");
const UniversalSearchPalette = lazy(() =>
  loadPalette().then((m) => ({ default: m.UniversalSearchPalette })),
);

/** Command palette: Ctrl/Cmd+K or "/" anywhere (not while typing), or the OPEN_SEARCH_EVENT. */
export function UniversalSearch({ showTrigger = true }: { showTrigger?: boolean } = {}) {
  const [open, setOpen] = useState(false);
  // Stays mounted after the first open so closing still animates and reopening is instant.
  const [mounted, setMounted] = useState(false);
  if (open && !mounted) setMounted(true);
  const { triggerNavigation: playSnap } = useUIFeedback();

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

  return (
    <>
      {showTrigger && (
        <button
          onClick={(e) => {
            playSnap(e);
            setOpen(true);
          }}
          onPointerEnter={() => void loadPalette()}
          onFocus={() => void loadPalette()}
          aria-label="Search the universe (Ctrl+K or /)"
          title="Search (Ctrl+K or /)"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground"
        >
          <Search className="h-3.5 w-3.5" />
        </button>
      )}
      {mounted && (
        <Suspense fallback={null}>
          <UniversalSearchPalette open={open} setOpen={setOpen} />
        </Suspense>
      )}
    </>
  );
}
