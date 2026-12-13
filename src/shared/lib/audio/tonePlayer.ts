// A small synth for playing notes in any tuning: plain Web Audio oscillators,
// so any frequency (any EDO) sounds exactly.

type AudioContextConstructor = new () => AudioContext;

let context: AudioContext | null = null;

function audioContext() {
  if (!context) {
    const scope = globalThis as typeof globalThis & {
      webkitAudioContext?: AudioContextConstructor;
    };
    const Ctx: AudioContextConstructor | undefined =
      scope.AudioContext || scope.webkitAudioContext;
    if (!Ctx) return null;
    context = new Ctx();
  }
  if (context.state === "suspended") void context.resume();
  return context;
}

export interface PlayTonesOptions {
  together?: boolean;
  step?: number;
  length?: number;
}

/**
 * Plays frequencies one after another (a scale) or together (a chord).
 */
export function playTones(
  frequencies: readonly number[],
  { together = false, step = 0.3, length = 0.6 }: PlayTonesOptions = {},
) {
  const ctx = audioContext();
  const freqs = frequencies.filter((f) => Number.isFinite(f) && f > 0);
  if (!ctx || freqs.length === 0) return;
  const start = ctx.currentTime + 0.02;
  const peak = together ? 0.3 / freqs.length : 0.25;
  const hold = together ? length * 2 : length;
  freqs.forEach((freq, index) => {
    const at = together ? start : start + index * step;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + hold);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + hold + 0.05);
  });
}
