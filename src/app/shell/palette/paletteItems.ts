import Fuse from "fuse.js";

export const PALETTE_KINDS = ["scale", "tuning", "chord", "tool"] as const;
export type PaletteKind = (typeof PALETTE_KINDS)[number];

export const PALETTE_GROUP_KEYS = {
  scale: "palette.groupScales",
  tuning: "palette.groupTunings",
  chord: "palette.groupChords",
  tool: "palette.groupTools",
} as const satisfies Record<PaletteKind, string>;

export interface PaletteItem {
  id: string;
  kind: PaletteKind;
  label: string;
  detail?: string;
  // Extra words to match, e.g. the group name or the raw chord symbol.
  terms: string[];
  current: boolean;
  run: () => void;
}

export interface PaletteGroup {
  kind: PaletteKind;
  items: PaletteItem[];
}

// Groups follow the best match of each kind; without a query they keep
// the fixed kind order.
export function groupPaletteItems(
  items: readonly PaletteItem[],
  hasQuery: boolean,
): PaletteGroup[] {
  const byKind = new Map<PaletteKind, PaletteItem[]>();
  const order: PaletteKind[] = hasQuery ? [] : [...PALETTE_KINDS];
  for (const item of items) {
    let list = byKind.get(item.kind);
    if (!list) {
      list = [];
      byKind.set(item.kind, list);
      if (hasQuery) order.push(item.kind);
    }
    list.push(item);
  }
  return order
    .map((kind) => ({ kind, items: byKind.get(kind) ?? [] }))
    .filter((group) => group.items.length > 0);
}

export function createPaletteSearch(items: readonly PaletteItem[]) {
  const fuse = new Fuse(items, {
    keys: [
      { name: "label", weight: 3 },
      { name: "detail", weight: 1 },
      { name: "terms", weight: 1 },
    ],
    threshold: 0.3,
    ignoreLocation: true,
    ignoreDiacritics: true,
  });
  return (query: string): readonly PaletteItem[] => {
    const trimmed = query.trim();
    if (!trimmed) return items;
    return fuse.search(trimmed).map((result) => result.item);
  };
}

// "m7" is also found as "min7", "M" as "maj".
export function chordTypeAliases(type: string): string[] {
  if (type === "M") return ["maj", "major"];
  if (/^m(?!aj)/.test(type)) return [`min${type.slice(1)}`];
  return [];
}
