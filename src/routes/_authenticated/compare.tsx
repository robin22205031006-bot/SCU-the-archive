import { useMemo } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftRight } from "lucide-react";
import { entitiesQuery, type Entity } from "@/lib/entities";
import { ArchiveSkeleton } from "@/components/archive-skeleton";

type CompareSearch = { a?: string | undefined; b?: string | undefined };

export const Route = createFileRoute("/_authenticated/compare")({
  head: () => ({
    meta: [
      { title: "Compare characters — Sentinels Cinematic Universe" },
      {
        name: "description",
        content: "Two SCU characters side by side: role, tier, abilities and stats.",
      },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): CompareSearch => ({
    a: typeof s["a"] === "string" ? s["a"] : undefined,
    b: typeof s["b"] === "string" ? s["b"] : undefined,
  }),
  component: ComparePage,
});

/** Top-level numeric stats only (the season dossier map is shown on each dossier page). */
export function numericStats(stats: unknown): Record<string, number> {
  if (!stats || typeof stats !== "object" || Array.isArray(stats)) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(stats as Record<string, unknown>)) {
    if (k !== "dossier" && typeof v === "number" && Number.isFinite(v)) out[k] = v;
  }
  return out;
}

function ComparePage() {
  const { a, b } = Route.useSearch();
  const navigate = useNavigate({ from: "/compare" });
  const { data, isLoading } = useQuery(entitiesQuery(["character"]));
  const chars = useMemo(() => data ?? [], [data]);
  const left = chars.find((c) => c.id === a);
  const right = chars.find((c) => c.id === b);
  const set = (key: "a" | "b", id: string) =>
    navigate({ search: (prev: CompareSearch) => ({ ...prev, [key]: id || undefined }) });

  if (isLoading) return <ArchiveSkeleton cards={2} label="Loading characters" />;

  const statKeys = [
    ...new Set([
      ...Object.keys(numericStats(left?.stats)),
      ...Object.keys(numericStats(right?.stats)),
    ]),
  ];

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-28 sm:px-5">
      <p className="text-[11px] uppercase tracking-[0.25em] text-accent">Archive</p>
      <h1 className="mt-2 text-4xl">Compare characters</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Pick two characters to see them side by side.
      </p>

      <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-end gap-3">
        <Picker label="First character" value={a} chars={chars} onChange={(id) => set("a", id)} />
        <button
          type="button"
          aria-label="Swap characters"
          onClick={() => navigate({ search: { a: b, b: a } })}
          className="mb-0.5 grid h-10 w-10 place-items-center rounded-full border border-border text-muted-foreground hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          <ArrowLeftRight className="h-4 w-4" />
        </button>
        <Picker label="Second character" value={b} chars={chars} onChange={(id) => set("b", id)} />
      </div>

      {!left || !right ? (
        <p className="mt-12 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          {left || right
            ? "Choose one more character to compare."
            : "Choose two characters to start."}
        </p>
      ) : (
        <div className="mt-10 overflow-hidden rounded-xl border border-border" data-spoiler="char">
          <table className="w-full table-fixed text-sm">
            <caption className="sr-only">
              {left.name} compared with {right.name}
            </caption>
            <thead>
              <tr className="border-b border-border bg-card/60">
                <th
                  scope="col"
                  className="w-36 p-3 text-left text-xs font-medium text-muted-foreground"
                >
                  &nbsp;
                </th>
                <Head e={left} />
                <Head e={right} />
              </tr>
            </thead>
            <tbody>
              <Row label="Also known as" l={left.alias} r={right.alias} />
              <Row label="Role" l={left.role} r={right.role} />
              <Row label="Status" l={left.status} r={right.status} />
              <Row label="Category" l={left.category} r={right.category} />
              <Row label="Tier" l={left.character_tier} r={right.character_tier} />
              <AbilityRow l={left.abilities ?? []} r={right.abilities ?? []} />
              {statKeys.map((k) => (
                <StatRow
                  key={k}
                  label={k}
                  l={numericStats(left.stats)[k]}
                  r={numericStats(right.stats)[k]}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

function Picker({
  label,
  value,
  chars,
  onChange,
}: {
  label: string;
  value?: string | undefined;
  chars: Entity[];
  onChange: (id: string) => void;
}) {
  return (
    <label className="grid gap-1 text-xs font-medium text-muted-foreground">
      {label}
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 rounded-md border border-input bg-background px-2 text-sm font-normal text-foreground"
      >
        <option value="">Choose…</option>
        {chars.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function Head({ e }: { e: Entity }) {
  return (
    <th scope="col" className="p-3 text-left align-bottom">
      {e.image_url && (
        <img
          src={e.image_url}
          alt=""
          className="mb-2 h-16 w-16 rounded-lg object-cover"
          loading="lazy"
        />
      )}
      <span className="block text-lg font-medium text-foreground">{e.name}</span>
    </th>
  );
}

function Row({ label, l, r }: { label: string; l?: string | null; r?: string | null }) {
  if (!l && !r) return null;
  return (
    <tr className="border-b border-border/60 last:border-0">
      <th scope="row" className="p-3 text-left text-xs font-medium text-muted-foreground">
        {label}
      </th>
      <td className="p-3">{l || "—"}</td>
      <td className="p-3">{r || "—"}</td>
    </tr>
  );
}

function AbilityRow({ l, r }: { l: string[]; r: string[] }) {
  if (!l.length && !r.length) return null;
  const shared = new Set(l.filter((x) => r.includes(x)));
  const list = (xs: string[]) =>
    xs.length ? (
      <ul className="flex flex-wrap gap-1.5">
        {xs.map((x) => (
          <li
            key={x}
            className={`rounded-full border px-2 py-0.5 text-xs ${
              shared.has(x)
                ? "border-accent text-foreground"
                : "border-border text-muted-foreground"
            }`}
          >
            {x}
            {shared.has(x) && <span className="sr-only"> (shared)</span>}
          </li>
        ))}
      </ul>
    ) : (
      "—"
    );
  return (
    <tr className="border-b border-border/60 last:border-0">
      <th scope="row" className="p-3 text-left align-top text-xs font-medium text-muted-foreground">
        Abilities
        {shared.size > 0 && <span className="mt-1 block font-normal">Outlined: shared</span>}
      </th>
      <td className="p-3 align-top">{list(l)}</td>
      <td className="p-3 align-top">{list(r)}</td>
    </tr>
  );
}

function StatRow({ label, l, r }: { label: string; l?: number | undefined; r?: number | undefined }) {
  const max = Math.max(l ?? 0, r ?? 0, 1);
  const bar = (v?: number) =>
    v === undefined ? (
      "—"
    ) : (
      <div className="flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full origin-left bg-accent"
            style={{ transform: `scaleX(${v / max})` }}
          />
        </div>
        <span className="w-8 text-right tabular-nums">{v}</span>
      </div>
    );
  return (
    <tr className="border-b border-border/60 last:border-0">
      <th
        scope="row"
        className="p-3 text-left text-xs font-medium capitalize text-muted-foreground"
      >
        {label.replace(/_/g, " ")}
      </th>
      <td className="p-3">{bar(l)}</td>
      <td className="p-3">{bar(r)}</td>
    </tr>
  );
}
