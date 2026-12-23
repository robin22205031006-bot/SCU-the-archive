import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useOptionalAppearance } from "@/hooks/use-appearance";
import { useOptionalUiMode } from "@/hooks/use-ui-mode";
import { sitePublicQuery } from "@/lib/site-customize";

const SEEN_DEFAULTS_KEY = "scu-admin-defaults-ver";

/**
 * Applies admin-saved default UI style and color theme whenever an admin saves
 * a new defaultsVersion. Visitors can still switch manually afterward until the
 * next admin default change bumps the stamp.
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

  return null;
}
