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
    setLayoutMode("auto");
    expect(document.documentElement.dataset["layout"]).toBeUndefined();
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
});
