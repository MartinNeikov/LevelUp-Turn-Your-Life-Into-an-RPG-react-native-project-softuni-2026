import { StyleSheet, Text, View } from "react-native";

import { theme } from "../../theme/theme";

function formatValue(value, targetType) {
  if (targetType === "duration") {
    const minutes = Math.floor(value / 60);
    const seconds = value % 60;

    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  }

  if (targetType === "distance") {
    return value >= 1000
      ? `${(value / 1000).toFixed(2)} km`
      : `${value} m`;
  }

  return `${value} steps`;
}

export default function QuestProgress({
  steps = 0,
  targetSteps = 1,
  progressValue,
  targetValue,
  targetType = "steps",
  isChecking = false,
  isMoving = false,
  errorMessage = "",
}) {
  const currentValue = Math.max(
    0,
    Math.floor(progressValue ?? steps),
  );

  const goal = Math.max(
    1,
    Math.floor(targetValue ?? targetSteps),
  );

  const progress = Math.min(currentValue / goal, 1);
  const percentage = Math.floor(progress * 100);
  const isCompleted = currentValue >= goal;

  const label =
    targetType === "duration"
      ? "Walking time"
      : targetType === "distance"
        ? "Walking distance"
        : "Step progress";

  let message =
  "Keep the app open in the foreground while walking. You can switch between screens.";

  if (isCompleted) {
    message = "Goal reached! Waiting for saved progress before completion.";
  } else if (targetType !== "steps") {
    message = isMoving
      ? "Movement detected. Your progress is being tracked."
      : "Waiting for walking movement and an accurate GPS signal.";
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.percentage}>{percentage}%</Text>
      </View>

      <View
        style={styles.track}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityValue={{
          min: 0,
          max: goal,
          now: Math.min(currentValue, goal),
        }}
      >
        <View
          style={[
            styles.fill,
            { width: `${progress * 100}%` },
            isCompleted && styles.completedFill,
          ]}
        />
      </View>

      <Text style={styles.value}>
        {formatValue(currentValue, targetType)}
        {" / "}
        {formatValue(goal, targetType)}
      </Text>

      {targetType === "duration" && (
        <Text style={styles.message}>
          Time counts only for GPS segments detected as walking.
        </Text>
      )}

      {isChecking && (
        <Text style={styles.message}>
          Checking permissions and tracking...
        </Text>
      )}

      {errorMessage !== "" && (
        <Text style={styles.error}>{errorMessage}</Text>
      )}

      {!isChecking && !errorMessage && (
        <Text style={styles.message}>{message}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: theme.spacing.sm,
  },
  label: {
    flex: 1,
    color: theme.colors.text,
    fontSize: theme.fontSize.body,
    fontWeight: "600",
  },
  percentage: {
    color: theme.colors.primary,
    fontSize: theme.fontSize.body,
    fontWeight: "700",
  },
  track: {
    height: 12,
    backgroundColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.sm,
  },
  completedFill: {
    backgroundColor: theme.colors.success,
  },
  value: {
    color: theme.colors.textBright,
    fontSize: theme.fontSize.subtitle,
    fontWeight: "700",
  },
  message: {
    color: theme.colors.textMuted,
    fontSize: theme.fontSize.small,
    lineHeight: 20,
  },
  error: {
    color: theme.colors.error,
    fontSize: theme.fontSize.small,
    lineHeight: 20,
  },
});