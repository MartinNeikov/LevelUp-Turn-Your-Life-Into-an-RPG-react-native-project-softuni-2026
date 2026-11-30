import { useRef, useState } from "react";
import { Alert, Text, View } from "react-native";

import { login } from "../../api/auth/login/login";
import AppButton from "../../components/app-button/AppButton";
import AppInput from "../../components/app-input/AppInput";
import AuthLayout from "../../layouts/auth-layout/AuthLayout";
import { commonStyles } from "../../theme/commonStyles";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitting = useRef(false);

  async function loginHandler() {
    if (submitting.current) return;

    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      Alert.alert(
        "Missing information",
        "Please enter your email and password.",
      );
      return;
    }

    submitting.current = true;
    setIsSubmitting(true);

    try {
      const { error } = await login({
        email: trimmedEmail,
        password,
      });

      if (error) {
        Alert.alert("Login failed", error.message);
      }
    } catch (error) {
      Alert.alert(
        "Login failed",
        error.message || "Please try again.",
      );
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <Text style={commonStyles.formTitle}>Welcome back</Text>

      <Text style={commonStyles.formSubtitle}>
        Log in to continue your adventure.
      </Text>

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

      <View style={commonStyles.formActions}>
        <AppButton
          title={isSubmitting ? "Logging in..." : "Login"}
          onPress={loginHandler}
          disabled={isSubmitting}
        />
      </View>
    </AuthLayout>
  );
}