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
  StoredAdminSecurityConfig,
  createSaltedCredentialsHash,
  verifySaltedCredentialsHash,
  isValidPasswordFormat,
  isValidPinFormat,
  isValidStoredSecurityConfig,
  OperationType,
  handleFirestoreError,
} from '../utils/adminSecurity';

export type AdminAuthMode = 'server' | 'firebase';

export interface AdminAuthStatus {
  mode: AdminAuthMode;
  isConfigured: boolean;
  envManaged: boolean;
  sessionValid: boolean;
  requiresGoogleAuth?: boolean;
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
  adminAuthToken: string | null;
  adminAuthStatus: AdminAuthStatus | null;
  adminPinLockoutUntil: number | null;
  refreshAdminAuthStatus: () => Promise<AdminAuthStatus | null>;
  setupAdminCredentials: (password: string, pin: string) => Promise<{ ok: boolean; error?: string }>;
  loginAdminCredentials: (password: string, pin: string) => Promise<{ ok: boolean; error?: string }>;
  changeAdminCredentials: (
    currentPassword: string,
    currentPin: string,
    newPassword: string,
    newPin: string
  ) => Promise<{ ok: boolean; error?: string }>;
  reverifyGoogleForCredentialReset: () => Promise<{ ok: boolean; error?: string }>;
  exitAdminKeyMode: () => Promise<void>;
  signInWithGoogle: (loginHint?: string) => Promise<void>;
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
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 5 * 60 * 1000;
const LOCKOUT_STORAGE_KEY = 'mk_admin_creds_lockout';

interface LockoutState {
  attempts: number;
  lockedUntil: number;
}

function readLockoutState(): LockoutState {
  try {
    const raw = sessionStorage.getItem(LOCKOUT_STORAGE_KEY);
    if (!raw) return { attempts: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<LockoutState>;
    const attempts = Number(parsed.attempts) || 0;
    const lockedUntil = Number(parsed.lockedUntil) || 0;
    if (lockedUntil > 0 && Date.now() >= lockedUntil) {
      sessionStorage.removeItem(LOCKOUT_STORAGE_KEY);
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
      sessionStorage.removeItem(LOCKOUT_STORAGE_KEY);
    } else {
      sessionStorage.setItem(LOCKOUT_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore storage errors
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Admin Password + separate PIN session kept strictly in React memory (never localStorage)
  const [adminAuthToken, setAdminAuthToken] = useState<string | null>(null);
  const [adminPinVerified, setAdminPinVerified] = useState<boolean>(false);
  const [adminAuthStatus, setAdminAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [adminPinLockoutUntil, setAdminPinLockoutUntil] = useState<number | null>(() => {
    const state = readLockoutState();
    return state.lockedUntil > Date.now() ? state.lockedUntil : null;
  });

  const cachedCredsRef = useRef<StoredAdminSecurityConfig | null>(null);
  const fetchingUidRef = useRef<string | null>(null);
  const activeUidRef = useRef<string | null>(null);
  const adminAuthTokenRef = useRef<string | null>(null);
  adminAuthTokenRef.current = adminAuthToken;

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
      if (activeUidRef.current !== (currentUser?.uid ?? null)) {
        activeUidRef.current = currentUser?.uid ?? null;
        cachedCredsRef.current = null;
        if (!adminAuthTokenRef.current) {
          setAdminPinVerified(false);
        }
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

  const loadCredsFromFirestore = useCallback(async (): Promise<{
    exists: boolean;
    hasPassword: boolean;
    config: StoredAdminSecurityConfig | null;
  }> => {
    try {
      const docRef = doc(db, ADMIN_PIN_COLLECTION, ADMIN_PIN_DOC_ID);
      firestoreTracker.logRead({
        collection: ADMIN_PIN_COLLECTION,
        operation: 'getDoc',
        caller: 'AuthContext:loadAdminSecurityConfig',
        docCount: 1,
      });
      const snap = await getDoc(docRef);
      if (!snap.exists()) {
        cachedCredsRef.current = null;
        return { exists: false, hasPassword: false, config: null };
      }
      const raw = snap.data();
      if (!isValidStoredSecurityConfig(raw)) {
        cachedCredsRef.current = null;
        return { exists: false, hasPassword: false, config: null };
      }
      const config: StoredAdminSecurityConfig = {
        passwordHash: raw.passwordHash,
        passwordSalt: raw.passwordSalt,
        pinHash: raw.pinHash,
        pinSalt: raw.pinSalt,
        iterations: raw.iterations,
        algorithm: raw.algorithm,
      };
      cachedCredsRef.current = config;
      return {
        exists: true,
        hasPassword: Boolean(config.passwordHash && config.passwordSalt),
        config,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, ADMIN_PIN_DOC_PATH);
    }
  }, []);

  const probeServerAuthStatus = useCallback(async (): Promise<AdminAuthStatus | null> => {
    // Skip backend probe on static Cloudflare Pages production domain to avoid unnecessary failed requests
    if (typeof window !== 'undefined') {
      const host = window.location.hostname.toLowerCase();
      if (host === 'minalkhan.store' || host === 'www.minalkhan.store' || host.endsWith('.pages.dev')) {
        return null;
      }
    }
    try {
      const res = await fetch('/api/admin/auth/status', {
        headers: adminAuthToken ? { Authorization: `Bearer ${adminAuthToken}` } : {},
      });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        return null;
      }
      const data = (await res.json()) as {
        isConfigured?: boolean;
        envManaged?: boolean;
        sessionValid?: boolean;
      };
      if (typeof data.isConfigured !== 'boolean') return null;
      return {
        mode: 'server',
        isConfigured: data.isConfigured,
        envManaged: Boolean(data.envManaged),
        sessionValid: Boolean(data.sessionValid),
      };
    } catch {
      return null;
    }
  }, [adminAuthToken]);

  const refreshAdminAuthStatus = useCallback(async (): Promise<AdminAuthStatus | null> => {
    // 1. Prefer backend server verification when running on a Node/Express host
    const serverStatus = await probeServerAuthStatus();
    if (serverStatus) {
      setAdminAuthStatus(serverStatus);
      if (!serverStatus.sessionValid && adminPinVerified && adminAuthToken) {
        setAdminPinVerified(false);
        setAdminAuthToken(null);
      }
      return serverStatus;
    }

    // 2. Static host (e.g. minalkhan.store): fall back to Firebase-protected Password + PIN verification
    const currentUser = auth.currentUser;
    const verifiedAdmin = Boolean(
      currentUser &&
        currentUser.emailVerified &&
        currentUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
    );

    if (!verifiedAdmin) {
      const fallbackStatus: AdminAuthStatus = {
        mode: 'firebase',
        isConfigured: true,
        envManaged: false,
        sessionValid: false,
        requiresGoogleAuth: true,
      };
      setAdminAuthStatus(fallbackStatus);
      setAdminPinVerified(false);
      return fallbackStatus;
    }

    try {
      const { exists, hasPassword } = await loadCredsFromFirestore();
      const status: AdminAuthStatus = {
        mode: 'firebase',
        isConfigured: exists && hasPassword,
        envManaged: false,
        sessionValid: adminPinVerified,
        requiresGoogleAuth: false,
      };
      setAdminAuthStatus(status);
      return status;
    } catch (err) {
      const message =
        err instanceof Error && err.message.includes('Missing or insufficient permissions')
          ? 'Your Google account does not have permission to read admin security settings.'
          : 'Could not read admin security settings from Firestore. Please check your connection and retry.';
      const status: AdminAuthStatus = {
        mode: 'firebase',
        isConfigured: false,
        envManaged: false,
        sessionValid: false,
        requiresGoogleAuth: false,
        error: message,
      };
      setAdminAuthStatus(status);
      return status;
    }
  }, [probeServerAuthStatus, adminPinVerified, adminAuthToken, loadCredsFromFirestore]);

  const setupAdminCredentials = useCallback(
    async (password: string, pin: string): Promise<{ ok: boolean; error?: string }> => {
      if (!isValidPasswordFormat(password)) {
        return { ok: false, error: 'Admin password must be at least 8 characters long.' };
      }
      if (!isValidPinFormat(pin)) {
        return { ok: false, error: 'Admin PIN must be 4 to 6 digits.' };
      }

      if (adminAuthStatus?.mode === 'server') {
        try {
          const res = await fetch('/api/admin/auth/setup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password, pin }),
          });
          const data = await res.json();
          if (!res.ok) {
            return { ok: false, error: data.error || 'Could not save admin credentials.' };
          }
          setAdminAuthToken(data.token);
          setAdminPinVerified(true);
          setAdminAuthStatus({
            mode: 'server',
            isConfigured: true,
            envManaged: false,
            sessionValid: true,
          });
          return { ok: true };
        } catch {
          return { ok: false, error: 'Unable to reach authentication server.' };
        }
      }

      // Firebase-backed static host mode (minalkhan.store)
      if (!auth.currentUser || !isFirebaseAdmin) {
        return {
          ok: false,
          error: `Please sign in with your authorized Google admin account (${ADMIN_EMAIL}) first.`,
        };
      }

      try {
        const hashed = await createSaltedCredentialsHash(password, pin);
        const docRef = doc(db, ADMIN_PIN_COLLECTION, ADMIN_PIN_DOC_ID);
        await setDoc(docRef, {
          passwordHash: hashed.passwordHash,
          passwordSalt: hashed.passwordSalt,
          pinHash: hashed.pinHash,
          pinSalt: hashed.pinSalt,
          iterations: hashed.iterations,
          algorithm: hashed.algorithm,
          updatedAt: serverTimestamp(),
          updatedBy: auth.currentUser.uid,
        });
        cachedCredsRef.current = hashed;
        writeLockoutState({ attempts: 0, lockedUntil: 0 });
        setAdminPinLockoutUntil(null);
        setAdminPinVerified(true);
        setAdminAuthStatus({
          mode: 'firebase',
          isConfigured: true,
          envManaged: false,
          sessionValid: true,
          requiresGoogleAuth: false,
        });
        return { ok: true };
      } catch (err) {
        console.error('Failed to save admin credentials:', err);
        try {
          handleFirestoreError(err, OperationType.WRITE, ADMIN_PIN_DOC_PATH);
        } catch {
          // structured error already logged
        }
        return {
          ok: false,
          error:
            err instanceof Error && err.message.includes('Missing or insufficient permissions')
              ? 'Permission denied saving admin credentials. Confirm Firestore rules are deployed and you are signed in with your authorized Google account.'
              : 'Could not save Admin Password & PIN to Firestore. Please try again.',
        };
      }
    },
    [adminAuthStatus?.mode, isFirebaseAdmin]
  );

  const loginAdminCredentials = useCallback(
    async (password: string, pin: string): Promise<{ ok: boolean; error?: string }> => {
      if (!password || !pin) {
        return { ok: false, error: 'Enter both your Admin Password and separate Security PIN.' };
      }

      if (adminAuthStatus?.mode === 'server') {
        try {
          const res = await fetch('/api/admin/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password, pin }),
          });
          const data = await res.json();
          if (!res.ok) {
            return { ok: false, error: data.error || 'Invalid password or PIN.' };
          }
          setAdminAuthToken(data.token);
          setAdminPinVerified(true);
          setAdminAuthStatus((prev) => ({
            mode: 'server',
            isConfigured: true,
            envManaged: prev?.envManaged ?? false,
            sessionValid: true,
          }));
          return { ok: true };
        } catch {
          return { ok: false, error: 'Unable to reach authentication server.' };
        }
      }

      // Firebase-backed static host mode (minalkhan.store)
      if (!auth.currentUser || !isFirebaseAdmin) {
        return {
          ok: false,
          error: `On ${window.location.hostname}, please sign in with your authorized Google admin account (${ADMIN_EMAIL}) first so your Password & PIN can be verified securely.`,
        };
      }

      const lockout = readLockoutState();
      if (lockout.lockedUntil > Date.now()) {
        setAdminPinLockoutUntil(lockout.lockedUntil);
        const minsLeft = Math.max(1, Math.ceil((lockout.lockedUntil - Date.now()) / 60000));
        return {
          ok: false,
          error: `Too many incorrect attempts. Try again in ${minsLeft} minute${minsLeft === 1 ? '' : 's'}, or reset credentials via Google verification.`,
        };
      }

      try {
        let config = cachedCredsRef.current;
        if (!config) {
          const loaded = await loadCredsFromFirestore();
          config = loaded.config;
        }
        if (!config || !config.passwordHash || !config.passwordSalt) {
          setAdminAuthStatus({
            mode: 'firebase',
            isConfigured: false,
            envManaged: false,
            sessionValid: false,
            requiresGoogleAuth: false,
          });
          return { ok: false, error: 'Complete initial Admin Password & PIN setup first.' };
        }

        const matched = await verifySaltedCredentialsHash(password, pin, config);
        if (!matched) {
          const nextAttempts = lockout.attempts + 1;
          if (nextAttempts >= MAX_ATTEMPTS) {
            const lockedUntil = Date.now() + LOCKOUT_MS;
            writeLockoutState({ attempts: nextAttempts, lockedUntil });
            setAdminPinLockoutUntil(lockedUntil);
            return {
              ok: false,
              error: 'Too many failed attempts. Login is paused for 5 minutes, or verify with Google to reset.',
            };
          }
          writeLockoutState({ attempts: nextAttempts, lockedUntil: 0 });
          const left = MAX_ATTEMPTS - nextAttempts;
          return {
            ok: false,
            error: `Invalid Admin Password or Security PIN. ${left} attempt${left === 1 ? '' : 's'} remaining.`,
          };
        }

        writeLockoutState({ attempts: 0, lockedUntil: 0 });
        setAdminPinLockoutUntil(null);
        setAdminPinVerified(true);
        setAdminAuthStatus({
          mode: 'firebase',
          isConfigured: true,
          envManaged: false,
          sessionValid: true,
          requiresGoogleAuth: false,
        });
        return { ok: true };
      } catch (err) {
        console.error('Failed to verify admin credentials:', err);
        return {
          ok: false,
          error: 'Could not verify Admin Password & PIN against Firestore. Please try again.',
        };
      }
    },
    [adminAuthStatus?.mode, isFirebaseAdmin, loadCredsFromFirestore]
  );

  const changeAdminCredentials = useCallback(
    async (
      currentPassword: string,
      currentPin: string,
      newPassword: string,
      newPin: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (adminAuthStatus?.mode === 'server') {
        if (!adminAuthToken) {
          return { ok: false, error: 'Admin session is not active.' };
        }
        try {
          const res = await fetch('/api/admin/auth/change-credentials', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${adminAuthToken}`,
            },
            body: JSON.stringify({ currentPassword, currentPin, newPassword, newPin }),
          });
          const data = await res.json();
          if (!res.ok) {
            return { ok: false, error: data.error || 'Failed to update credentials.' };
          }
          return { ok: true };
        } catch {
          return { ok: false, error: 'Unable to reach authentication server.' };
        }
      }

      if (!auth.currentUser || !isFirebaseAdmin) {
        return { ok: false, error: 'Please sign in with your authorized Google admin account first.' };
      }

      try {
        let config = cachedCredsRef.current;
        if (!config) {
          const loaded = await loadCredsFromFirestore();
          config = loaded.config;
        }
        if (config && config.passwordHash && config.passwordSalt) {
          const matched = await verifySaltedCredentialsHash(currentPassword, currentPin, config);
          if (!matched) {
            return { ok: false, error: 'Current Admin Password or Security PIN is incorrect.' };
          }
        }
        return await setupAdminCredentials(newPassword, newPin);
      } catch (err) {
        console.error('Failed to update admin credentials:', err);
        return { ok: false, error: 'Could not update credentials. Please try again.' };
      }
    },
    [adminAuthStatus?.mode, adminAuthToken, isFirebaseAdmin, loadCredsFromFirestore, setupAdminCredentials]
  );

  const reverifyGoogleForCredentialReset = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    const currentUser = auth.currentUser;
    if (!currentUser || !isFirebaseAdmin) {
      return { ok: false, error: `Sign in with ${ADMIN_EMAIL} first.` };
    }
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account', login_hint: ADMIN_EMAIL });
      const result = await reauthenticateWithPopup(currentUser, provider);
      if (
        !result.user.emailVerified ||
        result.user.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()
      ) {
        return { ok: false, error: `Please verify using ${ADMIN_EMAIL}.` };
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
          error: `Domain "${window.location.hostname}" is not yet authorized in Firebase Authentication. Add it under Firebase Console → Authentication → Settings → Authorized domains.`,
        };
      }
      return { ok: false, error: 'Could not complete Google verification. Please try again.' };
    }
  }, [isFirebaseAdmin]);

  const exitAdminKeyMode = useCallback(async () => {
    if (adminAuthToken) {
      try {
        await fetch('/api/admin/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminAuthToken}` },
        });
      } catch {
        // ignore network errors on logout
      }
    }
    cachedCredsRef.current = null;
    setAdminAuthToken(null);
    setAdminPinVerified(false);
    setAdminAuthStatus((prev) => (prev ? { ...prev, sessionValid: false } : null));
  }, [adminAuthToken]);

  const signInWithGoogle = async (loginHint?: string) => {
    const provider = new GoogleAuthProvider();
    const params: Record<string, string> = { prompt: 'select_account' };
    if (loginHint && loginHint.trim()) {
      params.login_hint = loginHint.trim();
    }
    provider.setCustomParameters(params);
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
    const { role: _ignoredRole, ...safeUpdates } = data;
    const userDocRef = doc(db, 'users', user.uid);
    await setDoc(userDocRef, safeUpdates, { merge: true });
    setUserProfile((prev) => (prev ? { ...prev, ...safeUpdates } : null));
  };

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
        adminAuthToken,
        adminAuthStatus,
        adminPinLockoutUntil,
        refreshAdminAuthStatus,
        setupAdminCredentials,
        loginAdminCredentials,
        changeAdminCredentials,
        reverifyGoogleForCredentialReset,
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
