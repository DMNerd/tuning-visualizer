import { toast } from "react-hot-toast";
import i18n from "@shared/i18n";
import { FOCUS_RING } from "@shared/ui/buttonStyles";

const UNDO_DURATION_MS = 7000;

// Success toast with an Undo button, for reversible actions that used to
// ask for confirmation first.
export function showUndoToast(
  message: string,
  onUndo: () => void,
  id?: string,
) {
  return toast.success(
    (current) => (
      <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span>{message}</span>
        <button
          type="button"
          className={`-my-2 ml-2 inline-flex h-11 cursor-pointer items-center rounded-[6px] border-0 bg-transparent px-2 font-[inherit] text-[12px] font-semibold text-note-text hover:bg-fg/8 tablet:my-0 tablet:h-7 ${FOCUS_RING}`}
          onClick={() => {
            toast.dismiss(current.id);
            onUndo();
          }}
        >
          {i18n.t("common.undo")}
        </button>
      </span>
    ),
    { id, duration: UNDO_DURATION_MS },
  );
}
