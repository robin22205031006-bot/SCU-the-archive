import * as React from "react";

/**
 * Radix returns focus to its own Trigger on close; dialogs and sheets opened from state (palette,
 * Appearance drawer from a header button, Ctrl+K) have none, so focus fell to <body>. This
 * remembers what had focus when the panel opened and restores it on close when Radix has no
 * trigger to go back to. Caller handlers run first and can still preventDefault.
 */
export function useReturnFocus(
  onOpenAutoFocus?: (e: Event) => void,
  onCloseAutoFocus?: (e: Event) => void,
) {
  const opener = React.useRef<HTMLElement | null>(null);
  return {
    onOpenAutoFocus: (e: Event) => {
      const a = document.activeElement;
      opener.current = a instanceof HTMLElement && a !== document.body ? a : null;
      onOpenAutoFocus?.(e);
    },
    onCloseAutoFocus: (e: Event) => {
      onCloseAutoFocus?.(e);
      if (e.defaultPrevented) return;
      const el = opener.current;
      opener.current = null;
      if (!el || !el.isConnected) return;
      e.preventDefault();
      el.focus({ preventScroll: true });
    },
  };
}
