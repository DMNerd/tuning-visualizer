export const SHARE_SCHEMA_VERSION = 1;

/**
 * Compact query parameter keys for share URLs.
 *
 * Product policy: links made by the app carry the instrument scope
 * (+ systemId) only. What other apps may add is in SHARE_INPUT_QUERY_KEYS.
 */
export const SHARE_QUERY_KEYS = {
  version: "v",
  systemId: "sys",
  strings: "str",
  frets: "fr",
  tuning: "tn",
  stringMeta: "sm",
  boardMeta: "bm",
  neckFilterMode: "nm",
  presetName: "pn",
  packId: "pid",
  packPayloadVersion: "pv",
  packPayload: "pp",
} as const;

/**
 * Parameters that links from other apps may carry (docs/link-parameters.md).
 * Input only: they are read from a link but never written to one, so the
 * Share window still leaves out chord, scale and capo.
 *
 * "rt" is also the training routine key; see ROUTINE_QUERY_KEY.
 */
export const SHARE_INPUT_QUERY_KEYS = {
  chord: "ch",
  songChords: "chs",
  root: "rt",
  scale: "sc",
  capo: "cp",
} as const;

export type ShareQueryKey =
  (typeof SHARE_QUERY_KEYS)[keyof typeof SHARE_QUERY_KEYS];
