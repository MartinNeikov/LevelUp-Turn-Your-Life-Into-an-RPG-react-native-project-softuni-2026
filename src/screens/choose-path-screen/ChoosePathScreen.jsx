import { useRef, useState } from "react";
import { Alert, StyleSheet, Text } from "react-native";

import { saveFocusAttributes } from "../../api/auth/saveFocusAttributes";
import { useAuth } from "../../contexts/AuthContext";

import AppButton from "../../components/app-button/AppButton";
import AttributeCard from "../../components/attribute-card/AttributeCard";
import AuthLayout from "../../layouts/auth-layout/AuthLayout";

import { commonStyles } from "../../theme/commonStyles";
import { theme } from "../../theme/theme";

const ATTRIBUTES = [
  {
    name: "Strength",
    description: "Fitness, sports, and movement",
  },
  {
    name: "Intelligence",
    description: "Learning, reading, and new skills",
  },
  {
    name: "Discipline",
    description: "Habits, consistency, and productivity",
  },
  {
    name: "Endurance",
    description: "Stamina, walking, and sustained activity",
  },
  {
    name: "Charisma",
    description: "Communication and social skills",
  },
  {
    name: "Creativity",
    description: "Art, imagination, and creative projects",
  },
];

export default function ChoosePathScreen() {
  const { selectedAttributes: storedAttributes } = useAuth();

  const [selectedAttributes, setSelectedAttributes] = useState(() =>
    [...new Set(storedAttributes)].filter((name) =>
      ATTRIBUTES.some((attribute) => attribute.name === name),
    ).slice(0, 3),
  );

  const [isSaving, setIsSaving] = useState(false);
  const saving = useRef(false);

  const selectedCount = selectedAttributes.length;
  const canContinue = selectedCount >= 2 && selectedCount <= 3;

  function handleAttributeChange(name, isSelected) {
    if (saving.current) return;

    setSelectedAttributes((current) => {
      if (!isSelected) {
        return current.filter((attribute) => attribute !== name);
      }

      if (current.includes(name) || current.length >= 3) {
        return current;
      }

      return [...current, name];
    });
  }

  async function continueHandler() {
    if (!canContinue || saving.current) return;

    saving.current = true;
    setIsSaving(true);

    try {
      const { error } = await saveFocusAttributes(selectedAttributes);

      if (error) throw error;

      // Supabase изпраща USER_UPDATED.
      // AuthContext обновява сесията и навигаторът показва Home.
    } catch (error) {
      Alert.alert(
        "Could not save your choices",
        error.message || "Please try again.",
      );
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  }

  return (
    <AuthLayout>
      <Text style={commonStyles.formTitle}>Choose Your Path</Text>

      <Text style={commonStyles.formSubtitle}>
        Choose 2 or 3 attributes to focus on. All six attributes will grow
        throughout your journey.
      </Text>

      <Text style={styles.counter}>Selected: {selectedCount}/3</Text>

      {ATTRIBUTES.map((attribute) => {
        const isSelected = selectedAttributes.includes(attribute.name);

        return (
          <AttributeCard
            key={attribute.name}
            title={attribute.name}
            description={attribute.description}
            value={isSelected}
            onValueChange={(value) =>
              handleAttributeChange(attribute.name, value)
            }
            disabled={
              isSaving || (selectedCount >= 3 && !isSelected)
            }
          />
        );
      })}

      <AppButton
        title={isSaving ? "Saving..." : "Continue"}
        disabled={!canContinue || isSaving}
        onPress={continueHandler}
      />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  counter: {
    color: theme.colors.primary,
    fontSize: theme.fontSize.body,
    textAlign: "center",
    marginBottom: theme.spacing.lg,
  },
});