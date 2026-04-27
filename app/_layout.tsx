// IMPORTANT: must be the very first import to register JSI bindings
// before any animated component tries to use them (new architecture)
import "react-native-reanimated";

// Load Reactotron only in dev builds, using require() so tree-shakers
// exclude it from production and it executes before any other module.
if (__DEV__) {
  require("../reactotron.config");
}

import { AuthProvider, useAuth } from "@/context/auth-context";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

// Prevent the native splash from auto-hiding before JS is fully ready.
SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  anchor: "(tabs)",
};

// Inner layout: has access to AuthContext so it can coordinate splash hiding
// with Firebase auth state resolution.
function RootLayoutInner() {
  const { isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hideAsync();
    }
  }, [isLoading]);

  return (
    <>
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: "#FFFFFF" },
        }}
      >
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="checkin"
          options={{ presentation: "modal", headerShown: false }}
        />
        <Stack.Screen
          name="upload"
          options={{ presentation: "modal", headerShown: false }}
        />
        <Stack.Screen
          name="modal"
          options={{ presentation: "modal", headerShown: false }}
        />
      </Stack>
      <StatusBar style="light" />
    </>
  );
}

export default function RootLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      <SafeAreaProvider>
        <AuthProvider>
          <RootLayoutInner />
        </AuthProvider>
      </SafeAreaProvider>
    </View>
  );
}
