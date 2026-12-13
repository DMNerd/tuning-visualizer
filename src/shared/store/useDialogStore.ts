import { create } from "zustand";

// App-level modals that can be opened from anywhere (top bar, hotkeys,
// panels). Feature modals with their own state keep it in their stores.
export type AppDialogId = "share" | "hotkeys";

export interface DialogState {
  openDialog: AppDialogId | null;
  showDialog: (id: AppDialogId) => void;
  closeDialog: () => void;
}

export const useDialogStore = create<DialogState>()((set) => ({
  openDialog: null,
  showDialog: (id) => set({ openDialog: id }),
  closeDialog: () => set({ openDialog: null }),
}));
