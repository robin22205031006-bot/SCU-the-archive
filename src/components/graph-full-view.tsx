import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Maximize2, Minimize2 } from "lucide-react";
import { useIsManga, useIsMinimal } from "@/hooks/use-ui-mode";

export interface GraphFullViewProps {
  title: string;
  subtitle?: string | undefined;
  triggerLabel?: string | undefined;
  className?: string | undefined;
  /** Optional extra controls rendered in the full-view header bar (filters, zoom, etc.). */
  headerExtra?: ReactNode;
  /** Children rendered normally, or as a function receiving `{ isFull }` so SVG/chart sizing can expand in Full View. */
  children: ReactNode | ((ctx: { isFull: boolean; close: () => void }) => ReactNode);
  /** Controlled open state (optional). */
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
}

/** Shared Full View trigger button matching the active UI style (Classic / Nexus / Manga / Minimal). */
export function GraphFullViewButton({
  onClick,
  label = "Full view",
  isFull = false,
  className = "",
}: {
  onClick: () => void;
  label?: string | undefined;
  isFull?: boolean | undefined;
  className?: string | undefined;
}) {
  const isManga = useIsManga();
  const isMinimal = useIsMinimal();
  const Icon = isFull ? Minimize2 : Maximize2;
  const styleCls = isManga
    ? "border-2 border-foreground bg-card px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-foreground hover:bg-foreground hover:text-background"
    : isMinimal
      ? "rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-secondary"
      : "rounded-full border border-border/80 bg-secondary/80 px-3 py-1 text-xs font-medium text-foreground backdrop-blur hover:border-accent hover:bg-secondary";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isFull ? `Close ${label}` : `Open ${label}`}
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap ${
        isMinimal ? "" : "transition-colors"
      } ${styleCls} ${className}`.trim()}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{isFull ? "Close" : label}</span>
    </button>
  );
}

/**
 * Reusable full-screen graph/chart viewer for all UI styles (Classic, Nexus, Manga, Minimal).
 * Supports Escape to close, scroll-lock, portal rendering above sticky navs, and zero motion in Minimal.
 */
export function GraphFullViewModal({
  open,
  onClose,
  title,
  subtitle,
  headerExtra,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string | undefined;
  headerExtra?: ReactNode;
  children: ReactNode;
}) {
  const isManga = useIsManga();
  const isMinimal = useIsMinimal();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-no-swipe
      className={`fixed inset-0 z-[100] flex flex-col p-2.5 sm:p-4 ${
        isManga
          ? "bg-background"
          : isMinimal
            ? "bg-background"
            : "bg-background/95 backdrop-blur-md"
      }`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-2 pb-2.5 ${
          isManga ? "border-b-[3px] border-foreground" : "border-b border-border"
        }`}
      >
        <div className="min-w-0">
          <h2
            className={`truncate ${
              isManga
                ? "font-mono text-base font-black uppercase tracking-wider"
                : "font-display text-xl sm:text-2xl"
            }`}
          >
            {title}
          </h2>
          {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {headerExtra}
          <GraphFullViewButton onClick={onClose} isFull label={title} />
        </div>
      </div>
      <div className="mt-2.5 flex min-h-0 flex-1 flex-col overflow-auto">{children}</div>
    </div>,
    document.body,
  );
}

/** Convenience wrapper with built-in open state + inline trigger button. */
export function useGraphFullView(initial = false) {
  const [isFull, setIsFull] = useState(initial);
  return {
    isFull,
    openFull: () => setIsFull(true),
    closeFull: () => setIsFull(false),
    toggleFull: () => setIsFull((v) => !v),
  };
}
