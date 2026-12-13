// Pure metronome timing: tempo/meter parsing, beat-grid positions, and the
// Web Audio click voice.

import type { MetronomePrefs } from "@shared/config/appDefaults";

export type MetronomeTimeSig = MetronomePrefs["timeSig"];
export type MetronomeSubdivision = MetronomePrefs["subdivision"];

export interface ClickOptions {
  accent?: boolean;
  subdivision?: boolean;
}

export interface StepPosition {
  stepInBeat: number;
  beatNumber: number;
  barNumber: number;
}

export const METRONOME_BPM_MIN = 20;
export const METRONOME_BPM_MAX = 300;

const CLICK_DURATION_SEC = 0.03;

export const SUBDIVISION_STEPS: Record<MetronomeSubdivision, number> = {
  Quarter: 1,
  Eighth: 2,
  Triplet: 3,
  Sixteenth: 4,
};

export function parseBeatsPerBar(timeSig: string | null | undefined): number {
  const beats = Number.parseInt(String(timeSig).split("/")[0], 10);
  return Number.isFinite(beats) && beats > 0 ? beats : 4;
}

export function clampBpm(value: unknown): number {
  const bpm = Number(value);
  if (!Number.isFinite(bpm)) return 80;
  return Math.max(
    METRONOME_BPM_MIN,
    Math.min(METRONOME_BPM_MAX, Math.round(bpm)),
  );
}

export function scheduleClick(
  ctx: BaseAudioContext,
  when: number,
  { accent = false, subdivision = false }: ClickOptions = {},
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const baseFreq = accent ? 1480 : subdivision ? 900 : 1180;
  const peak = accent ? 0.26 : subdivision ? 0.08 : 0.14;

  osc.type = "square";
  osc.frequency.setValueAtTime(baseFreq, when);

  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(peak, when + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + CLICK_DURATION_SEC);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(when);
  osc.stop(when + CLICK_DURATION_SEC + 0.01);
}

// Where sub-step `cursor` falls on the beat grid (1-based beat and bar).
export function resolveStepPosition(
  cursor: number,
  stepsPerBeat: number,
  beatsPerBar: number,
): StepPosition {
  const stepInBeat = cursor % stepsPerBeat;
  const beatIndex = Math.floor(cursor / stepsPerBeat);
  return {
    stepInBeat,
    beatNumber: (beatIndex % beatsPerBar) + 1,
    barNumber: Math.floor(beatIndex / beatsPerBar) + 1,
  };
}
