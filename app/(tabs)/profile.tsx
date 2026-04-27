import { Theme } from "@/constants/theme";
import { useAuth } from "@/context/auth-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type SettingItem = {
  icon: string;
  label: string;
  description: string;
  hasToggle?: boolean;
  defaultOn?: boolean;
  chevron?: boolean;
};

const SETTINGS: { section: string; items: SettingItem[] }[] = [
  {
    section: "Account",
    items: [
      {
        icon: "person-outline",
        label: "Edit Profile",
        description: "Update your personal info",
        chevron: true,
      },
      {
        icon: "lock-closed-outline",
        label: "Change Password",
        description: "Keep your account secure",
        chevron: true,
      },
      {
        icon: "shield-checkmark-outline",
        label: "Privacy & Security",
        description: "Manage data & permissions",
        chevron: true,
      },
    ],
  },
  {
    section: "Preferences",
    items: [
      {
        icon: "notifications-outline",
        label: "Push Notifications",
        description: "Alerts and reminders",
        hasToggle: true,
        defaultOn: true,
      },
      {
        icon: "location-outline",
        label: "Background Location",
        description: "Required for live tracking",
        hasToggle: true,
        defaultOn: true,
      },
      {
        icon: "moon-outline",
        label: "Dark Mode",
        description: "Switch display theme",
        hasToggle: true,
        defaultOn: false,
      },
      {
        icon: "wifi-outline",
        label: "Offline Mode",
        description: "Sync when network is back",
        hasToggle: true,
        defaultOn: false,
      },
    ],
  },
  {
    section: "Support",
    items: [
      {
        icon: "help-circle-outline",
        label: "Help Center",
        description: "FAQs and documentation",
        chevron: true,
      },
      {
        icon: "chatbubble-ellipses-outline",
        label: "Contact Support",
        description: "Get in touch with our team",
        chevron: true,
      },
      {
        icon: "star-outline",
        label: "Rate the App",
        description: "Share your feedback",
        chevron: true,
      },
    ],
  },
];

// Toggle with local state
function SettingToggle({ defaultOn }: { defaultOn?: boolean }) {
  const [enabled, setEnabled] = useState(defaultOn ?? false);
  return (
    <Switch
      value={enabled}
      onValueChange={setEnabled}
      trackColor={{
        false: Theme.colors.border,
        true: Theme.colors.primaryLight,
      }}
      thumbColor={enabled ? Theme.colors.primary : "#FFFFFF"}
      ios_backgroundColor={Theme.colors.border}
    />
  );
}

export default function ProfileScreen() {
  const { employeeName, employeeId, employeeRole, signOut } = useAuth();

  const initials = employeeName
    .split(" ")
    .map((n) => n[0])
    .join("");

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Profile Header */}
        <LinearGradient
          colors={Theme.colors.gradientHero}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.headerBlob} />
          {/* Avatar */}
          <View style={styles.avatarWrap}>
            <LinearGradient
              colors={["rgba(255,255,255,0.38)", "rgba(255,255,255,0.14)"]}
              style={styles.avatar}
            >
              <Text style={styles.avatarInitials}>{initials}</Text>
            </LinearGradient>
            <TouchableOpacity style={styles.cameraBtn}>
              <Ionicons name="camera" size={12} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <Text style={styles.profileName}>{employeeName}</Text>
          <Text style={styles.profileRole}>{employeeRole}</Text>

          <View style={styles.idBadge}>
            <Ionicons
              name="id-card-outline"
              size={12}
              color="rgba(255,255,255,0.7)"
            />
            <Text style={styles.idText}>{employeeId}</Text>
          </View>

          {/* Performance stats */}
          <View style={styles.perfRow}>
            {[
              { value: "127", label: "Total Visits" },
              { value: "98%", label: "On-Time" },
              { value: "#3", label: "Team Rank" },
            ].map((p, i) => (
              <View
                key={i}
                style={[styles.perfItem, i < 2 && styles.perfBorder]}
              >
                <Text style={styles.perfValue}>{p.value}</Text>
                <Text style={styles.perfLabel}>{p.label}</Text>
              </View>
            ))}
          </View>
        </LinearGradient>

        {/* Settings Sections */}
        <View style={styles.settingsArea}>
          {SETTINGS.map((section) => (
            <View key={section.section} style={styles.section}>
              <Text style={styles.sectionLabel}>{section.section}</Text>
              <View style={[styles.sectionCard, Theme.shadow.sm]}>
                {section.items.map((item, idx) => (
                  <TouchableOpacity
                    key={item.label}
                    style={[
                      styles.settingRow,
                      idx < section.items.length - 1 && styles.settingDivider,
                    ]}
                    activeOpacity={item.hasToggle ? 1 : 0.7}
                  >
                    <View style={styles.settingIcon}>
                      <Ionicons
                        name={item.icon as any}
                        size={18}
                        color={Theme.colors.primary}
                      />
                    </View>
                    <View style={styles.settingText}>
                      <Text style={styles.settingLabel}>{item.label}</Text>
                      <Text style={styles.settingDesc}>{item.description}</Text>
                    </View>
                    {item.hasToggle ? (
                      <SettingToggle defaultOn={item.defaultOn} />
                    ) : (
                      <Ionicons
                        name="chevron-forward"
                        size={16}
                        color={Theme.colors.textTertiary}
                      />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}

          {/* Logout */}
          <TouchableOpacity
            style={[styles.logoutBtn, Theme.shadow.sm]}
            onPress={async () => {
              try {
                await signOut();
                router.replace("/login" as any);
              } catch {}
            }}
            activeOpacity={0.85}
          >
            <Ionicons
              name="log-out-outline"
              size={20}
              color={Theme.colors.danger}
            />
            <Text style={styles.logoutTxt}>Sign Out</Text>
          </TouchableOpacity>

          <Text style={styles.version}>FieldTrack v1.0.0 · Build 2024.04</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Theme.colors.background },
  scrollContent: { paddingBottom: 40 },
  // Header
  header: {
    alignItems: "center",
    paddingTop: 28,
    paddingBottom: 28,
    paddingHorizontal: Theme.spacing.base,
    overflow: "hidden",
  },
  headerBlob: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(255,255,255,0.06)",
    top: -60,
    right: -40,
  },
  avatarWrap: {
    position: "relative",
    marginBottom: 12,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2.5,
    borderColor: "rgba(255,255,255,0.35)",
  },
  avatarInitials: {
    fontSize: Theme.font.size["2xl"],
    fontWeight: Theme.font.weight.heavy,
    color: "#FFFFFF",
  },
  cameraBtn: {
    position: "absolute",
    bottom: -4,
    right: -4,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Theme.colors.primary,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  profileName: {
    fontSize: Theme.font.size.xl,
    fontWeight: Theme.font.weight.heavy,
    color: "#FFFFFF",
  },
  profileRole: {
    fontSize: Theme.font.size.base,
    color: "rgba(255,255,255,0.75)",
    fontWeight: Theme.font.weight.medium,
    marginTop: 3,
  },
  idBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 8,
    backgroundColor: "rgba(255,255,255,0.14)",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Theme.radius.full,
    marginBottom: 18,
  },
  idText: {
    fontSize: Theme.font.size.sm,
    color: "rgba(255,255,255,0.85)",
    fontWeight: Theme.font.weight.semibold,
    letterSpacing: 0.5,
  },
  perfRow: {
    flexDirection: "row",
    width: "100%",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: Theme.radius.xl,
    paddingVertical: 14,
  },
  perfItem: {
    flex: 1,
    alignItems: "center",
    gap: 3,
  },
  perfBorder: {
    borderRightWidth: 1,
    borderRightColor: "rgba(255,255,255,0.2)",
  },
  perfValue: {
    fontSize: Theme.font.size.lg,
    fontWeight: Theme.font.weight.heavy,
    color: "#FFFFFF",
  },
  perfLabel: {
    fontSize: Theme.font.size.xs,
    color: "rgba(255,255,255,0.7)",
    fontWeight: Theme.font.weight.medium,
  },
  // Settings
  settingsArea: {
    paddingHorizontal: Theme.spacing.base,
    paddingTop: Theme.spacing.xl,
  },
  section: {
    marginBottom: Theme.spacing.lg,
  },
  sectionLabel: {
    fontSize: Theme.font.size.xs,
    fontWeight: Theme.font.weight.bold,
    color: Theme.colors.textTertiary,
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  sectionCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.xl,
    overflow: "hidden",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: Theme.spacing.base,
  },
  settingDivider: {
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.borderLight,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Theme.colors.primarySurface,
    justifyContent: "center",
    alignItems: "center",
  },
  settingText: { flex: 1 },
  settingLabel: {
    fontSize: Theme.font.size.base,
    fontWeight: Theme.font.weight.semibold,
    color: Theme.colors.textPrimary,
  },
  settingDesc: {
    fontSize: Theme.font.size.sm,
    color: Theme.colors.textTertiary,
    marginTop: 2,
  },
  // Logout
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Theme.colors.dangerSurface,
    borderRadius: Theme.radius.xl,
    paddingVertical: 16,
    marginBottom: Theme.spacing.base,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  logoutTxt: {
    fontSize: Theme.font.size.base,
    fontWeight: Theme.font.weight.bold,
    color: Theme.colors.danger,
  },
  version: {
    textAlign: "center",
    fontSize: Theme.font.size.xs,
    color: Theme.colors.textTertiary,
  },
});
