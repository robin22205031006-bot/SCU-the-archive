import { useEffect, useMemo, useRef, useState } from "react";
import * as d3 from "d3";
import { RotateCcw } from "lucide-react";
import { useAppMotion } from "@/hooks/use-app-motion";
import { useIsManga } from "@/hooks/use-ui-mode";
import type {
  ElementalClusterGraphData,
  ElementalClusterLink,
  ElementalClusterNode,
} from "@/lib/elemental-cluster";

interface ElementalClusterGraphProps {
  data: ElementalClusterGraphData;
  title?: string;
  height?: number;
  className?: string;
}

const WIDTH = 620;

export function ElementalClusterGraph({
  data,
  title = "Elemental relationship cluster",
  height = 290,
  className = "",
}: ElementalClusterGraphProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { motionActive } = useAppMotion();
  const isManga = useIsManga();
  const [resetTick, setResetTick] = useState(0);
  const [hovered, setHovered] = useState<ElementalClusterNode | null>(null);
  const [activeEdge, setActiveEdge] = useState<ElementalClusterLink | null>(null);

  const stableKey = useMemo(
    () =>
      `${data.nodes.map((n) => `${n.id}:${n.weight}`).join("|")}__${data.links.map((l) => l.id).join("|")}__${resetTick}`,
    [data, resetTick],
  );

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl || data.nodes.length === 0) return;

    const svg = d3.select(svgEl);
    svg.selectAll("*").remove();

    const defs = svg.append("defs");
    // Subtle glow filter for non-Manga modes with motion enabled
    if (!isManga && motionActive) {
      const glow = defs
        .append("filter")
        .attr("id", "ec-glow")
        .attr("x", "-40%")
        .attr("y", "-40%")
        .attr("width", "180%")
        .attr("height", "180%");
      glow.append("feGaussianBlur").attr("stdDeviation", 3).attr("result", "blur");
      const merge = glow.append("feMerge");
      merge.append("feMergeNode").attr("in", "blur");
      merge.append("feMergeNode").attr("in", "SourceGraphic");
    }

    const nodes: ElementalClusterNode[] = data.nodes.map((n) => {
      const initialX =
        n.side === "left" ? WIDTH * 0.28 : n.side === "right" ? WIDTH * 0.72 : WIDTH * 0.5;
      return {
        ...n,
        x:
          initialX + (n.kind === "entity" || n.kind === "ability" ? 0 : (Math.random() - 0.5) * 60),
        y: height * 0.5 + (Math.random() - 0.5) * 70,
      };
    });

    const nodeById = new Map(nodes.map((n) => [n.id, n]));
    const mappedLinks: Array<ElementalClusterLink | null> = data.links.map((l) => {
      const sId = typeof l.source === "string" ? l.source : l.source.id;
      const tId = typeof l.target === "string" ? l.target : l.target.id;
      const s = nodeById.get(sId);
      const t = nodeById.get(tId);
      if (!s || !t) return null;
      return { ...l, source: s, target: t };
    });
    const links: ElementalClusterLink[] = mappedLinks.filter(
      (x): x is ElementalClusterLink => x !== null,
    );

    const pad = 34;
    const clampX = (x: number) => Math.max(pad, Math.min(WIDTH - pad, x));
    const clampY = (y: number) => Math.max(pad, Math.min(height - pad, y));

    const simulation = d3
      .forceSimulation<ElementalClusterNode>(nodes)
      .force(
        "link",
        d3
          .forceLink<ElementalClusterNode, ElementalClusterLink>(links)
          .id((d) => d.id)
          .distance((l) =>
            l.kind === "membership"
              ? 68
              : l.kind === "shared"
                ? 96
                : l.kind === "affinity"
                  ? 112
                  : 132,
          )
          .strength((l) => l.strength),
      )
      .force("charge", d3.forceManyBody<ElementalClusterNode>().strength(-230))
      .force(
        "collide",
        d3.forceCollide<ElementalClusterNode>().radius((d) => d.radius + 18),
      )
      .force(
        "x",
        d3
          .forceX<ElementalClusterNode>((d) =>
            d.side === "left" ? WIDTH * 0.25 : d.side === "right" ? WIDTH * 0.75 : WIDTH * 0.5,
          )
          .strength((d) => (d.kind === "entity" || d.kind === "ability" ? 0.34 : 0.12)),
      )
      .force("y", d3.forceY<ElementalClusterNode>(height * 0.5).strength(0.14));

    const root = svg.append("g").attr("class", "ec-root");

    const strokeColorFor = (l: ElementalClusterLink) => {
      if (l.kind === "opposition") return "#fb7185";
      if (l.kind === "shared") return "#fde047";
      if (l.kind === "affinity") return "#38bdf8";
      return "currentColor";
    };

    const linkGroup = root.append("g").attr("class", "ec-links");
    const linkEls = linkGroup
      .selectAll<SVGLineElement, ElementalClusterLink>("line")
      .data(links, (d) => d.id)
      .join("line")
      .attr("stroke", strokeColorFor)
      .attr("stroke-opacity", (l) =>
        l.kind === "membership" ? 0.28 : l.kind === "opposition" ? 0.85 : 0.72,
      )
      .attr("stroke-width", (l) =>
        l.kind === "shared"
          ? 2.6
          : l.kind === "opposition"
            ? 2.1
            : l.kind === "affinity"
              ? 1.8
              : 1.3,
      )
      .attr("stroke-dasharray", (l) =>
        l.kind === "opposition" ? "5 4" : l.kind === "affinity" ? "2 3" : null,
      )
      .attr("stroke-linecap", "round")
      .style("cursor", "pointer")
      .on("mouseenter", (_ev, l) => {
        setActiveEdge(l);
        setHovered(null);
      })
      .on("mouseleave", () => {
        setActiveEdge(null);
      });

    const nodeGroup = root.append("g").attr("class", "ec-nodes");
    const nodeEls = nodeGroup
      .selectAll<SVGGElement, ElementalClusterNode>("g")
      .data(nodes, (d) => d.id)
      .join("g")
      .attr("class", "ec-node")
      .attr("tabindex", 0)
      .attr("role", "button")
      .attr("aria-label", (d) => `${d.label}: ${d.detail}`)
      .style("cursor", motionActive ? "grab" : "pointer");

    // Soft ambient halo ring for focal & shared nodes
    nodeEls
      .filter((d) => d.kind !== "branch" || d.side === "shared")
      .append("circle")
      .attr("r", (d) => d.radius + 5)
      .attr("fill", (d) => d.color)
      .attr("fill-opacity", isManga ? 0 : 0.14)
      .attr("stroke", (d) => d.color)
      .attr("stroke-opacity", (d) => (d.side === "shared" ? 0.65 : 0.35))
      .attr("stroke-width", isManga ? 1.5 : 1.1)
      .attr("stroke-dasharray", (d) => (d.side === "shared" ? "3 3" : null));

    nodeEls
      .append("circle")
      .attr("r", (d) => d.radius)
      .attr("fill", (d) => (isManga ? "var(--card)" : "rgba(10, 14, 24, 0.86)"))
      .attr("stroke", (d) => d.color)
      .attr("stroke-width", (d) => (d.kind === "entity" || d.kind === "ability" ? 2.6 : 1.9))
      .attr("filter", !isManga && motionActive ? "url(#ec-glow)" : null);

    // Center accent dot or initial
    nodeEls
      .append("circle")
      .attr("r", (d) => (d.kind === "entity" || d.kind === "ability" ? 4.5 : 3))
      .attr("cy", (d) => (d.kind === "entity" || d.kind === "ability" ? -8 : 0))
      .attr("fill", (d) => d.color)
      .attr("opacity", 0.9);

    nodeEls
      .append("text")
      .attr("text-anchor", "middle")
      .attr("y", (d) => (d.kind === "entity" || d.kind === "ability" ? 7 : d.radius + 14))
      .attr("font-size", (d) => (d.kind === "entity" || d.kind === "ability" ? 10 : 10.5))
      .attr("font-weight", (d) =>
        d.kind === "entity" || d.kind === "ability" || d.side === "shared" ? 700 : 600,
      )
      .attr("fill", "currentColor")
      .attr("paint-order", "stroke")
      .attr("stroke", isManga ? "var(--card)" : "rgba(8, 12, 22, 0.92)")
      .attr("stroke-width", 3.5)
      .text((d) => {
        const limit = d.kind === "entity" || d.kind === "ability" ? 11 : 16;
        return d.label.length > limit ? `${d.label.slice(0, limit - 1)}…` : d.label;
      });

    const connectedMap = new Map<string, Set<string>>();
    for (const l of links) {
      const sId = (l.source as ElementalClusterNode).id;
      const tId = (l.target as ElementalClusterNode).id;
      if (!connectedMap.has(sId)) connectedMap.set(sId, new Set());
      if (!connectedMap.has(tId)) connectedMap.set(tId, new Set());
      connectedMap.get(sId)!.add(tId);
      connectedMap.get(tId)!.add(sId);
    }

    const highlightNode = (active: ElementalClusterNode | null) => {
      if (!active) {
        nodeEls.attr("opacity", 1);
        linkEls.attr("stroke-opacity", (l) =>
          l.kind === "membership" ? 0.28 : l.kind === "opposition" ? 0.85 : 0.72,
        );
        return;
      }
      const neighbors = connectedMap.get(active.id) ?? new Set<string>();
      nodeEls.attr("opacity", (d) => (d.id === active.id || neighbors.has(d.id) ? 1 : 0.26));
      linkEls.attr("stroke-opacity", (l) => {
        const sId = (l.source as ElementalClusterNode).id;
        const tId = (l.target as ElementalClusterNode).id;
        return sId === active.id || tId === active.id ? 0.96 : 0.1;
      });
    };

    nodeEls
      .on("mouseenter", (_ev, d) => {
        setHovered(d);
        setActiveEdge(null);
        highlightNode(d);
      })
      .on("mouseleave", () => {
        setHovered(null);
        highlightNode(null);
      })
      .on("focus", (_ev, d) => {
        setHovered(d);
        setActiveEdge(null);
        highlightNode(d);
      })
      .on("blur", () => {
        setHovered(null);
        highlightNode(null);
      });

    if (motionActive) {
      const drag = d3
        .drag<SVGGElement, ElementalClusterNode>()
        .on("start", (event, d) => {
          if (!event.active) simulation.alphaTarget(0.28).restart();
          d.fx = d.x;
          d.fy = d.y;
        })
        .on("drag", (event, d) => {
          d.fx = clampX(event.x);
          d.fy = clampY(event.y);
        })
        .on("end", (event, d) => {
          if (!event.active) simulation.alphaTarget(0);
          d.fx = null;
          d.fy = null;
        });
      nodeEls.call(drag);
    }

    const paint = () => {
      linkEls
        .attr("x1", (d) => clampX((d.source as ElementalClusterNode).x ?? WIDTH / 2))
        .attr("y1", (d) => clampY((d.source as ElementalClusterNode).y ?? height / 2))
        .attr("x2", (d) => clampX((d.target as ElementalClusterNode).x ?? WIDTH / 2))
        .attr("y2", (d) => clampY((d.target as ElementalClusterNode).y ?? height / 2));

      nodeEls.attr(
        "transform",
        (d) => `translate(${clampX(d.x ?? WIDTH / 2)},${clampY(d.y ?? height / 2)})`,
      );
    };

    if (!motionActive) {
      // Minimal / reduced-motion: settle synchronously with zero continuous animation
      simulation.stop();
      simulation.tick(200);
      paint();
    } else {
      simulation.on("tick", paint);
    }

    return () => {
      simulation.stop();
    };
  }, [data, height, isManga, motionActive, stableKey]);

  if (data.nodes.length === 0) return null;

  return (
    <div
      data-testid="elemental-cluster-graph"
      className={`grid gap-2 ${
        isManga
          ? "border-2 border-foreground bg-card p-3"
          : "rounded-xl border border-border/60 bg-background/40 p-3"
      } ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {title}
        </span>
        <div className="flex flex-wrap items-center gap-3 text-[10px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-0.5 w-3.5 rounded bg-[#fde047]" /> Shared
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-0.5 w-3.5 border-t border-dotted border-[#38bdf8]" />{" "}
            Affinity
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-0.5 w-3.5 border-t-2 border-dashed border-[#fb7185]" />{" "}
            Opposition
          </span>
          <button
            type="button"
            onClick={() => setResetTick((t) => t + 1)}
            aria-label="Reset elemental cluster layout"
            className="inline-flex items-center gap-1 rounded border border-border/70 px-1.5 py-0.5 text-[10px] text-foreground/80 transition hover:border-accent hover:text-accent"
          >
            <RotateCcw className="h-2.5 w-2.5" /> Reset
          </button>
        </div>
      </div>

      <div className="relative w-full overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${WIDTH} ${height}`}
          role="img"
          aria-label={`${title} showing elemental overlaps, affinities, and oppositions`}
          className="h-auto w-full select-none text-foreground"
        />
      </div>

      <div className="min-h-[1.25rem] text-[11px] text-muted-foreground" aria-live="polite">
        {hovered ? (
          <span>
            <strong className="font-semibold text-foreground">{hovered.label}</strong> —{" "}
            {hovered.detail}
          </span>
        ) : activeEdge ? (
          <span>
            <strong className="font-semibold text-foreground">{activeEdge.label}</strong> —{" "}
            {activeEdge.note}
          </span>
        ) : (
          <span>
            {motionActive
              ? "Hover a node or drag clusters to inspect elemental ties, affinities, and oppositions."
              : "Focus or hover a node to inspect elemental ties, affinities, and oppositions."}
          </span>
        )}
      </div>
    </div>
  );
}
