import { Theme } from "@/constants/theme";
import { useAuth } from "@/context/auth-context";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

type IoniconsName = React.ComponentProps<typeof Ionicons>["name"];

function TabIcon({
  name,
  activeName,
  focused,
  color,
}: {
  name: IoniconsName;
  activeName: IoniconsName;
  focused: boolean;
  color: string;
}) {
  return (
    <View style={[tabIconStyles.wrap, focused && tabIconStyles.active]}>
      <Ionicons name={focused ? activeName : name} size={22} color={color} />
    </View>
  );
}

const tabIconStyles = StyleSheet.create({
  wrap: {
    width: 46,
    height: 34,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  active: {
    backgroundColor: Theme.colors.primarySurface,
  },
});

export default function TabLayout() {
  const { isAuthenticated, isLoading } = useAuth();

  // While Firebase resolves the cached auth state, render nothing —
  // the splash screen is still visible during this window.
  if (isLoading) return null;

  if (!isAuthenticated) {
    return <Redirect href={"/login" as any} />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Theme.colors.primary,
        tabBarInactiveTintColor: Theme.colors.textTertiary,
        tabBarStyle: {
          backgroundColor: Theme.colors.surface,
          borderTopWidth: 0,
          elevation: 20,
          shadowColor: "#312E81",
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.1,
          shadowRadius: 16,
          height: 80,
          paddingBottom: 16,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ focused, color }) => (
            <TabIcon
              name="home-outline"
              activeName="home"
              focused={focused}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="tracking"
        options={{
          title: "Tracking",
          tabBarIcon: ({ focused, color }) => (
            <TabIcon
              name="map-outline"
              activeName="map"
              focused={focused}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="logs"
        options={{
          title: "Logs",
          tabBarIcon: ({ focused, color }) => (
            <TabIcon
              name="list-outline"
              activeName="list"
              focused={focused}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ focused, color }) => (
            <TabIcon
              name="person-outline"
              activeName="person"
              focused={focused}
              color={color}
            />
          ),
        }}
      />
      {/* Hide legacy explore screen from tab bar */}
      <Tabs.Screen name="explore" options={{ href: null }} />
    </Tabs>
  );
}
