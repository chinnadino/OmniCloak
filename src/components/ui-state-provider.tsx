
"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type UIStateContextType = {
  toolName: string | null;
  setToolName: (name: string | null) => void;
};

const UIStateContext = createContext<UIStateContextType | undefined>(undefined);

export const UIStateProvider = ({ children }: { children: ReactNode }) => {
  const [toolName, setToolName] = useState<string | null>("ImageCloak");

  return (
    <UIStateContext.Provider value={{ toolName, setToolName }}>
      {children}
    </UIStateContext.Provider>
  );
};

export const useUIState = () => {
  const context = useContext(UIStateContext);
  if (context === undefined) {
    throw new Error("useUIState must be used within a UIStateProvider");
  }
  return context;
};
