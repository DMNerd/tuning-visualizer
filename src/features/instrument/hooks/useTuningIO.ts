import { useCallback, useEffect, useRef } from "react";
import { useLatest } from "@shared/hooks/stateHooks";
import { useShallow } from "zustand/react/shallow";
import i18n from "@shared/i18n";
import * as v from "valibot";
import {
  buildTuningPack,
  downloadJsonFile,
  ensurePackHasId,
  normalizePackName,
  parseTuningPack,
  removePackByIdentifier,
  stripVersionField,
  TuningPackArraySchema,
} from "@features/export";
import { withToastPromise } from "@shared/lib/toast";
import {
  markGermanPack,
  upgradeLegacyPack,
} from "@features/instrument/model/legacyPackUpgrade";
import {
  ensureUniqueName,
  ensureUniquePackId,
  getTakenIds,
  getTakenNames,
} from "@features/instrument/model/packNaming";
import {
  useInstrumentWorkflowStore,
  selectInstrumentWorkflowActions,
  selectWorkflowCustomTunings,
  type CustomTuningPack,
} from "@features/instrument/store/useInstrumentWorkflowStore";
import { sanitizeBoardMetaForModeStorage } from "@domain/presets/neckFilterModes";
import type { BoardMeta, StringMeta } from "@domain/meta/meta";

export type TuningSystemsMap = Readonly<Record<string, { divisions: number }>>;

export type TuningIOInput = {
  systemId: string;
  strings: number;
  TUNINGS: TuningSystemsMap;
};

export type SaveCustomTuningOptions = { replaceName?: string | null };

type ToastError = { message?: string } | null | undefined;

export type TuningIO = ReturnType<typeof useTuningIO>;

const parsePack = (pack: unknown) => markGermanPack(parseTuningPack(pack));

export function useTuningIO({ systemId, strings, TUNINGS }: TuningIOInput) {
  const customTunings = useInstrumentWorkflowStore(selectWorkflowCustomTunings);
  const { updateCustomTunings } = useInstrumentWorkflowStore(
    useShallow(selectInstrumentWorkflowActions),
  );
  const upgradeRef = useRef(false);

  useEffect(() => {
    if (upgradeRef.current) return;

    if (!Array.isArray(customTunings) || !customTunings.length) {
      upgradeRef.current = true;
      return;
    }

    let changed = false;
    const upgraded = customTunings.map((pack) => {
      const upgradedPack = upgradeLegacyPack(pack);
      const withId = ensurePackHasId(upgradedPack);
      if (withId !== pack) {
        changed = true;
      }
      return withId;
    });

    upgradeRef.current = true;
    if (changed) {
      updateCustomTunings(() => upgraded);
    }
  }, [customTunings, updateCustomTunings]);

  const latestCustomTuningsRef = useLatest(customTunings);

  const getExistingCustomTunings = useCallback(() => {
    const existing = latestCustomTuningsRef.current;
    return Array.isArray(existing) ? existing : [];
  }, [latestCustomTuningsRef]);

  const getCurrentTuningPack = useCallback(
    (
      tuning: string[],
      stringMeta: StringMeta[] | null = null,
      boardMeta: BoardMeta | null = null,
    ): CustomTuningPack => {
      const sys = TUNINGS[systemId];
      const cleanStringMeta = Array.isArray(stringMeta) ? stringMeta : null;
      const cleanBoardMeta =
        boardMeta && typeof boardMeta === "object" && !Array.isArray(boardMeta)
          ? sanitizeBoardMetaForModeStorage(boardMeta)
          : null;

      const pack = buildTuningPack({
        systemDivisions: sys.divisions,
        systemId,
        stringsCount: strings,
        tuning,
        stringMeta: cleanStringMeta ?? undefined,
      });

      const meta = { ...pack.meta };
      if (cleanStringMeta && cleanStringMeta.length) {
        meta.stringMeta = cleanStringMeta;
      }
      if (cleanBoardMeta && Object.keys(cleanBoardMeta).length) {
        meta.board = { ...cleanBoardMeta };
      }

      const hasMeta = Object.keys(meta).length > 0;

      return {
        ...pack,
        ...(hasMeta ? { meta } : { meta: undefined }),
      };
    },
    [systemId, strings, TUNINGS],
  );

  const getAllCustomTunings = getExistingCustomTunings;

  const saveCustomTuning = useCallback(
    (
      pack: unknown,
      options: SaveCustomTuningOptions = {},
    ): CustomTuningPack => {
      const parsed = ensurePackHasId(parsePack(pack));

      const desiredName = normalizePackName(parsed?.name);
      const replaceName = normalizePackName(options?.replaceName);

      const existing = getExistingCustomTunings().map(ensurePackHasId);
      const takenNames = getTakenNames(existing, { exclude: replaceName });

      const finalName = ensureUniqueName(desiredName, takenNames);
      const nextPack = ensurePackHasId({ ...parsed, name: finalName });

      const filtered = existing.filter((item) => {
        const itemName = normalizePackName(item?.name);
        if (replaceName && itemName === replaceName) return false;
        return itemName !== finalName;
      });

      const nextTunings = [...filtered, nextPack];
      updateCustomTunings(() => nextTunings);

      return nextPack;
    },
    [getExistingCustomTunings, updateCustomTunings],
  );

  const deleteCustomTuning = useCallback(
    (identifier: unknown): void => {
      if (!identifier) return;
      const existing = getExistingCustomTunings();
      const filtered = removePackByIdentifier(
        existing,
        identifier,
      ) as CustomTuningPack[];
      updateCustomTunings(() => filtered);
    },
    [getExistingCustomTunings, updateCustomTunings],
  );

  const onImportTunings = useCallback(
    (packsRaw: unknown, filenames: readonly unknown[] = []): void => {
      const sanitizedInput = Array.isArray(packsRaw)
        ? packsRaw.map(stripVersionField)
        : packsRaw;

      const res = v.safeParse(TuningPackArraySchema, sanitizedInput);
      if (!res.success) {
        const msg =
          res.issues?.map((i) => i.message).join("\n") ||
          i18n.t("packs.invalidPack");
        throw new Error(msg);
      }

      const parsed = res.output.map((pack) => parsePack(pack));

      const existing = getExistingCustomTunings();
      const takenNames = getTakenNames(existing);
      const takenIds = getTakenIds(existing);

      const newTunings = parsed.map((p, i) => {
        const fallbackName = i18n.t("packs.importedName", {
          ordinal: i18n.t("common.ordinal", { count: i + 1, ordinal: true }),
        });
        const candidate =
          (typeof p.name === "string" ? p.name : "") ||
          (typeof filenames[i] === "string" ? filenames[i] : "") ||
          fallbackName;
        const label = candidate.trim() || fallbackName;
        const uniqueName = ensureUniqueName(label, takenNames);
        const { system, ...rest } = p;
        const cleanSystem = { edo: system.edo };
        const withId = ensurePackHasId({
          ...rest,
          system: cleanSystem,
          name: uniqueName,
        });
        return ensureUniquePackId(withId, takenIds);
      });

      const nextTunings = [...existing, ...newTunings];
      updateCustomTunings(() => nextTunings);
    },
    [getExistingCustomTunings, updateCustomTunings],
  );

  const importFromJson = useCallback(
    async (json: unknown, filenames: readonly unknown[] = []) => {
      return withToastPromise(
        () => onImportTunings(json, filenames),
        {
          loading: i18n.t("packs.importLoading"),
          success: i18n.t("packs.importSuccess"),
          error: (e: ToastError) => e?.message || i18n.t("packs.importError"),
        },
        "import-tunings",
      );
    },
    [onImportTunings],
  );

  const exportCurrent = useCallback(
    (
      tuning: string[],
      stringMeta?: StringMeta[] | null,
      boardMeta?: BoardMeta | null,
    ) => {
      return withToastPromise(
        () => {
          const pack = getCurrentTuningPack(tuning, stringMeta, boardMeta);
          if (!pack) throw new Error(i18n.t("packs.nothingToExport"));
          downloadJsonFile(pack, "current-tuning.json");
        },
        {
          loading: i18n.t("packs.exportCurrentLoading"),
          success: i18n.t("packs.exportCurrentSuccess"),
          error: (e: ToastError) => e?.message || i18n.t("packs.exportError"),
        },
        "export-current-tuning",
      );
    },
    [getCurrentTuningPack],
  );

  const exportAll = useCallback(() => {
    return withToastPromise(
      () => {
        const packs = getAllCustomTunings() || [];
        if (!packs.length) throw new Error(i18n.t("packs.noCustomToExport"));
        downloadJsonFile(packs, "custom-tunings.json");
      },
      {
        loading: i18n.t("packs.exportAllLoading"),
        success: i18n.t("packs.exportAllSuccess"),
        error: (e: ToastError) => e?.message || i18n.t("packs.exportError"),
      },
      "export-all-tunings",
    );
  }, [getAllCustomTunings]);

  return {
    getCurrentTuningPack,
    getAllCustomTunings,
    saveCustomTuning,
    deleteCustomTuning,
    onImportTunings,
    customTunings: customTunings || [],
    importFromJson,
    exportCurrent,
    exportAll,
  };
}
