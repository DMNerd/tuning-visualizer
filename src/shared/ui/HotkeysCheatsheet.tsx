import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  CHEATSHEET_GROUPS,
  primaryAlt,
  type CheatsheetGroupId,
  type CheatsheetRow,
} from "@shared/hooks/hotkeyCheatsheet";
import { useDialogStore } from "@shared/store/useDialogStore";
import ModalFrame from "@shared/ui/ModalFrame";

const GROUP_TITLE_KEYS: Record<CheatsheetGroupId, string> = {
  general: "hotkeys.groupGeneral",
  practice: "hotkeys.groupPractice",
  display: "hotkeys.groupDisplay",
  chordInstrument: "hotkeys.groupChordInstrument",
};

const KEY_GLYPHS: Record<string, string> = {
  ArrowUp: "↑",
  ArrowDown: "↓",
  Cmd: "⌘",
  "-": "−",
};

const isApple =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/.test(navigator.platform);

const glyph = (part: string) =>
  KEY_GLYPHS[part] ?? (part.length === 1 ? part.toUpperCase() : part);

const altText = (combos: readonly (readonly string[])[]) =>
  combos.map((parts) => parts.map(glyph).join("+")).join(" / ");

// One binding as key caps; the other bindings go in the tooltip.
function Keys({ row }: { row: CheatsheetRow }) {
  const { t } = useTranslation();
  const primary = primaryAlt(row, isApple);
  const others = row.alts
    .filter((combos) => combos !== primary)
    .map(altText)
    .join(", ");
  const alsoText = others ? t("hotkeys.alsoKeys", { keys: others }) : "";
  return (
    <span
      className="flex shrink-0 items-center gap-1"
      title={alsoText || undefined}
    >
      {primary.flat().map((part, index) => (
        <kbd
          // oxlint-disable-next-line react/no-array-index-key -- parts can repeat
          key={index}
          className="box-border inline-grid h-6 min-w-6 place-items-center rounded-[6px] border border-b-2 border-input-line bg-raised px-1.5 font-mono text-[11.5px] leading-none font-bold text-fg"
        >
          {glyph(part)}
        </kbd>
      ))}
      {alsoText ? <span className="sr-only">{alsoText}</span> : null}
    </span>
  );
}

export default function HotkeysCheatsheet() {
  const { t } = useTranslation();
  const isOpen = useDialogStore((state) => state.openDialog === "hotkeys");
  const closeDialog = useDialogStore((state) => state.closeDialog);
  const [query, setQuery] = useState("");

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return CHEATSHEET_GROUPS;
    return CHEATSHEET_GROUPS.map((group) => ({
      ...group,
      rows: group.rows.filter((row) =>
        [t(row.descKey), ...row.alts.flat(2)].some((text) =>
          text.toLowerCase().includes(needle),
        ),
      ),
    })).filter((group) => group.rows.length > 0);
  }, [query, t]);

  // In the title row from phone width up, on its own row below that.
  const filterInput = (className: string) => (
    <label
      className={`${className} items-center rounded-control border border-input-line bg-bg px-2.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus`}
    >
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t("hotkeys.filterPlaceholder")}
        aria-label={t("hotkeys.filter")}
        aria-controls="hotkeys-groups"
        autoComplete="off"
        data-autofocus=""
        className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 font-[inherit] text-[13px] text-fg outline-none"
      />
    </label>
  );

  return (
    <ModalFrame
      isOpen={isOpen}
      onClose={() => {
        setQuery("");
        closeDialog();
      }}
      size="panel"
      title={t("hotkeys.dialog")}
      headerActions={filterInput("hidden h-11 w-[200px] phone:flex tablet:h-9")}
      toolbar={filterInput("flex h-11 w-full phone:hidden")}
      bodyClassName="pt-4! pb-5!"
    >
      <div id="hotkeys-groups" aria-live="polite">
        {groups.length === 0 ? (
          <p className="m-0 text-control text-muted">{t("common.noMatches")}</p>
        ) : (
          <div className="grid gap-x-7 gap-y-[18px] tablet:grid-cols-2">
            {groups.map((group) => (
              <section
                key={group.id}
                aria-labelledby={`hotkeys-${group.id}`}
                className="flex flex-col gap-1.5"
              >
                <h3
                  id={`hotkeys-${group.id}`}
                  className="m-0 text-[11px] leading-[normal] font-semibold tracking-[0.08em] text-accent-text uppercase"
                >
                  {t(GROUP_TITLE_KEYS[group.id])}
                </h3>
                <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                  {group.rows.map((row) => (
                    <li
                      key={row.descKey}
                      className="flex min-h-[30px] items-center justify-between gap-2.5 text-[13px]"
                    >
                      <span className="block min-w-0 flex-1 first-letter:uppercase">
                        {t(row.descKey)}
                      </span>
                      <Keys row={row} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </ModalFrame>
  );
}
