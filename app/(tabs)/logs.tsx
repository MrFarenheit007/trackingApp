import { Theme } from "@/constants/theme";
import { useAuth } from "@/context/auth-context";
import { getVisitsForDate, VisitDoc } from "@/services/firestore";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ── Build a 7-day chip row centered on today ────────────────────────────────────────────
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function buildWeek() {
  const today = new Date();
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - i)); // last 7 days, today is last
    const isToday = i === 6;
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return {
      label: DAY_LABELS[d.getDay()],
      date: String(d.getDate()),
      isoDate: `${y}-${m}-${dd}`,
      today: isToday,
    };
  });
}

const WEEK = buildWeek();

type LogType = "check-in" | "visit" | "break" | "check-out";

const TYPE_CONF: Record<LogType, { icon: string; color: string; bg: string }> =
  {
    "check-in": {
      icon: "log-in-outline",
      color: Theme.colors.success,
      bg: Theme.colors.successSurface,
    },
    visit: {
      icon: "location-outline",
      color: Theme.colors.primary,
      bg: Theme.colors.primarySurface,
    },
    break: {
      icon: "cafe-outline",
      color: Theme.colors.warning,
      bg: Theme.colors.warningSurface,
    },
    "check-out": {
      icon: "log-out-outline",
      color: Theme.colors.danger,
      bg: Theme.colors.dangerSurface,
    },
  };

export default function LogsScreen() {
  const { user } = useAuth();
  const [selectedDay, setSelectedDay] = useState(6); // today (last in array)
  const [logs, setLogs] = useState<VisitDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    const isoDate = WEEK[selectedDay].isoDate;
    getVisitsForDate(user.uid, isoDate)
      .then(setLogs)
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, [user, selectedDay]);

  const visitCount = logs.filter((l) => l.type === "visit").length;
  const photoCount = logs.filter((l) => l.photoUrl).length;

  const summary = [
    {
      icon: "location-outline" as const,
      label: "Visits",
      value: String(visitCount),
      color: Theme.colors.primary,
    },
    {
      icon: "camera-outline" as const,
      label: "Photos",
      value: String(photoCount),
      color: Theme.colors.secondary,
    },
    {
      icon: "time-outline" as const,
      label: "Entries",
      value: String(logs.length),
      color: Theme.colors.warning,
    },
    {
      icon: "map-outline" as const,
      label: "GPS",
      value: logs.filter((l) => l.lat !== null).length > 0 ? "✓" : "-",
      color: Theme.colors.danger,
    },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <LinearGradient
        colors={Theme.colors.gradientPrimaryDeep}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Activity Logs</Text>
        <TouchableOpacity style={styles.filterBtn}>
          <Ionicons name="filter" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Date Selector */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.datesRow}
          style={styles.datesScroll}
        >
          {WEEK.map((d, idx) => (
            <TouchableOpacity
              key={idx}
              onPress={() => setSelectedDay(idx)}
              style={[
                styles.dateChip,
                selectedDay === idx && styles.dateChipActive,
              ]}
            >
              <Text
                style={[
                  styles.dateDay,
                  selectedDay === idx && styles.dateTxtActive,
                ]}
              >
                {d.label}
              </Text>
              <Text
                style={[
                  styles.dateNum,
                  selectedDay === idx && styles.dateTxtActive,
                ]}
              >
                {d.date}
              </Text>
              {d.today && (
                <View
                  style={[
                    styles.todayDot,
                    selectedDay === idx && styles.todayDotActive,
                  ]}
                />
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Summary strip */}
        <View style={[styles.summaryStrip, Theme.shadow.sm]}>
          {summary.map((s, i) => (
            <View
              key={i}
              style={[
                styles.summaryItem,
                i < summary.length - 1 && styles.summaryBorder,
              ]}
            >
              <Ionicons name={s.icon} size={15} color={s.color} />
              <Text style={[styles.summaryVal, { color: s.color }]}>
                {s.value}
              </Text>
              <Text style={styles.summaryLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Timeline */}
        <Text style={styles.timelineTitle}>Timeline</Text>
        <View style={styles.timeline}>
          {loading ? (
            <ActivityIndicator
              color={Theme.colors.primary}
              style={{ marginTop: 24 }}
            />
          ) : logs.length === 0 ? (
            <View style={[styles.logCard, Theme.shadow.sm]}>
              <Text
                style={{
                  color: Theme.colors.textTertiary,
                  fontSize: Theme.font.size.sm,
                }}
              >
                No activity recorded for this day.
              </Text>
            </View>
          ) : (
            logs.map((log, idx) => {
              const logType =
                (log.type as LogType) in TYPE_CONF
                  ? (log.type as LogType)
                  : "visit";
              const conf = TYPE_CONF[logType];
              const timeLabel = log.timestamp
                ? log.timestamp.toDate().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "";
              return (
                <View key={log.id} style={styles.timelineRow}>
                  {/* Left: dot + connector */}
                  <View style={styles.tlLeft}>
                    <View
                      style={[
                        styles.tlDot,
                        { backgroundColor: conf.bg, borderColor: conf.color },
                      ]}
                    >
                      <Ionicons
                        name={conf.icon as any}
                        size={11}
                        color={conf.color}
                      />
                    </View>
                    {idx < logs.length - 1 && <View style={styles.tlLine} />}
                  </View>

                  {/* Right: card */}
                  <View style={[styles.logCard, Theme.shadow.sm]}>
                    <View style={styles.logCardTop}>
                      <View style={styles.logCardLeft}>
                        <Text style={styles.logTitle}>{log.title}</Text>
                        <View style={styles.logLocRow}>
                          <Ionicons
                            name="location-outline"
                            size={11}
                            color={Theme.colors.textTertiary}
                          />
                          <Text style={styles.logLoc}>{log.location}</Text>
                        </View>
                      </View>
                      <View style={styles.logCardRight}>
                        <Text style={styles.logTime}>{timeLabel}</Text>
                        {log.photoUrl && (
                          <View style={styles.photoBadge}>
                            <Ionicons
                              name="camera"
                              size={10}
                              color={Theme.colors.secondary}
                            />
                            <Text style={styles.photoBadgeTxt}>Photo</Text>
                          </View>
                        )}
                      </View>
                    </View>
                    {!!log.notes && (
                      <Text style={styles.logNotes}>{log.notes}</Text>
                    )}
                    {log.photoUrl && (
                      <View style={styles.photoRow}>
                        <View style={styles.photoThumb}>
                          <Ionicons
                            name="image-outline"
                            size={18}
                            color={Theme.colors.textTertiary}
                          />
                        </View>
                        <Text style={styles.photoHint}>
                          1 photo attached · tap to view
                        </Text>
                      </View>
                    )}
                  </View>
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
  safe: { flex: 1, backgroundColor: Theme.colors.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Theme.spacing.base,
    paddingTop: 16,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: Theme.font.size.xl,
    fontWeight: Theme.font.weight.bold,
    color: "#FFFFFF",
  },
  filterBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 32 },
  // Date selector
  datesScroll: { maxHeight: 80 },
  datesRow: {
    paddingHorizontal: Theme.spacing.base,
    paddingVertical: Theme.spacing.md,
    gap: 8,
  },
  dateChip: {
    width: 50,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: Theme.radius.lg,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1.5,
    borderColor: Theme.colors.borderLight,
    gap: 3,
    ...Theme.shadow.sm,
  },
  dateChipActive: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  dateDay: {
    fontSize: Theme.font.size.xs,
    fontWeight: Theme.font.weight.semibold,
    color: Theme.colors.textTertiary,
  },
  dateNum: {
    fontSize: Theme.font.size.base,
    fontWeight: Theme.font.weight.bold,
    color: Theme.colors.textPrimary,
  },
  dateTxtActive: { color: "#FFFFFF" },
  todayDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Theme.colors.primary,
  },
  todayDotActive: { backgroundColor: "rgba(255,255,255,0.8)" },
  // Summary
  summaryStrip: {
    flexDirection: "row",
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    marginHorizontal: Theme.spacing.base,
    marginBottom: Theme.spacing.lg,
    paddingVertical: 12,
  },
  summaryItem: {
    flex: 1,
    alignItems: "center",
    gap: 3,
  },
  summaryBorder: {
    borderRightWidth: 1,
    borderRightColor: Theme.colors.borderLight,
  },
  summaryVal: {
    fontSize: Theme.font.size.base,
    fontWeight: Theme.font.weight.bold,
  },
  summaryLabel: {
    fontSize: Theme.font.size.xs,
    color: Theme.colors.textTertiary,
    fontWeight: Theme.font.weight.medium,
  },
  // Timeline
  timelineTitle: {
    fontSize: Theme.font.size.md,
    fontWeight: Theme.font.weight.bold,
    color: Theme.colors.textPrimary,
    paddingHorizontal: Theme.spacing.base,
    marginBottom: Theme.spacing.md,
  },
  timeline: {
    paddingHorizontal: Theme.spacing.base,
  },
  timelineRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 4,
  },
  tlLeft: {
    alignItems: "center",
    width: 28,
    paddingTop: 2,
  },
  tlDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
  },
  tlLine: {
    flex: 1,
    width: 1.5,
    backgroundColor: Theme.colors.border,
    marginTop: 4,
    marginBottom: -4,
    minHeight: 20,
  },
  logCard: {
    flex: 1,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.md,
    marginBottom: 12,
  },
  logCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 4,
  },
  logCardLeft: { flex: 1 },
  logCardRight: { alignItems: "flex-end", gap: 5 },
  logTitle: {
    fontSize: Theme.font.size.base,
    fontWeight: Theme.font.weight.semibold,
    color: Theme.colors.textPrimary,
  },
  logLocRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: 3,
  },
  logLoc: {
    fontSize: Theme.font.size.sm,
    color: Theme.colors.textTertiary,
  },
  logTime: {
    fontSize: Theme.font.size.sm,
    fontWeight: Theme.font.weight.medium,
    color: Theme.colors.textSecondary,
  },
  photoBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Theme.colors.secondarySurface,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Theme.radius.full,
  },
  photoBadgeTxt: {
    fontSize: 10,
    fontWeight: Theme.font.weight.semibold,
    color: Theme.colors.secondary,
  },
  logNotes: {
    fontSize: Theme.font.size.sm,
    color: Theme.colors.textSecondary,
    marginTop: 6,
    lineHeight: 18,
  },
  photoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 10,
    padding: 10,
    backgroundColor: Theme.colors.background,
    borderRadius: Theme.radius.md,
  },
  photoThumb: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: Theme.colors.borderLight,
    justifyContent: "center",
    alignItems: "center",
  },
  photoHint: {
    fontSize: Theme.font.size.sm,
    color: Theme.colors.textTertiary,
  },
});
