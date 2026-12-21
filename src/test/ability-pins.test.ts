import { describe, expect, it } from "vitest";
import {
  normalizePowerPinKey,
  togglePowerPinIn,
  isPowerPinned,
  type PowerPinEntry,
} from "@/lib/ability-pins";

describe("power pins (shared across React styles and Codex HUD)", () => {
  it("normalizes ability, skill, and role names consistently with Codex akey()", () => {
    expect(normalizePowerPinKey("Qahr al-Wujud*")).toBe("qahr_al_wujud");
    expect(normalizePowerPinKey("Astrapo’s Electrokinesis")).toBe("astrapos_electrokinesis");
    expect(normalizePowerPinKey("  Long Range / Overwatch  ")).toBe("long_range_overwatch");
  });

  it("toggles pins on and off without duplicates", () => {
    const list: PowerPinEntry[] = [];
    const added = togglePowerPinIn(list, {
      key: "Red Flame Magic",
      label: "Red Flame Magic",
      sector: "ability",
    });
    expect(added.pinned).toBe(true);
    expect(added.entries).toHaveLength(1);
    expect(isPowerPinned("red_flame_magic", added.entries)).toBe(true);

    const removed = togglePowerPinIn(added.entries, {
      key: "red_flame_magic",
      label: "Red Flame Magic",
    });
    expect(removed.pinned).toBe(false);
    expect(removed.entries).toHaveLength(0);
  });
});
