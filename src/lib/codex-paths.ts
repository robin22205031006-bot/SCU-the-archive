/** App path <-> Codex dock tab. Only these paths render the Codex itself. */
export const CODEX_NATIVE_PATHS: Record<string, string> = {
  "/": "home",
  "/characters": "characters",
  "/series": "series",
  "/clans": "clans",
  "/orgs": "orgs",
  "/abilities": "abilities",
  "/arsenal": "arsenal",
  "/timeline": "timeline",
  "/graph": "graph",
  "/map": "map",
  "/atlas": "map",
};

export function codexTabForPath(pathname: string): string | null {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return CODEX_NATIVE_PATHS[clean] ?? null;
}

/** Only in-app, same-origin paths may be opened from the Codex frame. */
export function safeCodexPath(path: unknown): string | null {
  if (typeof path !== "string") return null;
  if (!path.startsWith("/") || path.startsWith("//")) return null;
  if (!/^\/[A-Za-z0-9\-/]*$/.test(path)) return null;
  return path;
}
