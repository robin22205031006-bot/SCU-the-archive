/**
 * Layout mode: device-local choice between the real viewport (Auto), the desktop layout (PC)
 * and the phone layout (Phone), whatever device the reader is on.
 *
 * - PC sets the viewport meta to a fixed desktop width, so a phone lays the page out at desktop
 *   ratio and the browser scales it (pinch to zoom). Desktop browsers ignore the meta.
 * - Phone on a wide screen renders the whole app inside a centred phone-width frame (same
 *   origin, same session), so every style's own breakpoints see a phone viewport. On a real
 *   phone it changes nothing.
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

/** Phone mode wraps the app in a phone column only when the screen is wider than a phone. */
export function shouldUsePhoneFrame(
  mode: LayoutMode,
  viewportWidth: number,
  inFrame: boolean,
): boolean {
  return mode === "phone" && !inFrame && viewportWidth > PHONE_FRAME_WIDTH + 80;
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
