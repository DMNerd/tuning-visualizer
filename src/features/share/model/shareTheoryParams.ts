import {
  isChordTypeOffered,
  migrateChordType,
  type ChordType,
} from "@domain/theory/chords";
import { findScaleByName, type ScaleDef } from "@domain/theory/scales";
import { nameToPc, splitChordSymbol } from "@domain/theory/tonalAdapter";
import { CHORD_DEFAULT } from "@shared/config/appDefaults";
import { SHARE_INPUT_QUERY_KEYS } from "@features/share/model/shareSchema";

type ShareTheoryField = keyof typeof SHARE_INPUT_QUERY_KEYS;

/** The input-only parameters of a link, as written there. */
export type ShareTheoryParams = Partial<Record<ShareTheoryField, string>>;

/** What the parameters are checked against: the app's state after hydration. */
export interface ShareTheoryContext {
  divisions: number;
  scales: readonly ScaleDef[];
  /** Number of frets drawn. */
  frets: number;
  /** Name of a pitch class in the current accidental and naming settings. */
  nameForPc: (pc: number) => string;
}

export interface ShareTheoryValues {
  chord?: { root: string; type: ChordType; capoRelative: boolean };
  root?: string;
  scale?: string;
  capo?: number;
}

export interface ShareTheorySetters {
  setChordRoot: (root: string) => void;
  setChordType: (type: ChordType) => void;
  setShowChord: (show: boolean) => void;
  setChordCapoRelative: (relative: boolean) => void;
  setRoot: (root: string) => void;
  setScale: (scale: string) => void;
  setCapoFret: (fret: number) => void;
}

/** The input-only parameters present in a link, or null when it has none. */
export function parseShareTheoryParams(
  searchParams: URLSearchParams,
): ShareTheoryParams | null {
  const params: ShareTheoryParams = {};
  for (const [field, key] of Object.entries(SHARE_INPUT_QUERY_KEYS)) {
    const raw = searchParams.get(key)?.trim();
    if (raw) params[field as ShareTheoryField] = raw;
  }
  return Object.keys(params).length > 0 ? params : null;
}

function resolveChord(symbol: string, context: ShareTheoryContext) {
  const { divisions, nameForPc } = context;
  const { root, type: rawType } = splitChordSymbol(symbol);
  const pc = root ? nameToPc(root, divisions) : null;
  const type = rawType ? migrateChordType(rawType) : CHORD_DEFAULT;
  if (pc === null || !isChordTypeOffered(type, divisions)) return null;
  return { root: nameForPc(pc), type };
}

function resolveRoot(
  name: string,
  { divisions, nameForPc }: ShareTheoryContext,
) {
  const { root, type, bass } = splitChordSymbol(name);
  if (!root || type || bass) return null;
  const pc = nameToPc(root, divisions);
  return pc === null ? null : nameForPc(pc);
}

function resolveCapo(raw: string, { frets }: ShareTheoryContext) {
  return /^\d+$/.test(raw) && Number(raw) <= frets ? Number(raw) : null;
}

/** The valid values of a link; unknown and malformed ones are left out. */
export function resolveShareTheory(
  params: ShareTheoryParams,
  context: ShareTheoryContext,
): ShareTheoryValues {
  const chord = params.chord ? resolveChord(params.chord, context) : null;
  const root = params.root ? resolveRoot(params.root, context) : null;
  const scale = params.scale
    ? findScaleByName(context.scales, params.scale)
    : null;
  const capo = params.capo ? resolveCapo(params.capo, context) : null;

  return {
    // With a capo, the chord is the shape played above it
    ...(chord ? { chord: { ...chord, capoRelative: (capo ?? 0) > 0 } } : {}),
    ...(root !== null ? { root } : {}),
    ...(scale ? { scale: scale.label } : {}),
    ...(capo !== null ? { capo } : {}),
  };
}

export function applyShareTheory(
  { chord, root, scale, capo }: ShareTheoryValues,
  setters: ShareTheorySetters,
): void {
  if (root !== undefined) setters.setRoot(root);
  if (scale !== undefined) setters.setScale(scale);
  if (capo !== undefined) setters.setCapoFret(capo);
  if (chord) {
    setters.setChordRoot(chord.root);
    setters.setChordType(chord.type);
    setters.setChordCapoRelative(chord.capoRelative);
    setters.setShowChord(true);
  }
}
