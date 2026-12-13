import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { FiCheck, FiSearch } from "react-icons/fi";

import { chordLabel, chordTypesFor } from "@domain/theory/chords";
import { presetDisplayName } from "@features/instrument/model/presetBadges";
import ModalFrame from "@shared/ui/ModalFrame";
import {
  TOOL_IDS,
  TOOL_LABEL_KEYS,
  type ToolId,
} from "@app/shell/useShellStore";
import {
  chordTypeAliases,
  createPaletteSearch,
  groupPaletteItems,
  PALETTE_GROUP_KEYS,
  type PaletteItem,
} from "@app/shell/palette/paletteItems";

export interface CommandPaletteProps {
  onClose: () => void;
  scales: readonly { label: string }[];
  currentScale: string;
  onSelectScale: (label: string) => void;
  presetNames: readonly string[];
  customPresetNames: readonly string[];
  currentPreset: string;
  onSelectPreset: (name: string) => void;
  divisions: number;
  chordRoot: string;
  chordType: string;
  showChord: boolean;
  onSelectChordType: (type: string) => void;
  onOpenTool: (tool: ToolId) => void;
}

export default function CommandPalette({
  onClose,
  scales,
  currentScale,
  onSelectScale,
  presetNames,
  customPresetNames,
  currentPreset,
  onSelectPreset,
  divisions,
  chordRoot,
  chordType,
  showChord,
  onSelectChordType,
  onOpenTool,
}: CommandPaletteProps) {
  const { t } = useTranslation();
  const baseId = useId();
  const listboxId = `${baseId}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const items = useMemo((): PaletteItem[] => {
    const scaleGroup = t(PALETTE_GROUP_KEYS.scale);
    const tuningGroup = t(PALETTE_GROUP_KEYS.tuning);
    const chordGroup = t(PALETTE_GROUP_KEYS.chord);
    const toolGroup = t(PALETTE_GROUP_KEYS.tool);
    const customLabel = t("instrument.badgeCustom");
    const customs = new Set(customPresetNames);

    const scaleItems = scales.map(({ label }): PaletteItem => ({
      id: `scale:${label}`,
      kind: "scale",
      label,
      terms: [scaleGroup],
      current: label === currentScale,
      run: () => onSelectScale(label),
    }));
    const tuningItems = presetNames.map((name): PaletteItem => ({
      id: `tuning:${name}`,
      kind: "tuning",
      label: presetDisplayName(t, name),
      detail: customs.has(name) ? customLabel : undefined,
      terms: [tuningGroup, name],
      current: name === currentPreset,
      run: () => onSelectPreset(name),
    }));
    const chordItems = chordTypesFor(divisions).map((type): PaletteItem => {
      const symbol = `${chordRoot}${type === "M" ? "" : type}`;
      return {
        id: `chord:${type}`,
        kind: "chord",
        label: chordLabel(type, divisions),
        detail: symbol,
        terms: [chordGroup, type, ...chordTypeAliases(type)],
        current: showChord && type === chordType,
        run: () => onSelectChordType(type),
      };
    });
    const toolItems = TOOL_IDS.map((tool): PaletteItem => {
      const name = t(TOOL_LABEL_KEYS[tool]);
      return {
        id: `tool:${tool}`,
        kind: "tool",
        label: t("context.openTool", { tool: name }),
        terms: [toolGroup, name],
        current: false,
        run: () => onOpenTool(tool),
      };
    });
    return [...scaleItems, ...tuningItems, ...chordItems, ...toolItems];
  }, [
    t,
    scales,
    currentScale,
    onSelectScale,
    presetNames,
    customPresetNames,
    currentPreset,
    onSelectPreset,
    divisions,
    chordRoot,
    chordType,
    showChord,
    onSelectChordType,
    onOpenTool,
  ]);

  const search = useMemo(() => createPaletteSearch(items), [items]);
  const groups = useMemo(
    () => groupPaletteItems(search(query), query.trim() !== ""),
    [search, query],
  );
  // Keyboard order follows the rendered groups.
  const flat = useMemo(() => groups.flatMap((group) => group.items), [groups]);
  const safeIndex = Math.min(activeIndex, Math.max(flat.length - 1, 0));
  const activeItem = flat[safeIndex];
  const indexOf = useMemo(
    () => new Map(flat.map((item, index) => [item, index])),
    [flat],
  );
  const optionId = (item: PaletteItem) =>
    `${baseId}-opt-${indexOf.get(item) ?? -1}`;

  // ModalFrame focuses its first control once mounted; the search box
  // takes over on the next frame.
  useEffect(() => {
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!activeItem) return;
    document
      .getElementById(`${baseId}-opt-${safeIndex}`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeItem, baseId, safeIndex]);

  const choose = (item: PaletteItem | undefined) => {
    if (!item) return;
    item.run();
    onClose();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const last = flat.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: safeIndex >= last ? 0 : safeIndex + 1,
      ArrowUp: safeIndex <= 0 ? last : safeIndex - 1,
      PageDown: Math.min(safeIndex + 8, last),
      PageUp: Math.max(safeIndex - 8, 0),
    };
    if (event.key in moves && flat.length > 0) {
      event.preventDefault();
      setActiveIndex(moves[event.key]);
    } else if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      choose(activeItem);
    }
  };

  return (
    <ModalFrame
      isOpen
      onClose={onClose}
      size="panel"
      title={t("palette.title")}
      summary={<span className="max-tablet:hidden">{t("palette.hint")}</span>}
      bodyClassName="py-2!"
      toolbar={
        <label className="flex h-11 items-center gap-2 rounded-control border border-line bg-bg px-3 focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-focus">
          <FiSearch className="size-4 shrink-0 text-muted" aria-hidden="true" />
          <span className="sr-only">{t("palette.searchLabel")}</span>
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={
              activeItem ? optionId(activeItem) : undefined
            }
            autoComplete="off"
            spellCheck={false}
            placeholder={t("palette.placeholder")}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={onKeyDown}
            className="min-w-0 flex-1 border-0 bg-transparent p-0 font-sans text-control text-fg outline-none placeholder:text-muted"
          />
        </label>
      }
    >
      <p className="sr-only" role="status" aria-live="polite">
        {t("palette.resultCount", { count: flat.length })}
      </p>
      {flat.length === 0 ? (
        <p className="m-0 px-1 py-6 text-center text-body text-muted">
          {t("palette.noResults", { query: query.trim() })}
        </p>
      ) : null}
      <div
        id={listboxId}
        role="listbox"
        aria-label={t("palette.title")}
        className="flex flex-col gap-3"
      >
        {groups.map((group) => {
          const headingId = `${baseId}-group-${group.kind}`;
          return (
            <div key={group.kind} role="group" aria-labelledby={headingId}>
              <div
                id={headingId}
                role="presentation"
                className="px-2 pb-1 text-xs font-semibold tracking-[0.08em] text-muted uppercase"
              >
                {t(PALETTE_GROUP_KEYS[group.kind])}
              </div>
              {group.items.map((item) => {
                const isActive = item === activeItem;
                return (
                  <div
                    key={item.id}
                    id={optionId(item)}
                    role="option"
                    aria-selected={isActive}
                    aria-current={item.current || undefined}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseMove={() => {
                      if (!isActive) setActiveIndex(indexOf.get(item) ?? 0);
                    }}
                    onClick={() => choose(item)}
                    className={clsx(
                      "flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-2 py-1.5 text-body tablet:min-h-9",
                      isActive
                        ? "bg-selection text-fg"
                        : "text-fg hover:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)]",
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">
                      {item.label}
                    </span>
                    {item.detail ? (
                      <span className="shrink-0 font-mono text-sm text-muted">
                        {item.detail}
                      </span>
                    ) : null}
                    {item.current ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-sm text-muted">
                        <FiCheck className="size-3.5" aria-hidden="true" />
                        {t("palette.current")}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
}
