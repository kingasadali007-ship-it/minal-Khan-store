import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  reauthenticateWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { UserProfile } from '../types';
import { firestoreTracker } from '../utils/firestoreDebug';
import {
  ADMIN_PIN_COLLECTION,
  ADMIN_PIN_DOC_ID,
  ADMIN_PIN_DOC_PATH,
  StoredAdminPinConfig,
  createSaltedPinHash,
  verifySaltedPinHash,
  isValidPinFormat,
  isValidStoredPinConfig,
  OperationType,
  handleFirestoreError,
} from '../utils/adminSecurity';

export interface AdminAuthStatus {
  isConfigured: boolean;
  envManaged: boolean;
  sessionValid: boolean;
  error?: string;
}

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isFirebaseAdmin: boolean;
  adminEmail: string;
  adminPinVerified: boolean;
  adminAuthStatus: AdminAuthStatus | null;
  adminPinLockoutUntil: number | null;
  refreshAdminAuthStatus: () => Promise<AdminAuthStatus | null>;
  setupAdminPin: (pin: string) => Promise<{ ok: boolean; error?: string }>;
  verifyAdminPin: (pin: string) => Promise<{ ok: boolean; error?: string; attemptsLeft?: number }>;
  changeAdminPin: (currentPin: string, newPin: string) => Promise<{ ok: boolean; error?: string }>;
  reverifyGoogleForPinReset: () => Promise<{ ok: boolean; error?: string }>;
  exitAdminKeyMode: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  signUpWithEmail: (email: string, pass: string, name: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updateCustomerProfile: (data: Partial<UserProfile>) => Promise<void>;
  updateProfileData: (data: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const ADMIN_EMAIL = 'kingasadali007@gmail.com';
const MAX_PIN_ATTEMPTS = 5;
const PIN_LOCKOUT_MS = 5 * 60 * 1000; // 5 minutes
const PIN_LOCKOUT_STORAGE_KEY = 'mk_admin_pin_lockout';

interface LockoutState {
  attempts: number;
  lockedUntil: number;
}

function readLockoutState(): LockoutState {
  try {
    const raw = sessionStorage.getItem(PIN_LOCKOUT_STORAGE_KEY);
    if (!raw) return { attempts: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<LockoutState>;
    const attempts = Number(parsed.attempts) || 0;
    const lockedUntil = Number(parsed.lockedUntil) || 0;
    if (lockedUntil > 0 && Date.now() >= lockedUntil) {
      sessionStorage.removeItem(PIN_LOCKOUT_STORAGE_KEY);
      return { attempts: 0, lockedUntil: 0 };
    }
    return { attempts, lockedUntil };
  } catch {
    return { attempts: 0, lockedUntil: 0 };
  }
}

function writeLockoutState(state: LockoutState): void {
  try {
    if (state.attempts === 0 && state.lockedUntil === 0) {
      sessionStorage.removeItem(PIN_LOCKOUT_STORAGE_KEY);
    } else {
      sessionStorage.setItem(PIN_LOCKOUT_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore storage errors
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Admin PIN verification kept strictly in React memory (never persisted to localStorage)
  const [adminPinVerified, setAdminPinVerified] = useState<boolean>(false);
  const [adminAuthStatus, setAdminAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [adminPinLockoutUntil, setAdminPinLockoutUntil] = useState<number | null>(() => {
    const state = readLockoutState();
    return state.lockedUntil > Date.now() ? state.lockedUntil : null;
  });

  const cachedPinConfigRef = useRef<StoredAdminPinConfig | null>(null);
  const fetchingUidRef = useRef<string | null>(null);
  const activeUidRef = useRef<string | null>(null);

  // Purge any legacy client-side admin bypass flag from older builds
  useEffect(() => {
    try {
      localStorage.removeItem('minal_admin_key_session');
    } catch {
      // ignore
    }
  }, []);

  const isFirebaseAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  const fetchUserProfile = async (firebaseUser: User) => {
    if (fetchingUidRef.current === firebaseUser.uid && userProfile?.id === firebaseUser.uid) {
      return;
    }
    fetchingUidRef.current = firebaseUser.uid;
    try {
      const userDocRef = doc(db, 'users', firebaseUser.uid);
      firestoreTracker.logRead({
        collection: 'users',
        operation: 'getDoc',
        caller: 'AuthContext:fetchUserProfile',
        docCount: 1,
      });
      const snap = await getDoc(userDocRef);
      if (snap.exists()) {
        setUserProfile(snap.data() as UserProfile);
      } else {
        const newProfile: UserProfile = {
          id: firebaseUser.uid,
          name: firebaseUser.displayName || 'Customer',
          email: firebaseUser.email || '',
          phone: firebaseUser.phoneNumber || '',
          role: 'customer',
          createdAt: new Date().toISOString(),
          wishlist: [],
        };
        await setDoc(userDocRef, newProfile, { merge: true });
        setUserProfile(newProfile);
      }
    } catch (err) {
      console.error('Error fetching user profile:', err);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      // Reset in-memory admin PIN lock whenever the signed-in account changes
      if (activeUidRef.current !== (currentUser?.uid ?? null)) {
        activeUidRef.current = currentUser?.uid ?? null;
        cachedPinConfigRef.current = null;
        setAdminPinVerified(false);
        setAdminAuthStatus(null);
      }

      setUser(currentUser);
      if (currentUser) {
        await fetchUserProfile(currentUser);
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const loadPinConfigFromFirestore = useCallback(async (): Promise<{
    exists: boolean;
    config: StoredAdminPinConfig | null;
  }> => {
    try {
      const pinDocRef = doc(db, ADMIN_PIN_COLLECTION, ADMIN_PIN_DOC_ID);
      firestoreTracker.logRead({
        collection: ADMIN_PIN_COLLECTION,
        operation: 'getDoc',
        caller: 'AuthContext:loadPinConfig',
        docCount: 1,
      });
      const snap = await getDoc(pinDocRef);
      if (!snap.exists()) {
        cachedPinConfigRef.current = null;
        return { exists: false, config: null };
      }
      const raw = snap.data();
      if (!isValidStoredPinConfig(raw)) {
        cachedPinConfigRef.current = null;
        return { exists: false, config: null };
      }
      const config: StoredAdminPinConfig = {
        pinHash: raw.pinHash,
        pinSalt: raw.pinSalt,
        iterations: raw.iterations,
        algorithm: raw.algorithm,
      };
      cachedPinConfigRef.current = config;
      return { exists: true, config };
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, ADMIN_PIN_DOC_PATH);
    }
  }, []);

  const refreshAdminAuthStatus = useCallback(async (): Promise<AdminAuthStatus | null> => {
    if (!auth.currentUser || !isFirebaseAdmin) {
      cachedPinConfigRef.current = null;
      setAdminPinVerified(false);
      setAdminAuthStatus(null);
      return null;
    }

    try {
      const { exists } = await loadPinConfigFromFirestore();
      const status: AdminAuthStatus = {
        isConfigured: exists,
        envManaged: false,
        sessionValid: adminPinVerified,
      };
      setAdminAuthStatus(status);
      return status;
    } catch (err) {
      const message =
        err instanceof Error && err.message.includes('Missing or insufficient permissions')
          ? 'Your Google account does not have permission to access admin security settings.'
          : 'Could not read admin security settings from Firestore. Please check your connection and try again.';
      const status: AdminAuthStatus = {
        isConfigured: false,
        envManaged: false,
        sessionValid: false,
        error: message,
      };
      setAdminAuthStatus(status);
      return status;
    }
  }, [isFirebaseAdmin, adminPinVerified, loadPinConfigFromFirestore]);

  const setupAdminPin = useCallback(
    async (pin: string): Promise<{ ok: boolean; error?: string }> => {
      if (!auth.currentUser || !isFirebaseAdmin) {
        return { ok: false, error: 'Please sign in with your authorized Google admin account first.' };
      }
      if (!isValidPinFormat(pin)) {
        return { ok: false, error: 'Security PIN must be 4 to 6 digits.' };
      }
      try {
        const hashed = await createSaltedPinHash(pin);
        const pinDocRef = doc(db, ADMIN_PIN_COLLECTION, ADMIN_PIN_DOC_ID);
        await setDoc(pinDocRef, {
          pinHash: hashed.pinHash,
          pinSalt: hashed.pinSalt,
          iterations: hashed.iterations,
          algorithm: hashed.algorithm,
          updatedAt: serverTimestamp(),
          updatedBy: auth.currentUser.uid,
        });
        cachedPinConfigRef.current = hashed;
        writeLockoutState({ attempts: 0, lockedUntil: 0 });
        setAdminPinLockoutUntil(null);
        setAdminPinVerified(true);
        setAdminAuthStatus({ isConfigured: true, envManaged: false, sessionValid: true });
        return { ok: true };
      } catch (err) {
        console.error('Failed to save admin PIN:', err);
        try {
          handleFirestoreError(err, OperationType.WRITE, ADMIN_PIN_DOC_PATH);
        } catch {
          // formatted error logged above
        }
        return {
          ok: false,
          error:
            err instanceof Error && err.message.includes('Missing or insufficient permissions')
              ? 'Permission denied while saving Security PIN. Ensure Firestore rules are deployed and you are signed in with the authorized Google account.'
              : 'Could not save Security PIN to Firestore. Please try again.',
        };
      }
    },
    [isFirebaseAdmin]
  );

  const verifyAdminPin = useCallback(
    async (pin: string): Promise<{ ok: boolean; error?: string; attemptsLeft?: number }> => {
      if (!auth.currentUser || !isFirebaseAdmin) {
        return { ok: false, error: 'Please sign in with your authorized Google admin account first.' };
      }

      const lockout = readLockoutState();
      if (lockout.lockedUntil > Date.now()) {
        setAdminPinLockoutUntil(lockout.lockedUntil);
        const minsLeft = Math.max(1, Math.ceil((lockout.lockedUntil - Date.now()) / 60000));
        return {
          ok: false,
          error: `Too many incorrect attempts. Try again in ${minsLeft} minute${minsLeft === 1 ? '' : 's'}, or reset your PIN using Google Sign-In.`,
          attemptsLeft: 0,
        };
      }

      if (!isValidPinFormat(pin)) {
        return { ok: false, error: 'Enter your 4 to 6 digit Security PIN.' };
      }

      try {
        let config = cachedPinConfigRef.current;
        if (!config) {
          const loaded = await loadPinConfigFromFirestore();
          config = loaded.config;
        }
        if (!config) {
          setAdminAuthStatus({ isConfigured: false, envManaged: false, sessionValid: false });
          return { ok: false, error: 'No Security PIN is configured yet. Please create one.' };
        }

        const matched = await verifySaltedPinHash(pin, config);
        if (!matched) {
          const nextAttempts = lockout.attempts + 1;
          if (nextAttempts >= MAX_PIN_ATTEMPTS) {
            const lockedUntil = Date.now() + PIN_LOCKOUT_MS;
            writeLockoutState({ attempts: nextAttempts, lockedUntil });
            setAdminPinLockoutUntil(lockedUntil);
            return {
              ok: false,
              error: 'Too many incorrect attempts. PIN entry is paused for 5 minutes, or reset it with Google verification.',
              attemptsLeft: 0,
            };
          }
          writeLockoutState({ attempts: nextAttempts, lockedUntil: 0 });
          const attemptsLeft = MAX_PIN_ATTEMPTS - nextAttempts;
          return {
            ok: false,
            error: `Incorrect Security PIN. ${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} remaining.`,
            attemptsLeft,
          };
        }

        writeLockoutState({ attempts: 0, lockedUntil: 0 });
        setAdminPinLockoutUntil(null);
        setAdminPinVerified(true);
        setAdminAuthStatus({ isConfigured: true, envManaged: false, sessionValid: true });
        return { ok: true };
      } catch (err) {
        console.error('Failed to verify admin PIN:', err);
        return {
          ok: false,
          error: 'Could not verify Security PIN against Firestore. Please check your connection and try again.',
        };
      }
    },
    [isFirebaseAdmin, loadPinConfigFromFirestore]
  );

  const changeAdminPin = useCallback(
    async (currentPin: string, newPin: string): Promise<{ ok: boolean; error?: string }> => {
      if (!auth.currentUser || !isFirebaseAdmin) {
        return { ok: false, error: 'Please sign in with your authorized Google admin account first.' };
      }
      if (!isValidPinFormat(newPin)) {
        return { ok: false, error: 'New Security PIN must be 4 to 6 digits.' };
      }

      try {
        let config = cachedPinConfigRef.current;
        if (!config) {
          const loaded = await loadPinConfigFromFirestore();
          config = loaded.config;
        }
        if (config) {
          const matched = await verifySaltedPinHash(currentPin, config);
          if (!matched) {
            return { ok: false, error: 'Current Security PIN is incorrect.' };
          }
        }
        return await setupAdminPin(newPin);
      } catch (err) {
        console.error('Failed to change admin PIN:', err);
        return { ok: false, error: 'Could not update Security PIN. Please try again.' };
      }
    },
    [isFirebaseAdmin, loadPinConfigFromFirestore, setupAdminPin]
  );

  const reverifyGoogleForPinReset = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    const currentUser = auth.currentUser;
    if (!currentUser || !isFirebaseAdmin) {
      return { ok: false, error: 'Sign in with your authorized Google admin account first.' };
    }
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({
        prompt: 'select_account',
        login_hint: ADMIN_EMAIL,
      });
      const result = await reauthenticateWithPopup(currentUser, provider);
      const verifiedEmail = result.user.email?.toLowerCase();
      if (!result.user.emailVerified || verifiedEmail !== ADMIN_EMAIL.toLowerCase()) {
        return {
          ok: false,
          error: `Please verify using the authorized admin email (${ADMIN_EMAIL}).`,
        };
      }
      writeLockoutState({ attempts: 0, lockedUntil: 0 });
      setAdminPinLockoutUntil(null);
      return { ok: true };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        return { ok: false, error: 'Google verification popup was closed.' };
      }
      if (code === 'auth/unauthorized-domain') {
        return {
          ok: false,
          error: `Domain "${window.location.hostname}" is not authorized in Firebase Console → Authentication → Settings → Authorized domains.`,
        };
      }
      return { ok: false, error: 'Could not complete Google re-verification. Please try again.' };
    }
  }, [isFirebaseAdmin]);

  const exitAdminKeyMode = useCallback(async () => {
    cachedPinConfigRef.current = null;
    setAdminPinVerified(false);
    setAdminAuthStatus((prev) => (prev ? { ...prev, sessionValid: false } : null));
  }, []);

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const res = await signInWithPopup(auth, provider);
    if (res.user) {
      await fetchUserProfile(res.user);
    }
  };

  const loginWithEmail = async (email: string, pass: string) => {
    const res = await signInWithEmailAndPassword(auth, email, pass);
    if (res.user) {
      await fetchUserProfile(res.user);
    }
  };

  const signUpWithEmail = async (email: string, pass: string, name: string) => {
    const res = await createUserWithEmailAndPassword(auth, email, pass);
    if (res.user) {
      await updateProfile(res.user, { displayName: name });
      const newProfile: UserProfile = {
        id: res.user.uid,
        name,
        email,
        role: 'customer',
        createdAt: new Date().toISOString(),
        wishlist: [],
      };
      await setDoc(doc(db, 'users', res.user.uid), newProfile);
      setUserProfile(newProfile);
    }
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const logout = async () => {
    await exitAdminKeyMode();
    await signOut(auth);
    setUserProfile(null);
  };

  const updateCustomerProfile = async (data: Partial<UserProfile>) => {
    if (!user) return;
    // Prevent self-assigning admin role via client profile updates
    const { role: _ignoredRole, ...safeUpdates } = data;
    const userDocRef = doc(db, 'users', user.uid);
    await setDoc(userDocRef, safeUpdates, { merge: true });
    setUserProfile((prev) => (prev ? { ...prev, ...safeUpdates } : null));
  };

  // Strict server-aligned admin check: verified authorized Google email only
  const isAdmin = isFirebaseAdmin;

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        isAdmin,
        isFirebaseAdmin,
        adminEmail: ADMIN_EMAIL,
        adminPinVerified,
        adminAuthStatus,
        adminPinLockoutUntil,
        refreshAdminAuthStatus,
        setupAdminPin,
        verifyAdminPin,
        changeAdminPin,
        reverifyGoogleForPinReset,
        exitAdminKeyMode,
        signInWithGoogle,
        loginWithEmail,
        signInWithEmail: loginWithEmail,
        signUpWithEmail,
        resetPassword,
        logout,
        signOutUser: logout,
        updateCustomerProfile,
        updateProfileData: updateCustomerProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
