import { ActivityIndicator, StyleSheet, View } from "react-native";
import {
  DarkTheme,
  NavigationContainer,
} from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";

import { useAuth } from "../contexts/AuthContext";

import WelcomeScreen from "../screens/welcome-screen/WelcomeScreen";
import LoginScreen from "../screens/login-screen/LoginScreen";
import RegisterScreen from "../screens/register-screen/RegisterScreen";
import ChoosePathScreen from "../screens/choose-path-screen/ChoosePathScreen";
import QuestDetailsScreen from "../screens/quest-details-screen/QuestDetailsScreen";
import CreateQuestScreen from "../screens/create-quest-screen/CreateQuestScreen";
import MainTabNavigator from "./MainTabNavigator";

import { theme } from "../theme/theme";

const Stack = createStackNavigator();

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: theme.colors.primary,
    background: theme.colors.background,
    card: theme.colors.surface,
    text: theme.colors.text,
    border: theme.colors.border,
  },
};

export default function AppNavigator() {
  const {
    session,
    user,
    isLoading,
    selectedAttributes,
    hasChosenPath,
  } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator
          size="large"
          color={theme.colors.primary}
        />
      </View>
    );
  }

  const navigationKey = !session
    ? "guest"
    : `${user.id}-${hasChosenPath ? "main" : "onboarding"}`;

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        key={navigationKey}
        screenOptions={{
          headerShown: false,
          animation: "none",
          cardStyle: {
            backgroundColor: theme.colors.background,
          },
        }}
      >
        {!session ? (
          <>
            <Stack.Screen
              name="Welcome"
              component={WelcomeScreen}
            />

            <Stack.Screen
              name="Login"
              component={LoginScreen}
            />

            <Stack.Screen
              name="Register"
              component={RegisterScreen}
            />
          </>
        ) : !hasChosenPath ? (
          <Stack.Screen
            name="ChoosePath"
            component={ChoosePathScreen}
          />
        ) : (
          <>
            <Stack.Screen
              name="Home"
              component={MainTabNavigator}
              initialParams={{ selectedAttributes }}
            />

            <Stack.Screen
              name="QuestDetails"
              component={QuestDetailsScreen}
            />

            <Stack.Screen
              name="CreateQuest"
              component={CreateQuestScreen}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: theme.colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
});