import { Link } from "@tanstack/react-router";
import { Compass, Shield, X } from "lucide-react";
import {
  READER_SHIELD_OPTIONS,
  readerShieldOption,
  useReaderShield,
  useStartHereOpen,
  type ReaderShieldPreset,
} from "@/lib/reader-shield";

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
  const active = readerShieldOption(preset);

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
    <section
      aria-label="Start here guide"
      className={`${shellClass} mb-5 p-4 text-xs sm:text-sm`}
    >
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
          </div>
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
