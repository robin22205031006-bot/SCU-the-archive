import { useEffect, useMemo, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { EyeOff, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { useIsStaff } from "@/hooks/use-admin";
import { useReaderView } from "@/lib/role-view";
import { readSpoilerSettings, resetSealRuntime, SPOILER_SETTINGS_KEY } from "@/lib/spoiler-runtime";
import {
  sanitizeSpoilerSettings,
  SPOILER_DEFAULTS,
  type SpoilerScope,
  type SpoilerSettings,
} from "@/lib/spoiler-settings";

/**
 * Site-wide spoiler controls, one shared app_settings row for every UI style (Codex included).
 * "characters" blurs status, role, abilities and skills on character cards; "abilities" hides who
 * holds what; "archive" and "series" blur those pages; `seal` closes the story after one Chronicle
 * event (see src/lib/spoiler-settings.ts). Staff change them only in the Admin panel
 * (AdminSpoilers); everywhere else shows a read-only indicator.
 */
export type { SpoilerScope } from "@/lib/spoiler-settings";
export const SPOILER_QUERY_KEY = ["app-settings", SPOILER_SETTINGS_KEY] as const;

export function useSpoilerSettings(): SpoilerSettings {
  const { data } = useQuery({
    queryKey: SPOILER_QUERY_KEY,
    staleTime: 30_000,
    queryFn: readSpoilerSettings,
  });
  // Older cache entries (and tests) may hold the raw stored value.
  return useMemo(() => (data ? sanitizeSpoilerSettings(data) : SPOILER_DEFAULTS), [data]);
}

export function useSpoilerMask(scope: SpoilerScope): boolean {
  const on = useSpoilerSettings()[scope];
  useEffect(() => {
    const attr = `data-spoil-${scope}`;
    if (on) document.documentElement.setAttribute(attr, "");
    else document.documentElement.removeAttribute(attr);
    return () => document.documentElement.removeAttribute(attr);
  }, [on, scope]);
  return on;
}

/** Staff write (RLS: admins, and moderators for this key, per migration 0015). */
export async function saveSpoilerSettings(next: SpoilerSettings): Promise<SpoilerSettings> {
  const value = sanitizeSpoilerSettings(next);
  const { error } = await supabase.from("app_settings").upsert({
    key: SPOILER_SETTINGS_KEY,
    value: value as unknown as NonNullable<Json>,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
  return value;
}

/**
 * Read-only spoiler indicator (it replaced the per-page toggles): readers see it only while
 * something is hidden; staff always see it, as a link to the Admin panel where it is set.
 */
export function SpoilerToggle({ scope }: { scope: SpoilerScope }) {
  const isStaff = useIsStaff();
  const s = useSpoilerSettings();
  const on = useSpoilerMask(scope);
  const sealed = !!s.seal;
  if (!isStaff && !on && !sealed) return null;
  const label = on ? "Spoilers hidden" : sealed ? "Story sealed" : "Spoilers shown";
  const cls = `inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] ${on || sealed ? "border-accent/60 bg-accent/15 text-accent" : "border-border bg-secondary/40 text-muted-foreground"}`;
  const icon =
    sealed && !on ? <Lock className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />;
  if (!isStaff)
    return (
      <span className={cls} role="status" title="Set by the archive staff">
        {icon}
        {label}
      </span>
    );
  return (
    <Link
      to="/admin"
      hash="spoilers"
      className={`${cls} hover:text-foreground`}
      title="Spoiler masks and the story seal are set in the Admin panel"
    >
      {icon}
      {label} · Admin
    </Link>
  );
}

/**
 * Root: when the seal, the viewer's staff role or "view as reader" changes, drop the cached seal
 * and refresh the shared story queries so every open style re-reads sealed data.
 */
export function SealSync() {
  const qc = useQueryClient();
  const s = useSpoilerSettings();
  const staff = useIsStaff();
  const readerView = useReaderView();
  const sig = `${s.seal ?? ""}|${staff ? 1 : 0}|${readerView ? 1 : 0}`;
  const prev = useRef<string | null>(null);
  useEffect(() => {
    if (prev.current === null) {
      prev.current = sig;
      return;
    }
    if (prev.current === sig) return;
    prev.current = sig;
    resetSealRuntime();
    for (const queryKey of [["entities"], ["entity"], ["timeline"]])
      void qc.invalidateQueries({ queryKey });
  }, [sig, qc]);
  return null;
}
