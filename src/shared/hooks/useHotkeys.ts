import { useCallback, useEffect, useMemo, useRef } from "react";
import { useKey } from "@shared/hooks/domHooks";
import {
  FRETS_MAX,
  FRETS_MIN,
  STR_MAX,
  STR_MIN,
  DOT_SIZE_MAX,
  DOT_SIZE_MIN,
} from "@shared/config/appDefaults";
import { createShortcutHandler } from "@shared/hooks/hotkeyHandler";
import { buildShortcutTableFromRefs } from "@shared/hooks/hotkeysTable";
import type { HotkeysLiveState } from "@shared/hooks/hotkeys.types";

export interface UseHotkeysOptions extends HotkeysLiveState {
  LABEL_VALUES?: HotkeysLiveState["labelValues"];
}

export function useHotkeys(options: UseHotkeysOptions) {
  const {
    toggleFs,
    setDisplayPrefs,
    setFrets,
    handleStringsChange,
    setShowChord,
    setHideNonChord,
    strings,
    frets,
    onShowCheatsheet,
    onOpenPalette,
    minStrings = STR_MIN,
    maxStrings = STR_MAX,
    minFrets = FRETS_MIN,
    maxFrets = FRETS_MAX,
    minDot = DOT_SIZE_MIN,
    maxDot = DOT_SIZE_MAX,
    onRandomizeScale,
    onCreateCustomPack,
    practiceActions,
    enabled = true,
  } = options;

  const labelValues = useMemo(
    () => options.labelValues || options.LABEL_VALUES || [],
    [options.labelValues, options.LABEL_VALUES],
  );

  const initialLive: HotkeysLiveState = {
    toggleFs,
    setDisplayPrefs,
    setFrets,
    handleStringsChange,
    setShowChord,
    setHideNonChord,
    strings,
    frets,
    onShowCheatsheet,
    onOpenPalette,
    minStrings,
    maxStrings,
    minFrets,
    maxFrets,
    minDot,
    maxDot,
    labelValues,
    onRandomizeScale,
    onCreateCustomPack,
    practiceActions,
    enabled,
  };

  const liveRef = useRef(initialLive);

  useEffect(() => {
    liveRef.current = {
      toggleFs,
      setDisplayPrefs,
      setFrets,
      handleStringsChange,
      setShowChord,
      setHideNonChord,
      strings,
      frets,
      onShowCheatsheet,
      onOpenPalette,
      minStrings,
      maxStrings,
      minFrets,
      maxFrets,
      minDot,
      maxDot,
      labelValues,
      onRandomizeScale,
      onCreateCustomPack,
      practiceActions,
      enabled,
    };
  }, [
    enabled,
    frets,
    handleStringsChange,
    labelValues,
    maxDot,
    maxFrets,
    maxStrings,
    minDot,
    minFrets,
    minStrings,
    onCreateCustomPack,
    onOpenPalette,
    onRandomizeScale,
    onShowCheatsheet,
    practiceActions,
    setDisplayPrefs,
    setFrets,
    setHideNonChord,
    setShowChord,
    strings,
    toggleFs,
  ]);

  // oxlint-disable-next-line react/refs -- the table reads the ref in its handlers
  const shortcuts = useMemo(() => buildShortcutTableFromRefs(liveRef), []);
  const shortcutHandler = useMemo(
    () => createShortcutHandler(shortcuts, { enabled: true }),
    [shortcuts],
  );
  const onKey = useCallback(
    (event: KeyboardEvent) => {
      if (!liveRef.current.enabled) return;
      shortcutHandler(event);
    },
    [shortcutHandler],
  );

  useKey(true, onKey);
}
