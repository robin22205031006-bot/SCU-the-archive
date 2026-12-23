import { lazy, Suspense, useState } from "react";
import { Palette } from "lucide-react";

// The Appearance drawer (themes, wallpapers, presentation editor) is large and only needed once
// the reader opens it, so the always-visible trigger is drawn here and the drawer loads on demand.
const ThemeDrawerImpl = lazy(() =>
  import("@/components/theme-drawer").then((m) => ({ default: m.ThemeDrawer })),
);

/** Warm the drawer chunk on hover/focus so the first open feels instant. */
function preload() {
  void import("@/components/theme-drawer");
}

export function ThemeDrawer({
  open,
  onOpenChange,
  triggerClassName = "",
  hideTrigger,
}: {
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
  triggerClassName?: string;
  hideTrigger?: boolean;
} = {}) {
  const [localOpen, setLocalOpen] = useState(false);
  const controlled = open !== undefined;
  const shouldHideTrigger = hideTrigger ?? controlled;
  const isOpen = controlled ? open : localOpen;
  const setOpen = (o: boolean) => {
    if (!controlled) setLocalOpen(o);
    onOpenChange?.(o);
  };
  // Stays mounted after the first open so the close animation still plays.
  const [mounted, setMounted] = useState(false);
  if (isOpen && !mounted) setMounted(true);
  return (
    <>
      {!shouldHideTrigger && (
        <button
          type="button"
          aria-label="Appearance"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          onClick={() => setOpen(true)}
          onPointerEnter={preload}
          onFocus={preload}
          className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-accent hover:glow-ring ${triggerClassName}`}
        >
          <Palette className="h-3.5 w-3.5" />
        </button>
      )}
      {mounted && (
        <Suspense fallback={null}>
          <ThemeDrawerImpl hideTrigger open={isOpen} onOpenChange={setOpen} />
        </Suspense>
      )}
    </>
  );
}
