import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Key,
  type ReactNode,
  type Ref,
  type SyntheticEvent,
} from "react";
import {
  useVirtualizer,
  type VirtualItem,
  type Virtualizer,
} from "@tanstack/react-virtual";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { FiChevronDown, FiStar } from "react-icons/fi";
import { isHotkey } from "is-hotkey";
import FloatingListbox from "@shared/ui/FloatingListbox";
import useCombobox, {
  type CloseListOptions,
  type ComboboxListProps,
  type ComboboxOptionProps,
  type OptionPropsConfig,
} from "@shared/hooks/useCombobox";
import useFilteredOptions, {
  type FilterTerms,
} from "@shared/hooks/useFilteredOptions";
import useVirtualListSizing from "@shared/hooks/useVirtualListSizing";
import { FAVORITE_OPTION_HOTKEY } from "@shared/hooks/hotkeysTable";
import { liftFavorites } from "@shared/lib/favorites";
import {
  selectFavoriteKeys,
  selectToggleFavorite,
  restoreFavorite,
  useFavoritesStore,
  type FavoriteScope,
} from "@shared/store/useFavoritesStore";
import { showUndoToast } from "@shared/ui/undoToast";
import { inspectorControlClass } from "@shared/ui/inspectorStyles";

const DEFAULT_VIRTUALIZATION_THRESHOLD = 100;

export interface ComboboxSelectMeta {
  label: string;
  key: unknown;
}

export interface ComboboxOptionRenderState {
  isActive: boolean;
  isSelected: boolean;
  index: number;
  inFavorites: boolean;
}

export interface RenderOptionItemConfig<T> {
  key?: Key;
  className?: string;
  content?: ReactNode;
  optionProps?: Omit<OptionPropsConfig<T>, "option">;
}

export type RenderOptionItem<T> = (
  option: T,
  index: number,
  config?: RenderOptionItemConfig<T>,
) => ReactNode;

export interface ComboboxVirtualization {
  enabled: boolean;
  threshold: number;
  shouldVirtualize: boolean;
  viewportHeight: number;
  rowVirtualizer: Virtualizer<HTMLElement, Element>;
  listRef: (node: HTMLElement | null) => void;
  getVirtualItems: () => VirtualItem[];
  paddingTop: number;
  paddingBottom: number;
}

export interface ComboboxListRenderProps<T> {
  options: readonly T[];
  favoriteCount: number;
  activeIndex: number;
  getOptionProps: (
    index: number,
    config?: OptionPropsConfig<T>,
  ) => ComboboxOptionProps;
  getOptionId: (index: number) => string;
  listId: string;
  listProps: ComboboxListProps;
  normalizedQuery: string;
  commitSelection: (option: T | null | undefined) => void;
  closeList: (options?: CloseListOptions) => void;
  renderOptionItem: RenderOptionItem<T>;
  virtualization: ComboboxVirtualization;
}

export interface BaseComboboxProps<T> {
  id?: string;
  value?: unknown;
  onSelect?: (option: T, meta: ComboboxSelectMeta) => void;
  options?: readonly T[];
  getOptionKey?: (option: T) => unknown;
  getOptionLabel?: (option: T) => string;
  getFilterTerms?: (option: T) => FilterTerms;
  renderOption?: (option: T, state: ComboboxOptionRenderState) => ReactNode;
  renderList?: (props: ComboboxListRenderProps<T>) => ReactNode;
  placeholder?: string;
  "aria-labelledby"?: string;
  className?: string;
  listClassName?: string;
  optionClassName?: string;
  emptyText?: ReactNode;
  virtualizationThreshold?: number;
  enableVirtualization?: boolean;
  orderFilteredOptions?: (options: readonly T[]) => readonly T[];
  favoritesScope?: FavoriteScope;
  canFavorite?: (option: T) => boolean;
}

function readOptionField(option: unknown, field: "value" | "label"): unknown {
  if (option == null) return undefined;
  return (option as Record<string, unknown>)[field];
}

function defaultGetOptionKey(option: unknown): unknown {
  return (
    readOptionField(option, "value") ??
    readOptionField(option, "label") ??
    option
  );
}

function defaultGetOptionLabel(option: unknown): string {
  const label = readOptionField(option, "label");
  // oxlint-disable-next-line typescript/no-base-to-string -- fallback label for callers without getOptionLabel
  return label != null ? String(label) : String(option ?? "");
}

function assignRef<V>(ref: Ref<V> | undefined, value: V) {
  if (!ref) return;
  if (typeof ref === "function") {
    ref(value);
    return;
  }
  ref.current = value;
}

// Matches the browser's own "bookmark this page" shortcut.
const isFavoriteHotkey = isHotkey(FAVORITE_OPTION_HOTKEY.combo);

const preventFocusSteal = (event: SyntheticEvent) => {
  event.preventDefault();
  event.stopPropagation();
};

// Fills the scrolled-past (or not-yet-rendered) height of a virtualized list.
export function VirtualSpacer({ height }: { height: number }) {
  if (!(height > 0)) return null;
  return (
    <li role="presentation" aria-hidden="true" style={{ height, padding: 0 }} />
  );
}

export default function BaseCombobox<T>({
  id,
  value,
  onSelect,
  options = [],
  getOptionKey = defaultGetOptionKey,
  getOptionLabel = defaultGetOptionLabel,
  getFilterTerms,
  renderOption,
  renderList,
  placeholder = "",
  "aria-labelledby": ariaLabelledby,
  className,
  listClassName,
  optionClassName,
  emptyText,
  virtualizationThreshold = DEFAULT_VIRTUALIZATION_THRESHOLD,
  enableVirtualization = true,
  orderFilteredOptions,
  // Store scope for starred options; enables the star toggle and lifts
  // favourites to the top of the unfiltered list.
  favoritesScope,
  canFavorite,
}: BaseComboboxProps<T>) {
  const { t } = useTranslation();
  const favoriteKeys = useFavoritesStore(
    selectFavoriteKeys(favoritesScope ?? ""),
  );
  const toggleFavorite = useFavoritesStore(selectToggleFavorite);
  const favoriteKeySet = useMemo(
    () => new Set<unknown>(favoriteKeys),
    [favoriteKeys],
  );
  const [favoriteAnnouncement, setFavoriteAnnouncement] = useState("");
  const selectedOption = useMemo(() => {
    if (value == null) return null;
    return (
      options.find((opt) => {
        const k = getOptionKey(opt);
        return k === value || getOptionLabel(opt) === value;
      }) ?? null
    );
  }, [options, value, getOptionKey, getOptionLabel]);

  const selectedKey = useMemo(() => {
    if (selectedOption) {
      return getOptionKey(selectedOption);
    }

    return value ?? null;
  }, [selectedOption, getOptionKey, value]);

  const selectedLabel = selectedOption
    ? getOptionLabel(selectedOption)
    : value
      ? // oxlint-disable-next-line typescript/no-base-to-string -- value is a primitive option key
        String(value)
      : "";

  const previousSelectionRef = useRef({
    key: selectedKey ?? null,
    label: selectedLabel,
  });

  const listElementRef = useRef<HTMLElement | null>(null);
  const [debouncedInputValue, setDebouncedInputValue] = useState("");

  const {
    rootRef,
    rootProps,
    inputId,
    listId,
    inputValue,
    setInputValue,
    isOpen,
    isFiltering,
    activeIndex,
    getInputProps,
    getOptionId,
    getOptionProps,
    commitSelection: commitComboboxSelection,
    closeList,
    setOptions,
    listProps,
  } = useCombobox<T>({
    id,
    selectedKey,
    getOptionKey: (opt) => getOptionKey(opt),
    selectedText: selectedLabel,
    initialInputValue: selectedLabel,
  });

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedInputValue(inputValue);
    }, 75);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [inputValue]);

  const { filteredOptions: matchedOptions, normalizedQuery } =
    useFilteredOptions<T>({
      options,
      inputValue: debouncedInputValue,
      isFiltering,
      getFilterTerms,
    });
  // Lets grouped lists restore group order after fuzzy search re-sorts
  // matches, so keyboard navigation follows the rendered order.
  const orderedOptions = useMemo(
    () =>
      typeof orderFilteredOptions === "function"
        ? orderFilteredOptions(matchedOptions)
        : matchedOptions,
    [orderFilteredOptions, matchedOptions],
  );

  // Order by the favourites as they were when the list opened, so starring
  // a row doesn't move it out from under the pointer.
  const [openFavoriteKeySet, setOpenFavoriteKeySet] =
    useState<Set<unknown> | null>(null);
  if (isOpen && openFavoriteKeySet === null) {
    setOpenFavoriteKeySet(favoriteKeySet);
  } else if (!isOpen && openFavoriteKeySet !== null) {
    setOpenFavoriteKeySet(null);
  }
  const orderingFavoriteKeySet = openFavoriteKeySet ?? favoriteKeySet;

  // Search results keep relevance order; favourites only lead the full list.
  const { options: filteredOptions, favoriteCount } = useMemo(
    () =>
      favoritesScope && !normalizedQuery
        ? liftFavorites(
            orderedOptions,
            (option) =>
              (canFavorite?.(option) ?? true) &&
              orderingFavoriteKeySet.has(getOptionKey(option)),
          )
        : { options: orderedOptions, favoriteCount: 0 },
    [
      favoritesScope,
      normalizedQuery,
      orderedOptions,
      orderingFavoriteKeySet,
      getOptionKey,
      canFavorite,
    ],
  );

  const isFavoritable = useCallback(
    (option: T) => Boolean(favoritesScope) && (canFavorite?.(option) ?? true),
    [favoritesScope, canFavorite],
  );

  // Shared by the star button and the keyboard shortcut; the live region
  // announces it since focus stays on the input.
  const toggleOptionFavorite = useCallback(
    (option: T) => {
      if (!isFavoritable(option)) return;
      const key = getOptionKey(option);
      const name = getOptionLabel(option);
      if (favoritesScope && typeof key === "string") {
        const before =
          useFavoritesStore.getState().favorites[favoritesScope] ?? [];
        toggleFavorite(favoritesScope, key);
        if (before.includes(key)) {
          const after = useFavoritesStore.getState().favorites[favoritesScope];
          showUndoToast(
            t("common.favoriteRemoved", { name }),
            () => restoreFavorite(favoritesScope, key, before, after),
            `favorite-${favoritesScope}`,
          );
        }
      }
      setFavoriteAnnouncement(
        t(
          favoriteKeySet.has(key)
            ? "common.favoriteRemoved"
            : "common.favoriteAdded",
          { name },
        ),
      );
    },
    [
      isFavoritable,
      getOptionKey,
      getOptionLabel,
      toggleFavorite,
      favoritesScope,
      favoriteKeySet,
      t,
    ],
  );

  useEffect(() => {
    setOptions(filteredOptions);
  }, [filteredOptions, setOptions]);

  const {
    listViewportWidth,
    listViewportHeight,
    handleListMeasure,
    estimateOptionHeight,
  } = useVirtualListSizing({
    options: filteredOptions,
    getOptionKey,
    getOptionLabel,
  });

  useEffect(() => {
    const nextSelection = {
      key: selectedKey ?? null,
      label: selectedLabel,
    };

    const previousSelection = previousSelectionRef.current;
    const hasSelectionChanged =
      previousSelection.key !== nextSelection.key ||
      previousSelection.label !== nextSelection.label;

    if (!hasSelectionChanged) {
      return;
    }

    previousSelectionRef.current = nextSelection;

    if (nextSelection.key == null) {
      closeList({ restoreInputValue: "" });
      setInputValue("");
      return;
    }

    setInputValue(nextSelection.label ?? "");
  }, [selectedKey, selectedLabel, closeList, setInputValue]);

  const commitSelection = useCallback(
    (option: T | null | undefined) => {
      if (!option) return;
      const label = getOptionLabel(option);
      onSelect?.(option, { label, key: getOptionKey(option) });
      setInputValue(label);
      commitComboboxSelection({ inputValue: label });
    },
    [
      onSelect,
      getOptionLabel,
      getOptionKey,
      setInputValue,
      commitComboboxSelection,
    ],
  );

  const inputProps = getInputProps({
    onCommit: (option) => {
      if (!option) return;
      commitSelection(option);
    },
    onKeyDown: (event) => {
      if (!favoritesScope || !isFavoriteHotkey(event)) return;
      const option = isOpen ? filteredOptions[activeIndex] : undefined;
      if (!option || !isFavoritable(option)) return;
      event.preventDefault();
      toggleOptionFavorite(option);
    },
  });

  const { className: inputClassName, ...restInputProps } = inputProps;

  const activeOptionId =
    isOpen && activeIndex >= 0 ? getOptionId(activeIndex) : undefined;

  const renderOptionItem = useCallback(
    (option: T, index: number, config: RenderOptionItemConfig<T> = {}) => {
      const optionKey = getOptionKey(option);
      const isSelected = optionKey === selectedKey;
      const isActive = index === activeIndex;
      const isFavorite = favoriteKeySet.has(optionKey);
      const showFavoriteToggle = isFavoritable(option);
      const optionProps = getOptionProps(index, {
        option,
        onSelect: () => commitSelection(option),
        ...config.optionProps,
      });

      return (
        <li
          key={config.key ?? String(optionKey)}
          aria-selected={isSelected}
          {...optionProps}
          className={clsx(
            "tv-combobox__option",
            optionProps.className,
            config.className,
            {
              "is-active": isActive,
              "is-selected": isSelected,
              "has-favorite-toggle": showFavoriteToggle,
            },
          )}
        >
          {config.content ??
            (typeof renderOption === "function"
              ? renderOption(option, {
                  isActive,
                  isSelected,
                  index,
                  inFavorites: index < favoriteCount,
                })
              : getOptionLabel(option))}
          {showFavoriteToggle ? (
            <button
              type="button"
              className={clsx("tv-combobox__favorite", {
                "is-favorite": isFavorite,
              })}
              tabIndex={-1}
              aria-pressed={isFavorite}
              aria-label={t(
                isFavorite ? "common.unfavoriteAria" : "common.favoriteAria",
                { name: getOptionLabel(option) },
              )}
              title={t(isFavorite ? "common.unfavorite" : "common.favorite")}
              onMouseDown={preventFocusSteal}
              onPointerDown={preventFocusSteal}
              onClick={(event) => {
                event.stopPropagation();
                toggleOptionFavorite(option);
              }}
            >
              <FiStar aria-hidden />
            </button>
          ) : null}
        </li>
      );
    },
    [
      getOptionKey,
      selectedKey,
      activeIndex,
      getOptionProps,
      commitSelection,
      renderOption,
      getOptionLabel,
      favoriteKeySet,
      favoriteCount,
      isFavoritable,
      toggleOptionFavorite,
      t,
    ],
  );

  const setListRef = useCallback(
    (node: HTMLElement | null) => {
      listElementRef.current = node ?? null;
      assignRef(listProps?.ref, node ?? null);
    },
    [listProps],
  );

  const shouldVirtualize =
    enableVirtualization &&
    filteredOptions.length > virtualizationThreshold &&
    listViewportHeight > 0 &&
    listViewportWidth > 0;

  // oxlint-disable-next-line react/incompatible-library -- TanStack Virtual can't be memoized by the React Compiler, which gv doesn't use
  const rowVirtualizer = useVirtualizer<HTMLElement, Element>({
    count: filteredOptions.length,
    getScrollElement: () => listElementRef.current,
    estimateSize: estimateOptionHeight,
    overscan: 6,
    enabled: shouldVirtualize,
  });

  useEffect(() => {
    if (!isOpen || !shouldVirtualize || activeIndex < 0) return;
    rowVirtualizer.scrollToIndex(activeIndex, {
      align: "auto",
    });
  }, [isOpen, shouldVirtualize, activeIndex, rowVirtualizer]);

  const virtualItems = shouldVirtualize ? rowVirtualizer.getVirtualItems() : [];
  const virtualPaddingTop = virtualItems[0]?.start ?? 0;
  const lastVirtualItem = virtualItems[virtualItems.length - 1];
  const virtualPaddingBottom =
    shouldVirtualize && lastVirtualItem
      ? rowVirtualizer.getTotalSize() - lastVirtualItem.end
      : 0;

  const virtualization = useMemo(
    (): ComboboxVirtualization => ({
      enabled: enableVirtualization,
      threshold: virtualizationThreshold,
      shouldVirtualize,
      viewportHeight: listViewportHeight,
      rowVirtualizer,
      listRef: setListRef,
      getVirtualItems: () => rowVirtualizer.getVirtualItems(),
      paddingTop: virtualPaddingTop,
      paddingBottom: virtualPaddingBottom,
    }),
    [
      enableVirtualization,
      virtualizationThreshold,
      shouldVirtualize,
      listViewportHeight,
      rowVirtualizer,
      setListRef,
      virtualPaddingTop,
      virtualPaddingBottom,
    ],
  );

  const mergedListProps = useMemo(
    (): ComboboxListProps => ({
      ...listProps,
      ref: setListRef,
    }),
    [listProps, setListRef],
  );

  return (
    <div
      {...rootProps}
      ref={rootRef}
      className={clsx("relative min-w-0", className)}
    >
      <input
        {...restInputProps}
        id={inputId}
        type="text"
        role="combobox"
        className={clsx(inspectorControlClass, "pr-8", inputClassName)}
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        value={inputValue}
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        aria-activedescendant={activeOptionId}
        aria-haspopup="listbox"
        aria-labelledby={ariaLabelledby}
      />
      <FiChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted"
      />
      {favoritesScope ? (
        <span className="tv-u-visually-hidden" aria-live="polite">
          {favoriteAnnouncement}
        </span>
      ) : null}
      {isOpen && (
        <FloatingListbox
          anchorRef={rootRef}
          isOpen={isOpen}
          onMeasure={handleListMeasure}
        >
          {typeof renderList === "function" ? (
            renderList({
              options: filteredOptions,
              favoriteCount,
              activeIndex,
              getOptionProps,
              getOptionId,
              listId,
              listProps: mergedListProps,
              normalizedQuery,
              commitSelection,
              closeList,
              renderOptionItem,
              virtualization,
            })
          ) : (
            <ul
              {...mergedListProps}
              className={clsx("tv-combobox__list", listClassName)}
              aria-labelledby={ariaLabelledby}
              style={shouldVirtualize ? { gap: 0 } : undefined}
            >
              {filteredOptions.length === 0 ? (
                <li
                  className="tv-combobox__empty"
                  role="presentation"
                  aria-live="polite"
                >
                  {emptyText ?? t("common.noMatches")}
                </li>
              ) : shouldVirtualize ? (
                <>
                  <VirtualSpacer height={virtualPaddingTop} />
                  {virtualItems.map((item) =>
                    renderOptionItem(filteredOptions[item.index], item.index, {
                      className: optionClassName,
                      optionProps: {
                        ref: rowVirtualizer.measureElement,
                        "data-index": item.index,
                      },
                    }),
                  )}
                  <VirtualSpacer height={virtualPaddingBottom} />
                </>
              ) : (
                filteredOptions.map((option, index) => (
                  <Fragment key={String(getOptionKey(option))}>
                    {favoriteCount > 0 && index === 0 ? (
                      <li role="presentation" className="tv-combobox__group">
                        {t("common.favorites")}
                      </li>
                    ) : null}
                    {favoriteCount > 0 && index === favoriteCount ? (
                      <li role="presentation" className="tv-combobox__group">
                        {t("common.all")}
                      </li>
                    ) : null}
                    {renderOptionItem(option, index, {
                      className: optionClassName,
                    })}
                  </Fragment>
                ))
              )}
            </ul>
          )}
        </FloatingListbox>
      )}
    </div>
  );
}
