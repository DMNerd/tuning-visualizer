import { useState, useMemo, useCallback } from "react";
import { CAPO_DEFAULT } from "@shared/config/appDefaults";
import { toStringMetaMap, type StringMeta } from "@domain/meta/meta";

export type CapoInput = {
  strings: number;
  stringMeta: StringMeta[] | null;
  initialCapo?: number;
};

export type Capo = {
  capoFret: number;
  setCapoFret: (fret: number) => void;
  // Toggles off when the same fret is clicked again.
  toggleCapoAt: (fret: number) => void;
  // stringMeta adjusted so every string starts at the capo, greyed before it.
  effectiveStringMeta: StringMeta[] | null;
};

// Manages capo state and derives per-string metadata that respects the capo.
export function useCapo({
  strings,
  stringMeta,
  initialCapo = CAPO_DEFAULT,
}: CapoInput): Capo {
  const [capoFret, setCapoFret] = useState(initialCapo);

  const setClampedCapoFret = useCallback((fret: number) => {
    setCapoFret(Number.isFinite(fret) ? Math.max(0, Math.floor(fret)) : 0);
  }, []);

  const toggleCapoAt = useCallback((fret: number) => {
    setCapoFret((prev) => (prev === fret ? CAPO_DEFAULT : fret));
  }, []);

  const effectiveStringMeta = useMemo(() => {
    if (capoFret === 0) return stringMeta;
    if (!strings || strings <= 0) return stringMeta;

    const base = Array.isArray(stringMeta) ? stringMeta : [];
    const byIx = toStringMetaMap(stringMeta);

    const alreadyOk =
      base.length > 0 &&
      base.every((m) => {
        const sf = typeof m.startFret === "number" ? m.startFret : 0;
        return sf >= capoFret && (sf === 0 || m.greyBefore === true);
      });

    if (alreadyOk && base.length === strings) return stringMeta;

    const out: StringMeta[] = [];
    for (let i = 0; i < strings; i++) {
      const m: Partial<StringMeta> = byIx.get(i) || {};
      const baseStart = typeof m.startFret === "number" ? m.startFret : 0;
      const nextStart = Math.max(baseStart, capoFret);

      if (nextStart > 0 || m.greyBefore) {
        out.push({
          index: i,
          ...m,
          startFret: nextStart,
          greyBefore: true,
        });
      } else if (Object.keys(m).length) {
        out.push({ index: i, ...m });
      }
    }

    return out.length ? out : null;
  }, [strings, stringMeta, capoFret]);

  return useMemo(
    () => ({
      capoFret,
      setCapoFret: setClampedCapoFret,
      toggleCapoAt,
      effectiveStringMeta,
    }),
    [capoFret, setClampedCapoFret, toggleCapoAt, effectiveStringMeta],
  );
}
