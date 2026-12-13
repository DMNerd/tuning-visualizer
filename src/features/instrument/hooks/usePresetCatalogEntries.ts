import { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { isReadonlyArray } from "@shared/lib/isReadonlyArray";
import {
  buildPresetBadges,
  presetDisplayName,
  type PresetBadge,
} from "@features/instrument/model/presetBadges";
import type { PresetCatalogEntry } from "@features/instrument/model/presetCatalog";

// Shared by the preset dropdown and gallery: the catalog entries, their
// badges, and the search terms both views filter on.
export function usePresetCatalogEntries(
  presetCatalog: readonly PresetCatalogEntry[] | null | undefined,
): {
  entries: readonly PresetCatalogEntry[];
  badgesByKey: Map<string, PresetBadge[]>;
  getSearchTerms: (entry: PresetCatalogEntry) => string[];
} {
  const { t } = useTranslation();
  const entries = useMemo(
    () =>
      isReadonlyArray<PresetCatalogEntry>(presetCatalog) ? presetCatalog : [],
    [presetCatalog],
  );
  const badgesByKey = useMemo(
    () =>
      new Map(entries.map((entry) => [entry.key, buildPresetBadges(entry)])),
    [entries],
  );
  const getSearchTerms = useCallback(
    (entry: PresetCatalogEntry) => [
      presetDisplayName(t, entry.name),
      t("instrument.stringCountShort", { count: entry.strings }),
      t("instrument.stringCount", { count: entry.strings }),
      ...(badgesByKey.get(entry.key) ?? []).map((badge) => t(badge.labelKey)),
    ],
    [badgesByKey, t],
  );
  return { entries, badgesByKey, getSearchTerms };
}
