import { useCallback } from "react";
import {
  STR_FACTORY,
  CAPO_DEFAULT,
  DISPLAY_DEFAULTS,
  SYSTEM_DEFAULT,
  getFactoryFrets,
  type CHORD_DEFAULT,
  type DisplayPrefs,
  type ROOT_DEFAULT,
  type SCALE_DEFAULT,
  type SystemId,
} from "@shared/config/appDefaults";
import { NECK_FILTER_MODES } from "@domain/presets/neckFilterModes";
import { useLatest } from "@shared/hooks/stateHooks";
import i18n from "@shared/i18n";
import { resetAllStores } from "@shared/lib/resetAllStores";
import { resetMusicalStateFromRefs } from "@features/theory/hooks/resetMusicalState";

export interface ResetsConfirmOptions {
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
}

export interface ResetsDeps {
  system: { divisions: number };
  resetInstrumentPrefs: (strings: number, frets: number) => void;
  selectFactoryPreset: () => void;
  setNeckFilterMode: (mode: typeof NECK_FILTER_MODES.NONE) => void;
  setCapoFret: (fret: number) => void;
  setStringMeta: (meta: null) => void;
  setBoardMeta?: ((meta: null) => void) | null;
  setDisplayPrefs?: ((prefs: DisplayPrefs) => void) | null;
  resetDisplayPrefs?: (() => void) | null;
  setSystemId?: ((systemId: SystemId) => void) | null;
  setRoot: (root: typeof ROOT_DEFAULT) => void;
  setScale: (scale: typeof SCALE_DEFAULT) => void;
  setChordRoot: (root: typeof ROOT_DEFAULT) => void;
  setChordType: (type: typeof CHORD_DEFAULT) => void;
  setShowChord: (show: boolean) => void;
  setHideNonChord: (hide: boolean) => void;
  setChordCapoRelative?: ((relative: boolean) => void) | null;
  resetTheory?: (() => void) | null;
  setPreset?: ((preset: string) => void) | null;
  setTheme?: ((mode: "auto") => void) | null;
  stopMetronome?: (() => void) | null;
  resetMetronomePrefs?: (() => void) | null;
  resetPracticeCounters?: (() => void) | null;
  toast?: { success?: (message: string) => unknown } | null;
  confirm?: ((options: ResetsConfirmOptions) => Promise<boolean>) | null;
}

export interface Resets {
  resetInstrumentFactory: (divisions?: number) => void;
  resetDisplay: () => void;
  resetSystem: () => void;
  resetMusicalState: () => void;
  resetAll: (options?: { confirm?: boolean }) => Promise<void>;
}

// `deps` carries the store setters/resetters plus `system`, `toast` and
// `confirm`; the resets read them through a ref so they stay stable.
export function useResets(deps: ResetsDeps): Resets {
  const refs = useLatest({ ...deps, divisions: deps.system.divisions });

  const resetInstrumentState = useCallback(
    (divisions?: number) => {
      const edo =
        divisions !== undefined && Number.isFinite(divisions)
          ? divisions
          : refs.current.divisions;
      const factoryFrets = getFactoryFrets(edo);
      refs.current.resetInstrumentPrefs(STR_FACTORY, factoryFrets);
      // Selecting a preset keeps the current filter, so the filter goes last
      refs.current.selectFactoryPreset();
      refs.current.setNeckFilterMode(NECK_FILTER_MODES.NONE);
      refs.current.setCapoFret(CAPO_DEFAULT);
      refs.current.setStringMeta(null);
      refs.current.setBoardMeta?.(null);
    },
    [refs],
  );

  const resetDisplayState = useCallback(() => {
    if (typeof refs.current.resetDisplayPrefs === "function") {
      refs.current.resetDisplayPrefs();
      return;
    }
    refs.current.setDisplayPrefs?.(DISPLAY_DEFAULTS);
  }, [refs]);

  const resetSystem = useCallback(() => {
    refs.current.setSystemId?.(SYSTEM_DEFAULT);
  }, [refs]);

  const resetMusicalState = useCallback(() => {
    resetMusicalStateFromRefs(refs.current);
  }, [refs]);

  const resetAll = useCallback(
    async ({ confirm: shouldConfirm = true } = {}) => {
      if (shouldConfirm && typeof refs.current.confirm === "function") {
        const ok = await refs.current.confirm({
          title: i18n.t("resets.resetAllTitle"),
          message: i18n.t("resets.resetAllMessage"),
          confirmText: i18n.t("resets.resetAllConfirm"),
          cancelText: i18n.t("common.cancel"),
        });
        if (!ok) return;
      }

      refs.current.stopMetronome?.();
      refs.current.resetPracticeCounters?.();
      resetAllStores();

      refs.current.toast?.success?.(i18n.t("resets.resetAllDone"));
    },
    [refs],
  );

  return {
    resetInstrumentFactory: resetInstrumentState,
    resetDisplay: resetDisplayState,
    resetSystem,
    resetMusicalState,
    resetAll,
  };
}
