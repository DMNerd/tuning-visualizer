import test from "node:test";
import assert from "node:assert/strict";
import {
  formatDuration,
  routineBeats,
  routineSeconds,
} from "@features/training/model/routineDuration";
import type { RoutineScaleBlock } from "@features/training/model/routine";

const step = (beats: number, bpm: number): RoutineScaleBlock => ({
  id: `${beats}-${bpm}`,
  scaleLabel: "Major",
  rootPc: 0,
  beats,
  bpm,
  timeSig: "4/4",
});

void test("routine length adds up each block's beats at its tempo", () => {
  const routine = { steps: [step(64, 90), step(96, 100), step(64, 80)] };
  assert.equal(routineBeats(routine), 224);
  assert.equal(Math.round(routineSeconds(routine)), 148);
  assert.equal(formatDuration(routineSeconds(routine)), "2:28");
});

void test("formatDuration pads seconds", () => {
  assert.equal(formatDuration(0), "0:00");
  assert.equal(formatDuration(65), "1:05");
});
