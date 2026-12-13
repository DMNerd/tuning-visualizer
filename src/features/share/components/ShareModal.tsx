import { toast } from "react-hot-toast";
import { useTranslation } from "react-i18next";

import ModalFrame from "@shared/ui/ModalFrame";
import { buttonClass, FOCUS_RING } from "@shared/ui/buttonStyles";
import { copyTextWithFallback } from "@shared/lib/clipboard";
import { buildShareConfigModalModel } from "@features/share/model/shareConfigModalModel";
import {
  SHARE_INCLUDE_GROUPS,
  type ShareIncludeGroup,
} from "@features/share/model/shareIncludes";
import type { RawShareState } from "@features/share/model/shareState";
import ShareQrCode from "@features/share/components/ShareQrCode";

const CHECK_MARK = "\u2713 ";

const INCLUDE_LABEL_KEYS: Record<ShareIncludeGroup, string> = {
  system: "share.includesSystem",
  instrument: "share.includesInstrument",
  meta: "share.includesMeta",
  custom: "share.includesCustom",
};

export interface ShareImageActions {
  exportPng: () => unknown;
  exportSvg: () => unknown;
  print: () => unknown;
}

export interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  appShareState: RawShareState | null | undefined;
  image?: ShareImageActions | null;
}

// Link (with QR) and image export in one place.
export default function ShareModal({
  isOpen,
  onClose,
  appShareState,
  image,
}: ShareModalProps) {
  const { t } = useTranslation();
  const model = buildShareConfigModalModel({
    isOpen,
    appShareState,
    locationLike: typeof window === "undefined" ? null : window.location,
  });
  if (!model) return null;

  const copyLink = async () => {
    try {
      await copyTextWithFallback(model.canonicalUrl);
      toast.success(t("share.copied"), { id: "quickshare-copy" });
    } catch {
      toast.error(t("share.copyFailed"), { id: "quickshare-copy" });
    }
  };

  const { presentableUrl, canonicalUrl, sizeEvaluation } = model;
  const labelClass =
    "m-0 text-[11px] leading-[normal] font-semibold tracking-[0.08em] text-muted uppercase";
  const hintClass = "m-0 text-[11.5px] leading-[normal] text-muted";

  return (
    <ModalFrame
      isOpen={isOpen}
      onClose={onClose}
      size="panel"
      title={t("share.title")}
      summary={t("share.summary")}
    >
      <div className="flex flex-col gap-[18px]">
        {appShareState ? (
          <>
            <div className="grid gap-4 phone:grid-cols-[minmax(0,1fr)_132px]">
              <div className="flex min-w-0 flex-col gap-2">
                <h3 className={labelClass}>{t("share.includesTitle")}</h3>
                <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[13px]">
                  {SHARE_INCLUDE_GROUPS.map((group) => (
                    <li key={group}>
                      <span aria-hidden="true">{CHECK_MARK}</span>
                      {t(INCLUDE_LABEL_KEYS[group])}
                    </li>
                  ))}
                </ul>
                <p className="m-0 text-[12px] leading-[1.45] text-muted">
                  {t("share.excluded")}
                </p>
              </div>
              <section aria-label={t("share.qrPreviewAria")}>
                {sizeEvaluation.allowQr ? (
                  <div
                    className="box-border size-[132px] rounded-[8px] bg-[white] p-2 [&_svg]:block [&_svg]:size-full"
                    aria-live="polite"
                  >
                    <ShareQrCode value={canonicalUrl} size={116} />
                  </div>
                ) : (
                  <p
                    className="m-0 text-[12px] leading-[1.45] text-danger"
                    role="status"
                  >
                    {t("share.qrTooLong")}
                  </p>
                )}
              </section>
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                readOnly
                value={presentableUrl}
                aria-label={t("share.url")}
                onFocus={(event) => event.currentTarget.select()}
                className={`box-border h-11 min-w-0 flex-1 rounded-[8px] border border-input-line bg-bg px-3 font-mono text-[12px] text-fg-soft tablet:h-10 ${FOCUS_RING}`}
              />
              <button
                type="button"
                className={buttonClass("primary", "shrink-0")}
                onClick={() => void copyLink()}
              >
                {t("share.copy")}
              </button>
            </div>
            <p
              className={`${hintClass} ${sizeEvaluation.warn ? "text-danger" : ""}`}
            >
              {t("share.linkHint")}
              {sizeEvaluation.reasonCode === "warning-threshold"
                ? t("share.longUrl")
                : ""}
              {sizeEvaluation.reasonCode === "qr-hard-limit"
                ? t("share.tooLongForQr")
                : ""}
            </p>
          </>
        ) : null}

        {image ? (
          <>
            {appShareState ? (
              <div className="h-px bg-line-soft" aria-hidden="true" />
            ) : null}
            <section
              aria-labelledby="share-image-title"
              className="flex flex-col gap-2"
            >
              <h3 id="share-image-title" className={labelClass}>
                {t("share.imageTitle")}
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ["share.png", image.exportPng],
                    ["share.svg", image.exportSvg],
                    ["export.print", image.print],
                  ] as const
                ).map(([labelKey, onClick]) => (
                  <button
                    key={labelKey}
                    type="button"
                    className={buttonClass("secondary", "tablet:min-h-11!")}
                    onClick={onClick}
                  >
                    {t(labelKey)}
                  </button>
                ))}
              </div>
              <p className={hintClass}>{t("share.imageHint")}</p>
            </section>
          </>
        ) : null}
      </div>
    </ModalFrame>
  );
}
