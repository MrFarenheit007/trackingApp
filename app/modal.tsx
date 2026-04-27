import { Theme } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ModalScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.iconWrap}>
          <Ionicons
            name="information-circle-outline"
            size={52}
            color={Theme.colors.primary}
          />
        </View>
        <Text style={styles.title}>FieldTrack</Text>
        <Text style={styles.body}>
          Field Employee Tracking System — manage check-ins, visits, live routes
          and activity logs.
        </Text>
        <TouchableOpacity
          style={styles.btn}
          onPress={() => router.back()}
          activeOpacity={0.85}
        >
          <Ionicons name="arrow-back" size={16} color="#FFFFFF" />
          <Text style={styles.btnTxt}>Go Back</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 16,
  },
  iconWrap: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: Theme.colors.primarySurface,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  title: {
    fontSize: Theme.font.size["2xl"],
    fontWeight: Theme.font.weight.heavy,
    color: Theme.colors.textPrimary,
  },
  body: {
    fontSize: Theme.font.size.base,
    color: Theme.colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
    backgroundColor: Theme.colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: Theme.radius.lg,
    ...Theme.shadow.primary,
  },
  btnTxt: {
    fontSize: Theme.font.size.base,
    fontWeight: Theme.font.weight.bold,
    color: "#FFFFFF",
  },
});
