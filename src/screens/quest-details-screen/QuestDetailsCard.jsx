import { StyleSheet, Text, View } from "react-native";

import AppButton from "../../components/app-button/AppButton";
import { theme } from "../../theme/theme";

function formatTarget(targetType, targetValue) {
  if (targetType === "steps") {
    return `${targetValue} steps`;
  }

  if (targetType === "duration") {
    const minutes = Math.floor(targetValue / 60);
    const seconds = targetValue % 60;

    return `${minutes}:${String(seconds).padStart(2, "0")} walking`;
  }

  if (targetType === "distance") {
    return targetValue >= 1000
      ? `${targetValue / 1000} km`
      : `${targetValue} m`;
  }

  return "";
}

export default function QuestDetailsCard({
  quest,
  completedAt,
  canManage,
  canStart,
  canComplete,
  pendingAction,
  onStart,
  onComplete,
  onEdit,
  onDelete,
}) {
  const target = formatTarget(quest.target_type, quest.target_value);

  const isTrackedQuest =
    quest.attribute === "Endurance" &&
    ["steps", "distance", "duration"].includes(quest.target_type);

  const isCompletedPersonalQuest = Boolean(
    quest.owner_id && completedAt,
  );

  const isBusy = pendingAction !== null;

  const showCompleteButton =
    !completedAt &&
    (
      canComplete ||
      (isTrackedQuest && !canStart)
    );

  let progressHint = "Reach the goal and wait for your progress to save.";

  if (quest.target_type === "steps") {
    progressHint =
      "Reach the step goal and wait for your progress to save.";
  } else if (quest.target_type === "distance") {
    progressHint =
      "Walk the required distance with this screen open. Progress saves automatically.";
  } else if (quest.target_type === "duration") {
    progressHint =
      "Walk with this screen open. Time counts for GPS segments detected as walking.";
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{quest.title}</Text>
      <Text style={styles.description}>{quest.description}</Text>

      {target !== "" && (
        <View style={styles.goalCard}>
          <Text style={styles.goalLabel}>Goal</Text>
          <Text style={styles.goalValue}>{target}</Text>
        </View>
      )}

      <View style={styles.badges}>
        <Text style={styles.badge}>{quest.attribute}</Text>

        {!isCompletedPersonalQuest && (
          <Text style={[styles.badge, styles.xpBadge]}>
            +{quest.xp} XP
          </Text>
        )}
      </View>

      {completedAt && (
        <Text style={styles.completed}>
          {isCompletedPersonalQuest
            ? `Completed · +${quest.xp} XP`
            : "Completed"}
        </Text>
      )}

      {canStart && (
        <AppButton
          title={
            pendingAction === "start" ? "Starting..." : "Start Quest"
          }
          onPress={onStart}
          disabled={isBusy}
        />
      )}

      {canManage && (
        <>
          <AppButton
            title="Edit Quest"
            variant="secondary"
            onPress={onEdit}
            disabled={isBusy}
          />

          <AppButton
            title={
              pendingAction === "delete"
                ? "Deleting..."
                : "Delete Quest"
            }
            variant="secondary"
            onPress={onDelete}
            disabled={isBusy}
          />
        </>
      )}

      {showCompleteButton && (
        <>
          <AppButton
            title={
              pendingAction === "complete"
                ? "Completing..."
                : "Complete Quest"
            }
            onPress={onComplete}
            disabled={isBusy || !canComplete}
          />

          {isTrackedQuest && !canComplete && (
            <Text style={styles.hint}>{progressHint}</Text>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    borderRadius: theme.radius.xl,
    padding: 20,
    gap: theme.spacing.lg,
  },
  title: {
    color: theme.colors.primary,
    fontSize: theme.fontSize.title,
    fontWeight: "bold",
  },
  description: {
    color: theme.colors.text,
    fontSize: theme.fontSize.body,
    lineHeight: 24,
  },
  goalCard: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    padding: theme.spacing.lg,
    gap: theme.spacing.xs,
  },
  goalLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.fontSize.small,
  },
  goalValue: {
    color: theme.colors.textBright,
    fontSize: 28,
    fontWeight: "700",
  },
  badges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
  badge: {
    backgroundColor: theme.colors.badgeBackground,
    color: theme.colors.badgeText,
    borderRadius: theme.radius.lg,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
    fontWeight: "600",
  },
  xpBadge: {
    backgroundColor: theme.colors.xpBadgeBackground,
    color: theme.colors.xp,
  },
  completed: {
    color: theme.colors.success,
    fontSize: theme.fontSize.body,
    fontWeight: "700",
  },
  hint: {
    color: theme.colors.textMuted,
    fontSize: theme.fontSize.small,
    lineHeight: 20,
  },
});