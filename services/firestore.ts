import type { FirebaseFirestoreTypes } from "@react-native-firebase/firestore";
import {
    addDoc,
    collection,
    doc,
    limit as fsLimit,
    getDoc,
    getDocs,
    getFirestore,
    orderBy,
    query,
    setDoc,
    Timestamp,
    updateDoc,
    where,
} from "@react-native-firebase/firestore";

const db = getFirestore();

// ─── Dev tracing via Reactotron ───────────────────────────────────────────────
// console.tron is attached in reactotron.config.ts only when __DEV__ is true.
// Calling tron() in production is a no-op because the guard below returns early.
function tron(name: string, payload?: object) {
  if (!__DEV__) return;
  const t = (console as any).tron;
  if (t?.display) {
    t.display({
      name: `🔥 Firestore: ${name}`,
      value: payload ?? {},
      preview: name,
    });
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

export const todayStr = () => new Date().toISOString().slice(0, 10);

// ─── Types ────────────────────────────────────────────────────────────────────

export interface LocationPoint {
  lat: number;
  lng: number;
  address: string;
}

export interface SessionDoc {
  id?: string;
  uid: string;
  date: string;
  checkInTime: FirebaseFirestoreTypes.Timestamp;
  checkOutTime: FirebaseFirestoreTypes.Timestamp | null;
  checkInLocation: LocationPoint;
  checkOutLocation: LocationPoint | null;
  checkInNote: string;
  status: "active" | "completed";
  totalMinutes: number | null;
}

export interface VisitDoc {
  id?: string;
  uid: string;
  sessionId: string;
  timestamp: FirebaseFirestoreTypes.Timestamp;
  date: string;
  type: "check-in" | "check-out" | "visit" | "break";
  title: string;
  location: string;
  notes: string;
  photoUrl: string | null;
  lat: number | null;
  lng: number | null;
}

// ─── Sessions ─────────────────────────────────────────────────────────────────

/** Creates a new active session and returns its Firestore ID. */
export async function startSession(
  uid: string,
  location: LocationPoint,
  note: string,
): Promise<string> {
  tron("startSession", { uid, location, note });
  const sessionRef = doc(collection(db, "sessions"));
  const data: Omit<SessionDoc, "id"> = {
    uid,
    date: todayStr(),
    checkInTime: Timestamp.now(),
    checkOutTime: null,
    checkInLocation: location,
    checkOutLocation: null,
    checkInNote: note,
    status: "active",
    totalMinutes: null,
  };
  await setDoc(sessionRef, data);
  tron("startSession → OK", { sessionId: sessionRef.id });
  return sessionRef.id;
}

/** Marks an active session as completed. */
export async function endSession(
  sessionId: string,
  location: LocationPoint,
): Promise<void> {
  tron("endSession", { sessionId, location });
  const sessionRef = doc(db, "sessions", sessionId);
  const snap = await getDoc(sessionRef);
  const data = snap.data() as SessionDoc;
  const checkOut = new Date();
  const totalMinutes = Math.round(
    (checkOut.getTime() - data.checkInTime.toDate().getTime()) / 60000,
  );
  await updateDoc(sessionRef, {
    checkOutTime: Timestamp.fromDate(checkOut),
    checkOutLocation: location,
    status: "completed",
    totalMinutes,
  });
  tron("endSession → OK", { sessionId, totalMinutes });
}

/** Returns the active session for today, or null if none. */
export async function getActiveSession(
  uid: string,
): Promise<SessionDoc | null> {
  tron("getActiveSession", { uid, date: todayStr() });
  const snap = await getDocs(
    query(
      collection(db, "sessions"),
      where("uid", "==", uid),
      where("date", "==", todayStr()),
      where("status", "==", "active"),
      fsLimit(1),
    ),
  );
  if (snap.empty) {
    tron("getActiveSession → null");
    return null;
  }
  const session = {
    id: snap.docs[0].id,
    ...(snap.docs[0].data() as Omit<SessionDoc, "id">),
  };
  tron("getActiveSession → found", {
    sessionId: session.id,
    status: session.status,
  });
  return session;
}

/** Returns today's stats for the dashboard. */
export async function getTodayStats(uid: string): Promise<{
  visits: number;
  hoursStr: string;
  activeSessionId: string | null;
}> {
  const today = todayStr();

  const [sessSnap, visitsSnap] = await Promise.all([
    getDocs(
      query(
        collection(db, "sessions"),
        where("uid", "==", uid),
        where("date", "==", today),
        fsLimit(1),
      ),
    ),
    getDocs(
      query(
        collection(db, "visits"),
        where("uid", "==", uid),
        where("date", "==", today),
        where("type", "==", "visit"),
      ),
    ),
  ]);

  let totalMinutes = 0;
  let activeSessionId: string | null = null;

  if (!sessSnap.empty) {
    const sess = sessSnap.docs[0].data() as SessionDoc;
    if (sess.status === "active") {
      activeSessionId = sessSnap.docs[0].id;
      totalMinutes = Math.round(
        (Date.now() - sess.checkInTime.toDate().getTime()) / 60000,
      );
    } else if (sess.status === "completed" && sess.totalMinutes) {
      totalMinutes = sess.totalMinutes;
    }
  }

  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const hoursStr =
    totalMinutes === 0 ? "0m" : hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

  tron("getTodayStats → OK", {
    visits: visitsSnap.size,
    hoursStr,
    activeSessionId,
  });
  return { visits: visitsSnap.size, hoursStr, activeSessionId };
}

// ─── Visits / Activity Log ────────────────────────────────────────────────────

/** Adds an activity entry (check-in, visit, check-out, break). */
export async function addVisit(visit: Omit<VisitDoc, "id">): Promise<string> {
  tron("addVisit", { type: visit.type, title: visit.title, date: visit.date });
  const visitRef = await addDoc(collection(db, "visits"), visit);
  tron("addVisit → OK", { visitId: visitRef.id });
  return visitRef.id;
}

/** Returns all activity entries for a given date, ordered by time. */
export async function getVisitsForDate(
  uid: string,
  date: string,
): Promise<VisitDoc[]> {
  tron("getVisitsForDate", { uid, date });
  const snap = await getDocs(
    query(
      collection(db, "visits"),
      where("uid", "==", uid),
      where("date", "==", date),
      orderBy("timestamp", "asc"),
    ),
  );
  const visits = snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<VisitDoc, "id">),
  }));
  tron("getVisitsForDate → OK", { count: visits.length });
  return visits;
}

/** Returns the most recent N activity entries for the dashboard. */
export async function getRecentActivity(
  uid: string,
  limit = 5,
): Promise<VisitDoc[]> {
  tron("getRecentActivity", { uid, limit });
  const snap = await getDocs(
    query(
      collection(db, "visits"),
      where("uid", "==", uid),
      orderBy("timestamp", "desc"),
      fsLimit(limit),
    ),
  );
  const activity = snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<VisitDoc, "id">),
  }));
  tron("getRecentActivity → OK", { count: activity.length });
  return activity;
}

// ─── Location Pings ───────────────────────────────────────────────────────────

/** Writes a GPS location ping during an active tracking session. */
export async function addLocationPing(
  uid: string,
  sessionId: string,
  lat: number,
  lng: number,
  speed: number | null,
): Promise<void> {
  tron("addLocationPing", { uid, sessionId, lat, lng, speed });
  await addDoc(collection(db, "locationPings"), {
    uid,
    sessionId,
    lat,
    lng,
    speed,
    timestamp: Timestamp.now(),
  });
}
