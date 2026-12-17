import { useEffect, useRef } from "react";
import { useRouter } from "@tanstack/react-router";
import { useLayoutMode } from "@/hooks/use-layout-mode";
import {
  PHONE_FRAME_NAME,
  PHONE_FRAME_WIDTH,
  applyLayoutMode,
  isPhoneFrame,
  setLayoutMode,
} from "@/lib/layout-mode";

/**
 * Phone mode on a wide screen: the whole app runs in a centred phone-width frame (same origin,
 * same session and storage), so every style's own breakpoints see a phone viewport. The app
 * inside mirrors its address and title up here (LayoutModeEffects), and a layout change made
 * inside reaches this page through the storage event.
 */
export function PhoneLayoutFrame() {
  const src = useRef(
    typeof window === "undefined"
      ? "/"
      : window.location.pathname + window.location.search + window.location.hash,
  );
  useEffect(() => {
    applyLayoutMode("phone");
  }, []);
  return (
    <div className="scu-phone-stage" data-testid="phone-layout-frame">
      <iframe
        name={PHONE_FRAME_NAME}
        title="SCU Archive in phone layout"
        src={src.current}
        className="scu-phone-frame"
        style={{ width: `${PHONE_FRAME_WIDTH}px` }}
      />
      <div className="scu-phone-exit" role="group" aria-label="Layout">
        <span aria-hidden="true">Phone layout</span>
        <button type="button" onClick={() => setLayoutMode("auto")}>
          Use Auto layout
        </button>
        <button type="button" onClick={() => setLayoutMode("pc")}>
          Use PC layout
        </button>
      </div>
    </div>
  );
}

/** Keeps html[data-layout] and the viewport meta in step, and mirrors the phone frame's URL up. */
export function LayoutModeEffects() {
  const mode = useLayoutMode();
  const router = useRouter();
  useEffect(() => {
    applyLayoutMode(mode);
  }, [mode]);
  useEffect(() => {
    if (!isPhoneFrame()) return;
    const mirror = () => {
      try {
        const top = window.parent;
        if (!top || top === window) return;
        const here = window.location.pathname + window.location.search + window.location.hash;
        const there = top.location.pathname + top.location.search + top.location.hash;
        if (here !== there) top.history.replaceState(top.history.state, "", here);
        if (document.title) top.document.title = document.title;
      } catch {
        /* parent not reachable */
      }
    };
    mirror();
    const off = router.subscribe("onResolved", () => window.setTimeout(mirror, 0));
    return () => off();
  }, [router]);
  return null;
}
