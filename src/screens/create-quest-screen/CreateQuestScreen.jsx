import { useRef, useState } from "react";
import { Picker } from "@react-native-picker/picker";
import { Alert, StyleSheet, Text, View } from "react-native";

import AppButton from "../../components/app-button/AppButton";
import AppInput from "../../components/app-input/AppInput";
import AuthLayout from "../../layouts/auth-layout/AuthLayout";

import {
  createPersonalQuest,
  updatePersonalQuest,
} from "../../services/questService";

import { commonStyles } from "../../theme/commonStyles";
import { theme } from "../../theme/theme";

const ATTRIBUTES = [
  "Strength",
  "Intelligence",
  "Discipline",
  "Endurance",
  "Charisma",
  "Creativity",
];

const TRACKED_TYPES = ["steps", "distance", "duration"];

const TARGET_FIELDS = {
  steps: {
    label: "Step goal",
    placeholder: "For example, 500",
    hint: "Steps count while this quest screen is open.",
  },
  distance: {
    label: "Distance goal (meters)",
    placeholder: "For example, 1000",
    hint: "1000 meters = 1 kilometer. GPS tracks your walking distance.",
  },
  duration: {
    label: "Walking time (seconds)",
    placeholder: "For example, 600",
    hint: "600 seconds = 10 minutes. Only detected walking time counts.",
  },
};

export default function CreateQuestScreen({ navigation, route }) {
  const quest = route.params?.quest;
  const isEditing = Boolean(quest?.id);

  const initialType =
    quest?.attribute === "Endurance" &&
    TRACKED_TYPES.includes(quest?.target_type)
      ? quest.target_type
      : "manual";

  const [title, setTitle] = useState(quest?.title ?? "");
  const [description, setDescription] = useState(quest?.description ?? "");
  const [attribute, setAttribute] = useState(quest?.attribute ?? "");
  const [questType, setQuestType] = useState(initialType);

  const [targetInput, setTargetInput] = useState(
    initialType !== "manual" ? String(quest.target_value) : "",
  );

  const [isSaving, setIsSaving] = useState(false);
  const saving = useRef(false);

  const isEndurance = attribute === "Endurance";
  const isTrackedQuest =
    isEndurance && TRACKED_TYPES.includes(questType);

  const targetField = isTrackedQuest
    ? TARGET_FIELDS[questType]
    : null;

  const trimmedTarget = targetInput.trim();
  const targetNumber = Number(trimmedTarget);

  const hasValidTarget =
    /^\d+$/.test(trimmedTarget) &&
    Number.isSafeInteger(targetNumber) &&
    targetNumber > 0 &&
    targetNumber <= 2147483647;

  const showTargetError =
    isTrackedQuest && trimmedTarget !== "" && !hasValidTarget;

  const canSave = Boolean(
    title.trim() &&
    description.trim() &&
    ATTRIBUTES.includes(attribute) &&
    (!isTrackedQuest || hasValidTarget),
  );

  function handleAttributeChange(value) {
    setAttribute(value);

    if (value !== "Endurance") {
      setQuestType("manual");
      setTargetInput("");
    }
  }

  function handleQuestTypeChange(value) {
    setQuestType(value);
    setTargetInput("");
  }

  async function handleSave() {
    if (!canSave || saving.current) return;

    saving.current = true;
    setIsSaving(true);

    try {
      const values = {
        title,
        description,
        attribute,
        targetType: isTrackedQuest ? questType : null,
        targetValue: isTrackedQuest ? targetNumber : null,
      };

      if (isEditing) {
        await updatePersonalQuest(quest.id, values);
      } else {
        await createPersonalQuest(values);
      }

      if (navigation.isFocused()) {
        navigation.goBack();
      }
    } catch (error) {
      if (navigation.isFocused()) {
        Alert.alert(
          "Could not save quest",
          error.message || "Please try again.",
        );
      }
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  }

  return (
    <AuthLayout>
      <Text style={[commonStyles.formTitle, styles.title]}>
        {isEditing ? "Edit Quest" : "Create Quest"}
      </Text>

      <AppInput
        label="Title"
        placeholder="Enter a quest title"
        value={title}
        onChangeText={setTitle}
        editable={!isSaving}
      />

      <AppInput
        label="Description"
        placeholder="What will you do?"
        value={description}
        onChangeText={setDescription}
        editable={!isSaving}
        multiline
      />

      <Text style={styles.label}>Attribute</Text>

      <View style={styles.pickerContainer}>
        <Picker
          accessibilityLabel="Attribute"
          selectedValue={attribute}
          onValueChange={handleAttributeChange}
          enabled={!isSaving}
          style={styles.picker}
          dropdownIconColor={theme.colors.primary}
        >
          <Picker.Item label="Choose an attribute" value="" />

          {ATTRIBUTES.map((name) => (
            <Picker.Item key={name} label={name} value={name} />
          ))}
        </Picker>
      </View>

      {isEndurance && (
        <>
          <Text style={styles.label}>Quest type</Text>

          <View style={styles.pickerContainer}>
            <Picker
              accessibilityLabel="Quest type"
              selectedValue={questType}
              onValueChange={handleQuestTypeChange}
              enabled={!isSaving}
              style={styles.picker}
              dropdownIconColor={theme.colors.primary}
            >
              <Picker.Item label="Manual" value="manual" />
              <Picker.Item label="Steps" value="steps" />
              <Picker.Item label="Walking distance" value="distance" />
              <Picker.Item label="Walking time" value="duration" />
            </Picker>
          </View>
        </>
      )}

      {targetField ? (
        <>
          <AppInput
            label={targetField.label}
            placeholder={targetField.placeholder}
            value={targetInput}
            onChangeText={setTargetInput}
            keyboardType="number-pad"
            editable={!isSaving}
            maxLength={10}
          />

          <Text style={styles.hint}>{targetField.hint}</Text>

          <Text style={styles.hint}>
            Keep the app open in the foreground while walking. You can switch between screens.
          </Text>

          {showTargetError && (
            <Text style={styles.error}>
              Enter a positive whole number up to 2147483647.
            </Text>
          )}
        </>
      ) : (
        <Text style={styles.hint}>
          Mark the quest as completed after finishing your task.
        </Text>
      )}

      <Text style={styles.reward}>Reward: 10 XP</Text>

      <AppButton
        title={
          isSaving
            ? "Saving..."
            : isEditing
              ? "Save Changes"
              : "Save Quest"
        }
        onPress={handleSave}
        disabled={!canSave || isSaving}
      />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  title: {
    marginBottom: theme.spacing.xl,
  },
  label: {
    color: theme.colors.text,
    fontSize: theme.fontSize.body,
    marginBottom: theme.spacing.sm,
  },
  pickerContainer: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    marginBottom: theme.spacing.lg,
  },
  picker: {
    color: theme.colors.text,
  },
  hint: {
    color: theme.colors.textMuted,
    fontSize: theme.fontSize.small,
    lineHeight: 20,
    marginBottom: theme.spacing.md,
  },
  error: {
    color: theme.colors.error,
    fontSize: theme.fontSize.small,
    marginBottom: theme.spacing.md,
  },
  reward: {
    color: theme.colors.xp,
    fontSize: theme.fontSize.body,
    fontWeight: "700",
    marginVertical: theme.spacing.lg,
  },
});