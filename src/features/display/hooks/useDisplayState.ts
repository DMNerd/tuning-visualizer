import { useEffect, useMemo, useRef, type RefObject } from "react";
import type { DisplayPrefs } from "@shared/config/appDefaults";
import { useToggle } from "@shared/hooks/stateHooks";
import { useFullscreen } from "@shared/hooks/domHooks";
import { useShallow } from "zustand/react/shallow";
import { useTheme } from "@features/display/hooks/useTheme";
import type {
  EffectiveTheme,
  ThemePreference,
} from "@features/display/store/useThemeStore";
import {
  useDisplayPrefsStore,
  selectDisplayHydrateWithDefaults,
  selectDisplayPrefs,
  selectDisplaySetPrefs,
  selectDisplayResetPrefs,
  selectDisplaySetters,
  type DisplayPrefsState,
} from "@features/display/store/useDisplayPrefsStore";

export interface DisplayStateApi {
  prefs: DisplayPrefsState["prefs"];
  setPrefs: DisplayPrefsState["setPrefs"];
  resetPrefs: DisplayPrefsState["resetPrefs"];
  setters: DisplayPrefsState["setters"];
}

export interface ThemeStateApi {
  value: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
  mode: EffectiveTheme;
}

export interface StageStateApi {
  stageRef: RefObject<HTMLDivElement | null>;
  isFs: boolean;
  toggleFs: ReturnType<typeof useToggle>[1];
}

export interface UseDisplayStateResult {
  display: DisplayStateApi;
  themeState: ThemeStateApi;
  stage: StageStateApi;
}

export function useDisplayState(
  defaults: DisplayPrefs | null | undefined,
): UseDisplayStateResult {
  const {
    displayPrefs,
    setDisplayPrefs,
    resetDisplayPrefs,
    displaySetters,
    hydrateWithDefaults,
  } = useDisplayPrefsStore(
    useShallow((state) => ({
      displayPrefs: selectDisplayPrefs(state),
      setDisplayPrefs: selectDisplaySetPrefs(state),
      resetDisplayPrefs: selectDisplayResetPrefs(state),
      displaySetters: selectDisplaySetters(state),
      hydrateWithDefaults: selectDisplayHydrateWithDefaults(state),
    })),
  );

  useEffect(() => {
    hydrateWithDefaults(defaults);
  }, [defaults, hydrateWithDefaults]);

  const [theme, setTheme, themeMode] = useTheme();

  const stageRef = useRef<HTMLDivElement>(null);
  const [isFsRequested, toggleFs] = useToggle(false);
  const isFs = useFullscreen(stageRef, isFsRequested, {
    onClose: () => toggleFs(false),
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isFs) root.classList.add("is-fs");
    else root.classList.remove("is-fs");
    return () => root.classList.remove("is-fs");
  }, [isFs]);

  const display = useMemo<DisplayStateApi>(
    () => ({
      prefs: displayPrefs,
      setPrefs: setDisplayPrefs,
      resetPrefs: resetDisplayPrefs,
      setters: displaySetters,
    }),
    [displayPrefs, setDisplayPrefs, resetDisplayPrefs, displaySetters],
  );
  const themeState = useMemo<ThemeStateApi>(
    () => ({ value: theme, setTheme, mode: themeMode }),
    [theme, setTheme, themeMode],
  );
  const stage = useMemo<StageStateApi>(
    () => ({ stageRef, isFs, toggleFs }),
    [stageRef, isFs, toggleFs],
  );

  // Canonical API: consume `display`, `themeState`, and `stage`.
  return {
    display,
    themeState,
    stage,
  };
}
