import { useEffect, useState, useSyncExternalStore } from "react";
import {
  LAYOUT_EVENT,
  LAYOUT_KEY,
  isPhoneFrame,
  readLayoutMode,
  readScreen,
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
  const [state, setState] = useState<{
    width: number;
    inFrame: boolean;
    screen: ReturnType<typeof readScreen>;
  }>({ width: 0, inFrame: false, screen: null });
  useEffect(() => {
    const on = () =>
      setState({
        width: window.innerWidth,
        inFrame: isPhoneFrame(),
        screen: readScreen(window),
      });
    on();
    window.addEventListener("resize", on);
    window.addEventListener("orientationchange", on);
    window.addEventListener(LAYOUT_EVENT, on);
    return () => {
      window.removeEventListener("resize", on);
      window.removeEventListener("orientationchange", on);
      window.removeEventListener(LAYOUT_EVENT, on);
    };
  }, []);
  return shouldUsePhoneFrame(mode, state.width, state.inFrame, state.screen);
}
