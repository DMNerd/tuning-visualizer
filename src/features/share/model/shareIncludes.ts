import { SHARE_FIELD_SELECTORS } from "@features/share/model/shareScopes";

export type ShareField = keyof typeof SHARE_FIELD_SELECTORS;
export type ShareIncludeGroup = "system" | "instrument" | "meta" | "custom";

// What the Share modal lists under "The link includes". Typed over every
// encoded field, so a new field has to be placed in a group.
const GROUP_BY_FIELD: Record<ShareField, ShareIncludeGroup> = {
  systemId: "system",
  selectedPreset: "system",
  strings: "instrument",
  frets: "instrument",
  tuning: "instrument",
  neckFilterMode: "instrument",
  stringMeta: "meta",
  boardMeta: "meta",
  customTunings: "custom",
};

const GROUP_ORDER: readonly ShareIncludeGroup[] = [
  "system",
  "instrument",
  "meta",
  "custom",
];

export const SHARE_INCLUDE_GROUPS: readonly ShareIncludeGroup[] =
  GROUP_ORDER.filter((group) =>
    (Object.keys(SHARE_FIELD_SELECTORS) as ShareField[]).some(
      (field) => GROUP_BY_FIELD[field] === group,
    ),
  );
