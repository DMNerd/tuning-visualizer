import { createContext, useContext } from "react";

export const ModalCloseContext = createContext<() => void>(() => {});

// Closes the surrounding modal, going through its unsaved-changes check.
export function useModalClose() {
  return useContext(ModalCloseContext);
}
