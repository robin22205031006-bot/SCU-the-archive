import { motion } from "framer-motion";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { CompareRadarPoint } from "@/lib/compare-matchup";
import { useAppMotion } from "@/hooks/use-app-motion";

const RADAR_BAR_SPRING = {
  type: "spring" as const,
  stiffness: 260,
  damping: 20,
  mass: 0.75,
};

export interface CompareRadarChartProps {
  nameLeft: string;
  nameRight: string;
  colorLeft: string;
  colorRight: string;
  data: CompareRadarPoint[];
  seasonLabel?: string | undefined;
  panelClass?: string | undefined;
}

interface TooltipPayloadItem {
  payload?: CompareRadarPoint;
}

function MatchupRadarTooltip({
  active,
  payload,
  nameLeft,
  nameRight,
  colorLeft,
  colorRight,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  nameLeft: string;
  nameRight: string;
  colorLeft: string;
  colorRight: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0]?.payload;
  if (!pt) return null;
  const diff = pt.left - pt.right;

  return (
    <div className="rounded-lg border border-border bg-popover/95 px-3 py-2 text-xs shadow-md backdrop-blur">
      <p className="font-semibold text-foreground">{pt.metric}</p>
      <div className="mt-1.5 grid gap-1 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <span className="h-2 w-2 rounded-full" style={{ background: colorLeft }} />
            <span className="max-w-[120px] truncate">{nameLeft}</span>
          </span>
          <span className="font-semibold text-foreground">{pt.left}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <span className="h-2 w-2 rounded-full" style={{ background: colorRight }} />
            <span className="max-w-[120px] truncate">{nameRight}</span>
          </span>
          <span className="font-semibold text-foreground">{pt.right}</span>
        </div>
      </div>
      <p className="mt-1.5 border-t border-border/60 pt-1 text-[10px] text-muted-foreground">
        {diff === 0 ? "Even score" : `${diff > 0 ? nameLeft : nameRight} +${Math.abs(diff)}`}
      </p>
    </div>
  );
}

/**
 * Recharts radar chart comparing Ability Overlap, Lethality, Speed, and Versatility
 * across two selected characters inside the /compare view.
 */
export function CompareRadarChart({
  nameLeft,
  nameRight,
  colorLeft,
  colorRight,
  data,
  seasonLabel,
  panelClass = "rounded-xl border border-border bg-card/40",
}: CompareRadarChartProps) {
  const { motionActive } = useAppMotion();
  // Ensure the two polygons remain visually distinguishable if both share the same Silk glow.
  const safeRight =
    colorLeft.trim().toLowerCase() === colorRight.trim().toLowerCase() ? "#f59e0b" : colorRight;

  return (
    <section
      aria-label={`Profile radar comparing ${nameLeft} and ${nameRight}`}
      data-testid="compare-radar-chart"
      className={`grid gap-4 p-4 sm:p-5 ${panelClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5">
        <div>
          <h2 className="text-base font-medium text-foreground">Combat &amp; kit radar</h2>
          <p className="text-xs text-muted-foreground">
            Ability overlap, lethality, speed, and versatility (0–100)
            {seasonLabel ? ` · ${seasonLabel}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: colorLeft }} />
            {nameLeft}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: safeRight }} />
            {nameRight}
          </span>
        </div>
      </div>

      <div className="grid items-center gap-4 md:grid-cols-[1.2fr_1fr]">
        <div className="h-[270px] w-full">
          <ResponsiveContainer
            width="100%"
            height={270}
            debounce={50}
            initialDimension={{ width: 320, height: 270 }}
          >
            <RadarChart cx="50%" cy="50%" outerRadius="72%" data={data}>
              <PolarGrid stroke="var(--border)" strokeOpacity={0.65} />
              <PolarAngleAxis
                dataKey="metric"
                tick={{ fill: "var(--muted-foreground)", fontSize: 11, fontWeight: 500 }}
              />
              <PolarRadiusAxis
                angle={45}
                domain={[0, 100]}
                tick={{ fill: "var(--muted-foreground)", fontSize: 9 }}
                tickCount={5}
                axisLine={false}
              />
              <Tooltip
                content={
                  <MatchupRadarTooltip
                    nameLeft={nameLeft}
                    nameRight={nameRight}
                    colorLeft={colorLeft}
                    colorRight={safeRight}
                  />
                }
              />
              <Radar
                name={nameLeft}
                dataKey="left"
                stroke={colorLeft}
                fill={colorLeft}
                strokeWidth={2.2}
                fillOpacity={0.22}
                dot={{ r: 3, fill: colorLeft, strokeWidth: 0 }}
                isAnimationActive={motionActive}
                animationDuration={320}
              />
              <Radar
                name={nameRight}
                dataKey="right"
                stroke={safeRight}
                fill={safeRight}
                strokeWidth={2.2}
                fillOpacity={0.18}
                dot={{ r: 3, fill: safeRight, strokeWidth: 0 }}
                isAnimationActive={motionActive}
                animationDuration={320}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <dl className="grid gap-2.5">
          {data.map((pt) => {
            const diff = pt.left - pt.right;
            return (
              <div
                key={pt.key}
                className="rounded-lg border border-border/60 bg-background/45 px-3 py-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <dt className="font-medium text-foreground">{pt.metric}</dt>
                  <dd className="font-mono text-[11px] tabular-nums text-muted-foreground">
                    {diff === 0 ? "Tied" : `${diff > 0 ? nameLeft : nameRight} +${Math.abs(diff)}`}
                  </dd>
                </div>
                <div className="mt-1.5 grid grid-cols-2 gap-2 font-mono text-[11px] tabular-nums">
                  <div className="flex items-center gap-1.5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        key={`l-${nameLeft}-${nameRight}-${seasonLabel ?? ""}-${pt.key}`}
                        className="h-full origin-left rounded-full"
                        style={{ background: colorLeft }}
                        initial={motionActive ? { scaleX: 0 } : false}
                        animate={{ scaleX: Math.max(0, Math.min(1, pt.left / 100)) }}
                        transition={motionActive ? RADAR_BAR_SPRING : { duration: 0 }}
                      />
                    </div>
                    <span className="w-6 text-right text-foreground">{pt.left}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        key={`r-${nameLeft}-${nameRight}-${seasonLabel ?? ""}-${pt.key}`}
                        className="h-full origin-left rounded-full"
                        style={{ background: safeRight }}
                        initial={motionActive ? { scaleX: 0 } : false}
                        animate={{ scaleX: Math.max(0, Math.min(1, pt.right / 100)) }}
                        transition={motionActive ? RADAR_BAR_SPRING : { duration: 0 }}
                      />
                    </div>
                    <span className="w-6 text-right text-foreground">{pt.right}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}
