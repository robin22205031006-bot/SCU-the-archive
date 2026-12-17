import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Tapping a character in the Codex once did nothing on a phone: a device-local ability
// assignment (S.A, keyed by tree position) pointed at a branch the current tree no
// longer had, info() threw inside renderChar, and the sheet was never shown.
const base = readFileSync(resolve(__dirname, "../../codex/codex.base.html"), "utf8");
const built = readFileSync(resolve(__dirname, "../../public/codex/index.html"), "utf8");

function codexFn(name: string): string {
  const m = new RegExp(`\\nfunction ${name}\\(.*\\n`).exec(base);
  if (!m) throw new Error(`${name} not found in codex.base.html`);
  return m[0];
}

type MineKeys = (name: string) => string[];
function loadMineKeys(BR: unknown, S: unknown): MineKeys {
  // eslint-disable-next-line @typescript-eslint/no-implied-eval
  return new Function("BR", "S", `${codexFn("validKey")}${codexFn("mineKeys")}return mineKeys;`)(
    BR,
    S,
  ) as MineKeys;
}

describe("Codex character tap", () => {
  const BR = [{ g: [{ k: [{ n: "Leaf" }] }, { k: [] }] }];

  it("skips assignments whose branch, group or leaf no longer exists", () => {
    const S = {
      A: {
        "0|0": ["Ethan Thorne"],
        "0|0|0": ["Ethan Thorne"],
        "40|2": ["Ethan Thorne"],
        "0|5": ["Ethan Thorne"],
        "0|1|3": ["Ethan Thorne"],
        "x|y": ["Ethan Thorne"],
        "0|1": "Ethan Thorne",
      },
    };
    expect(loadMineKeys(BR, S)("Ethan Thorne")).toEqual(["0|0", "0|0|0"]);
  });

  it("uses only valid keys in the assigned-characters list too", () => {
    expect(base).toMatch(/Object\.keys\(S\.A\)\.forEach\(k=>\{if\(validKey\(k\)/);
  });

  it("always shows the sheet when a character renderer throws", () => {
    expect(built).toContain("[codex] character sheet fallback");
    expect(built).toMatch(/openCharacter = function \(n\)/);
  });
});
