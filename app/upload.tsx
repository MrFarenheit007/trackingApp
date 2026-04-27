import { Theme } from "@/constants/theme";
import { useAuth } from "@/context/auth-context";
import { addVisit, getActiveSession, todayStr } from "@/services/firestore";
import { uploadVisitPhoto } from "@/services/storage";
import { Ionicons } from "@expo/vector-icons";
import { Timestamp } from "@react-native-firebase/firestore";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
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
      name: `📸 Upload: ${name}`,
      value: payload ?? {},
      preview: name,
    });
  }
}

export default function UploadScreen() {
  const { user } = useAuth();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [locationLabel, setLocationLabel] = useState("");
  const [gpsCoords, setGpsCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [captureTime, setCaptureTime] = useState<Date | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const activeSessionRef = useRef<string | null>(null);

  useEffect(() => {
    if (!user) return;
    // Prefetch active session ID for linking the visit
    getActiveSession(user.uid)
      .then((s) => {
        activeSessionRef.current = s?.id ?? null;
      })
      .catch(() => {});

    // Prefetch location for the tag label
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") return;
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        const [place] = await Location.reverseGeocodeAsync(pos.coords);
        if (place) {
          setLocationLabel(
            [place.name, place.city, place.region].filter(Boolean).join(", "),
          );
        }
      } catch {}
    })();
  }, [user]);

  const pickFromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (perm.status !== "granted") {
      Alert.alert(
        "Camera Permission",
        "Camera access is required to take photos.",
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: 0.85,
      allowsEditing: false,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setCaptureTime(new Date());
    }
  };

  const pickFromGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== "granted") {
      Alert.alert("Gallery Permission", "Photo library access is required.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.85,
      allowsEditing: false,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setCaptureTime(new Date());
    }
  };

  const handleSubmit = async () => {
    if (!user || !imageUri) return;
    setUploading(true);
    tron("uploadVisitPhoto → start", {
      uid: user.uid,
      location: locationLabel,
      hasCoords: !!gpsCoords,
    });
    try {
      const photoUrl = await uploadVisitPhoto(
        user.uid,
        imageUri,
        setUploadProgress,
      );
      tron("uploadVisitPhoto → OK", { photoUrl });
      await addVisit({
        uid: user.uid,
        sessionId: activeSessionRef.current ?? "standalone",
        timestamp: Timestamp.now(),
        date: todayStr(),
        type: "visit",
        title: "Visit Photo",
        location: locationLabel || "Unknown Location",
        notes: note,
        photoUrl,
        lat: gpsCoords?.lat ?? null,
        lng: gpsCoords?.lng ?? null,
      });
      tron("addVisit → OK");
      Alert.alert("Uploaded!", "Visit proof submitted successfully.", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (err: any) {
      tron("handleSubmit → ERROR", { code: err?.code, message: err?.message });
      Alert.alert("Upload Failed", err?.message ?? "Please try again.");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const hasCapture = !!imageUri;

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={() => router.back()}
          >
            <Ionicons name="close" size={20} color={Theme.colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Upload Visit Proof</Text>
          <TouchableOpacity
            style={[styles.submitBtn, !hasCapture && styles.submitBtnDisabled]}
            disabled={!hasCapture || uploading}
            onPress={handleSubmit}
          >
            <Text
              style={[
                styles.submitTxt,
                !hasCapture && styles.submitTxtDisabled,
              ]}
            >
              Submit
            </Text>
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex}
        >
          {/* Camera / Preview area */}
          {!hasCapture ? (
            <>
              <View style={styles.viewfinder}>
                {/* Gradient background mimicking camera */}
                <LinearGradient
                  colors={["#1E1B4B", "#0F172A"]}
                  style={styles.viewfinderBg}
                >
                  {/* Corner markers */}
                  <View style={[styles.corner, styles.cornerTL]} />
                  <View style={[styles.corner, styles.cornerTR]} />
                  <View style={[styles.corner, styles.cornerBL]} />
                  <View style={[styles.corner, styles.cornerBR]} />

                  {/* Center focus hint */}
                  <Ionicons
                    name="camera-outline"
                    size={52}
                    color="rgba(255,255,255,0.3)"
                  />
                  <Text style={styles.vfHint}>Frame your visit location</Text>

                  {/* Grid overlay */}
                  <View style={styles.vfGrid}>
                    <View style={[styles.vfGridLine, styles.vfGridH1]} />
                    <View style={[styles.vfGridLine, styles.vfGridH2]} />
                    <View style={[styles.vfGridLine, styles.vfGridV1]} />
                    <View style={[styles.vfGridLine, styles.vfGridV2]} />
                  </View>
                </LinearGradient>
              </View>

              {/* Capture controls */}
              <View style={styles.captureBar}>
                <TouchableOpacity
                  style={styles.captureBarBtn}
                  onPress={pickFromGallery}
                >
                  <Ionicons name="images-outline" size={26} color="#FFFFFF" />
                  <Text style={styles.captureBarBtnTxt}>Gallery</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.shutterBtn}
                  onPress={pickFromCamera}
                  activeOpacity={0.85}
                >
                  <View style={styles.shutterOuter}>
                    <View style={styles.shutterInner} />
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.captureBarBtn}
                  onPress={pickFromCamera}
                >
                  <Ionicons
                    name="camera-reverse-outline"
                    size={26}
                    color="#FFFFFF"
                  />
                  <Text style={styles.captureBarBtnTxt}>Camera</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <ScrollView
              contentContainerStyle={styles.previewScrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Photo Preview */}
              <View style={[styles.previewCard, Theme.shadow.md]}>
                {imageUri ? (
                  <Image
                    source={{ uri: imageUri }}
                    style={styles.previewImg}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.previewPlaceholder}>
                    <Ionicons
                      name="image"
                      size={64}
                      color={Theme.colors.textTertiary}
                    />
                    <Text style={styles.previewPh}>Photo Captured</Text>
                  </View>
                )}
                <TouchableOpacity
                  style={styles.retakeRow}
                  onPress={() => {
                    setImageUri(null);
                    setCaptureTime(null);
                  }}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="refresh-outline"
                    size={16}
                    color={Theme.colors.primary}
                  />
                  <Text style={styles.retakeTxt}>Retake Photo</Text>
                </TouchableOpacity>
              </View>

              {/* Location Tag */}
              <View style={[styles.locationTag, Theme.shadow.sm]}>
                <LinearGradient
                  colors={Theme.colors.gradientPrimary}
                  style={styles.locationIconGrad}
                >
                  <Ionicons name="location" size={14} color="#FFFFFF" />
                </LinearGradient>
                <View style={styles.locationTagInfo}>
                  <Text style={styles.locationTagTitle}>
                    Auto-tagged Location
                  </Text>
                  <Text style={styles.locationTagVal}>
                    {locationLabel || "Acquiring GPS…"}
                  </Text>
                </View>
                <View style={styles.gpsBadge}>
                  <View style={styles.gpsDot} />
                  <Text style={styles.gpsTxt}>GPS</Text>
                </View>
              </View>

              {/* Timestamp */}
              <View style={[styles.timestampCard, Theme.shadow.sm]}>
                <Ionicons
                  name="time-outline"
                  size={16}
                  color={Theme.colors.textSecondary}
                />
                <Text style={styles.timestampTxt}>
                  Captured at{" "}
                  {(captureTime ?? new Date()).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  ,{" "}
                  {(captureTime ?? new Date()).toLocaleDateString([], {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </Text>
              </View>

              {/* Notes */}
              <View style={[styles.notesCard, Theme.shadow.sm]}>
                <Text style={styles.notesLabel}>Visit Notes</Text>
                <TextInput
                  style={styles.notesInput}
                  placeholder="Describe the visit, key observations, next steps…"
                  placeholderTextColor={Theme.colors.textTertiary}
                  value={note}
                  onChangeText={setNote}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>

              {/* Submit CTA */}
              <TouchableOpacity
                activeOpacity={0.88}
                style={styles.submitCta}
                onPress={handleSubmit}
                disabled={uploading}
              >
                <LinearGradient
                  colors={Theme.colors.gradientPrimary}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.submitCtaGrad}
                >
                  {uploading ? (
                    <>
                      <ActivityIndicator color="#FFFFFF" size="small" />
                      <Text style={styles.submitCtaTxt}>
                        Uploading {uploadProgress}%…
                      </Text>
                    </>
                  ) : (
                    <>
                      <Ionicons
                        name="cloud-upload-outline"
                        size={20}
                        color="#FFFFFF"
                      />
                      <Text style={styles.submitCtaTxt}>
                        Submit Visit Proof
                      </Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0F172A" },
  safe: { flex: 1 },
  flex: { flex: 1 },
  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Theme.spacing.base,
    paddingVertical: 14,
    backgroundColor: Theme.colors.surface,
  },
  headerIconBtn: {
    width: 38,
    height: 38,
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
  submitBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Theme.radius.lg,
    backgroundColor: Theme.colors.primary,
  },
  submitBtnDisabled: {
    backgroundColor: Theme.colors.borderLight,
  },
  submitTxt: {
    fontSize: Theme.font.size.sm,
    fontWeight: Theme.font.weight.bold,
    color: "#FFFFFF",
  },
  submitTxtDisabled: {
    color: Theme.colors.textTertiary,
  },
  previewImg: {
    width: "100%",
    height: 220,
    borderRadius: Theme.radius.xl,
  },
  // Viewfinder
  viewfinder: {
    flex: 1,
    overflow: "hidden",
  },
  viewfinderBg: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  corner: {
    position: "absolute",
    width: 28,
    height: 28,
    borderColor: "rgba(255,255,255,0.7)",
  },
  cornerTL: {
    top: 40,
    left: 40,
    borderTopWidth: 2.5,
    borderLeftWidth: 2.5,
    borderTopLeftRadius: 4,
  },
  cornerTR: {
    top: 40,
    right: 40,
    borderTopWidth: 2.5,
    borderRightWidth: 2.5,
    borderTopRightRadius: 4,
  },
  cornerBL: {
    bottom: 40,
    left: 40,
    borderBottomWidth: 2.5,
    borderLeftWidth: 2.5,
    borderBottomLeftRadius: 4,
  },
  cornerBR: {
    bottom: 40,
    right: 40,
    borderBottomWidth: 2.5,
    borderRightWidth: 2.5,
    borderBottomRightRadius: 4,
  },
  vfHint: {
    fontSize: Theme.font.size.base,
    color: "rgba(255,255,255,0.45)",
    fontWeight: Theme.font.weight.medium,
  },
  vfGrid: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  vfGridLine: {
    position: "absolute",
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  vfGridH1: { top: "33%", left: 0, right: 0, height: 1 },
  vfGridH2: { top: "66%", left: 0, right: 0, height: 1 },
  vfGridV1: { left: "33%", top: 0, bottom: 0, width: 1 },
  vfGridV2: { left: "66%", top: 0, bottom: 0, width: 1 },
  // Capture bar
  captureBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingVertical: 24,
    paddingHorizontal: Theme.spacing.xl,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  captureBarBtn: {
    alignItems: "center",
    gap: 5,
    width: 60,
  },
  captureBarBtnTxt: {
    fontSize: Theme.font.size.xs,
    color: "rgba(255,255,255,0.65)",
    fontWeight: Theme.font.weight.medium,
  },
  shutterBtn: {
    width: 76,
    height: 76,
    justifyContent: "center",
    alignItems: "center",
  },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#FFFFFF",
  },
  // Preview cards
  previewScrollContent: {
    paddingHorizontal: Theme.spacing.base,
    paddingTop: Theme.spacing.lg,
    paddingBottom: 40,
    gap: 14,
    backgroundColor: Theme.colors.background,
  },
  previewCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.xl,
    overflow: "hidden",
  },
  previewPlaceholder: {
    height: 220,
    backgroundColor: Theme.colors.borderLight,
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  previewPh: {
    fontSize: Theme.font.size.base,
    color: Theme.colors.textTertiary,
    fontWeight: Theme.font.weight.medium,
  },
  retakeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 13,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.borderLight,
  },
  retakeTxt: {
    fontSize: Theme.font.size.base,
    fontWeight: Theme.font.weight.semibold,
    color: Theme.colors.primary,
  },
  // Location tag
  locationTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.xl,
    padding: Theme.spacing.base,
  },
  locationIconGrad: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  locationTagInfo: { flex: 1 },
  locationTagTitle: {
    fontSize: Theme.font.size.sm,
    color: Theme.colors.textTertiary,
    fontWeight: Theme.font.weight.medium,
  },
  locationTagVal: {
    fontSize: Theme.font.size.base,
    fontWeight: Theme.font.weight.semibold,
    color: Theme.colors.textPrimary,
    marginTop: 2,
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
  gpsTxt: {
    fontSize: 10,
    fontWeight: Theme.font.weight.bold,
    color: Theme.colors.success,
  },
  // Timestamp
  timestampCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    paddingHorizontal: Theme.spacing.base,
    paddingVertical: 12,
  },
  timestampTxt: {
    fontSize: Theme.font.size.sm,
    color: Theme.colors.textSecondary,
    fontWeight: Theme.font.weight.medium,
  },
  // Notes
  notesCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.xl,
    padding: Theme.spacing.base,
  },
  notesLabel: {
    fontSize: Theme.font.size.sm,
    fontWeight: Theme.font.weight.semibold,
    color: Theme.colors.textPrimary,
    marginBottom: 10,
  },
  notesInput: {
    fontSize: Theme.font.size.base,
    color: Theme.colors.textPrimary,
    backgroundColor: Theme.colors.background,
    borderRadius: Theme.radius.md,
    padding: 12,
    minHeight: 100,
    borderWidth: 1.5,
    borderColor: Theme.colors.border,
  },
  // Submit CTA
  submitCta: {
    borderRadius: Theme.radius.xl,
    overflow: "hidden",
    ...Theme.shadow.primary,
  },
  submitCtaGrad: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: Theme.radius.xl,
  },
  submitCtaTxt: {
    fontSize: Theme.font.size.md,
    fontWeight: Theme.font.weight.bold,
    color: "#FFFFFF",
    letterSpacing: 0.3,
  },
});
