import clsx from "clsx";
import { useTranslation } from "react-i18next";
import type { PresetBadge } from "@features/instrument/model/presetBadges";

export type PresetBadgeListProps = {
  badges?: readonly PresetBadge[] | null;
  className?: string;
};

export default function PresetBadgeList({
  badges,
  className,
}: PresetBadgeListProps) {
  const { t } = useTranslation();
  if (!badges?.length) return null;
  return (
    <span className={clsx("tv-preset-picker__option-meta", className)}>
      {badges.map((badge) => (
        <span
          key={badge.key}
          className={clsx("tv-preset-picker__meta-badge", {
            "tv-preset-picker__meta-badge--accent": badge.variant === "accent",
          })}
        >
          {badge.labelOptions
            ? t(badge.labelKey, badge.labelOptions)
            : t(badge.labelKey)}
        </span>
      ))}
    </span>
  );
}
