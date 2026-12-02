import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AppButton from "../../components/app-button/AppButton";
import QuestProgress from "../../components/quest-progress/QuestProgress";

import QuestDetailsCard from "./QuestDetailsCard";
import useQuestDetails from "./useQuestDetails";

import { commonStyles } from "../../theme/commonStyles";
import { theme } from "../../theme/theme";

export default function QuestDetailsScreen({ route, navigation }) {
  const questId = route.params?.questId;
  const questDate = route.params?.questDate;

  const {
    quest,
    isLoading,
    errorMessage,
    isTrackedQuest,
    startedAt,
    completedAt,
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
  } = useQuestDetails(questId, questDate);

  const showProgress =
    Boolean(quest) &&
    isTrackedQuest &&
    Boolean(startedAt) &&
    !completedAt;

  function handleEditQuest() {
    if (!canManage || pendingAction) return;

    navigation.navigate("CreateQuest", {
      quest: {
        id: quest.id,
        title: quest.title,
        description: quest.description,
        attribute: quest.attribute,
        target_type: quest.target_type,
        target_value: quest.target_value,
      },
    });
  }

  function confirmDeleteQuest() {
    if (!canManage || pendingAction) return;

    Alert.alert(
      "Delete quest?",
      "This will permanently delete this quest.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const deleted = await handleDeleteQuest();

            if (deleted && navigation.isFocused()) {
              navigation.goBack();
            }
          },
        },
      ],
    );
  }

  async function retrySaving() {
    try {
      await handleSaveProgress();
    } catch (error) {
      Alert.alert(
        "Could not save progress",
        error.message || "Please try again.",
      );
    }
  }

  return (
    <SafeAreaView style={commonStyles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.backButtonPressed,
          ]}
        >
          <Text style={styles.backText}>← Back</Text>
        </Pressable>

        {isLoading ? (
          <Text style={styles.message}>Loading quest...</Text>
        ) : quest ? (
          <>
            <QuestDetailsCard
              quest={quest}
              completedAt={completedAt}
              canManage={canManage}
              canStart={canStart}
              canComplete={canComplete}
              pendingAction={pendingAction}
              onStart={handleStartQuest}
              onComplete={handleCompleteQuest}
              onEdit={handleEditQuest}
              onDelete={confirmDeleteQuest}
            />

            {showProgress && (
              <View style={styles.progressSection}>
                <QuestProgress
                  progressValue={currentProgress}
                  targetValue={quest.target_value}
                  targetType={quest.target_type}
                  isChecking={isCheckingTracking}
                  isMoving={isMoving}
                  errorMessage={trackingError}
                />

                <Text style={styles.hint}>
                  Tracking continues across screens while the app is
                  open in the foreground.
                </Text>

                {trackingError !== "" && (
                  <AppButton
                    title="Retry saving"
                    variant="secondary"
                    onPress={retrySaving}
                  />
                )}
              </View>
            )}
          </>
        ) : (
          <Text style={styles.message}>
            {errorMessage || "Quest not found."}
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.xl,
    gap: theme.spacing.md,
  },
  backButton: {
    alignSelf: "flex-start",
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
  },
  backButtonPressed: {
    opacity: 0.7,
  },
  backText: {
    color: theme.colors.primary,
    fontSize: theme.fontSize.body,
    fontWeight: "600",
  },
  progressSection: {
    gap: theme.spacing.md,
  },
  message: {
    color: theme.colors.text,
    fontSize: theme.fontSize.body,
  },
  hint: {
    color: theme.colors.textMuted,
    fontSize: theme.fontSize.small,
    lineHeight: 20,
  },
});