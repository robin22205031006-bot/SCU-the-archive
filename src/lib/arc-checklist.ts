/**
 * Device-local trackable Story Arc Checklist mirroring the SCU reading order.
 * Can optionally sync the local reader spoiler shield to the furthest completed arc.
 */
import type { ReaderShieldPreset } from "@/lib/reader-shield";

export const ARC_CHECKLIST_KEY = "scu-arc-checklist-v1";
export const ARC_CHECKLIST_EVENT = "scu:arc-checklist";

export interface StoryArcItem {
  id: string;
  label: string;
  scope: string;
  shieldPreset: ReaderShieldPreset;
}

export const STORY_ARC_CHECKLIST: readonly StoryArcItem[] = [
  {
    id: "pre-sentinels",
    label: "Prequel Foundations",
    scope: "Before S1",
    shieldPreset: "pre-sentinels",
  },
  { id: "s1", label: "Sentinels: Season 1", scope: "S1", shieldPreset: "s1" },
  { id: "s2", label: "Sentinels: Season 2", scope: "S2", shieldPreset: "s2" },
  { id: "s3", label: "Sentinels: Season 3", scope: "S3", shieldPreset: "s3" },
  { id: "s4", label: "Sentinels: Season 4", scope: "S4", shieldPreset: "s4" },
  { id: "s5", label: "Sentinels: Season 5", scope: "S5", shieldPreset: "s5" },
  { id: "redline", label: "Redline", scope: "Post-Sentinels", shieldPreset: "redline" },
  {
    id: "between-worlds",
    label: "Between Worlds & Epics",
    scope: "Full Story",
    shieldPreset: "full",
  },
];

export function readCompletedArcs(): string[] {
  try {
    if (typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(ARC_CHECKLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = new Set(STORY_ARC_CHECKLIST.map((a) => a.id));
    return parsed.filter((id): id is string => typeof id === "string" && valid.has(id));
  } catch {
    return [];
  }
}

export function writeCompletedArcs(ids: readonly string[]): string[] {
  const valid = new Set(STORY_ARC_CHECKLIST.map((a) => a.id));
  const clean = [...new Set(ids.filter((id) => valid.has(id)))];
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(ARC_CHECKLIST_KEY, JSON.stringify(clean));
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(ARC_CHECKLIST_EVENT));
    }
  } catch {
    // Ignore storage issues.
  }
  return clean;
}

export function toggleArcCompleted(id: string, current?: readonly string[]): string[] {
  const list = current ? [...current] : readCompletedArcs();
  const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  return writeCompletedArcs(next);
}

/** Suggests the matching local reader shield preset based on furthest checked arc. */
export function suggestedShieldFromArcs(completed: readonly string[]): ReaderShieldPreset {
  if (!completed.length) return "pre-sentinels";
  const set = new Set(completed);
  let furthest: ReaderShieldPreset = "pre-sentinels";
  for (const arc of STORY_ARC_CHECKLIST) {
    if (set.has(arc.id)) furthest = arc.shieldPreset;
  }
  return furthest;
}
