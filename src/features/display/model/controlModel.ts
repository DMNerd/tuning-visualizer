import type { DisplayPrefs } from "@shared/config/appDefaults";
import type { DisplaySetters } from "@features/display/store/useDisplayPrefsStore";

export type DisplayControlState = Pick<
  DisplayPrefs,
  | "show"
  | "showOpen"
  | "showFretNums"
  | "dotSize"
  | "openOnlyInMode"
  | "accidental"
  | "noteNaming"
  | "microLabelStyle"
  | "colorByDegree"
  | "colorByShape"
  | "lefty"
>;

export type DisplayControlActions = Pick<
  DisplaySetters,
  | "setShow"
  | "setShowOpen"
  | "setShowFretNums"
  | "setDotSize"
  | "setOpenOnlyInMode"
  | "setAccidental"
  | "setNoteNaming"
  | "setMicroLabelStyle"
  | "setColorByDegree"
  | "setColorByShape"
  | "setLefty"
>;

export interface DisplayControlMeta {
  degreeCount?: number;
}

export interface DisplayControlModel {
  state: DisplayControlState;
  actions: DisplayControlActions;
  meta: DisplayControlMeta;
}

export interface BuildDisplayControlModelArgs {
  displayPrefs: DisplayPrefs;
  displaySetters: DisplaySetters;
  degreeCount: number;
}

export function buildDisplayControlModel({
  displayPrefs,
  displaySetters,
  degreeCount,
}: BuildDisplayControlModelArgs): DisplayControlModel {
  return {
    state: {
      show: displayPrefs.show,
      showOpen: displayPrefs.showOpen,
      showFretNums: displayPrefs.showFretNums,
      dotSize: displayPrefs.dotSize,
      openOnlyInMode: displayPrefs.openOnlyInMode,
      accidental: displayPrefs.accidental,
      noteNaming: displayPrefs.noteNaming,
      microLabelStyle: displayPrefs.microLabelStyle,
      colorByDegree: displayPrefs.colorByDegree,
      colorByShape: displayPrefs.colorByShape,
      lefty: displayPrefs.lefty,
    },
    actions: {
      setShow: displaySetters.setShow,
      setShowOpen: displaySetters.setShowOpen,
      setShowFretNums: displaySetters.setShowFretNums,
      setDotSize: displaySetters.setDotSize,
      setOpenOnlyInMode: displaySetters.setOpenOnlyInMode,
      setAccidental: displaySetters.setAccidental,
      setNoteNaming: displaySetters.setNoteNaming,
      setMicroLabelStyle: displaySetters.setMicroLabelStyle,
      setColorByDegree: displaySetters.setColorByDegree,
      setColorByShape: displaySetters.setColorByShape,
      setLefty: displaySetters.setLefty,
    },
    meta: {
      degreeCount,
    },
  };
}
