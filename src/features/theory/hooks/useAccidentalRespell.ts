import { useEffect, useRef } from "react";
import {
  useSystemNoteNames,
  type NameForPc,
  type NoteAccidental,
  type NoteNaming,
  type PcFromName,
  type TuningSystem,
} from "@features/theory/hooks/useSystemNoteNames";

type StringUpdater = (updater: (prev: string) => string) => void;

export interface AccidentalRespellOptions {
  system: TuningSystem;
  accidental: NoteAccidental;
  noteNaming: NoteNaming;
  setRoot: StringUpdater;
  setTuning: (updater: (prev: string[]) => string[]) => void;
  setChordRoot: StringUpdater;
}

export function normalizeNameForSystem(
  pc: number,
  nameForPc: NameForPc,
  sysNames: readonly string[],
): string {
  const candidate = nameForPc(pc);
  if (sysNames.includes(candidate)) return candidate;
  if (sysNames.length > 0) {
    const idx = ((pc % sysNames.length) + sysNames.length) % sysNames.length;
    return sysNames[idx] ?? candidate;
  }
  return candidate;
}

export function useAccidentalRespell({
  system,
  accidental,
  noteNaming,
  setRoot,
  setTuning,
  setChordRoot,
}: AccidentalRespellOptions) {
  const prevPcFromNameRef = useRef<PcFromName | null>(null);
  const prevSystemRef = useRef(system);
  const { pcFromName, nameForPc, sysNames } = useSystemNoteNames(
    system,
    accidental,
    noteNaming,
  );

  // Tunings are stored in English, whatever the display naming
  const english = useSystemNoteNames(
    system,
    accidental === "both" ? "sharp" : accidental,
    "english",
  );

  useEffect(() => {
    // The tuning system itself changing (not just the accidental/naming
    // preference) means pcFromName's pitch-class space changed too (e.g.
    // 12-TET's 0-11 vs 24-TET's 0-23) — reparsing root/tuning/chordRoot
    // with the *previous* system's mapping would misinterpret a name that
    // the caller already made valid under the new system before this runs.
    // Treat a system change like the very first run: reparse with the
    // current (new-system) mapping, which is a no-op respell, instead of
    // the stale one left over from the old system.
    const systemChanged = prevSystemRef.current !== system;
    prevSystemRef.current = system;

    const parsePrevName = systemChanged
      ? pcFromName
      : (prevPcFromNameRef.current ?? pcFromName);
    const normalizeName = (pc: number) =>
      normalizeNameForSystem(pc, nameForPc, sysNames);

    setRoot((prev) => {
      const next = normalizeName(parsePrevName(prev));
      return next !== prev ? next : prev;
    });

    setTuning((prev) => {
      if (!Array.isArray(prev)) return prev;
      const next = prev.map((n) => english.nameForPc(english.pcFromName(n)));
      const same =
        prev.length === next.length && prev.every((v, i) => v === next[i]);
      return same ? prev : next;
    });

    setChordRoot((prev) => {
      const next = normalizeName(parsePrevName(prev));
      return next !== prev ? next : prev;
    });

    prevPcFromNameRef.current = pcFromName;
  }, [
    system,
    accidental,
    noteNaming,
    pcFromName,
    nameForPc,
    sysNames,
    english,
    setRoot,
    setTuning,
    setChordRoot,
  ]);
}
