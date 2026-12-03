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
