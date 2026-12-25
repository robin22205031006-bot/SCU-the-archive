export const IMPACT_TIERS = [
  { label: "Low", value: 2, color: "var(--status-neutral, #8b93a7)" },
  { label: "Medium", value: 5, color: "var(--accent)" },
  { label: "High", value: 8, color: "#f59e0b" },
  { label: "Catastrophic", value: 10, color: "#ef4444" },
] as const;

export function impactTier(raw: number | null | undefined) {
  const v = Number.isFinite(raw) ? (raw as number) : 5;
  return IMPACT_TIERS.reduce((best, t) =>
    Math.abs(t.value - v) < Math.abs(best.value - v) ? t : best,
  );
}

export interface TimelineChartDatum {
  id?: string;
  xlabel: string;
  impact: number;
  title: string;
  era?: string | null;
  series?: string | null;
  color: string;
}
