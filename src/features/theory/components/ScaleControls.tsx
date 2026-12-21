import { useId, useMemo } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { memoWithKeys } from "@shared/lib/memo";
import ScalePicker from "@features/theory/components/ScalePicker";
import {
  selectFavoriteKeys,
  useFavoritesStore,
} from "@shared/store/useFavoritesStore";
import { InspectorField } from "@shared/ui/Inspector";
import { inspectorChipClass } from "@shared/ui/inspectorStyles";
import { FOCUS_RING } from "@shared/ui/buttonStyles";
import { scaleOptionKey } from "@features/theory/model/scaleOptionKey";
import type { ScaleDef } from "@domain/theory/scales";
import type { NoteAccidental } from "@features/theory/hooks/useSystemNoteNames";

export type ScaleControlsState = {
  root: string;
  scale: string;
  accidental?: NoteAccidental;
};

export type ScaleControlsActions = {
  setRoot: (root: string) => void;
  setScale: (scale: string) => void;
  setAccidental?: (accidental: NoteAccidental) => void;
};

export type ScaleControlsMeta = {
  sysNames: string[];
  scaleOptions: ScaleDef[];
  divisions?: number;
};

export type ScaleControlsProps = {
  state: ScaleControlsState;
  actions: ScaleControlsActions;
  meta: ScaleControlsMeta;
};

// Same order as the "A" hotkey.
const ACCIDENTAL_CYCLE: readonly NoteAccidental[] = ["sharp", "flat", "both"];
const ACCIDENTAL_LABEL_KEYS = {
  sharp: "display.accidentalSharp",
  flat: "display.accidentalFlat",
  both: "display.accidentalBoth",
} as const satisfies Record<NoteAccidental, string>;

function AccidentalToggle({
  accidental,
  onChange,
}: {
  accidental: NoteAccidental;
  onChange: (accidental: NoteAccidental) => void;
}) {
  const { t } = useTranslation();
  const next =
    ACCIDENTAL_CYCLE[
      (ACCIDENTAL_CYCLE.indexOf(accidental) + 1) % ACCIDENTAL_CYCLE.length
    ];
  const on = (mode: NoteAccidental) =>
    accidental === mode || accidental === "both"
      ? "font-semibold text-fg"
      : undefined;
  return (
    <button
      type="button"
      className={clsx(
        "-my-2 inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-[6px] border-0 bg-transparent px-1.5 font-[inherit] text-[11px] text-muted hover:text-fg tablet:min-h-8",
        FOCUS_RING,
      )}
      aria-label={t("theory.accidentalToggle", {
        current: t(ACCIDENTAL_LABEL_KEYS[accidental]),
      })}
      title={t("theory.accidentalToggleTitle")}
      onClick={() => onChange(next)}
    >
      <span className={clsx("text-[15px]", on("sharp"))}>{"♯"}</span>
      <span aria-hidden="true">{"/"}</span>
      <span className={clsx("text-[15px]", on("flat"))}>{"♭"}</span>
    </button>
  );
}

function ScaleControls({ state, actions, meta }: ScaleControlsProps) {
  const { t } = useTranslation();
  const { root, scale, accidental = "sharp" } = state;
  const { setRoot, setScale, setAccidental } = actions;
  const { sysNames, scaleOptions, divisions = 12 } = meta;

  const favoriteKeys = useFavoritesStore(selectFavoriteKeys("scale"));
  const favoriteScales = useMemo(() => {
    const byKey = new Map(
      scaleOptions.map((option) => [scaleOptionKey(option), option]),
    );
    return favoriteKeys.flatMap((key) => {
      const option = byKey.get(key);
      return option ? [option] : [];
    });
  }, [favoriteKeys, scaleOptions]);

  const rootLabelId = useId();
  const scaleInputId = useId();
  const scaleLabelId = useId();
  const isMicro = divisions !== 12;

  return (
    <>
      <InspectorField
        label={t("theory.root")}
        labelId={rootLabelId}
        aside={
          setAccidental ? (
            <AccidentalToggle
              accidental={accidental}
              onChange={setAccidental}
            />
          ) : null
        }
      >
        <div
          role="group"
          aria-labelledby={rootLabelId}
          className="grid grid-cols-6 gap-1"
        >
          {sysNames.map((name) => {
            const on = name === root;
            return (
              <button
                key={name}
                type="button"
                aria-pressed={on}
                onClick={() => setRoot(name)}
                className={clsx(
                  "h-11 min-w-0 cursor-pointer truncate rounded-[6px] px-0.5 font-mono text-[11.5px] font-semibold tablet:h-9 tablet:rounded-[7px] tablet:text-[12.5px]",
                  FOCUS_RING,
                  on
                    ? "border-0 bg-root text-on-root"
                    : "border border-control-line bg-bg text-fg hover:border-input-line",
                )}
              >
                {name}
              </button>
            );
          })}
        </div>
      </InspectorField>

      <InspectorField
        label={t("theory.scale")}
        htmlFor={scaleInputId}
        labelId={scaleLabelId}
      >
        <ScalePicker
          id={scaleInputId}
          aria-labelledby={scaleLabelId}
          scale={scale}
          setScale={setScale}
          scaleOptions={scaleOptions}
        />
        <div className="flex flex-wrap gap-1.5">
          <span className="self-center text-[11px] text-faint">
            {t("theory.favoritesCaption")}
          </span>
          {favoriteScales.length > 0 ? (
            favoriteScales.map((option) => {
              const on = option.label === scale;
              return (
                <button
                  key={scaleOptionKey(option)}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setScale(option.label)}
                  className={clsx(
                    inspectorChipClass,
                    on && "border-accent-tint-line bg-accent-tint",
                    isMicro ? "text-note-micro-text" : on && "text-note-text",
                  )}
                >
                  {option.label}
                </button>
              );
            })
          ) : (
            <span className="self-center text-[11px] text-faint">
              {t("theory.favoritesEmpty")}
            </span>
          )}
        </div>
      </InspectorField>
    </>
  );
}

// React Profiler note: props are already top-level fields, so key-based
// identity checks are cheaper and clearer than deep structural `dequal`.
const ScaleControlsMemo = memoWithKeys(ScaleControls, [
  "state",
  "actions",
  "meta",
]);

export default ScaleControlsMemo;
