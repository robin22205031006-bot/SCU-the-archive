import { describe, expect, it } from "vitest";
import { pushRecent, shouldTrack, RECENT_MAX } from "@/lib/recent-visits";

describe("recent visits", () => {
  it("skips home, auth, admin and external-looking paths", () => {
    expect(shouldTrack("/")).toBe(false);
    expect(shouldTrack("/auth")).toBe(false);
    expect(shouldTrack("/admin/sync")).toBe(false);
    expect(shouldTrack("//evil.com")).toBe(false);
    expect(shouldTrack("/characters")).toBe(true);
  });
  it("keeps newest first, de-duplicates and caps the list", () => {
    let list = [] as ReturnType<typeof pushRecent>;
    for (let i = 0; i < 10; i++) list = pushRecent(list, { path: `/p${i}`, title: `P${i}`, at: i });
    list = pushRecent(list, { path: "/p5", title: "P5", at: 99 });
    expect(list).toHaveLength(RECENT_MAX);
    expect(list[0]?.path).toBe("/p5");
    expect(list.filter((v) => v.path === "/p5")).toHaveLength(1);
  });
});

import { togglePinIn, PINS_MAX } from "@/lib/recent-visits";
describe("pinned pages", () => {
  it("toggles a pin on and off and caps the list", () => {
    const v = { path: "/characters", title: "Characters", at: 1 };
    const on = togglePinIn([], v);
    expect(on).toHaveLength(1);
    expect(togglePinIn(on, v)).toHaveLength(0);
    let list = on;
    for (let i = 0; i < 20; i++) list = togglePinIn(list, { path: `/x${i}`, title: "x", at: i });
    expect(list.length).toBeLessThanOrEqual(PINS_MAX);
  });
});
