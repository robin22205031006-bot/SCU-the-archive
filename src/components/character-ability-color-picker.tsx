import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Palette, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsAdmin } from "@/hooks/use-admin";
import {
  ABILITY_COLOR_PRESETS,
  applyCharacterAbilityColorPatch,
  characterAbilityColorsQuery,
  getCharacterAbilityColor,
  saveCharacterAbilityColors,
  useCharacterAbilityColors,
  type CharacterAbilityColor,
} from "@/lib/character-ability-colors";

/**
 * Compact admin-only popover for overriding an ability emblem's color
 * for a specific character (e.g., Wind = Green for Ethan, Blue for another holder).
 * Saves directly to `app_settings` (`char_ability_colors`) and mirrors locally so
 * every emblem style across Nexus, Classic, Manga, Minimal, and Codex updates live.
 */
export function CharacterAbilityColorPicker({
  characterName,
  abilityName,
  abilityLabel,
  className = "",
}: {
  characterName: string;
  abilityName: string;
  abilityLabel?: string | undefined;
  className?: string;
}) {
  const isAdmin = useIsAdmin();
  const qc = useQueryClient();
  const colorMap = useCharacterAbilityColors();
  const current = getCharacterAbilityColor(colorMap, characterName, abilityName, undefined, [
    abilityLabel,
  ]);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [primary, setPrimary] = useState(current?.primary ?? "#00ff88");
  const [secondary, setSecondary] = useState(current?.secondary ?? "#a8ffcf");

  if (!isAdmin || !characterName.trim() || !abilityName.trim()) return null;

  const persist = async (nextColor: CharacterAbilityColor | null) => {
    setSaving(true);
    try {
      const nextMap = applyCharacterAbilityColorPatch(colorMap, [
        { charName: characterName, abilityKey: abilityName, color: nextColor },
      ]);
      qc.setQueryData(characterAbilityColorsQuery.queryKey, nextMap);
      const res = await saveCharacterAbilityColors(nextMap);
      if (!res.ok) {
        toast.error(res.error || "Could not save ability color.");
        return;
      }
      await qc.invalidateQueries({ queryKey: characterAbilityColorsQuery.queryKey });
      toast.success(
        nextColor
          ? `${characterName}'s ${abilityLabel ?? abilityName} emblem set to ${nextColor.primary}`
          : `${characterName}'s ${abilityLabel ?? abilityName} color reset to default`,
      );
      if (nextColor) {
        setPrimary(nextColor.primary);
        setSecondary(nextColor.secondary ?? nextColor.primary);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setPrimary(current?.primary ?? "#00ff88");
          setSecondary(current?.secondary ?? current?.primary ?? "#a8ffcf");
        }
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          title={`Set ${characterName}'s color for ${abilityLabel ?? abilityName}`}
          aria-label={`Set ${characterName}'s color for ${abilityLabel ?? abilityName}`}
          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border/70 bg-background/80 text-muted-foreground transition hover:border-accent hover:text-foreground ${className}`}
        >
          {current ? (
            <span
              className="h-3.5 w-3.5 rounded-full border border-white/50"
              style={{
                background: `linear-gradient(135deg, ${current.primary}, ${current.secondary ?? current.primary})`,
              }}
            />
          ) : (
            <Palette className="h-3 w-3" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-64 space-y-3 p-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-foreground">{abilityLabel ?? abilityName}</p>
          <p className="text-[11px] text-muted-foreground">
            Emblem color for {characterName} across every style
          </p>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {ABILITY_COLOR_PRESETS.map((preset) => {
            const active = current?.primary?.toLowerCase() === preset.primary.toLowerCase();
            return (
              <button
                key={preset.id}
                type="button"
                disabled={saving}
                title={preset.label}
                aria-label={preset.label}
                onClick={() =>
                  void persist({
                    primary: preset.primary,
                    secondary: preset.secondary,
                    preset: preset.id,
                  })
                }
                className={`h-7 rounded-md border transition ${
                  active
                    ? "scale-105 border-white ring-2 ring-accent"
                    : "border-white/20 hover:scale-105"
                }`}
                style={{
                  background: `linear-gradient(135deg, ${preset.primary}, ${preset.secondary})`,
                }}
              />
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1 text-[10px] uppercase tracking-wider text-muted-foreground">
            <span>Primary</span>
            <span className="flex items-center gap-1.5 rounded border border-border bg-secondary/40 px-1.5 py-1">
              <input
                type="color"
                value={primary}
                onChange={(e) => setPrimary(e.target.value)}
                className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
              />
              <span className="font-mono text-[10px] text-foreground">{primary}</span>
            </span>
          </label>
          <label className="space-y-1 text-[10px] uppercase tracking-wider text-muted-foreground">
            <span>Secondary</span>
            <span className="flex items-center gap-1.5 rounded border border-border bg-secondary/40 px-1.5 py-1">
              <input
                type="color"
                value={secondary}
                onChange={(e) => setSecondary(e.target.value)}
                className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
              />
              <span className="font-mono text-[10px] text-foreground">{secondary}</span>
            </span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void persist({ primary, secondary, preset: "custom" })}
            className="flex-1 rounded-md bg-accent px-2.5 py-1.5 text-xs font-medium text-accent-foreground transition hover:opacity-90 disabled:opacity-50"
          >
            Apply color
          </button>
          {current && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void persist(null)}
              title="Reset to default color"
              aria-label="Reset to default color"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted-foreground transition hover:border-foreground hover:text-foreground disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
