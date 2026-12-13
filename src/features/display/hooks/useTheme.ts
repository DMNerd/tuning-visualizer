import { useEffect, useMemo } from "react";
import { useMedia } from "@shared/hooks/domHooks";
import { useShallow } from "zustand/react/shallow";

import {
  useThemeStore,
  selectTheme,
  selectSetTheme,
  type EffectiveTheme,
  type ThemePreference,
} from "@features/display/store/useThemeStore";

export type UseThemeResult = [
  theme: ThemePreference,
  setTheme: (theme: ThemePreference) => void,
  effectiveTheme: EffectiveTheme,
];

export function resolveEffectiveTheme(
  theme: ThemePreference,
  prefersDark: boolean,
): EffectiveTheme {
  if (theme === "dark" || theme === "light") return theme;
  return prefersDark ? "dark" : "light";
}

// The theme tokens only exist under [data-theme], so set it before React renders.
export function applyInitialTheme() {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.setAttribute(
    "data-theme",
    resolveEffectiveTheme(useThemeStore.getState().theme, prefersDark),
  );
}

export function useTheme(): UseThemeResult {
  const { theme, setTheme } = useThemeStore(
    useShallow((state) => ({
      theme: selectTheme(state),
      setTheme: selectSetTheme(state),
    })),
  );
  const prefersDark = useMedia("(prefers-color-scheme: dark)");

  const effectiveTheme = useMemo<EffectiveTheme>(
    () => resolveEffectiveTheme(theme, prefersDark),
    [theme, prefersDark],
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", effectiveTheme);
  }, [effectiveTheme]);

  return useMemo<UseThemeResult>(
    () => [theme, setTheme, effectiveTheme],
    [theme, setTheme, effectiveTheme],
  );
}
