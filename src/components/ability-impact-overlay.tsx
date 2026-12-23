import { ABILITY_RANK_META, normalizeAbilityRank } from "@/lib/ability-rank";
import { useSpoilerMask } from "@/lib/spoiler-mask";
import type { AbilityImpactState } from "@/context/AbilityContext";

/**
 * Refined Codex resonance caption shown smoothly along the bottom edge when an ability
 * pulse fires — replaces the pulsing neon perimeter border and loud banner.
 */
export function AbilityImpactOverlay({
  impact,
  compact = false,
}: {
  impact: AbilityImpactState | null | undefined;
  compact?: boolean;
}) {
  const masked = useSpoilerMask("abilities");

  if (!impact?.active) return null;

  const rank = normalizeAbilityRank(impact.rank, 1);
  const meta = ABILITY_RANK_META[rank];
  const color = impact.color || "#b79cff";

  return (
    <div
      role="status"
      aria-live="polite"
      data-ability-impact="active"
      data-impact-rank={rank}
      data-impact-reason={impact.reason}
      className={`pointer-events-none absolute inset-0 z-20 flex flex-col justify-end overflow-hidden ${
        compact ? "p-2.5" : "p-3.5 sm:p-4"
      }`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-2 rounded-[inherit] border transition-opacity duration-500"
        style={{
          borderColor: `color-mix(in srgb, ${color} 45%, rgba(234,223,255,0.2))`,
        }}
      />

      <div
        className="relative flex w-fit max-w-full items-center gap-2.5 rounded-xl border border-[#2e354d]/90 bg-[#0d1019]/88 px-3 py-1.5 backdrop-blur-md"
        style={{
          boxShadow: `0 8px 24px rgba(0,0,0,0.42), 0 0 0 1px color-mix(in srgb, ${color} 22%, transparent)`,
        }}
      >
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 shrink-0 rotate-45 rounded-[2px]"
          style={{
            background: `linear-gradient(135deg, #eadfff, ${color})`,
          }}
        />
        <div className="min-w-0 leading-tight">
          <div className="flex flex-wrap items-center gap-x-1.5 text-[10px] font-medium tracking-[0.12em] text-[#b79cff]">
            <span>Resonance</span>
            <span aria-hidden="true" className="text-[#98a2bc]">
              ·
            </span>
            <span className="text-[#eaf0ff]">
              Rank {meta.roman} ({meta.shortTitle})
            </span>
          </div>
          <p className="truncate font-serif text-sm font-semibold text-[#f3eeff]">
            {impact.label}
            {!masked && impact.characterName ? ` — ${impact.characterName}` : ""}
          </p>
        </div>
      </div>
    </div>
  );
}
