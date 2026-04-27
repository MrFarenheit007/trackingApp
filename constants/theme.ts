// FieldTrack Design System
// Modern, professional mobile UI for field employee tracking

export const Theme = {
  colors: {
    // Primary — Deep Indigo
    primary: "#4F46E5",
    primaryDark: "#3730A3",
    primaryDeep: "#312E81",
    primaryLight: "#818CF8",
    primarySurface: "#EEF2FF",

    // Secondary — Teal / Green
    secondary: "#0D9488",
    secondaryDark: "#0F766E",
    secondaryLight: "#2DD4BF",
    secondarySurface: "#F0FDFA",

    // Status
    success: "#16A34A",
    successLight: "#4ADE80",
    successSurface: "#F0FDF4",
    warning: "#D97706",
    warningSurface: "#FFFBEB",
    danger: "#DC2626",
    dangerSurface: "#FEF2F2",

    // Layout
    background: "#F4F6FF",
    surface: "#FFFFFF",
    surfaceElevated: "#F8FAFF",

    // Text
    textPrimary: "#1E1B4B",
    textSecondary: "#64748B",
    textTertiary: "#94A3B8",
    textInverse: "#FFFFFF",

    // Border
    border: "#E2E8F0",
    borderLight: "#F1F5F9",

    // Gradient arrays for LinearGradient
    gradientPrimary: ["#6366F1", "#4F46E5"] as const,
    gradientPrimaryDeep: ["#312E81", "#4F46E5"] as const,
    gradientHero: ["#312E81", "#4338CA", "#6366F1"] as const,
    gradientSecondary: ["#2DD4BF", "#0D9488"] as const,
    gradientSuccess: ["#4ADE80", "#16A34A"] as const,
    gradientDanger: ["#F87171", "#DC2626"] as const,
    gradientOrange: ["#FB923C", "#EA580C"] as const,
  },

  font: {
    size: {
      xs: 11,
      sm: 13,
      base: 15,
      md: 17,
      lg: 20,
      xl: 24,
      "2xl": 28,
      "3xl": 34,
      "4xl": 42,
    },
    weight: {
      regular: "400" as const,
      medium: "500" as const,
      semibold: "600" as const,
      bold: "700" as const,
      heavy: "800" as const,
    },
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    base: 16,
    lg: 20,
    xl: 24,
    "2xl": 32,
    "3xl": 40,
    "4xl": 48,
  },

  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    "2xl": 24,
    "3xl": 32,
    full: 9999,
  },

  shadow: {
    sm: {
      shadowColor: "#312E81",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 6,
      elevation: 2,
    },
    md: {
      shadowColor: "#312E81",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 4,
    },
    lg: {
      shadowColor: "#312E81",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.14,
      shadowRadius: 20,
      elevation: 8,
    },
    primary: {
      shadowColor: "#4F46E5",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.35,
      shadowRadius: 16,
      elevation: 8,
    },
    success: {
      shadowColor: "#16A34A",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.3,
      shadowRadius: 14,
      elevation: 6,
    },
    danger: {
      shadowColor: "#DC2626",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.3,
      shadowRadius: 14,
      elevation: 6,
    },
  },
};

// Legacy Colors export for backward compatibility
export const Colors = {
  light: {
    text: Theme.colors.textPrimary,
    background: Theme.colors.background,
    tint: Theme.colors.primary,
    icon: Theme.colors.textSecondary,
    tabIconDefault: Theme.colors.textTertiary,
    tabIconSelected: Theme.colors.primary,
  },
  dark: {
    text: "#ECEDEE",
    background: "#151718",
    tint: "#FFFFFF",
    icon: "#9BA1A6",
    tabIconDefault: "#9BA1A6",
    tabIconSelected: "#FFFFFF",
  },
};
