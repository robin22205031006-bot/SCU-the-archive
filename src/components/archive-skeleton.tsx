/**
 * Page-shaped loading placeholder (title, intro line, card grid) instead of a spinner, so the
 * layout does not jump when data arrives. Uses theme tokens so it fits every style; the pulse is
 * opacity-only and only runs when motion is allowed (motion-safe).
 */
export function ArchiveSkeleton({
  cards = 6,
  label = "Loading archive",
}: {
  cards?: number;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto w-full max-w-6xl px-4 pb-16 pt-28 sm:px-5"
    >
      <span className="sr-only">{label}…</span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="h-3 w-28 rounded bg-muted" />
        <div className="mt-4 h-10 w-2/3 max-w-lg rounded bg-muted" />
        <div className="mt-3 h-4 w-full max-w-xl rounded bg-muted/70" />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: cards }, (_, i) => (
            <div key={i} className="rounded-xl border border-border/60 bg-card/60 p-5">
              <div className="h-3 w-10 rounded bg-muted" />
              <div className="mt-3 h-6 w-1/2 rounded bg-muted" />
              <div className="mt-3 h-3 w-full rounded bg-muted/70" />
              <div className="mt-2 h-3 w-4/5 rounded bg-muted/70" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Layout-matched skeleton for character dossier profile fetches. */
export function CharacterProfileSkeleton({
  label = "Loading character dossier",
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen bg-background px-4 pb-20 pt-24 text-foreground sm:px-6"
    >
      <span className="sr-only">{label}…</span>
      <div aria-hidden="true" className="mx-auto max-w-6xl motion-safe:animate-pulse">
        {/* Back link & header meta */}
        <div className="h-4 w-36 rounded bg-muted/70" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[320px_minmax(0,1fr)]">
          {/* Portrait & identity column */}
          <div className="space-y-4">
            <div className="aspect-[3/4] w-full rounded-2xl border border-border/60 bg-card/60" />
            <div className="rounded-xl border border-border/60 bg-card/60 p-4 space-y-3">
              <div className="h-3 w-20 rounded bg-muted" />
              <div className="h-5 w-3/4 rounded bg-muted" />
              <div className="flex gap-2">
                <div className="h-5 w-16 rounded-full bg-muted/70" />
                <div className="h-5 w-20 rounded-full bg-muted/70" />
              </div>
            </div>
          </div>

          {/* Main dossier details column */}
          <div className="space-y-6">
            <div>
              <div className="h-3 w-24 rounded bg-muted/70" />
              <div className="mt-3 h-11 w-2/3 max-w-md rounded bg-muted" />
              <div className="mt-3 h-4 w-full max-w-2xl rounded bg-muted/70" />
              <div className="mt-2 h-4 w-5/6 max-w-xl rounded bg-muted/70" />
            </div>

            {/* Season & stats panel */}
            <div className="rounded-2xl border border-border/60 bg-card/60 p-6">
              <div className="flex items-center justify-between gap-4">
                <div className="h-4 w-32 rounded bg-muted" />
                <div className="h-8 w-40 rounded-lg bg-muted/70" />
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className="space-y-2">
                    <div className="flex justify-between">
                      <div className="h-3 w-20 rounded bg-muted/70" />
                      <div className="h-3 w-8 rounded bg-muted/70" />
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-muted" />
                  </div>
                ))}
              </div>
            </div>

            {/* Abilities grid */}
            <div className="space-y-3">
              <div className="h-4 w-28 rounded bg-muted" />
              <div className="grid gap-3 sm:grid-cols-2">
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className="rounded-xl border border-border/60 bg-card/60 p-4">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 shrink-0 rounded-lg bg-muted" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-2/3 rounded bg-muted" />
                        <div className="h-3 w-1/3 rounded bg-muted/70" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Layout-matched skeleton for timeline chronicle event fetches. */
export function TimelineSkeleton({
  rows = 5,
  manga = false,
  label = "Loading timeline events",
}: {
  rows?: number;
  manga?: boolean;
  label?: string;
}) {
  return (
    <div role="status" aria-live="polite" className="w-full">
      <span className="sr-only">{label}…</span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        {manga ? (
          <ol className="grid gap-4">
            {Array.from({ length: rows }, (_, i) => (
              <li key={i} className="rounded-none border-2 border-foreground/40 bg-card/60 p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="h-4 w-28 bg-muted" />
                  <div className="h-5 w-16 bg-muted" />
                </div>
                <div className="mt-3 h-6 w-2/3 max-w-md bg-muted" />
                <div className="mt-2.5 h-3.5 w-full bg-muted/70" />
                <div className="mt-2 h-3.5 w-4/5 bg-muted/70" />
              </li>
            ))}
          </ol>
        ) : (
          <ol className="relative space-y-4 border-l border-border/60 pl-6">
            {Array.from({ length: rows }, (_, i) => (
              <li key={i} className="relative">
                <span className="absolute -left-[29px] top-6 h-2.5 w-2.5 rounded-full bg-muted" />
                <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="h-4 w-24 rounded-full bg-muted" />
                    <div className="h-4 w-16 rounded-full bg-muted/70" />
                    <div className="ml-auto h-4 w-12 rounded bg-muted/70" />
                  </div>
                  <div className="mt-3 h-6 w-3/5 max-w-md rounded bg-muted" />
                  <div className="mt-2.5 h-3.5 w-full rounded bg-muted/70" />
                  <div className="mt-2 h-3.5 w-4/5 rounded bg-muted/70" />
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
