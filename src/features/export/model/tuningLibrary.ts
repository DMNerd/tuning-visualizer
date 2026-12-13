import {
  findSystemByEdo,
  getSystemLabel,
  type TUNINGS,
} from "@domain/theory/tuning";
import { normalizePackName } from "@features/export/model/tuningIO";
import { normalizePack } from "@features/export/model/tuningPackSearch";
import { coerceAnyTuning } from "@features/instrument/hooks/usePresetBuilder";
import type { PresetCatalogEntry } from "@features/instrument/model/presetCatalog";
import type { TuningPack } from "@features/export/model/schema";

export const LIBRARY_TABS = ["all", "mine", "favorites"] as const;
export type LibraryTab = (typeof LIBRARY_TABS)[number];

export type TuningSystems = typeof TUNINGS;

export type LibraryCard = {
  key: string;
  name: string;
  strings: number;
  // Stored highest string first, like instrument tunings.
  tuning: readonly string[];
  // Set when the preset can be applied to the current tuning system.
  entry: PresetCatalogEntry | null;
  // Set for custom tunings.
  pack: TuningPack | null;
  systemLabel: string;
  isCurrentSystem: boolean;
};

export type LibraryCardsInput = {
  tab: LibraryTab;
  catalog: readonly PresetCatalogEntry[];
  customTunings: readonly TuningPack[];
  favoriteKeys: ReadonlySet<string>;
  systems: TuningSystems;
  systemId: string;
  // Its presets are listed first.
  currentStrings: number;
};

function findPack(packs: readonly TuningPack[], name: string) {
  const target = normalizePackName(name);
  return packs.find((pack) => normalizePackName(pack.name) === target) ?? null;
}

function catalogCards({
  catalog,
  customTunings,
  systemId,
  currentStrings,
}: LibraryCardsInput): LibraryCard[] {
  const ordered = [
    ...catalog.filter((entry) => entry.strings === currentStrings),
    ...catalog.filter((entry) => entry.strings !== currentStrings),
  ];
  return ordered.map((entry) => ({
    key: entry.key,
    name: entry.name,
    strings: entry.strings,
    tuning: entry.tuning,
    entry,
    pack: entry.isCustom ? findPack(customTunings, entry.name) : null,
    systemLabel: systemId,
    isCurrentSystem: true,
  }));
}

// Every custom tuning, whatever its system; the current system's come first.
function customCards({
  catalog,
  customTunings,
  systems,
  systemId,
}: LibraryCardsInput): LibraryCard[] {
  const cards: (LibraryCard & { edo: number })[] = [];
  customTunings.forEach((pack, index) => {
    const normalized = normalizePack(pack);
    if (!normalized) return;
    const edo = normalized.edo ?? Number.NaN;
    const match = findSystemByEdo(systems, edo, normalized.metaSystemId);
    const tuning = coerceAnyTuning(pack) ?? [];
    const entry =
      catalog.find(
        (item) =>
          item.isCustom &&
          item.strings === tuning.length &&
          normalizePackName(item.name) === normalizePackName(pack.name),
      ) ?? null;
    const isCurrentSystem = match?.id === systemId;
    cards.push({
      key: entry?.key ?? `custom:${index}:${normalized.rawName}`,
      name: normalized.displayName,
      strings: normalized.stringsCount,
      tuning,
      entry: isCurrentSystem ? entry : null,
      pack,
      systemLabel: getSystemLabel({
        match,
        edo,
        metaSystemId: normalized.metaSystemId,
      }),
      isCurrentSystem,
      edo: Number.isFinite(edo) ? edo : Number.POSITIVE_INFINITY,
    });
  });
  return cards
    .sort(
      (a, b) =>
        Number(b.isCurrentSystem) - Number(a.isCurrentSystem) ||
        a.edo - b.edo ||
        a.strings - b.strings ||
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
    )
    .map(({ edo: _edo, ...card }) => card);
}

export function buildLibraryCards(input: LibraryCardsInput): LibraryCard[] {
  switch (input.tab) {
    case "mine":
      return customCards(input);
    case "favorites":
      return catalogCards(input).filter((card) =>
        input.favoriteKeys.has(card.key),
      );
    default:
      return catalogCards(input);
  }
}

export function stringCountsOf(cards: readonly LibraryCard[]): number[] {
  return [...new Set(cards.map((card) => card.strings))]
    .filter((count) => count > 0)
    .sort((a, b) => a - b);
}

export function packFileName(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
  return `${base || "tuning"}.json`;
}
