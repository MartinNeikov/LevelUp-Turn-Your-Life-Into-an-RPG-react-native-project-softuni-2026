import { useRef, useState } from "react";
import { Alert, Text, View } from "react-native";

import { register } from "../../api/auth/register/register";
import { logout } from "../../api/auth/logout/logout";
import { useAuth } from "../../contexts/AuthContext";

import AppButton from "../../components/app-button/AppButton";
import AppInput from "../../components/app-input/AppInput";
import AuthLayout from "../../layouts/auth-layout/AuthLayout";

import { validateRegistration } from "../../validation/registerValidation";
import { commonStyles } from "../../theme/commonStyles";

export default function RegisterScreen({ navigation }) {
  const { runWithoutAuthRedirect } = useAuth();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitting = useRef(false);

  async function registerHandler() {
    if (submitting.current) return;

    const trimmedName = displayName.trim();
    const trimmedEmail = email.trim();

    const validationError = validateRegistration({
      displayName: trimmedName,
      email: trimmedEmail,
      password,
      confirmPassword,
    });

    if (validationError) {
      Alert.alert(validationError.title, validationError.message);
      return;
    }

    submitting.current = true;
    setIsSubmitting(true);

    try {
      const requiresEmailConfirmation = await runWithoutAuthRedirect(
        async () => {
          const { data, error } = await register({
            displayName: trimmedName,
            email: trimmedEmail,
            password,
          });

          if (error) throw error;

          if (data.session) {
            const { error: signOutError } = await logout();

            if (signOutError) {
              throw new Error(
                "Your account was created, but the automatic session could not be closed. Please log out before signing in again.",
              );
            }
          }

          return !data.session;
        },
      );

      if (!navigation.isFocused()) return;

      if (requiresEmailConfirmation) {
        Alert.alert(
          "Check your email",
          "Confirm your email address before logging in.",
          [
            {
              text: "OK",
              onPress: () => {
                if (navigation.isFocused()) {
                  navigation.replace("Login");
                }
              },
            },
          ],
        );
      } else {
        navigation.replace("Login");
      }
    } catch (error) {
      Alert.alert(
        "Could not finish registration",
        error.message || "Please try again.",
      );
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <Text style={commonStyles.formTitle}>Create your account</Text>

      <Text style={commonStyles.formSubtitle}>
        Your next adventure starts here.
      </Text>

      <AppInput
        label="Display name"
        placeholder="Enter your display name"
        autoCapitalize="words"
        autoCorrect={false}
        value={displayName}
        onChangeText={setDisplayName}
        editable={!isSubmitting}
      />

      <AppInput
        label="Email"
        placeholder="Enter your email"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        value={email}
        onChangeText={setEmail}
        editable={!isSubmitting}
      />

      <AppInput
        label="Password"
        placeholder="Enter your password"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        value={password}
        onChangeText={setPassword}
        editable={!isSubmitting}
      />

      <AppInput
        label="Confirm password"
        placeholder="Repeat your password"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        editable={!isSubmitting}
      />

      <View style={commonStyles.formActions}>
        <AppButton
          title={isSubmitting ? "Creating account..." : "Create Account"}
          onPress={registerHandler}
          disabled={isSubmitting}
        />
      </View>
    </AuthLayout>
  );
}