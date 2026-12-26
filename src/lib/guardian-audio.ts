import type { GuardianConfig, GuardianState } from "@/data/guardians";

interface ActiveNodes {
  ctx: AudioContext;
  master: GainNode;
  oscA: OscillatorNode;
  oscB: OscillatorNode;
  lfo: OscillatorNode;
  noise?: AudioBufferSourceNode;
  stopTimer?: number;
}

let active: ActiveNodes | null = null;

function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

export function stopGuardianAudio(): void {
  if (!active) return;
  const nodes = active;
  active = null;
  if (nodes.stopTimer) window.clearTimeout(nodes.stopTimer);
  try {
    const now = nodes.ctx.currentTime;
    nodes.master.gain.cancelScheduledValues(now);
    nodes.master.gain.setValueAtTime(Math.max(0.0001, nodes.master.gain.value), now);
    nodes.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    window.setTimeout(() => {
      try {
        nodes.oscA.stop();
        nodes.oscB.stop();
        nodes.lfo.stop();
        nodes.noise?.stop();
        void nodes.ctx.close();
      } catch {
        // Ignore already-stopped nodes.
      }
    }, 300);
  } catch {
    // Ignore audio context teardown failures.
  }
}

/**
 * Plays a subtle procedural Web Audio API hum/whoosh tailored to the Guardian's element and state.
 * Safe no-op in headless/unsupported browsers or when muted.
 */
export function playGuardianTone(
  config: GuardianConfig,
  state: GuardianState,
  enabled: boolean,
): void {
  stopGuardianAudio();
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    void ctx.resume().catch(() => {});
  }

  const now = ctx.currentTime;
  const master = ctx.createGain();
  const stateGain = state === "unleashed" ? 0.14 : state === "resonating" ? 0.085 : 0.045;
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(stateGain, now + 0.28);
  master.connect(ctx.destination);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  const mult = state === "unleashed" ? 1.8 : state === "resonating" ? 1.3 : 1;
  filter.frequency.setValueAtTime(Math.min(2800, config.audio.filterFreq * mult), now);
  filter.Q.setValueAtTime(state === "unleashed" ? 4.5 : 2.2, now);
  filter.connect(master);

  const oscA = ctx.createOscillator();
  oscA.type = config.audio.waveform;
  oscA.frequency.setValueAtTime(config.audio.baseFreq, now);
  const gA = ctx.createGain();
  gA.gain.setValueAtTime(0.55, now);
  oscA.connect(gA);
  gA.connect(filter);

  const oscB = ctx.createOscillator();
  oscB.type = "sine";
  oscB.frequency.setValueAtTime(
    config.audio.harmonicFreq * (state === "unleashed" ? 1.02 : 1),
    now,
  );
  const gB = ctx.createGain();
  gB.gain.setValueAtTime(0.32, now);
  oscB.connect(gB);
  gB.connect(filter);

  const lfo = ctx.createOscillator();
  lfo.frequency.setValueAtTime(
    config.audio.lfoRate * (state === "unleashed" ? 2.4 : state === "resonating" ? 1.5 : 1),
    now,
  );
  const lfoGain = ctx.createGain();
  lfoGain.gain.setValueAtTime(state === "unleashed" ? 320 : 120, now);
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);

  let noise: AudioBufferSourceNode | undefined;
  if (config.audio.noiseMix > 0) {
    noise = ctx.createBufferSource();
    noise.buffer = createNoiseBuffer(ctx);
    noise.loop = true;
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = "bandpass";
    nFilter.frequency.setValueAtTime(config.audio.filterFreq * 1.4, now);
    nFilter.Q.setValueAtTime(1.4, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(config.audio.noiseMix * 0.4, now);
    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(master);
    noise.start(now);
  }

  oscA.start(now);
  oscB.start(now);
  lfo.start(now);

  const durationMs = state === "unleashed" ? 1900 : state === "resonating" ? 2600 : 3200;
  const nodes: ActiveNodes = { ctx, master, oscA, oscB, lfo, noise };
  nodes.stopTimer = window.setTimeout(() => {
    if (active === nodes) stopGuardianAudio();
  }, durationMs);
  active = nodes;
}
