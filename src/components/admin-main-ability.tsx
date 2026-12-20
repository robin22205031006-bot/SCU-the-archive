import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Palette, RefreshCw, RotateCcw, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useIsAdmin } from "@/hooks/use-admin";
import { useAllHubAbilities, hydrateAbilityRegistry } from "@/hooks/use-ability-registry";
import { supabase } from "@/integrations/supabase/client";
import { entitiesQuery, type Entity } from "@/lib/entities";
import { abilityDef, sortAbilities } from "@/lib/abilities";
import {
  CODEX_CARD_STYLES,
  CODEX_ELEMENTS,
  codexCardKeysForCharacter,
  codexCardsQuery,
  getCardLookForCharacter,
  matchesMainAbility,
  resolveMainAbilityKey,
  saveCodexCards,
  setCharCardLookInCards,
  type CodexCardLook,
  type CodexCardStyle,
  type CodexCards,
  type CodexElement,
} from "@/lib/codex-cards";
import { invalidateArchive } from "@/lib/archive-sync";
import { broadcastSync } from "@/lib/realtime-sync";
import { toastWithUndo } from "@/lib/undo-toast";
import { NexusAbilitySymbol } from "@/components/nexus-ability-symbol";
import { AbilityBadge } from "@/components/ability-badge";
import { castMemberFor, sortByStoryOrder } from "@/lib/scu-cast";

type FilterMode = "all" | "custom" | "auto";

const STYLE_META: Record<CodexCardStyle, { label: string; c1: string; c2: string }> = {
  verdant: { label: "Verdant bokeh", c1: "#1f6f52", c2: "#8ce0a8" },
  prism: { label: "Prism rays", c1: "#3b5998", c2: "#9ed0ff" },
  ember: { label: "Ember stars", c1: "#9e2420", c2: "#ff9d42" },
  tide: { label: "Tide bubbles", c1: "#125c7d", c2: "#7be3f5" },
  bloom: { label: "Bloom petals", c1: "#9a3b64", c2: "#ffb5c2" },
  fae: { label: "Fae wings", c1: "#58429e", c2: "#d2b8ff" },
  astral: { label: "Astral night", c1: "#25295c", c2: "#9ea8ff" },
  regal: { label: "Regal crown", c1: "#7d5416", c2: "#ffd36b" },
  gale: { label: "Gale streams", c1: "#1a5f63", c2: "#7ff0d6" },
  storm: { label: "Storm arcs", c1: "#36456e", c2: "#ffe066" },
  umbra: { label: "Umbra smoke", c1: "#2e1a42", c2: "#b06aff" },
  steel: { label: "Steel sparks", c1: "#3c4654", c2: "#cbd5e1" },
};

const FRAME_LABELS: readonly string[] = [
  "Hairline",
  "Bronze",
  "Silver",
  "Gold and ruby",
  "Jade and amethyst",
  "Violet orbs",
  "Emerald and gold",
  "Sapphire and gold",
  "Guardian crest",
];

function formatElement(el: string): string {
  return el.charAt(0).toUpperCase() + el.slice(1);
}

interface DraftLook {
  mainAbility: string;
  element: CodexElement | "";
  style: CodexCardStyle | "";
  c1: string;
  c2: string;
  frame: number | "";
}

function lookToDraft(look: CodexCardLook | null): DraftLook {
  return {
    mainAbility: look?.mainAbility?.trim() ?? "",
    element: look?.element ?? "",
    style: look?.style ?? "",
    c1: look?.c1 ?? "",
    c2: look?.c2 ?? "",
    frame: look?.frame ?? "",
  };
}

function draftToLook(draft: DraftLook): CodexCardLook | null {
  const out: CodexCardLook = {};
  const ma = draft.mainAbility.trim();
  if (ma) out.mainAbility = ma;
  if (draft.element) out.element = draft.element;
  if (draft.style) out.style = draft.style;
  if (draft.c1 && /^#[0-9a-f]{6}$/i.test(draft.c1)) out.c1 = draft.c1.toLowerCase();
  if (draft.c2 && /^#[0-9a-f]{6}$/i.test(draft.c2)) out.c2 = draft.c2.toLowerCase();
  if (draft.frame !== "" && Number.isInteger(draft.frame)) out.frame = draft.frame;
  return Object.keys(out).length ? out : null;
}

function looksEqual(a: DraftLook, b: DraftLook): boolean {
  return (
    a.mainAbility.trim() === b.mainAbility.trim() &&
    a.element === b.element &&
    a.style === b.style &&
    a.c1.toLowerCase() === b.c1.toLowerCase() &&
    a.c2.toLowerCase() === b.c2.toLowerCase() &&
    a.frame === b.frame
  );
}

/**
 * Interactive admin panel (Settings & Admin): select any character's Main Ability symbol/icon
 * and customize their card element motif, banner style, colors, and frame tier across
 * Classic, Minimal, Nexus, Manga, and Codex. Persists to `app_settings.codex_cards` (admin RLS)
 * and syncs instantaneously via BroadcastChannel + Supabase Realtime.
 */
export function AdminMainAbility() {
  const isAdmin = useIsAdmin();
  const qc = useQueryClient();
  const allDefs = useAllHubAbilities();
  const { data: characters = [], isPending: charsLoading } = useQuery(entitiesQuery(["character"]));
  const { data: cards } = useQuery(codexCardsQuery);
  const { data: abilityRows = [] } = useQuery({
    queryKey: ["codex-ability-ranks"],
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("character_abilities")
        .select("entity_id, ability_key, level, series_id, season_number");
      if (error) return [];
      return data ?? [];
    },
  });

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterMode>("all");
  const [selectedId, setSelectedId] = useState<string>("");
  const [draft, setDraft] = useState<DraftLook>(() => lookToDraft(null));
  const [baseSnapshot, setBaseSnapshot] = useState<DraftLook>(() => lookToDraft(null));
  const [saving, setSaving] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);

  const abilitiesByEntity = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const r of abilityRows) {
      if (!r.entity_id || !r.ability_key) continue;
      const list = map.get(r.entity_id);
      if (list) {
        if (!list.includes(r.ability_key)) list.push(r.ability_key);
      } else {
        map.set(r.entity_id, [r.ability_key]);
      }
    }
    return map;
  }, [abilityRows]);

  const sortedChars = useMemo(() => sortByStoryOrder(characters), [characters]);

  const customCount = useMemo(
    () => sortedChars.filter((e) => Boolean(getCardLookForCharacter(cards, e))).length,
    [sortedChars, cards],
  );

  const filteredChars = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedChars.filter((e) => {
      const customLook = getCardLookForCharacter(cards, e);
      if (filter === "custom" && !customLook) return false;
      if (filter === "auto" && customLook) return false;
      if (!q) return true;
      const activeMain = resolveMainAbilityKey(cards, e, sortAbilities(e.abilities ?? [])) ?? "";
      return (
        e.name.toLowerCase().includes(q) ||
        (e.alias ?? "").toLowerCase().includes(q) ||
        (customLook?.mainAbility ?? "").toLowerCase().includes(q) ||
        (customLook?.element ?? "").toLowerCase().includes(q) ||
        (customLook?.style ?? "").toLowerCase().includes(q) ||
        activeMain.toLowerCase().includes(q) ||
        abilityDef(activeMain).label.toLowerCase().includes(q)
      );
    });
  }, [sortedChars, cards, search, filter]);

  const selectedEntity: Entity | null = useMemo(() => {
    if (!selectedId) return null;
    return sortedChars.find((e) => e.id === selectedId) ?? null;
  }, [sortedChars, selectedId]);

  const savedLook = useMemo(
    () => (selectedEntity ? getCardLookForCharacter(cards, selectedEntity) : null),
    [cards, selectedEntity],
  );

  const savedDraft = useMemo(() => lookToDraft(savedLook), [savedLook]);

  // Keep draft synced with remote changes when the admin has no unsaved local edits.
  useEffect(() => {
    if (!selectedEntity) return;
    if (looksEqual(draft, baseSnapshot) && !looksEqual(baseSnapshot, savedDraft)) {
      setDraft(savedDraft);
      setBaseSnapshot(savedDraft);
    }
  }, [selectedEntity, savedDraft, draft, baseSnapshot]);

  const selectCharacter = (e: Entity) => {
    const d = lookToDraft(getCardLookForCharacter(cards, e));
    setSelectedId(e.id);
    setDraft(d);
    setBaseSnapshot(d);
  };

  const heldAbilitiesFor = (e: Entity): string[] => {
    const seen = new Set<string>();
    const out: string[] = [];
    const add = (raw: string) => {
      const clean = raw.trim();
      if (!clean) return;
      const k = abilityDef(clean).label.toLowerCase();
      if (seen.has(k)) return;
      seen.add(k);
      out.push(clean);
    };
    for (const a of sortAbilities(e.abilities ?? [])) add(a);
    for (const a of abilitiesByEntity.get(e.id) ?? []) add(a);
    return out;
  };

  const selectedHeld = useMemo(
    () => (selectedEntity ? heldAbilitiesFor(selectedEntity) : []),
    [selectedEntity, abilitiesByEntity],
  );

  const catalogOptions = useMemo(() => {
    const heldSet = new Set(selectedHeld.map((a) => abilityDef(a).label.toLowerCase()));
    return allDefs
      .filter((d) => !heldSet.has(d.label.toLowerCase()))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [allDefs, selectedHeld]);

  const autoKey = selectedEntity ? (selectedHeld[0] ?? null) : null;
  const previewKey = selectedEntity ? draft.mainAbility.trim() || autoKey : null;
  const previewDef = previewKey ? abilityDef(previewKey) : null;
  const stylePreset = draft.style ? STYLE_META[draft.style] : null;
  const previewC1 = draft.c1 || stylePreset?.c1 || previewDef?.color || "#3b5998";
  const previewC2 = draft.c2 || stylePreset?.c2 || "#dbeafe";
  const isDirty = Boolean(selectedEntity) && !looksEqual(draft, savedDraft);

  const persistLook = async (target: Entity, nextLook: CodexCardLook | null) => {
    if (!isAdmin || saving) return;
    setSaving(true);
    const previous = qc.getQueryData<CodexCards>(codexCardsQuery.queryKey) ?? cards;
    try {
      const nextCards = setCharCardLookInCards(previous, target, nextLook);
      const stored = await saveCodexCards(nextCards);
      qc.setQueryData(codexCardsQuery.queryKey, stored);
      const nextDraft = lookToDraft(getCardLookForCharacter(stored, target));
      setDraft(nextDraft);
      setBaseSnapshot(nextDraft);
      await invalidateArchive(qc);
      const summary = nextLook?.mainAbility
        ? `main ability ${abilityDef(nextLook.mainAbility).label}`
        : nextLook
          ? "custom card look"
          : "auto defaults";
      if (previous) {
        toastWithUndo(
          `${target.name} updated (${summary}) across all UIs`,
          async () => {
            const reverted = await saveCodexCards(previous);
            qc.setQueryData(codexCardsQuery.queryKey, reverted);
            const revDraft = lookToDraft(getCardLookForCharacter(reverted, target));
            setDraft(revDraft);
            setBaseSnapshot(revDraft);
            await invalidateArchive(qc);
          },
          { undone: `Restored ${target.name}'s previous card look` },
        );
      } else {
        toast.success(`${target.name} updated (${summary}) across all UIs`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save card look.");
    } finally {
      setSaving(false);
    }
  };

  const forceSyncAll = async () => {
    if (syncingAll) return;
    setSyncingAll(true);
    try {
      await hydrateAbilityRegistry(true);
      await invalidateArchive(qc);
      broadcastSync("all");
      toast.success("All UIs and Codex synced with the shared database.");
    } catch {
      toast.error("Sync refresh failed. Please try again.");
    } finally {
      setSyncingAll(false);
    }
  };

  return (
    <div className="grid gap-4" id="main-ability">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <p className="max-w-xl leading-relaxed">
          Assign each character&apos;s <span className="text-foreground">main ability symbol</span>{" "}
          and customize their card element, style, colors, and frame across{" "}
          <span className="text-foreground">Classic, Minimal, Nexus, Manga, and Codex</span> in
          real time.
        </p>
        <span className="rounded-full border border-border/60 bg-secondary/50 px-2.5 py-1 text-[11px] font-medium text-foreground">
          {customCount} custom · {sortedChars.length} characters
        </span>
      </div>

      {/* Selected Character Editor */}
      {selectedEntity ? (
        <div className="grid gap-4 rounded-xl border border-accent/30 bg-secondary/35 p-4">
          {/* Live Card Preview */}
          <div
            className="relative overflow-hidden rounded-xl border border-white/15 p-3.5 shadow-lg"
            style={{
              background: `linear-gradient(125deg, ${previewC1} 0%, ${previewC1}cc 52%, ${previewC2}55 100%)`,
            }}
          >
            <div className="flex flex-wrap items-center gap-3.5">
              <div
                className="grid h-16 w-16 shrink-0 place-items-center rounded-full border-2 bg-black/75 shadow-inner"
                style={{
                  borderColor: `${previewC2}cc`,
                  boxShadow: `0 0 22px ${previewC2}40`,
                }}
              >
                {previewKey ? (
                  <NexusAbilitySymbol name={previewKey} className="h-10 w-10" />
                ) : (
                  <Sparkles className="h-6 w-6 text-white/70" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-lg font-semibold text-white drop-shadow-sm">
                    {selectedEntity.name}
                  </h3>
                  {savedLook ? (
                    <span className="rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                      Custom
                    </span>
                  ) : (
                    <span className="rounded-full bg-black/30 px-2 py-0.5 text-[10px] uppercase tracking-wider text-white/80">
                      Auto
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-white/80">
                  {selectedEntity.alias || castMemberFor(selectedEntity.name)?.title || "Character"}
                  {codexCardKeysForCharacter(selectedEntity.name, selectedEntity.alias)[0]
                    ? ` · ${codexCardKeysForCharacter(selectedEntity.name, selectedEntity.alias)[0]}`
                    : ""}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {previewKey && <AbilityBadge name={previewKey} />}
                  {draft.element && (
                    <span className="rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-medium text-white">
                      {formatElement(draft.element)}
                    </span>
                  )}
                  {draft.style && (
                    <span className="rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-medium text-white">
                      {STYLE_META[draft.style].label}
                    </span>
                  )}
                  {draft.frame !== "" && (
                    <span className="rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-medium text-white">
                      Frame: {FRAME_LABELS[draft.frame] ?? draft.frame}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Main Ability Picker */}
          <label className="grid gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Main ability (drives card icon &amp; ordering across all UIs)
            </span>
            <select
              aria-label={`Main ability for ${selectedEntity.name}`}
              disabled={!isAdmin || saving}
              value={draft.mainAbility}
              onChange={(e) => setDraft((prev) => ({ ...prev, mainAbility: e.target.value }))}
              className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground focus:border-accent focus:outline-none"
            >
              <option value="">
                Auto ({autoKey ? abilityDef(autoKey).label : "No ability assigned"})
              </option>
              {selectedHeld.length > 0 && (
                <optgroup label="Character's abilities">
                  {selectedHeld.map((ab) => {
                    const def = abilityDef(ab);
                    return (
                      <option key={`held-${ab}`} value={def.label}>
                        {def.label} ({def.tier})
                      </option>
                    );
                  })}
                </optgroup>
              )}
              {catalogOptions.length > 0 && (
                <optgroup label="All catalog abilities">
                  {catalogOptions.map((def) => (
                    <option key={`cat-${def.key}`} value={def.label}>
                      {def.label} ({def.tier})
                    </option>
                  ))}
                </optgroup>
              )}
              {draft.mainAbility &&
                !selectedHeld.some((a) => matchesMainAbility(a, draft.mainAbility)) &&
                !catalogOptions.some((d) => matchesMainAbility(d.label, draft.mainAbility)) && (
                  <option value={draft.mainAbility}>{draft.mainAbility} (saved)</option>
                )}
            </select>
          </label>

          {/* Element & Frame Row */}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Element motif
              </span>
              <select
                aria-label={`Element motif for ${selectedEntity.name}`}
                disabled={!isAdmin || saving}
                value={draft.element}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, element: e.target.value as CodexElement | "" }))
                }
                className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground focus:border-accent focus:outline-none"
              >
                <option value="">Auto (from main ability)</option>
                {CODEX_ELEMENTS.map((el) => (
                  <option key={el} value={el}>
                    {formatElement(el)}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Category frame
              </span>
              <select
                aria-label={`Category frame for ${selectedEntity.name}`}
                disabled={!isAdmin || saving}
                value={draft.frame === "" ? "" : String(draft.frame)}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    frame: e.target.value === "" ? "" : Number(e.target.value),
                  }))
                }
                className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground focus:border-accent focus:outline-none"
              >
                <option value="">Auto (from rarity tier)</option>
                {FRAME_LABELS.map((label, idx) => (
                  <option key={label} value={String(idx)}>
                    {idx} — {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Banner Style Swatches */}
          <div className="grid gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Card banner style
              </span>
              {draft.style && (
                <button
                  type="button"
                  disabled={!isAdmin || saving}
                  onClick={() => setDraft((prev) => ({ ...prev, style: "" }))}
                  className="text-[11px] text-muted-foreground hover:text-foreground"
                >
                  Auto
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={!isAdmin || saving}
                onClick={() => setDraft((prev) => ({ ...prev, style: "" }))}
                aria-pressed={draft.style === ""}
                className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                  draft.style === ""
                    ? "border-accent bg-accent/20 text-accent"
                    : "border-border/60 bg-background/50 text-muted-foreground hover:text-foreground"
                }`}
              >
                Auto
              </button>
              {CODEX_CARD_STYLES.map((st) => {
                const meta = STYLE_META[st];
                const active = draft.style === st;
                return (
                  <button
                    key={st}
                    type="button"
                    disabled={!isAdmin || saving}
                    onClick={() => setDraft((prev) => ({ ...prev, style: st }))}
                    aria-pressed={active}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium capitalize transition-colors ${
                      active
                        ? "border-accent bg-accent/20 text-foreground"
                        : "border-border/60 bg-background/50 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-white/25"
                      style={{
                        background: `linear-gradient(135deg, ${meta.c1}, ${meta.c2})`,
                      }}
                    />
                    {st}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Colors */}
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Primary color
              </span>
              <div className="flex items-center gap-2 rounded-md border border-border bg-background px-2 py-1">
                <input
                  type="color"
                  aria-label={`Primary color for ${selectedEntity.name}`}
                  disabled={!isAdmin || saving}
                  value={draft.c1 || previewC1}
                  onChange={(e) => setDraft((prev) => ({ ...prev, c1: e.target.value }))}
                  className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span className="font-mono text-xs text-muted-foreground">
                  {draft.c1 || "auto"}
                </span>
              </div>
            </label>
            <label className="grid gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Accent color
              </span>
              <div className="flex items-center gap-2 rounded-md border border-border bg-background px-2 py-1">
                <input
                  type="color"
                  aria-label={`Accent color for ${selectedEntity.name}`}
                  disabled={!isAdmin || saving}
                  value={draft.c2 || previewC2}
                  onChange={(e) => setDraft((prev) => ({ ...prev, c2: e.target.value }))}
                  className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span className="font-mono text-xs text-muted-foreground">
                  {draft.c2 || "auto"}
                </span>
              </div>
            </label>
            {(draft.c1 || draft.c2) && (
              <Button
                size="sm"
                variant="ghost"
                disabled={!isAdmin || saving}
                onClick={() => setDraft((prev) => ({ ...prev, c1: "", c2: "" }))}
                className="h-8 px-2.5 text-xs"
              >
                <Palette className="mr-1.5 h-3.5 w-3.5" />
                Use ability colors
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              size="sm"
              disabled={!isAdmin || saving || !isDirty}
              onClick={() => void persistLook(selectedEntity, draftToLook(draft))}
            >
              {saving ? "Saving…" : "Save across all UIs"}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={!isAdmin || saving || !savedLook}
              onClick={() => void persistLook(selectedEntity, null)}
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
              Reset to auto
            </Button>
            {!isAdmin && (
              <span className="text-xs text-muted-foreground">
                Admin role required to save card customizations.
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border/60 bg-secondary/15 px-4 py-3 text-xs text-muted-foreground">
          Select any character below to preview and customize their main ability symbol, colors,
          style, and frame across all UIs.
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search character, ability, element, or style…"
            aria-label="Search characters for card customization"
            className="pl-9"
          />
        </div>
        <div className="flex gap-1.5" role="group" aria-label="Filter characters">
          {(["all", "custom", "auto"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setFilter(m)}
              aria-pressed={filter === m}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                filter === m
                  ? "border-accent bg-accent/20 text-accent"
                  : "border-border/60 bg-secondary/30 text-muted-foreground hover:text-foreground"
              }`}
            >
              {m === "custom" ? `Custom (${customCount})` : m}
            </button>
          ))}
        </div>
      </div>

      {/* Character Grid */}
      {charsLoading ? (
        <p className="text-xs text-muted-foreground">Loading characters…</p>
      ) : filteredChars.length === 0 ? (
        <p className="text-xs text-muted-foreground">No characters match that filter.</p>
      ) : (
        <div className="grid max-h-[360px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
          {filteredChars.map((e) => {
            const customLook = getCardLookForCharacter(cards, e);
            const activeKey = resolveMainAbilityKey(cards, e, sortAbilities(e.abilities ?? []));
            const activeLabel = activeKey ? abilityDef(activeKey).label : "No ability";
            const active = selectedEntity?.id === e.id;
            const ringColor = customLook?.c1 || (customLook?.style ? STYLE_META[customLook.style].c1 : undefined);
            return (
              <button
                key={e.id}
                type="button"
                onClick={() => selectCharacter(e)}
                className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                  active
                    ? "border-accent bg-accent/15"
                    : "border-border/50 bg-secondary/20 hover:border-border hover:bg-secondary/45"
                }`}
              >
                <span
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border bg-background/70"
                  style={ringColor ? { borderColor: `${ringColor}aa` } : undefined}
                >
                  {activeKey ? (
                    <NexusAbilitySymbol name={activeKey} className="h-6 w-6" />
                  ) : (
                    <span className="text-xs font-semibold text-muted-foreground">
                      {e.name.slice(0, 1)}
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-medium text-foreground">{e.name}</span>
                    {customLook && (
                      <span className="shrink-0 rounded-full bg-accent/20 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-accent">
                        Custom
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {activeLabel}
                    {customLook?.style ? ` · ${customLook.style}` : ""}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Cross-UI sync action */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/50 bg-secondary/20 px-3 py-2 text-[11px] text-muted-foreground">
        <span>
          Changes save to the shared database (<code className="text-foreground">codex_cards</code>)
          and propagate live across all open tabs, archive views, and Codex.
        </span>
        <Button
          size="sm"
          variant="ghost"
          disabled={syncingAll}
          onClick={() => void forceSyncAll()}
          className="h-7 px-2.5 text-[11px]"
        >
          <RefreshCw className={`mr-1.5 h-3 w-3 ${syncingAll ? "animate-spin" : ""}`} />
          {syncingAll ? "Syncing…" : "Sync all UIs now"}
        </Button>
      </div>
    </div>
  );
}
