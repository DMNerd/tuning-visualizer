import { useCallback, useEffect, useId, useMemo, useState } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { FiSearch, FiStar } from "react-icons/fi";
import ModalFrame from "@shared/ui/ModalFrame";
import SegmentedTabs from "@shared/ui/SegmentedTabs";
import { tabId, tabPanelId } from "@shared/ui/tabIds";
import { buttonClass, FOCUS_RING } from "@shared/ui/buttonStyles";
import {
  chipClass,
  overlineClass,
  smallButtonClass,
} from "@shared/ui/fieldStyles";
import { showUndoToast } from "@shared/ui/undoToast";
import useFilteredOptions from "@shared/hooks/useFilteredOptions";
import {
  restoreFavorite,
  selectFavoriteKeys,
  useFavoritesStore,
} from "@shared/store/useFavoritesStore";
import { renderNoteName } from "@domain/theory/notation";
import {
  isBuiltInPreset,
  presetDisplayName,
  type PresetBadge,
} from "@features/instrument/model/presetBadges";
import {
  presetEntryKey,
  type PresetCatalogEntry,
} from "@features/instrument/model/presetCatalog";
import { usePresetCatalogEntries } from "@features/instrument/hooks/usePresetCatalogEntries";
import type { NoteNaming } from "@features/instrument/model/controlModel";
import {
  useTuningFileImport,
  type ImportFromJson,
} from "@features/export/hooks/useTuningFileImport";
import {
  buildLibraryCards,
  stringCountsOf,
  type LibraryCard,
  type LibraryTab,
  type TuningSystems,
} from "@features/export/model/tuningLibrary";
import { useTuningLibraryStore } from "@features/export/store/useTuningLibraryStore";
import type { TuningPack } from "@features/export/model/schema";

const FAVORITE_SCOPE = "preset";
const ALL_COUNTS = 0;
const NO_BADGES: readonly PresetBadge[] = [];

export type TuningLibraryModalProps = {
  isOpen: boolean;
  onClose: () => void;
  presetCatalog: readonly PresetCatalogEntry[];
  customTunings: readonly TuningPack[];
  systems: TuningSystems;
  systemId: string;
  currentStrings: number;
  selectedPreset: string;
  noteNaming: NoteNaming;
  onSelectEntry: (entry: PresetCatalogEntry) => void;
  onCreate: () => void;
  onEdit: (pack: TuningPack) => void;
  onDelete: (pack: TuningPack) => unknown;
  onExportPack: (pack: TuningPack) => unknown;
  onExportAll: () => unknown;
  importFromJson?: ImportFromJson;
};

function useFavoriteToggle() {
  const { t } = useTranslation();
  const favoriteKeys = useFavoritesStore(selectFavoriteKeys(FAVORITE_SCOPE));
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);
  const favoriteSet = useMemo(() => new Set(favoriteKeys), [favoriteKeys]);

  const toggle = useCallback(
    (key: string, name: string) => {
      const before =
        useFavoritesStore.getState().favorites[FAVORITE_SCOPE] ?? [];
      toggleFavorite(FAVORITE_SCOPE, key);
      if (!before.includes(key)) return;
      const after = useFavoritesStore.getState().favorites[FAVORITE_SCOPE];
      showUndoToast(
        t("common.favoriteRemoved", { name }),
        () => restoreFavorite(FAVORITE_SCOPE, key, before, after),
        `favorite-${FAVORITE_SCOPE}`,
      );
    },
    [t, toggleFavorite],
  );

  return { favoriteSet, toggle };
}

type CardProps = {
  card: LibraryCard;
  notes: string[];
  isSelected: boolean;
  isFavorite: boolean;
  badges: readonly PresetBadge[];
  onPick: (entry: PresetCatalogEntry) => void;
  onToggleFavorite: (key: string, name: string) => void;
  onEdit: (pack: TuningPack) => void;
  onExport: (pack: TuningPack) => unknown;
  onRemove: (pack: TuningPack) => unknown;
};

function TuningCard({
  card,
  notes,
  isSelected,
  isFavorite,
  badges,
  onPick,
  onToggleFavorite,
  onEdit,
  onExport,
  onRemove,
}: CardProps) {
  const { t } = useTranslation();
  const name = presetDisplayName(t, card.name);
  const { entry, pack } = card;
  const canFavorite = Boolean(entry) && !isBuiltInPreset(card.name);
  const meta = [
    t("instrument.stringCount", { count: card.strings }),
    pack || entry?.isCustom ? t("library.custom") : null,
    card.isCurrentSystem ? null : card.systemLabel,
    ...badges
      .filter((badge) => badge.key !== "custom")
      .map((badge) =>
        badge.labelOptions
          ? t(badge.labelKey, badge.labelOptions)
          : t(badge.labelKey),
      ),
  ]
    .filter(Boolean)
    .join(" · ");

  const summary = (
    <>
      <span
        className={clsx(
          "flex min-w-0 flex-col gap-[3px]",
          canFavorite && "pr-12 tablet:pr-10",
        )}
      >
        <b className="truncate text-[13.5px] leading-[normal] font-bold text-fg">
          {name}
        </b>
        <span className="text-[11.5px] leading-[normal] text-muted">
          {meta}
        </span>
      </span>
      <span className="flex gap-1" aria-hidden={notes.length === 0}>
        {notes.map((note, index) => (
          <span
            // oxlint-disable-next-line react/no-array-index-key -- strings are identified by position
            key={index}
            className="grid h-[30px] min-w-0 flex-1 place-items-center truncate rounded-[6px] bg-chip px-0.5 font-mono text-[11.5px] font-bold text-fg"
          >
            {note}
          </span>
        ))}
      </span>
    </>
  );

  return (
    <li
      className={clsx(
        "relative flex flex-col gap-3 rounded-card p-3.5",
        isSelected
          ? "border-2 border-root bg-card-selected"
          : "border border-line-soft bg-raised",
      )}
    >
      {entry ? (
        <button
          type="button"
          className={clsx(
            "flex cursor-pointer flex-col gap-3 rounded-control border-0 bg-transparent p-0 text-left font-[inherit] text-fg",
            FOCUS_RING,
          )}
          aria-pressed={isSelected}
          onClick={() => onPick(entry)}
        >
          {summary}
        </button>
      ) : (
        <div className="flex flex-col gap-3">
          {summary}
          <span className="text-[11.5px] text-muted">
            {t("library.otherSystem", { system: card.systemLabel })}
          </span>
        </div>
      )}
      {canFavorite ? (
        <button
          type="button"
          className={clsx(
            "absolute top-1.5 right-1.5 inline-grid size-11 cursor-pointer place-items-center rounded-control border-0 bg-transparent transition-colors hover:bg-fg/8 tablet:top-3.5 tablet:right-3.5 tablet:size-8",
            FOCUS_RING,
            isFavorite ? "text-note-text" : "text-dim hover:text-muted",
          )}
          aria-pressed={isFavorite}
          aria-label={t(
            isFavorite ? "common.unfavoriteAria" : "common.favoriteAria",
            { name },
          )}
          title={t(isFavorite ? "common.unfavorite" : "common.favorite")}
          onClick={() => onToggleFavorite(card.key, name)}
        >
          <FiStar aria-hidden="true" className="size-[15px] fill-current" />
        </button>
      ) : null}
      {pack ? (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            className={smallButtonClass}
            aria-label={t("library.editAria", { name })}
            onClick={() => onEdit(pack)}
          >
            {t("library.edit")}
          </button>
          <button
            type="button"
            className={smallButtonClass}
            aria-label={t("library.exportAria", { name })}
            onClick={() => onExport(pack)}
          >
            {t("library.export")}
          </button>
          <button
            type="button"
            className={clsx(
              smallButtonClass,
              "border-0! text-danger! hover:bg-danger/10!",
            )}
            aria-label={t("library.removeAria", { name })}
            onClick={() => onRemove(pack)}
          >
            {t("library.remove")}
          </button>
        </div>
      ) : null}
    </li>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="grid place-items-center gap-1 rounded-card border border-dashed border-line px-4 py-10 text-center">
      <h3 className="m-0 text-control font-semibold">{title}</h3>
      <p className="m-0 max-w-[36ch] text-body text-muted">{body}</p>
    </div>
  );
}

export default function TuningLibraryModal({
  isOpen,
  onClose,
  presetCatalog,
  customTunings,
  systems,
  systemId,
  currentStrings,
  selectedPreset,
  noteNaming,
  onSelectEntry,
  onCreate,
  onEdit,
  onDelete,
  onExportPack,
  onExportAll,
  importFromJson,
}: TuningLibraryModalProps) {
  const { t } = useTranslation();
  const idBase = useId().replace(/:/g, "");
  const [tab, setTab] = useState<LibraryTab>(
    () => useTuningLibraryStore.getState().initialTab,
  );
  useEffect(() => {
    useTuningLibraryStore.getState().setInitialTab("all");
  }, []);
  const [query, setQuery] = useState("");
  const [countFilter, setCountFilter] = useState(ALL_COUNTS);
  const { favoriteSet, toggle } = useFavoriteToggle();
  const { badgesByKey, getSearchTerms } =
    usePresetCatalogEntries(presetCatalog);
  const { triggerImport, inputProps } = useTuningFileImport(importFromJson);

  // Tunings are stored highest string first; show them low → high so they
  // read like the preset names (e.g. "EADG").
  const renderTuning = useCallback(
    (tuning: readonly string[]) =>
      [...tuning].reverse().map((note) => renderNoteName(note, noteNaming)),
    [noteNaming],
  );

  const cards = useMemo(
    () =>
      buildLibraryCards({
        tab,
        catalog: presetCatalog,
        customTunings,
        favoriteKeys: favoriteSet,
        systems,
        systemId,
        currentStrings,
      }),
    [
      tab,
      presetCatalog,
      customTunings,
      favoriteSet,
      systems,
      systemId,
      currentStrings,
    ],
  );
  const counts = useMemo(() => stringCountsOf(cards), [cards]);
  const activeCount = counts.includes(countFilter) ? countFilter : ALL_COUNTS;

  const getFilterTerms = useCallback(
    (card: LibraryCard) => [
      ...(card.entry
        ? getSearchTerms(card.entry)
        : [
            card.name,
            t("instrument.stringCount", { count: card.strings }),
            card.systemLabel,
          ]),
      renderTuning(card.tuning).join(" "),
    ],
    [getSearchTerms, renderTuning, t],
  );
  const { filteredOptions } = useFilteredOptions({
    options: cards,
    inputValue: query,
    isFiltering: query.trim().length > 0,
    getFilterTerms,
  });
  const visible = useMemo(
    () =>
      activeCount === ALL_COUNTS
        ? filteredOptions
        : filteredOptions.filter((card) => card.strings === activeCount),
    [filteredOptions, activeCount],
  );

  const selectedKey = presetEntryKey(currentStrings, selectedPreset);

  const handlePick = (entry: PresetCatalogEntry) => {
    onSelectEntry(entry);
    onClose();
  };

  const tabs = [
    { value: "all" as const, label: t("common.all") },
    { value: "mine" as const, label: t("library.tabMine") },
    { value: "favorites" as const, label: t("common.favorites") },
  ];

  const empty =
    cards.length === 0
      ? tab === "mine"
        ? {
            title: t("library.emptyMineTitle"),
            body: t("library.emptyMineBody"),
          }
        : tab === "favorites"
          ? {
              title: t("library.emptyFavoritesTitle"),
              body: t("library.emptyFavoritesBody"),
            }
          : { title: t("library.noMatchesTitle"), body: "" }
      : visible.length === 0
        ? {
            title: t("library.noMatchesTitle"),
            body: t("library.noMatchesBody"),
          }
        : null;

  return (
    <ModalFrame
      isOpen={isOpen}
      onClose={onClose}
      size="workspace"
      title={t("library.title")}
      summary={t("library.summary")}
      closeHotkeys={[
        (event) =>
          (event.key === "w" || event.key === "W") &&
          (event.metaKey || event.ctrlKey),
      ]}
      headerTabs={
        <SegmentedTabs
          tabs={tabs}
          value={tab}
          onChange={setTab}
          label={t("library.tabsLabel")}
          idBase={idBase}
          className="tablet:ml-6"
        />
      }
      headerActions={
        <label className="flex h-11 min-w-0 flex-[1_1_14rem] items-center gap-2 rounded-control border border-input-line bg-bg px-3 text-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus tablet:h-[38px] tablet:w-[300px] tablet:flex-none">
          <FiSearch aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="sr-only">{t("library.search")}</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("library.searchPlaceholder")}
            aria-controls={tabPanelId(idBase)}
            autoComplete="off"
            className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 font-[inherit] text-control text-fg outline-none"
          />
        </label>
      }
      bodyClassName="p-0! tablet:grid tablet:grid-cols-[200px_minmax(0,1fr)] tablet:grid-rows-[minmax(0,1fr)] tablet:overflow-hidden"
      footerStart={
        <>
          <button
            type="button"
            className={buttonClass("secondary", "px-3.5!")}
            onClick={triggerImport}
          >
            {t("library.import")}
          </button>
          <input {...inputProps} />
          <button
            type="button"
            className={buttonClass("secondary", "px-3.5!")}
            onClick={() => onExportAll()}
            disabled={customTunings.length === 0}
          >
            {t("library.exportAll")}
          </button>
          <span className="hidden min-w-0 flex-1 text-body text-muted tablet:inline">
            {t("library.hint")}
          </span>
        </>
      }
      footer={
        <button
          type="button"
          className={buttonClass("primary")}
          onClick={onCreate}
        >
          {t("library.newTuning")}
        </button>
      }
    >
      <aside className="flex flex-col gap-[18px] border-b border-line-soft p-4 phone:flex-row phone:gap-6 tablet:flex-col tablet:gap-[18px] tablet:overflow-y-auto tablet:border-r tablet:border-b-0">
        <div className="flex flex-col gap-1.5">
          <span className={overlineClass} id={`${idBase}-counts`}>
            {t("library.strings")}
          </span>
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-labelledby={`${idBase}-counts`}
          >
            {[ALL_COUNTS, ...counts].map((count) => (
              <button
                key={count}
                type="button"
                className={chipClass(activeCount === count)}
                aria-pressed={activeCount === count}
                onClick={() => setCountFilter(count)}
              >
                {count === ALL_COUNTS ? t("common.all") : count}
              </button>
            ))}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5 phone:flex-1 tablet:flex-none">
          <span className={overlineClass}>{t("library.system")}</span>
          <span className="text-control text-fg">
            {systemId}{" "}
            <span className="text-faint">· {t("common.current")}</span>
          </span>
          <p className="m-0 text-body leading-[1.45] text-muted">
            {tab === "mine" ? t("library.mineNote") : t("library.systemNote")}
          </p>
        </div>
      </aside>

      <div
        id={tabPanelId(idBase)}
        role="tabpanel"
        aria-labelledby={tabId(idBase, tab)}
        className="p-4 tablet:overflow-y-auto tablet:px-5"
      >
        {empty ? (
          <EmptyState title={empty.title} body={empty.body} />
        ) : (
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] content-start gap-3 p-0 desk:grid-cols-3">
            {visible.map((card) => (
              <TuningCard
                key={card.key}
                card={card}
                notes={renderTuning(card.tuning)}
                isSelected={card.entry?.key === selectedKey}
                isFavorite={favoriteSet.has(card.key)}
                badges={
                  (card.entry && badgesByKey.get(card.entry.key)) || NO_BADGES
                }
                onPick={handlePick}
                onToggleFavorite={toggle}
                onEdit={onEdit}
                onExport={onExportPack}
                onRemove={onDelete}
              />
            ))}
          </ul>
        )}
      </div>
    </ModalFrame>
  );
}
