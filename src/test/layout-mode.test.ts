// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_VIEWPORT,
  LAYOUT_EVENT,
  LAYOUT_KEY,
  PHONE_FRAME_NAME,
  PHONE_FRAME_WIDTH,
  applyLayoutMode,
  isPhoneFrame,
  isPhoneScreen,
  layoutModeLabel,
  parseLayoutMode,
  readLayoutMode,
  setLayoutMode,
  shouldUsePhoneFrame,
  viewportContentFor,
} from "@/lib/layout-mode";

function viewport() {
  return document.querySelector<HTMLMetaElement>('meta[name="viewport"]')?.content;
}

afterEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset["layout"];
  document.querySelectorAll('meta[name="viewport"]').forEach((m) => m.remove());
  window.name = "";
  vi.restoreAllMocks();
});

describe("layout mode", () => {
  it("parses only known modes and defaults to auto", () => {
    expect(parseLayoutMode("pc")).toBe("pc");
    expect(parseLayoutMode("phone")).toBe("phone");
    expect(parseLayoutMode("tablet")).toBe("auto");
    expect(parseLayoutMode(null)).toBe("auto");
    expect(readLayoutMode()).toBe("auto");
    expect(layoutModeLabel("pc")).toBe("PC");
  });

  it("PC widens the viewport; Auto and Phone keep the device width", () => {
    expect(viewportContentFor("pc")).toMatch(/^width=1280/);
    expect(viewportContentFor("auto")).toBe(DEFAULT_VIEWPORT);
    expect(viewportContentFor("phone")).toBe(DEFAULT_VIEWPORT);
  });

  it("persists, applies html[data-layout] and the viewport meta, and announces the change", () => {
    const seen: unknown[] = [];
    const on = (e: Event) => seen.push((e as CustomEvent).detail);
    window.addEventListener(LAYOUT_EVENT, on);
    setLayoutMode("pc");
    expect(localStorage.getItem(LAYOUT_KEY)).toBe("pc");
    expect(readLayoutMode()).toBe("pc");
    expect(document.documentElement.dataset["layout"]).toBe("pc");
    expect(viewport()).toMatch(/^width=1280/);
    vi.useFakeTimers();
    setLayoutMode("auto");
    expect(document.documentElement.dataset["layout"]).toBeUndefined();
    vi.runAllTimers();
    vi.useRealTimers();
    expect(viewport()).toBe(DEFAULT_VIEWPORT);
    window.removeEventListener(LAYOUT_EVENT, on);
    expect(seen).toEqual(["pc", "auto"]);
  });

  it("keeps working for this visit when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => setLayoutMode("phone")).not.toThrow();
    expect(readLayoutMode()).toBe("phone");
    expect(document.documentElement.dataset["layout"]).toBe("phone");
  });

  it("frames the app in a phone column only for Phone mode on wide screens, never twice", () => {
    expect(shouldUsePhoneFrame("phone", 1440, false)).toBe(true);
    expect(shouldUsePhoneFrame("phone", 390, false)).toBe(false);
    expect(shouldUsePhoneFrame("phone", PHONE_FRAME_WIDTH, false)).toBe(false);
    expect(shouldUsePhoneFrame("phone", 1440, true)).toBe(false);
    expect(shouldUsePhoneFrame("pc", 1440, false)).toBe(false);
    expect(shouldUsePhoneFrame("auto", 1440, false)).toBe(false);
  });

  it("the phone column never rewrites its own viewport meta", () => {
    window.name = PHONE_FRAME_NAME;
    expect(isPhoneFrame()).toBe(true);
    applyLayoutMode("pc");
    expect(document.documentElement.dataset["layout"]).toBe("pc");
    expect(viewport()).toBeUndefined();
  });

  const pixel7 = { width: 412, height: 915, coarse: true };
  const pixel7Landscape = { width: 915, height: 412, coarse: true };
  const desktop = { width: 1440, height: 900, coarse: false };

  it("decides a phone from the physical screen, not the laid-out width", () => {
    expect(isPhoneScreen(pixel7)).toBe(true);
    expect(isPhoneScreen(pixel7Landscape)).toBe(true);
    expect(isPhoneScreen(desktop)).toBe(false);
    expect(isPhoneScreen({ width: 820, height: 1180 })).toBe(false);
    expect(isPhoneScreen(null)).toBe(false);
  });

  it("Phone mode on a phone never frames, even while laid out at the PC width", () => {
    expect(shouldUsePhoneFrame("phone", 1280, false, pixel7)).toBe(false);
    expect(shouldUsePhoneFrame("phone", 980, false, pixel7Landscape)).toBe(false);
    expect(shouldUsePhoneFrame("phone", 412, false, pixel7)).toBe(false);
  });

  it("Phone mode on a desktop screen frames the app", () => {
    expect(shouldUsePhoneFrame("phone", 1440, false, desktop)).toBe(true);
    expect(shouldUsePhoneFrame("phone", 1440, true, desktop)).toBe(false);
    expect(shouldUsePhoneFrame("auto", 1440, false, desktop)).toBe(false);
  });

  it("switching from PC to Phone restores every device-width viewport meta", () => {
    vi.useFakeTimers();
    for (let i = 0; i < 2; i++) {
      const meta = document.createElement("meta");
      meta.name = "viewport";
      meta.content = DEFAULT_VIEWPORT;
      document.head.appendChild(meta);
    }
    setLayoutMode("pc");
    const metas = () =>
      Array.from(document.querySelectorAll<HTMLMetaElement>('meta[name="viewport"]'));
    expect(metas().length).toBeGreaterThan(1);
    expect(metas().every((m) => m.content.startsWith("width=1280"))).toBe(true);
    setLayoutMode("phone");
    // Briefly pins the scale so a zoomed-out phone re-fits, then restores pinch zoom.
    expect(metas().every((m) => m.content.startsWith("width=device-width"))).toBe(true);
    vi.runAllTimers();
    vi.useRealTimers();
    expect(metas().every((m) => m.content === DEFAULT_VIEWPORT)).toBe(true);
    expect(document.documentElement.dataset["layout"]).toBe("phone");
  });
});
