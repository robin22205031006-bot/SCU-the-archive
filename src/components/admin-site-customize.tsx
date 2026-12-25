import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Megaphone, RotateCcw, Save, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { saveAppSetting } from "@/lib/app-settings-save";
import {
  announcementId,
  DEFAULT_SITE_PUBLIC,
  sanitizeSitePublic,
  SITE_PUBLIC_KEY,
  sitePublicQuery,
  splitTitle,
  type AnnouncementTone,
  type DefaultColorTheme,
  type DefaultUiMode,
  type SitePublicSettings,
} from "@/lib/site-customize";
import { entitiesQuery } from "@/lib/entities";
import { VISUAL_UI_MODES } from "@/hooks/use-ui-mode";

const TONES: Array<[AnnouncementTone, string]> = [
  ["info", "Info"],
  ["event", "Event"],
  ["warning", "Warning"],
];

/**
 * Admin → Customize: site branding and the announcement banner, with a live preview.
 * Saves one admin-only key (site_public); Reset deletes it so defaults apply.
 */
export function AdminSiteCustomize() {
  const qc = useQueryClient();
  const { data: rawSaved, isFetched } = useQuery(sitePublicQuery);
  const saved = rawSaved ? sanitizeSitePublic(rawSaved) : undefined;
  const { data: characters = [] } = useQuery(entitiesQuery(["character"]));
  const [draft, setDraft] = useState<SitePublicSettings | null>(null);
  const [charQuery, setCharQuery] = useState("");
  const [busy, setBusy] = useState<"save" | "reset" | null>(null);
  const [confirmKind, setConfirmKind] = useState<"discard" | "reset" | null>(null);
  const charById = useMemo(() => new Map(characters.map((c) => [c.id, c])), [characters]);
  const filteredChars = useMemo(() => {
    const q = charQuery.trim().toLowerCase();
    const list = q
      ? characters.filter(
          (c) => c.name.toLowerCase().includes(q) || (c.alias ?? "").toLowerCase().includes(q),
        )
      : characters;
    return list.slice(0, 60);
  }, [characters, charQuery]);
  useEffect(() => {
    if (isFetched && saved && !draft) setDraft(saved);
  }, [isFetched, saved, draft]);
  const d = draft ? sanitizeSitePublic(draft) : (saved ?? DEFAULT_SITE_PUBLIC);
  const set = (patch: Partial<SitePublicSettings>) => setDraft({ ...d, ...patch });
  const setA = (patch: Partial<SitePublicSettings["announcement"]>) =>
    setDraft({ ...d, announcement: { ...d.announcement, ...patch } });
  const dirty = !!draft && JSON.stringify(draft) !== JSON.stringify(saved);

  const save = async () => {
    setBusy("save");
    try {
      const defaultsChanged =
        !saved || d.defaultUiMode !== saved.defaultUiMode || d.defaultTheme !== saved.defaultTheme;
      const value = sanitizeSitePublic({
        ...d,
        defaultsVersion: defaultsChanged ? Date.now().toString(36) : saved.defaultsVersion,
        announcement: { ...d.announcement, id: announcementId(d.announcement.text) },
      });
      const savedNext = await saveAppSetting<SitePublicSettings & Record<string, unknown>>(
        SITE_PUBLIC_KEY,
        () => value as SitePublicSettings & Record<string, unknown>,
      );
      qc.setQueryData(sitePublicQuery.queryKey, savedNext);
      setDraft(savedNext);
      toast.success("Site settings saved. Visitors see them within a minute.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save site settings.");
    } finally {
      setBusy(null);
    }
  };

  const reset = async () => {
    setBusy("reset");
    try {
      const { error } = await supabase.from("app_settings").delete().eq("key", SITE_PUBLIC_KEY);
      if (error) throw error;
      qc.setQueryData(sitePublicQuery.queryKey, DEFAULT_SITE_PUBLIC);
      setDraft(DEFAULT_SITE_PUBLIC);
      toast.success("Site settings reset to defaults.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not reset site settings.");
    } finally {
      setBusy(null);
    }
  };

  const [lead, rest] = splitTitle(d.siteTitle);
  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="grid gap-4">
        <label className="grid gap-1.5 text-sm">
          <span className="text-xs text-muted-foreground">Site title</span>
          <Input
            value={d.siteTitle}
            maxLength={60}
            onChange={(e) => set({ siteTitle: e.target.value })}
          />
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="text-xs text-muted-foreground">Kicker (small line above the title)</span>
          <Input
            value={d.kicker}
            maxLength={40}
            onChange={(e) => set({ kicker: e.target.value })}
          />
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="text-xs text-muted-foreground">Tagline</span>
          <Textarea
            value={d.tagline}
            maxLength={200}
            rows={2}
            onChange={(e) => set({ tagline: e.target.value })}
          />
        </label>

        <fieldset className="grid gap-3 rounded-xl border border-border p-4">
          <legend className="flex items-center gap-2 px-1 text-sm">
            <Megaphone className="h-4 w-4 text-accent" aria-hidden="true" />
            Announcement banner
          </legend>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={d.announcement.enabled}
              onChange={(e) => setA({ enabled: e.target.checked })}
            />
            Show to everyone
          </label>
          <Textarea
            aria-label="Announcement message"
            placeholder="e.g. Season 4 dossiers are live!"
            value={d.announcement.text}
            maxLength={240}
            rows={2}
            onChange={(e) => setA({ text: e.target.value })}
          />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Banner tone">
            {TONES.map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setA({ tone: id })}
                aria-pressed={d.announcement.tone === id}
                className={`rounded-full border px-3 py-1 text-xs ${d.announcement.tone === id ? "border-accent bg-accent/10 text-foreground" : "border-border text-muted-foreground"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              aria-label="Link path"
              placeholder="Link path, e.g. /series"
              value={d.announcement.linkTo}
              onChange={(e) => setA({ linkTo: e.target.value })}
            />
            <Input
              aria-label="Link label"
              placeholder="Link label, e.g. Read now"
              value={d.announcement.linkLabel}
              maxLength={30}
              onChange={(e) => setA({ linkLabel: e.target.value })}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Links must stay inside the archive (start with “/”). Readers can dismiss the banner; a
            new message shows again.
          </p>
        </fieldset>

        <fieldset className="grid gap-3 rounded-xl border border-border p-4">
          <legend className="px-1 text-sm">Defaults &amp; Accents</legend>
          <p className="text-xs text-muted-foreground">
            Saving a new default UI style or theme updates all visitors on their next load; they can
            still switch afterward.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs">
              <span className="text-muted-foreground">Default UI style</span>
              <select
                value={d.defaultUiMode}
                onChange={(e) => set({ defaultUiMode: e.target.value as DefaultUiMode })}
                className="h-9 rounded-md border border-input bg-background px-2 text-sm"
              >
                {VISUAL_UI_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-xs">
              <span className="text-muted-foreground">Default theme</span>
              <select
                value={d.defaultTheme}
                onChange={(e) => set({ defaultTheme: e.target.value as DefaultColorTheme })}
                className="h-9 rounded-md border border-input bg-background px-2 text-sm"
              >
                <option value="dark">Dark</option>
                <option value="light">Light</option>
                <option value="system">System</option>
              </select>
            </label>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {VISUAL_UI_MODES.map((m) => {
              const color = d.perStyleAccents[m.id];
              return (
                <label key={m.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-muted-foreground">{m.label}</span>
                  <span className="flex items-center gap-1">
                    <input
                      type="color"
                      aria-label={`${m.label} accent color`}
                      value={color ?? "#f59e0b"}
                      onChange={(e) =>
                        set({
                          perStyleAccents: {
                            ...d.perStyleAccents,
                            [m.id]: e.target.value,
                          },
                        })
                      }
                      className="h-7 w-9 cursor-pointer rounded border border-border bg-background p-0.5"
                    />
                    {color && (
                      <button
                        type="button"
                        className="text-[10px] text-muted-foreground hover:text-foreground"
                        onClick={() => {
                          const next = { ...d.perStyleAccents };
                          delete next[m.id];
                          set({ perStyleAccents: next });
                        }}
                      >
                        Reset
                      </button>
                    )}
                  </span>
                </label>
              );
            })}
          </div>
          {Object.keys(d.perStyleAccents).length > 0 && (
            <div className="flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => set({ perStyleAccents: {} })}
              >
                Reset all accents
              </Button>
            </div>
          )}
        </fieldset>

        <fieldset className="grid gap-2.5 rounded-xl border border-border p-4">
          <legend className="px-1 text-sm">
            Featured characters ({d.featuredCharacterIds.length}/8)
          </legend>
          <p className="text-xs text-muted-foreground">
            Shown in the Spotlight grid on the home page. Search to pick from all{" "}
            {characters.length} characters.
          </p>
          {d.featuredCharacterIds.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pb-1">
              {d.featuredCharacterIds.map((id) => {
                const c = charById.get(id);
                return (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1 rounded-full border border-accent bg-accent/15 px-2.5 py-1 text-xs font-medium text-foreground"
                  >
                    {c?.name ?? id}
                    <button
                      type="button"
                      aria-label={`Remove ${c?.name ?? id} from featured`}
                      onClick={() =>
                        set({
                          featuredCharacterIds: d.featuredCharacterIds.filter((x) => x !== id),
                        })
                      }
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              aria-label="Search featured characters"
              placeholder="Search characters by name or alias…"
              value={charQuery}
              onChange={(e) => setCharQuery(e.target.value)}
              className="h-8 pl-8 text-xs"
            />
          </div>
          <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto pt-1">
            {filteredChars.map((c) => {
              const selected = d.featuredCharacterIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={selected}
                  disabled={!selected && d.featuredCharacterIds.length >= 8}
                  onClick={() =>
                    set({
                      featuredCharacterIds: selected
                        ? d.featuredCharacterIds.filter((id) => id !== c.id)
                        : [...d.featuredCharacterIds, c.id],
                    })
                  }
                  className={`rounded-full border px-2.5 py-1 text-xs transition ${
                    selected
                      ? "border-accent bg-accent/15 text-foreground"
                      : "border-border text-muted-foreground hover:border-accent/50 disabled:opacity-40"
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
            {filteredChars.length === 0 && (
              <div className="flex flex-wrap items-center gap-2 py-2">
                <p className="text-xs text-muted-foreground">No matching characters found.</p>
                {charQuery.trim() && (
                  <button
                    type="button"
                    className="text-xs font-medium text-accent hover:underline"
                    onClick={() => setCharQuery("")}
                  >
                    Clear search
                  </button>
                )}
              </div>
            )}
          </div>
        </fieldset>

        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void save()} disabled={!dirty || busy !== null}>
            {busy === "save" ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            Save
          </Button>
          <Button
            variant="secondary"
            onClick={() => setConfirmKind("discard")}
            disabled={!dirty || busy !== null}
          >
            Discard changes
          </Button>
          <Button variant="ghost" onClick={() => setConfirmKind("reset")} disabled={busy !== null}>
            {busy === "reset" ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            )}
            Reset to defaults
          </Button>
        </div>
      </div>

      <div aria-label="Live preview" className="grid content-start gap-3">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Live preview</p>
        <div className="glass rounded-2xl border border-border p-6">
          <p className="text-[11px] uppercase tracking-[0.3em] text-accent">{d.kicker}</p>
          <p className="mt-3 text-4xl font-medium leading-[0.95]">
            {lead}
            {rest && (
              <>
                <br />
                <em className="text-muted-foreground">{rest}</em>
              </>
            )}
          </p>
          <p className="mt-3 text-sm text-muted-foreground">{d.tagline}</p>
        </div>
        {d.announcement.enabled && d.announcement.text && (
          <div className="glass flex items-center gap-3 rounded-2xl border border-accent/50 px-4 py-2.5 text-sm">
            <Megaphone className="h-4 w-4 text-accent" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              {d.announcement.text}
              {d.announcement.linkTo && (
                <span className="font-medium text-accent">
                  {" "}
                  {d.announcement.linkLabel || "Open"}
                </span>
              )}
            </span>
          </div>
        )}
      </div>
      <ConfirmDialog
        open={confirmKind === "discard"}
        onOpenChange={(open) => {
          if (!open) setConfirmKind(null);
        }}
        variant="warning"
        title="Discard unsaved site changes?"
        description="Your unsaved edits to branding and the announcement banner will revert to the last saved version."
        confirmLabel="Discard changes"
        onConfirm={() => {
          setDraft(saved ?? DEFAULT_SITE_PUBLIC);
          setConfirmKind(null);
        }}
      />
      <ConfirmDialog
        open={confirmKind === "reset"}
        onOpenChange={(open) => {
          if (!open) setConfirmKind(null);
        }}
        variant="destructive"
        title="Reset site customization to defaults?"
        description="This removes your saved public branding and announcement banner settings for all visitors."
        confirmLabel="Reset to defaults"
        busy={busy === "reset"}
        busyLabel="Resetting…"
        onConfirm={async () => {
          await reset();
          setConfirmKind(null);
        }}
      />
    </section>
  );
}
