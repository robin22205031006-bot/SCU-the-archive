/**
 * Layout mode: device-local choice between the real viewport (Auto), the desktop layout (PC)
 * and the phone layout (Phone), whatever device the reader is on.
 *
 * - PC sets the viewport meta to a fixed desktop width, so a phone lays the page out at desktop
 *   ratio and the browser scales it (pinch to zoom). Desktop browsers ignore the meta.
 * - Phone on a wide screen renders the whole app inside a centred phone-width frame (same
 *   origin, same session), so every style's own breakpoints see a phone viewport. On a real
 *   phone (decided from the physical screen, never innerWidth) it behaves exactly like Auto.
 * - Every mode but PC restores the device-width viewport meta, so leaving PC re-fits the phone.
 * Applied as html[data-layout] at the shared shell; every style and the Codex frame read it.
 */
export type LayoutMode = "auto" | "pc" | "phone";

export const LAYOUT_KEY = "scu-layout-mode";
export const LAYOUT_EVENT = "scu:layout-mode";
/** CSS width a phone lays the page out at in PC mode. */
export const PC_VIEWPORT_WIDTH = 1280;
/** Width of the phone column on wide screens in Phone mode. */
export const PHONE_FRAME_WIDTH = 430;
/** The iframe name that marks the phone column (the app inside it never frames itself again). */
export const PHONE_FRAME_NAME = "scu-phone-frame";
export const DEFAULT_VIEWPORT = "width=device-width, initial-scale=1, viewport-fit=cover";

export const LAYOUT_MODES: ReadonlyArray<{ id: LayoutMode; label: string; desc: string }> = [
  { id: "auto", label: "Auto", desc: "Follow this screen" },
  { id: "pc", label: "PC", desc: "Desktop layout on any device" },
  { id: "phone", label: "Phone", desc: "Phone layout on any device" },
];

export function parseLayoutMode(value: unknown): LayoutMode {
  return value === "pc" || value === "phone" ? value : "auto";
}

/** This visit's choice, for browsers where storage is blocked. */
let memo: LayoutMode | null = null;

export function readLayoutMode(): LayoutMode {
  try {
    const v = localStorage.getItem(LAYOUT_KEY);
    return v === null && memo ? memo : parseLayoutMode(v);
  } catch {
    return memo ?? "auto";
  }
}

/** Viewport meta content for a mode. */
export function viewportContentFor(mode: LayoutMode): string {
  return mode === "pc" ? `width=${PC_VIEWPORT_WIDTH}, viewport-fit=cover` : DEFAULT_VIEWPORT;
}

/** True inside the phone column frame. */
export function isPhoneFrame(win: { name?: string } | undefined = globalThis.window): boolean {
  try {
    return !!win && win.name === PHONE_FRAME_NAME;
  } catch {
    return false;
  }
}

/** Shortest side (CSS px) of a screen that counts as a phone. */
export const PHONE_SCREEN_MAX = 600;

export interface ScreenInfo {
  /** screen.width / screen.height (CSS px; unaffected by the viewport meta). */
  width: number;
  height: number;
  /** matchMedia("(pointer: coarse)") */
  coarse?: boolean;
}

/** The physical screen, read from `screen` (never innerWidth, which follows the viewport meta). */
export function readScreen(win: Window | undefined = globalThis.window): ScreenInfo | null {
  try {
    if (!win || !win.screen) return null;
    const w = win.screen.width || win.screen.availWidth || 0;
    const h = win.screen.height || win.screen.availHeight || 0;
    if (!w || !h) return null;
    let coarse = false;
    try {
      coarse = !!win.matchMedia?.("(pointer: coarse)").matches;
    } catch {
      coarse = false;
    }
    return { width: w, height: h, coarse };
  } catch {
    return null;
  }
}

/**
 * True when the device itself is phone-sized: its screen's shortest side is a phone's. This
 * comes from the physical screen, so a phone that was laid out at the PC width (viewport meta
 * width=1280, or still zoomed out after switching back) is still recognised as a phone.
 */
export function isPhoneScreen(screenInfo: ScreenInfo | null | undefined): boolean {
  if (!screenInfo) return false;
  const short = Math.min(screenInfo.width, screenInfo.height);
  return short > 0 && short <= PHONE_SCREEN_MAX;
}

/**
 * Phone mode wraps the app in a phone column only on a genuinely wide screen. On a phone-sized
 * device Phone behaves exactly like Auto (full width, no frame), whatever innerWidth reports.
 */
export function shouldUsePhoneFrame(
  mode: LayoutMode,
  viewportWidth: number,
  inFrame: boolean,
  screenInfo: ScreenInfo | null = null,
): boolean {
  if (mode !== "phone" || inFrame) return false;
  if (isPhoneScreen(screenInfo)) return false;
  const width = screenInfo ? Math.min(viewportWidth, screenInfo.width) : viewportWidth;
  return width > PHONE_FRAME_WIDTH + 80;
}

export function applyLayoutMode(
  mode: LayoutMode,
  doc: Document | undefined = globalThis.document,
): void {
  if (!doc) return;
  const html = doc.documentElement;
  if (mode === "auto") delete html.dataset["layout"];
  else html.dataset["layout"] = mode;
  // The phone column's own viewport is the frame; only the top page sets the meta.
  if (isPhoneFrame(doc.defaultView ?? undefined)) return;
  // Every viewport tag: the shell and the route head can both carry one, and the last one wins.
  const metas = Array.from(doc.querySelectorAll<HTMLMetaElement>('meta[name="viewport"]'));
  if (!metas.length) {
    const meta = doc.createElement("meta");
    meta.name = "viewport";
    doc.head.appendChild(meta);
    metas.push(meta);
  }
  const want = viewportContentFor(mode);
  const leavingWide = mode !== "pc" && metas.some((m) => m.content !== want);
  if (leavingWide) {
    // Leaving PC: mobile browsers keep the zoomed-out scale after the width changes back, so
    // pin the scale to 1 for a moment to re-fit the real screen, then restore pinch zoom.
    const pinned = `${DEFAULT_VIEWPORT}, maximum-scale=1`;
    for (const meta of metas) meta.content = pinned;
    const restore = () => {
      for (const meta of metas) if (meta.content === pinned) meta.content = want;
    };
    const win = doc.defaultView;
    if (win) win.setTimeout(restore, 120);
    else restore();
    return;
  }
  for (const meta of metas) if (meta.content !== want) meta.content = want;
}

export function setLayoutMode(mode: LayoutMode): void {
  const next = parseLayoutMode(mode);
  memo = next;
  try {
    localStorage.setItem(LAYOUT_KEY, next);
  } catch {
    /* storage disabled: still apply for this visit */
  }
  applyLayoutMode(next);
  try {
    window.dispatchEvent(new CustomEvent(LAYOUT_EVENT, { detail: next }));
  } catch {
    /* no window */
  }
}

export function layoutModeLabel(mode: LayoutMode): string {
  return LAYOUT_MODES.find((m) => m.id === mode)?.label ?? "Auto";
}
