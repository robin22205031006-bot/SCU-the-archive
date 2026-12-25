import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Dot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAppMotion } from "@/hooks/use-app-motion";
import { IMPACT_TIERS, impactTier, type TimelineChartDatum } from "@/lib/timeline-impact";
import {
  GraphFullViewButton,
  GraphFullViewModal,
  useGraphFullView,
} from "@/components/graph-full-view";

export { IMPACT_TIERS, impactTier, type TimelineChartDatum };

export function TimelineImpactChart({
  data,
  isManga,
  onSelect,
}: {
  data: TimelineChartDatum[];
  isManga: boolean;
  onSelect?: (id: string) => void;
}) {
  const { motionActive, spec } = useAppMotion();
  const { isFull, openFull, closeFull } = useGraphFullView();
  const avgImpact = useMemo(() => {
    if (!data.length) return 0;
    const sum = data.reduce((acc, d) => acc + (Number.isFinite(d.impact) ? d.impact : 0), 0);
    return Math.round((sum / data.length) * 10) / 10;
  }, [data]);
  const peakImpact = useMemo(
    () => data.reduce((max, d) => Math.max(max, Number.isFinite(d.impact) ? d.impact : 0), 0),
    [data],
  );
  const baseClass = isManga
    ? "manga-panel mb-6 h-64 origin-center border-[3px] border-foreground bg-card p-3 transition-shadow duration-200 hover:shadow-[6px_6px_0_0_var(--foreground)]"
    : "glass mb-6 h-60 origin-center rounded-2xl p-3 transition-shadow duration-300 hover:shadow-lg";

  const chartBody = (
    <>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2 px-2">
        <div className="flex items-center gap-3">
          <p
            className={`text-[11px] uppercase tracking-widest ${
              isManga ? "font-mono font-bold text-foreground" : "text-muted-foreground"
            }`}
          >
            {isManga ? "CRISIS INTENSITY // 衝撃度" : "Impact"}
          </p>
          <span
            className={`text-[10px] tabular-nums text-muted-foreground ${
              isManga ? "font-mono font-bold" : ""
            }`}
          >
            Avg {avgImpact} · Peak {peakImpact}/10
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {IMPACT_TIERS.map((t) => (
            <span
              key={t.label}
              className="flex items-center gap-1 text-[10px] uppercase tracking-widest text-muted-foreground"
            >
              <span
                className={`h-1.5 w-1.5 ${isManga ? "" : "rounded-full"}`}
                style={{ background: t.color }}
              />
              {t.label}
            </span>
          ))}
          {!isFull && <GraphFullViewButton onClick={openFull} label="Full view" />}
        </div>
      </div>
      <ResponsiveContainer width="100%" height={isFull ? "90%" : "84%"}>
        <AreaChart
          data={data}
          margin={{ top: 10, right: 10, bottom: 0, left: -18 }}
          onClick={(state) => {
            const payload = (
              state as { activePayload?: Array<{ payload?: TimelineChartDatum }> } | null
            )?.activePayload?.[0]?.payload;
            if (payload?.id && onSelect) onSelect(payload.id);
          }}
        >
          <defs>
            <linearGradient id="imp" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0"
                stopColor={isManga ? "#b91c1c" : "var(--accent)"}
                stopOpacity={isManga ? 0.28 : 0.6}
              />
              <stop
                offset="1"
                stopColor={isManga ? "#b91c1c" : "var(--accent)"}
                stopOpacity={isManga ? 0.04 : 0}
              />
            </linearGradient>
          </defs>
          <CartesianGrid
            stroke={isManga ? "var(--foreground)" : "var(--border)"}
            strokeOpacity={isManga ? 0.16 : 0.35}
            strokeDasharray={isManga ? "3 3" : undefined}
            vertical={false}
          />
          {avgImpact > 0 && (
            <ReferenceLine
              y={avgImpact}
              stroke={isManga ? "#b91c1c" : "var(--accent)"}
              strokeDasharray="4 4"
              strokeOpacity={0.55}
              label={{
                value: `AVG ${avgImpact}`,
                position: "insideTopRight",
                fill: "var(--muted-foreground)",
                fontSize: 9,
              }}
            />
          )}
          <XAxis
            dataKey="xlabel"
            tick={{ fontSize: 9, fill: "var(--muted-foreground)" }}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
            tickFormatter={(v) => String(v).slice(0, 14)}
          />
          <YAxis
            domain={[0, 10]}
            tick={{ fontSize: 9, fill: "var(--muted-foreground)" }}
            tickLine={false}
            axisLine={false}
            width={30}
          />
          <Tooltip
            contentStyle={
              isManga
                ? {
                    background: "var(--card)",
                    border: "2px solid var(--foreground)",
                    borderRadius: 0,
                    color: "var(--foreground)",
                    fontFamily: "monospace",
                    fontSize: 11,
                  }
                : {
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                    color: "var(--foreground)",
                    fontSize: 12,
                  }
            }
            formatter={(v) => [`${v} · ${impactTier(Number(v)).label}`, "Impact"]}
            labelFormatter={(_, p) => {
              const d = p?.[0]?.payload as TimelineChartDatum | undefined;
              const base = [d?.title, d?.era, d?.series].filter(Boolean).join(" — ");
              return onSelect && d?.id ? `${base} (click to jump)` : base;
            }}
          />
          <Area
            type={isManga ? "stepAfter" : "monotone"}
            dataKey="impact"
            stroke={isManga ? "#b91c1c" : "var(--accent)"}
            strokeWidth={isManga ? 2.5 : 2}
            fill="url(#imp)"
            isAnimationActive={motionActive}
            animationDuration={650}
            animationEasing="ease-out"
            dot={(p: { cx: number; cy: number; index?: number; payload?: TimelineChartDatum }) => {
              const r =
                p.payload && p.payload.impact >= 8 ? 4 : p.payload && p.payload.impact >= 5 ? 3 : 2;
              const clickable = Boolean(onSelect && p.payload?.id);
              const handleSelect = clickable ? () => onSelect?.(p.payload!.id!) : undefined;
              if (isManga) {
                return (
                  <rect
                    key={`d${p.index ?? `${p.cx}-${p.cy}`}`}
                    x={p.cx - r}
                    y={p.cy - r}
                    width={r * 2}
                    height={r * 2}
                    fill={p.payload && p.payload.impact >= 8 ? "#b91c1c" : "var(--foreground)"}
                    stroke="var(--card)"
                    strokeWidth={1}
                    onClick={handleSelect}
                    className={`${clickable ? "cursor-pointer" : ""} ${
                      motionActive
                        ? "origin-center transition-transform duration-150 [transform-box:fill-box] hover:scale-125"
                        : ""
                    }`.trim()}
                  />
                );
              }
              return (
                <Dot
                  key={`d${p.index ?? `${p.cx}-${p.cy}`}`}
                  cx={p.cx}
                  cy={p.cy}
                  r={r}
                  fill={p.payload?.color ?? "var(--accent)"}
                  stroke="none"
                  onClick={handleSelect}
                  className={`${clickable ? "cursor-pointer" : ""} ${
                    motionActive
                      ? "origin-center transition-transform duration-150 [transform-box:fill-box] hover:scale-150"
                      : ""
                  }`.trim()}
                />
              );
            }}
            activeDot={{
              r: 6,
              fill: isManga ? "#b91c1c" : "var(--accent)",
              stroke: "var(--background)",
              strokeWidth: 2,
              className: onSelect ? "cursor-pointer" : undefined,
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </>
  );

  const fullModal = (
    <GraphFullViewModal
      open={isFull}
      onClose={closeFull}
      title="Timeline impact chart"
      subtitle={`Avg ${avgImpact} · Peak ${peakImpact}/10 · ${data.length} events`}
    >
      <div
        className={
          isManga
            ? "manga-panel h-full min-h-[380px] border-[3px] border-foreground bg-card p-4"
            : "glass h-full min-h-[380px] rounded-2xl p-4"
        }
      >
        {chartBody}
      </div>
    </GraphFullViewModal>
  );

  if (!motionActive) {
    return (
      <>
        <div data-no-swipe className={baseClass} data-testid="timeline-impact-chart">
          {chartBody}
        </div>
        {fullModal}
      </>
    );
  }

  return (
    <>
      <motion.div
        data-no-swipe
        data-testid="timeline-impact-chart"
        className={baseClass}
        initial={{ opacity: 0, y: 12, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        whileHover={{ scale: 1.01 }}
        transition={{
          ...spec.transition,
          scale: { type: "spring", stiffness: 320, damping: 26 },
        }}
      >
        {chartBody}
      </motion.div>
      {fullModal}
    </>
  );
}
