import { create } from "zustand";

// Lets the transport bar open the routine builder owned by the Practice panel.
export interface RoutineBuilderState {
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

export const useRoutineBuilderStore = create<RoutineBuilderState>()((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
}));
