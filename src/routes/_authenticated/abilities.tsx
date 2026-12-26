import { abilityFxRecipe } from "@/lib/ability-fx";
import { AbilityFxCanvas } from "@/components/ability-fx-canvas";
import { AbilityFxLauncher } from "@/components/ability-fx-showcase";
import { memo, useEffect, useMemo, useState, type CSSProperties } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { EntityGridSkeleton } from "@/components/route-skeleton";
import { AbilityFxPanel } from "@/components/ability-fx-panel";
import { AbilityActionPanel } from "@/components/ability-action-panel";
import { StoryAbilitySuggestions } from "@/components/story-ability-suggestions";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  Bookmark,
  BookOpen,
  ChevronDown,
  Flame,
  GitBranch,
  Pencil,
  Plus,
  RotateCcw,
  Scale,
  Search,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trash2,
  WandSparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin, useIsStaff } from "@/hooks/use-admin";
import { openAbilityAssign } from "@/lib/ability-assign-open";
import { invalidateArchive } from "@/lib/archive-sync";
import { saveAppSetting } from "@/lib/app-settings-save";
import {
  ABILITY_SECTOR_DESCRIPTIONS,
  ABILITY_SECTOR_JP,
  ABILITY_SECTOR_LABELS,
  ABILITY_SECTOR_ORDER,
  abilitySector,
  branchForAbility,
  CODEX_BRANCHES,
  type AbilitySector,
} from "@/lib/ability-branch";
import { entitiesQuery, type Entity } from "@/lib/entities";
import { RoleEmblemBadge } from "@/components/role-emblem";
import {
  emblemRoleFromAbilityKey,
  resolveEntityEmblemRoles,
  type EmblemRoleLabel,
} from "@/lib/role-emblems";
import { toggleSingleRoleOnEntity } from "@/lib/role-sync";
import {
  ABILITY_GROUP_LABELS,
  ABILITY_REGISTRY,
  TIER_LABELS,
  TIER_ORDER,
  allAbilityDefs,
  baseAbilityDef,
  getCustomAbilities,
  normalizeAbilityKey,
  removeCustomAbility,
  saveCustomAbility,
  saveAbilityOverride,
  getAbilityOverrides,
  removeAbilityOverride,
  type AbilityOverride,
  type AbilityDef,
  type AbilityTier,
} from "@/lib/abilities";
import {
  hydrateAbilityRegistry,
  useAbilityHolders,
  useAbilityRegistryVersion,
  useAllHubAbilities,
} from "@/hooks/use-ability-registry";
import { useAbilityLineages } from "@/hooks/use-ability-lineages";
import { usePowerPins } from "@/lib/ability-pins";
import { AbilityBadge } from "@/components/ability-badge";
import { AbilityRankPips } from "@/components/ability-rank-pips";
import { AbilityRankEmblem, AbilityRankProgressionStrip } from "@/components/ability-rank-emblem";
import { AbilityHoldersChips } from "@/components/ability-holders-chips";
import {
  ABILITY_RANKS,
  abilityRankMeta,
  tierToIntrinsicRank,
  type AbilityEmblemRank,
} from "@/lib/ability-rank";
import { useOptionalAbilityContext } from "@/context/AbilityContext";
// Route skeletons imported at top for lazy Suspense fallback
import { sfx } from "@/lib/scu-audio";
import { SpoilerToggle, useSpoilerMask } from "@/lib/spoiler-mask";
import { NexusExplorer, NexusSpotlight, NexusWorkspace } from "@/components/nexus-explorer";
import { useNexusMotion } from "@/hooks/use-nexus-motion";
import { useUiStyle } from "@/lib/ui-style";
import type { Json } from "@/integrations/supabase/types";
import { NexusAbilitySymbol } from "@/components/nexus-ability-symbol";
import { useActiveGenre, useIsManga } from "@/hooks/use-ui-mode";
import { useOptionalThemeContext } from "@/context/ThemeContext";
import { useAppMotion } from "@/hooks/use-app-motion";
import { MotionCard, MotionPresence, MotionSection } from "@/components/app-motion";
import { MangaChapterBanner, MangaThoughtBox } from "@/components/manga-primitives";
import { HankoStamp } from "@/components/manga-emblem";
import { GenreCardFrame } from "@/components/genre-decorations";
import { IvyDecoration } from "@/components/manga/fantasy/IvyDecoration";
import { LoreBreadcrumb, LoreBreadcrumbProvider } from "@/components/lore-breadcrumb";
import { EMBLEM_CATALOG, EMBLEM_CATEGORIES } from "@/lib/emblem-catalog";

const CUSTOM_SETTINGS_KEY = "ability_registry";
const OVERRIDES_SETTINGS_KEY = "ability_overrides";
const REGISTRY_KEYS = new Set(ABILITY_REGISTRY.map((a) => a.key));

export const Route = createFileRoute("/_authenticated/abilities")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Abilities Hub — Sentinels Cinematic Universe" },
      {
        name: "description",
        content:
          "Every power, beast trait and role in the SCU — cross-referenced to the characters who wield them.",
      },
      { property: "og:title", content: "Abilities Hub — SCU" },
      {
        property: "og:description",
        content:
          "The complete SCU ability registry with rarity tiers and character cross-references.",
      },
    ],
  }),
  validateSearch: (
    s: Record<string, unknown>,
  ): { tab?: "fx" | "action" | "story" | undefined; ability?: string | undefined } => ({
    ...(s["tab"] === "fx" || s["tab"] === "action" || s["tab"] === "story"
      ? { tab: s["tab"] }
      : {}),
    ...(typeof s["ability"] === "string" && s["ability"].trim()
      ? { ability: s["ability"].trim() }
      : {}),
  }),
  component: AbilitiesTabs,
});

const HUB_TABS = [
  ["catalog", "Catalog", WandSparkles],
  ["fx", "Ability FX & Lineages", Flame],
  ["action", "Ability in Action", Swords],
  ["story", "From story & PDFs", BookOpen],
] as const;

const MANGA_HUB_LABELS: Record<(typeof HUB_TABS)[number][0], string> = {
  catalog: "CH. 03A // CATALOG",
  fx: "CH. 03B // FX LINEAGES",
  action: "CH. 03C // COMBAT DEMO",
  story: "CH. 03D // STORY CLUES",
};

function AbilitiesTabs() {
  const { tab = "catalog", ability } = Route.useSearch();
  const nav = Route.useNavigate();
  const isManga = useIsManga();
  return (
    <>
      <div className={`mx-auto max-w-6xl px-4 sm:px-5 ${isManga ? "pt-6" : "pt-24"}`}>
        <div
          role="tablist"
          aria-label="Abilities sections"
          className={`flex flex-wrap gap-2 ${isManga ? "border-b-[3px] border-foreground pb-3" : "gap-1.5"}`}
        >
          {HUB_TABS.map(([id, label, TabIcon]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => nav({ search: id === "catalog" ? {} : { tab: id }, replace: true })}
              className={
                isManga
                  ? `scu-tactile inline-flex items-center gap-1.5 border-2 border-foreground px-3.5 py-1.5 font-mono text-xs font-bold uppercase tracking-wider transition ${
                      tab === id
                        ? "bg-foreground text-background shadow-[3px_3px_0_#b91c1c]"
                        : "bg-card text-foreground hover:bg-secondary"
                    }`
                  : `scu-tactile inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition ${tab === id ? "border-accent bg-accent/15 text-foreground" : "border-border text-muted-foreground hover:text-foreground"}`
              }
            >
              <TabIcon className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
              <span>{isManga ? MANGA_HUB_LABELS[id] : label}</span>
            </button>
          ))}
        </div>
        {tab !== "catalog" && (
          <LoreBreadcrumb
            className="mt-3 mb-0"
            segments={[
              {
                id: "abilities-hub-root",
                label: "Abilities Hub",
                onClick: () => nav({ search: {}, replace: true }),
              },
              {
                id: `abilities-tab-${tab}`,
                label:
                  tab === "fx"
                    ? "Ability FX & Lineages"
                    : tab === "action"
                      ? "Ability in Action"
                      : "From story & PDFs",
                onClick: ability ? () => nav({ search: { tab }, replace: true }) : undefined,
              },
              ...(ability
                ? [
                    {
                      id: `abilities-sel-${ability}`,
                      label: baseAbilityDef(ability)?.label ?? ability,
                    },
                  ]
                : []),
            ]}
          />
        )}
      </div>
      <div key={tab}>
        {tab === "fx" ? (
          <AbilityFxPanel initialAbility={ability} />
        ) : tab === "action" ? (
          <AbilityActionPanel initialAbility={ability} />
        ) : tab === "story" ? (
          <StoryAbilitySuggestions />
        ) : (
          <AbilitiesHub />
        )}
      </div>
    </>
  );
}

function AbilitiesHub() {
  const isManga = useIsManga();
  const uiStyle = useUiStyle();
  const isMinimal = !isManga && uiStyle === "minimal";
  const nexus = !isManga && uiStyle === "nexus";
  const isAdmin = useIsAdmin();
  const holdersMasked = useSpoilerMask("abilities");
  const abilityCtx = useOptionalAbilityContext();
  const qc = useQueryClient();
  const { holdersMap: holders, isLoading } = useAbilityHolders();
  const defs = useAllHubAbilities();
  const [sector, setSector] = useState<AbilitySector>("ability");
  const [q, setQ] = useState("");
  const [tier, setTier] = useState<AbilityTier | "all">("all");
  const [branchFilter, setBranchFilter] = useState<string>("all");
  const [groupFilter, setGroupFilter] = useState<string>("all");
  const [rankFilter, setRankFilter] = useState<AbilityEmblemRank | 0>(0);
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [comparePick, setComparePick] = useState<string[]>([]);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [editingDef, setEditingDef] = useState<AbilityDef | null>(null);
  const [deletingDef, setDeletingDef] = useState<AbilityDef | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const registryVersion = useAbilityRegistryVersion();
  const { pins, isPinned, toggle: togglePin } = usePowerPins();

  const activeFilterCount =
    (tier !== "all" ? 1 : 0) +
    (branchFilter !== "all" ? 1 : 0) +
    (groupFilter !== "all" ? 1 : 0) +
    (rankFilter !== 0 ? 1 : 0) +
    (pinnedOnly ? 1 : 0);

  const clearFilters = () => {
    setQ("");
    setTier("all");
    setBranchFilter("all");
    setGroupFilter("all");
    setRankFilter(0);
    setPinnedOnly(false);
  };

  const toggleCompare = (key: string) => {
    setComparePick((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      if (prev.length >= 2) return [prev[1]!, key];
      return [...prev, key];
    });
  };

  // Refresh admin-defined abilities and overrides from app_settings on visit.
  useEffect(() => {
    void hydrateAbilityRegistry(true);
  }, []);

  const bySector = useMemo(() => {
    const out: Record<AbilitySector, AbilityDef[]> = {
      ability: [],
      skill: [],
      role: [],
    };
    for (const d of defs) {
      out[abilitySector(d)].push(d);
    }
    for (const s of ABILITY_SECTOR_ORDER) {
      out[s].sort((a, b) => a.label.localeCompare(b.label));
    }
    return out;
  }, [defs]);

  const sectorDefs = bySector[sector];

  const selectSector = (next: AbilitySector) => {
    if (next === sector) return;
    sfx.click();
    setSector(next);
    setTier("all");
    setBranchFilter("all");
    setGroupFilter("all");
    setRankFilter(0);
    setPinnedOnly(false);
    setOpenKey(null);
  };

  useEffect(() => {
    if (tier !== "all" && !isLoading && !sectorDefs.some((d) => d.tier === tier)) {
      setTier("all");
    }
  }, [tier, isLoading, sectorDefs]);

  const sectorTiers = useMemo(
    () => TIER_ORDER.filter((t) => sectorDefs.some((d) => d.tier === t)),
    [sectorDefs],
  );
  const presentBranches = useMemo(() => {
    const ids = new Set(
      sectorDefs.map((d) => branchForAbility(d.label, d.description, d.group).id),
    );
    return CODEX_BRANCHES.filter((b) => ids.has(b.id));
  }, [sectorDefs]);
  const presentGroups = useMemo(() => {
    const ids = new Set(sectorDefs.map((d) => d.group));
    return Object.keys(ABILITY_GROUP_LABELS).filter((g) => ids.has(g as AbilityDef["group"]));
  }, [sectorDefs]);

  const needle = q.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      sectorDefs.filter((d) => {
        if (pinnedOnly && !isPinned(d.key)) return false;
        if (tier !== "all" && d.tier !== tier) return false;
        if (groupFilter !== "all" && d.group !== groupFilter) return false;
        const br = branchForAbility(d.label, d.description, d.group);
        if (branchFilter !== "all" && br.id !== branchFilter) return false;
        const entryHolders = holders.get(normalizeAbilityKey(d.key)) ?? holders.get(d.key) ?? [];
        if (rankFilter !== 0) {
          const intrinsicMatches = tierToIntrinsicRank(d.tier) === rankFilter;
          const holderMatches = entryHolders.some(
            (e) => abilityCtx?.resolveCharacterRank(e.id, d.key) === rankFilter,
          );
          if (!intrinsicMatches && !holderMatches) return false;
        }
        if (!needle) return true;
        return (
          d.label.toLowerCase().includes(needle) ||
          d.tier.toLowerCase().includes(needle) ||
          br.label.toLowerCase().includes(needle) ||
          ABILITY_GROUP_LABELS[d.group].toLowerCase().includes(needle) ||
          (!holdersMasked && entryHolders.some((e) => e.name.toLowerCase().includes(needle)))
        );
      }),
    [
      sectorDefs,
      pinnedOnly,
      pins,
      tier,
      groupFilter,
      branchFilter,
      rankFilter,
      needle,
      holders,
      holdersMasked,
      abilityCtx,
    ],
  );

  const byTier = useMemo(() => {
    const groups = new Map<AbilityTier, AbilityDef[]>();
    for (const d of filtered) {
      const arr = groups.get(d.tier) ?? [];
      arr.push(d);
      groups.set(d.tier, arr);
    }
    for (const arr of groups.values()) arr.sort((a, b) => a.label.localeCompare(b.label));
    return groups;
  }, [filtered]);

  const byRoleBranch = useMemo(() => {
    const groups = new Map<string, { label: string; items: AbilityDef[] }>();
    for (const d of filtered) {
      const br = branchForAbility(d.label, d.description, d.group);
      const entry = groups.get(br.id) ?? { label: br.label, items: [] };
      entry.items.push(d);
      groups.set(br.id, entry);
    }
    for (const entry of groups.values()) entry.items.sort((a, b) => a.label.localeCompare(b.label));
    return [...groups.entries()];
  }, [filtered]);

  const presentTiers = TIER_ORDER.filter((t) => byTier.has(t));
  const customKeys = useMemo(
    () =>
      new Set(
        allAbilityDefs()
          .filter((d) => !REGISTRY_KEYS.has(d.key))
          .map((d) => d.key),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [registryVersion],
  );

  const deleteCustom = async () => {
    if (!isAdmin || !deletingDef || deletingBusy) return;
    setDeletingBusy(true);
    const def = deletingDef;
    removeCustomAbility(def.key);
    removeAbilityOverride(def.key);
    if (openKey === def.key) setOpenKey(null);
    if (editingDef?.key === def.key) setEditingDef(null);
    try {
      const list = getCustomAbilities();
      const allOverrides = getAbilityOverrides();
      const { error } = await supabase.from("app_settings").upsert([
        {
          key: CUSTOM_SETTINGS_KEY,
          value: list as unknown as NonNullable<Json>,
          updated_at: new Date().toISOString(),
        },
        {
          key: OVERRIDES_SETTINGS_KEY,
          value: allOverrides as unknown as NonNullable<Json>,
          updated_at: new Date().toISOString(),
        },
      ]);
      if (error) throw error;
      void invalidateArchive(qc);
      toast.success(`Removed "${def.label}" from the registry.`);
      setDeletingDef(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Removed locally; cloud sync failed.");
      setDeletingDef(null);
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-5">
      <MotionSection>
        {isManga ? (
          <MangaChapterBanner
            chapter="CH. 03 // POWERS"
            jp="異能・能力目録"
            title="Abilities Hub"
            subtitle="Every innate art, beast trait, and battle classification — cross-referenced to every canon wielder."
            stamp="異能"
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <SpoilerToggle scope="abilities" />
                <Link
                  to="/domains"
                  className="manga-ink-btn inline-flex h-8 items-center gap-1.5 border-2 border-foreground bg-card px-3 text-xs font-bold uppercase tracking-wider text-foreground hover:bg-foreground hover:text-background"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Domain Emblems
                </Link>
                {isAdmin && (
                  <Button
                    size="sm"
                    onClick={() => setShowAdd((v) => !v)}
                    className="manga-ink-btn border-2 border-foreground bg-foreground text-background"
                  >
                    {showAdd ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />} ADD ABILITY
                  </Button>
                )}
              </div>
            }
          />
        ) : (
          <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.25em] text-accent">Archive</p>
              <h1 className="mt-2 flex items-center gap-2 text-5xl font-medium glow-text">
                <Sparkles className="h-8 w-8 text-accent" /> Abilities Hub
              </h1>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                Every power, beast trait and role — cross-referenced to the characters who wield
                them.
              </p>
              <div className="mt-3">
                <SpoilerToggle scope="abilities" />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="outline" asChild>
                <Link to="/domains">
                  <Sparkles className="h-4 w-4" /> Domain Emblems
                </Link>
              </Button>
              {isAdmin && (
                <Button size="sm" onClick={() => setShowAdd((v) => !v)}>
                  {showAdd ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />} Add ability
                </Button>
              )}
            </div>
          </header>
        )}
      </MotionSection>

      <MotionPresence initial={false}>
        {isAdmin && showAdd && (
          <MotionSection key="add-ability-form">
            <AddAbilityForm
              defaultSector={sector}
              onSaved={(addedDef) => {
                setShowAdd(false);
                if (addedDef) {
                  const targetSector = abilitySector(addedDef);
                  if (targetSector !== sector) setSector(targetSector);
                  if (tier !== "all" && tier !== addedDef.tier) setTier(addedDef.tier);
                }
                void invalidateArchive(qc);
              }}
            />
          </MotionSection>
        )}
        {isAdmin && editingDef && (
          <MotionSection key={`edit-ability-${editingDef.key}`}>
            <EditAbilityForm
              key={editingDef.key}
              def={editingDef}
              onClose={() => setEditingDef(null)}
              onSaved={(nextTier) => {
                setEditingDef(null);
                const nextSector = abilitySector({ ...editingDef, tier: nextTier });
                if (nextSector !== sector) setSector(nextSector);
                if (tier !== "all" && nextTier !== tier) setTier(nextTier);
                void invalidateArchive(qc);
              }}
            />
          </MotionSection>
        )}
      </MotionPresence>

      {nexus ? (
        <LoreBreadcrumbProvider segments={[{ id: "abilities-hub-root", label: "Abilities Hub" }]}>
          <NexusWorkspace
            views={ABILITY_SECTOR_ORDER.map((sec) => {
              const secDefs = bySector[sec];
              const SectorIcon = sec === "ability" ? Sparkles : sec === "skill" ? Swords : Shield;
              return {
                id: sec,
                title: `${ABILITY_SECTOR_LABELS[sec]} (${secDefs.length})`,
                icon: <SectorIcon className="h-4 w-4 text-accent" aria-hidden="true" />,
                content: (
                  <div>
                    {secDefs.length > 0 && <NexusAbilityHero defs={secDefs} sector={sec} />}
                    <NexusExplorer
                      label={ABILITY_SECTOR_LABELS[sec]}
                      loading={isLoading}
                      records={secDefs.map((def) => {
                        const br = branchForAbility(def.label, def.description, def.group);
                        return {
                          id: def.key,
                          title: def.label,
                          group: sec === "ability" ? TIER_LABELS[def.tier] : br.label,
                          subtitle:
                            sec === "ability"
                              ? `${br.label} · ${ABILITY_GROUP_LABELS[def.group]}`
                              : sec === "skill"
                                ? `${TIER_LABELS[def.tier]} · ${br.label}`
                                : br.label,
                          icon: (
                            <NexusAbilitySymbol
                              name={def.key}
                              label={def.label}
                              description={def.description}
                              rank={tierToIntrinsicRank(def.tier)}
                              className="h-10 w-10"
                            />
                          ),
                          def,
                        };
                      })}
                      renderDetail={({ def }) => (
                        <div>
                          <AbilityFxLauncher name={def.key} />
                          <AbilityCard
                            def={def}
                            holders={
                              holders.get(normalizeAbilityKey(def.key)) ??
                              holders.get(def.key) ??
                              []
                            }
                            open
                            onToggle={() => {}}
                            isAdmin={isAdmin}
                            isCustom={customKeys.has(def.key)}
                            onEdit={() => setEditingDef(def)}
                            onDeleteCustom={() => setDeletingDef(def)}
                            pinned={isPinned(def.key)}
                            onTogglePin={() =>
                              togglePin({ key: def.key, label: def.label, sector: sec })
                            }
                            comparing={comparePick.includes(def.key)}
                            onToggleCompare={() => toggleCompare(def.key)}
                            onJumpToAbility={(key) => {
                              const hit = defs.find(
                                (x) =>
                                  x.key === key ||
                                  normalizeAbilityKey(x.key) === normalizeAbilityKey(key),
                              );
                              if (hit) {
                                setSector(abilitySector(hit));
                                setOpenKey(hit.key);
                              }
                            }}
                          />
                        </div>
                      )}
                    />
                  </div>
                ),
              };
            })}
          />
        </LoreBreadcrumbProvider>
      ) : (
        <>
          <section
            aria-label="Abilities, skills, and roles sectors"
            className={
              isManga
                ? "mb-6 grid gap-2.5 sm:grid-cols-3"
                : isMinimal
                  ? "mb-6 flex flex-wrap gap-2 border-b border-border pb-3"
                  : "mb-6 grid gap-3 sm:grid-cols-3"
            }
          >
            {ABILITY_SECTOR_ORDER.map((sec, idx) => {
              const active = sector === sec;
              const count = bySector[sec].length;
              const SectorIcon = sec === "ability" ? Sparkles : sec === "skill" ? Swords : Shield;
              if (isManga) {
                return (
                  <button
                    key={sec}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => selectSector(sec)}
                    className={`manga-panel flex items-center justify-between gap-3 border-[3px] border-foreground px-4 py-3 text-left transition-transform ${
                      active
                        ? "bg-foreground text-background shadow-[4px_4px_0_#b91c1c]"
                        : "bg-card text-foreground hover:-translate-y-0.5"
                    }`}
                  >
                    <div className="min-w-0">
                      <p
                        className={`font-mono text-[10px] font-bold uppercase tracking-[0.2em] ${
                          active ? "text-[#fca5a5]" : "text-muted-foreground"
                        }`}
                      >
                        0{idx + 1} // {ABILITY_SECTOR_JP[sec]}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 font-display text-xl uppercase tracking-wide">
                        <SectorIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{ABILITY_SECTOR_LABELS[sec]}</span>
                      </p>
                    </div>
                    <span
                      className={`border-2 px-2 py-0.5 font-mono text-xs font-bold ${
                        active
                          ? "border-[#fca5a5] bg-[#b91c1c] text-white"
                          : "border-foreground bg-background text-foreground"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              }
              if (isMinimal) {
                return (
                  <button
                    key={sec}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => selectSector(sec)}
                    className={`inline-flex items-center gap-2 border px-3.5 py-1.5 text-sm ${
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <SectorIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{ABILITY_SECTOR_LABELS[sec]}</span>
                    <span className="font-mono text-xs opacity-80">{count}</span>
                  </button>
                );
              }
              return (
                <button
                  key={sec}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectSector(sec)}
                  className={`glass rounded-2xl border p-4 text-left transition ${
                    active
                      ? "border-accent bg-accent/10 shadow-[0_0_24px_rgba(212,175,55,0.14)]"
                      : "border-border/70 hover:border-accent/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <SectorIcon
                        className={`h-4 w-4 ${active ? "text-accent" : "text-muted-foreground"}`}
                        aria-hidden="true"
                      />
                      {ABILITY_SECTOR_LABELS[sec]}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                        active
                          ? "bg-accent text-accent-foreground"
                          : "bg-secondary/70 text-muted-foreground"
                      }`}
                    >
                      {count}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {ABILITY_SECTOR_DESCRIPTIONS[sec]}
                  </p>
                </button>
              );
            })}
          </section>

          {(tier !== "all" || rankFilter !== 0 || needle.length > 0 || openKey !== null) && (
            <LoreBreadcrumb
              segments={[
                {
                  id: "abilities-hub-root",
                  label: ABILITY_SECTOR_LABELS[sector],
                  onClick: () => {
                    setTier("all");
                    setRankFilter(0);
                    setQ("");
                    setOpenKey(null);
                  },
                },
                ...(tier !== "all"
                  ? [
                      {
                        id: `abilities-tier-${tier}`,
                        label: TIER_LABELS[tier],
                        onClick:
                          rankFilter !== 0 || needle.length > 0 || openKey !== null
                            ? () => {
                                setRankFilter(0);
                                setQ("");
                                setOpenKey(null);
                              }
                            : undefined,
                      },
                    ]
                  : []),
                ...(rankFilter !== 0
                  ? [
                      {
                        id: `abilities-rank-${rankFilter}`,
                        label: `Rank ${abilityRankMeta(rankFilter).roman}`,
                        onClick:
                          needle.length > 0 || openKey !== null
                            ? () => {
                                setQ("");
                                setOpenKey(null);
                              }
                            : undefined,
                      },
                    ]
                  : []),
                ...(needle.length > 0
                  ? [
                      {
                        id: "abilities-search",
                        label: `Search: "${q.trim()}"`,
                        onClick: openKey !== null ? () => setOpenKey(null) : undefined,
                      },
                    ]
                  : []),
                ...(openKey
                  ? [
                      {
                        id: `abilities-open-${openKey}`,
                        label: defs.find((d) => d.key === openKey)?.label ?? openKey,
                      },
                    ]
                  : []),
              ]}
            />
          )}
          <div
            className={`mb-6 flex flex-wrap items-center gap-2 ${
              isManga ? "manga-panel border-[3px] border-foreground bg-card p-3" : ""
            }`}
          >
            <div className="relative min-w-0 flex-1 sm:flex-initial">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute z-10 left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={`Search ${ABILITY_SECTOR_LABELS[sector].toLowerCase()} or characters…`}
                className={
                  isManga
                    ? "h-9 w-full rounded-none border-2 border-foreground bg-background pl-8 font-mono text-xs sm:w-64"
                    : "glass h-9 w-full rounded-full pl-8 text-sm sm:w-64"
                }
              />
            </div>
            <button
              type="button"
              onClick={() => setPinnedOnly((v) => !v)}
              aria-pressed={pinnedOnly}
              className={
                isManga
                  ? `inline-flex h-9 items-center gap-1.5 border-2 border-foreground px-3 font-mono text-[10px] font-bold uppercase tracking-wider ${
                      pinnedOnly
                        ? "border-[#b91c1c] bg-[#b91c1c] text-white"
                        : "bg-background text-foreground hover:bg-secondary"
                    }`
                  : `inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition ${
                      pinnedOnly
                        ? "border-accent bg-accent/15 text-foreground"
                        : "border-border/70 text-muted-foreground hover:text-foreground"
                    }`
              }
            >
              <Bookmark className="h-3.5 w-3.5" fill={pinnedOnly ? "currentColor" : "none"} />
              <span>Pinned</span>
              {pins.length > 0 && (
                <span className="font-mono text-[10px] opacity-80">({pins.length})</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              aria-expanded={filtersOpen}
              className={
                isManga
                  ? `inline-flex h-9 items-center gap-1.5 border-2 border-foreground px-3 font-mono text-[10px] font-bold uppercase tracking-wider sm:hidden ${
                      filtersOpen || activeFilterCount > 0
                        ? "bg-foreground text-background"
                        : "bg-background text-foreground"
                    }`
                  : `inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition sm:hidden ${
                      filtersOpen || activeFilterCount > 0
                        ? "border-accent bg-accent/15 text-foreground"
                        : "border-border/70 text-muted-foreground"
                    }`
              }
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
            </button>
            {(activeFilterCount > 0 || needle.length > 0) && (
              <button
                type="button"
                onClick={clearFilters}
                className={
                  isManga
                    ? "inline-flex h-9 items-center gap-1 border-2 border-foreground bg-background px-2.5 font-mono text-[10px] font-bold uppercase text-foreground hover:bg-secondary"
                    : "inline-flex h-9 items-center gap-1 rounded-full border border-border/70 px-2.5 text-xs text-muted-foreground hover:border-accent hover:text-foreground"
                }
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            )}
            <div
              className={`${filtersOpen ? "flex" : "hidden"} basis-full flex-wrap items-center gap-2 pt-1 sm:flex`}
            >
              {sectorTiers.length > 1 && (
                <>
                  <button
                    onClick={() => setTier("all")}
                    className={
                      isManga
                        ? `border-2 border-foreground px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider ${
                            tier === "all"
                              ? "bg-foreground text-background"
                              : "bg-background text-foreground hover:bg-secondary"
                          }`
                        : `rounded-full px-3 py-1 text-xs ${tier === "all" ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`
                    }
                  >
                    All
                  </button>
                  {sectorTiers.map((t) => (
                    <button
                      key={t}
                      onClick={() => setTier(tier === t ? "all" : t)}
                      className={
                        isManga
                          ? `border-2 border-foreground px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider ${
                              tier === t
                                ? "border-[#b91c1c] bg-[#b91c1c] text-white"
                                : "bg-background text-foreground hover:bg-secondary"
                            }`
                          : `rounded-full px-3 py-1 text-xs ${tier === t ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`
                      }
                    >
                      {TIER_LABELS[t]}
                    </button>
                  ))}
                </>
              )}
              <div className="flex basis-full flex-wrap items-center gap-1.5 pt-1">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Emblem Rank:
                </span>
                <button
                  type="button"
                  onClick={() => setRankFilter(0)}
                  className={
                    isManga
                      ? `border border-foreground px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          rankFilter === 0
                            ? "bg-foreground text-background"
                            : "bg-background text-foreground hover:bg-secondary"
                        }`
                      : `rounded-full px-2.5 py-0.5 text-[11px] ${
                          rankFilter === 0
                            ? "bg-accent text-accent-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        }`
                  }
                >
                  All I–V
                </button>
                {ABILITY_RANKS.map((rk) => {
                  const meta = abilityRankMeta(rk);
                  const active = rankFilter === rk;
                  return (
                    <button
                      key={rk}
                      type="button"
                      onClick={() => setRankFilter(active ? 0 : rk)}
                      className={
                        isManga
                          ? `border border-foreground px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                              active
                                ? "border-[#b91c1c] bg-[#b91c1c] text-white"
                                : "bg-background text-foreground hover:bg-secondary"
                            }`
                          : `rounded-full border px-2.5 py-0.5 font-mono text-[11px] transition ${
                              active
                                ? "border-accent bg-accent/15 text-foreground"
                                : "border-border/60 text-muted-foreground hover:text-foreground"
                            }`
                      }
                      style={!isManga && active ? { borderColor: meta.ringColor } : undefined}
                    >
                      {meta.roman} · {meta.shortTitle}
                    </button>
                  );
                })}
              </div>
              <div className="flex basis-full flex-wrap items-center gap-1.5 pt-1">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Group:
                </span>
                <button
                  type="button"
                  onClick={() => setGroupFilter("all")}
                  className={
                    isManga
                      ? `border border-foreground px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          groupFilter === "all"
                            ? "bg-foreground text-background"
                            : "bg-background text-foreground hover:bg-secondary"
                        }`
                      : `rounded-full px-2.5 py-0.5 text-[11px] ${
                          groupFilter === "all"
                            ? "bg-accent text-accent-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        }`
                  }
                >
                  All
                </button>
                {presentGroups.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGroupFilter(groupFilter === g ? "all" : g)}
                    className={
                      isManga
                        ? `border border-foreground px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            groupFilter === g
                              ? "border-[#b91c1c] bg-[#b91c1c] text-white"
                              : "bg-background text-foreground hover:bg-secondary"
                          }`
                        : `rounded-full px-2.5 py-0.5 text-[11px] ${
                            groupFilter === g
                              ? "bg-accent text-accent-foreground"
                              : "text-muted-foreground hover:text-foreground"
                          }`
                    }
                  >
                    {ABILITY_GROUP_LABELS[g as AbilityDef["group"]] ?? g}
                  </button>
                ))}
                <span className="ml-2 font-mono text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Codex Branch:
                </span>
                <select
                  value={branchFilter}
                  onChange={(e) => setBranchFilter(e.target.value)}
                  aria-label="Filter by Codex branch"
                  className={
                    isManga
                      ? "h-7 border-2 border-foreground bg-background px-2 font-mono text-[10px] font-bold uppercase"
                      : "glass h-7 rounded-full px-2.5 text-[11px] text-foreground"
                  }
                >
                  <option value="all">All branches ({presentBranches.length})</option>
                  {presentBranches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label} ({b.branchTier})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {isLoading ? (
            <EntityGridSkeleton count={6} />
          ) : filtered.length === 0 ? (
            isManga ? (
              <MangaThoughtBox label="EMPTY SECTOR" className="py-12 text-center">
                No {ABILITY_SECTOR_LABELS[sector].toLowerCase()} match this filter or search.
              </MangaThoughtBox>
            ) : (
              <p className="py-16 text-center text-sm text-muted-foreground">
                No {ABILITY_SECTOR_LABELS[sector].toLowerCase()} match.
              </p>
            )
          ) : sector === "role" ? (
            byRoleBranch.map(([bId, group], gIdx) => (
              <MotionSection
                key={bId}
                as="section"
                delay={Math.min(gIdx * 0.04, 0.2)}
                className="mb-8"
              >
                {isManga ? (
                  <h2 className="mb-4 flex items-center justify-between gap-2 border-b-[3px] border-foreground pb-2">
                    <span className="flex items-center gap-2 font-display text-2xl uppercase tracking-wider">
                      <HankoStamp kanji={ABILITY_SECTOR_JP.role} tilt={-2} />
                      <span>{group.label}</span>
                    </span>
                    <span className="border border-foreground bg-foreground px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-background">
                      {group.items.length} ROLES
                    </span>
                  </h2>
                ) : (
                  <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                    {group.label}{" "}
                    <span className="text-muted-foreground">({group.items.length})</span>
                  </h2>
                )}
                <div className="scu-card-grid grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {group.items.map((d, idx) => (
                    <AbilityCard
                      key={d.key}
                      index={idx}
                      def={d}
                      previewRank={rankFilter !== 0 ? rankFilter : undefined}
                      holders={holders.get(normalizeAbilityKey(d.key)) ?? holders.get(d.key) ?? []}
                      open={openKey === d.key}
                      onToggle={() => {
                        sfx.click();
                        const nextOpen = openKey === d.key ? null : d.key;
                        setOpenKey(nextOpen);
                        if (nextOpen) {
                          abilityCtx?.selectAbility(d.key, {
                            rank: rankFilter !== 0 ? rankFilter : tierToIntrinsicRank(d.tier),
                            triggerImpact: false,
                          });
                        }
                      }}
                      isAdmin={isAdmin}
                      isCustom={customKeys.has(d.key)}
                      onEdit={() => setEditingDef(d)}
                      onDeleteCustom={() => setDeletingDef(d)}
                      pinned={isPinned(d.key)}
                      onTogglePin={() => togglePin({ key: d.key, label: d.label, sector })}
                      comparing={comparePick.includes(d.key)}
                      onToggleCompare={() => toggleCompare(d.key)}
                      onJumpToAbility={(key) => {
                        const hit = defs.find(
                          (x) =>
                            x.key === key ||
                            normalizeAbilityKey(x.key) === normalizeAbilityKey(key),
                        );
                        if (hit) {
                          setSector(abilitySector(hit));
                          setOpenKey(hit.key);
                        }
                      }}
                    />
                  ))}
                </div>
              </MotionSection>
            ))
          ) : (
            presentTiers.map((t, tIdx) => (
              <MotionSection
                key={t}
                as="section"
                delay={Math.min(tIdx * 0.04, 0.2)}
                className="mb-8"
              >
                {isManga ? (
                  <h2 className="mb-4 flex items-center justify-between gap-2 border-b-[3px] border-foreground pb-2">
                    <span className="flex items-center gap-2 font-display text-2xl uppercase tracking-wider">
                      <HankoStamp kanji={t.slice(0, 3).toUpperCase()} tilt={-2} />
                      <span>{TIER_LABELS[t]}</span>
                    </span>
                    <span className="border border-foreground bg-foreground px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-background">
                      {byTier.get(t)?.length ?? 0} ENTRIES
                    </span>
                  </h2>
                ) : (
                  <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ background: tierColor(t) }}
                    />
                    {TIER_LABELS[t]}{" "}
                    <span className="text-muted-foreground">({byTier.get(t)?.length ?? 0})</span>
                  </h2>
                )}
                <div className="scu-card-grid grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {(byTier.get(t) ?? []).map((d, idx) => (
                    <AbilityCard
                      key={d.key}
                      index={idx}
                      def={d}
                      previewRank={rankFilter !== 0 ? rankFilter : undefined}
                      holders={holders.get(normalizeAbilityKey(d.key)) ?? holders.get(d.key) ?? []}
                      open={openKey === d.key}
                      onToggle={() => {
                        sfx.click();
                        const nextOpen = openKey === d.key ? null : d.key;
                        setOpenKey(nextOpen);
                        if (nextOpen) {
                          abilityCtx?.selectAbility(d.key, {
                            rank: rankFilter !== 0 ? rankFilter : tierToIntrinsicRank(d.tier),
                            triggerImpact: false,
                          });
                        }
                      }}
                      isAdmin={isAdmin}
                      isCustom={customKeys.has(d.key)}
                      onEdit={() => setEditingDef(d)}
                      onDeleteCustom={() => setDeletingDef(d)}
                      pinned={isPinned(d.key)}
                      onTogglePin={() => togglePin({ key: d.key, label: d.label, sector })}
                      comparing={comparePick.includes(d.key)}
                      onToggleCompare={() => toggleCompare(d.key)}
                      onJumpToAbility={(key) => {
                        const hit = defs.find(
                          (x) =>
                            x.key === key ||
                            normalizeAbilityKey(x.key) === normalizeAbilityKey(key),
                        );
                        if (hit) {
                          setSector(abilitySector(hit));
                          setOpenKey(hit.key);
                        }
                      }}
                    />
                  ))}
                </div>
              </MotionSection>
            ))
          )}
        </>
      )}
      {comparePick.length > 0 && (
        <div
          className={`fixed bottom-20 left-1/2 z-40 flex w-[min(94vw,540px)] -translate-x-1/2 flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 shadow-xl ${
            isManga
              ? "border-[3px] border-foreground bg-card font-mono text-xs"
              : "glass rounded-2xl border border-accent/50 bg-background/95 text-xs backdrop-blur-md"
          }`}
        >
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <Scale className="h-3.5 w-3.5 shrink-0 text-accent" />
            {comparePick.map((k) => {
              const label = defs.find((d) => d.key === k)?.label ?? baseAbilityDef(k)?.label ?? k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => toggleCompare(k)}
                  className="inline-flex max-w-[160px] items-center gap-1 rounded-full border border-border bg-secondary/70 px-2 py-0.5 text-[11px] hover:border-accent"
                  title="Remove from comparison"
                >
                  <span className="truncate">{label}</span>
                  <X className="h-3 w-3 shrink-0" />
                </button>
              );
            })}
            {comparePick.length === 1 && (
              <span className="text-[11px] text-muted-foreground">Pick 1 more to compare</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {comparePick.length === 2 && (
              <Link
                to="/compare"
                search={{ mode: "powers", pa: comparePick[0], pb: comparePick[1] }}
                className={
                  isManga
                    ? "inline-flex items-center gap-1 border-2 border-foreground bg-foreground px-3 py-1 font-bold uppercase text-background"
                    : "inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 font-semibold text-accent-foreground hover:opacity-90"
                }
              >
                <ArrowLeftRight className="h-3 w-3" /> Compare
              </Link>
            )}
            <button
              type="button"
              onClick={() => setComparePick([])}
              className="text-[11px] text-muted-foreground hover:text-foreground"
            >
              Clear
            </button>
          </div>
        </div>
      )}
      <DeleteConfirmDialog
        open={!!deletingDef}
        onOpenChange={(open) => {
          if (!open) setDeletingDef(null);
        }}
        title={`Remove "${deletingDef?.label ?? "ability"}" from registry?`}
        description="This permanently removes this custom ability and any registry overrides."
        confirmLabel="Remove"
        busyLabel="Removing…"
        busy={deletingBusy}
        onConfirm={deleteCustom}
      />
    </main>
  );
}

function tierColor(t: AbilityTier): string {
  switch (t) {
    case "Mythic":
      return "#ff2d2d";
    case "Legendary":
      return "#d4af37";
    case "Rare":
      return "#38bdf8";
    case "Exceptional":
      return "#a78bfa";
    case "Unique":
      return "#f59e0b";
    case "Ancient":
      return "#78716c";
    default:
      return "#64748b";
  }
}

const AbilityCard = memo(function AbilityCard({
  index = 0,
  def,
  previewRank,
  holders,
  open,
  onToggle,
  isAdmin,
  isCustom,
  onDeleteCustom,
  onEdit,
  pinned = false,
  onTogglePin,
  comparing = false,
  onToggleCompare,
  onJumpToAbility,
}: {
  index?: number;
  def: AbilityDef;
  previewRank?: AbilityEmblemRank | undefined;
  holders: Entity[];
  open: boolean;
  onToggle: () => void;
  isAdmin: boolean;
  isCustom: boolean;
  onDeleteCustom: () => void;
  onEdit: () => void;
  pinned?: boolean;
  onTogglePin?: () => void;
  comparing?: boolean;
  onToggleCompare?: () => void;
  onJumpToAbility?: (key: string) => void;
}) {
  const abilityCtx = useOptionalAbilityContext();
  const lineages = useAbilityLineages();
  const isManga = useIsManga();
  const activeGenre = useActiveGenre();
  const themeCtx = useOptionalThemeContext();
  const { motionActive } = useAppMotion();
  const isFantasy =
    (themeCtx
      ? themeCtx.primarySystem === "manga" && themeCtx.mangaSubTheme === "fantasy"
      : false) ||
    (isManga && activeGenre === "fantasy");
  const intrinsicRank = tierToIntrinsicRank(def.tier);
  const displayRank = previewRank ?? intrinsicRank;
  const holdersMasked = useSpoilerMask("abilities");
  const isStaff = useIsStaff();
  const effectiveCardRank = abilityCtx?.getActiveAbilityRank(def.key) ?? displayRank;
  const matchingChains = useMemo(() => {
    const nk = normalizeAbilityKey(def.key);
    const nl = normalizeAbilityKey(def.label);
    return lineages
      .filter((lin) =>
        lin.steps.some((step) => {
          const sk = normalizeAbilityKey(step);
          return sk === nk || sk === nl;
        }),
      )
      .slice(0, 3);
  }, [lineages, def.key, def.label]);
  return (
    <MotionCard
      index={index}
      className={
        isFantasy
          ? `manga-panel manga-panel-hover ${motionActive ? "card-idle-breath" : ""} fantasy-mint-aura-hover hover:mint-emerald-aura focus-within:mint-emerald-aura group relative rounded-lg border-2 border-[#c5a869] bg-[#15221b] p-3.5 text-[#f5ebe6]`
          : isManga
            ? "manga-panel manga-panel-hover manga-card-scale relative border-2 border-border bg-card transition-transform hover:-translate-y-0.5"
            : "glass rounded-2xl p-4 transition-shadow"
      }
      style={
        isFantasy && motionActive
          ? { animationDelay: `${(index % 6) * 0.45}s` }
          : isManga
            ? undefined
            : { boxShadow: `0 0 12px ${def.color}22, inset 0 0 0 1px ${def.color}33` }
      }
    >
      {isManga && <GenreCardFrame theme={activeGenre ?? "manga-ink"} compact />}
      {isFantasy && <IvyDecoration variant="card" />}
      <div className="relative flex w-full items-start gap-3">
        <AbilityRankEmblem
          ability={def.key}
          rank={effectiveCardRank}
          size="sm"
          className="shrink-0"
          onRankChange={(nextRank) =>
            abilityCtx?.setCharacterAbilityRank(def.key, nextRank, { celebrateOnApex: false })
          }
        />
        <button onClick={onToggle} className="min-w-0 flex-1 text-left">
          <span className="flex items-center justify-between gap-2">
            <span
              className={
                isFantasy
                  ? "truncate font-display text-lg uppercase tracking-wide text-[#f5ebe6] group-hover:text-[#5ce1b8]"
                  : isManga
                    ? "truncate font-display text-lg uppercase tracking-wide"
                    : "truncate font-medium"
              }
            >
              {def.label}
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              {pinned && (
                <Bookmark
                  className="h-3.5 w-3.5 text-accent"
                  fill="currentColor"
                  aria-label="Pinned"
                />
              )}
              {comparing && (
                <Scale className="h-3.5 w-3.5 text-accent" aria-label="Selected to compare" />
              )}
              <ChevronDown
                className={`h-4 w-4 shrink-0 transition-transform ${
                  isFantasy ? "text-[#c5a869]" : "text-muted-foreground"
                } ${open ? "rotate-180" : ""}`}
              />
            </span>
          </span>
          <span
            className={`mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] uppercase tracking-wider ${
              isFantasy ? "text-[#e6dcc5]" : "text-muted-foreground"
            }`}
          >
            <span
              style={isManga ? undefined : ({ "--tier": def.color } as CSSProperties)}
              className={
                isFantasy
                  ? "font-bold text-[#5ce1b8]"
                  : isManga
                    ? "font-bold text-primary"
                    : // Tier colours alone fell under 4.5:1 at 10px on dark cards; lift them toward white there.
                      "text-[var(--tier)] dark:text-[color-mix(in_oklab,var(--tier)_45%,white)]"
              }
            >
              {def.tier}
            </span>
            <span>·</span>
            <span>{ABILITY_GROUP_LABELS[def.group]}</span>
            <span>·</span>
            <span className={isFantasy ? "text-[#c5a869]" : "text-foreground/70"}>
              {branchForAbility(def.label, def.description, def.group).label}
            </span>
            <span>·</span>
            <span>
              {holders.length} {holders.length === 1 ? "holder" : "holders"}
            </span>
            <AbilityRankPips rank={effectiveCardRank} showLabel compact className="ml-auto" />
          </span>
        </button>
      </div>
      {def.description && (
        <p
          className={
            isFantasy
              ? "parchment-dot-grid relative mt-2.5 rounded border border-[#c5a869]/70 p-2.5 text-xs text-[#15221b]"
              : "relative mt-2 text-xs text-muted-foreground"
          }
        >
          {def.description}
        </p>
      )}

      <MotionPresence initial={false}>
        {open && (
          <MotionSection key="ability-holders" className="mt-3 border-t border-border pt-3">
            {emblemRoleFromAbilityKey(def.key) && isAdmin && (
              <RoleHoldersManager
                roleLabel={emblemRoleFromAbilityKey(def.key)!}
                holders={holders}
              />
            )}
            {holders.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No characters carry this yet. Staff can use Assign characters below.
              </p>
            ) : holdersMasked ? (
              <p className="text-xs italic text-muted-foreground">
                Holder names are hidden to avoid spoilers.
              </p>
            ) : (
              <div className="space-y-2.5">
                <AbilityHoldersChips abilityKey={def.key} />
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {holders.map((e) => {
                    const holderRank = abilityCtx?.resolveCharacterRank(e.id, def.key);
                    return (
                      <Link
                        key={e.id}
                        to="/character"
                        search={{ e: e.id }}
                        className={
                          isManga
                            ? "flex items-center justify-between gap-2 border-2 border-foreground/80 bg-background px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase hover:bg-primary hover:text-primary-foreground"
                            : "flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-secondary/50 px-2.5 py-1.5 text-xs transition hover:border-accent"
                        }
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent/20 text-[10px] font-bold text-accent">
                            {e.name.charAt(0)}
                          </span>
                          <span className="truncate font-medium text-foreground">{e.name}</span>
                        </span>
                        {holderRank && (
                          <span className="shrink-0 font-mono text-[10px] font-semibold text-accent">
                            {abilityRankMeta(holderRank).roman}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
            {matchingChains.length > 0 && (
              <div className="mt-3 border-t border-border/50 pt-2.5">
                <p className="mb-1.5 flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-muted-foreground">
                  <GitBranch className="h-3 w-3 text-accent" />
                  Upgrade {matchingChains.length === 1 ? "chain" : "chains"}
                </p>
                <div className="space-y-2">
                  {matchingChains.map((lin) => {
                    const unconfirmed = /unconfirmed/i.test(lin.label);
                    const nk = normalizeAbilityKey(def.key);
                    const nl = normalizeAbilityKey(def.label);
                    return (
                      <div key={lin.id} className="space-y-1">
                        <p className="text-[11px] font-medium text-foreground/90">{lin.label}</p>
                        <div className="flex flex-wrap items-center gap-1">
                          {lin.steps.map((step, sIdx) => {
                            const sk = normalizeAbilityKey(step);
                            const isCurrent = sk === nk || sk === nl;
                            const label = baseAbilityDef(step)?.label ?? step.replace(/_/g, " ");
                            return (
                              <span
                                key={`${lin.id}-${step}-${sIdx}`}
                                className="inline-flex items-center gap-1"
                              >
                                {!unconfirmed && sIdx > 0 && (
                                  <span
                                    className="text-[10px] text-muted-foreground"
                                    aria-hidden="true"
                                  >
                                    ›
                                  </span>
                                )}
                                {isCurrent ? (
                                  <span className="rounded-full border border-accent bg-accent/20 px-2 py-0.5 text-[10px] font-semibold text-foreground">
                                    {label}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => onJumpToAbility?.(step)}
                                    className="rounded-full border border-border/70 bg-secondary/40 px-2 py-0.5 text-[10px] text-muted-foreground transition hover:border-accent hover:text-foreground"
                                  >
                                    {label}
                                  </button>
                                )}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="mt-3 border-t border-border/50 pt-2.5">
              <p className="mb-1.5 text-[10px] uppercase tracking-widest text-muted-foreground">
                Rank progression (I–V)
              </p>
              <AbilityRankProgressionStrip
                ability={def.key}
                currentRank={effectiveCardRank}
                onSelectRank={
                  abilityCtx
                    ? (nextRank) =>
                        abilityCtx.setCharacterAbilityRank(def.key, nextRank, {
                          triggerImpact: nextRank >= 4,
                        })
                    : undefined
                }
                size="xs"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Link
                to="/abilities"
                search={{ tab: "fx", ability: def.key }}
                onClick={() =>
                  abilityCtx?.selectAbility(def.key, {
                    rank: displayRank,
                    triggerImpact: false,
                  })
                }
                className="flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
              >
                <Flame className="h-3 w-3" /> Inspect in Ability FX →
              </Link>
              <Link
                to="/abilities"
                search={{ tab: "action", ability: def.key }}
                onClick={() =>
                  abilityCtx?.selectAbility(def.key, {
                    rank: displayRank,
                    triggerImpact: false,
                  })
                }
                className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-accent hover:underline"
              >
                <Swords className="h-3 w-3" /> Ability in Action →
              </Link>
              {onTogglePin && (
                <button
                  type="button"
                  onClick={onTogglePin}
                  aria-pressed={pinned}
                  className={`flex items-center gap-1 text-[11px] font-medium transition ${
                    pinned ? "text-accent" : "text-muted-foreground hover:text-accent"
                  }`}
                >
                  <Bookmark className="h-3 w-3" fill={pinned ? "currentColor" : "none"} />
                  {pinned ? "Pinned" : "Pin"}
                </button>
              )}
              {onToggleCompare && (
                <button
                  type="button"
                  onClick={onToggleCompare}
                  aria-pressed={comparing}
                  className={`flex items-center gap-1 text-[11px] font-medium transition ${
                    comparing ? "text-accent" : "text-muted-foreground hover:text-accent"
                  }`}
                >
                  <Scale className="h-3 w-3" />
                  {comparing ? "Selected to compare" : "Compare"}
                </button>
              )}
              {isStaff && (
                <button
                  type="button"
                  onClick={() => openAbilityAssign({ ability: def.key })}
                  className="flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
                  data-testid="ability-assign-open"
                >
                  <Plus className="h-3 w-3" /> Assign characters
                </button>
              )}
              {isAdmin && (
                <>
                  <button
                    onClick={onEdit}
                    className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-accent"
                  >
                    <Pencil className="h-3 w-3" /> Edit ability
                  </button>
                  {isCustom && (
                    <button
                      onClick={onDeleteCustom}
                      className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3 w-3" /> Remove from registry
                    </button>
                  )}
                </>
              )}
            </div>
          </MotionSection>
        )}
      </MotionPresence>
    </MotionCard>
  );
});

function RoleHoldersManager({
  roleLabel,
  holders,
}: {
  roleLabel: EmblemRoleLabel;
  holders: Entity[];
}) {
  const qc = useQueryClient();
  const { data: characters = [] } = useQuery(entitiesQuery(["character"]));
  const [selectedId, setSelectedId] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const holderIds = useMemo(() => new Set(holders.map((h) => h.id)), [holders]);
  const candidates = useMemo(
    () =>
      characters.filter((c) => !holderIds.has(c.id)).sort((a, b) => a.name.localeCompare(b.name)),
    [characters, holderIds],
  );

  useEffect(() => {
    if (!selectedId || holderIds.has(selectedId)) {
      setSelectedId(candidates[0]?.id ?? "");
    }
  }, [selectedId, holderIds, candidates]);

  const handleToggle = async (target: Entity, attach: boolean) => {
    setBusyId(target.id);
    try {
      const currentRoles = resolveEntityEmblemRoles(target);
      await toggleSingleRoleOnEntity({
        qc,
        entityId: target.id,
        roleLabel,
        attach,
        currentRoles,
      });
      toast.success(
        attach
          ? `Attached ${roleLabel} emblem to ${target.name}`
          : `Removed ${roleLabel} emblem from ${target.name}`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update role assignment.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mb-3 space-y-2 rounded-lg border border-border/70 bg-background/40 p-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          Attach role emblem to character
        </span>
        <RoleEmblemBadge role={roleLabel} size="xs" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label={`Select character for ${roleLabel}`}
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="h-8 min-w-[160px] flex-1 rounded-md border border-input bg-background px-2 text-xs"
        >
          {candidates.length === 0 ? (
            <option value="">All characters already hold this role</option>
          ) : (
            candidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))
          )}
        </select>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!selectedId || busyId !== null}
          onClick={() => {
            const target = candidates.find((c) => c.id === selectedId);
            if (target) void handleToggle(target, true);
          }}
        >
          <Plus className="mr-1 h-3 w-3" />
          Attach role
        </Button>
      </div>
      {holders.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-0.5">
          {holders.map((h) => (
            <button
              key={h.id}
              type="button"
              disabled={busyId !== null}
              onClick={() => void handleToggle(h, false)}
              title={`Remove ${roleLabel} from ${h.name}`}
              className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-secondary/40 px-2 py-0.5 text-[10px] hover:border-destructive hover:text-destructive disabled:opacity-50"
            >
              <span>{h.name}</span>
              <X className="h-2.5 w-2.5" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function AddAbilityForm({
  defaultSector = "ability",
  onSaved,
}: {
  defaultSector?: AbilitySector;
  onSaved: (addedDef?: AbilityDef) => void;
}) {
  const [label, setLabel] = useState("");
  const [tier, setTier] = useState<AbilityTier>(
    defaultSector === "role" ? "Role" : defaultSector === "skill" ? "Standard" : "Rare",
  );
  const [group, setGroup] = useState<AbilityDef["group"]>(
    defaultSector === "role" ? "role" : defaultSector === "skill" ? "art" : "power",
  );
  const [color, setColor] = useState("#a855f7");
  const [emblem, setEmblem] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();

  const submit = async () => {
    const clean = label.trim();
    if (!clean || busy) return;
    setBusy(true);
    try {
      const def: AbilityDef = {
        key: `custom_${normalizeAbilityKey(clean)}`,
        label: clean,
        tier,
        group: tier === "Role" ? "role" : group,
        color,
        icon: Sparkles,
        ...(description.trim() ? { description: description.trim() } : {}),
      };
      saveCustomAbility(def);
      if (emblem) {
        saveAbilityOverride(def.key, { emblem });
        await saveAppSetting<Record<string, unknown>>(OVERRIDES_SETTINGS_KEY, (current) => ({
          ...current,
          [def.key]: { ...(current[def.key] as Record<string, unknown> | undefined), emblem },
        }));
      }
      // Mirror to app_settings so other devices pick it up.
      const { data: existing, error: readErr } = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", CUSTOM_SETTINGS_KEY)
        .maybeSingle();
      if (readErr) throw readErr;
      const list = Array.isArray(existing?.value)
        ? [...(existing.value as unknown as AbilityDef[])]
        : [];
      const idx = list.findIndex((a) => normalizeAbilityKey(a.key) === def.key);
      if (idx >= 0) list[idx] = def;
      else list.push(def);
      const { error } = await supabase.from("app_settings").upsert({
        key: CUSTOM_SETTINGS_KEY,
        value: list as unknown as NonNullable<Json>,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      void invalidateArchive(qc);
      toast.success(`"${clean}" added to the registry.`);
      onSaved(def);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save ability.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="glass mb-6 grid gap-3 rounded-2xl p-4 sm:grid-cols-2">
      <div className="grid gap-1.5 sm:col-span-2">
        <Label>Ability name</Label>
        <Input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder='e.g. "Null Field"'
          className="h-9"
        />
      </div>
      <div className="grid gap-1.5">
        <Label>Rarity tier</Label>
        <select
          value={tier}
          onChange={(e) => setTier(e.target.value as AbilityTier)}
          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
        >
          {TIER_ORDER.filter((t) => t !== "Role").map((t) => (
            <option key={t} value={t}>
              {TIER_LABELS[t]}
            </option>
          ))}
          <option value="Role">Role</option>
        </select>
      </div>
      <div className="grid gap-1.5">
        <Label>Group</Label>
        <select
          value={tier === "Role" ? "role" : group}
          disabled={tier === "Role"}
          onChange={(e) => setGroup(e.target.value as AbilityDef["group"])}
          className="h-9 rounded-md border border-input bg-background px-2 text-sm disabled:opacity-60"
        >
          {(Object.entries(ABILITY_GROUP_LABELS) as [AbilityDef["group"], string][]).map(
            ([g, lbl]) => (
              <option key={g} value={g}>
                {lbl}
              </option>
            ),
          )}
        </select>
      </div>
      <div className="grid gap-1.5">
        <Label>Glow color</Label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-9 w-12 cursor-pointer rounded border border-input bg-background"
          />
          <Input
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-9 font-mono text-xs"
          />
        </div>
      </div>
      <div className="grid gap-1.5">
        <Label>Emblem (all 5 UIs)</Label>
        <select
          value={emblem}
          onChange={(e) => {
            const nextId = e.target.value;
            setEmblem(nextId);
            const hit = EMBLEM_CATALOG.find((x) => x.id === nextId);
            if (hit) setColor(hit.defaultColor);
          }}
          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
        >
          <option value="">Auto (by story)</option>
          {EMBLEM_CATEGORIES.map((cat) => (
            <optgroup key={cat} label={cat}>
              {EMBLEM_CATALOG.filter((x) => x.category === cat).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
      <div className="grid gap-1.5 sm:col-span-2">
        <Label>Description (optional)</Label>
        <Input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Shown on the ability card and badge tooltip"
          className="h-9"
        />
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border/60 bg-background/40 px-3 py-2 sm:col-span-2">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          Emblem Preview:
        </span>
        <AbilityBadge
          name={label.trim() || "New Ability"}
          level={tierToIntrinsicRank(tier)}
          showRank
        />
        <AbilityRankPips rank={tierToIntrinsicRank(tier)} showLabel className="ml-auto" />
      </div>
      <div className="flex gap-2 sm:col-span-2">
        <Button size="sm" onClick={() => void submit()} disabled={busy || !label.trim()}>
          {busy ? "Saving…" : "Add to registry"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onSaved()}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

/** Admin edit form — writes an override (name/tier/color/description) for any ability. */
function EditAbilityForm({
  def,
  onClose,
  onSaved,
}: {
  def: AbilityDef;
  onClose: () => void;
  onSaved: (nextTier: AbilityTier) => void;
}) {
  const [label, setLabel] = useState(def.label);
  const [tier, setTier] = useState<AbilityTier>(def.tier);
  const [color, setColor] = useState(def.color);
  const [emblem, setEmblem] = useState(getAbilityOverrides()[def.key]?.emblem ?? "");
  const [description, setDescription] = useState(def.description ?? "");
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const qc = useQueryClient();

  const submit = async (reset: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      const base = baseAbilityDef(def.key);
      const trimmedLabel = label.trim();
      const trimmedDesc = description.trim();
      const override: AbilityOverride = reset
        ? {}
        : {
            ...(trimmedLabel && trimmedLabel !== base.label ? { label: trimmedLabel } : {}),
            ...(tier !== base.tier ? { tier } : {}),
            ...(color !== base.color ? { color } : {}),
            ...(emblem ? { emblem } : {}),
            ...(trimmedDesc !== (base.description ?? "") ? { description: trimmedDesc } : {}),
          };
      if (reset || Object.keys(override).length === 0) removeAbilityOverride(def.key);
      else saveAbilityOverride(def.key, override);
      // Merge into latest server overrides map so edits on other devices are never wiped.
      await saveAppSetting<Record<string, unknown>>(OVERRIDES_SETTINGS_KEY, (current) => {
        const next = { ...current };
        if (reset || Object.keys(override).length === 0) delete next[def.key];
        else next[def.key] = override;
        return next;
      });
      toast.success(
        reset ? `"${def.label}" reset to registry defaults.` : `"${label || def.label}" updated.`,
      );
      void invalidateArchive(qc);
      onSaved(reset ? base.tier : tier);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save ability.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="glass mb-6 grid gap-3 rounded-2xl border border-accent/30 p-4 sm:grid-cols-2">
      <p className="text-xs font-medium text-accent sm:col-span-2">
        Editing: {def.label} <span className="text-muted-foreground">({def.key})</span>
      </p>
      <div className="grid gap-1.5 sm:col-span-2">
        <Label>Display name</Label>
        <Input value={label} onChange={(e) => setLabel(e.target.value)} className="h-9" />
      </div>
      <div className="grid gap-1.5">
        <Label>Rarity tier</Label>
        <select
          value={tier}
          onChange={(e) => setTier(e.target.value as AbilityTier)}
          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
        >
          {TIER_ORDER.map((t) => (
            <option key={t} value={t}>
              {TIER_LABELS[t]}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-1.5">
        <Label>Glow color</Label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-9 w-12 cursor-pointer rounded border border-input bg-background"
          />
          <Input
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-9 font-mono text-xs"
          />
        </div>
      </div>
      <div className="grid gap-1.5">
        <Label>Emblem (all 5 UIs)</Label>
        <select
          value={emblem}
          onChange={(e) => {
            const nextId = e.target.value;
            setEmblem(nextId);
            const hit = EMBLEM_CATALOG.find((x) => x.id === nextId);
            if (hit) setColor(hit.defaultColor);
          }}
          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
        >
          <option value="">Auto (by story)</option>
          {EMBLEM_CATEGORIES.map((cat) => (
            <optgroup key={cat} label={cat}>
              {EMBLEM_CATALOG.filter((x) => x.category === cat).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
      <div className="grid gap-1.5 sm:col-span-2">
        <Label>Description / usage context</Label>
        <Input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="How this character wields it in battle"
          className="h-9"
        />
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border/60 bg-background/40 px-3 py-2 sm:col-span-2">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          Emblem Preview:
        </span>
        <AbilityBadge name={label.trim() || def.label} level={tierToIntrinsicRank(tier)} showRank />
        <AbilityRankPips rank={tierToIntrinsicRank(tier)} showLabel className="ml-auto" />
      </div>
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <Button size="sm" onClick={() => void submit(false)} disabled={busy}>
          {busy ? "Saving…" : "Save changes"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setConfirmReset(true)} disabled={busy}>
          Reset to defaults
        </Button>
        <Button size="sm" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        variant="destructive"
        title={`Reset "${def.label}" to defaults?`}
        description="This removes your custom name, tier, color, and description override across all interfaces."
        confirmLabel="Reset to defaults"
        busy={busy}
        busyLabel="Resetting…"
        onConfirm={async () => {
          await submit(true);
          setConfirmReset(false);
        }}
      />
    </div>
  );
}

function NexusAbilityHero({
  defs,
  sector = "ability",
}: {
  defs: {
    key: string;
    label: string;
    description?: string;
    tier: keyof typeof TIER_LABELS;
    group: keyof typeof ABILITY_GROUP_LABELS;
  }[];
  sector?: AbilitySector;
}) {
  const moving = useNexusMotion();
  const members = defs.map((def) => {
    const rank = tierToIntrinsicRank(def.tier);
    return {
      id: def.key,
      title: def.label,
      group: TIER_LABELS[def.tier],
      icon: (
        <span className="relative grid h-20 w-20 place-items-center overflow-hidden rounded-2xl border border-border">
          <AbilityFxCanvas
            recipe={abilityFxRecipe(def.key, rank)}
            rank={rank}
            label={`${def.label} animation`}
          />
          <NexusAbilitySymbol
            name={def.key}
            label={def.label}
            description={def.description}
            rank={rank}
            className="relative h-10 w-10 opacity-90"
          />
        </span>
      ),
    };
  });
  const codexTitle =
    sector === "role" ? "ROLE CODEX" : sector === "skill" ? "SKILL CODEX" : "ABILITY CODEX";
  return (
    <section
      aria-label={`${ABILITY_SECTOR_LABELS[sector]} showcase`}
      className="nexus-cluster relative mb-6 overflow-hidden rounded-lg border border-border bg-card/40"
    >
      <div className="relative h-48 sm:h-56">
        <NexusSpotlight members={members} offset={0} moving={moving} />
      </div>
      <p className="pb-3 text-center font-mono text-[10px] tracking-[.3em] text-muted-foreground">
        {codexTitle} · {defs.length} RECORDED
      </p>
    </section>
  );
}
