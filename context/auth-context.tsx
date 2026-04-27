import {
    FirebaseAuthTypes,
    signOut as firebaseSignOut,
    getAuth,
    onAuthStateChanged,
    sendPasswordResetEmail,
    signInWithEmailAndPassword,
} from "@react-native-firebase/auth";
import {
    doc,
    getDoc,
    getFirestore,
    setDoc,
} from "@react-native-firebase/firestore";
import React, {
    createContext,
    ReactNode,
    useContext,
    useEffect,
    useState,
} from "react";

// ─── Reactotron helper (no-op in prod) ───────────────────────────────────────
function tron(name: string, payload?: object) {
  if (!__DEV__) return;
  const t = (console as any).tron;
  if (t?.display) {
    t.display({
      name: `🔐 Auth: ${name}`,
      value: payload ?? {},
      preview: name,
    });
  }
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  employeeId: string;
  role: string;
  department?: string;
  phone?: string;
}

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: FirebaseAuthTypes.User | null;
  profile: UserProfile | null;
  employeeName: string;
  employeeId: string;
  employeeRole: string;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  isLoading: true,
  user: null,
  profile: null,
  employeeName: "",
  employeeId: "",
  employeeRole: "",
  signIn: async () => {},
  signOut: async () => {},
  forgotPassword: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const db = getFirestore();

  useEffect(() => {
    tron("onAuthStateChanged → listening");
    const unsub = onAuthStateChanged(getAuth(), async (fbUser) => {
      tron("onAuthStateChanged → fired", {
        uid: fbUser?.uid ?? null,
        email: fbUser?.email ?? null,
        isLoggedIn: !!fbUser,
      });
      setUser(fbUser);
      if (fbUser) {
        try {
          const userRef = doc(db, "users", fbUser.uid);
          tron("Firestore: getDoc users/" + fbUser.uid);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const profileData = {
              uid: fbUser.uid,
              ...(snap.data() as Omit<UserProfile, "uid">),
            };
            tron("Firestore: profile found", profileData);
            setProfile(profileData);
          } else {
            // Auto-create profile for admin-provisioned accounts
            const basic: UserProfile = {
              uid: fbUser.uid,
              email: fbUser.email ?? "",
              name:
                fbUser.displayName ?? fbUser.email?.split("@")[0] ?? "Employee",
              employeeId: `EMP-${fbUser.uid.slice(0, 6).toUpperCase()}`,
              role: "Field Employee",
            };
            tron("Firestore: no profile found → auto-creating", basic);
            await setDoc(userRef, basic);
            setProfile(basic);
          }
        } catch (err: any) {
          tron("Firestore: profile fetch FAILED", {
            code: err?.code,
            message: err?.message,
          });
          // Fallback if Firestore is unreachable (e.g. first offline boot)
          setProfile({
            uid: fbUser.uid,
            email: fbUser.email ?? "",
            name: fbUser.displayName ?? "Employee",
            employeeId: `EMP-${fbUser.uid.slice(0, 6).toUpperCase()}`,
            role: "Field Employee",
          });
        }
      } else {
        setProfile(null);
      }
      setIsLoading(false);
    });
    return unsub;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: !!user,
        isLoading,
        user,
        profile,
        employeeName: profile?.name ?? "",
        employeeId: profile?.employeeId ?? "",
        employeeRole: profile?.role ?? "",
        signIn: async (email, password) => {
          tron("signInWithEmailAndPassword → attempt", { email });
          try {
            const cred = await signInWithEmailAndPassword(
              getAuth(),
              email,
              password,
            );
            tron("signInWithEmailAndPassword → SUCCESS", {
              uid: cred.user.uid,
              email: cred.user.email,
            });
          } catch (err: any) {
            tron("signInWithEmailAndPassword → FAILED", {
              code: err?.code,
              message: err?.message,
            });
            throw err;
          }
        },
        signOut: async () => {
          tron("signOut → attempt");
          await firebaseSignOut(getAuth());
          tron("signOut → OK");
        },
        forgotPassword: async (email) => {
          tron("sendPasswordResetEmail → attempt", { email });
          await sendPasswordResetEmail(getAuth(), email);
          tron("sendPasswordResetEmail → OK");
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
