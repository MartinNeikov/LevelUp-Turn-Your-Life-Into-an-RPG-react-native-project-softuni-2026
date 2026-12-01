import { createContext, useContext } from "react";

export const QuestTrackingContext = createContext(null);

export function useQuestTracking() {
  const context = useContext(QuestTrackingContext);

  if (!context) {
    throw new Error(
      "useQuestTracking must be used inside QuestTrackingProvider.",
    );
  }

  return context;
}