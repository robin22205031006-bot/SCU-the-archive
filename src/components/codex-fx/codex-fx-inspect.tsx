import { useRef, useState } from "react";
import { ArrowLeftRight, Minus, Plus, RotateCcw, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ALL_CODEX_FX_ABILITIES, type CodexFxAbility, type CodexFxPhaseId } from "./codex-fx-data";
import { CodexFxCanvas } from "./codex-fx-canvas";
import { CodexFxEmblem } from "./codex-fx-emblems";

/**
 * Fullscreen Codex plate inspection modal with smooth zoom (0.75x - 2.5x) and drag-to-pan.
 */
export function CodexFxFullscreenModal({
  open,
  onOpenChange,
  ability,
  phase,
  onPhaseChange,
  playing,
  onTogglePlaying,
  speed,
  animated,
  holdersMasked,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ability: CodexFxAbility;
  phase: CodexFxPhaseId;
  onPhaseChange: (p: CodexFxPhaseId) => void;
  playing: boolean;
  onTogglePlaying: () => void;
  speed: number;
  animated: boolean;
  holdersMasked: boolean;
}) {
  const [zoom, setZoom] = useState(1.15);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  const clampZoom = (v: number) => Math.max(0.75, Math.min(2.5, Number(v.toFixed(2))));

  const resetView = () => {
    setZoom(1.15);
    setPan({ x: 0, y: 0 });
  };

  const activePhase = ability.phases.find((p) => p.id === phase) ?? ability.phases[0];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        escapeCloses
        className="flex h-[min(94dvh,56rem)] w-[min(96vw,72rem)] max-w-none flex-col overflow-hidden rounded-[24px] border-[#262c3e] bg-[#07090f] p-0 text-[#eaf0ff]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
          <div className="min-w-0">
            <DialogTitle className="truncate font-[family-name:'Cormorant_Garamond',Georgia,serif] text-2xl font-semibold text-[#f3eeff]">
              {ability.label}
            </DialogTitle>
            <DialogDescription className="truncate text-xs text-[#98a2bc]">
              {ability.tierRankLabel} · {ability.latinOrSubtitle}
            </DialogDescription>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => clampZoom(z - 0.25))}
              aria-label="Zoom out"
              className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/5 text-[#eaf0ff] transition hover:bg-white/10 sm:h-9 sm:w-9"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-11 text-center font-mono text-xs text-[#c9d0e2]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => clampZoom(z + 0.25))}
              aria-label="Zoom in"
              className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/5 text-[#eaf0ff] transition hover:bg-white/10 sm:h-9 sm:w-9"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={resetView}
              aria-label="Reset zoom and pan"
              className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/5 text-[#eaf0ff] transition hover:bg-white/10 sm:h-9 sm:w-9"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close fullscreen view"
              className="ml-0.5 grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/5 text-[#eaf0ff] transition hover:bg-white/15 sm:h-9 sm:w-9"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Pan/Zoom Interactive Stage */}
        <div
          className="relative flex-1 cursor-grab overflow-hidden select-none active:cursor-grabbing"
          style={{
            backgroundImage: `radial-gradient(100% 80% at 50% 45%, ${ability.wash}, transparent 68%)`,
          }}
          onWheel={(e) => {
            e.preventDefault();
            setZoom((z) => clampZoom(z + (e.deltaY < 0 ? 0.15 : -0.15)));
          }}
          onPointerDown={(e) => {
            dragRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!dragRef.current) return;
            setPan({
              x: dragRef.current.px + (e.clientX - dragRef.current.x),
              y: dragRef.current.py + (e.clientY - dragRef.current.y),
            });
          }}
          onPointerUp={() => {
            dragRef.current = null;
          }}
          onDoubleClick={resetView}
        >
          <CodexFxCanvas
            c1={ability.c1}
            c2={ability.c2}
            phase={phase}
            playing={playing}
            speed={speed}
            animated={animated}
            className="absolute inset-0 h-full w-full"
          />
          <div
            className="absolute inset-0 flex items-center justify-center transition-transform duration-75"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            }}
          >
            <CodexFxEmblem
              ability={ability}
              phase={phase}
              playing={playing}
              speed={speed}
              animated={animated}
              className="h-[min(64vh,420px)] w-[min(64vh,420px)]"
            />
          </div>
          <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-black/55 px-3 py-1 text-[11px] text-[#c7d0e6] backdrop-blur">
            Drag to pan · Scroll to zoom · Double-click to reset
          </p>
        </div>

        {/* Bottom Phase Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0b0e16] px-5 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {ability.phases.map((p) => {
              const active = phase === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onPhaseChange(p.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "text-[#0a0c12]"
                      : "border border-white/15 text-[#98a2bc] hover:text-white"
                  }`}
                  style={
                    active
                      ? { backgroundImage: `linear-gradient(135deg, ${ability.c1}, ${ability.c2})` }
                      : undefined
                  }
                >
                  {p.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onTogglePlaying}
              className="ml-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-[#eaf0ff] hover:bg-white/10"
            >
              {playing ? "Pause" : "Play"}
            </button>
          </div>
          <p className="max-w-md truncate text-xs text-[#98a2bc]">
            {holdersMasked ? "Spoiler mask active." : activePhase.caption}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Side-by-side comparison panel for inspecting any two Codex plates simultaneously.
 */
export function CodexFxCompareView({
  left,
  rightKey,
  onRightKeyChange,
  phase,
  playing,
  speed,
  animated,
  holdersMasked,
  onSwap,
  onClose,
}: {
  left: CodexFxAbility;
  rightKey: string;
  onRightKeyChange: (key: string) => void;
  phase: CodexFxPhaseId;
  playing: boolean;
  speed: number;
  animated: boolean;
  holdersMasked: boolean;
  onSwap: () => void;
  onClose: () => void;
}) {
  const right =
    ALL_CODEX_FX_ABILITIES.find((a) => a.key === rightKey) ?? ALL_CODEX_FX_ABILITIES[1]!;

  const renderCard = (item: CodexFxAbility, side: "left" | "right") => (
    <div
      className="grid gap-3 rounded-2xl border border-[#c9d0e2] bg-[#f7f8fc] p-4 dark:border-[#262c3e] dark:bg-[#090b11]"
      style={{
        backgroundImage: `radial-gradient(100% 70% at 50% 0%, ${item.wash}, transparent 68%)`,
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p
            className="text-[10px] font-semibold uppercase tracking-[0.18em]"
            style={{ color: item.c1 }}
          >
            {item.tierRankLabel}
          </p>
          <h3 className="truncate font-[family-name:'Cormorant_Garamond',Georgia,serif] text-2xl font-semibold text-[#161923] dark:text-[#f3eeff]">
            {item.label}
          </h3>
        </div>
        {side === "right" && (
          <select
            value={right.key}
            onChange={(e) => onRightKeyChange(e.target.value)}
            aria-label="Choose second ability to compare"
            className="max-w-[175px] rounded-lg border border-[#c9d0e2] bg-white px-2 py-1 text-xs text-[#161923] dark:border-[#262c3e] dark:bg-[#11141d] dark:text-[#eaf0ff]"
          >
            {ALL_CODEX_FX_ABILITIES.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label} ({opt.tier})
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="relative mx-auto aspect-square w-full max-w-[260px]">
        <CodexFxCanvas
          c1={item.c1}
          c2={item.c2}
          phase={phase}
          playing={playing}
          speed={speed}
          animated={animated}
          className="absolute inset-0 h-full w-full"
        />
        <CodexFxEmblem
          ability={item}
          phase={phase}
          playing={playing}
          speed={speed}
          animated={animated}
          className="relative z-10 h-full w-full"
        />
      </div>

      <div className="grid gap-2 border-t border-[#c9d0e2]/70 pt-3 text-xs dark:border-[#262c3e]">
        <p className="line-clamp-3 leading-relaxed text-[#2d3345] dark:text-[#d5dcf0]">
          {item.canonSummary}
        </p>
        {holdersMasked ? (
          <p className="italic text-[#5a6378] dark:text-[#98a2bc]">
            Story context hidden while spoiler mask is active.
          </p>
        ) : (
          <p className="line-clamp-2 text-[#5a6378] dark:text-[#98a2bc]">{item.codexStoryNote}</p>
        )}
        <div className="flex flex-wrap items-center gap-3 pt-1 font-mono text-[11px] text-[#3c4358] dark:text-[#c7d0e6]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-full border border-black/15"
              style={{ backgroundColor: item.c1 }}
            />
            {item.c1}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-full border border-black/15"
              style={{ backgroundColor: item.c2 }}
            />
            {item.c2}
          </span>
          <span className="ml-auto text-[10px] uppercase tracking-wider text-[#5a6378] dark:text-[#98a2bc]">
            {item.tempo.toFixed(1)}s cycle
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="grid gap-4 rounded-[24px] border border-[#c9d0e2] bg-white/85 p-4 dark:border-[#262c3e] dark:bg-[#11141d]/85 sm:p-5"
      data-testid="codex-fx-compare"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5a6378] dark:text-[#98a2bc]">
          Side-by-Side Comparison · Synced to “{phase}”
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSwap}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#c9d0e2] bg-white px-3 py-1 text-xs font-medium text-[#161923] hover:border-[#6b4fc4] dark:border-[#262c3e] dark:bg-[#151925] dark:text-[#eaf0ff] dark:hover:border-[#b79cff]"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            Swap
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-full border border-[#c9d0e2] bg-white px-3 py-1 text-xs font-medium text-[#5a6378] hover:text-[#161923] dark:border-[#262c3e] dark:bg-[#151925] dark:text-[#98a2bc] dark:hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
            Exit compare
          </button>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {renderCard(left, "left")}
        {renderCard(right, "right")}
      </div>
    </div>
  );
}
