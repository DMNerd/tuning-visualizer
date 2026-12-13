import type {
  Routine,
  RoutineScaleBlock,
} from "@features/training/model/routine";

export function stepSeconds(step: Pick<RoutineScaleBlock, "beats" | "bpm">) {
  return step.bpm > 0 ? (step.beats * 60) / step.bpm : 0;
}

export function routineSeconds(routine: Pick<Routine, "steps">) {
  return routine.steps.reduce((sum, step) => sum + stepSeconds(step), 0);
}

export function routineBeats(routine: Pick<Routine, "steps">) {
  return routine.steps.reduce((sum, step) => sum + step.beats, 0);
}

// m:ss, rounded to the second
export function formatDuration(seconds: number) {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  return `${minutes}:${String(total % 60).padStart(2, "0")}`;
}
