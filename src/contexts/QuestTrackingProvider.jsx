import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";

import { useAuth } from "./AuthContext";
import { QuestTrackingContext } from "./QuestTrackingContext";

import usePedometer from "../hooks/usePedometer";
import useWalkingTracker from "../hooks/useWalkingTracker";

import {
  getActiveTrackedQuests,
  getSofiaDate,
  getTrackingKey,
} from "../services/questTrackingService";
import { saveStepProgress } from "../services/stepQuestService";
import { saveWalkingProgress } from "../services/walkingQuestService";

export default function QuestTrackingProvider({ children }) {
  const { user } = useAuth();

  return (
    <PlayerQuestTracking key={user?.id ?? "guest"} userId={user?.id}>
      {children}
    </PlayerQuestTracking>
  );
}

function PlayerQuestTracking({ userId, children }) {
  const [quests, setQuests] = useState([]);
  const [loadError, setLoadError] = useState("");

  const entries = useRef(new Map());
  const pendingSaves = useRef(new Map());
  const mounted = useRef(false);
  const loadVersion = useRef(0);

  const previousCounters = useRef({
    steps: 0,
    distance: 0,
    duration: 0,
  });

  const needsSteps = quests.some(
    (quest) =>
      quest.targetType === "steps" &&
      quest.progress < quest.targetValue,
  );

  const needsGps = quests.some(
    (quest) =>
      quest.targetType !== "steps" &&
      quest.progress < quest.targetValue,
  );

  const pedometer = usePedometer(Boolean(userId) && needsSteps);
  const walking = useWalkingTracker(Boolean(userId) && needsGps);

  const publish = useCallback(() => {
    if (mounted.current) {
      setQuests(
        Array.from(entries.current.values()).map((entry) => ({
          ...entry,
        })),
      );
    }
  }, []);

  const refreshQuests = useCallback(async () => {
    if (!userId || !mounted.current) return;

    const version = ++loadVersion.current;

    try {
      const loaded = await getActiveTrackedQuests();

      if (!mounted.current || version !== loadVersion.current) {
        return;
      }

      const nextEntries = new Map();

      for (const quest of loaded) {
        const previous = entries.current.get(quest.key);

        nextEntries.set(quest.key, {
          ...quest,
          progress: Math.min(
            quest.targetValue,
            Math.max(
              quest.savedProgress,
              previous?.progress ?? 0,
            ),
          ),
          savedProgress: Math.max(
            quest.savedProgress,
            previous?.savedProgress ?? 0,
          ),
          saveError: previous?.saveError ?? "",
        });
      }

      entries.current = nextEntries;
      setLoadError("");
      publish();
    } catch (error) {
      if (mounted.current && version === loadVersion.current) {
        console.error("Could not load active quests:", error);
        setLoadError(
          "Could not load active quests. Check your connection.",
        );
      }

      throw error;
    }
  }, [userId, publish]);

  const saveEntry = useCallback(
    (key) => {
      const existingTask = pendingSaves.current.get(key);

      if (existingTask) return existingTask;

      const entry = entries.current.get(key);

      if (!entry || entry.progress <= entry.savedProgress) {
        return Promise.resolve(entry?.savedProgress ?? 0);
      }

      if (entry.questDate && entry.questDate !== getSofiaDate()) {
        return Promise.resolve(entry.savedProgress);
      }

      const progressToSave = Math.min(
        entry.targetValue,
        Math.floor(entry.progress),
      );

      const task = Promise.resolve()
        .then(async () => {
          const saved =
            entry.targetType === "steps"
              ? await saveStepProgress(
                  entry.questId,
                  progressToSave,
                  entry.questDate,
                )
              : await saveWalkingProgress(
                  entry.questId,
                  progressToSave,
                  entry.questDate,
                );

          const value = Number(saved);

          if (!Number.isSafeInteger(value) || value < 0) {
            throw new Error("Invalid saved quest progress.");
          }

          if (mounted.current) {
            const current = entries.current.get(key);

            if (current) {
              current.savedProgress = Math.max(
                current.savedProgress,
                value,
              );
              current.progress = Math.max(
                current.progress,
                current.savedProgress,
              );
              current.saveError = "";
              publish();
            }
          }

          return value;
        })
        .catch((error) => {
          if (mounted.current) {
            const current = entries.current.get(key);

            if (current) {
              current.saveError =
                "Could not save progress. Check your connection.";
              publish();
            }
          }

          throw error;
        })
        .finally(() => {
          if (pendingSaves.current.get(key) === task) {
            pendingSaves.current.delete(key);
          }
        });

      pendingSaves.current.set(key, task);

      return task;
    },
    [publish],
  );

  const saveAllProgress = useCallback(() => {
    return Promise.allSettled(
      Array.from(entries.current.keys()).map(saveEntry),
    );
  }, [saveEntry]);

  const saveQuestProgress = useCallback(
    async (questId, questDate = null) => {
      const key = getTrackingKey(questId, questDate);

      const pending = pendingSaves.current.get(key);

      if (pending) {
        await pending;
      }

      return saveEntry(key);
    },
    [saveEntry],
  );

  const removeQuest = useCallback(
    (questId, questDate = null) => {
      loadVersion.current += 1;
      entries.current.delete(getTrackingKey(questId, questDate));
      publish();
    },
    [publish],
  );

  useEffect(() => {
    mounted.current = true;

    if (userId) {
      refreshQuests().catch(() => {});
    }

    return () => {
      mounted.current = false;
      loadVersion.current += 1;
    };
  }, [userId, refreshQuests]);

  useEffect(() => {
    const counters = {
      steps: pedometer.steps,
      distance: walking.distanceMeters,
      duration: walking.movingSeconds,
    };

    const deltas = {};

    for (const type of ["steps", "distance", "duration"]) {
      deltas[type] = Math.max(
        0,
        counters[type] - previousCounters.current[type],
      );
    }

    previousCounters.current = counters;

    if (AppState.currentState !== "active") return;

    const today = getSofiaDate();
    let changed = false;
    const reachedTargets = [];

    for (const entry of entries.current.values()) {
      if (entry.questDate && entry.questDate !== today) {
        continue;
      }

      const delta = deltas[entry.targetType] ?? 0;

      if (delta <= 0 || entry.progress >= entry.targetValue) {
        continue;
      }

      entry.progress = Math.min(
        entry.targetValue,
        entry.progress + delta,
      );

      changed = true;

      if (entry.progress >= entry.targetValue) {
        reachedTargets.push(entry.key);
      }
    }

    if (changed) {
      publish();
    }

    for (const key of reachedTargets) {
      saveEntry(key).catch(() => {});
    }
  }, [
    pedometer.steps,
    walking.distanceMeters,
    walking.movingSeconds,
    publish,
    saveEntry,
  ]);

  useEffect(() => {
    if (!userId) return;

    const saveInterval = setInterval(() => {
      if (AppState.currentState === "active") {
        saveAllProgress();
      }
    }, 5000);

    const refreshInterval = setInterval(() => {
      if (AppState.currentState === "active") {
        refreshQuests().catch(() => {});
      }
    }, 30000);

    const subscription = AppState.addEventListener(
      "change",
      (state) => {
        if (state === "active") {
          refreshQuests().catch(() => {});
        } else {
          saveAllProgress();
        }
      },
    );

    return () => {
      clearInterval(saveInterval);
      clearInterval(refreshInterval);
      subscription.remove();
    };
  }, [userId, refreshQuests, saveAllProgress]);

  return (
    <QuestTrackingContext.Provider
      value={{
        quests,
        loadError,
        refreshQuests,
        saveQuestProgress,
        removeQuest,
        stepError: pedometer.errorMessage,
        gpsError: walking.errorMessage,
        isCheckingSteps: pedometer.isChecking,
        isCheckingGps: walking.isChecking,
        isMoving: walking.isMoving,
      }}
    >
      {children}
    </QuestTrackingContext.Provider>
  );
}