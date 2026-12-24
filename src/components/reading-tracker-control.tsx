import { useEffect, useState } from "react";
import { Bookmark, BookOpen, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  cycleReadStatus,
  getReadingEntry,
  onReadingTrackerChange,
  readStatusLabel,
  toggleBookmark,
  type ReadingEntry,
} from "@/lib/reading-tracker";

export interface ReadingTrackerControlProps {
  name: string;
  className?: string;
}

export function ReadingTrackerControl({ name, className }: ReadingTrackerControlProps) {
  const [entry, setEntry] = useState<ReadingEntry>(() => getReadingEntry(name));

  useEffect(() => {
    setEntry(getReadingEntry(name));
    return onReadingTrackerChange(() => {
      setEntry(getReadingEntry(name));
    });
  }, [name]);

  const statusIcon =
    entry.status === "read" ? (
      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
    ) : entry.status === "reading" ? (
      <BookOpen className="mr-1.5 h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
    ) : (
      <BookOpen className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
    );

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1.5 ${className ?? ""}`}
      role="group"
      aria-label={`Personal reading tracker for ${name}`}
    >
      <Button
        type="button"
        size="sm"
        variant={entry.bookmarked ? "secondary" : "outline"}
        aria-pressed={entry.bookmarked}
        onClick={() => setEntry(toggleBookmark(name))}
        className={`h-8 whitespace-nowrap px-2.5 text-xs ${
          entry.bookmarked ? "border-amber-400/60 text-amber-300" : "border-border/70"
        }`}
      >
        <Bookmark
          className={`mr-1.5 h-3.5 w-3.5 ${entry.bookmarked ? "fill-amber-400 text-amber-400" : ""}`}
          aria-hidden="true"
        />
        {entry.bookmarked ? "Saved" : "Save"}
      </Button>
      <Button
        type="button"
        size="sm"
        variant={entry.status === "unread" ? "outline" : "secondary"}
        onClick={() => setEntry(cycleReadStatus(name))}
        aria-label={`Read status: ${readStatusLabel(entry.status)}. Click to change.`}
        className={`h-8 whitespace-nowrap px-2.5 text-xs ${
          entry.status === "read"
            ? "border-emerald-400/50 text-emerald-300"
            : entry.status === "reading"
              ? "border-amber-400/50 text-amber-300"
              : "border-border/70"
        }`}
      >
        {statusIcon}
        {readStatusLabel(entry.status)}
      </Button>
    </div>
  );
}
