import { Trans, useTranslation } from "react-i18next";
import { SPELLING_MARKER_DISPLAY } from "@domain/theory/notation";
import { sectionLabelClass } from "@shared/ui/buttonStyles";

const EXAMPLE_SNIPPET = JSON.stringify(
  {
    name: "Custom tuning example",
    spelling: "german",
    system: { edo: 12 },
    tuning: {
      strings: [
        { label: "String 1", note: "E" },
        { label: "String 2", note: "Hih" },
        { label: "String 3", midi: 55 },
        { label: "String 4", note: "Aeh" },
      ],
    },
    meta: {
      stringMeta: [{ index: 0, startFret: 2, greyBefore: true }],
      board: { fretStyle: "dotted", notePlacement: "onFret" },
    },
  },
  null,
  2,
);

const CODE = (
  <code className="rounded-[4px] bg-fg/8 px-1 font-mono text-[0.95em]" />
);
// Tags translators may use in the rich-text strings
const RICH = { strong: <strong />, code: CODE };

const listClass = "m-0 grid gap-1 pl-5 text-body leading-normal text-muted";

// Fields the form doesn't cover, for hand-editing the JSON.
export default function PackJsonReference() {
  const { t } = useTranslation();
  const markers = (
    <>
      {SPELLING_MARKER_DISPLAY.map((marker, idx) => (
        <span key={marker}>
          {idx > 0 ? ", " : ""}
          <code className="font-mono">"{marker}"</code>
        </span>
      ))}
    </>
  );

  return (
    <details className="group rounded-card border border-line">
      <summary className="flex min-h-11 cursor-pointer items-center px-3 text-control font-semibold text-fg tablet:min-h-10">
        {t("editor.jsonReference")}
      </summary>
      <div className="grid gap-4 border-t border-line p-3">
        <p className="m-0 text-body leading-normal text-muted">
          <Trans
            i18nKey="editor.ruleSpelling"
            components={{ ...RICH, markers }}
          />
        </p>
        <section className="grid gap-1.5">
          <h3 className={sectionLabelClass}>{t("editor.stringMetaTitle")}</h3>
          <p className="m-0 text-body text-muted">
            <Trans i18nKey="editor.stringMetaIntro" components={RICH} />
          </p>
          <ul className={listClass}>
            <li>
              <Trans i18nKey="editor.stringMetaIndex" components={RICH} />
            </li>
            <li>
              <Trans i18nKey="editor.stringMetaStartFret" components={RICH} />
            </li>
            <li>
              <Trans i18nKey="editor.stringMetaGreyBefore" components={RICH} />
            </li>
          </ul>
        </section>
        <section className="grid gap-1.5">
          <h3 className={sectionLabelClass}>{t("editor.boardMetaTitle")}</h3>
          <p className="m-0 text-body text-muted">
            <Trans i18nKey="editor.boardMetaIntro" components={RICH} />
          </p>
          <ul className={listClass}>
            <li>
              <Trans i18nKey="editor.boardFretStyle" components={RICH} />
            </li>
            <li>
              <Trans i18nKey="editor.boardNotePlacement" components={RICH} />
            </li>
            <li>
              <Trans i18nKey="editor.boardHiddenFrets" components={RICH} />
            </li>
            <li>{t("editor.boardNoPatterns")}</li>
          </ul>
        </section>
        <section className="grid gap-1.5">
          <h3 className={sectionLabelClass}>{t("editor.example")}</h3>
          <pre className="m-0 overflow-x-auto rounded-control bg-board p-3 font-mono text-body leading-relaxed text-fg">
            <code>{EXAMPLE_SNIPPET}</code>
          </pre>
        </section>
      </div>
    </details>
  );
}
