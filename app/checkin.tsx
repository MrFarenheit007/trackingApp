import { Theme } from "@/constants/theme";
import { useAuth } from "@/context/auth-context";
import {
    addVisit,
    endSession,
    getActiveSession,
    LocationPoint,
    startSession,
    todayStr,
} from "@/services/firestore";
import { Ionicons } from "@expo/vector-icons";
import { getIdToken } from "@react-native-firebase/auth";
import { Timestamp } from "@react-native-firebase/firestore";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Animated,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ─── Reactotron helper (no-op in production) ──────────────────────────────────
function tron(name: string, payload?: object) {
  if (!__DEV__) return;
  const t = (console as any).tron;
  if (t?.display) {
    t.display({
      name: `📍 CheckIn: ${name}`,
      value: payload ?? {},
      preview: name,
    });
  }
}

export default function CheckInScreen() {
  const { user } = useAuth();
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastAction, setLastAction] = useState<"in" | "out" | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [gpsLocation, setGpsLocation] = useState<LocationPoint | null>(null);
  const [gpsLoading, setGpsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const btnScale = useRef(new Animated.Value(1)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;

  // Live clock
  useEffect(() => {
    const id = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Check for existing active session + get GPS on mount
  useEffect(() => {
    (async () => {
      if (!user) return;

      // Check active session
      try {
        const session = await getActiveSession(user.uid);
        if (session) {
          setIsCheckedIn(true);
          setActiveSessionId(session.id ?? null);
        }
      } catch {}

      // Request location permission and get coords
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          Alert.alert(
            "Location Required",
            "Please enable location access for check-in to record your GPS position.",
          );
          setGpsLoading(false);
          return;
        }
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        const { latitude, longitude } = pos.coords;

        // Reverse geocode
        const [place] = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });
        const streetPart = place?.streetNumber
          ? `${place.streetNumber} ${place.street ?? ""}`.trim()
          : (place?.street ?? "");
        const address = place
          ? [streetPart, place.district, place.city, place.region]
              .filter(Boolean)
              .join(", ")
          : `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

        setGpsLocation({ lat: latitude, lng: longitude, address });
      } catch {
        Alert.alert("GPS Error", "Could not get your location. Try again.");
      } finally {
        setGpsLoading(false);
      }
    })();
  }, [user]);

  const animateButton = () => {
    Animated.sequence([
      Animated.timing(btnScale, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.spring(btnScale, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const showSuccessBanner = (action: "in" | "out") => {
    setLastAction(action);
    setShowSuccess(true);
    Animated.sequence([
      Animated.timing(successOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.delay(2000),
      Animated.timing(successOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => setShowSuccess(false));
  };

  const handleAction = async () => {
    if (!user) return;
    if (!gpsLocation) {
      Alert.alert("No GPS", "Waiting for GPS lock. Please try again.");
      return;
    }
    if (actionLoading) return;

    // Log auth state so Reactotron can confirm the token is present
    const token = await getIdToken(user);
    tron("auth state before write", {
      uid: user.uid,
      email: user.email,
      tokenPresent: !!token,
    });

    animateButton();
    setActionLoading(true);

    try {
      if (!isCheckedIn) {
        // ── Check In ──────────────────────────────────────────────────────
        const sessionId = await startSession(user.uid, gpsLocation, note);
        await addVisit({
          uid: user.uid,
          sessionId,
          timestamp: Timestamp.now(),
          date: todayStr(),
          type: "check-in",
          title: "Day Started",
          location: gpsLocation.address,
          notes: note,
          photoUrl: null,
          lat: gpsLocation.lat,
          lng: gpsLocation.lng,
        });
        setActiveSessionId(sessionId);
        setIsCheckedIn(true);
        setNote("");
        showSuccessBanner("in");
      } else {
        // ── Check Out ─────────────────────────────────────────────────────
        if (!activeSessionId) {
          Alert.alert("Error", "No active session found.");
          return;
        }
        await endSession(activeSessionId, gpsLocation);
        await addVisit({
          uid: user.uid,
          sessionId: activeSessionId,
          timestamp: Timestamp.now(),
          date: todayStr(),
          type: "check-out",
          title: "Day Ended",
          location: gpsLocation.address,
          notes: note,
          photoUrl: null,
          lat: gpsLocation.lat,
          lng: gpsLocation.lng,
        });
        setActiveSessionId(null);
        setIsCheckedIn(false);
        setNote("");
        showSuccessBanner("out");
      }
    } catch (err: any) {
      Alert.alert(
        "Error",
        err?.message ?? "An error occurred. Please try again.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const timeStr = currentTime.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const dateStr = currentTime.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  // Format coordinates for display — dynamic hemisphere based on actual GPS
  const latDir = gpsLocation && gpsLocation.lat >= 0 ? "N" : "S";
  const lngDir = gpsLocation && gpsLocation.lng >= 0 ? "E" : "W";
  const coordsStr = gpsLocation
    ? `${Math.abs(gpsLocation.lat).toFixed(4)}° ${latDir}, ${Math.abs(gpsLocation.lng).toFixed(4)}° ${lngDir}`
    : "Acquiring GPS…";
  const locationTitle = gpsLocation
    ? gpsLocation.address.split(",")[0]
    : "Getting Location…";
  const locationAddr = gpsLocation
    ? gpsLocation.address.split(",").slice(1).join(",").trim()
    : "";

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => router.back()}
          >
            <Ionicons
              name="chevron-down"
              size={22}
              color={Theme.colors.textPrimary}
            />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Check In / Out</Text>
          <View style={{ width: 40 }} />
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Clock */}
            <View style={styles.clockCard}>
              <LinearGradient
                colors={Theme.colors.gradientPrimaryDeep}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.clockGradient}
              >
                <View style={styles.clockBlob} />
                <Text style={styles.clockTime}>{timeStr}</Text>
                <Text style={styles.clockDate}>{dateStr}</Text>
              </LinearGradient>
            </View>

            {/* Status indicator */}
            <View style={[styles.statusCard, Theme.shadow.sm]}>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: isCheckedIn
                      ? Theme.colors.success
                      : "#94A3B8",
                  },
                ]}
              />
              <View style={styles.statusInfo}>
                <Text style={styles.statusLabel}>CURRENT STATUS</Text>
                <Text
                  style={[
                    styles.statusValue,
                    {
                      color: isCheckedIn
                        ? Theme.colors.success
                        : Theme.colors.textSecondary,
                    },
                  ]}
                >
                  {isCheckedIn ? "Checked In" : "Not Checked In"}
                </Text>
              </View>
              <Ionicons
                name={isCheckedIn ? "checkmark-circle" : "time-outline"}
                size={28}
                color={isCheckedIn ? Theme.colors.success : "#94A3B8"}
              />
            </View>

            {/* Location confirmation */}
            <View style={[styles.locationCard, Theme.shadow.sm]}>
              <View style={styles.locationIconWrap}>
                <LinearGradient
                  colors={Theme.colors.gradientPrimary}
                  style={styles.locationIcon}
                >
                  <Ionicons name="location" size={16} color="#FFFFFF" />
                </LinearGradient>
              </View>
              <View style={styles.locationInfo}>
                {gpsLoading ? (
                  <ActivityIndicator
                    size="small"
                    color={Theme.colors.primary}
                  />
                ) : (
                  <>
                    <Text style={styles.locationTitle}>{locationTitle}</Text>
                    {locationAddr ? (
                      <Text style={styles.locationAddr}>{locationAddr}</Text>
                    ) : null}
                    <Text style={styles.locationCoords}>{coordsStr}</Text>
                  </>
                )}
              </View>
              <View style={styles.gpsBadge}>
                <View style={styles.gpsDot} />
                <Text style={styles.gpsText}>{gpsLoading ? "…" : "GPS"}</Text>
              </View>
            </View>

            {/* Main action button */}
            <Animated.View
              style={[styles.mainBtnWrap, { transform: [{ scale: btnScale }] }]}
            >
              <TouchableOpacity
                activeOpacity={1}
                onPress={handleAction}
                disabled={actionLoading || gpsLoading}
              >
                <LinearGradient
                  colors={
                    isCheckedIn
                      ? Theme.colors.gradientDanger
                      : Theme.colors.gradientSuccess
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.mainBtn}
                >
                  <View style={styles.mainBtnIconWrap}>
                    {actionLoading ? (
                      <ActivityIndicator size="large" color="#FFFFFF" />
                    ) : (
                      <Ionicons
                        name={isCheckedIn ? "log-out" : "log-in"}
                        size={36}
                        color="#FFFFFF"
                      />
                    )}
                  </View>
                  <Text style={styles.mainBtnLabel}>
                    {isCheckedIn ? "Tap to Check Out" : "Tap to Check In"}
                  </Text>
                  <Text style={styles.mainBtnSub}>
                    {isCheckedIn
                      ? "Record your departure time"
                      : "Record your arrival time"}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>

            {/* Success feedback */}
            {showSuccess && (
              <Animated.View
                style={[
                  styles.successBanner,
                  {
                    opacity: successOpacity,
                    backgroundColor:
                      lastAction === "in"
                        ? Theme.colors.successSurface
                        : Theme.colors.dangerSurface,
                  },
                ]}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color={
                    lastAction === "in"
                      ? Theme.colors.success
                      : Theme.colors.danger
                  }
                />
                <Text
                  style={[
                    styles.successTxt,
                    {
                      color:
                        lastAction === "in"
                          ? Theme.colors.success
                          : Theme.colors.danger,
                    },
                  ]}
                >
                  {lastAction === "in"
                    ? "Checked in successfully!"
                    : "Checked out successfully!"}
                </Text>
              </Animated.View>
            )}

            {/* Optional note */}
            <View style={[styles.noteCard, Theme.shadow.sm]}>
              <Text style={styles.noteLabel}>Add Note (optional)</Text>
              <TextInput
                style={styles.noteInput}
                placeholder="e.g. Client meeting, delivery, site inspection…"
                placeholderTextColor={Theme.colors.textTertiary}
                value={note}
                onChangeText={setNote}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.colors.background },
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Theme.spacing.base,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.borderLight,
    backgroundColor: Theme.colors.surface,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Theme.colors.background,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: Theme.font.size.md,
    fontWeight: Theme.font.weight.bold,
    color: Theme.colors.textPrimary,
  },
  scrollContent: {
    paddingHorizontal: Theme.spacing.base,
    paddingTop: Theme.spacing.lg,
    paddingBottom: 40,
    gap: 14,
  },
  // Clock
  clockCard: {
    borderRadius: Theme.radius["2xl"],
    overflow: "hidden",
    ...Theme.shadow.lg,
  },
  clockGradient: {
    padding: Theme.spacing.xl,
    alignItems: "center",
    overflow: "hidden",
  },
  clockBlob: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(255,255,255,0.06)",
    top: -40,
    right: -40,
  },
  clockTime: {
    fontSize: Theme.font.size["3xl"],
    fontWeight: Theme.font.weight.heavy,
    color: "#FFFFFF",
    letterSpacing: 1,
    fontVariant: ["tabular-nums"],
  },
  clockDate: {
    fontSize: Theme.font.size.base,
    color: "rgba(255,255,255,0.75)",
    fontWeight: Theme.font.weight.medium,
    marginTop: 6,
  },
  // Status card
  statusCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.xl,
    padding: Theme.spacing.base,
  },
  statusDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    flexShrink: 0,
  },
  statusInfo: { flex: 1 },
  statusLabel: {
    fontSize: 10,
    fontWeight: Theme.font.weight.bold,
    color: Theme.colors.textTertiary,
    letterSpacing: 0.8,
  },
  statusValue: {
    fontSize: Theme.font.size.base,
    fontWeight: Theme.font.weight.bold,
    marginTop: 2,
  },
  // Location
  locationCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.xl,
    padding: Theme.spacing.base,
  },
  locationIconWrap: {},
  locationIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  locationInfo: { flex: 1 },
  locationTitle: {
    fontSize: Theme.font.size.base,
    fontWeight: Theme.font.weight.semibold,
    color: Theme.colors.textPrimary,
  },
  locationAddr: {
    fontSize: Theme.font.size.sm,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  locationCoords: {
    fontSize: Theme.font.size.xs,
    color: Theme.colors.textTertiary,
    marginTop: 2,
    fontVariant: ["tabular-nums"],
  },
  gpsBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Theme.colors.successSurface,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: Theme.radius.full,
  },
  gpsDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Theme.colors.success,
  },
  gpsText: {
    fontSize: 10,
    fontWeight: Theme.font.weight.bold,
    color: Theme.colors.success,
  },
  // Main button
  mainBtnWrap: {
    borderRadius: Theme.radius["2xl"],
    overflow: "hidden",
    ...Theme.shadow.lg,
  },
  mainBtn: {
    alignItems: "center",
    paddingVertical: Theme.spacing["2xl"],
    paddingHorizontal: Theme.spacing.xl,
    gap: 12,
  },
  mainBtnIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2.5,
    borderColor: "rgba(255,255,255,0.35)",
  },
  mainBtnLabel: {
    fontSize: Theme.font.size.xl,
    fontWeight: Theme.font.weight.heavy,
    color: "#FFFFFF",
    letterSpacing: 0.3,
  },
  mainBtnSub: {
    fontSize: Theme.font.size.sm,
    color: "rgba(255,255,255,0.75)",
    fontWeight: Theme.font.weight.medium,
  },
  // Success banner
  successBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: Theme.spacing.base,
    borderRadius: Theme.radius.lg,
  },
  successTxt: {
    fontSize: Theme.font.size.base,
    fontWeight: Theme.font.weight.semibold,
  },
  // Note
  noteCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.xl,
    padding: Theme.spacing.base,
  },
  noteLabel: {
    fontSize: Theme.font.size.sm,
    fontWeight: Theme.font.weight.semibold,
    color: Theme.colors.textPrimary,
    marginBottom: 10,
  },
  noteInput: {
    fontSize: Theme.font.size.base,
    color: Theme.colors.textPrimary,
    backgroundColor: Theme.colors.background,
    borderRadius: Theme.radius.md,
    padding: 12,
    minHeight: 80,
    borderWidth: 1.5,
    borderColor: Theme.colors.border,
  },
});
