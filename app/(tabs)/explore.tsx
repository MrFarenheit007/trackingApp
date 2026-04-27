import { Redirect } from "expo-router";

// This screen is hidden from the tab bar (href: null in _layout.tsx)
// Redirect to home if somehow reached
export default function ExploreScreen() {
  return <Redirect href={"/(tabs)" as any} />;
}
