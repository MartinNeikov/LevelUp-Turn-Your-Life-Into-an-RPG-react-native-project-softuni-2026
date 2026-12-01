import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider } from "./contexts/AuthContext";
import QuestTrackingProvider from "./contexts/QuestTrackingProvider";
import AppNavigator from "./navigation/AppNavigator";

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <QuestTrackingProvider>
          <StatusBar style="light" />
          <AppNavigator />
        </QuestTrackingProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}