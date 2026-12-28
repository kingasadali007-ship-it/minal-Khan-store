import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { UserProfile } from '../types';
import { firestoreTracker } from '../utils/firestoreDebug';

interface AdminAuthStatus {
  isConfigured: boolean;
  envManaged: boolean;
  sessionValid: boolean;
}

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isFirebaseAdmin: boolean;
  adminPinVerified: boolean;
  adminAuthToken: string | null;
  adminAuthStatus: AdminAuthStatus | null;
  refreshAdminAuthStatus: () => Promise<AdminAuthStatus | null>;
  setupAdminCredentials: (password: string, pin: string) => Promise<{ ok: boolean; error?: string }>;
  loginAdminCredentials: (password: string, pin: string) => Promise<{ ok: boolean; error?: string }>;
  changeAdminCredentials: (
    currentPassword: string,
    currentPin: string,
    newPassword: string,
    newPin: string
  ) => Promise<{ ok: boolean; error?: string }>;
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

const ADMIN_EMAIL = 'kingasadali007@gmail.com';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Admin Password + separate PIN session token kept strictly in React memory (never localStorage)
  const [adminAuthToken, setAdminAuthToken] = useState<string | null>(null);
  const [adminPinVerified, setAdminPinVerified] = useState<boolean>(false);
  const [adminAuthStatus, setAdminAuthStatus] = useState<AdminAuthStatus | null>(null);

  const fetchingUidRef = React.useRef<string | null>(null);

  // Purge any legacy client-side admin bypass flag from older builds
  useEffect(() => {
    try {
      localStorage.removeItem('minal_admin_key_session');
    } catch {
      // ignore
    }
  }, []);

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

  const refreshAdminAuthStatus = useCallback(async (): Promise<AdminAuthStatus | null> => {
    try {
      const res = await fetch('/api/admin/auth/status', {
        headers: adminAuthToken ? { Authorization: `Bearer ${adminAuthToken}` } : {},
      });
      if (!res.ok) return null;
      const data = (await res.json()) as AdminAuthStatus;
      setAdminAuthStatus(data);
      if (!data.sessionValid && adminPinVerified) {
        setAdminPinVerified(false);
        setAdminAuthToken(null);
      }
      return data;
    } catch {
      return null;
    }
  }, [adminAuthToken, adminPinVerified]);

  const setupAdminCredentials = async (password: string, pin: string) => {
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
      setAdminAuthStatus({ isConfigured: true, envManaged: false, sessionValid: true });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to connect to authentication server.' };
    }
  };

  const loginAdminCredentials = async (password: string, pin: string) => {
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
        isConfigured: true,
        envManaged: prev?.envManaged ?? false,
        sessionValid: true,
      }));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to connect to authentication server.' };
    }
  };

  const changeAdminCredentials = async (
    currentPassword: string,
    currentPin: string,
    newPassword: string,
    newPin: string
  ) => {
    if (!adminAuthToken) {
      return { ok: false, error: 'Admin PIN session is not active.' };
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
  };

  const exitAdminKeyMode = async () => {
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
    setAdminAuthToken(null);
    setAdminPinVerified(false);
  };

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

  const isFirebaseAdmin =
    user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() || userProfile?.role === 'admin';

  // Full admin access requires verified Admin Password + separate PIN session
  const isAdmin = adminPinVerified || isFirebaseAdmin;

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        isAdmin,
        isFirebaseAdmin,
        adminPinVerified,
        adminAuthToken,
        adminAuthStatus,
        refreshAdminAuthStatus,
        setupAdminCredentials,
        loginAdminCredentials,
        changeAdminCredentials,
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
