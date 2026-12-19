import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Switch } from "@/components/ui/switch";
import { codexEditsQuery } from "@/lib/codex-edits";
import { resetSealRuntime } from "@/lib/spoiler-runtime";
import { saveSpoilerSettings, SPOILER_QUERY_KEY, useSpoilerSettings } from "@/lib/spoiler-mask";
import {
  computeSeal,
  sealOptions,
  type SpoilerScope,
  type SpoilerSettings,
} from "@/lib/spoiler-settings";

const MASKS: Array<{ key: SpoilerScope; label: string; hint: string }> = [
  {
    key: "characters",
    label: "Character details",
    hint: "Blurs status, role, abilities and skills on character cards and dossiers.",
  },
  { key: "abilities", label: "Ability holders", hint: "Hides who holds each ability." },
  { key: "archive", label: "Archive", hint: "Blurs the archive pages and archive-only events." },
  { key: "series", label: "Series and seasons", hint: "Hides season rosters and season dossiers." },
];

/**
 * Admin panel: the one place spoiler masks and the story seal are set. The same app_settings row
 * drives Classic, Minimal, Nexus, Manga and the Codex, so readers see identical rules everywhere.
 */
export function AdminSpoilers() {
  const qc = useQueryClient();
  const current = useSpoilerSettings();
  const edits = useQuery(codexEditsQuery).data ?? null;
  const [draft, setDraft] = useState<SpoilerSettings>(current);
  const [saving, setSaving] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  useEffect(() => setDraft(current), [current]);
  const groups = useMemo(() => sealOptions(edits), [edits]);
  const preview = useMemo(() => computeSeal(draft.seal, edits), [draft.seal, edits]);
  const dirty = JSON.stringify(draft) !== JSON.stringify(current);

  const save = async () => {
    setSaving(true);
    try {
      const value = await saveSpoilerSettings(draft);
      qc.setQueryData(SPOILER_QUERY_KEY, value);
      resetSealRuntime();
      for (const queryKey of [["entities"], ["entity"], ["timeline"], ["app-settings"]])
        void qc.invalidateQueries({ queryKey });
      toast.success("Spoiler settings saved for every interface");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "The spoiler settings could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div id="spoilers" className="grid gap-5">
      <p className="text-sm text-muted-foreground">
        These apply to every interface (Classic, Minimal, Nexus, Manga and the Codex). Readers
        cannot change them; staff always see everything.
      </p>
      <fieldset className="grid gap-3">
        <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
          Spoiler masks
        </legend>
        {MASKS.map((m) => (
          <label
            key={m.key}
            className="flex items-start justify-between gap-4 rounded-xl border border-border/60 px-4 py-3"
          >
            <span className="min-w-0">
              <span className="block text-sm font-medium">{m.label}</span>
              <span className="block text-xs text-muted-foreground">{m.hint}</span>
            </span>
            <Switch
              checked={draft[m.key]}
              onCheckedChange={(v) => setDraft((d) => ({ ...d, [m.key]: v }))}
              aria-label={m.label}
            />
          </label>
        ))}
      </fieldset>
      <div className="grid gap-2">
        <label
          htmlFor="spoiler-seal"
          className="text-xs font-semibold uppercase tracking-[0.18em] text-accent"
        >
          Story seal
        </label>
        <p className="text-xs text-muted-foreground">
          Readers see the Chronicle only up to this event. Later events are sealed, people who first
          appear later are hidden, and later deaths are not shown yet.
        </p>
        <select
          id="spoiler-seal"
          className="h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm"
          value={draft.seal ?? ""}
          onChange={(e) => setDraft((d) => ({ ...d, seal: e.target.value || null }))}
        >
          <option value="">No seal: the whole story is open</option>
          {groups.map((g) => (
            <optgroup key={g.era} label={g.era}>
              {g.events.map((ev) => (
                <option key={ev.key} value={ev.key}>
                  {`${ev.index + 1}. ${ev.title}${ev.when ? ` (${ev.when})` : ""}`}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <p className="text-xs text-muted-foreground" role="status">
          {draft.seal && !preview
            ? "That event is no longer in the Chronicle, so nothing is sealed. Pick another event."
            : preview
              ? `Open: ${preview.index + 1} of ${preview.total} events. Sealed: ${preview.total - preview.index - 1} events and ${preview.unseen.size} people.`
              : "Nothing is sealed."}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void save()} disabled={!dirty || saving}>
          {saving ? "Saving…" : "Save spoiler settings"}
        </Button>
        <Button variant="ghost" onClick={() => setConfirmDiscard(true)} disabled={!dirty || saving}>
          Discard changes
        </Button>
      </div>
      <ConfirmDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        variant="warning"
        title="Discard spoiler setting changes?"
        description="Unsaved edits to spoiler masks and the story seal will revert to the active settings."
        confirmLabel="Discard changes"
        onConfirm={() => {
          setDraft(current);
          setConfirmDiscard(false);
        }}
      />
    </div>
  );
}
