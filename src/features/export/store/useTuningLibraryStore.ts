import { create } from "zustand";
import type { LibraryTab } from "@features/export/model/tuningLibrary";

// The tab the tuning library opens on; openers set it, the library
// consumes it once on open.
export interface TuningLibraryState {
  initialTab: LibraryTab;
  setInitialTab: (tab: LibraryTab) => void;
}

export const useTuningLibraryStore = create<TuningLibraryState>()((set) => ({
  initialTab: "all",
  setInitialTab: (tab) => set({ initialTab: tab }),
}));
