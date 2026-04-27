import { Theme } from "@/constants/theme";
import { useAuth } from "@/context/auth-context";
import { addLocationPing, getActiveSession } from "@/services/firestore";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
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

// ─── Full-screen styled map ───────────────────────────────────────────────────
function TrackingMap({ isActive }: { isActive: boolean }) {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!isActive) return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 2.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive]);

  return (
    <View style={mapS.root}>
      {/* Map base */}
      <LinearGradient colors={["#D6E4F0", "#E8EFF8"]} style={mapS.base}>
        {/* Grid */}
        {[0.2, 0.4, 0.6, 0.8].map((v) => (
          <View
            key={`h${v}`}
            style={[mapS.gridH, { top: `${v * 100}%` as any }]}
          />
        ))}
        {[0.25, 0.5, 0.75].map((v) => (
          <View
            key={`g${v}`}
            style={[mapS.gridV, { left: `${v * 100}%` as any }]}
          />
        ))}

        {/* Building blocks */}
        {[
          { t: "12%", l: "8%", w: 64, h: 44 },
          { t: "22%", l: "55%", w: 52, h: 52 },
          { t: "48%", l: "70%", w: 72, h: 36 },
          { t: "65%", l: "12%", w: 48, h: 56 },
          { t: "35%", l: "30%", w: 40, h: 30 },
        ].map((b, i) => (
          <View
            key={i}
            style={[
              mapS.block,
              { top: b.t as any, left: b.l as any, width: b.w, height: b.h },
            ]}
          />
        ))}

        {/* Road strips */}
        <View style={[mapS.road, mapS.roadH]} />
        <View style={[mapS.road, mapS.roadV]} />

        {/* Completed route path */}
        <View style={mapS.routeSeg1} />
        <View style={mapS.routeSeg2} />

        {/* Completed stop markers */}
        {[
          { t: "30%", l: "20%" },
          { t: "52%", l: "40%" },
        ].map((pos, i) => (
          <View
            key={i}
            style={[mapS.stopPin, { top: pos.t as any, left: pos.l as any }]}
          >
            <View style={mapS.stopPinDot} />
          </View>
        ))}

        {/* Active location */}
        <View style={[mapS.activePinWrap, { top: "63%", left: "62%" }]}>
          {isActive && (
            <Animated.View
              style={[mapS.activePulse, { transform: [{ scale: pulse }] }]}
            />
          )}
          <LinearGradient
            colors={Theme.colors.gradientPrimary}
            style={mapS.activePin}
          >
            <Ionicons name="navigate" size={14} color="#FFFFFF" />
          </LinearGradient>
        </View>
      </LinearGradient>
    </View>
  );
}

const mapS = StyleSheet.create({
  root: {
    flex: 1,
  },
  base: {
    flex: 1,
  },
  gridH: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "#C5D3E0",
  },
  gridV: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "#C5D3E0",
  },
  block: {
    position: "absolute",
    backgroundColor: "#C8D8E8",
    borderRadius: 4,
  },
  road: {
    position: "absolute",
    backgroundColor: "#FFFFFF",
    opacity: 0.7,
  },
  roadH: {
    top: "45%",
    left: 0,
    right: 0,
    height: 10,
  },
  roadV: {
    left: "50%",
    top: 0,
    bottom: 0,
    width: 8,
  },
  routeSeg1: {
    position: "absolute",
    top: "32%",
    left: "18%",
    width: "24%",
    height: 4,
    backgroundColor: Theme.colors.primary,
    borderRadius: 2,
    opacity: 0.8,
    transform: [{ rotate: "8deg" }],
  },
  routeSeg2: {
    position: "absolute",
    top: "44%",
    left: "36%",
    width: "28%",
    height: 4,
    backgroundColor: Theme.colors.primary,
    borderRadius: 2,
    opacity: 0.8,
    transform: [{ rotate: "18deg" }],
  },
  stopPin: {
    position: "absolute",
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: Theme.colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  stopPinDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Theme.colors.primary,
  },
  activePinWrap: {
    position: "absolute",
    width: 48,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
  },
  activePulse: {
    position: "absolute",
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(79,70,229,0.2)",
  },
  activePin: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
});

// ─── Tracking Screen ──────────────────────────────────────────────────────────
export default function TrackingScreen() {
  const { user } = useAuth();
  const [isTracking, setIsTracking] = useState(false);
  const [distanceKm, setDistanceKm] = useState(0);
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const locationSub = useRef<Location.LocationSubscription | null>(null);
  const lastPos = useRef<{ lat: number; lng: number } | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!user) return;
    getActiveSession(user.uid)
      .then((s) => {
        sessionIdRef.current = s?.id ?? null;
      })
      .catch(() => {});
  }, [user]);

  const haversineKm = (
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
  ) => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  const startTracking = useCallback(async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return;
    setIsTracking(true);
    setDistanceKm(0);
    setElapsedSeconds(0);
    lastPos.current = null;
    timerRef.current = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    locationSub.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 10000,
        distanceInterval: 10,
      },
      async (loc) => {
        const { latitude, longitude, speed } = loc.coords;
        setCurrentSpeed(Math.max(0, speed ?? 0) * 3.6);
        if (lastPos.current) {
          setDistanceKm(
            (prev) =>
              prev +
              haversineKm(
                lastPos.current!.lat,
                lastPos.current!.lng,
                latitude,
                longitude,
              ),
          );
        }
        lastPos.current = { lat: latitude, lng: longitude };
        if (user && sessionIdRef.current) {
          addLocationPing(
            user.uid,
            sessionIdRef.current,
            latitude,
            longitude,
            speed,
          ).catch(() => {});
        }
      },
    );
  }, [user]);

  const stopTracking = useCallback(() => {
    locationSub.current?.remove();
    locationSub.current = null;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    setIsTracking(false);
    setCurrentSpeed(0);
  }, []);

  useEffect(() => {
    return () => {
      locationSub.current?.remove();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const hours = Math.floor(elapsedSeconds / 3600);
  const mins = Math.floor((elapsedSeconds % 3600) / 60);
  const durationStr = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

  const stops = [
    {
      id: 1,
      name: "Start Location",
      addr: "Session start point",
      time: "—",
      dur: "—",
      status: "done",
    },
    {
      id: 2,
      name: "Current Position",
      addr: isTracking ? "GPS Active" : "GPS Paused",
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      dur: "—",
      status: "active",
    },
  ];

  const metrics = [
    {
      icon: "map-outline" as const,
      value: `${distanceKm.toFixed(1)} km`,
      label: "Distance",
    },
    {
      icon: "time-outline" as const,
      value: elapsedSeconds > 0 ? durationStr : "0m",
      label: "Duration",
    },
    {
      icon: "speedometer-outline" as const,
      value: `${currentSpeed.toFixed(0)} km/h`,
      label: "Speed",
    },
  ];

  return (
    <View style={styles.root}>
      {/* Map — fills most of the screen */}
      <View style={styles.mapArea}>
        <TrackingMap isActive={isTracking} />
      </View>

      {/* Top overlay bar */}
      <SafeAreaView style={styles.topLayer}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.topBarBtn}>
            <Ionicons name="menu" size={20} color={Theme.colors.textPrimary} />
          </TouchableOpacity>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: isTracking
                  ? Theme.colors.successSurface
                  : Theme.colors.warningSurface,
              },
            ]}
          >
            <View
              style={[
                styles.pillDot,
                {
                  backgroundColor: isTracking
                    ? Theme.colors.success
                    : Theme.colors.warning,
                },
              ]}
            />
            <Text
              style={[
                styles.pillText,
                {
                  color: isTracking
                    ? Theme.colors.success
                    : Theme.colors.warning,
                },
              ]}
            >
              {isTracking ? "Tracking Active" : "Tracking Paused"}
            </Text>
          </View>
          <TouchableOpacity style={styles.topBarBtn}>
            <Ionicons
              name="options-outline"
              size={20}
              color={Theme.colors.textPrimary}
            />
          </TouchableOpacity>
        </View>

        {/* Metrics strip */}
        <View style={[styles.metricsStrip, Theme.shadow.md]}>
          {metrics.map((m, i) => (
            <View
              key={i}
              style={[
                styles.metricItem,
                i < metrics.length - 1 && styles.metricBorder,
              ]}
            >
              <View style={styles.metricIcon}>
                <Ionicons
                  name={m.icon}
                  size={14}
                  color={Theme.colors.primary}
                />
              </View>
              <Text style={styles.metricVal}>{m.value}</Text>
              <Text style={styles.metricLabel}>{m.label}</Text>
            </View>
          ))}
        </View>
      </SafeAreaView>

      {/* Bottom sheet */}
      <View style={[styles.sheet, Theme.shadow.lg]}>
        <View style={styles.sheetHandle} />
        <Text style={styles.sheetTitle}>{"Today's Route"}</Text>

        <ScrollView
          showsVerticalScrollIndicator={false}
          style={styles.stopsScroll}
        >
          {stops.map((stop, idx) => (
            <View key={stop.id} style={styles.stopRow}>
              <View style={styles.stopTimeSide}>
                <Text style={styles.stopTime}>{stop.time}</Text>
                {idx < stops.length - 1 && (
                  <View style={styles.stopConnector} />
                )}
              </View>
              <View
                style={[
                  styles.stopDotWrap,
                  stop.status === "active" && styles.stopDotActive,
                ]}
              >
                {stop.status === "active" ? (
                  <View style={styles.stopDotInner} />
                ) : (
                  <Ionicons name="checkmark" size={10} color="#FFFFFF" />
                )}
              </View>
              <View style={styles.stopInfo}>
                <View style={styles.stopInfoRow}>
                  <Text style={styles.stopName}>{stop.name}</Text>
                  <View
                    style={[
                      styles.stopTag,
                      stop.status === "active" && styles.stopTagActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.stopTagTxt,
                        stop.status === "active" && styles.stopTagTxtActive,
                      ]}
                    >
                      {stop.status === "active" ? "Live" : "Done"}
                    </Text>
                  </View>
                </View>
                <Text style={styles.stopAddr}>{stop.addr}</Text>
                {stop.dur !== "—" && (
                  <Text style={styles.stopDur}>{stop.dur}</Text>
                )}
              </View>
            </View>
          ))}
        </ScrollView>

        <TouchableOpacity
          style={[styles.trackToggleBtn, isTracking && styles.trackBtnPause]}
          onPress={() => (isTracking ? stopTracking() : startTracking())}
          activeOpacity={0.85}
        >
          <Ionicons
            name={isTracking ? "pause-circle" : "play-circle"}
            size={22}
            color="#FFFFFF"
          />
          <Text style={styles.trackBtnTxt}>
            {isTracking ? "Pause Tracking" : "Start Tracking"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  mapArea: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 300,
  },
  // Top layer
  topLayer: {
    paddingHorizontal: Theme.spacing.base,
    paddingTop: 8,
    gap: 10,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topBarBtn: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: Theme.colors.surface,
    justifyContent: "center",
    alignItems: "center",
    ...Theme.shadow.sm,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Theme.radius.full,
  },
  pillDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  pillText: {
    fontSize: Theme.font.size.sm,
    fontWeight: Theme.font.weight.semibold,
  },
  metricsStrip: {
    flexDirection: "row",
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.xl,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  metricItem: {
    flex: 1,
    alignItems: "center",
    gap: 3,
  },
  metricBorder: {
    borderRightWidth: 1,
    borderRightColor: Theme.colors.borderLight,
  },
  metricIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: Theme.colors.primarySurface,
    justifyContent: "center",
    alignItems: "center",
  },
  metricVal: {
    fontSize: Theme.font.size.sm,
    fontWeight: Theme.font.weight.bold,
    color: Theme.colors.textPrimary,
  },
  metricLabel: {
    fontSize: Theme.font.size.xs,
    color: Theme.colors.textTertiary,
    fontWeight: Theme.font.weight.medium,
  },
  // Bottom sheet
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Theme.colors.surface,
    borderTopLeftRadius: Theme.radius["2xl"],
    borderTopRightRadius: Theme.radius["2xl"],
    paddingTop: 10,
    paddingHorizontal: Theme.spacing.base,
    paddingBottom: 30,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Theme.colors.border,
    alignSelf: "center",
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: Theme.font.size.md,
    fontWeight: Theme.font.weight.bold,
    color: Theme.colors.textPrimary,
    marginBottom: 14,
  },
  stopsScroll: {
    maxHeight: 185,
    marginBottom: 14,
  },
  // Stop timeline row
  stopRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 4,
    minHeight: 56,
  },
  stopTimeSide: {
    width: 42,
    alignItems: "flex-end",
    paddingTop: 2,
    gap: 0,
  },
  stopTime: {
    fontSize: Theme.font.size.xs,
    color: Theme.colors.textSecondary,
    fontWeight: Theme.font.weight.medium,
  },
  stopConnector: {
    flex: 1,
    width: 1,
    backgroundColor: Theme.colors.border,
    alignSelf: "center",
    marginTop: 4,
    marginBottom: -10,
  },
  stopDotWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Theme.colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 1,
    flexShrink: 0,
  },
  stopDotActive: {
    backgroundColor: Theme.colors.primary,
  },
  stopDotInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
  },
  stopInfo: {
    flex: 1,
    paddingBottom: 16,
  },
  stopInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  stopName: {
    fontSize: Theme.font.size.base,
    fontWeight: Theme.font.weight.semibold,
    color: Theme.colors.textPrimary,
    flex: 1,
  },
  stopTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.successSurface,
  },
  stopTagActive: {
    backgroundColor: Theme.colors.primarySurface,
  },
  stopTagTxt: {
    fontSize: Theme.font.size.xs,
    fontWeight: Theme.font.weight.semibold,
    color: Theme.colors.success,
  },
  stopTagTxtActive: {
    color: Theme.colors.primary,
  },
  stopAddr: {
    fontSize: Theme.font.size.sm,
    color: Theme.colors.textTertiary,
    marginTop: 2,
  },
  stopDur: {
    fontSize: Theme.font.size.xs,
    color: Theme.colors.textSecondary,
    fontWeight: Theme.font.weight.medium,
    marginTop: 2,
  },
  // Track toggle
  trackToggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Theme.colors.primary,
    borderRadius: Theme.radius.lg,
    paddingVertical: 14,
    ...Theme.shadow.primary,
  },
  trackBtnPause: {
    backgroundColor: Theme.colors.warning,
  },
  trackBtnTxt: {
    fontSize: Theme.font.size.base,
    fontWeight: Theme.font.weight.bold,
    color: "#FFFFFF",
  },
});
