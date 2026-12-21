/**
 * Device-local bookmarks/pins for abilities, skills, and roles.
 * Shared across Classic, Minimal, Nexus, Manga, and the Codex Power HUD
 * via the same `localStorage` key (`scu-pinned-powers`).
 */
import { useEffect, useState } from "react";

export const POWER_PINS_KEY = "scu-pinned-powers";
export const POWER_PINS_MAX = 40;
export const POWER_PINS_EVENT = "scu:power-pins-updated";

export interface PowerPinEntry {
  /** Normalized ability/skill/role identity (matches normalizeAbilityKey / akey). */
  key: string;
  label: string;
  sector?: "ability" | "skill" | "role" | undefined;
  pinnedAt: number;
}

export function normalizePowerPinKey(raw: string): string {
  return String(raw ?? "")
    .replace(/[\u2019'`]/g, "")
    .replace(/\*$/, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function readPowerPins(): PowerPinEntry[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(POWER_PINS_KEY) ?? "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    const seen = new Set<string>();
    const out: PowerPinEntry[] = [];
    for (const item of raw) {
      if (!item || typeof item !== "object") continue;
      const obj = item as Partial<PowerPinEntry>;
      const k = normalizePowerPinKey(typeof obj.key === "string" ? obj.key : "");
      if (!k || seen.has(k)) continue;
      seen.add(k);
      out.push({
        key: k,
        label:
          typeof obj.label === "string" && obj.label.trim() ? obj.label.trim().slice(0, 80) : k,
        sector:
          obj.sector === "ability" || obj.sector === "skill" || obj.sector === "role"
            ? obj.sector
            : undefined,
        pinnedAt: typeof obj.pinnedAt === "number" ? obj.pinnedAt : 0,
      });
      if (out.length >= POWER_PINS_MAX) break;
    }
    return out;
  } catch {
    return [];
  }
}

export function writePowerPins(entries: PowerPinEntry[]): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(POWER_PINS_KEY, JSON.stringify(entries.slice(0, POWER_PINS_MAX)));
  } catch {
    /* storage quota or private mode */
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(POWER_PINS_EVENT));
  }
}

export function togglePowerPinIn(
  list: PowerPinEntry[],
  entry: { key: string; label: string; sector?: "ability" | "skill" | "role" | undefined },
): { pinned: boolean; entries: PowerPinEntry[] } {
  const nk = normalizePowerPinKey(entry.key || entry.label);
  if (!nk) return { pinned: false, entries: list };
  const exists = list.some((e) => e.key === nk);
  const next = exists
    ? list.filter((e) => e.key !== nk)
    : [
        {
          key: nk,
          label: entry.label.trim().slice(0, 80) || nk,
          sector: entry.sector,
          pinnedAt: Date.now(),
        },
        ...list,
      ].slice(0, POWER_PINS_MAX);
  return { pinned: !exists, entries: next };
}

export function togglePowerPin(entry: {
  key: string;
  label: string;
  sector?: "ability" | "skill" | "role" | undefined;
}): { pinned: boolean; entries: PowerPinEntry[] } {
  const result = togglePowerPinIn(readPowerPins(), entry);
  writePowerPins(result.entries);
  return result;
}

export function isPowerPinned(key: string, pins?: readonly PowerPinEntry[]): boolean {
  const nk = normalizePowerPinKey(key);
  if (!nk) return false;
  const list = pins ?? readPowerPins();
  return list.some((e) => e.key === nk);
}

/** Reactive hook synced across tabs, components, and the Codex iframe. */
export function usePowerPins() {
  const [pins, setPins] = useState<PowerPinEntry[]>(() => readPowerPins());

  useEffect(() => {
    const sync = () => setPins(readPowerPins());
    const onStorage = (e: StorageEvent) => {
      if (e.key === POWER_PINS_KEY || e.key === null) sync();
    };
    window.addEventListener(POWER_PINS_EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(POWER_PINS_EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const isPinned = (key: string) => isPowerPinned(key, pins);
  const toggle = (entry: {
    key: string;
    label: string;
    sector?: "ability" | "skill" | "role" | undefined;
  }) => {
    const res = togglePowerPin(entry);
    setPins(res.entries);
    return res.pinned;
  };
  const clear = () => {
    writePowerPins([]);
    setPins([]);
  };

  return { pins, isPinned, toggle, clear };
}
