import type { ScaleDef } from "@domain/theory/scales";

// Scale picker option key; also the scale favourites key.
export const scaleOptionKey = (option: ScaleDef) =>
  `${option.systemId ?? "sys"}-${option.label}`;
