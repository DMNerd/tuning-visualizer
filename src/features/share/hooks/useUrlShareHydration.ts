import { useEffect, useRef } from "react";
import { toast } from "react-hot-toast";
import i18n from "@shared/i18n";

import { toEnglishTuning } from "@domain/theory/notation";
import { applyResolvedTuning } from "@shared/lib/applyResolvedTuning";
import { trimmedString } from "@shared/lib/strings";
import type { NeckFilterModeId } from "@domain/presets/neckFilterModes";
import {
  parseSharePayload,
  resolveInstrumentHydrationValues,
  type ParsedPayload,
} from "@features/share/model/shareCodec";
import {
  areShareDomainsHydrated,
  buildSharedPackPayload,
  clearUrlSearchParams,
  evaluateUrlShareNoticeState,
  findPackByReference,
  shouldApplyUrlHydration,
} from "@features/share/model/urlShareHydration";

// Setters take the coarse-validated share values; method syntax keeps the
// app's narrower setter signatures assignable.
export interface UrlShareTheoryDomain {
  hydration?: { isHydrated?: boolean } | null;
  system?: { setSystemId?(this: void, systemId: string): void } | null;
}

export interface UrlShareInstrumentDomain {
  instrumentState?: { isHydrated?: boolean } | null;
  instrumentActions?: {
    setStrings?(this: void, strings: number): void;
    setTuning?: (tuning: string[]) => void;
    setTuningAtomic?: (tuning: string[]) => void;
    setFrets?(this: void, frets: number): void;
    setStringMeta?(this: void, stringMeta: unknown): void;
    setBoardMeta?(this: void, boardMeta: unknown): void;
    setNeckFilterMode?(this: void, mode: NeckFilterModeId): void;
  } | null;
  presets?: { setPreset?(this: void, presetName: string): void } | null;
  customTunings?: {
    customTunings?: readonly unknown[] | null;
    saveCustomTuning?(this: void, pack: unknown): unknown;
  } | null;
}

export interface UseUrlShareHydrationArgs {
  theoryDomain: UrlShareTheoryDomain | null | undefined;
  instrumentDomain: UrlShareInstrumentDomain | null | undefined;
}

function safeInvoke<T>(fn: ((value: T) => void) | null | undefined, value: T) {
  if (typeof fn !== "function") return;
  fn(value);
}

// Hydrates app state from the URL share payload once, on initial mount.
export function useUrlShareHydration({
  theoryDomain,
  instrumentDomain,
}: UseUrlShareHydrationArgs): void {
  const parsedOnceRef = useRef(false);
  const appliedOnceRef = useRef(false);
  const parsedPayloadRef = useRef<ParsedPayload | null>(null);

  const hydrationReady = areShareDomainsHydrated({
    theoryHydrated: theoryDomain?.hydration?.isHydrated,
    instrumentHydrated: instrumentDomain?.instrumentState?.isHydrated,
  });

  useEffect(() => {
    if (parsedOnceRef.current) return;
    if (typeof window === "undefined") return;

    parsedOnceRef.current = true;
    const searchParams = new URLSearchParams(window.location.search);
    parsedPayloadRef.current = parseSharePayload(searchParams);

    const noticeState = evaluateUrlShareNoticeState({
      hasSearch: searchParams.toString().length > 0,
      payload: parsedPayloadRef.current,
    });
    if (noticeState === "valid") {
      toast.success(i18n.t("share.loaded"), {
        id: "quickshare-url-load",
      });
    } else if (noticeState === "invalid") {
      toast(i18n.t("share.invalid"), {
        id: "quickshare-url-load",
      });
    }
  }, []);

  useEffect(() => {
    const payload = parsedPayloadRef.current;
    if (
      !shouldApplyUrlHydration({
        parsedOnce: parsedOnceRef.current,
        appliedOnce: appliedOnceRef.current,
        hydrationReady,
        payload,
      })
    ) {
      return;
    }

    const values = resolveInstrumentHydrationValues(payload);
    if (!values) return;

    const theorySystem = theoryDomain?.system || {};
    const instrumentActions = instrumentDomain?.instrumentActions || {};
    const instrumentPresets = instrumentDomain?.presets || {};
    const instrumentCustomTuningIO = instrumentDomain?.customTunings || {};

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
    };

    void applyPayload();
  }, [hydrationReady, instrumentDomain, theoryDomain]);
}
