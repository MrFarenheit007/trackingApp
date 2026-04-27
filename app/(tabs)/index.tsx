import { Theme } from "@/constants/theme";
import { useAuth } from "@/context/auth-context";
import {
    getRecentActivity,
    getTodayStats,
    VisitDoc,
} from "@/services/firestore";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { Redirect, router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    Animated,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ─── Inline Map Preview ───────────────────────────────────────────────────────
function MapPreview() {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.8,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={mp.container}>
      {/* Subtle grid mimicking map tiles */}
      {[0.25, 0.5, 0.75].map((v) => (
        <View key={`h${v}`} style={[mp.gridH, { top: `${v * 100}%` as any }]} />
      ))}
      {[0.33, 0.66].map((v) => (
        <View
          key={`g${v}`}
          style={[mp.gridV, { left: `${v * 100}%` as any }]}
        />
      ))}
      {/* Route line */}
      <View style={mp.routeLine} />
      {/* Past stop markers */}
      <View style={[mp.stopMarker, { top: "28%", left: "18%" }]}>
        <View style={mp.stopDot} />
      </View>
      <View style={[mp.stopMarker, { top: "52%", left: "40%" }]}>
        <View style={mp.stopDot} />
      </View>
      {/* Live location */}
      <View style={[mp.livePinOuter, { top: "62%", left: "63%" }]}>
        <Animated.View
          style={[mp.livePulse, { transform: [{ scale: pulse }] }]}
        />
        <View style={mp.liveDot} />
      </View>
      {/* Label */}
      <View style={mp.liveBadge}>
        <View style={mp.liveBadgeDot} />
        <Text style={mp.liveBadgeText}>Live</Text>
      </View>
    </View>
  );
}

const mp = StyleSheet.create({
  container: {
    height: 140,
    backgroundColor: "#EBF1F9",
    borderRadius: Theme.radius.lg,
    overflow: "hidden",
  },
  gridH: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "#D5DCE8",
  },
  gridV: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "#D5DCE8",
  },
  routeLine: {
    position: "absolute",
    top: "38%",
    left: "16%",
    width: "52%",
    height: 3,
    borderRadius: 2,
    backgroundColor: Theme.colors.primary,
    opacity: 0.72,
    transform: [{ rotate: "10deg" }],
  },
  stopMarker: {
    position: "absolute",
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: Theme.colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  stopDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Theme.colors.primary,
  },
  livePinOuter: {
    position: "absolute",
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
  },
  livePulse: {
    position: "absolute",
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(79,70,229,0.18)",
  },
  liveDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Theme.colors.primary,
    borderWidth: 2.5,
    borderColor: "#FFFFFF",
  },
  liveBadge: {
    position: "absolute",
    bottom: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Theme.radius.full,
    ...Theme.shadow.sm,
  },
  liveBadgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Theme.colors.success,
  },
  liveBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: Theme.colors.textSecondary,
  },
});

// ─── Home Screen ─────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const { isAuthenticated, isLoading, user, employeeName, employeeRole } =
    useAuth();
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [visitCount, setVisitCount] = useState("0");
  const [hoursWorked, setHoursWorked] = useState("0m");
  const [recentActivity, setRecentActivity] = useState<VisitDoc[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [liveAddress, setLiveAddress] = useState<string | null>(null);

  // Fetch live location for map footer
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") return;
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        const { latitude, longitude } = pos.coords;
        const [place] = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });
        if (place) {
          const streetPart = place.streetNumber
            ? `${place.streetNumber} ${place.street ?? ""}`.trim()
            : (place.street ?? "");
          const parts = [
            streetPart,
            place.district ?? place.subregion,
            place.city,
            place.region,
          ].filter(Boolean);
          setLiveAddress(parts.join(", "));
        } else {
          setLiveAddress(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        }
      } catch {
        // silently ignore — map footer will keep loading dots
      }
    })();
  }, []);

  const loadStats = useCallback(async () => {
    if (!user) return;
    try {
      const stats = await getTodayStats(user.uid);
      setVisitCount(String(stats.visits));
      setHoursWorked(stats.hoursStr);
      if (stats.activeSessionId) {
        setIsCheckedIn(true);
      }
    } catch {}
  }, [user]);

  const loadRecent = useCallback(async () => {
    if (!user) return;
    try {
      const activity = await getRecentActivity(user.uid, 4);
      setRecentActivity(activity);
    } catch {}
  }, [user]);

  useEffect(() => {
    Promise.all([loadStats(), loadRecent()]).finally(() =>
      setStatsLoading(false),
    );
  }, [loadStats, loadRecent]);

  // Auth guard
  if (!isLoading && !isAuthenticated) {
    return <Redirect href={"/login" as any} />;
  }

  const firstName = employeeName.split(" ")[0];
  const initials = employeeName
    .split(" ")
    .map((n) => n[0])
    .join("");

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const handleCheckToggle = () => {
    router.push("/checkin" as any);
  };

  const stats = [
    {
      icon: "location-outline" as const,
      label: "Visits",
      value: statsLoading ? "…" : visitCount,
      color: Theme.colors.primary,
      bg: Theme.colors.primarySurface,
    },
    {
      icon: "time-outline" as const,
      label: "Hours",
      value: statsLoading ? "…" : hoursWorked,
      color: Theme.colors.secondary,
      bg: Theme.colors.secondarySurface,
    },
    {
      icon: "map-outline" as const,
      label: "Distance",
      value: "GPS",
      color: Theme.colors.warning,
      bg: Theme.colors.warningSurface,
    },
  ];

  const quickActions = [
    {
      icon: "location" as const,
      label: "Check In / Out",
      colors: Theme.colors.gradientPrimary,
      onPress: () => router.push("/checkin" as any),
    },
    {
      icon: "camera" as const,
      label: "Upload Proof",
      colors: Theme.colors.gradientSecondary,
      onPress: () => router.push("/upload" as any),
    },
    {
      icon: "navigate" as const,
      label: "Live Route",
      colors: Theme.colors.gradientOrange,
      onPress: () => router.push("/(tabs)/tracking" as any),
    },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Gradient Header ── */}
        <LinearGradient
          colors={Theme.colors.gradientPrimaryDeep}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0.6 }}
          style={styles.header}
        >
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.greetLabel}>{greeting},</Text>
              <Text style={styles.greetName}>{firstName} 👋</Text>
              <View style={styles.rolePill}>
                <Text style={styles.roleText}>{employeeRole}</Text>
              </View>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity style={styles.iconBtn}>
                <Ionicons
                  name="notifications-outline"
                  size={22}
                  color="rgba(255,255,255,0.85)"
                />
                <View style={styles.notifBadge} />
              </TouchableOpacity>
              <View style={styles.avatarBg}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
            </View>
          </View>
        </LinearGradient>

        {/* ── Status Card (overlapping with header bottom) ── */}
        <View style={styles.statusCardWrap}>
          <View style={[styles.statusCard, Theme.shadow.lg]}>
            <View style={styles.statusLeft}>
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: isCheckedIn ? "#22C55E" : "#94A3B8" },
                ]}
              />
              <View>
                <Text style={styles.statusLabel}>STATUS</Text>
                <Text style={styles.statusValue}>
                  {isCheckedIn ? "Checked In" : "Not Checked In"}
                </Text>
                {isCheckedIn && (
                  <Text style={styles.statusSince}>Checked In</Text>
                )}
              </View>
            </View>
            <TouchableOpacity
              style={[styles.checkBtn, isCheckedIn && styles.checkBtnOut]}
              onPress={handleCheckToggle}
              activeOpacity={0.82}
            >
              <Ionicons
                name={isCheckedIn ? "log-out-outline" : "log-in-outline"}
                size={15}
                color="#FFF"
              />
              <Text style={styles.checkBtnTxt}>
                {isCheckedIn ? "Check Out" : "Check In"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Main Content ── */}
        <View style={styles.content}>
          {/* Stats Row */}
          <Text style={styles.sectionTitle}>{"Today's Summary"}</Text>
          <View style={styles.statsRow}>
            {stats.map((s, i) => (
              <View key={i} style={[styles.statCard, Theme.shadow.sm]}>
                <View style={[styles.statIcon, { backgroundColor: s.bg }]}>
                  <Ionicons name={s.icon} size={20} color={s.color} />
                </View>
                <Text style={styles.statValue}>{s.value}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>

          {/* Quick Actions */}
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsRow}>
            {quickActions.map((a, i) => (
              <TouchableOpacity
                key={i}
                style={styles.actionItem}
                onPress={a.onPress}
                activeOpacity={0.82}
              >
                <LinearGradient
                  colors={a.colors}
                  style={[styles.actionIcon, Theme.shadow.md]}
                >
                  <Ionicons name={a.icon} size={22} color="#FFFFFF" />
                </LinearGradient>
                <Text style={styles.actionLabel}>{a.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Map Preview */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Current Location</Text>
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/tracking" as any)}
            >
              <Text style={styles.seeAll}>View Map →</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => router.push("/(tabs)/tracking" as any)}
            style={[styles.mapCard, Theme.shadow.md]}
          >
            <MapPreview />
            <View style={styles.mapFooter}>
              <Ionicons
                name="location"
                size={14}
                color={Theme.colors.primary}
              />
              <Text style={styles.mapAddress}>
                {liveAddress ?? "Acquiring location…"}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Recent Activity */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/logs" as any)}
            >
              <Text style={styles.seeAll}>See all →</Text>
            </TouchableOpacity>
          </View>
          {recentActivity.length === 0 ? (
            <View style={[styles.activityCard, Theme.shadow.sm]}>
              <Text
                style={{
                  color: Theme.colors.textTertiary,
                  fontSize: Theme.font.size.sm,
                }}
              >
                No activity recorded yet today.
              </Text>
            </View>
          ) : (
            recentActivity.map((r) => {
              const iconName =
                r.type === "check-in"
                  ? ("log-in-outline" as const)
                  : r.type === "check-out"
                    ? ("log-out-outline" as const)
                    : ("location-outline" as const);
              const timeLabel = r.timestamp
                ? r.timestamp.toDate().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "";
              return (
                <View key={r.id} style={[styles.activityCard, Theme.shadow.sm]}>
                  <View style={styles.activityIconWrap}>
                    <Ionicons
                      name={iconName}
                      size={16}
                      color={Theme.colors.primary}
                    />
                  </View>
                  <View style={styles.activityBody}>
                    <Text style={styles.activityLoc}>{r.location}</Text>
                    <Text style={styles.activityNote}>
                      {r.notes || r.title}
                    </Text>
                  </View>
                  <Text style={styles.activityTime}>{timeLabel}</Text>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Theme.colors.primaryDeep,
  },
  scroll: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  // Header
  header: {
    paddingTop: 20,
    paddingHorizontal: Theme.spacing.base,
    paddingBottom: 48,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  greetLabel: {
    fontSize: Theme.font.size.base,
    color: "rgba(255,255,255,0.72)",
    fontWeight: Theme.font.weight.medium,
  },
  greetName: {
    fontSize: Theme.font.size["2xl"],
    fontWeight: Theme.font.weight.heavy,
    color: "#FFFFFF",
    marginTop: 2,
  },
  rolePill: {
    marginTop: 6,
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Theme.radius.full,
  },
  roleText: {
    fontSize: Theme.font.size.xs,
    color: "rgba(255,255,255,0.85)",
    fontWeight: Theme.font.weight.medium,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.13)",
    justifyContent: "center",
    alignItems: "center",
  },
  notifBadge: {
    position: "absolute",
    top: 9,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#F97316",
    borderWidth: 1.5,
    borderColor: Theme.colors.primaryDark,
  },
  avatarBg: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: Theme.font.size.base,
    fontWeight: Theme.font.weight.bold,
    color: "#FFFFFF",
  },
  // Status card (overlaps header bottom)
  statusCardWrap: {
    paddingHorizontal: Theme.spacing.base,
    marginTop: -36,
    marginBottom: Theme.spacing.lg,
  },
  statusCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.xl,
    padding: Theme.spacing.base,
  },
  statusLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  statusLabel: {
    fontSize: 10,
    fontWeight: Theme.font.weight.bold,
    color: Theme.colors.textTertiary,
    letterSpacing: 0.8,
  },
  statusValue: {
    fontSize: Theme.font.size.base,
    fontWeight: Theme.font.weight.bold,
    color: Theme.colors.textPrimary,
    marginTop: 2,
  },
  statusSince: {
    fontSize: Theme.font.size.xs,
    color: Theme.colors.textTertiary,
    marginTop: 1,
  },
  checkBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Theme.colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Theme.radius.lg,
  },
  checkBtnOut: {
    backgroundColor: Theme.colors.danger,
  },
  checkBtnTxt: {
    fontSize: Theme.font.size.sm,
    fontWeight: Theme.font.weight.semibold,
    color: "#FFFFFF",
  },
  // Content
  content: {
    paddingHorizontal: Theme.spacing.base,
  },
  sectionTitle: {
    fontSize: Theme.font.size.md,
    fontWeight: Theme.font.weight.bold,
    color: Theme.colors.textPrimary,
    marginBottom: Theme.spacing.md,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Theme.spacing.md,
  },
  seeAll: {
    fontSize: Theme.font.size.sm,
    color: Theme.colors.primary,
    fontWeight: Theme.font.weight.semibold,
  },
  // Stats
  statsRow: {
    flexDirection: "row",
    gap: Theme.spacing.sm,
    marginBottom: Theme.spacing.xl,
  },
  statCard: {
    flex: 1,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.md,
    alignItems: "center",
    gap: 6,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  statValue: {
    fontSize: Theme.font.size.base,
    fontWeight: Theme.font.weight.bold,
    color: Theme.colors.textPrimary,
  },
  statLabel: {
    fontSize: Theme.font.size.xs,
    color: Theme.colors.textTertiary,
    fontWeight: Theme.font.weight.medium,
  },
  // Quick actions
  actionsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: Theme.spacing.xl,
  },
  actionItem: {
    alignItems: "center",
    gap: 8,
  },
  actionIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  actionLabel: {
    fontSize: Theme.font.size.xs,
    fontWeight: Theme.font.weight.semibold,
    color: Theme.colors.textSecondary,
    textAlign: "center",
    maxWidth: 70,
  },
  // Map
  mapCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.xl,
    overflow: "hidden",
    marginBottom: Theme.spacing.xl,
  },
  mapFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: Theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.borderLight,
  },
  mapAddress: {
    fontSize: Theme.font.size.sm,
    color: Theme.colors.textSecondary,
    fontWeight: Theme.font.weight.medium,
    flex: 1,
  },
  // Activity
  activityCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.md,
    marginBottom: 8,
  },
  activityIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Theme.colors.primarySurface,
    justifyContent: "center",
    alignItems: "center",
  },
  activityBody: {
    flex: 1,
  },
  activityLoc: {
    fontSize: Theme.font.size.base,
    fontWeight: Theme.font.weight.semibold,
    color: Theme.colors.textPrimary,
  },
  activityNote: {
    fontSize: Theme.font.size.sm,
    color: Theme.colors.textTertiary,
    marginTop: 2,
  },
  activityTime: {
    fontSize: Theme.font.size.sm,
    color: Theme.colors.textTertiary,
    fontWeight: Theme.font.weight.medium,
  },
});
