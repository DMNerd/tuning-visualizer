import {
  resolveSongChords,
  type ShareTheoryContext,
  type ShareTheoryValues,
} from "@features/share/model/shareTheoryParams";
import { SHARE_INPUT_QUERY_KEYS } from "@features/share/model/shareSchema";
import { isObjectLike } from "@shared/lib/object";

/** Sent to the page that opened the app: it can send links now. */
export const OPENER_READY = "tuning-visualizer:ready";
/** Sent by that page, with the query of a link in `query`. */
export const OPENER_LINK = "tuning-visualizer:link";

/** The query in a message from the opener, or null for any other message. */
export function readOpenerLink(data: unknown): URLSearchParams | null {
  if (!isObjectLike(data)) return null;
  const { type, query } = data as { type?: unknown; query?: unknown };
  return type === OPENER_LINK && typeof query === "string" && query
    ? new URLSearchParams(query)
    : null;
}

const without = (params: URLSearchParams, keys: readonly string[]) => {
  const rest = new URLSearchParams(params);
  for (const key of keys) rest.delete(key);
  rest.sort();
  return rest.toString();
};

/** Same instrument and tuning: the app can follow without a reload. */
export const isSameInstrument = (a: URLSearchParams, b: URLSearchParams) => {
  const theory = Object.values(SHARE_INPUT_QUERY_KEYS);
  return without(a, theory) === without(b, theory);
};

/** Same song, key and capo, whatever chord is shown. */
export const isSameSong = (a: URLSearchParams, b: URLSearchParams) => {
  const chord = [SHARE_INPUT_QUERY_KEYS.chord];
  return without(a, chord) === without(b, chord);
};

/**
 * What a link changes in an app that is already open. A capo or chords that
 * are missing are gone from the song. The chord on the board moves along when
 * the song is transposed.
 */
export function followLink(
  next: ShareTheoryValues,
  shown: {
    songChords: readonly string[];
    chordRoot: string;
    chordType: string;
  },
  context: Pick<ShareTheoryContext, "divisions" | "nameForPc">,
): ShareTheoryValues {
  const songChords = next.songChords ?? [];
  const values = { ...next, songChords, capo: next.capo ?? 0 };
  if (next.chord) return values;

  const before = resolveSongChords(shown.songChords, context);
  const after = resolveSongChords(songChords, context);
  const at = before.findIndex(
    ({ root, type }) => root === shown.chordRoot && type === shown.chordType,
  );
  const moved = before.length === after.length ? after[at] : undefined;
  return moved && moved.type === shown.chordType
    ? {
        ...values,
        chord: { root: moved.root, type: moved.type, capoRelative: true },
      }
    : values;
}
