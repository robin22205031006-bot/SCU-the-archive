import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FileText,
  Link2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useIsStaff } from "@/hooks/use-admin";
import { useIsManga } from "@/hooks/use-ui-mode";
import { useUiStyle } from "@/lib/ui-style";
import { openAbilityAssign } from "@/lib/ability-assign-open";
import { entitiesQuery } from "@/lib/entities";
import { SpoilerToggle, useSpoilerMask } from "@/lib/spoiler-mask";
import {
  buildStoryAbilitySuggestions,
  filterStoryAbilitySuggestions,
  type SuggestionStatus,
} from "@/lib/story-ability-suggestions";

const STATUS_META: Record<
  SuggestionStatus,
  { label: string; className: string; icon: typeof AlertCircle }
> = {
  unmapped: {
    label: "Needs review",
    className: "border-amber-500/40 bg-amber-500/10 text-amber-300",
    icon: AlertCircle,
  },
  alias: {
    label: "Alias note",
    className: "border-sky-500/40 bg-sky-500/10 text-sky-300",
    icon: Link2,
  },
  mapped: {
    label: "Mapped",
    className: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
    icon: CheckCircle2,
  },
};

export function StoryAbilitySuggestions() {
  const isManga = useIsManga();
  const uiStyle = useUiStyle();
  const isMinimal = !isManga && uiStyle === "minimal";
  const isStaff = useIsStaff();
  const masked = useSpoilerMask("abilities");
  const { data: entities = [] } = useQuery(entitiesQuery(["character"]));

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | SuggestionStatus>("unmapped");
  const [sector, setSector] = useState<"all" | "ability" | "skill" | "role">("all");

  const summary = useMemo(() => buildStoryAbilitySuggestions(entities), [entities]);
  const filtered = useMemo(
    () => filterStoryAbilitySuggestions(summary.suggestions, { query, status, sector }),
    [summary.suggestions, query, status, sector],
  );

  const hasFilters = query.trim() !== "" || status !== "unmapped" || sector !== "all";

  const surfaceClass = isManga
    ? "border-[3px] border-foreground bg-card shadow-[4px_4px_0_var(--foreground)]"
    : isMinimal
      ? "rounded-xl border border-border bg-card"
      : "rounded-2xl border border-border/80 bg-card/85 backdrop-blur-sm";

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-24 sm:px-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-accent">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isManga ? "EVIDENCE LEDGER // STORY & PDF CLUES" : "From story & PDFs"}</span>
          </div>
          <h1
            className={`mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl ${
              isManga ? "font-black uppercase" : "font-display"
            }`}
          >
            Story-grounded ability clues
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Verbatim quotes pulled directly from{" "}
            <span className="text-foreground">{summary.pdfCount} PDF exports</span> and{" "}
            <span className="text-foreground">{summary.dossierCount} story dossiers</span>. Nothing
            is invented — alias redirects like{" "}
            <span className="text-foreground">Bunny → Ethan</span> and{" "}
            <span className="text-foreground">Robi → Elizah</span> are flagged so duplicates are
            never created.
          </p>
        </div>
        <SpoilerToggle scope="abilities" />
      </div>

      {/* Summary counts */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: "Needs review",
            value: summary.counts.unmapped,
            active: status === "unmapped",
            onClick: () => setStatus("unmapped"),
          },
          {
            label: "Alias notes",
            value: summary.counts.alias,
            active: status === "alias",
            onClick: () => setStatus("alias"),
          },
          {
            label: "Already mapped",
            value: summary.counts.mapped,
            active: status === "mapped",
            onClick: () => setStatus("mapped"),
          },
          {
            label: "Empty canon groups",
            value: summary.counts.unattachedGroups,
            active: false,
            onClick: () => {
              document
                .getElementById("unattached-canon-groups")
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            },
          },
        ].map((stat) => (
          <button
            key={stat.label}
            type="button"
            onClick={stat.onClick}
            className={`${surfaceClass} p-3.5 text-left transition hover:border-accent/60 ${
              stat.active ? "border-accent ring-1 ring-accent/40" : ""
            }`}
          >
            <div className="text-2xl font-semibold tabular-nums text-foreground">{stat.value}</div>
            <div className="mt-0.5 text-xs text-muted-foreground">{stat.label}</div>
          </button>
        ))}
      </div>

      {/* Filter bar */}
      <div className={`${surfaceClass} mt-5 p-3.5`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search character, ability, branch, PDF, or quote…"
              className="pl-9"
              aria-label="Search story ability clues"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["unmapped", "Needs review"],
                ["alias", "Aliases"],
                ["mapped", "Mapped"],
                ["all", "All"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setStatus(id)}
                className={`scu-tactile rounded-full border px-3 py-1 text-xs transition ${
                  status === id
                    ? "border-accent bg-accent/15 text-foreground"
                    : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
            <span className="mx-1 hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true" />
            {(
              [
                ["all", "All sectors"],
                ["ability", "Abilities"],
                ["skill", "Skills"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSector(id)}
                className={`scu-tactile rounded-full border px-2.5 py-1 text-xs transition ${
                  sector === id
                    ? "border-foreground/50 bg-secondary text-foreground"
                    : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 gap-1 px-2 text-xs"
                onClick={() => {
                  setQuery("");
                  setStatus("unmapped");
                  setSector("all");
                }}
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset
              </Button>
            )}
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Showing <strong className="text-foreground">{filtered.length}</strong> of{" "}
            {summary.counts.total} grounded clues
          </span>
          {!isStaff && (
            <span className="text-muted-foreground">
              Staff sign-in required to attach abilities
            </span>
          )}
        </div>
      </div>

      {/* Clue list */}
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {filtered.length === 0 ? (
          <div
            className={`${surfaceClass} col-span-full p-8 text-center text-sm text-muted-foreground`}
          >
            No clues match the current filters.
          </div>
        ) : (
          filtered.map((item) => {
            const meta = STATUS_META[item.status];
            const StatusIcon = meta.icon;
            const targetAbility = item.suggestedAbility ?? item.suggestedBranch;
            const resolvedLabel = item.castName ?? item.aliasOf ?? item.character;

            return (
              <article
                key={item.id}
                data-spoiler="abilities"
                className={`${surfaceClass} flex flex-col justify-between gap-3 p-4`}
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-foreground">
                          {masked ? "Hidden character" : item.character}
                        </h2>
                        {!masked && item.aliasOf && (
                          <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-[11px] text-sky-300">
                            alias → {item.castName ?? item.aliasOf}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                        <FileText className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.source}</span>
                        <span>·</span>
                        <span className="capitalize">{item.sourceKind}</span>
                      </div>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${meta.className}`}
                    >
                      <StatusIcon className="h-3 w-3" aria-hidden="true" />
                      {meta.label}
                    </span>
                  </div>

                  {/* Suggested branch / ability */}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    {item.suggestedAbility && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-accent/40 bg-accent/10 px-2 py-0.5 font-medium text-foreground">
                        <Sparkles className="h-3 w-3 text-accent" aria-hidden="true" />
                        {item.suggestedAbility}
                      </span>
                    )}
                    <span className="rounded-md border border-border bg-secondary/50 px-2 py-0.5 text-muted-foreground">
                      {item.suggestedBranch}
                    </span>
                    <span className="rounded-md border border-border px-2 py-0.5 text-muted-foreground">
                      {item.suggestedTier}
                    </span>
                    <span className="rounded-md border border-border px-2 py-0.5 capitalize text-muted-foreground">
                      {item.suggestedSector}
                    </span>
                  </div>

                  {/* Verbatim quote */}
                  <blockquote className="border-l-2 border-accent/50 pl-3 text-xs leading-relaxed text-muted-foreground">
                    “{masked ? "Quote hidden while spoiler mask is active." : item.quote}”
                  </blockquote>

                  {/* Current abilities */}
                  {!masked && item.currentAbilities.length > 0 && (
                    <div className="text-[11px] text-muted-foreground">
                      <span className="font-medium text-foreground/80">Currently linked: </span>
                      {item.currentAbilities.slice(0, 5).join(", ")}
                      {item.currentAbilities.length > 5
                        ? ` +${item.currentAbilities.length - 5} more`
                        : ""}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                  <div>
                    {!masked && item.entityId ? (
                      <Link
                        to="/character"
                        search={{ e: item.entityId }}
                        className="inline-flex items-center gap-1 text-xs text-muted-foreground transition hover:text-foreground"
                      >
                        <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                        Open character
                      </Link>
                    ) : (
                      <span className="text-[11px] text-muted-foreground">
                        {masked ? "Protected" : "No live card matched"}
                      </span>
                    )}
                  </div>
                  {isStaff && !masked && (
                    <Button
                      type="button"
                      size="sm"
                      variant={item.status === "mapped" ? "outline" : "default"}
                      className="h-7 gap-1 px-2.5 text-xs"
                      onClick={() =>
                        openAbilityAssign({
                          ability: targetAbility,
                          characterIds: item.entityId ? [item.entityId] : undefined,
                          characterNames: [resolvedLabel],
                        })
                      }
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                      {item.status === "mapped" ? "Manage link" : "Attach"}
                    </Button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Empty canon groups */}
      <section id="unattached-canon-groups" className="mt-10">
        <div className="mb-3">
          <h2
            className={`text-xl font-semibold tracking-tight text-foreground ${
              isManga ? "font-black uppercase" : "font-display"
            }`}
          >
            Canon groups with no holders yet ({summary.unattachedGroups.length})
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            These groups already exist in Codex canon but have no assigned characters yet.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {summary.unattachedGroups.map((group) => (
            <div
              key={group.name}
              className={`${surfaceClass} flex flex-col justify-between gap-2.5 p-4`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <h3 className="text-sm font-semibold text-foreground">{group.name}</h3>
                  <span className="rounded-md border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
                    {group.tier}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-accent">{group.branch}</div>
                {group.desc && (
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                    {group.desc}
                  </p>
                )}
              </div>
              {isStaff && (
                <div className="pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 gap-1 px-2.5 text-xs"
                    onClick={() => openAbilityAssign({ ability: group.name })}
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    Attach holder
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
