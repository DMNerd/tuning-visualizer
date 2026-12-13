import { useCallback, useRef, type ChangeEvent } from "react";
import { toast } from "react-hot-toast";
import {
  getImportPipelineErrorMessage,
  IMPORT_PIPELINE_ERROR_CODES,
  runImportFilePipeline,
} from "@features/export/model/importPipeline";

export type ImportFromJson = NonNullable<
  Parameters<typeof runImportFilePipeline>[0]["importFromJson"]
>;

// Hidden file input + trigger for importing tuning JSON files.
export function useTuningFileImport(importFromJson?: ImportFromJson) {
  const inputRef = useRef<HTMLInputElement>(null);

  const triggerImport = useCallback(() => inputRef.current?.click(), []);

  const onChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const input = event.currentTarget;
      const result = await runImportFilePipeline({
        file: input.files?.[0],
        importFromJson,
      });

      if (!result.ok) {
        // IMPORT_FAILED already showed its own toast
        if (result.error.code !== IMPORT_PIPELINE_ERROR_CODES.IMPORT_FAILED) {
          toast.error(getImportPipelineErrorMessage(result.error), {
            id: "import-tunings",
          });
        }
        if (result.error.cause) console.error(result.error.cause);
      }

      input.value = "";
      return result;
    },
    [importFromJson],
  );

  const inputProps = {
    ref: inputRef,
    type: "file",
    accept: "application/json,.json",
    hidden: true,
    onChange: (event: ChangeEvent<HTMLInputElement>) => void onChange(event),
  } as const;

  return { triggerImport, inputProps };
}
