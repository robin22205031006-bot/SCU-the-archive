import { useEffect, type RefObject } from "react";

/**
 * Non-modal disclosure panels (Nexus menu, Manga chapter index): Escape closes the open panel
 * and puts focus back on its toggle, like the Radix dialogs elsewhere. Ignored while a dialog
 * or another handler has already taken the key.
 */
export function useEscapeClose(
  open: boolean,
  close: () => void,
  triggerRef: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (document.querySelector("[role=dialog][data-state=open]")) return;
      close();
      triggerRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close, triggerRef]);
}
