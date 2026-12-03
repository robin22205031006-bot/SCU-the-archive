/** Reader comfort mode: device-local; toggled from the palette, applied as html[data-reading]. */
export const READING_KEY = "scu-reading-mode";
export const READING_EVENT = "scu:reading-mode";

export function readReadingMode(): boolean {
  try {
    return localStorage.getItem(READING_KEY) === "on";
  } catch {
    return false;
  }
}

export function applyReadingMode(on: boolean): void {
  if (typeof document === "undefined") return;
  if (on) document.documentElement.dataset["reading"] = "on";
  else delete document.documentElement.dataset["reading"];
}

export function setReadingMode(on: boolean): void {
  try {
    localStorage.setItem(READING_KEY, on ? "on" : "off");
  } catch {
    /* storage disabled: still apply for this visit */
  }
  applyReadingMode(on);
  window.dispatchEvent(new CustomEvent(READING_EVENT, { detail: on }));
}
