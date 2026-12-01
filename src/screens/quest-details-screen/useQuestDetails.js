import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { Alert } from "react-native";

import { useQuestTracking } from "../../contexts/QuestTrackingContext";
import { getTrackingKey } from "../../services/questTrackingService";

import {
  completeDailyQuest,
  completePersonalQuest,
  deletePersonalQuest,
  getDailyQuestStatus,
  getQuestById,
  startPersonalQuest,
} from "../../services/questService";

import {
  completeStepQuest,
  startStepQuest,
} from "../../services/stepQuestService";

import {
  completeWalkingQuest,
  startWalkingQuest,
} from "../../services/walkingQuestService";

export default function useQuestDetails(questId, questDate) {
  const {
    quests: trackedQuests,
    refreshQuests,
    saveQuestProgress,
    removeQuest,
    loadError,
    stepError,
    gpsError,
    isCheckingSteps,
    isCheckingGps,
    isMoving,
  } = useQuestTracking();

  const [quest, setQuest] = useState(null);
  const [dailyQuest, setDailyQuest] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingAction, setPendingAction] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");

  const activeAction = useRef(null);
  const requestVersion = useRef(0);
  const isMounted = useRef(false);

  useEffect(() => {
    isMounted.current = true;

    return () => {
      isMounted.current = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      const version = ++requestVersion.current;

      async function loadQuest() {
        setIsLoading(true);
        setErrorMessage("");
        setQuest(null);
        setDailyQuest(null);
        setPendingAction(activeAction.current?.name ?? null);

        try {
          if (activeAction.current) {
            try {
              await activeAction.current.promise;
            } catch {}
          }

          if (version !== requestVersion.current) return;

          const [questData, dailyQuestData] = await Promise.all([
            questId ? getQuestById(questId) : null,
            questId && questDate
              ? getDailyQuestStatus(questId, questDate)
              : null,
          ]);

          if (version !== requestVersion.current) return;

          setQuest(questData);
          setDailyQuest(dailyQuestData);

          refreshQuests().catch(() => {});
        } catch (error) {
          if (version !== requestVersion.current) return;

          console.error("Failed to load quest:", error);
          setErrorMessage("Could not load this quest.");
        } finally {
          if (version === requestVersion.current) {
            setIsLoading(false);
          }
        }
      }

      loadQuest();

      return () => {
        requestVersion.current += 1;
      };
    }, [questId, questDate, refreshQuests]),
  );

  const isPersonal = Boolean(quest?.owner_id);
  const date = isPersonal ? null : questDate;

  const isStepQuest =
    quest?.attribute === "Endurance" &&
    quest?.target_type === "steps";

  const isWalkingQuest =
    quest?.attribute === "Endurance" &&
    (
      quest?.target_type === "distance" ||
      quest?.target_type === "duration"
    );

  const isTrackedQuest = isStepQuest || isWalkingQuest;

  const isManualQuest =
    Boolean(quest) &&
    quest.target_type == null &&
    quest.target_value == null;

  const status = isPersonal ? quest : dailyQuest;
  const startedAt = status?.started_at ?? null;
  const completedAt = status?.completed_at ?? null;

  const trackingKey = getTrackingKey(questId, date);

  const trackingEntry = trackedQuests.find(
    (entry) => entry.key === trackingKey,
  );

  const savedProgress = Math.max(
    Number(status?.progress_value) || 0,
    trackingEntry?.savedProgress ?? 0,
  );

  const currentProgress = Math.max(
    savedProgress,
    trackingEntry?.progress ?? 0,
  );

  const trackingError = [
    loadError,
    isStepQuest ? stepError : gpsError,
    trackingEntry?.saveError,
  ]
    .filter(Boolean)
    .join("\n");

  const isCheckingTracking = isStepQuest
    ? isCheckingSteps
    : isCheckingGps;

  const hasQuestAccess =
    Boolean(quest) && (isPersonal || Boolean(dailyQuest));

  const canManage = isPersonal && !startedAt && !completedAt;

  const canStart =
    hasQuestAccess &&
    !startedAt &&
    !completedAt &&
    (
      (isTrackedQuest && quest.target_value > 0) ||
      (isPersonal && isManualQuest)
    );

  const canComplete =
    hasQuestAccess &&
    !completedAt &&
    (
      (isManualQuest && (isPersonal ? Boolean(startedAt) : true)) ||
      (
        isTrackedQuest &&
        Boolean(startedAt) &&
        quest.target_value > 0 &&
        savedProgress >= quest.target_value
      )
    );

  function updateStatus(changes) {
    if (isPersonal) {
      setQuest((current) =>
        current?.id === questId
          ? { ...current, ...changes }
          : current,
      );
    } else {
      setDailyQuest((current) =>
        current ? { ...current, ...changes } : current,
      );
    }
  }

  async function runAction(name, errorTitle, operation) {
    if (activeAction.current) return false;

    const version = requestVersion.current;

    const action = {
      name,
      promise: Promise.resolve().then(() => operation(version)),
    };

    activeAction.current = action;
    setPendingAction(name);

    try {
      await action.promise;
      return true;
    } catch (error) {
      if (isMounted.current && version === requestVersion.current) {
        Alert.alert(errorTitle, error.message || "Please try again.");
      }

      return false;
    } finally {
      if (activeAction.current === action) {
        activeAction.current = null;

        if (isMounted.current) {
          setPendingAction(null);
        }
      }
    }
  }

  async function handleStartQuest() {
    if (!canStart) return false;

    return runAction("start", "Could not start quest", async (version) => {
      let startTime;

      if (isStepQuest) {
        startTime = await startStepQuest(questId, date);
      } else if (isWalkingQuest) {
        startTime = await startWalkingQuest(questId, date);
      } else {
        startTime = await startPersonalQuest(questId);
      }

      if (isMounted.current && version === requestVersion.current) {
        updateStatus({ started_at: startTime });
      }

      if (isTrackedQuest) {
        await refreshQuests();
      }
    });
  }

  async function handleSaveProgress() {
    if (
      !isTrackedQuest ||
      !hasQuestAccess ||
      !startedAt ||
      completedAt
    ) {
      throw new Error("This quest is not available for tracking.");
    }

    return saveQuestProgress(questId, date);
  }

  async function handleCompleteQuest() {
    if (!canComplete) return false;

    return runAction(
      "complete",
      "Could not complete quest",
      async (version) => {
        let completionTime;

        if (isTrackedQuest) {
          await saveQuestProgress(questId, date);
        }

        if (isStepQuest) {
          completionTime = await completeStepQuest(questId, date);
        } else if (isWalkingQuest) {
          completionTime = await completeWalkingQuest(questId, date);
        } else if (isPersonal) {
          completionTime = await completePersonalQuest(questId);
        } else {
          completionTime = await completeDailyQuest(questId, questDate);
        }

        if (isTrackedQuest) {
          removeQuest(questId, date);
        }

        if (isMounted.current && version === requestVersion.current) {
          updateStatus({ completed_at: completionTime });
        }

        refreshQuests().catch(() => {});
      },
    );
  }

  async function handleDeleteQuest() {
    if (!canManage) return false;

    return runAction("delete", "Could not delete quest", () =>
      deletePersonalQuest(questId),
    );
  }

  return {
    quest,
    isLoading,
    errorMessage,
    isPersonal,
    isStepQuest,
    isWalkingQuest,
    isTrackedQuest,
    startedAt,
    completedAt,
    savedProgress,
    currentProgress,
    trackingError,
    isCheckingTracking,
    isMoving,
    canManage,
    canStart,
    canComplete,
    pendingAction,
    handleStartQuest,
    handleSaveProgress,
    handleCompleteQuest,
    handleDeleteQuest,
  };
}