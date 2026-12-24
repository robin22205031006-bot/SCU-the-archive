import { describe, expect, it } from "vitest";
import type { Entity } from "@/lib/entities";
import type { ReadingTrackerMap } from "@/lib/reading-tracker";
import {
  computeEraBreakdown,
  computeGroupBreakdown,
  computeReadingActivity,
} from "@/lib/reading-hub";

function makeChar(id: string, name: string): Entity {
  return {
    id,
    name,
    kind: "character",
    created_at: "",
    updated_at: "",
  } as Entity;
}

describe("reading-hub analytics", () => {
  const chars = [makeChar("c1", "Ethan"), makeChar("c2", "Elizah"), makeChar("c3", "Zayn Hayes")];

  it("computes cast group completion percentages from real tracker entries", () => {
    const tracker: ReadingTrackerMap = {
      ethan: { status: "read", bookmarked: true, updatedAt: 1000 },
      elizah: { status: "reading", bookmarked: false, updatedAt: 2000 },
    };

    const rows = computeGroupBreakdown(chars, tracker);
    const sentinels = rows.find((r) => r.id === "sentinels");
    expect(sentinels).toBeDefined();
    expect(sentinels?.total).toBe(3);
    expect(sentinels?.read).toBe(1);
    expect(sentinels?.reading).toBe(1);
    expect(sentinels?.bookmarked).toBe(1);
    expect(sentinels?.pct).toBe(33);
  });

  it("computes story era breakdown from provided eras and events", () => {
    const tracker: ReadingTrackerMap = {
      ethan: { status: "read", bookmarked: true, updatedAt: 1000 },
    };
    const rows = computeEraBreakdown(
      chars,
      tracker,
      [{ id: "sentinels", name: "Sentinels", span: "2025+" }],
      [
        { era: "sentinels", who: ["Ethan", "Zayn Hayes"] },
        { era: "sentinels", who: ["Ethan"] },
      ],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.eventCount).toBe(2);
    expect(rows[0]?.total).toBe(2);
    expect(rows[0]?.read).toBe(1);
    expect(rows[0]?.pct).toBe(50);
  });

  it("computes consecutive local-day reading streaks and 14-day activity cells", () => {
    const now = new Date("2026-12-24T12:00:00").getTime();
    const dayMs = 24 * 60 * 60 * 1000;
    const tracker: ReadingTrackerMap = {
      ethan: { status: "read", bookmarked: true, updatedAt: now },
      elizah: { status: "reading", bookmarked: true, updatedAt: now - dayMs },
      "zayn hayes": { status: "read", bookmarked: false, updatedAt: now - 2 * dayMs },
    };

    const stats = computeReadingActivity(tracker, now);
    expect(stats.totalTracked).toBe(3);
    expect(stats.readCount).toBe(2);
    expect(stats.readingCount).toBe(1);
    expect(stats.bookmarkedCount).toBe(2);
    expect(stats.streakDays).toBe(3);
    expect(stats.last14Days).toHaveLength(14);
    expect(stats.last14Days[13]?.count).toBe(1);
  });
});
