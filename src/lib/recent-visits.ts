/**
 * "Continue reading": the last few archive pages this reader opened, device-local
 * (localStorage), newest first. Paths are in-app only; auth/admin pages are skipped.
 */
export const RECENT_KEY = "scu-recent-visits";
export const RECENT_MAX = 6;
export type RecentVisit = { path: string; title: string; at: number };

const SKIP = /^\/(auth|admin|install|reset|profile)(\/|$)/;

export function shouldTrack(path: string): boolean {
  return path.startsWith("/") && !path.startsWith("//") && path !== "/" && !SKIP.test(path);
}

export function readRecent(): RecentVisit[] {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(
        (v): v is RecentVisit =>
          !!v &&
          typeof v.path === "string" &&
          typeof v.title === "string" &&
          typeof v.at === "number" &&
          shouldTrack(v.path),
      )
      .slice(0, RECENT_MAX);
  } catch {
    return [];
  }
}

export function pushRecent(list: RecentVisit[], visit: RecentVisit): RecentVisit[] {
  return [visit, ...list.filter((v) => v.path !== visit.path)].slice(0, RECENT_MAX);
}

export function recordVisit(path: string, title: string): void {
  if (!shouldTrack(path)) return;
  try {
    const clean = title.replace(/\s*[|·—-]\s*SCU.*$/i, "").trim() || path;
    localStorage.setItem(
      RECENT_KEY,
      JSON.stringify(pushRecent(readRecent(), { path, title: clean.slice(0, 80), at: Date.now() })),
    );
  } catch {
    /* storage disabled: nothing to remember */
  }
}
