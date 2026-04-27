import { Theme } from "@/constants/theme";
import { useAuth } from "@/context/auth-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Animated,
    Dimensions,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { height } = Dimensions.get("window");

export default function LoginScreen() {
  const { signIn, forgotPassword } = useAuth();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  const btnScale = useRef(new Animated.Value(1)).current;

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Missing Fields", "Please enter your email and password.");
      return;
    }

    Animated.sequence([
      Animated.timing(btnScale, {
        toValue: 0.96,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.timing(btnScale, {
        toValue: 1,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start();

    setLoading(true);
    try {
      await signIn(email.trim(), password);
      router.replace("/(tabs)");
    } catch (err: any) {
      const code = err?.code ?? "";
      let msg = "Sign in failed. Please try again.";
      if (
        code === "auth/user-not-found" ||
        code === "auth/wrong-password" ||
        code === "auth/invalid-credential"
      ) {
        msg = "Incorrect email or password.";
      } else if (code === "auth/too-many-requests") {
        msg = "Too many failed attempts. Please try again later.";
      } else if (code === "auth/network-request-failed") {
        msg = "No internet connection. Please check your network.";
      }
      Alert.alert("Sign In Failed", msg);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    if (!email.trim()) {
      Alert.alert(
        "Enter Email First",
        "Type your email address above, then tap Forgot Password.",
      );
      return;
    }
    Alert.alert(
      "Reset Password",
      `A password reset link will be sent to ${email.trim()}.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Send Link",
          onPress: async () => {
            try {
              await forgotPassword(email.trim());
              Alert.alert("Email Sent", "Check your inbox for the reset link.");
            } catch {
              Alert.alert("Error", "Could not send reset email. Try again.");
            }
          },
        },
      ],
    );
  };

  return (
    <View style={styles.root}>
      {/* Hero gradient */}
      <LinearGradient
        colors={Theme.colors.gradientHero}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={[styles.hero, { paddingTop: insets.top }]}
      >
        <View style={styles.blob1} />
        <View style={styles.blob2} />

        <View style={styles.logoArea}>
          <View style={styles.logoRing}>
            <Ionicons name="navigate" size={32} color="#FFFFFF" />
          </View>
          <Text style={styles.appName}>FieldTrack</Text>
          <Text style={styles.tagline}>Employee Tracking System</Text>
        </View>
      </LinearGradient>

      {/* Form slides upward from bottom */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.formLayer}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Welcome back</Text>
            <Text style={styles.cardSub}>Sign in to continue tracking</Text>

            {/* Email */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Email Address</Text>
              <View
                style={[
                  styles.inputBox,
                  emailFocused && styles.inputBoxFocused,
                ]}
              >
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={
                    emailFocused
                      ? Theme.colors.primary
                      : Theme.colors.textTertiary
                  }
                />
                <TextInput
                  style={styles.textInput}
                  placeholder="your@company.com"
                  placeholderTextColor={Theme.colors.textTertiary}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  onFocus={() => setEmailFocused(true)}
                  onBlur={() => setEmailFocused(false)}
                />
              </View>
            </View>

            {/* Password */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Password</Text>
              <View
                style={[
                  styles.inputBox,
                  passwordFocused && styles.inputBoxFocused,
                ]}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color={
                    passwordFocused
                      ? Theme.colors.primary
                      : Theme.colors.textTertiary
                  }
                />
                <TextInput
                  style={[styles.textInput, { flex: 1 }]}
                  placeholder="Enter your password"
                  placeholderTextColor={Theme.colors.textTertiary}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => setPasswordFocused(false)}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword((v) => !v)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={18}
                    color={Theme.colors.textTertiary}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={styles.forgotRow}
              onPress={handleForgotPassword}
            >
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>

            {/* Sign In Button */}
            <Animated.View style={{ transform: [{ scale: btnScale }] }}>
              <TouchableOpacity
                activeOpacity={1}
                onPress={handleLogin}
                style={styles.signInOuter}
              >
                <LinearGradient
                  colors={["#6366F1", "#4F46E5", "#4338CA"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.signInBtn}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <>
                      <Text style={styles.signInText}>Sign In</Text>
                      <Ionicons
                        name="arrow-forward"
                        size={18}
                        color="#FFFFFF"
                      />
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerLabel}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Biometric */}
            <TouchableOpacity style={styles.biometricBtn} activeOpacity={0.8}>
              <Ionicons
                name="finger-print"
                size={22}
                color={Theme.colors.primary}
              />
              <Text style={styles.biometricText}>Sign in with Biometrics</Text>
            </TouchableOpacity>

            <View style={styles.secureRow}>
              <Ionicons
                name="shield-checkmark-outline"
                size={13}
                color={Theme.colors.textTertiary}
              />
              <Text style={styles.secureText}>
                Secured with 256-bit encryption
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  hero: {
    height: height * 0.38,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  blob1: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(255,255,255,0.07)",
    top: -60,
    right: -50,
  },
  blob2: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "rgba(255,255,255,0.05)",
    bottom: -40,
    left: -30,
  },
  logoArea: {
    alignItems: "center",
    gap: 10,
  },
  logoRing: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.28)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  appName: {
    fontSize: Theme.font.size["2xl"],
    fontWeight: Theme.font.weight.heavy,
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
  tagline: {
    fontSize: Theme.font.size.sm,
    color: "rgba(255,255,255,0.68)",
    fontWeight: Theme.font.weight.medium,
    letterSpacing: 0.3,
  },
  formLayer: {
    flex: 1,
    marginTop: -20,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Theme.spacing.base,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius["2xl"],
    padding: Theme.spacing.xl,
    ...Theme.shadow.lg,
  },
  cardTitle: {
    fontSize: Theme.font.size.xl,
    fontWeight: Theme.font.weight.bold,
    color: Theme.colors.textPrimary,
    marginBottom: 4,
  },
  cardSub: {
    fontSize: Theme.font.size.base,
    color: Theme.colors.textSecondary,
    marginBottom: Theme.spacing["2xl"],
  },
  fieldGroup: {
    marginBottom: Theme.spacing.base,
  },
  fieldLabel: {
    fontSize: Theme.font.size.sm,
    fontWeight: Theme.font.weight.semibold,
    color: Theme.colors.textPrimary,
    marginBottom: 8,
    letterSpacing: 0.1,
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Theme.colors.background,
    borderRadius: Theme.radius.md,
    borderWidth: 1.5,
    borderColor: Theme.colors.border,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  inputBoxFocused: {
    borderColor: Theme.colors.primary,
    backgroundColor: Theme.colors.primarySurface,
  },
  textInput: {
    flex: 1,
    fontSize: Theme.font.size.base,
    color: Theme.colors.textPrimary,
    padding: 0,
  },
  forgotRow: {
    alignSelf: "flex-end",
    marginBottom: Theme.spacing.lg,
  },
  forgotText: {
    fontSize: Theme.font.size.sm,
    color: Theme.colors.primary,
    fontWeight: Theme.font.weight.semibold,
  },
  signInOuter: {
    borderRadius: Theme.radius.lg,
    overflow: "hidden",
    ...Theme.shadow.primary,
  },
  signInBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: Theme.radius.lg,
  },
  signInText: {
    fontSize: Theme.font.size.md,
    fontWeight: Theme.font.weight.bold,
    color: "#FFFFFF",
    letterSpacing: 0.3,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginVertical: Theme.spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Theme.colors.border,
  },
  dividerLabel: {
    fontSize: Theme.font.size.sm,
    color: Theme.colors.textTertiary,
    fontWeight: Theme.font.weight.medium,
  },
  biometricBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 15,
    borderRadius: Theme.radius.lg,
    backgroundColor: Theme.colors.primarySurface,
    borderWidth: 1.5,
    borderColor: Theme.colors.primaryLight,
    marginBottom: Theme.spacing.base,
  },
  biometricText: {
    fontSize: Theme.font.size.base,
    fontWeight: Theme.font.weight.semibold,
    color: Theme.colors.primary,
  },
  secureRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  secureText: {
    fontSize: Theme.font.size.xs,
    color: Theme.colors.textTertiary,
    textAlign: "center",
  },
});
