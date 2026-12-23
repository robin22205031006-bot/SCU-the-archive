import { ensureArchiveCard } from "@/lib/story-writes";
import { invalidateArchive } from "@/lib/archive-sync";
import { broadcastSync } from "@/lib/realtime-sync";
import { isCodexRelation } from "@/lib/codex-canon";
import { isCanonOnlyId } from "@/lib/story-dataset";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useIsAdmin } from "@/hooks/use-admin";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { sfx } from "@/lib/scu-audio";
import {
  CHARACTER_STATUSES,
  ENTITY_RELATION_OPTIONS,
  GROUP_LINK_KINDS,
  GROUP_STATUSES,
  describeEntityRelation,
  entitiesQuery,
  entityRelationsQuery,
  fileToDataUrl,
  resolveEntityRelationEdge,
  type Entity,
} from "@/lib/entities";
import { COMBAT_STATS, getCombatStats, splitStats, type CombatStats } from "@/lib/combat-stats";
import { mergeLocks } from "@/lib/lore-merge";
import {
  labelFromModelFilename,
  readCharacter3dAvatars,
  uploadModel3d,
  type Avatar3dEntry,
} from "@/lib/models-3d";
import { AbilityPicker } from "./ability-picker";
import { CARD_THEMES } from "./ability-canvas";
import { ANIMATION_LABELS, ANIMATION_STYLES, CHARACTER_TIERS } from "@/lib/character-tier";

type Kind = Entity["kind"];
const FIELDS = [
  "name",
  "alias",
  "role",
  "status",
  "category",
  "description",
  "image_url",
  "model_3d_url",
  "stats",
  "sketches",
  "abilities",
  "character_tier",
  "animation_style",
  "theme_color",
  "accent_glow",
  "theme_song_url",
  "card_theme",
  "parent_id",
] as const;

function Chips({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(value === s ? "" : s)}
          className={`rounded-full border px-3 py-1 text-xs ${value === s ? "border-accent bg-accent text-accent-foreground" : "text-muted-foreground"}`}
        >
          {s}
        </button>
      ))}
    </div>
  );
}

export function EntityDialog({
  open,
  onOpenChange,
  entity,
  defaultKind,
  allowedKinds,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  entity?: Entity | null;
  defaultKind: Kind;
  allowedKinds: Kind[];
  onSaved?: (saved: { id?: string; category: string | null }) => void;
}) {
  const qc = useQueryClient();
  const [kind, setKind] = useState<Kind>(entity?.kind ?? defaultKind);
  const [form, setForm] = useState({
    name: entity?.name ?? "",
    alias: entity?.alias ?? "",
    role: entity?.role ?? "",
    status: entity?.status ?? (defaultKind === "character" ? "Alive" : "Active"),
    category: entity?.category ?? "",
    description: entity?.description ?? "",
    image_url: entity?.image_url ?? "",
    real_name: String((entity?.stats as Record<string, unknown> | null)?.["real_name"] ?? ""),
    bloodline: String((entity?.stats as Record<string, unknown> | null)?.["bloodline"] ?? ""),
    stats: entity
      ? Object.entries((entity.stats as Record<string, string>) ?? {})
          .filter(
            ([k]) =>
              k !== "real_name" && k !== "bloodline" && k !== "dossier" && k !== "avatars_3d",
          )
          .map(([k, v]) => `${k}: ${v}`)
          .join("\n")
      : "",
    sketches: entity?.sketches ?? [],
    model_3d_url: entity?.model_3d_url ?? "",
    parent_id: entity?.parent_id ?? "",
    abilities: entity?.abilities ?? [],
    character_tier: entity?.character_tier ?? "",
    animation_style: entity?.animation_style ?? "",
    theme_color: entity?.theme_color ?? "",
    accent_glow: entity?.accent_glow ?? "",
    theme_song_url: entity?.theme_song_url ?? "",
    card_theme: entity?.card_theme ?? "",
  });
  const [avatars3d, setAvatars3d] = useState<Avatar3dEntry[]>(() => readCharacter3dAvatars(entity));
  const [uploading3d, setUploading3d] = useState(false);
  const [relTarget, setRelTarget] = useState("");
  const [relType, setRelType] = useState<string>(ENTITY_RELATION_OPTIONS[0].value);
  const [relLabel, setRelLabel] = useState("");
  const isAdmin = useIsAdmin();
  const [sketchUrl, setSketchUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingRel, setDeletingRel] = useState<{ id: string; label: string } | null>(null);
  const [deletingRelBusy, setDeletingRelBusy] = useState(false);
  const isChar = kind === "character";
  const [combat, setCombat] = useState<CombatStats>(
    () =>
      getCombatStats(entity?.stats) ?? {
        power: 0,
        agility: 0,
        tactical_iq: 0,
        clan_mastery: 0,
        weapon_proficiency: 0,
      },
  );

  // Existing sectors for this entity type — admins can also type a custom one.
  const kindsKey = [...allowedKinds].sort().join(",");
  const { data: existingCategories } = useQuery({
    queryKey: ["entity-categories", kindsKey],
    queryFn: async () => {
      const { data } = await supabase.from("entities").select("category").in("kind", allowedKinds);
      return [
        ...new Set(
          (data ?? [])
            .map((e) => e.category)
            .filter((c): c is string => typeof c === "string" && c.trim().length > 0),
        ),
      ].sort();
    },
  });
  // Parent-organization candidates for group kinds, and character candidates for relationships.
  const { data: parentCandidates } = useQuery({
    ...entitiesQuery(GROUP_LINK_KINDS),
    enabled: open && !isChar,
  });
  const { data: allRels } = useQuery({
    ...entityRelationsQuery,
    enabled: open && isChar && !!entity,
  });
  const rels = entity
    ? (allRels ?? []).filter((r) => r.source_id === entity.id || r.target_id === entity.id)
    : [];
  const { data: charCandidates } = useQuery({
    ...entitiesQuery(["character"]),
    enabled: open && isChar && !!entity,
  });

  const addRelationship = async () => {
    if (!entity || !relTarget || !relType) return;
    let selfId = entity.id;
    let otherId = relTarget;
    try {
      selfId = await ensureArchiveCard(entity.id);
      if (isCanonOnlyId(relTarget)) otherId = await ensureArchiveCard(relTarget);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not prepare archive cards.");
      return;
    }
    if (selfId === otherId) {
      toast.error("Choose a different character.");
      return;
    }
    const edge = resolveEntityRelationEdge(selfId, otherId, relType);
    const { error } = await supabase
      .from("entity_relations")
      .upsert(
        {
          source_id: edge.source_id,
          target_id: edge.target_id,
          rel: edge.rel,
          label: relLabel.trim() || null,
        },
        { onConflict: "source_id,target_id,rel" },
      );
    if (error) {
      toast.error(error.message);
      return;
    }
    sfx.add();
    toast.success("Relationship saved");
    setRelTarget("");
    setRelLabel("");
    await invalidateArchive(qc);
    broadcastSync("entities");
  };

  const removeRelationship = async () => {
    if (!isAdmin || !deletingRel || deletingRelBusy) return;
    if (isCodexRelation({ id: deletingRel.id })) {
      toast.error("Codex canon links cannot be deleted here.");
      setDeletingRel(null);
      return;
    }
    setDeletingRelBusy(true);
    try {
      const { error } = await supabase
        .from("entity_relations")
        .delete()
        .eq("id", deletingRel.id);
      if (error) toast.error(error.message);
      else {
        sfx.remove();
        toast.success("Relationship removed");
        setDeletingRel(null);
        await invalidateArchive(qc);
        broadcastSync("entities");
      }
    } finally {
      setDeletingRelBusy(false);
    }
  };

  const set =
    (k: "name" | "alias" | "role" | "description" | "stats" | "real_name" | "bloodline") =>
    (e: { target: { value: string } }) =>
      setForm({ ...form, [k]: e.target.value });

  const save = async () => {
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }
    setSaving(true);
    const parsed = Object.fromEntries(
      form.stats
        .split("\n")
        .map((l) => l.split(":"))
        .filter((p) => p.length >= 2 && (p[0] ?? "").trim())
        .map(([k, ...v]) => [(k ?? "").trim(), v.join(":").trim()]),
    );
    const { custom } = splitStats(parsed);
    const normalizedAvatars = avatars3d.filter((a) => a.url.trim().length > 0);
    const primaryModel3dUrl = form.model_3d_url.trim() || normalizedAvatars[0]?.url || null;
    const stats: Json = (isChar
      ? {
          ...custom,
          // Keep per-season Nexus dossier data, which is edited from the dossier page.
          ...((entity?.stats as Record<string, unknown> | null)?.["dossier"]
            ? { dossier: (entity!.stats as Record<string, string>)["dossier"] as string }
            : {}),
          ...(normalizedAvatars.length > 0 ? { avatars_3d: normalizedAvatars } : {}),
          ...(form.real_name.trim() ? { real_name: form.real_name.trim() } : {}),
          ...(form.bloodline.trim() ? { bloodline: form.bloodline.trim() } : {}),
          ...Object.fromEntries(
            COMBAT_STATS.filter(({ key }) => combat[key] > 0).map(({ key }) => [key, combat[key]]),
          ),
        }
      : parsed) as unknown as NonNullable<Json>;
    const row = {
      kind,
      name: form.name.trim(),
      alias: form.alias || null,
      role: form.role || null,
      status: form.status,
      category: form.category.trim() || null,
      description: form.description,
      image_url: form.image_url || null,
      model_3d_url: isChar ? primaryModel3dUrl : null,
      stats,
      sketches: form.sketches,
      abilities: isChar ? form.abilities : (entity?.abilities ?? []),
      parent_id: isChar ? null : form.parent_id || null,
      ...(isChar
        ? {
            character_tier: form.character_tier || null,
            animation_style: form.animation_style || null,
            theme_color: form.theme_color || null,
            accent_glow: form.accent_glow || null,
            theme_song_url: form.theme_song_url || null,
            card_theme: form.card_theme || null,
          }
        : {}),
    };
    let error;
    if (entity) {
      const changed = FIELDS.filter(
        (f) =>
          f in row &&
          JSON.stringify((entity as unknown as Record<string, unknown>)[f] ?? "") !==
            JSON.stringify((row as unknown as Record<string, unknown>)[f] ?? ""),
      );
      // a canon-only card (no archive row yet) gets its archive row on the first staff edit
      let targetId = entity.id;
      try {
        targetId = await ensureArchiveCard(entity.id);
      } catch (e) {
        error = { message: e instanceof Error ? e.message : "Could not create the archive card." };
      }
      if (!error)
        ({ error } = await supabase
          .from("entities")
          .update({
            ...row,
            locked_fields: mergeLocks(entity.locked_fields, changed),
            updated_at: new Date().toISOString(),
          })
          .eq("id", targetId));
    } else {
      ({ error } = await supabase.from("entities").insert({ ...row, locked_fields: [...FIELDS] }));
    }
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (entity) sfx.click();
    else sfx.add();
    toast.success(entity ? "Saved" : "Created");
    await invalidateArchive(qc);
    broadcastSync("entities");
    onSaved?.({ ...(entity ? { id: entity.id } : {}), category: row.category });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {entity ? `Edit ${entity.name}` : "New entry"}
          </DialogTitle>
        </DialogHeader>
        <div className="grid gap-4">
          {allowedKinds.length > 1 && (
            <div className="grid gap-1.5">
              <Label>Type</Label>
              <select
                className="h-9 rounded-md border bg-background px-3 text-sm capitalize"
                value={kind}
                onChange={(e) => setKind(e.target.value as Kind)}
              >
                {allowedKinds.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grid gap-1.5">
            <Label>{isChar ? "In-story name (shown on card)" : "Name"}</Label>
            <Input value={form.name} onChange={set("name")} />
          </div>
          {isChar && (
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>Real name</Label>
                <Input value={form.real_name} onChange={set("real_name")} />
              </div>
              <div className="grid gap-1.5">
                <Label>Bloodline</Label>
                <Input value={form.bloodline} onChange={set("bloodline")} />
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>{isChar ? "Title / Known as / Codename" : "Alias"}</Label>
              <Input value={form.alias} onChange={set("alias")} />
            </div>
            <div className="grid gap-1.5">
              <Label>{isChar ? "Faction / role" : "Role"}</Label>
              <Input value={form.role} onChange={set("role")} />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label>Status</Label>
            <Chips
              options={isChar ? CHARACTER_STATUSES : GROUP_STATUSES}
              value={form.status}
              onChange={(v) => setForm({ ...form, status: v || form.status })}
            />
          </div>
          <div className="grid gap-1.5">
            <Label>{isChar ? "Narrative role / sector" : "Group type / sector"}</Label>
            <Input
              list="entity-category-options"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder={
                isChar
                  ? "Protagonist, Anti-Hero, or custom tier…"
                  : "Faction, Clan, or custom tier…"
              }
            />
            <datalist id="entity-category-options">
              {(existingCategories ?? []).map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          {!isChar && (
            <div className="grid gap-1.5">
              <Label>Parent organization (branch / sub-faction)</Label>
              <select
                className="h-9 rounded-md border bg-background px-3 text-sm"
                value={form.parent_id}
                onChange={(e) => setForm({ ...form, parent_id: e.target.value })}
              >
                <option value="">— None (top level) —</option>
                {(parentCandidates ?? [])
                  .filter((c) => c.id !== entity?.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.kind})
                    </option>
                  ))}
              </select>
            </div>
          )}
          <div className="grid gap-1.5">
            <Label>Description</Label>
            <Textarea rows={5} value={form.description} onChange={set("description")} />
          </div>
          {isChar && (
            <div className="grid gap-3 rounded-xl border border-white/10 bg-secondary/30 p-4">
              <Label>Combat stats</Label>
              {COMBAT_STATS.map(({ key, label }) => (
                <div key={key} className="grid grid-cols-[8.5rem_1fr_2.5rem] items-center gap-3">
                  <span className="text-xs text-muted-foreground">{label}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={combat[key]}
                    onChange={(e) => setCombat({ ...combat, [key]: Number(e.target.value) })}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary accent-rose-500"
                    aria-label={label}
                  />
                  <span className="text-right font-mono text-xs text-foreground">
                    {combat[key]}
                  </span>
                </div>
              ))}
            </div>
          )}
          {isChar && (
            <AbilityPicker
              value={form.abilities}
              onChange={(abilities) => setForm({ ...form, abilities })}
            />
          )}
          {isChar && (
            <div className="grid gap-3 rounded-xl border border-white/10 bg-secondary/30 p-4">
              <Label>Character tier (admin)</Label>
              <select
                className="h-9 rounded-md border bg-background px-3 text-sm"
                value={form.character_tier}
                onChange={(e) => setForm({ ...form, character_tier: e.target.value })}
              >
                <option value="">— None —</option>
                {CHARACTER_TIERS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label>Theme color</Label>
                  <Input
                    type="color"
                    value={form.theme_color || "#a855f7"}
                    onChange={(e) => setForm({ ...form, theme_color: e.target.value })}
                    className="h-9 p-1"
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label>Accent glow</Label>
                  <Input
                    type="color"
                    value={form.accent_glow || "#a855f7"}
                    onChange={(e) => setForm({ ...form, accent_glow: e.target.value })}
                    className="h-9 p-1"
                  />
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label>Card animation style</Label>
                <select
                  className="h-9 rounded-md border bg-background px-3 text-sm"
                  value={form.animation_style}
                  onChange={(e) => setForm({ ...form, animation_style: e.target.value })}
                >
                  {ANIMATION_STYLES.map((s) => (
                    <option key={s} value={s}>
                      {ANIMATION_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-1.5">
                <Label>Card live theme</Label>
                <select
                  className="h-9 rounded-md border bg-background px-3 text-sm"
                  value={form.card_theme}
                  onChange={(e) => setForm({ ...form, card_theme: e.target.value })}
                >
                  <option value="">Auto (from abilities)</option>
                  {CARD_THEMES.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground">
                  Overrides the animated card/dossier background — pick the character's signature
                  element.
                </p>
              </div>
              <div className="grid gap-1.5">
                <Label>Theme song</Label>
                <div className="flex gap-2">
                  <Input
                    value={form.theme_song_url}
                    onChange={(e) => setForm({ ...form, theme_song_url: e.target.value })}
                    placeholder="https://…/theme.mp3"
                  />
                  <Input
                    type="file"
                    accept="audio/*"
                    className="w-36 text-xs"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      try {
                        const dataUrl = await fileToDataUrl(file);
                        setForm((c) => ({ ...c, theme_song_url: dataUrl }));
                        toast.success(`Attached "${file.name}" as theme song.`);
                      } catch {
                        toast.error("This audio file could not be processed.");
                      }
                    }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  URL or upload an audio file — plays from the card &amp; dossier.
                </p>
              </div>
            </div>
          )}
          <div className="grid gap-1.5">
            <Label>
              {isChar
                ? 'Additional stats (one per line, e.g. "Rank: Warden")'
                : 'Stats (one per line, e.g. "Power: 9")'}
            </Label>
            <Textarea rows={3} value={form.stats} onChange={set("stats")} />
          </div>
          <div className="grid gap-1.5">
            <Label>{isChar ? "Avatar" : "Emblem"}</Label>
            {form.image_url && (
              <img
                src={form.image_url}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-20 w-20 rounded-md object-cover"
              />
            )}
            <div className="flex gap-2">
              <Input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const image_url = await fileToDataUrl(file);
                    setForm((current) => ({ ...current, image_url }));
                  } catch {
                    toast.error("This image could not be processed.");
                  }
                }}
              />
              {form.image_url && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setForm({ ...form, image_url: "" })}
                >
                  Remove
                </Button>
              )}
            </div>
          </div>
          {isChar && (
            <div className="grid gap-2 rounded-xl border border-white/10 bg-secondary/30 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Label>3D Character Avatars (.glb) — Nexus Only</Label>
                  <p className="text-[11px] text-muted-foreground">
                    Visible only in Nexus UI when enabled by admin. Upload multiple forms or
                    outfits.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-accent/40 bg-accent/15 px-3 py-1.5 text-xs font-semibold text-accent hover:bg-accent/25">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploading3d ? "Uploading…" : "Upload 3D Model (.glb)"}</span>
                  <input
                    type="file"
                    accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
                    className="sr-only"
                    disabled={uploading3d}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      setUploading3d(true);
                      try {
                        const url = await uploadModel3d(
                          file,
                          "characters",
                          form.name || entity?.id,
                        );
                        const entry: Avatar3dEntry = {
                          id: `avatar-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                          label: labelFromModelFilename(file.name, avatars3d.length + 1),
                          url,
                        };
                        setAvatars3d((prev) => [...prev, entry]);
                        setForm((current) => ({
                          ...current,
                          model_3d_url: current.model_3d_url || url,
                        }));
                        toast.success(`Uploaded 3D avatar "${entry.label}".`);
                      } catch (err) {
                        toast.error(
                          err instanceof Error ? err.message : "Could not upload 3D model.",
                        );
                      } finally {
                        setUploading3d(false);
                      }
                    }}
                  />
                </label>
              </div>
              {avatars3d.length > 0 && (
                <ul className="grid gap-2">
                  {avatars3d.map((av, idx) => {
                    const isPrimary =
                      form.model_3d_url === av.url || (!form.model_3d_url && idx === 0);
                    return (
                      <li
                        key={av.id}
                        className="flex flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-background/60 p-2"
                      >
                        <Input
                          value={av.label}
                          aria-label={`Avatar ${idx + 1} label`}
                          onChange={(e) =>
                            setAvatars3d((prev) =>
                              prev.map((item) =>
                                item.id === av.id ? { ...item, label: e.target.value } : item,
                              ),
                            )
                          }
                          className="h-8 w-36 text-xs"
                          placeholder={`Avatar ${idx + 1}`}
                        />
                        <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-muted-foreground">
                          {av.url}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant={isPrimary ? "secondary" : "ghost"}
                          className="h-7 px-2 text-[10px]"
                          onClick={() => setForm((c) => ({ ...c, model_3d_url: av.url }))}
                        >
                          {isPrimary ? "Primary" : "Set primary"}
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Remove 3D avatar ${av.label}`}
                          className="h-7 w-7 text-destructive"
                          onClick={() => {
                            const remaining = avatars3d.filter((item) => item.id !== av.id);
                            setAvatars3d(remaining);
                            if (form.model_3d_url === av.url) {
                              setForm((c) => ({
                                ...c,
                                model_3d_url: remaining[0]?.url ?? "",
                              }));
                            }
                          }}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <Input
                value={form.model_3d_url}
                onChange={(e) => {
                  const nextUrl = e.target.value;
                  setForm((c) => ({ ...c, model_3d_url: nextUrl }));
                }}
                placeholder="Primary .glb URL (auto-filled after upload)"
                className="h-8 text-xs"
              />
            </div>
          )}
          {isChar && (
            <div className="grid gap-2">
              <Label>Sketch gallery (angles, turnarounds, armor variants)</Label>
              <div className="flex flex-wrap gap-2">
                {form.sketches.map((s, i) => (
                  <div key={i} className="relative">
                    <img
                      src={s}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-16 w-16 rounded-md object-cover"
                    />
                    <button
                      aria-label="Remove sketch"
                      className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-destructive text-destructive-foreground"
                      onClick={() =>
                        setForm({ ...form, sketches: form.sketches.filter((_, j) => j !== i) })
                      }
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="Paste image URL"
                  value={sketchUrl}
                  onChange={(e) => setSketchUrl(e.target.value)}
                />
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!/^https?:\/\//.test(sketchUrl)}
                  onClick={() => {
                    setForm({ ...form, sketches: [...form.sketches, sketchUrl] });
                    setSketchUrl("");
                  }}
                >
                  Add
                </Button>
              </div>
              <Input
                type="file"
                accept="image/*"
                multiple
                onChange={async (e) => {
                  const files = Array.from(e.target.files ?? []);
                  try {
                    const urls: string[] = [];
                    for (const file of files) urls.push(await fileToDataUrl(file, 900));
                    setForm((f) => ({ ...f, sketches: [...f.sketches, ...urls] }));
                  } catch {
                    toast.error("This image could not be processed.");
                  }
                }}
              />
            </div>
          )}
          {isChar && entity && (
            <div className="grid gap-2 rounded-xl border border-white/10 bg-secondary/30 p-4">
              <Label>Relationships &amp; lineage</Label>
              {rels.length > 0 && (
                <ul className="grid gap-1">
                  {rels.map((r) => {
                    const meta = describeEntityRelation(r, entity.id);
                    const other = (charCandidates ?? []).find((c) => c.id === meta.otherId);
                    const otherName = other?.name ?? meta.otherId.slice(0, 8);
                    return (
                      <li key={r.id} className="flex items-center gap-2 text-xs">
                        <span className="text-muted-foreground">{meta.directionLabel}</span>
                        <span className="flex-1 truncate font-medium">{otherName}</span>
                        {meta.detailLabel && (
                          <span className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                            {meta.detailLabel}
                          </span>
                        )}
                        {isAdmin && !isCodexRelation(r) && (
                          <button
                            aria-label="Remove relationship"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() =>
                              setDeletingRel({
                                id: r.id,
                                label: otherName,
                              })
                            }
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              <div className="grid gap-2">
                <div className="flex flex-wrap gap-2">
                  <select
                    className="h-9 min-w-[140px] flex-1 rounded-md border bg-background px-2 text-xs"
                    value={relTarget}
                    onChange={(e) => setRelTarget(e.target.value)}
                    aria-label="Related character"
                  >
                    <option value="">Link a character…</option>
                    {(charCandidates ?? [])
                      .filter((c) => c.id !== entity.id)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                  <select
                    className="h-9 rounded-md border bg-background px-2 text-xs"
                    value={relType}
                    onChange={(e) => setRelType(e.target.value)}
                    aria-label="Relationship type"
                  >
                    {ENTITY_RELATION_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!relTarget}
                    onClick={() => void addRelationship()}
                  >
                    Add
                  </Button>
                </div>
                <Input
                  value={relLabel}
                  onChange={(e) => setRelLabel(e.target.value)}
                  placeholder="Label (optional: Mother, Father, Son, Daughter…)"
                  className="h-8 text-xs"
                />
              </div>
            </div>
          )}
          <Button onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </div>
      </DialogContent>
      <DeleteConfirmDialog
        open={!!deletingRel}
        onOpenChange={(open) => {
          if (!open) setDeletingRel(null);
        }}
        title={`Remove relationship with ${deletingRel?.label ?? "character"}?`}
        description="This permanently removes this relationship link from the dossier."
        confirmLabel="Remove"
        busyLabel="Removing…"
        busy={deletingRelBusy}
        onConfirm={removeRelationship}
      />
    </Dialog>
  );
}
