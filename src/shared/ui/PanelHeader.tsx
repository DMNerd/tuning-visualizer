import { memo, type ComponentType, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { FiMonitor, FiSun } from "react-icons/fi";

export type ThemeMode = "auto" | "light" | "dark";

export interface PanelHeaderProps {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  children?: ReactNode;
  search?: ReactNode;
  actions?: ReactNode;
}

// Brand name; not translated
const BRAND_LEAD = "Tuning";
const BRAND_ACCENT = "Viz";

const NEXT_THEME: Record<ThemeMode, ThemeMode> = {
  auto: "light",
  light: "dark",
  dark: "auto",
};

const THEME_LABEL_KEYS = {
  auto: "header.themeAuto",
  light: "header.themeLight",
  dark: "header.themeDark",
} as const satisfies Record<ThemeMode, string>;

function MoonIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  );
}

const THEME_ICONS: Record<ThemeMode, ComponentType<{ className?: string }>> = {
  auto: FiMonitor,
  light: FiSun,
  dark: MoonIcon,
};

function PanelHeader({
  theme,
  setTheme,
  children,
  search,
  actions,
}: PanelHeaderProps) {
  const { t } = useTranslation();
  const ThemeIcon = THEME_ICONS[theme];
  const themeLabel = `${t("header.themeGroup")}: ${t(THEME_LABEL_KEYS[theme])}`;

  return (
    <div className="flex flex-wrap items-center gap-4 px-4 py-2.5">
      <h1 className="m-0 flex shrink-0 items-baseline font-display text-[17px] font-bold text-fg">
        {BRAND_LEAD}
        <span className="text-root">{BRAND_ACCENT}</span>
      </h1>

      <div className="flex min-w-0 flex-[1_1_420px] items-center">
        {children}
      </div>

      {search}

      <div className="flex items-center gap-1.5">
        {actions}
        <button
          type="button"
          className="grid size-[34px] shrink-0 cursor-pointer place-items-center rounded-control border border-control-line bg-transparent p-0 text-muted transition-colors duration-200 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          aria-label={themeLabel}
          title={themeLabel}
          onClick={() => setTheme(NEXT_THEME[theme])}
        >
          <ThemeIcon className="size-4" />
        </button>
      </div>
    </div>
  );
}

export default memo(PanelHeader);
