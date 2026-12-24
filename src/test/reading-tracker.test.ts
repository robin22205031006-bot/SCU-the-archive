import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  READING_TRACKER_KEY,
  cycleReadStatus,
  getReadingEntry,
  listBookmarkedNames,
  nextReadStatus,
  normalizeTrackerKey,
  setReadStatus,
  toggleBookmark,
} from "@/lib/reading-tracker";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
  };
}

describe("reading-tracker", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createMemoryStorage());
  });

  it("normalizes keys case-insensitively", () => {
    expect(normalizeTrackerKey("  Ethan Thorne ")).toBe("ethan thorne");
    toggleBookmark("Ethan Thorne");
    expect(getReadingEntry("ethan thorne").bookmarked).toBe(true);
    expect(listBookmarkedNames()).toEqual(["ethan thorne"]);
  });

  it("cycles read status through unread -> reading -> read -> unread", () => {
    expect(nextReadStatus("unread")).toBe("reading");
    expect(nextReadStatus("reading")).toBe("read");
    expect(nextReadStatus("read")).toBe("unread");

    expect(getReadingEntry("Nytheries").status).toBe("unread");
    expect(cycleReadStatus("Nytheries").status).toBe("reading");
    expect(cycleReadStatus("Nytheries").status).toBe("read");
    expect(cycleReadStatus("Nytheries").status).toBe("unread");
  });

  it("clears empty entries when unbookmarked and reset to unread", () => {
    toggleBookmark("Zayn");
    setReadStatus("Zayn", "reading");
    expect(getReadingEntry("Zayn")).toMatchObject({ bookmarked: true, status: "reading" });

    toggleBookmark("Zayn");
    expect(getReadingEntry("Zayn")).toMatchObject({ bookmarked: false, status: "reading" });

    setReadStatus("Zayn", "unread");
    const raw = JSON.parse(localStorage.getItem(READING_TRACKER_KEY) || "{}");
    expect(raw["zayn"]).toBeUndefined();
  });
});
