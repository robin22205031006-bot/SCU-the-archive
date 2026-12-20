import { useEffect, useState } from "react";

/**
 * Device-local mobile lightweight (battery-saver) preference.
 *
 * Shared via localStorage between Nexus/React and Codex (bridge.js &
 * bridge-gradient.js) so readers on phones can turn off WebGL gradients,
 * heavy blur, ambient glow shadows, tilt effects, and motion in one tap.
 */
export const LIGHTWEIGHT_KEY = "scu-lightweight-v1";
export const LIGHTWEIGHT_EVENT = "scu:lightweight";

export function getLightweightMode(): boolean {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(LIGHTWEIGHT_KEY) === "1";
  } catch {
    return false;
  }
}

export function applyLightweightDataset(enabled: boolean): void {
  if (typeof document !== "undefined") {
    document.documentElement.dataset["lightweight"] = enabled ? "on" : "off";
  }
}

export function setLightweightMode(enabled: boolean): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(LIGHTWEIGHT_KEY, enabled ? "1" : "0");
    }
  } catch {
    // Ignore private-mode / quota errors.
  }
  applyLightweightDataset(enabled);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(LIGHTWEIGHT_EVENT));
  }
}

export function useLightweightMode(): [boolean, (enabled: boolean) => void] {
  const [on, setOn] = useState<boolean>(() => getLightweightMode());
  useEffect(() => {
    const sync = () => {
      const next = getLightweightMode();
      applyLightweightDataset(next);
      setOn(next);
    };
    sync();
    window.addEventListener(LIGHTWEIGHT_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(LIGHTWEIGHT_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return [on, setLightweightMode];
}
