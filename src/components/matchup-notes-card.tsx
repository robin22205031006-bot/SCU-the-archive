import { useEffect, useId, useRef, useState } from "react";
import { Check, NotebookPen, Trash2 } from "lucide-react";
import { onMatchupNotesChange, readMatchupNotesMap, writeMatchupNote } from "@/lib/reading-hub";

/** Canonical order-independent key so "A vs B" and "B vs A" share one analysis note. */
export function matchupPairKey(leftId: string, rightId: string): string {
  return [leftId, rightId].sort((a, b) => a.localeCompare(b)).join("::");
}

const STARTER_PROMPTS = [
  { label: "Win condition", prefix: "Win condition: " },
  { label: "Counter / weakness", prefix: "Counter / weakness: " },
  { label: "Terrain edge", prefix: "Terrain edge: " },
] as const;

export interface MatchupNotesCardProps {
  leftId: string;
  rightId: string;
  leftName: string;
  rightName: string;
  panelClass: string;
  isManga: boolean;
}

/**
 * Interactive matchup analysis notes persisted locally per character pair.
 * Order-independent: swapping character A and B preserves the same notes.
 */
export function MatchupNotesCard({
  leftId,
  rightId,
  leftName,
  rightName,
  panelClass,
  isManga,
}: MatchupNotesCardProps) {
  const pairKey = matchupPairKey(leftId, rightId);
  const textareaId = useId();
  const [note, setNote] = useState<string>(() => readMatchupNotesMap()[pairKey] ?? "");
  const [status, setStatus] = useState<"idle" | "saved" | "cleared">("idle");
  const timerRef = useRef<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Sync note whenever the selected pair changes.
  useEffect(() => {
    setNote(readMatchupNotesMap()[pairKey] ?? "");
    setStatus("idle");
  }, [pairKey]);

  // Keep Profile and open tabs synchronized if the same pair is edited elsewhere.
  useEffect(() => {
    return onMatchupNotesChange(() => {
      setNote(readMatchupNotesMap()[pairKey] ?? "");
    });
  }, [pairKey]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const flashStatus = (next: "saved" | "cleared") => {
    setStatus(next);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setStatus("idle"), 1500);
  };

  const handleChange = (next: string) => {
    setNote(next);
    writeMatchupNote(pairKey, next);
    flashStatus(next.length > 0 ? "saved" : "cleared");
  };

  const insertPrompt = (prefix: string) => {
    const separator = note.length === 0 ? "" : note.endsWith("\n") ? "" : "\n";
    const next = `${note}${separator}${prefix}`;
    handleChange(next);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(next.length, next.length);
      }
    });
  };

  const handleClear = () => {
    handleChange("");
    textareaRef.current?.focus();
  };

  return (
    <section
      aria-label={`Matchup analysis notes for ${leftName} and ${rightName}`}
      data-testid="compare-matchup-notes"
      className={`grid gap-3 p-4 sm:p-5 ${panelClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5">
        <div className="flex items-center gap-2">
          <NotebookPen className="h-4 w-4 text-accent" aria-hidden="true" />
          <div>
            <h2 className="text-base font-medium leading-tight text-foreground">
              Matchup analysis notes
            </h2>
            <p className="text-xs text-muted-foreground">
              {leftName} vs {rightName} · saved automatically on this device
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {STARTER_PROMPTS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => insertPrompt(p.prefix)}
              className={`h-7 px-2.5 text-[11px] font-medium transition ${
                isManga
                  ? "border-2 border-foreground bg-background text-foreground hover:bg-foreground hover:text-background"
                  : "rounded-full border border-border/80 bg-secondary/50 text-muted-foreground hover:border-accent hover:text-foreground"
              }`}
            >
              + {p.label}
            </button>
          ))}
        </div>
      </div>

      <label htmlFor={textareaId} className="sr-only">
        Custom matchup analysis for {leftName} versus {rightName}
      </label>
      <textarea
        ref={textareaRef}
        id={textareaId}
        rows={4}
        value={note}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={`Write custom matchup analysis, win conditions, counters, or terrain edges for ${leftName} vs ${rightName}…`}
        className={`w-full resize-y px-3 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/75 focus-visible:outline-none ${
          isManga
            ? "border-2 border-foreground bg-background font-mono focus-visible:ring-2 focus-visible:ring-accent"
            : "rounded-lg border border-input bg-background/70 focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
        }`}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-3">
          <span className="tabular-nums">
            {note.length} {note.length === 1 ? "character" : "characters"}
          </span>
          <span
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-1 font-medium text-accent transition-opacity duration-200 ${
              status === "idle" ? "opacity-0" : "opacity-100"
            }`}
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            {status === "cleared" ? "Cleared" : "Saved"}
          </span>
        </div>
        {note.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground transition hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear note
          </button>
        )}
      </div>
    </section>
  );
}
