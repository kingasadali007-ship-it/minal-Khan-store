import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Lock,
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
    setupAdminCredentials,
    loginAdminCredentials,
    reverifyGoogleForCredentialReset,
    signInWithGoogle,
    logout,
  } = useAuth();

  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [forceResetMode, setForceResetMode] = useState(false);
  const [error, setError] = useState('');
  const [googleError, setGoogleError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPin, setShowPin] = useState(false);

  // Unlock fields (original two-step Admin Password + separate Security PIN)
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');

  // First-run setup / reset confirm fields
  const [confirmPassword, setConfirmPassword] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setChecking(true);
      await refreshAdminAuthStatus();
      if (active) setChecking(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshAdminAuthStatus, user?.uid, isFirebaseAdmin]);

  const isFirebaseMode = adminAuthStatus?.mode === 'firebase';
  const needsGoogleForVerification = Boolean(isFirebaseMode && !isFirebaseAdmin);
  const hasFirestoreError = Boolean(isFirebaseMode && isFirebaseAdmin && adminAuthStatus?.error);

  const isSetupMode =
    !needsGoogleForVerification &&
    !hasFirestoreError &&
    adminAuthStatus !== null &&
    (forceResetMode || !adminAuthStatus.isConfigured);

  const isLockedOut = Boolean(
    isFirebaseMode && adminPinLockoutUntil && adminPinLockoutUntil > Date.now()
  );
  const lockoutMinutes = isLockedOut
    ? Math.max(1, Math.ceil(((adminPinLockoutUntil || 0) - Date.now()) / 60000))
    : 0;

  const handleGoogleSignIn = async () => {
    setGoogleError('');
    setError('');
    setInfoMessage('');
    setGoogleBusy(true);
    try {
      await signInWithGoogle(adminEmail);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setGoogleError('Sign-in popup was closed. Please try again.');
      } else if (code === 'auth/popup-blocked') {
        setGoogleError(
          'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        const host = window.location.hostname;
        setGoogleError(
          `Domain "${host}" is not yet authorized in Firebase Authentication. Add "${host}" (and "www.minalkhan.store" if used) in Firebase Console → Authentication → Settings → Authorized domains, then refresh and sign in again.`
        );
      } else {
        setGoogleError(
          'Could not complete Google Sign-In. Please check your internet connection and try again.'
        );
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleSwitchAccount = async () => {
    setError('');
    setGoogleError('');
    setInfoMessage('');
    setForceResetMode(false);
    setPassword('');
    setPin('');
    setConfirmPassword('');
    setConfirmPin('');
    await logout();
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    if (password.length < 8) {
      setError('Admin password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!/^\d{4,6}$/.test(pin)) {
      setError('Admin PIN must be 4 to 6 digits.');
      return;
    }
    if (pin !== confirmPin) {
      setError('PIN confirmation does not match.');
      return;
    }
    setSubmitting(true);
    const result = await setupAdminCredentials(password, pin);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error || 'Could not configure admin credentials.');
    } else {
      setForceResetMode(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    if (!password || !pin) {
      setError('Enter both your Admin Password and your separate Admin PIN.');
      return;
    }
    setSubmitting(true);
    const result = await loginAdminCredentials(password, pin);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error || 'Invalid password or PIN.');
    }
  };

  const handleForgotCredentialsReset = async () => {
    setError('');
    setGoogleError('');
    setInfoMessage('');
    setResetting(true);
    const result = await reverifyGoogleForCredentialReset();
    setResetting(false);
    if (!result.ok) {
      setGoogleError(result.error || 'Could not verify your Google account.');
      return;
    }
    setPassword('');
    setPin('');
    setConfirmPassword('');
    setConfirmPin('');
    setForceResetMode(true);
    setInfoMessage('Google account verified. Set a new Admin Password and 4–6 digit Security PIN below.');
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#faf7f2] flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Subtle rose-gold radial ambience */}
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
              {isSetupMode
                ? forceResetMode
                  ? 'Reset Admin Credentials'
                  : 'Initial Admin Security Setup'
                : 'Two-Step Admin Access'}
            </span>
          </div>
          <p className="text-xs text-stone-400 leading-relaxed max-w-sm">
            {isSetupMode
              ? 'Create your private Admin Password and a separate 4–6 digit security PIN to lock the MINAL KHAN control panel.'
              : 'Enter your Admin Password and separate 4–6 digit security PIN to unlock store management.'}
          </p>
        </div>

        {authLoading || checking ? (
          <div className="py-10 flex flex-col items-center gap-3 text-stone-400">
            <Loader2 className="w-6 h-6 animate-spin text-[#D89682]" />
            <span className="text-xs">Verifying security service…</span>
          </div>
        ) : (
          <>
            {hasFirestoreError && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs space-y-2.5">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                  <span className="leading-relaxed">{adminAuthStatus?.error}</span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    setChecking(true);
                    await refreshAdminAuthStatus();
                    setChecking(false);
                  }}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F5C7B8] hover:text-white cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {needsGoogleForVerification && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                <span className="leading-relaxed">
                  {user ? (
                    <>
                      Signed in as <strong className="text-[#faf7f2]">{user.email}</strong>. Sign in with your authorized admin account (<strong className="text-[#faf7f2]">{adminEmail}</strong>) below so your Password &amp; PIN can be verified securely on <strong className="text-[#faf7f2]">{window.location.hostname}</strong>.
                    </>
                  ) : (
                    <>
                      To verify your Admin Password &amp; PIN securely on <strong className="text-[#faf7f2]">{window.location.hostname}</strong>, sign in with your authorized Google admin account below first.
                    </>
                  )}
                </span>
              </div>
            )}

            {infoMessage && (
              <div className="p-3 rounded-xl bg-[#D89682]/12 border border-[#D89682]/30 text-[#F5C7B8] text-xs">
                {infoMessage}
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium leading-relaxed">
                {error}
              </div>
            )}

            {/* Original Two-Step Admin Password + Separate Security PIN Form */}
            <form
              onSubmit={isSetupMode ? handleSetupSubmit : handleLoginSubmit}
              className="space-y-4"
            >
              {/* Password */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-300">
                  <Lock className="w-3.5 h-3.5 text-[#D89682]" />
                  <span>{isSetupMode ? 'Create Admin Password (min 8 chars)' : 'Admin Password'}</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    disabled={needsGoogleForVerification || hasFirestoreError || (!isSetupMode && isLockedOut)}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError('');
                    }}
                    placeholder={isSetupMode ? 'Choose a strong password' : 'Enter admin password'}
                    autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                    className="w-full px-4 py-3 pr-11 rounded-xl bg-[#0A0A0A] border border-white/15 focus:border-[#D89682] text-sm text-[#faf7f2] placeholder-stone-600 outline-none transition-colors disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#D89682] cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {isSetupMode && (
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-300">
                    Confirm Admin Password
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setError('');
                    }}
                    placeholder="Re-enter admin password"
                    autoComplete="new-password"
                    className="w-full px-4 py-3 rounded-xl bg-[#0A0A0A] border border-white/15 focus:border-[#D89682] text-sm text-[#faf7f2] placeholder-stone-600 outline-none transition-colors"
                  />
                </div>
              )}

              {/* Separate PIN */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-300">
                  <KeyRound className="w-3.5 h-3.5 text-[#D89682]" />
                  <span>{isSetupMode ? 'Create Separate Security PIN (4–6 digits)' : 'Security PIN'}</span>
                </label>
                <div className="relative">
                  <input
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    maxLength={6}
                    required
                    disabled={needsGoogleForVerification || hasFirestoreError || (!isSetupMode && isLockedOut)}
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
                  Login paused for ~{lockoutMinutes} minute{lockoutMinutes === 1 ? '' : 's'} after multiple failed attempts.
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || needsGoogleForVerification || hasFirestoreError || (!isSetupMode && isLockedOut)}
                className="w-full py-3.5 rounded-xl bg-gold-gradient text-[#0A0A0A] font-bold text-xs uppercase tracking-[0.18em] btn-gold-shimmer transform-gpu transition-transform active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isSetupMode ? 'Save Credentials & Unlock' : 'Verify & Unlock Panel'}</span>
              </button>
            </form>

            {isFirebaseMode && isFirebaseAdmin && !hasFirestoreError && (
              <div className="text-center">
                {!isSetupMode ? (
                  <button
                    type="button"
                    disabled={resetting}
                    onClick={handleForgotCredentialsReset}
                    className="text-[11px] text-stone-400 hover:text-[#F5C7B8] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {resetting
                      ? 'Verifying Google account…'
                      : 'Forgot Password or PIN? Reset with Google'}
                  </button>
                ) : forceResetMode ? (
                  <button
                    type="button"
                    onClick={() => {
                      setForceResetMode(false);
                      setError('');
                      setInfoMessage('');
                      setPassword('');
                      setPin('');
                      setConfirmPassword('');
                      setConfirmPin('');
                    }}
                    className="text-[11px] text-stone-400 hover:text-[#F5C7B8] transition-colors cursor-pointer"
                  >
                    Cancel Credential Reset
                  </button>
                ) : null}
              </div>
            )}

            {/* Authorized Google Admin Sign-in Section (for Firestore access & domain auth) */}
            <div className="pt-4 border-t border-white/10 space-y-2.5 text-center">
              {googleError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px] leading-relaxed text-left">
                  {googleError}
                </div>
              )}

              {isFirebaseAdmin ? (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#D89682]/10 border border-[#D89682]/25 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-[#F5C7B8] truncate">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#D89682] shrink-0" />
                    <span className="truncate">Database admin: {user?.email}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleSwitchAccount}
                    className="text-stone-400 hover:text-[#faf7f2] font-semibold shrink-0 cursor-pointer"
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-[11px] text-stone-400 leading-relaxed">
                    Saving changes to the cloud database requires signing in with your authorized Google admin account ({adminEmail}).
                  </p>
                  {user ? (
                    <button
                      type="button"
                      onClick={handleSwitchAccount}
                      className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-[#faf7f2] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5 text-[#D89682]" />
                      <span>Sign Out &amp; Switch Google Account</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={googleBusy}
                      onClick={handleGoogleSignIn}
                      className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-[#faf7f2] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {googleBusy && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D89682]" />}
                      <span>
                        {googleBusy ? 'Signing in…' : 'Sign in with Authorized Google Account'}
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>
          </>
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
