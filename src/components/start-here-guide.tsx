import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BookOpen, CheckSquare, Compass, Shield, Square, X } from "lucide-react";
import {
  READER_SHIELD_OPTIONS,
  readerShieldOption,
  useReaderShield,
  useStartHereOpen,
  type ReaderShieldPreset,
} from "@/lib/reader-shield";
import {
  ARC_CHECKLIST_EVENT,
  STORY_ARC_CHECKLIST,
  readCompletedArcs,
  suggestedShieldFromArcs,
  toggleArcCompleted,
} from "@/lib/arc-checklist";
import { GlossaryPanel } from "@/components/glossary-text";

interface EraRecapCard {
  id: string;
  label: string;
  scope: string;
  summary: string;
  /** Minimum shield preset order required to display this card without spoilers. */
  minOrder: number;
}

const PRESET_ORDER: Record<ReaderShieldPreset, number> = {
  "pre-sentinels": 0,
  s1: 1,
  s2: 2,
  s3: 3,
  s4: 4,
  s5: 5,
  redline: 6,
  full: 7,
};

const ERA_RECAPS: readonly EraRecapCard[] = [
  {
    id: "pre",
    label: "Prequel Foundations",
    scope: "Before Sentinels",
    summary:
      "Ancient bloodlines, elemental guardians, and hidden organizations shape the world before the modern Sentinel era opens.",
    minOrder: 0,
  },
  {
    id: "s1",
    label: "Sentinels: Opening Arc",
    scope: "Season 1",
    summary:
      "The core team gathers around Ethan, Zayn, Xinea, Nilanjona, and Grace as early threats force their abilities into the open.",
    minOrder: 1,
  },
  {
    id: "s2-s3",
    label: "Escalation & Fractures",
    scope: "Seasons 2–3",
    summary:
      "Rival factions test loyalties across borders while ancient legacies, balance conflicts, and personal costs deepen the cast.",
    minOrder: 2,
  },
  {
    id: "s4-s5",
    label: "Climax of the Sentinel Saga",
    scope: "Seasons 4–5",
    summary:
      "Long-built bloodline reckonings and guardian awakenings bring the main Sentinel storyline toward its turning point.",
    minOrder: 4,
  },
  {
    id: "redline",
    label: "Redline",
    scope: "Post-Sentinels",
    summary:
      "A sharper, street-to-shadow chapter exploring the fallout and new teams operating after the core Sentinel seasons.",
    minOrder: 6,
  },
  {
    id: "bw",
    label: "Between Worlds",
    scope: "Later Epics",
    summary:
      "Multiversal and void-spanning conflicts that expand the archive beyond the primary timeline.",
    minOrder: 7,
  },
];

export interface StartHereGuideProps {
  /** Compact variant used above the Timeline (no cast links, extra room for the shield). */
  variant?: "hub" | "timeline";
  /** Optional callback to open a core character by name inside the current view. */
  onPickCharacter?: (name: string) => void;
  /** Optional Nexus visual style override; defaults to true inside NexusView. */
  nexus?: boolean;
}

const CORE_CAST = ["Ethan Thorne", "Elizah", "Zayn Hayes", "Xinea", "Nilanjona", "Valeria"];

/**
 * Compact, dismissible "Start here" onboarding card with a device-local reader
 * spoiler shield. Never modifies staff spoiler masks or database records.
 */
export function StartHereGuide({
  variant = "hub",
  onPickCharacter,
  nexus = true,
}: StartHereGuideProps) {
  const [preset, setPreset] = useReaderShield();
  const [open, setOpen] = useStartHereOpen();
  const [showRecaps, setShowRecaps] = useState(false);
  const [showChecklist, setShowChecklist] = useState(false);
  const [showGlossary, setShowGlossary] = useState(false);
  const [completedArcs, setCompletedArcs] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setCompletedArcs(readCompletedArcs());
    sync();
    window.addEventListener(ARC_CHECKLIST_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(ARC_CHECKLIST_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const active = readerShieldOption(preset);
  const shieldOrder = PRESET_ORDER[preset] ?? 7;
  const visibleRecaps = ERA_RECAPS.filter((c) => c.minOrder <= shieldOrder);
  const hiddenRecapCount = Math.max(0, ERA_RECAPS.length - visibleRecaps.length);

  const shellClass = nexus
    ? "relative rounded-2xl border border-nexus-glow/25 bg-nexus-bg/85 text-nexus-fg"
    : "relative rounded-2xl border border-border/70 bg-card/80 text-foreground";

  if (!open) {
    return (
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={
            nexus
              ? "inline-flex items-center gap-1.5 rounded-full border border-nexus-glow/30 bg-nexus-bg/80 px-3 py-1.5 text-xs font-medium text-nexus-fg hover:border-nexus-glow/60"
              : "inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1.5 text-xs font-medium hover:bg-secondary/80"
          }
        >
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          Start here
        </button>
        {preset !== "full" && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-primary/35 bg-primary/10 px-3 py-1.5 text-xs font-medium text-foreground"
          >
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            Shield: {active.shortLabel}
          </button>
        )}
      </div>
    );
  }

  return (
    <section aria-label="Start here guide" className={`${shellClass} mb-5 p-4 text-xs sm:text-sm`}>
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <Compass className="h-4 w-4 text-nexus-glow shrink-0" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold tracking-wide sm:text-base">
              New to the SCU? Start here
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Reading order: <strong className="text-foreground">Sentinels S1–S5</strong> →{" "}
            <strong className="text-foreground">Redline</strong> →{" "}
            <strong className="text-foreground">Between Worlds</strong> → Standalone Epics.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Hide Start here guide"
          className="rounded-full p-1 text-muted-foreground hover:bg-foreground/10 hover:text-foreground shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Shield className="h-3.5 w-3.5 text-nexus-glow" aria-hidden="true" />
            My spoiler shield
          </span>
          <select
            aria-label="My local spoiler shield"
            value={preset}
            onChange={(e) => setPreset(e.target.value as ReaderShieldPreset)}
            className="h-9 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground"
          >
            {READER_SHIELD_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <span className="text-[11px] text-muted-foreground">
          Saved on this device only · never changes staff masks
        </span>
      </div>

      {variant === "hub" && (
        <div className="mt-3 grid gap-2 border-t border-border/40 pt-3">
          <div className="flex flex-wrap gap-2">
            <Link
              to="/timeline"
              className="inline-flex items-center rounded-full bg-nexus-glow px-3 py-1.5 text-xs font-semibold text-nexus-bg"
            >
              Open Core Chronicle
            </Link>
            <Link
              to="/series"
              className="inline-flex items-center rounded-full border border-border px-3 py-1.5 text-xs font-medium hover:bg-foreground/5"
            >
              Browse Series
            </Link>
            <button
              type="button"
              onClick={() => setShowRecaps((v) => !v)}
              aria-expanded={showRecaps}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium hover:border-nexus-glow/60 hover:bg-foreground/5"
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              {showRecaps ? "Hide recaps" : "Spoiler-safe recaps"}
            </button>
            <button
              type="button"
              onClick={() => setShowChecklist((v) => !v)}
              aria-expanded={showChecklist}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium hover:border-nexus-glow/60 hover:bg-foreground/5"
            >
              <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
              Arc checklist ({completedArcs.length}/{STORY_ARC_CHECKLIST.length})
            </button>
            <button
              type="button"
              onClick={() => setShowGlossary((v) => !v)}
              aria-expanded={showGlossary}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium hover:border-nexus-glow/60 hover:bg-foreground/5"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              {showGlossary ? "Hide glossary" : "Glossary"}
            </button>
          </div>
          {showRecaps && (
            <div className="mt-1 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {visibleRecaps.map((card) => (
                <article
                  key={card.id}
                  className="grid content-start gap-1 rounded-xl border border-border/60 bg-background/55 p-3"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-nexus-glow">
                    {card.scope}
                  </p>
                  <h3 className="text-xs font-semibold text-foreground">{card.label}</h3>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    {card.summary}
                  </p>
                </article>
              ))}
              {hiddenRecapCount > 0 && (
                <p className="col-span-full text-[11px] text-muted-foreground">
                  {hiddenRecapCount} later era recap{hiddenRecapCount === 1 ? "" : "s"} hidden by
                  your spoiler shield ({active.shortLabel}).
                </p>
              )}
            </div>
          )}
          {showChecklist && (
            <div className="mt-1 grid gap-2 rounded-xl border border-border/60 bg-background/55 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-foreground">
                  Mark arcs you have finished ({completedArcs.length}/{STORY_ARC_CHECKLIST.length})
                </span>
                <button
                  type="button"
                  onClick={() => setPreset(suggestedShieldFromArcs(completedArcs))}
                  className="text-[11px] font-medium text-nexus-glow underline underline-offset-2 hover:opacity-80"
                >
                  Sync shield to progress
                </button>
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
                {STORY_ARC_CHECKLIST.map((arc) => {
                  const done = completedArcs.includes(arc.id);
                  return (
                    <button
                      key={arc.id}
                      type="button"
                      onClick={() => setCompletedArcs(toggleArcCompleted(arc.id, completedArcs))}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                        done
                          ? "border-accent/60 bg-accent/10 text-foreground"
                          : "border-border/60 bg-background/40 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {done ? (
                        <CheckSquare
                          className="h-3.5 w-3.5 shrink-0 text-accent"
                          aria-hidden="true"
                        />
                      ) : (
                        <Square className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
                      )}
                      <span className="truncate font-medium">{arc.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {showGlossary && (
            <div className="mt-1 rounded-xl border border-border/60 bg-background/55 p-3">
              <GlossaryPanel compact />
            </div>
          )}
          {onPickCharacter && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-muted-foreground mr-1">Core cast:</span>
              {CORE_CAST.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => onPickCharacter(name)}
                  className="rounded-full border border-border/70 px-2.5 py-1 text-[11px] hover:border-nexus-glow/60 hover:bg-foreground/5"
                >
                  {name.split(" ")[0]}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
