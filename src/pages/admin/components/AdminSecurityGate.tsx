import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  ArrowLeft,
  AlertTriangle,
  LogOut,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { BrandLogo } from '../../../components/BrandLogo';

interface AdminSecurityGateProps {
  onExitAdmin: () => void;
}

export const AdminSecurityGate: React.FC<AdminSecurityGateProps> = ({ onExitAdmin }) => {
  const {
    user,
    loading: authLoading,
    isFirebaseAdmin,
    adminEmail,
    adminAuthStatus,
    adminPinLockoutUntil,
    refreshAdminAuthStatus,
    setupAdminPin,
    verifyAdminPin,
    reverifyGoogleForPinReset,
    signInWithGoogle,
    logout,
  } = useAuth();

  const [checkingPin, setCheckingPin] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resettingPin, setResettingPin] = useState(false);
  const [forceResetMode, setForceResetMode] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [showPin, setShowPin] = useState(false);

  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  useEffect(() => {
    let active = true;
    if (!isFirebaseAdmin) {
      setCheckingPin(false);
      setForceResetMode(false);
      return;
    }
    (async () => {
      setCheckingPin(true);
      setError('');
      await refreshAdminAuthStatus();
      if (active) setCheckingPin(false);
    })();
    return () => {
      active = false;
    };
  }, [isFirebaseAdmin, user?.uid, refreshAdminAuthStatus]);

  const isSetupMode =
    isFirebaseAdmin &&
    !adminAuthStatus?.error &&
    (forceResetMode || (adminAuthStatus !== null && !adminAuthStatus.isConfigured));

  const isLockedOut = Boolean(adminPinLockoutUntil && adminPinLockoutUntil > Date.now());
  const lockoutMinutes = isLockedOut
    ? Math.max(1, Math.ceil(((adminPinLockoutUntil || 0) - Date.now()) / 60000))
    : 0;

  const handleGoogleSignIn = async () => {
    setError('');
    setInfoMessage('');
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setError('Sign-in popup was closed. Please try again.');
      } else if (code === 'auth/popup-blocked') {
        setError('Your browser blocked the sign-in popup. Please allow popups for this site and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setError(
          `This domain ("${window.location.hostname}") is not yet authorized in Firebase Authentication. Add it under Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else {
        setError('Could not complete Google Sign-In. Please check your internet connection and try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSwitchAccount = async () => {
    setError('');
    setInfoMessage('');
    setPin('');
    setConfirmPin('');
    setForceResetMode(false);
    await logout();
  };

  const handleSetupPinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    if (!/^\d{4,6}$/.test(pin)) {
      setError('Security PIN must be 4 to 6 digits.');
      return;
    }
    if (pin !== confirmPin) {
      setError('PIN confirmation does not match.');
      return;
    }
    setSubmitting(true);
    const result = await setupAdminPin(pin);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error || 'Could not save Security PIN.');
    } else {
      setForceResetMode(false);
    }
  };

  const handleVerifyPinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    if (!/^\d{4,6}$/.test(pin)) {
      setError('Enter your 4 to 6 digit Security PIN.');
      return;
    }
    setSubmitting(true);
    const result = await verifyAdminPin(pin);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error || 'Incorrect Security PIN.');
      setPin('');
    }
  };

  const handleForgotPinReset = async () => {
    setError('');
    setInfoMessage('');
    setResettingPin(true);
    const result = await reverifyGoogleForPinReset();
    setResettingPin(false);
    if (!result.ok) {
      setError(result.error || 'Could not verify your Google account.');
      return;
    }
    setPin('');
    setConfirmPin('');
    setForceResetMode(true);
    setInfoMessage('Google account verified. Create a new 4–6 digit Security PIN below.');
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#faf7f2] flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Subtle metallic rose-gold radial ambience */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          background:
            'radial-gradient(circle at 50% 20%, rgba(216, 150, 130, 0.22), transparent 55%)',
        }}
      />

      <div className="relative z-10 w-full max-w-md bg-[#141210] rounded-3xl border border-[#D89682]/30 shadow-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-4">
          <BrandLogo variant="light" size="md" showWordmark showTagline />
          <div className="w-full h-px bg-gradient-to-r from-transparent via-[#D89682]/40 to-transparent" />
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#D89682]">
            <ShieldCheck className="w-4 h-4" />
            <span>
              {!user
                ? 'Authorized Admin Sign-In'
                : !isFirebaseAdmin
                ? 'Access Restricted'
                : isSetupMode
                ? forceResetMode
                  ? 'Reset Security PIN'
                  : 'Create Admin Security PIN'
                : 'Enter Security PIN'}
            </span>
          </div>
          <p className="text-xs text-stone-400 leading-relaxed max-w-sm">
            {!user
              ? 'Sign in with your authorized Google admin account to manage products, orders, payments, and store settings.'
              : !isFirebaseAdmin
              ? `This control panel is restricted exclusively to ${adminEmail}.`
              : isSetupMode
              ? 'Set a 4–6 digit Security PIN. It is stored as an encrypted salted hash in Firestore for second-step protection.'
              : 'Enter your 4–6 digit Security PIN to unlock the MINAL KHAN control panel.'}
          </p>
        </div>

        {authLoading || checkingPin ? (
          <div className="py-10 flex flex-col items-center gap-3 text-stone-400">
            <Loader2 className="w-6 h-6 animate-spin text-[#D89682]" />
            <span className="text-xs">Checking Firebase admin access…</span>
          </div>
        ) : !user ? (
          /* STEP 1: Google Sign-In via Firebase Auth */
          <div className="space-y-4">
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs leading-relaxed">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="w-full py-3.5 px-5 rounded-xl bg-gold-gradient text-[#0A0A0A] font-bold text-xs uppercase tracking-[0.16em] btn-gold-shimmer transform-gpu transition-transform active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2.5 cursor-pointer"
            >
              {signingIn ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#0A0A0A"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"
                  />
                </svg>
              )}
              <span>{signingIn ? 'Signing in…' : 'Continue with Google'}</span>
            </button>

            <p className="text-[11px] text-center text-stone-500 leading-relaxed">
              Protected by Firebase Authentication &amp; Cloud Firestore Security Rules.
            </p>
          </div>
        ) : !isFirebaseAdmin ? (
          /* STEP 1B: Signed in with unauthorized Google account */
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <div className="space-y-1">
                <p className="font-semibold text-amber-100">Unauthorized Account</p>
                <p className="leading-relaxed">
                  You are currently signed in as <strong className="text-[#faf7f2]">{user.email}</strong>
                  {!user.emailVerified ? ' (unverified email)' : ''}. Only the verified admin email ({adminEmail}) can unlock this panel.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSwitchAccount}
              className="w-full py-3 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-[#D89682]/35 text-xs font-bold uppercase tracking-[0.14em] text-[#faf7f2] flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-[#D89682]" />
              <span>Sign Out &amp; Switch Account</span>
            </button>
          </div>
        ) : adminAuthStatus?.error ? (
          /* Firestore read error fallback with retry */
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span className="leading-relaxed">{adminAuthStatus.error}</span>
            </div>

            <button
              type="button"
              onClick={async () => {
                setCheckingPin(true);
                await refreshAdminAuthStatus();
                setCheckingPin(false);
              }}
              className="w-full py-3 px-4 rounded-xl bg-gold-gradient text-[#0A0A0A] text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Connection</span>
            </button>
          </div>
        ) : (
          /* STEP 2: Firestore-backed Security PIN Setup or Unlock */
          <div className="space-y-4">
            <div className="px-3.5 py-2.5 rounded-xl bg-[#D89682]/10 border border-[#D89682]/30 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-[#D89682] shrink-0" />
                <span className="text-[#F5C7B8] truncate">{user.email}</span>
              </div>
              <button
                type="button"
                onClick={handleSwitchAccount}
                className="text-[10px] font-semibold uppercase tracking-wider text-stone-400 hover:text-[#faf7f2] shrink-0 cursor-pointer"
              >
                Sign out
              </button>
            </div>

            {infoMessage && (
              <div className="p-3 rounded-xl bg-[#D89682]/12 border border-[#D89682]/30 text-[#F5C7B8] text-xs">
                {infoMessage}
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium">
                {error}
              </div>
            )}

            <form
              onSubmit={isSetupMode ? handleSetupPinSubmit : handleVerifyPinSubmit}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-300">
                  <KeyRound className="w-3.5 h-3.5 text-[#D89682]" />
                  <span>{isSetupMode ? 'Create Security PIN (4–6 digits)' : 'Security PIN'}</span>
                </label>
                <div className="relative">
                  <input
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    maxLength={6}
                    required
                    autoFocus
                    disabled={!isSetupMode && isLockedOut}
                    value={pin}
                    onChange={(e) => {
                      setPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                      setError('');
                    }}
                    placeholder="••••"
                    autoComplete="off"
                    className="w-full px-4 py-3 pr-11 rounded-xl bg-[#0A0A0A] border border-white/15 focus:border-[#D89682] text-sm tracking-[0.45em] font-mono text-[#faf7f2] placeholder-stone-600 outline-none transition-colors disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#D89682] cursor-pointer"
                    aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {isSetupMode && (
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-300">
                    Confirm Security PIN
                  </label>
                  <input
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={confirmPin}
                    onChange={(e) => {
                      setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                      setError('');
                    }}
                    placeholder="••••"
                    autoComplete="off"
                    className="w-full px-4 py-3 rounded-xl bg-[#0A0A0A] border border-white/15 focus:border-[#D89682] text-sm tracking-[0.45em] font-mono text-[#faf7f2] placeholder-stone-600 outline-none transition-colors"
                  />
                </div>
              )}

              {!isSetupMode && isLockedOut && (
                <p className="text-[11px] text-amber-300">
                  PIN entry paused for ~{lockoutMinutes} minute{lockoutMinutes === 1 ? '' : 's'} after multiple failed attempts.
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || (!isSetupMode && isLockedOut)}
                className="w-full py-3.5 rounded-xl bg-gold-gradient text-[#0A0A0A] font-bold text-xs uppercase tracking-[0.18em] btn-gold-shimmer transform-gpu transition-transform active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isSetupMode ? 'Save PIN & Unlock Panel' : 'Verify PIN & Unlock'}</span>
              </button>
            </form>

            {!isSetupMode ? (
              <div className="text-center pt-1">
                <button
                  type="button"
                  disabled={resettingPin}
                  onClick={handleForgotPinReset}
                  className="text-[11px] text-stone-400 hover:text-[#F5C7B8] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {resettingPin ? 'Verifying Google account…' : 'Forgot PIN? Reset with Google'}
                </button>
              </div>
            ) : forceResetMode ? (
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setForceResetMode(false);
                    setError('');
                    setInfoMessage('');
                    setPin('');
                    setConfirmPin('');
                  }}
                  className="text-[11px] text-stone-400 hover:text-[#F5C7B8] transition-colors cursor-pointer"
                >
                  Cancel PIN Reset
                </button>
              </div>
            ) : null}
          </div>
        )}

        <button
          type="button"
          onClick={onExitAdmin}
          className="w-full flex items-center justify-center gap-1.5 text-xs text-stone-400 hover:text-[#D89682] transition-colors pt-1 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Storefront</span>
        </button>
      </div>
    </div>
  );
};
