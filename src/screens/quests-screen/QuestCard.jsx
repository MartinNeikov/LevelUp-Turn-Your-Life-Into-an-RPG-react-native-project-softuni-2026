import { Pressable, StyleSheet, Text, View } from "react-native";

import { theme } from "../../theme/theme";

function formatCompletionDate(completedAt) {
  if (!completedAt) return "";

  const date = new Date(completedAt);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Sofia",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default function QuestCard({
  quest,
  showCompletion,
  onPress,
}) {
  const completionDate = formatCompletionDate(quest.completed_at);

  const questType =
    quest.source === "personal" ? "Personal" : "Daily";

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.body}>
        <Text style={styles.title}>{quest.title}</Text>

        {quest.attribute && (
          <Text style={styles.attribute}>{quest.attribute}</Text>
        )}

        {showCompletion && (
          <>
            <Text style={styles.completed}>✓ Completed</Text>

            <Text style={styles.details}>
              {questType}
              {completionDate ? ` · ${completionDate}` : ""}
            </Text>
          </>
        )}
      </View>

      {quest.xp != null && (
        <Text style={styles.xp}>+{quest.xp} XP</Text>
      )}

      <Text style={styles.chevron} accessible={false}>
        ›
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    backgroundColor: theme.colors.surface,
  },
  body: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  title: {
    color: theme.colors.textBright,
    fontSize: theme.fontSize.body,
    fontWeight: "700",
  },
  attribute: {
    color: theme.colors.badgeText,
    fontSize: 13,
  },
  completed: {
    color: theme.colors.success,
    fontSize: theme.fontSize.caption,
    fontWeight: "600",
  },
  details: {
    color: theme.colors.textMuted,
    fontSize: theme.fontSize.caption,
  },
  xp: {
    color: theme.colors.xp,
    fontSize: 13,
    fontWeight: "700",
  },
  chevron: {
    color: theme.colors.textSecondary,
    fontSize: theme.fontSize.heading,
  },
  pressed: {
    opacity: 0.8,
  },
});