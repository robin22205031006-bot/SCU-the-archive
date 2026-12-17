import { useEffect, useState, useSyncExternalStore } from "react";
import {
  LAYOUT_EVENT,
  LAYOUT_KEY,
  isPhoneFrame,
  readLayoutMode,
  shouldUsePhoneFrame,
  type LayoutMode,
} from "@/lib/layout-mode";

function subscribe(notify: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === LAYOUT_KEY || e.key === null) notify();
  };
  window.addEventListener(LAYOUT_EVENT, notify);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(LAYOUT_EVENT, notify);
    window.removeEventListener("storage", onStorage);
  };
}

/** The device-local layout choice (Auto / PC / Phone), live across tabs and the phone frame. */
export function useLayoutMode(): LayoutMode {
  return useSyncExternalStore(subscribe, readLayoutMode, () => "auto" as LayoutMode);
}

/** True when this window should show the app inside the phone column (Phone mode, wide screen). */
export function usePhoneFrame(mode: LayoutMode): boolean {
  const [width, setWidth] = useState(() => (typeof window === "undefined" ? 0 : window.innerWidth));
  useEffect(() => {
    const on = () => setWidth(window.innerWidth);
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return shouldUsePhoneFrame(mode, width, isPhoneFrame());
}
