/**
 * Generates clean, shareable PNG snapshot cards on an offscreen HTML5 canvas
 * styled after the active UI mode (Classic, Nexus, Manga, Codex, Minimal).
 * Zero external servers or image uploads required.
 */

export type SnapshotStyle = "classic" | "nexus" | "manga" | "codex" | "minimal";

export interface MatchupSnapshotInput {
  leftName: string;
  rightName: string;
  statBalance: string;
  overlapLabel: string;
  leftPeak?: string | null;
  rightPeak?: string | null;
  style?: SnapshotStyle;
  accentA?: string;
  accentB?: string;
}

const PALETTES: Record<
  SnapshotStyle,
  { bg: string; panel: string; text: string; muted: string; border: string; accent: string }
> = {
  classic: {
    bg: "#0d0f14",
    panel: "#161922",
    text: "#f4f4f5",
    muted: "#9ca3af",
    border: "#2e3444",
    accent: "#d4af37",
  },
  nexus: {
    bg: "#060d18",
    panel: "#0d1a2d",
    text: "#e6f6ff",
    muted: "#7fa7c7",
    border: "#38bdf8",
    accent: "#38bdf8",
  },
  manga: {
    bg: "#f7f4ec",
    panel: "#ffffff",
    text: "#111111",
    muted: "#444444",
    border: "#111111",
    accent: "#b91c1c",
  },
  codex: {
    bg: "#100e14",
    panel: "#1b1722",
    text: "#f6efe0",
    muted: "#b7a98d",
    border: "#c8a962",
    accent: "#e2be6d",
  },
  minimal: {
    bg: "#111111",
    panel: "#191919",
    text: "#f5f5f5",
    muted: "#a3a3a3",
    border: "#333333",
    accent: "#e5e5e5",
  },
};

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function renderMatchupSnapshotCanvas(input: MatchupSnapshotInput): HTMLCanvasElement {
  const style = input.style ?? "classic";
  const pal = PALETTES[style];
  const W = 1200;
  const H = 630;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle corner glows for non-minimal styles
  if (style !== "minimal" && style !== "manga") {
    const g1 = ctx.createRadialGradient(220, 180, 20, 220, 180, 420);
    g1.addColorStop(0, `${input.accentA || pal.accent}33`);
    g1.addColorStop(1, "transparent");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(980, 440, 20, 980, 440, 420);
    g2.addColorStop(0, `${input.accentB || pal.border}33`);
    g2.addColorStop(1, "transparent");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);
  }

  // Outer card frame
  drawRoundRect(ctx, 48, 48, W - 96, H - 96, style === "manga" ? 4 : 24);
  ctx.fillStyle = pal.panel;
  ctx.fill();
  ctx.lineWidth = style === "manga" ? 5 : 2;
  ctx.strokeStyle = pal.border;
  ctx.stroke();

  // Header eyebrow
  ctx.fillStyle = pal.accent;
  ctx.font = "700 18px system-ui, -apple-system, sans-serif";
  ctx.fillText("SENTINELS CINEMATIC UNIVERSE · VERSUS SNAPSHOT", 92, 114);

  // Fighter names
  ctx.fillStyle = pal.text;
  ctx.font = "700 54px system-ui, -apple-system, sans-serif";
  ctx.fillText(input.leftName.slice(0, 24), 92, 260);
  if (input.leftPeak) {
    ctx.fillStyle = pal.muted;
    ctx.font = "600 22px system-ui, -apple-system, sans-serif";
    ctx.fillText(`Peak tier: ${input.leftPeak}`, 92, 302);
  }

  ctx.textAlign = "center";
  ctx.fillStyle = pal.accent;
  ctx.font = "800 32px system-ui, -apple-system, sans-serif";
  ctx.fillText("VS", W / 2, 260);

  ctx.textAlign = "right";
  ctx.fillStyle = pal.text;
  ctx.font = "700 54px system-ui, -apple-system, sans-serif";
  ctx.fillText(input.rightName.slice(0, 24), W - 92, 260);
  if (input.rightPeak) {
    ctx.fillStyle = pal.muted;
    ctx.font = "600 22px system-ui, -apple-system, sans-serif";
    ctx.fillText(`Peak tier: ${input.rightPeak}`, W - 92, 302);
  }

  // Divider
  ctx.textAlign = "left";
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(92, 370);
  ctx.lineTo(W - 92, 370);
  ctx.stroke();

  // Metrics footer
  ctx.fillStyle = pal.muted;
  ctx.font = "600 18px system-ui, -apple-system, sans-serif";
  ctx.fillText("STAT BALANCE", 92, 430);
  ctx.fillText("ABILITY OVERLAP", W / 2, 430);

  ctx.fillStyle = pal.text;
  ctx.font = "700 36px system-ui, -apple-system, sans-serif";
  ctx.fillText(input.statBalance, 92, 482);
  ctx.fillText(input.overlapLabel, W / 2, 482);

  // Subtle watermark
  ctx.fillStyle = pal.muted;
  ctx.font = "500 16px system-ui, -apple-system, sans-serif";
  ctx.fillText("SCU The Archive", 92, 548);

  return canvas;
}

export function downloadMatchupSnapshot(input: MatchupSnapshotInput): boolean {
  try {
    const canvas = renderMatchupSnapshotCanvas(input);
    const url = canvas.toDataURL("image/png");
    const slug = `${input.leftName}-vs-${input.rightName}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const a = document.createElement("a");
    a.href = url;
    a.download = `scu-${slug || "matchup"}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  } catch {
    return false;
  }
}
