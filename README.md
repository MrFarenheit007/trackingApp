# FieldTrack

A mobile app for businesses that need to track field employees — where they are, when they checked in, and proof they were actually there. Built with React Native, Expo, and Firebase.

---

## The Problem

A lot of small and mid-sized businesses still manage field teams through WhatsApp messages and manual timesheets. It works until it doesn't — disputes over hours, no paper trail, no way to verify a visit happened. I wanted something self-contained that a field team could use from day one without any training.

---

## What the App Does

Employees log in and get a dashboard showing their status, today's summary, and their current location. From there they can check in (which locks their GPS position and starts a session), upload photo proof of a visit with a note, or view their full activity history for the day.

Every action — check-in, check-out, photo upload — writes a timestamped record to Firestore with the GPS coordinates attached. Nothing is stored locally and nothing can be backdated.

---

## Stack

React Native 0.81 with the New Architecture enabled, Expo SDK 54 in a bare ejected workflow, Firebase Auth + Firestore + Storage (v24 modular API), TypeScript throughout.

File-based routing via Expo Router keeps the screen structure readable in the folder tree. The whole navigation setup is just files in the `app/` directory — no manually wired navigator stacks.

---

## How the Firebase layer is structured

All Firestore calls live in `services/firestore.ts` and `services/storage.ts`. Nothing in the UI touches Firebase directly — screens call service functions and get back typed results. This made it easy to add logging and error handling in one place without scattering try/catch blocks across every screen.

Auth state lives in a React context (`context/auth-context.tsx`) that wraps the whole app. The context runs `onAuthStateChanged` on mount, resolves the user's Firestore profile, and exposes an `isLoading` flag that the root layout uses to hold the splash screen until Firebase is ready.

```ts
// auth-context.tsx — waiting for Firebase before showing any screen
useEffect(() => {
  const unsub = onAuthStateChanged(getAuth(), async (fbUser) => {
    if (fbUser) {
      const snap = await getDoc(doc(db, "users", fbUser.uid));
      setProfile(snap.data() as UserProfile);
    }
    setUser(fbUser);
    setIsLoading(false);
  });
  return unsub;
}, []);
```

```ts
// services/firestore.ts — modular API, typed, no direct Firestore calls in screens
export async function startSession(
  uid: string,
  location: LocationPoint,
  note: string,
) {
  const ref = await addDoc(collection(db, "sessions"), {
    uid,
    startTime: Timestamp.now(),
    startLocation: location,
    status: "active",
    date: todayStr(),
  });
  return ref.id;
}
```

---

## GPS and location handling

On the check-in screen, location permission is requested once and then `getCurrentPositionAsync` is called at high accuracy. The raw coordinates are reverse-geocoded with `reverseGeocodeAsync` to build a human-readable address from street number, street name, district, and city — skipping the POI/business name that the geocoder sometimes returns at the top level.

The same GPS flow runs in the upload screen — coordinates are fetched on mount and attached to the Firestore record when the photo is submitted, so every upload has a real lat/lng even if the employee doesn't think about it.

---

## Data model

```
users/{uid}
  name, email, role, createdAt

sessions/{sessionId}
  uid, startTime, endTime, startLocation, endLocation, date, status

visits/{visitId}
  uid, sessionId, type, timestamp, date,
  location, notes, photoUrl, lat, lng

locationPings/{pingId}
  uid, sessionId, timestamp, lat, lng, accuracy
```

Security rules are scoped per user — every read and write checks `request.auth.uid` against the document's `uid` field. Employees cannot access each other's data.

---

## Screens

| Screen         | What it does                                         |
| -------------- | ---------------------------------------------------- |
| Login          | Email/password auth, password reset                  |
| Dashboard      | Today's stats, status, live location, quick actions  |
| Check In / Out | GPS lock, session start/end, optional note           |
| Upload Proof   | Camera or gallery, notes, GPS attached automatically |
| Live Tracking  | Active route and live location                       |
| Activity Logs  | Full visit history                                   |
| Profile        | Employee details, sign out                           |

---

## Roadmap

- [ ] Admin web dashboard — map view of all active employees
- [ ] Push notifications for missed check-ins
- [ ] Offline mode with Firestore local persistence
- [ ] CSV / PDF export for payroll and audit
- [ ] iOS App Store release

---

## License

Private. Contact the repository owner for commercial licensing or white-label enquiries.

---

## Why I Built This

I was looking for a straightforward solution to a problem a lot of small-to-medium businesses face: you have team members working in the field and you need to know where they checked in, at what time, with some kind of proof. The existing tools were either too bloated, too expensive, or required a massive backend setup.

So I built FieldTrack from scratch — a clean, focused mobile app that does exactly what field teams need without the noise.

---

## What It Does

- **Check In / Check Out** — employees tap once to start or end their day. GPS coordinates and a reverse-geocoded address are captured automatically at that moment.
- **Visit Logging** — every check-in and check-out is stored as a visit with timestamp, location, optional notes, and session metadata.
- **Photo Proof Uploads** — field employees can take a photo or pick one from their gallery, add notes, and upload it as proof of a site visit. Real GPS coordinates are attached to every upload.
- **Live Route Tracking** — a dedicated tracking tab shows the employee's active route and live location.
- **Activity Logs** — a full history of visits, check-ins, and uploads sorted by date.
- **Profile Management** — each employee has a profile tied to their Firebase Auth account.
- **Secure Auth** — email/password login with Firebase Auth, password reset built in, and per-user Firestore security rules so no employee can read or write another's data.

---

## Screens

| Screen         | Description                                                   |
| -------------- | ------------------------------------------------------------- |
| Login          | Email/password sign-in and password reset                     |
| Dashboard      | Greeting, today's stats, quick actions, live location preview |
| Check In / Out | One-tap check-in with GPS lock and optional note              |
| Upload Proof   | Camera/gallery photo upload with GPS and notes                |
| Live Tracking  | Real-time route and location tracking                         |
| Activity Logs  | Full history of all visits and sessions                       |
| Profile        | Employee profile and sign-out                                 |

---

## Tech Stack

| Layer        | Technology                                   |
| ------------ | -------------------------------------------- |
| Framework    | React Native 0.81 (New Architecture enabled) |
| App platform | Expo SDK 54, bare/ejected workflow           |
| Navigation   | Expo Router v6 (file-based)                  |
| Auth         | Firebase Auth v24 (modular API)              |
| Database     | Cloud Firestore v24 (modular API)            |
| Storage      | Firebase Storage v24 (modular API)           |
| Location     | expo-location                                |
| Camera       | expo-image-picker                            |
| Animations   | react-native-reanimated v4                   |
| Debugging    | Reactotron                                   |
| Language     | TypeScript                                   |

---

## Project Structure

```
app/
  _layout.tsx          # Root layout — auth provider, splash control
  login.tsx            # Login screen
  checkin.tsx          # Check in / out modal
  upload.tsx           # Upload proof modal
  (tabs)/
    index.tsx          # Dashboard / home
    tracking.tsx       # Live route tracking
    logs.tsx           # Activity logs
    profile.tsx        # Employee profile
context/
  auth-context.tsx     # Firebase Auth state, user profile, sign-in/out
services/
  firestore.ts         # All Firestore operations (sessions, visits, pings)
  storage.ts           # Firebase Storage upload helpers
constants/
  theme.ts             # Design system — colours, spacing, shadows, typography
assets/
  images/              # App icon, splash, adaptive icon layers
android/               # Ejected Android native project
```

---

## Firebase Data Model

```
users/{uid}
  name, email, role, createdAt

sessions/{sessionId}
  uid, startTime, endTime, startLocation, endLocation, date, status

visits/{visitId}
  uid, sessionId, type (check-in | check-out | visit),
  timestamp, date, title, location, notes, photoUrl, lat, lng

locationPings/{pingId}
  uid, sessionId, timestamp, lat, lng, accuracy
```

Security rules enforce that every user can only read and write their own documents. No employee can access another's sessions or visits.

---

## Getting Started

### Prerequisites

- Node.js 18+
- Android Studio (for Android) or Xcode (for iOS)
- Firebase project with Auth, Firestore, and Storage enabled
- `adb` available in PATH for Android device installs

### Install dependencies

```bash
npm install
```

### Firebase setup

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable **Authentication** → Email/Password
3. Enable **Firestore Database**
4. Enable **Storage**
5. Download `google-services.json` and place it at `android/app/google-services.json`
6. Paste the Firestore Security Rules below into the Firebase Console → Firestore → Rules tab

### Firestore Security Rules

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /sessions/{sessionId} {
      allow read: if request.auth != null && resource.data.uid == request.auth.uid;
      allow create: if request.auth != null && request.resource.data.uid == request.auth.uid;
      allow update: if request.auth != null && resource.data.uid == request.auth.uid;
    }
    match /visits/{visitId} {
      allow read: if request.auth != null && resource.data.uid == request.auth.uid;
      allow create: if request.auth != null && request.resource.data.uid == request.auth.uid;
    }
    match /locationPings/{pingId} {
      allow read: if request.auth != null && resource.data.uid == request.auth.uid;
      allow create: if request.auth != null && request.resource.data.uid == request.auth.uid;
    }
  }
}
```

### Run in development

Start Metro bundler:

```bash
npx expo start --clear
```

For Android, in a separate terminal:

```bash
adb reverse tcp:8081 tcp:8081
adb reverse tcp:9090 tcp:9090   # Reactotron
```

### Build APK (Android)

```bash
npm run build:android       # Gradle build only
npm run install:android     # Install APK to connected device
npm run rebuild:android     # Full clean + build + install
```

---

## Architecture Decisions

**Why bare/ejected instead of Expo Go?**
React Native Firebase requires native modules — it cannot run in the Expo Go sandbox. Ejecting gives full control over the Android and iOS native projects while keeping Expo's tooling for everything else.

**Why Firebase modular API?**
The namespaced API (`firebase.auth()`, `firestore().collection()`) is deprecated in v22+. The whole app uses the newer tree-shakeable modular imports (`getAuth()`, `collection(db, ...)`) so it stays forward-compatible and produces smaller bundles.

**Why file-based routing with Expo Router?**
It keeps the navigation structure visible in the folder layout, makes deep linking trivial to configure, and removes the boilerplate of manually wiring up a navigator stack for every new screen.

**Why Reactotron over standard React DevTools for Firebase inspection?**
Firebase's native SDK bypasses the JavaScript networking layer entirely — standard network inspectors see nothing. Manual Reactotron logging points on every Firebase call give full visibility into what's being sent and received during development without any production overhead.

---

## Build Notes

The Android project includes a Gradle task in `android/app/build.gradle` that cleans the CMake `.cxx` cache before every native clean. This prevents a stale cache issue that causes silent build failures. If you ever encounter `NoSuchMethodError` or similar native crashes after dependency changes, run:

```bash
npm run clean:android
npm run build:android
```

---

## Roadmap

- [ ] Admin web dashboard to view all employees' live locations on a map
- [ ] Push notifications for missed check-ins
- [ ] Offline support with Firestore local persistence
- [ ] iOS production build and App Store submission
- [ ] Export visit logs to CSV / PDF reports

---

## License

Private — all rights reserved. Contact the repository owner for licensing enquiries.

---
