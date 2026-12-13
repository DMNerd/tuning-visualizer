import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import { STORAGE_KEYS } from "@shared/lib/storage/storageKeys";
import { createGlobalStorage } from "@shared/lib/storage/scopedStorage";

export const TOOL_IDS = [
  "instrument",
  "scale",
  "chord",
  "practice",
  "display",
  "share",
] as const;

export type ToolId = (typeof TOOL_IDS)[number];

export const TOOL_LABEL_KEYS = {
  instrument: "shell.toolInstrument",
  scale: "shell.toolScale",
  chord: "shell.toolChord",
  practice: "shell.toolPractice",
  display: "shell.toolDisplay",
  share: "shell.toolShare",
} as const satisfies Record<ToolId, string>;

const DEFAULT_TOOL: ToolId = "scale";

const isToolId = (value: unknown): value is ToolId =>
  typeof value === "string" && (TOOL_IDS as readonly string[]).includes(value);

export interface ShellState {
  activeTool: ToolId;
  inspectorOpen: boolean;
  setActiveTool: (tool: ToolId) => void;
  openTool: (tool: ToolId) => void;
  // Phone rail: tapping the open tool again closes the sheet.
  toggleTool: (tool: ToolId) => void;
  setInspectorOpen: (open: boolean) => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  resetShell: () => void;
}

export const useShellStore = create<ShellState>()(
  persist(
    (set) => ({
      activeTool: DEFAULT_TOOL,
      inspectorOpen: false,
      setActiveTool: (tool) => set({ activeTool: tool }),
      openTool: (tool) => set({ activeTool: tool, inspectorOpen: true }),
      toggleTool: (tool) =>
        set((state) =>
          state.activeTool === tool && state.inspectorOpen
            ? { inspectorOpen: false }
            : { activeTool: tool, inspectorOpen: true },
        ),
      setInspectorOpen: (open) => set({ inspectorOpen: open }),
      paletteOpen: false,
      setPaletteOpen: (open) => set({ paletteOpen: open }),
      resetShell: () =>
        set({
          activeTool: DEFAULT_TOOL,
          inspectorOpen: false,
          paletteOpen: false,
        }),
    }),
    {
      name: STORAGE_KEYS.SHELL,
      storage: createJSONStorage(() => createGlobalStorage()),
      partialize: (state) => ({ activeTool: state.activeTool }),
      merge: (persisted, current) => {
        const tool = (persisted as { activeTool?: unknown } | null)?.activeTool;
        return { ...current, activeTool: isToolId(tool) ? tool : DEFAULT_TOOL };
      },
    },
  ),
);
