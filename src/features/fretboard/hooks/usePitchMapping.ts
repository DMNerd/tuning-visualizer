import { useMemo, useCallback } from "react";
import {
  buildNoteAliases,
  germanToEnglishNoteName,
  renderNoteName,
} from "@domain/theory/notation";
import {
  nameToPc,
  pcToName,
  type Accidental,
} from "@domain/theory/tonalAdapter";
import type { DisplayPrefs } from "@shared/config/appDefaults";

export type DisplayAccidental = DisplayPrefs["accidental"];

export interface PitchSystem {
  divisions: number;
}

export interface PitchMapping {
  pcForName: (name: string) => number;
  nameForPc: (pc: number) => string;
}

function getDisplayAccidentals(
  accidental: DisplayAccidental,
): [Accidental, Accidental] {
  if (accidental === "both") return ["sharp", "flat"];
  return accidental === "flat" ? ["flat", "sharp"] : ["sharp", "flat"];
}

export function nameForPcWithDisplayAccidentals(
  system: PitchSystem,
  pc: number,
  accidental: DisplayAccidental = "sharp",
  noteNaming = "english",
): string {
  const [primaryAccidental, secondaryAccidental] =
    getDisplayAccidentals(accidental);
  const primary = renderNoteName(
    pcToName(pc, system.divisions, primaryAccidental),
    noteNaming,
  );
  if (accidental !== "both") return primary;

  const alternate = renderNoteName(
    pcToName(pc, system.divisions, secondaryAccidental),
    noteNaming,
  );
  return primary === alternate ? primary : `${primary}/${alternate}`;
}

export function buildNameToPcMap(
  system: PitchSystem,
  noteNaming = "english",
  accidental: DisplayAccidental = "sharp",
): Map<string, number> {
  const map = new Map<string, number>();
  for (let pc = 0; pc < system.divisions; pc++) {
    for (const acc of ["sharp", "flat"] as const) {
      const canonical = pcToName(pc, system.divisions, acc);
      for (const alias of buildNoteAliases(canonical)) {
        map.set(alias, pc);
      }
    }
  }

  // Resolve ambiguous aliases (notably DE/CZ B/H) according to current naming mode.
  // We apply both accidental spellings so parsing remains stable if persisted values
  // were saved under a different accidental preference.
  for (let pc = 0; pc < system.divisions; pc++) {
    for (const acc of getDisplayAccidentals(accidental)) {
      const preferred = renderNoteName(
        pcToName(pc, system.divisions, acc),
        noteNaming,
      );
      map.set(preferred, pc);
    }
  }

  return map;
}

// Custom EDOs used to be named "N0".."N<n>"; saved tunings may still use it.
const LEGACY_PC_NAME = /^N(\d+)$/;

/**
 * Pitch class of a note name: the display names first (they settle the
 * German/English B ambiguity for the current naming), then any spelling the
 * theory engine parses ("↑Db", "Db↑", "^C", "C##", German "Desih"), then the legacy
 * "N<pc>" names. Unknown names are pitch class 0.
 */
export function resolvePcForName(
  nameToPcMap: ReadonlyMap<string, number>,
  name: string,
  divisions: number,
): number {
  const known = nameToPcMap.get(name);
  if (typeof known === "number") return known;
  if (typeof name !== "string" || !name) return 0;
  // sharps and flats shown together ("A#/Bb"): both name the same note
  const [first = "", second] = name.split("/");
  if (second) return resolvePcForName(nameToPcMap, first, divisions);

  const parsed =
    nameToPc(name, divisions) ??
    nameToPc(germanToEnglishNoteName(name), divisions);
  if (parsed !== null) return parsed;

  const legacy = LEGACY_PC_NAME.exec(name);
  const legacyPc = legacy ? Number(legacy[1]) : NaN;
  return legacyPc < divisions ? legacyPc : 0;
}

/**
 * Maps between note-name spellings and pitch classes for a given tuning system.
 */
export function usePitchMapping(
  system: PitchSystem,
  accidental: DisplayAccidental,
  noteNaming = "english",
): PitchMapping {
  const nameToPcMap = useMemo(() => {
    return buildNameToPcMap(system, noteNaming, accidental);
  }, [system, noteNaming, accidental]);

  const pcForName = useCallback(
    (name: string) => resolvePcForName(nameToPcMap, name, system.divisions),
    [nameToPcMap, system.divisions],
  );

  const nameForPc = useCallback(
    (pc: number) =>
      nameForPcWithDisplayAccidentals(system, pc, accidental, noteNaming),
    [system, accidental, noteNaming],
  );

  return useMemo(() => ({ pcForName, nameForPc }), [pcForName, nameForPc]);
}
