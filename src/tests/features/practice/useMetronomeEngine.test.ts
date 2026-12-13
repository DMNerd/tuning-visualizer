import test from "node:test";
import assert from "node:assert/strict";

import {
  scheduleBeatUiUpdateWithAudioClock,
  type MetronomeBeatEvent,
} from "@features/practice/hooks/useMetronomeEngine";
import type { MetronomeCursor } from "@features/practice/store/useMetronomeEngineStore";

type ScheduledCall = { callback: () => void; delayMs: number };

void test("scheduleBeatUiUpdateWithAudioClock derives delay from audio clock", () => {
  const calls: ScheduledCall[] = [];
  const setTimeoutFn = (callback: () => void, delayMs: number) => {
    calls.push({ callback, delayMs });
    return 101;
  };

  const uiTimerIdsRef: { current: number[] } = { current: [] };

  const result = scheduleBeatUiUpdateWithAudioClock({
    ctx: { currentTime: 10 },
    when: 10.05,
    beatNumber: 2,
    barNumber: 1,
    setCursor: () => {},
    onBeatRef: { current: null },
    uiTimerIdsRef,
    setTimeoutFn,
  });

  assert.ok(Math.abs(result.delayMs - 50) < 0.001);
  assert.ok(Math.abs(calls[0].delayMs - 50) < 0.001);
  assert.deepEqual(uiTimerIdsRef.current, [101]);
});

void test("scheduleBeatUiUpdateWithAudioClock clamps negative delay to zero", () => {
  const calls: ScheduledCall[] = [];
  const setTimeoutFn = (callback: () => void, delayMs: number) => {
    calls.push({ callback, delayMs });
    return 202;
  };

  scheduleBeatUiUpdateWithAudioClock({
    ctx: { currentTime: 3.5 },
    when: 3.2,
    beatNumber: 1,
    barNumber: 1,
    setCursor: () => {},
    onBeatRef: { current: null },
    uiTimerIdsRef: { current: [] },
    setTimeoutFn,
  });

  assert.equal(calls[0].delayMs, 0);
});

void test("scheduled callback updates cursor and invokes onBeat handler", () => {
  let cursorUpdate: MetronomeCursor | null = null;
  let onBeatPayload: MetronomeBeatEvent | null = null;
  let queuedCallback = null as (() => void) | null;

  const setTimeoutFn = (callback: () => void) => {
    queuedCallback = callback;
    return 303;
  };

  const onBeatRef = {
    current: (payload: MetronomeBeatEvent) => {
      onBeatPayload = payload;
    },
  };

  scheduleBeatUiUpdateWithAudioClock({
    ctx: { currentTime: 1 },
    when: 1.125,
    beatNumber: 4,
    barNumber: 2,
    setCursor: (next: MetronomeCursor) => {
      cursorUpdate = next;
    },
    onBeatRef,
    uiTimerIdsRef: { current: [] },
    setTimeoutFn,
  });

  queuedCallback?.();

  assert.deepEqual(cursorUpdate, { currentBeat: 4, currentBar: 2 });
  assert.deepEqual(onBeatPayload, { beat: 4, bar: 2, when: 1.125 });
});
