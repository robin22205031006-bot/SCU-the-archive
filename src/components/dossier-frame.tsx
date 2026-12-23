import React, { useEffect, useMemo, useRef, useState } from "react";
import { clampDossierTheme, type DossierMotifStyle, type DossierTheme } from "@/lib/dossier-theme";
import { createSilkRibbonController } from "@/lib/silk-ribbon-gl";
import { cn } from "@/lib/utils";

export interface DossierFrameProps {
  /** "page" enables dual left/right WebGL silk ribbons + ambient mote parallax; "card" uses lightweight CSS ribbon fallbacks unless enableShaderOnCard is true. */
  mode?: "card" | "page";
  theme: DossierTheme;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  /** Override system prefers-reduced-motion check. */
  reducedMotion?: boolean;
  /** Opt in to running a single WebGL ribbon canvas on a featured card (avoid in long lists). */
  enableShaderOnCard?: boolean;
}

function useReducedMotion(override?: boolean): boolean {
  const [sys, setSys] = useState(false);
  useEffect(() => {
    if (override !== undefined || typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setSys(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [override]);
  return override ?? sys;
}

function MotifGlyph({
  style,
  primary,
  secondary,
}: {
  style: DossierMotifStyle;
  primary: string;
  secondary: string;
}) {
  switch (style) {
    case "vines":
      return (
        <svg viewBox="0 0 120 120" fill="none" className="h-full w-full" aria-hidden="true">
          <path
            d="M4 114 C 24 88, 36 62, 62 40 C 78 26, 96 16, 114 8"
            stroke={secondary}
            strokeWidth="1.6"
            strokeOpacity="0.68"
            strokeLinecap="round"
          />
          <path
            d="M28 84 C 12 72, 10 56, 22 46 C 32 58, 34 72, 28 84 Z"
            fill={primary}
            fillOpacity="0.52"
          />
          <path
            d="M52 56 C 46 36, 56 22, 72 20 C 72 36, 64 50, 52 56 Z"
            fill={secondary}
            fillOpacity="0.46"
          />
          <path
            d="M78 30 C 90 36, 100 32, 106 20 C 94 18, 84 22, 78 30 Z"
            fill={primary}
            fillOpacity="0.58"
          />
        </svg>
      );
    case "feathers":
      return (
        <svg viewBox="0 0 120 120" fill="none" className="h-full w-full" aria-hidden="true">
          <path
            d="M12 108 C 28 68, 56 38, 108 12 C 92 48, 66 78, 28 96 Z"
            fill={primary}
            fillOpacity="0.34"
            stroke={secondary}
            strokeWidth="1.2"
            strokeOpacity="0.65"
          />
          <path
            d="M12 108 Q 56 64 108 12"
            stroke={secondary}
            strokeWidth="1.4"
            strokeOpacity="0.8"
            strokeLinecap="round"
          />
          <path
            d="M44 76 L 62 48 M 60 62 L 80 34"
            stroke={secondary}
            strokeWidth="0.9"
            strokeOpacity="0.45"
          />
        </svg>
      );
    case "sigils":
      return (
        <svg viewBox="0 0 120 120" fill="none" className="h-full w-full" aria-hidden="true">
          <circle
            cx="34"
            cy="34"
            r="24"
            stroke={secondary}
            strokeWidth="1.2"
            strokeOpacity="0.55"
          />
          <circle
            cx="34"
            cy="34"
            r="14"
            stroke={primary}
            strokeWidth="1.1"
            strokeOpacity="0.65"
            strokeDasharray="3 4"
          />
          <path
            d="M34 4 L38 30 L64 34 L38 38 L34 64 L30 38 L4 34 L30 30 Z"
            fill={secondary}
            fillOpacity="0.28"
            stroke={secondary}
            strokeWidth="0.9"
            strokeOpacity="0.6"
          />
          <path
            d="M58 58 L98 98"
            stroke={primary}
            strokeWidth="1"
            strokeOpacity="0.35"
            strokeDasharray="2 6"
          />
        </svg>
      );
    case "shards":
      return (
        <svg viewBox="0 0 120 120" fill="none" className="h-full w-full" aria-hidden="true">
          <polygon
            points="10,10 68,22 24,70"
            fill={primary}
            fillOpacity="0.42"
            stroke={secondary}
            strokeWidth="1.1"
            strokeOpacity="0.62"
          />
          <polygon
            points="44,32 96,18 66,64"
            fill={secondary}
            fillOpacity="0.25"
            stroke={secondary}
            strokeWidth="0.9"
            strokeOpacity="0.5"
          />
          <polygon points="18,62 48,58 34,104" fill={primary} fillOpacity="0.3" />
        </svg>
      );
    case "embers":
      return (
        <svg viewBox="0 0 120 120" fill="none" className="h-full w-full" aria-hidden="true">
          <path
            d="M18 106 C 14 78, 34 62, 30 34 C 46 52, 54 72, 42 102 Z"
            fill={primary}
            fillOpacity="0.44"
          />
          <path
            d="M44 92 C 42 74, 58 60, 56 42 C 68 56, 70 72, 58 92 Z"
            fill={secondary}
            fillOpacity="0.42"
          />
          <circle cx="72" cy="28" r="4" fill={secondary} fillOpacity="0.72" />
          <circle cx="38" cy="20" r="2.5" fill={primary} fillOpacity="0.65" />
          <circle cx="88" cy="48" r="2" fill={secondary} fillOpacity="0.55" />
        </svg>
      );
    case "petals":
      return (
        <svg viewBox="0 0 120 120" fill="none" className="h-full w-full" aria-hidden="true">
          <path
            d="M18 54 C 24 28, 48 22, 62 36 C 50 56, 30 62, 18 54 Z"
            fill={secondary}
            fillOpacity="0.46"
          />
          <path
            d="M36 86 C 48 62, 74 58, 86 72 C 74 90, 50 94, 36 86 Z"
            fill={primary}
            fillOpacity="0.44"
          />
          <path
            d="M62 24 C 76 14, 94 18, 98 32 C 84 38, 68 34, 62 24 Z"
            fill={primary}
            fillOpacity="0.36"
          />
          <circle cx="48" cy="52" r="2.2" fill={secondary} fillOpacity="0.68" />
        </svg>
      );
  }
}

export function DossierFrame({
  mode = "page",
  theme,
  children,
  className,
  contentClassName,
  reducedMotion,
  enableShaderOnCard = false,
}: DossierFrameProps) {
  const safeTheme = useMemo(() => clampDossierTheme(theme), [theme]);
  const reduced = useReducedMotion(reducedMotion);
  const leftCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rightCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const motesRef = useRef<HTMLCanvasElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const useShaders = mode === "page" || enableShaderOnCard;

  // Layer 2: WebGL silk/energy ribbon borders
  useEffect(() => {
    if (!useShaders) return;
    const ctrls: ReturnType<typeof createSilkRibbonController>[] = [];
    if (leftCanvasRef.current) {
      ctrls.push(
        createSilkRibbonController(leftCanvasRef.current, {
          side: mode === "page" ? "left" : "top",
          theme: safeTheme,
          reducedMotion: reduced,
          fpsCap: 30,
        }),
      );
    }
    if (mode === "page" && rightCanvasRef.current) {
      ctrls.push(
        createSilkRibbonController(rightCanvasRef.current, {
          side: "right",
          theme: safeTheme,
          reducedMotion: reduced,
          fpsCap: 30,
        }),
      );
    }
    const onResize = () => ctrls.forEach((c) => c.resize());
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      ctrls.forEach((c) => c.destroy());
    };
  }, [mode, safeTheme, reduced, useShaders]);

  // Layer 4: Low-density ambient drifting motes with gentle parallax in page mode
  useEffect(() => {
    if (mode !== "page" || reduced) return;
    const canvas = motesRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastMs = 0;
    let visible = true;
    let px = 0;
    let py = 0;
    let tx = 0;
    let ty = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(2, Math.round(rect.width * 0.75));
      canvas.height = Math.max(2, Math.round(rect.height * 0.75));
    };
    resize();

    const count = 20;
    const motes = Array.from({ length: count }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.2 + Math.random() * 2.2,
      vy: 0.012 + Math.random() * 0.022,
      vx: (Math.random() - 0.5) * 0.01,
      ph: i * 1.37,
      alt: i % 3 === 0,
    }));

    const onPointer = (e: PointerEvent) => {
      tx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 14;
      ty = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 10;
    };

    const tick = (now: number) => {
      if (!visible || document.hidden) {
        rafId = 0;
        return;
      }
      if (now - lastMs >= 33) {
        const dt = lastMs ? Math.min(0.05, (now - lastMs) / 1000) : 0.016;
        lastMs = now;
        px += (tx - px) * 0.06;
        py += (ty - py) * 0.06;
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        const dir = safeTheme.motifStyle === "embers" ? -1 : 1;
        for (const m of motes) {
          m.ph += dt * safeTheme.waveSpeed;
          m.y += dir * m.vy * dt * safeTheme.waveSpeed;
          m.x += (m.vx + Math.sin(m.ph) * 0.008) * dt;
          if (m.y > 1.04) m.y = -0.04;
          if (m.y < -0.04) m.y = 1.04;
          if (m.x > 1.04) m.x = -0.04;
          if (m.x < -0.04) m.x = 1.04;
          const x = m.x * w + px * (m.alt ? 0.6 : 1);
          const y = m.y * h + py * (m.alt ? 0.6 : 1);
          const a = 0.24 + 0.28 * (0.5 + 0.5 * Math.sin(m.ph * 1.4));
          ctx.globalAlpha = a;
          ctx.fillStyle = m.alt ? safeTheme.glow : safeTheme.secondary;
          ctx.beginPath();
          ctx.arc(x, y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      rafId = requestAnimationFrame(tick);
    };

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              visible = entries[0]?.isIntersecting ?? true;
              if (visible && !rafId) rafId = requestAnimationFrame(tick);
            },
            { threshold: 0.01 },
          )
        : null;
    io?.observe(root);

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io?.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [mode, reduced, safeTheme]);

  const vars = {
    "--df-p": safeTheme.primary,
    "--df-s": safeTheme.secondary,
    "--df-g": safeTheme.glow,
    "--df-ink": safeTheme.ink,
  } as React.CSSProperties;

  const isPage = mode === "page";

  return (
    <div
      ref={rootRef}
      style={vars}
      data-dossier-mode={mode}
      data-dossier-alignment={safeTheme.alignment}
      data-dossier-motif={safeTheme.motifStyle}
      className={cn(
        "relative isolate overflow-hidden rounded-2xl border border-[color-mix(in_srgb,var(--df-s)_28%,transparent)]",
        "bg-[var(--df-ink)] text-[#f5f0e8]",
        isPage ? "min-h-[60vh] px-4 py-6 sm:px-8 sm:py-9" : "px-4 py-4",
        className,
      )}
    >
      {/* Layer 1: Calm breathing ink-wash center aura & soft vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-20"
        style={{
          background:
            "radial-gradient(62% 48% at 50% 18%, color-mix(in srgb, var(--df-g) 20%, transparent), transparent 72%), radial-gradient(58% 46% at 15% 88%, color-mix(in srgb, var(--df-p) 22%, transparent), transparent 70%), radial-gradient(58% 46% at 88% 82%, color-mix(in srgb, var(--df-s) 12%, transparent), transparent 72%)",
        }}
      />

      {/* Layer 2: Flag-like waving silk/energy ribbon borders */}
      {useShaders ? (
        <>
          <canvas
            ref={leftCanvasRef}
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute -z-10",
              isPage ? "inset-y-0 left-0 h-full w-24 sm:w-36" : "inset-x-0 top-0 h-14 w-full",
            )}
          />
          {isPage && (
            <canvas
              ref={rightCanvasRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 -z-10 h-full w-24 sm:w-36"
            />
          )}
        </>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-1.5 opacity-85"
          style={{
            background: "linear-gradient(90deg, var(--df-p), var(--df-s), var(--df-g))",
          }}
        />
      )}

      {/* Layer 3: Organic edge motifs (GPU-composited sway anchored at corners) */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-0 top-0 -z-10 opacity-75 origin-top-left",
          isPage ? "h-28 w-28 sm:h-36 sm:w-36" : "h-14 w-14",
        )}
      >
        <MotifGlyph
          style={safeTheme.motifStyle}
          primary={safeTheme.primary}
          secondary={safeTheme.secondary}
        />
      </div>
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute bottom-0 right-0 -z-10 rotate-180 opacity-65 origin-bottom-right",
          isPage ? "h-24 w-24 sm:h-32 sm:w-32" : "h-12 w-12",
        )}
      >
        <MotifGlyph
          style={safeTheme.motifStyle}
          primary={safeTheme.primary}
          secondary={safeTheme.secondary}
        />
      </div>

      {/* Layer 4: Ambient drifting motes/embers/petals canvas */}
      {isPage && !reduced && (
        <canvas
          ref={motesRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
        />
      )}

      {/* Calm translucent reading frame so typography & stats remain ultra-legible */}
      <div
        className={cn(
          "relative z-10 mx-auto rounded-xl border border-[color-mix(in_srgb,var(--df-s)_16%,transparent)]",
          "bg-[color-mix(in_srgb,var(--df-ink)_76%,transparent)] backdrop-blur-md",
          isPage ? "max-w-4xl p-4 sm:p-7" : "p-3 sm:p-4",
          contentClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}
