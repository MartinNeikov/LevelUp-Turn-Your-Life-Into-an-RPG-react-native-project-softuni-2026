import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { logout } from "../../api/auth/logout/logout";
import AppButton from "../../components/app-button/AppButton";
import { supabase } from "../../lib/supabase";
import { getPlayerStats } from "../../services/playerProgressService";
import { commonStyles } from "../../theme/commonStyles";
import { theme } from "../../theme/theme";

export default function ProfileScreen({ navigation }) {
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const loggingOut = useRef(false);
  const requestId = useRef(0);

  const loadStats = useCallback(async () => {
    const currentRequest = ++requestId.current;

    setIsLoading(true);
    setErrorMessage("");

    try {
      const data = await getPlayerStats();

      if (currentRequest === requestId.current) {
        setStats(data);
      }
    } catch (error) {
      if (currentRequest === requestId.current) {
        console.error("Failed to load profile:", error);
        setErrorMessage("Could not load your profile. Please try again.");
      }
    } finally {
      if (currentRequest === requestId.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadStats();

      return () => {
        requestId.current += 1;
      };
    }, [loadStats]),
  );

  async function logoutHandler() {
    if (loggingOut.current) return;

    loggingOut.current = true;
    setIsLoggingOut(true);

    try {
      const { error } = await logout();

      if (error) throw error;

      navigation.getParent().reset({
        index: 0,
        routes: [{ name: "Welcome" }],
      });
    } catch (error) {
      Alert.alert(
        "Logout failed",
        error.message || "Please try again.",
      );
    } finally {
      loggingOut.current = false;
      setIsLoggingOut(false);
    }
  }

  const level = Math.floor((stats?.totalXp ?? 0) / 100) + 1;
  const avatarLevel = Math.min(level, 6);

  const { data: avatar } = supabase.storage
    .from("level-avatars")
    .getPublicUrl(`level-${avatarLevel}.png`);

  return (
    <SafeAreaView
      style={commonStyles.screen}
      edges={["top", "left", "right"]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Profile</Text>

        {isLoading ? (
          <Text style={styles.message}>Loading profile...</Text>
        ) : errorMessage ? (
          <View style={styles.errorSection}>
            <Text style={styles.error}>{errorMessage}</Text>

            <AppButton
              title="Try Again"
              variant="secondary"
              onPress={loadStats}
            />
          </View>
        ) : stats ? (
          <>
            <View style={styles.profileCard}>
              <Image
                source={{ uri: avatar.publicUrl }}
                style={styles.avatar}
                resizeMode="contain"
                accessible
                accessibilityLabel={`Adventurer cat, equipment level ${avatarLevel}`}
              />

              <Text style={styles.name}>{stats.displayName}</Text>
              <Text style={styles.email}>{stats.email}</Text>

              <View style={styles.summary}>
                <Text style={styles.level}>Level {level}</Text>
                <Text style={styles.xp}>Total XP: {stats.totalXp}</Text>
              </View>
            </View>

            <View style={styles.attributesCard}>
              <Text style={styles.sectionTitle}>Your Attributes</Text>

              <Text style={styles.description}>
                Earn 1 attribute point for each completed quest.
              </Text>

              {stats.attributes.map((attribute) => (
                <View key={attribute.name} style={styles.attributeRow}>
                  <Text style={styles.attributeName}>
                    {attribute.name}
                  </Text>

                  <Text
                    style={styles.points}
                    accessibilityLabel={`${attribute.points} points`}
                  >
                    {attribute.points}
                  </Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        <View style={styles.actions}>
          <AppButton
            title={isLoggingOut ? "Logging out..." : "Logout"}
            variant="secondary"
            onPress={logoutHandler}
            disabled={isLoggingOut}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.xl,
    gap: theme.spacing.xl,
  },
  title: {
    color: theme.colors.primary,
    fontSize: theme.fontSize.title,
    fontWeight: "bold",
  },
  message: {
    color: theme.colors.text,
    fontSize: theme.fontSize.body,
  },
  errorSection: {
    gap: theme.spacing.lg,
  },
  error: {
    color: theme.colors.error,
    fontSize: theme.fontSize.body,
  },
  profileCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.xl,
    alignItems: "center",
    gap: theme.spacing.sm,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: theme.radius.lg,
    marginBottom: theme.spacing.sm,
  },
  name: {
    color: theme.colors.textBright,
    fontSize: theme.fontSize.heading,
    fontWeight: "700",
    textAlign: "center",
  },
  email: {
    color: theme.colors.textMuted,
    fontSize: theme.fontSize.small,
    textAlign: "center",
  },
  summary: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: theme.spacing.lg,
    marginTop: theme.spacing.md,
  },
  level: {
    color: theme.colors.primary,
    fontSize: theme.fontSize.body,
    fontWeight: "700",
  },
  xp: {
    color: theme.colors.xp,
    fontSize: theme.fontSize.body,
    fontWeight: "700",
  },
  attributesCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  sectionTitle: {
    color: theme.colors.textBright,
    fontSize: theme.fontSize.subtitle,
    fontWeight: "700",
  },
  description: {
    color: theme.colors.textMuted,
    fontSize: theme.fontSize.small,
    lineHeight: 20,
    marginBottom: theme.spacing.sm,
  },
  attributeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing.md,
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
  },
  attributeName: {
    flex: 1,
    color: theme.colors.text,
    fontSize: theme.fontSize.body,
  },
  points: {
    color: theme.colors.primary,
    fontSize: theme.fontSize.subtitle,
    fontWeight: "700",
  },
  actions: {
    marginBottom: theme.spacing.md,
  },
});