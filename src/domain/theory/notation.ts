import {
  englishToGerman,
  germanToEnglish,
  nameToPc,
} from "@domain/theory/tonalAdapter";

const SHARP_EQUIVALENTS = /[♯＃]/g;
const FLAT_EQUIVALENTS = /[♭]/g;

function normalizeToken(token: string): string {
  return token
    .trim()
    .replace(SHARP_EQUIVALENTS, "#")
    .replace(FLAT_EQUIVALENTS, "b");
}

/** German name of a note ("↑C#" -> "Cisih"); other text stays as it is. */
export function toGermanNoteName(note: string): string {
  // imported and shared tunings may hold numbers
  if (typeof note !== "string") return note;
  return englishToGerman(normalizeToken(note)) || note;
}

/** English name of a German note ("Cisih" -> "↑C#"); other text stays. */
export function germanToEnglishNoteName(note: string): string {
  if (typeof note !== "string") return note;
  return germanToEnglish(note.trim()) || note;
}

export function renderNoteName(note: string, noteNaming = "english"): string {
  if (noteNaming === "german") {
    return toGermanNoteName(note);
  }
  return note;
}

/** English name of a note as gv displays it ("Ais/B" in German -> "A#"). */
export function englishNoteNameFromDisplay(
  displayName: string,
  noteNaming = "english",
): string {
  const [name = displayName] = displayName.split("/");
  return noteNaming === "german" ? germanToEnglishNoteName(name) : name;
}

/** Whether any of the names is one that only German has ("H", "Es"). */
export function hasGermanNoteName(notes: readonly unknown[]): boolean {
  return notes.some(
    (note) =>
      typeof note === "string" &&
      nameToPc(note, 12) === null &&
      Boolean(germanToEnglish(note)),
  );
}

/**
 * Tunings are stored in English. Ones saved or shared by older versions with
 * German naming on may be in German: a name that only German has tells, and
 * then "B" is B flat, as those versions showed and played it.
 */
export function toEnglishTuning(tuning: readonly string[]): string[] {
  return hasGermanNoteName(tuning)
    ? tuning.map(germanToEnglishNoteName)
    : [...tuning];
}

export function buildNoteAliases(note: string): Set<string> {
  const aliases = new Set<string>();
  if (typeof note !== "string" || note.length === 0) return aliases;

  // `note` is always an English canonical name here (see buildNameToPcMap).
  // Do not also round-trip it through germanToEnglishNoteName: English "B"
  // is coincidentally valid-looking German notation for a different pitch
  // class (Bb), so that round trip would alias "B" to "Bb" and vice versa.
  aliases.add(note);
  const german = toGermanNoteName(note);
  if (german) aliases.add(german);

  return aliases;
}

const CANONICAL_MARKERS = ["german", "czech", "de h/b"] as const;

const ALIAS_TO_CANONICAL: Record<string, (typeof CANONICAL_MARKERS)[number]> = {
  german: "german",
  germanic: "german",
  czech: "czech",
  cz: "czech",
  de: "de h/b",
  "de h/b": "de h/b",
  "de-h/b": "de h/b",
  "de_h/b": "de h/b",
  "de h b": "de h/b",
  "h/b": "de h/b",
};

export const SPELLING_MARKER_ALIASES = Object.freeze(ALIAS_TO_CANONICAL);
export const SPELLING_MARKER_DISPLAY = Object.freeze([
  "german",
  "czech",
  "cz",
  "de-h/b",
  "de_h/b",
]);

export function normalizeSpellingMarker(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .trim()
    .toLowerCase()
    .replace(/[_-]+/gu, " ")
    .replace(/\s+/gu, " ");
}

export function resolveSpellingMarker(value: unknown): string {
  const normalized = normalizeSpellingMarker(value);
  if (!normalized) return "";
  return ALIAS_TO_CANONICAL[normalized] || "";
}

export function isGermanicSpellingMarker(value: unknown): boolean {
  return Boolean(resolveSpellingMarker(value));
}

export function normalizeIntlNoteName(note: unknown, options = {}): unknown {
  const { translateGerman = false } = options as { translateGerman?: boolean };
  if (typeof note !== "string") return note;

  const trimmed = note.trim();
  if (!trimmed) return "";
  if (!translateGerman) return trimmed;

  return germanToEnglishNoteName(trimmed);
}

export function normalizeSpellingHint(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : undefined;
}
