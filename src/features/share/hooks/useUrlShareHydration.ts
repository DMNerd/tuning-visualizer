import { useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import i18n from "@shared/i18n";

import { toEnglishTuning } from "@domain/theory/notation";
import { applyResolvedTuning } from "@shared/lib/applyResolvedTuning";
import { trimmedString } from "@shared/lib/strings";
import type { NeckFilterModeId } from "@domain/presets/neckFilterModes";
import type { InstrumentHydrationValues } from "@features/share/model/shareCodec";
import type { ScaleDef } from "@domain/theory/scales";
import {
  applyShareTheory,
  resolveShareTheory,
  type ShareTheorySetters,
} from "@features/share/model/shareTheoryParams";
import {
  areShareDomainsHydrated,
  buildSharedPackPayload,
  clearUrlSearchParams,
  evaluateUrlShareNoticeState,
  findPackByReference,
  parseUrlShare,
  shouldApplyUrlHydration,
  type UrlShareNoticeState,
  type UrlSharePlan,
} from "@features/share/model/urlShareHydration";

// Setters take the coarse-validated share values; method syntax keeps the
// app's narrower setter signatures assignable.
export interface UrlShareTheoryDomain {
  hydration?: { isHydrated?: boolean } | null;
  system: {
    setSystemId?(this: void, systemId: string): void;
    setRoot: ShareTheorySetters["setRoot"];
    nameForPc: (pc: number) => string;
    system: { divisions: number };
  };
  scale: {
    setScale: ShareTheorySetters["setScale"];
    scaleOptions: readonly ScaleDef[];
  };
  chord: Pick<
    ShareTheorySetters,
    | "setChordRoot"
    | "setChordType"
    | "setShowChord"
    | "setChordCapoRelative"
    | "setSongChords"
  >;
}

export interface UrlShareInstrumentDomain {
  instrumentState?: { isHydrated?: boolean } | null;
  instrumentDerived: { drawFrets: number };
  capo: Pick<ShareTheorySetters, "setCapoFret">;
  instrumentActions?: {
    setStrings?(this: void, strings: number): void;
    setTuning?: (tuning: string[]) => void;
    setTuningAtomic?: (tuning: string[]) => void;
    setFrets?(this: void, frets: number): void;
    setStringMeta?(this: void, stringMeta: unknown): void;
    setBoardMeta?(this: void, boardMeta: unknown): void;
    setNeckFilterMode?(this: void, mode: NeckFilterModeId): void;
  } | null;
  presets: {
    setPreset?(this: void, presetName: string): void;
    clearSelection: () => void;
    selectMatchingPreset: () => void;
  };
  customTunings?: {
    customTunings?: readonly unknown[] | null;
    saveCustomTuning?(this: void, pack: unknown): unknown;
  } | null;
}

export interface UseUrlShareHydrationArgs {
  theoryDomain: UrlShareTheoryDomain;
  instrumentDomain: UrlShareInstrumentDomain;
}

function safeInvoke<T>(fn: ((value: T) => void) | null | undefined, value: T) {
  if (typeof fn !== "function") return;
  fn(value);
}

const isUnnamedTuning = ({ tuning, presetName }: InstrumentHydrationValues) =>
  tuning.length > 0 && !presetName;

function showNotice(state: UrlShareNoticeState) {
  if (state === "valid") {
    toast.success(i18n.t("share.loaded"), {
      id: "quickshare-url-load",
    });
  } else if (state === "invalid") {
    toast(i18n.t("share.invalid"), {
      id: "quickshare-url-load",
    });
  }
}

// Hydrates app state from the URL share payload once, on initial mount.
// Returns true once there is nothing left to apply.
export function useUrlShareHydration({
  theoryDomain,
  instrumentDomain,
}: UseUrlShareHydrationArgs): boolean {
  const parsedOnceRef = useRef(false);
  const appliedOnceRef = useRef(false);
  const theoryAppliedRef = useRef(false);
  const presetMatchedRef = useRef(false);
  const planRef = useRef<UrlSharePlan | null>(null);
  // Chord, scale and capo wait until the shared instrument has been rendered
  // and the effects that follow a tuning system change have run.
  // The app sets up its default tuning on mount, twice under StrictMode; a
  // link applied before that is done would be overwritten.
  const [isMountSettled, setMountSettled] = useState(false);
  const [instrumentSettled, setInstrumentSettled] = useState(false);
  const [isSettled, setSettled] = useState(false);

  const hydrationReady =
    areShareDomainsHydrated({
      theoryHydrated: theoryDomain.hydration?.isHydrated,
      instrumentHydrated: instrumentDomain.instrumentState?.isHydrated,
    }) && isMountSettled;

  useEffect(() => {
    if (parsedOnceRef.current) return;
    if (typeof window === "undefined") return;

    parsedOnceRef.current = true;
    setTimeout(() => setMountSettled(true), 0);
    const searchParams = new URLSearchParams(window.location.search);
    const plan = parseUrlShare(searchParams);
    planRef.current = plan;

    // Whether a chord or scale is valid depends on the tuning system, so a
    // link with nothing else gets its notice once the values are applied.
    if (plan.theory && !plan.instrument) return;
    showNotice(
      evaluateUrlShareNoticeState({
        hasSearch: searchParams.toString().length > 0,
        payload: { values: plan.instrument },
      }),
    );
  }, []);

  useEffect(() => {
    const values = planRef.current?.instrument;
    if (
      !shouldApplyUrlHydration({
        parsedOnce: parsedOnceRef.current,
        appliedOnce: appliedOnceRef.current,
        hydrationReady,
        payload: { values },
      }) ||
      !values
    ) {
      return;
    }

    const theorySystem = theoryDomain.system;
    const instrumentActions = instrumentDomain.instrumentActions || {};
    const instrumentPresets = instrumentDomain.presets;
    const instrumentCustomTuningIO = instrumentDomain.customTunings || {};

    const applyPayload = async () => {
      applyResolvedTuning({
        setSystemId: theorySystem.setSystemId,
        setStrings: instrumentActions.setStrings,
        setTuning: instrumentActions.setTuning,
        setTuningAtomic: instrumentActions.setTuningAtomic,
        systemId: values.systemId,
        strings: values.strings,
        // Share tuning is coarse-validated by shareCodec; the store owns stricter checks.
        tuning: toEnglishTuning(values.tuning as string[]),
      });
      if (isUnnamedTuning(values)) instrumentPresets.clearSelection();
      safeInvoke(instrumentActions.setFrets, values.frets);
      safeInvoke(instrumentActions.setStringMeta, values.stringMeta);
      safeInvoke(instrumentActions.setBoardMeta, values.boardMeta);
      safeInvoke(instrumentActions.setNeckFilterMode, values.neckFilterMode);

      const presetName = trimmedString(values.presetName);
      const packPayload =
        values.packPayload && typeof values.packPayload === "object"
          ? values.packPayload
          : null;
      if (presetName) {
        const existing = findPackByReference(
          instrumentCustomTuningIO.customTunings,
          {
            packId: values.packId,
            presetName,
          },
        );

        let saveFailed = false;
        if (
          !existing &&
          packPayload &&
          typeof instrumentCustomTuningIO.saveCustomTuning === "function"
        ) {
          try {
            await instrumentCustomTuningIO.saveCustomTuning(
              buildSharedPackPayload(packPayload, presetName),
            );
          } catch {
            // The shared pack payload passed the coarse shareCodec check but
            // was rejected by the stricter tuning-pack schema — skip
            // selecting a preset name with no actual saved tuning behind
            // it, rather than leaving the UI pointing at a dangling name.
            saveFailed = true;
          }
        }

        if (!saveFailed) {
          safeInvoke(instrumentPresets.setPreset, presetName);
        }
      }

      // Non-destructive by design: custom packs are only upserted when a shared
      // pack payload is explicitly provided; nothing is cleared/replaced.
      appliedOnceRef.current = true;
      clearUrlSearchParams();
      setTimeout(() => {
        // A new tuning system has rescaled the fret count by now
        safeInvoke(instrumentActions.setFrets, values.frets);
        setInstrumentSettled(true);
      }, 0);
    };

    void applyPayload();
  }, [hydrationReady, instrumentDomain, theoryDomain]);

  // The app's own links don't name a built-in preset, so it is found by its
  // tuning, among the presets of the shared instrument.
  useEffect(() => {
    const values = planRef.current?.instrument;
    if (!instrumentSettled || !values || presetMatchedRef.current) return;
    presetMatchedRef.current = true;
    if (isUnnamedTuning(values) && !values.stringMeta && !values.boardMeta) {
      instrumentDomain.presets.selectMatchingPreset();
    }
  }, [instrumentSettled, instrumentDomain]);

  useEffect(() => {
    const plan = planRef.current;
    if (!plan || theoryAppliedRef.current || !hydrationReady) return;
    if (plan.instrument && !instrumentSettled) return;
    setSettled(true);
    if (!plan.theory) return;
    theoryAppliedRef.current = true;

    const { system, scale, chord } = theoryDomain;
    const values = resolveShareTheory(plan.theory, {
      divisions: system.system.divisions,
      scales: scale.scaleOptions,
      frets: instrumentDomain.instrumentDerived.drawFrets,
      nameForPc: system.nameForPc,
    });
    applyShareTheory(values, {
      ...chord,
      setRoot: system.setRoot,
      setScale: scale.setScale,
      setCapoFret: instrumentDomain.capo.setCapoFret,
    });

    if (plan.instrument) return;
    const noticeState = evaluateUrlShareNoticeState({
      hasSearch: true,
      payload: { values },
    });
    showNotice(noticeState);
    if (noticeState === "valid") clearUrlSearchParams();
  }, [hydrationReady, instrumentSettled, instrumentDomain, theoryDomain]);

  return isSettled;
}
