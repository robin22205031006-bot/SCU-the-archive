import { useEffect, useState } from "react";
import { codexChronicle, type CodexStoryEdits } from "./story-dataset";
import { computeSeal, type SealView } from "./spoiler-settings";

/**
 * Device-local reader spoiler shield and Core Chronicle preference.
 *
 * Shared via localStorage between Nexus (React) and Codex (bridge.js) so a
 * first-time reader can hide later seasons on their own phone without ever
 * changing the staff's global `spoiler_mask` or affecting other readers.
 */

export const READER_SHIELD_KEY = "scu-reader-shield-v1";
export const START_HERE_OPEN_KEY = "scu-start-here-open-v1";
export const ARCHIVE_EXTRAS_KEY = "scu-chron-archive-extras-v1";
export const READER_SHIELD_EVENT = "scu:reader-shield";

export type ReaderShieldPreset =
  | "full"
  | "pre-sentinels"
  | "s1"
  | "s2"
  | "s3"
  | "s4"
  | "s5"
  | "redline";

export interface ReaderShieldOption {
  id: ReaderShieldPreset;
  label: string;
  shortLabel: string;
}

export const READER_SHIELD_OPTIONS: readonly ReaderShieldOption[] = [
  { id: "full", label: "Full story (no shield)", shortLabel: "Full story" },
  { id: "pre-sentinels", label: "Before Sentinels (prequel eras)", shortLabel: "Before S1" },
  { id: "s1", label: "Through Sentinels Season 1", shortLabel: "Up to S1" },
  { id: "s2", label: "Through Sentinels Season 2", shortLabel: "Up to S2" },
  { id: "s3", label: "Through Sentinels Season 3", shortLabel: "Up to S3" },
  { id: "s4", label: "Through Sentinels Season 4", shortLabel: "Up to S4" },
  { id: "s5", label: "Through Sentinels Season 5", shortLabel: "Up to S5" },
  { id: "redline", label: "Through Redline (before Between Worlds)", shortLabel: "Up to Redline" },
] as const;

const VALID_PRESETS = new Set<string>(READER_SHIELD_OPTIONS.map((o) => o.id));

function readStorage(key: string): string | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors (private mode, quota)
  }
}

function notify(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(READER_SHIELD_EVENT));
  }
}

export function getReaderShieldPreset(): ReaderShieldPreset {
  const raw = readStorage(READER_SHIELD_KEY);
  return raw && VALID_PRESETS.has(raw) ? (raw as ReaderShieldPreset) : "full";
}

export function setReaderShieldPreset(preset: ReaderShieldPreset): void {
  writeStorage(READER_SHIELD_KEY, preset);
  notify();
}

export function getStartHereOpen(): boolean {
  const raw = readStorage(START_HERE_OPEN_KEY);
  // Default open for first-time readers until they collapse/dismiss it.
  return raw !== "0";
}

export function setStartHereOpen(open: boolean): void {
  writeStorage(START_HERE_OPEN_KEY, open ? "1" : "0");
  notify();
}

export function getArchiveExtrasPref(): boolean {
  return readStorage(ARCHIVE_EXTRAS_KEY) === "1";
}

export function setArchiveExtrasPref(show: boolean): void {
  writeStorage(ARCHIVE_EXTRAS_KEY, show ? "1" : "0");
  notify();
}

export function readerShieldOption(preset: ReaderShieldPreset): ReaderShieldOption {
  return READER_SHIELD_OPTIONS.find((o) => o.id === preset) ?? READER_SHIELD_OPTIONS[0]!;
}

/**
 * Finds the last open Chronicle event key for a local reader preset using the
 * live Chronicle list (no hardcoded event titles).
 */
export function resolveReaderShieldKey(
  preset: ReaderShieldPreset,
  edits?: CodexStoryEdits | null,
): string | null {
  if (preset === "full") return null;
  const chronicle = codexChronicle(edits);
  if (!chronicle.length) return null;

  const lastInEra = (eraId: string) => {
    for (let i = chronicle.length - 1; i >= 0; i--) {
      if (chronicle[i]!.era === eraId) return chronicle[i]!.key;
    }
    return null;
  };

  if (preset === "pre-sentinels") {
    return (
      lastInEra("modern") ??
      lastInEra("c20") ??
      lastInEra("early") ??
      lastInEra("medieval") ??
      lastInEra("ancient")
    );
  }
  if (preset === "redline") {
    return lastInEra("redline") ?? lastInEra("sentinels");
  }

  const seasonNum = Number(preset.slice(1));
  const re = new RegExp(`\\b(?:S${seasonNum}|Season\\s*${seasonNum})\\b`, "i");
  for (let i = chronicle.length - 1; i >= 0; i--) {
    const ev = chronicle[i]!;
    if (ev.era !== "sentinels") continue;
    if (re.test(`${ev.when} ${ev.title}`)) return ev.key;
  }
  return preset === "s5" ? lastInEra("sentinels") : lastInEra("modern");
}

/** Returns a SealView compatible with the existing spoiler-settings helpers. */
export function computeReaderSeal(
  preset: ReaderShieldPreset,
  edits?: CodexStoryEdits | null,
): SealView | null {
  const key = resolveReaderShieldKey(preset, edits);
  return key ? computeSeal(key, edits) : null;
}

/** Reactive hook for the device-local reader spoiler shield preset. */
export function useReaderShield(): [ReaderShieldPreset, (next: ReaderShieldPreset) => void] {
  const [preset, setPreset] = useState<ReaderShieldPreset>(() => getReaderShieldPreset());
  useEffect(() => {
    const sync = () => setPreset(getReaderShieldPreset());
    sync();
    window.addEventListener(READER_SHIELD_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(READER_SHIELD_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return [preset, setReaderShieldPreset];
}

/** Reactive hook for the Start Here guide open/collapsed preference. */
export function useStartHereOpen(): [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState<boolean>(() => getStartHereOpen());
  useEffect(() => {
    const sync = () => setOpen(getStartHereOpen());
    sync();
    window.addEventListener(READER_SHIELD_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(READER_SHIELD_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return [open, setStartHereOpen];
}

/** Reactive hook for showing archive-only events alongside the Core Chronicle. */
export function useArchiveExtrasPref(): [boolean, (show: boolean) => void] {
  const [show, setShow] = useState<boolean>(() => getArchiveExtrasPref());
  useEffect(() => {
    const sync = () => setShow(getArchiveExtrasPref());
    sync();
    window.addEventListener(READER_SHIELD_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(READER_SHIELD_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return [show, setArchiveExtrasPref];
}
