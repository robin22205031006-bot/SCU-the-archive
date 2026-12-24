import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useOptionalAppearance } from "@/hooks/use-appearance";
import { useOptionalUiMode } from "@/hooks/use-ui-mode";
import { resolveStyleAccentHex, sitePublicQuery } from "@/lib/site-customize";

const SEEN_DEFAULTS_KEY = "scu-admin-defaults-ver";

/**
 * Applies admin-saved default UI style, color theme, and per-style accent color.
 * Default style/theme apply once per defaultsVersion bump so readers keep manual
 * choices afterward; per-style accents stay synced across all five UI styles.
 */
export function SiteDefaultsSync() {
  const { data } = useQuery(sitePublicQuery);
  const uiMode = useOptionalUiMode();
  const appearance = useOptionalAppearance();

  useEffect(() => {
    if (!data?.defaultsVersion || !uiMode || !appearance?.loaded) return;
    let seen: string | null = null;
    try {
      seen = localStorage.getItem(SEEN_DEFAULTS_KEY);
    } catch {
      return;
    }
    if (seen === data.defaultsVersion) return;

    uiMode.setMode(data.defaultUiMode);
    if (data.defaultTheme === "dark") {
      appearance.setDark(true);
    } else if (data.defaultTheme === "light") {
      appearance.setDark(false);
    } else {
      const prefersLight =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-color-scheme: light)").matches;
      appearance.setDark(!prefersLight);
    }

    try {
      localStorage.setItem(SEEN_DEFAULTS_KEY, data.defaultsVersion);
    } catch {
      /* storage optional */
    }
  }, [data?.defaultsVersion, data?.defaultUiMode, data?.defaultTheme, uiMode, appearance]);

  const activeMode = uiMode?.mode ?? null;

  useEffect(() => {
    if (typeof document === "undefined" || !activeMode) return;
    const root = document.documentElement;
    const accent = resolveStyleAccentHex(data, activeMode);
    if (accent) {
      root.style.setProperty("--site-style-accent", accent);
      root.style.setProperty("--accent", accent);
    } else {
      root.style.removeProperty("--site-style-accent");
      root.style.removeProperty("--accent");
    }
    return () => {
      root.style.removeProperty("--site-style-accent");
      root.style.removeProperty("--accent");
    };
  }, [data, activeMode]);

  return null;
}
