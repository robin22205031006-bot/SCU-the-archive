import { readFileSync } from "node:fs";
import { resolve } from "node:path";
// jsdom ships without type declarations in this project
// @ts-expect-error -- untyped module
import { JSDOM, VirtualConsole } from "jsdom";
import { describe, expect, it } from "vitest";

// The Codex once opened with an empty bottom bar and stopped responding: a device-saved page
// position (S.ce, the Chronicle era) pointed past the era orbs (the host adds a "From the
// archive" era for archive-only events after the orbs were built), setTheme read `.c1` of
// undefined during the boot render, the extras script aborted before the dock was drawn and no
// later render could recover. These tests boot the built page in jsdom like the app frames it.
const HTML = readFileSync(resolve(__dirname, "../../public/codex/index.html"), "utf8");
const base = readFileSync(resolve(__dirname, "../../codex/codex.base.html"), "utf8");

type Win = Window &
  typeof globalThis & {
    __codexApi: { NT: string[][]; showTab: (id: string) => void };
    openEvent: (i: number) => void;
    goEvent: (i: number) => void;
  };

const FEED = {
  version: 1,
  staff: true,
  mode: "codex",
  modes: [{ id: "codex", label: "Codex", desc: "" }],
  characters: [{ name: "Ethan Thorne", aliases: [] }],
  abilities: [{ name: "Storm Lattice", desc: "Archive-only.", holders: ["Ethan Thorne"] }],
  dossiers: {},
  relations: [],
  bonds: [],
  groups: [],
  status: {},
  series: [],
  ranks: {},
  rankMeta: [],
  masked: { characters: false, abilities: false, archive: false, series: false },
  seal: { at: null, applies: false },
  events: [{ title: "A battle only the archive records", era: null, series: null, desc: "x" }],
  edits: null,
};

function boot(opts: { saved?: Record<string, unknown>; hash?: string; feed?: boolean } = {}) {
  const errors: string[] = [];
  const vc = new VirtualConsole();
  vc.on("jsdomError", (e: unknown) => errors.push(String(e && (e as Error).message)));
  // d3 is a separate file (public/codex/vendor); the boot never needs it
  const html = HTML.replace(/<script src="[^"]*d3\.min\.js"><\/script>/, "");
  const parent = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "http://localhost/",
    runScripts: "outside-only",
  });
  const pw = parent.window as unknown as Record<string, unknown>;
  if (opts.feed !== false) {
    pw["__SCU_CODEX_FEED__"] = FEED;
    pw["__SCU_CODEX_HOST__"] = {
      motion: false,
      layout: "auto",
      navigate() {},
      route() {},
      ready() {},
    };
  }
  const dom = new JSDOM(html, {
    url: `http://localhost/codex/index.html#/${opts.hash ?? "abilities"}`,
    runScripts: "dangerously",
    virtualConsole: vc,
    beforeParse(w: Window & typeof globalThis) {
      const ww = w as unknown as Record<string, unknown>;
      ww["matchMedia"] = () => ({
        matches: false,
        addEventListener() {},
        removeEventListener() {},
        addListener() {},
        removeListener() {},
      });
      ww["scrollTo"] = () => {};
      ww["requestAnimationFrame"] = () => 0;
      ww["cancelAnimationFrame"] = () => {};
      Object.defineProperty(w, "parent", { value: parent.window });
      w.HTMLCanvasElement.prototype.getContext = () => null;
      w.Element.prototype.scrollTo = () => {};
      w.Element.prototype.scrollIntoView = () => {};
      if (opts.saved) w.localStorage.setItem("scu-codex-v1", JSON.stringify(opts.saved));
    },
  });
  const w = dom.window as unknown as Win;
  const dockButtons = () => w.document.querySelectorAll("#dock button").length;
  const ev = <T>(code: string): T => (w as unknown as { eval: (c: string) => T }).eval(code);
  return { w, ev, errors, dockButtons, close: () => (dom.window.close(), parent.window.close()) };
}

describe("Codex boot", () => {
  it("draws the dock with its icons and raises no error on a clean boot", () => {
    const b = boot();
    expect(b.errors).toEqual([]);
    expect(b.dockButtons()).toBe(5);
    expect(b.w.document.querySelectorAll("#dock button svg").length).toBe(5);
    b.close();
  }, 30000);

  it.each([
    ["timeline", { ce: 12 }],
    ["timeline", { ce: -1 }],
    ["characters", { cg: 40 }],
    ["clans", { bh: 40 }],
    ["abilities", { last: 99 }],
  ])(
    "survives a stale saved position on %s (%o)",
    (hash, pos) => {
      const b = boot({ hash, saved: { A: {}, custom: [], style: "flat", ...pos } });
      expect(b.errors).toEqual([]);
      expect(b.dockButtons()).toBe(5);
      b.close();
    },
    30000,
  );

  it("gives the archive era an orb and opens archive events in the Chronicle", () => {
    const b = boot();
    expect(b.ev<number>("ERB.length")).toBe(b.ev<number>("ERAS.length"));
    const i = b.ev<number>('EV.findIndex((e) => e.src === "archive")');
    expect(i).toBeGreaterThanOrEqual(0);
    b.w.openEvent(i);
    b.w.goEvent(i);
    expect(b.errors).toEqual([]);
    expect(b.ev<number>("S.ce")).toBe(b.ev<number>('ERAS.findIndex((e) => e.id === "archive")'));
    b.close();
  }, 30000);

  it("opens every local tab without an error and keeps the dock", () => {
    const b = boot();
    const ids = b.w.__codexApi.NT.filter((n) => n[4] === "local").map((n) => String(n[0]));
    expect(ids.length).toBeGreaterThan(5);
    for (const id of ids) {
      b.w.__codexApi.showTab(id);
      expect([id, b.errors]).toEqual([id, []]);
      expect(b.dockButtons()).toBe(5);
    }
    b.close();
  }, 60000);

  it("counts saved assignments (every key of the merged tree is valid)", () => {
    const first = boot();
    // assign every ability family to its canon holders, keyed by tree position like the Codex
    const A = first.ev<Record<string, string[]>>(
      'const o={};BR.forEach((br,b)=>br.g.forEach((g,gi)=>{if(g.h&&g.h.length)o[b+"|"+gi]=g.h.slice();}));o',
    );
    first.close();
    const n = Object.keys(A).length;
    expect(n).toBeGreaterThan(50);
    const b = boot({ saved: { A, custom: [], style: "flat", last: 15 } });
    const stat = b.w.document.getElementById("stat")?.textContent ?? "";
    expect(stat).toContain(`${n} assigned`);
    expect(b.errors).toEqual([]);
    b.close();
  }, 60000);

  it("keeps the boot guards in the Codex source", () => {
    expect(base).toMatch(/function fixPos\(\)/);
    expect(base).toMatch(/archive:\["#93B6FF","time"\]/);
    expect(base).toMatch(/render=function\(\)\{try\{_render0\(\);\}finally\{drawDock\(\);\}/);
  });
});
