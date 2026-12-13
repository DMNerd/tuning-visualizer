import { useMemo } from "react";
import { usePitchMapping } from "@features/fretboard";
import type { TUNINGS } from "@domain/theory/tuning";
import type { DisplayPrefs } from "@shared/config/appDefaults";

export type TuningSystem = (typeof TUNINGS)[string];
export type NoteAccidental = DisplayPrefs["accidental"];
export type NoteNaming = DisplayPrefs["noteNaming"];
export type NameForPc = (pc: number) => string;
export type PcFromName = (name: string) => number;

export interface SystemNoteNames {
  pcFromName: PcFromName;
  nameForPc: NameForPc;
  sysNames: string[];
}

export function useSystemNoteNames(
  system: TuningSystem,
  accidental: NoteAccidental,
  noteNaming: NoteNaming = "english",
): SystemNoteNames {
  const { pcForName, nameForPc } = usePitchMapping(
    system,
    accidental,
    noteNaming,
  );
  const pcFromName: PcFromName = pcForName;

  const sysNames = useMemo(
    () =>
      Array.from({ length: system.divisions }, (_, pc): string =>
        nameForPc(pc),
      ),
    [system, nameForPc],
  );

  return useMemo(
    () => ({ pcFromName, nameForPc, sysNames }),
    [pcFromName, nameForPc, sysNames],
  );
}
