import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, SlidersHorizontal, Trash2, Type } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTypography } from "@/hooks/use-typography";
import { isAllowedGoogleFontUrl, saveAppSetting } from "@/lib/app-settings-save";
import {
  CARD_EFFECTS,
  CURATED_FONTS,
  SECTION_KEYS,
  UI_MODES,
  type SectionKey,
  type TypographySettings,
} from "@/lib/typography";

const WEIGHTS = [300, 400, 500, 600, 700, 800];
const FONT_SIZE_STEPS = 10;

function FontPicker({
  label,
  value,
  onChange,
  extra,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  extra: string[];
}) {
  const options = Array.from(new Set([...CURATED_FONTS, ...extra])).sort();
  return (
    <label className="grid gap-1.5">
      <span className="text-xs uppercase tracking-widest text-muted-foreground">{label}</span>
      <select
        className="h-9 rounded-md border bg-background px-3 text-sm"
        value={options.includes(value) ? value : "__custom__"}
        onChange={(e) => {
          if (e.target.value !== "__custom__") onChange(e.target.value);
        }}
      >
        {!options.includes(value) && value && <option value="__custom__">{value} (custom)</option>}
        {options.map((f) => (
          <option key={f} value={f}>
            {f}
          </option>
        ))}
      </select>
      <Input
        placeholder="Or type any font family name"
        defaultValue={options.includes(value) ? "" : value}
        onBlur={(e) => {
          const v = e.target.value.trim();
          if (v) onChange(v);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            const v = (e.target as HTMLInputElement).value.trim();
            if (v) onChange(v);
          }
        }}
        className="glass h-9 rounded-full text-xs"
      />
    </label>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | undefined;
  onChange: (v: string | undefined) => void;
}) {
  return (
    <label className="grid gap-1">
      <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</span>
      <span className="flex items-center gap-1.5">
        <input
          type="color"
          value={value ?? "#e4e4e7"}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-10 cursor-pointer rounded-md border border-border bg-background p-0.5"
          aria-label={label}
        />
        <button
          type="button"
          onClick={() => onChange(undefined)}
          className={`rounded-md border px-2 py-1 text-[10px] ${value ? "border-border text-muted-foreground" : "border-accent/50 text-accent"}`}
        >
          {value ? "Reset" : "Default"}
        </button>
      </span>
    </label>
  );
}

/** Unified Typography & Appearance panel sharing one draft over `app_settings['ui_typography']`. */
export function AdminTypography() {
  const qc = useQueryClient();
  const { settings, reload } = useTypography();
  const [draft, setDraft] = useState<TypographySettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [newFontName, setNewFontName] = useState("");
  const [newFontUrl, setNewFontUrl] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const s = draft ?? settings;
  const set = (patch: Partial<TypographySettings>) => setDraft({ ...s, ...patch });
  const setSection = (
    key: SectionKey,
    patch: Partial<TypographySettings["sections"][SectionKey]>,
  ) => set({ sections: { ...s.sections, [key]: { ...s.sections[key], ...patch } } });

  const customNames = s.customFonts.map((f) => f.name);

  // Map baseScale (0.8–1.5) onto 10 discrete steps (single source of truth for text scaling).
  const scaleStep = Math.min(
    FONT_SIZE_STEPS - 1,
    Math.max(0, Math.round((((s.baseScale ?? 1) - 0.8) / 0.7) * (FONT_SIZE_STEPS - 1))),
  );
  const setScaleStep = (i: number) =>
    set({ baseScale: +(0.8 + (i / (FONT_SIZE_STEPS - 1)) * 0.7).toFixed(2) });

  const addFont = () => {
    const name = newFontName.trim();
    const url = newFontUrl.trim();
    if (!name || !url) return;
    if (!isAllowedGoogleFontUrl(url)) {
      toast.error("Custom font URLs must use https://fonts.googleapis.com/...");
      return;
    }
    set({ customFonts: [...s.customFonts, { name, url }] });
    setNewFontName("");
    setNewFontUrl("");
  };

  const save = async () => {
    setSaving(true);
    try {
      const invalid = s.customFonts.find((f) => f.url.trim() && !isAllowedGoogleFontUrl(f.url));
      if (invalid) {
        toast.error(`Font "${invalid.name}" must use https://fonts.googleapis.com/...`);
        return;
      }
      const patch: Partial<TypographySettings> = {
        bodyFont: s.bodyFont,
        displayFont: s.displayFont,
        baseScale: s.baseScale,
        headingWeight: s.headingWeight,
        customFonts: s.customFonts,
        sections: s.sections,
        uiMode: s.uiMode,
        cardEffect: s.cardEffect,
        density: s.density,
        cardRadius: s.cardRadius,
        smoothMotion: s.smoothMotion,
        boldFocus: s.boldFocus,
        brightness: s.brightness,
        contrast: s.contrast,
        saturation: s.saturation,
        hue: s.hue,
        glow: s.glow,
      };
      await saveAppSetting<TypographySettings & Record<string, unknown>>("ui_typography", patch);
      toast.success("Typography & appearance saved — applied instantly.");
      setDraft(null);
      reload();
      qc.invalidateQueries({ queryKey: ["app-settings"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Settings could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="glass rounded-2xl p-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-2xl">
            <Type className="h-5 w-5 text-accent" />
            Typography &amp; Appearance
          </h2>
          <p className="text-xs text-muted-foreground">
            Fonts, colors, card effects, density, motion, and display tuning in one saved profile.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {draft && (
            <Button variant="secondary" size="sm" onClick={() => setConfirmDiscard(true)}>
              Discard
            </Button>
          )}
          <Button size="sm" onClick={save} disabled={saving || !draft}>
            {saving ? "Saving…" : "Save settings"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6">
        {/* Typography */}
        <div className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <FontPicker
              label="Body font"
              value={s.bodyFont}
              onChange={(v) => set({ bodyFont: v })}
              extra={customNames}
            />
            <FontPicker
              label="Display / heading font"
              value={s.displayFont}
              onChange={(v) => set({ displayFont: v })}
              extra={customNames}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5">
              <span className="text-xs uppercase tracking-widest text-muted-foreground">
                Base text scale — {Math.round((s.baseScale ?? 1) * 100)}% (step {scaleStep + 1}/
                {FONT_SIZE_STEPS})
              </span>
              <input
                type="range"
                min={0}
                max={FONT_SIZE_STEPS - 1}
                value={scaleStep}
                onChange={(e) => setScaleStep(Number(e.target.value))}
                className="accent-[var(--accent)]"
              />
            </label>
            <label className="grid gap-1.5">
              <span className="text-xs uppercase tracking-widest text-muted-foreground">
                Heading weight
              </span>
              <select
                className="h-9 rounded-md border bg-background px-3 text-sm"
                value={s.headingWeight}
                onChange={(e) => set({ headingWeight: Number(e.target.value) })}
              >
                {WEIGHTS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-2">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              Custom Google Font imports
            </p>
            {s.customFonts.map((f, i) => (
              <div key={i} className="flex items-center gap-2 text-xs">
                <span className="min-w-0 flex-1 truncate">
                  {f.name} — <span className="text-muted-foreground">{f.url}</span>
                </span>
                <button
                  type="button"
                  aria-label={`Remove font ${f.name}`}
                  onClick={() => set({ customFonts: s.customFonts.filter((_, j) => j !== i) })}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                placeholder="Family name (e.g. Syne)"
                value={newFontName}
                onChange={(e) => setNewFontName(e.target.value)}
                className="glass h-9 rounded-full text-xs"
              />
              <Input
                placeholder="https://fonts.googleapis.com/css2?family=..."
                value={newFontUrl}
                onChange={(e) => setNewFontUrl(e.target.value)}
                className="glass h-9 rounded-full text-xs"
              />
              <Button
                size="sm"
                variant="secondary"
                onClick={addFont}
                disabled={!newFontName.trim() || !newFontUrl.trim()}
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Only HTTPS links from <code>fonts.googleapis.com</code> are accepted.
            </p>
          </div>
        </div>

        {/* Appearance & Display Tuning */}
        <div className="grid gap-5 border-t border-border/60 pt-5 sm:grid-cols-2">
          <div className="flex items-center gap-2 sm:col-span-2">
            <SlidersHorizontal className="h-4 w-4 text-accent" />
            <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Surface, Density &amp; Motion
            </h3>
          </div>
          <div className="grid gap-1.5 sm:col-span-2">
            <Label>Global UI/UX preset</Label>
            <div className="grid gap-2 sm:grid-cols-3">
              {UI_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => set({ uiMode: m.id })}
                  className={`rounded-xl border p-3 text-left text-sm transition-all ${s.uiMode === m.id ? "border-accent bg-accent/10 glow-ring" : "border-border hover:border-accent/50"}`}
                >
                  <span className="block font-medium">{m.label}</span>
                  <span className="mt-1 block text-[11px] text-muted-foreground">{m.desc}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label>Card surface effect</Label>
            <select
              value={s.cardEffect ?? "glass"}
              onChange={(e) =>
                set({ cardEffect: e.target.value as TypographySettings["cardEffect"] })
              }
              className="h-9 rounded-md border border-input bg-background px-2 text-sm"
            >
              {CARD_EFFECTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1.5">
            <Label>Layout density</Label>
            <select
              value={s.density ?? "standard"}
              onChange={(e) => set({ density: e.target.value as TypographySettings["density"] })}
              className="h-9 rounded-md border border-input bg-background px-2 text-sm capitalize"
            >
              <option value="relaxed">Relaxed</option>
              <option value="standard">Standard</option>
              <option value="tight">Tight</option>
            </select>
          </div>
          <div className="grid gap-1.5 sm:col-span-2">
            <Label>Card corner radius — {s.cardRadius ?? 16}px</Label>
            <input
              type="range"
              min={4}
              max={16}
              value={s.cardRadius ?? 16}
              onChange={(e) => set({ cardRadius: Number(e.target.value) })}
              className="h-1.5 w-full accent-[var(--accent)]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={s.smoothMotion !== false}
                onChange={(e) => set({ smoothMotion: e.target.checked })}
                className="accent-[var(--accent)]"
              />
              Smooth animations
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={s.boldFocus !== false}
                onChange={(e) => set({ boldFocus: e.target.checked })}
                className="accent-[var(--accent)]"
              />
              Bold focus rings
            </label>
          </div>
          {(
            [
              ["brightness", "Brightness"],
              ["contrast", "Contrast"],
              ["saturation", "Saturation"],
              ["hue", "Hue tint"],
              ["glow", "Glow intensity"],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="grid gap-1.5">
              <Label>
                {label} — {key === "hue" ? `${s[key] ?? 0}°` : `${s[key] ?? 100}%`}
              </Label>
              <input
                type="range"
                min={key === "hue" ? -180 : 0}
                max={key === "hue" ? 180 : 200}
                value={s[key] ?? (key === "hue" ? 0 : 100)}
                onChange={(e) =>
                  set({ [key]: Number(e.target.value) } as Partial<TypographySettings>)
                }
                className="h-1.5 w-full accent-[var(--accent)]"
              />
            </div>
          ))}
        </div>

        {/* Per-section color overrides */}
        <div className="grid gap-3 border-t border-border/60 pt-5">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">
            Per-section colors (optional overrides)
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {SECTION_KEYS.map(({ key, label }) => (
              <div key={key} className="grid gap-2 rounded-xl bg-secondary/40 p-3">
                <p className="text-xs font-medium">{label}</p>
                <div className="flex gap-4">
                  <ColorField
                    label="Text"
                    value={s.sections[key].text}
                    onChange={(v) => setSection(key, { text: v })}
                  />
                  <ColorField
                    label="Accent"
                    value={s.sections[key].accent}
                    onChange={(v) => setSection(key, { accent: v })}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        variant="warning"
        title="Discard typography & appearance changes?"
        description="Unsaved font, color, surface, and motion overrides will revert to the saved settings."
        confirmLabel="Discard changes"
        onConfirm={() => {
          setDraft(null);
          setConfirmDiscard(false);
        }}
      />
    </section>
  );
}
