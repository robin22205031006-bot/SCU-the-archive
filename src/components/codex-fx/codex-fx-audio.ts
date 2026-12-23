import type { CodexFxAbility, CodexFxPhaseId } from "./codex-fx-data";

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctor();
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function keyRootFreq(key: string, tier: string): number {
  let sum = 0;
  for (let i = 0; i < key.length; i++) sum += key.charCodeAt(i);
  const pentatonic = [220, 246.94, 261.63, 293.66, 329.63, 392.0, 440.0];
  const base = pentatonic[sum % pentatonic.length] ?? 261.63;
  if (tier === "Mythic") return base * 0.75; // Deeper, resonant
  if (tier === "Ancient") return base * 0.66; // Low bronze
  if (tier === "Legendary") return base * 0.88;
  return base;
}

/**
 * Plays a subtle, procedural Web Audio harmonic cue matched to the ability's tier and phase.
 * Completely opt-in and safely no-ops when AudioContext is unavailable or muted.
 */
export function playCodexPhaseCue(
  phase: CodexFxPhaseId,
  ability: CodexFxAbility,
  enabled: boolean,
): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const root = keyRootFreq(ability.key, ability.tier);
    const master = ctx.createGain();
    master.connect(ctx.destination);

    if (phase === "invoke") {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(root, now);
      osc.frequency.exponentialRampToValueAtTime(root * 1.25, now + 0.28);
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(0.045, now + 0.04);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      osc.connect(master);
      osc.start(now);
      osc.stop(now + 0.48);
    } else if (phase === "resonance") {
      [1, 1.5].forEach((ratio, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(root * ratio, now);
        osc.connect(master);
        osc.start(now);
        osc.stop(now + 0.55);
      });
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(0.032, now + 0.08);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.54);
    } else if (phase === "release") {
      [1, 1.25, 1.5, 2].forEach((ratio, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(root * ratio, now);
        osc.frequency.exponentialRampToValueAtTime(root * ratio * 1.03, now + 0.5);
        osc.connect(master);
        osc.start(now);
        osc.stop(now + 0.65);
      });
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(0.048, now + 0.025);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.64);
    } else {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(root * 0.75, now);
      osc.frequency.exponentialRampToValueAtTime(root * 0.5, now + 0.6);
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(0.03, now + 0.05);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      osc.connect(master);
      osc.start(now);
      osc.stop(now + 0.68);
    }
  } catch {
    // Audio playback is strictly optional and best-effort
  }
}
