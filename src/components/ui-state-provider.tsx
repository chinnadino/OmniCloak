
"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type UIStateContextType = {
  toolName: string | null;
  setToolName: (name: string | null) => void;
  toolIcon: ReactNode | null;
  setToolIcon: (icon: ReactNode | null) => void;
  isLoggingOut: boolean;
  handleLogout: () => void;
};

const UIStateContext = createContext<UIStateContextType | undefined>(undefined);

export const UIStateProvider = ({ children }: { children: ReactNode }) => {
  const [toolName, setToolName] = useState<string | null>("OmniCloak");
  const [toolIcon, setToolIcon] = useState<ReactNode | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = () => {
    setIsLoggingOut(true);
  };

  return (
    <UIStateContext.Provider value={{ toolName, setToolName, toolIcon, setToolIcon, isLoggingOut, handleLogout }}>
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
