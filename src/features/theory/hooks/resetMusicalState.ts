import {
  ROOT_DEFAULT,
  SCALE_DEFAULT,
  CHORD_DEFAULT,
} from "@shared/config/appDefaults";

type OptionalAction<Args extends unknown[] = []> =
  | ((...args: Args) => void)
  | null
  | undefined;

interface SharedResetRefs {
  stopMetronome?: OptionalAction;
  resetMetronomePrefs?: OptionalAction;
  resetPracticeCounters?: OptionalAction;
  setPreset?: OptionalAction<[preset: string]>;
  setTheme?: OptionalAction<[mode: "auto"]>;
}

interface TheoryResetRefs extends SharedResetRefs {
  resetTheory: () => void;
}

interface TheorySetterRefs extends SharedResetRefs {
  resetTheory?: OptionalAction;
  setRoot: (root: typeof ROOT_DEFAULT) => void;
  setScale: (scale: typeof SCALE_DEFAULT) => void;
  setChordRoot: (root: typeof ROOT_DEFAULT) => void;
  setChordType: (type: typeof CHORD_DEFAULT) => void;
  setShowChord: (show: boolean) => void;
  setHideNonChord: (hide: boolean) => void;
  setChordCapoRelative?: OptionalAction<[relative: boolean]>;
}

export type MusicalStateRefs = TheoryResetRefs | TheorySetterRefs;

function hasResetTheory(refs: MusicalStateRefs): refs is TheoryResetRefs {
  return typeof refs.resetTheory === "function";
}

export function resetMusicalStateFromRefs(current: MusicalStateRefs) {
  // Dependency note: stop/reset metronome before changing musical state
  // so no in-flight ticks can read stale root/scale/chord values.
  current.stopMetronome?.();
  current.resetMetronomePrefs?.();
  current.resetPracticeCounters?.();

  if (hasResetTheory(current)) {
    current.resetTheory();
  } else {
    current.setRoot(ROOT_DEFAULT);
    current.setScale(SCALE_DEFAULT);
    current.setChordRoot(ROOT_DEFAULT);
    current.setChordType(CHORD_DEFAULT);
    current.setShowChord(false);
    current.setHideNonChord(false);
    current.setChordCapoRelative?.(false);
  }
  current.setPreset?.("Factory default");
  current.setTheme?.("auto");
}
