import { useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, ImageOff, Loader2, Search, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { invalidateArchive } from "@/lib/archive-sync";
import { entitiesQuery, fileToDataUrl, matchesSearch, type Entity } from "@/lib/entities";
import { ensureArchiveCard } from "@/lib/story-writes";

/**
 * Admin portrait tracker: shows how many characters lack portraits, filters to
 * missing-only by default, links directly to each character sheet, and supports
 * one-click resized data-URL upload into `entities.image_url`.
 */
export function AdminPortraits() {
  const qc = useQueryClient();
  const { data: characters = [], isLoading } = useQuery(entitiesQuery(["character"]));
  const [missingOnly, setMissingOnly] = useState(true);
  const [query, setQuery] = useState("");
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [target, setTarget] = useState<Entity | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const missingCount = useMemo(
    () => characters.filter((c) => !c.image_url?.trim()).length,
    [characters],
  );
  const withPortrait = characters.length - missingCount;

  const filtered = useMemo(() => {
    return characters.filter((c) => {
      if (missingOnly && c.image_url?.trim()) return false;
      return matchesSearch(c, query);
    });
  }, [characters, missingOnly, query]);

  const pickFile = (c: Entity) => {
    setTarget(c);
    if (fileRef.current) {
      fileRef.current.value = "";
      fileRef.current.click();
    }
  };

  const handleFile = async (file: File | undefined) => {
    const c = target;
    setTarget(null);
    if (!file || !c) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    setUploadingId(c.id);
    try {
      const image_url = await fileToDataUrl(file, 640);
      const id = await ensureArchiveCard(c.id);
      const { error } = await supabase.from("entities").update({ image_url }).eq("id", id);
      if (error) throw error;
      toast.success(`Portrait saved for ${c.name}.`);
      await invalidateArchive(qc);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not upload portrait.");
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <section className="grid gap-4">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        aria-hidden="true"
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm">
          <ImageOff className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>
            {isLoading ? (
              "Loading characters…"
            ) : (
              <>
                <strong className="font-semibold text-foreground">{missingCount}</strong>{" "}
                <span className="text-muted-foreground">
                  of {characters.length} characters missing portraits ({withPortrait} set)
                </span>
              </>
            )}
          </span>
        </div>

        <div className="inline-flex overflow-hidden rounded-full border border-border bg-secondary/40 p-0.5 text-xs">
          <button
            type="button"
            aria-pressed={missingOnly}
            onClick={() => setMissingOnly(true)}
            className={`rounded-full px-3 py-1 transition-colors ${
              missingOnly
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Missing only ({missingCount})
          </button>
          <button
            type="button"
            aria-pressed={!missingOnly}
            onClick={() => setMissingOnly(false)}
            className={`rounded-full px-3 py-1 transition-colors ${
              !missingOnly
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All ({characters.length})
          </button>
        </div>
      </div>

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          aria-label="Filter characters by name, alias, or group"
          placeholder="Search by name, alias, or group…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <div role="status" aria-live="polite" className="grid gap-2 sm:grid-cols-2">
          <span className="sr-only">Loading characters…</span>
          {Array.from({ length: 6 }, (_, i) => (
            <div
              key={i}
              aria-hidden="true"
              className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/60 p-2.5 motion-safe:animate-pulse"
            >
              <div className="h-11 w-11 shrink-0 rounded-lg bg-muted" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-3.5 w-2/3 rounded bg-muted" />
                <div className="h-2.5 w-1/3 rounded bg-muted/70" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-4 py-6 text-center">
          <p className="text-sm text-muted-foreground">
            {missingOnly && missingCount === 0
              ? "Every character already has a portrait."
              : "No matching characters found."}
          </p>
          {(query.trim() || (missingOnly && missingCount === 0)) && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery("");
                setMissingOnly(false);
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      ) : (
        <ul className="grid max-h-[26rem] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
          {filtered.map((c) => {
            const busy = uploadingId === c.id;
            const hasImg = !!c.image_url?.trim();
            return (
              <li
                key={c.id}
                className="flex items-center gap-3 rounded-xl border border-border bg-card/70 p-2.5 transition-colors hover:border-accent/40"
              >
                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-border bg-secondary/60">
                  {hasImg ? (
                    <img
                      src={c.image_url!}
                      alt={c.name}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="grid h-full w-full place-items-center font-display text-lg text-muted-foreground">
                      {c.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{c.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {c.alias || c.category || c.role || "No subtitle"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={busy || uploadingId !== null}
                    onClick={() => pickFile(c)}
                    title={
                      hasImg ? `Replace portrait for ${c.name}` : `Upload portrait for ${c.name}`
                    }
                  >
                    {busy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span className="sr-only sm:not-sr-only">{hasImg ? "Replace" : "Upload"}</span>
                  </Button>
                  <Button asChild size="sm" variant="ghost" title={`Open ${c.name} sheet`}>
                    <Link to="/character" search={{ e: c.id }}>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="sr-only">Open {c.name}</span>
                    </Link>
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">
        Uploaded images are resized automatically and stored directly with the character record.
      </p>
    </section>
  );
}
