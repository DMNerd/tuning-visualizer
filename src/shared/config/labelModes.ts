import type { DisplayPrefs } from "@shared/config/appDefaults";

// Board label modes, in toolbar order.
export const LABEL_MODES = [
  { value: "names", labelKey: "stage.labelNames" },
  { value: "degrees", labelKey: "stage.labelDegrees" },
  { value: "intervals", labelKey: "stage.labelIntervals" },
  { value: "edoSteps", labelKey: "stage.labelSteps" },
  { value: "fret", labelKey: "stage.labelFrets" },
  { value: "off", labelKey: "common.off" },
] as const satisfies readonly {
  value: DisplayPrefs["show"];
  labelKey: string;
}[];
