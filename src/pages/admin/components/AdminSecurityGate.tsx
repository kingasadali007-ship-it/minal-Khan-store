import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, KeyRound, Eye, EyeOff, Loader2, ArrowLeft, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { BrandLogo } from '../../../components/BrandLogo';

interface AdminSecurityGateProps {
  onExitAdmin: () => void;
}

export const AdminSecurityGate: React.FC<AdminSecurityGateProps> = ({ onExitAdmin }) => {
  const {
    user,
    isFirebaseAdmin,
    adminAuthStatus,
    refreshAdminAuthStatus,
    setupAdminCredentials,
    loginAdminCredentials,
    signInWithGoogle,
  } = useAuth();

  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPin, setShowPin] = useState(false);

  // Unlock fields
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');

  // First-run setup confirm fields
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
  }, [refreshAdminAuthStatus]);

  const isSetupMode = adminAuthStatus !== null && !adminAuthStatus.isConfigured;

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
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
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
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

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#faf7f2] flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Subtle gold radial ambience */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          background:
            'radial-gradient(circle at 50% 20%, rgba(216, 150, 130,0.22), transparent 55%)',
        }}
      />

      <div className="relative z-10 w-full max-w-md bg-[#141210] rounded-3xl border border-[#D89682]/30 shadow-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-4">
          <BrandLogo variant="light" size="md" showWordmark showTagline />
          <div className="w-full h-px bg-gradient-to-r from-transparent via-[#D89682]/40 to-transparent" />
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#D89682]">
            <ShieldCheck className="w-4 h-4" />
            <span>{isSetupMode ? 'Initial Admin Security Setup' : 'Two-Step Admin Access'}</span>
          </div>
          <p className="text-xs text-stone-400 leading-relaxed max-w-sm">
            {isSetupMode
              ? 'Create your private Admin Password and a separate 4–6 digit security PIN to lock the MINAL KHAN control panel.'
              : 'Enter your Admin Password and separate 4–6 digit security PIN to unlock store management.'}
          </p>
        </div>

        {checking ? (
          <div className="py-10 flex flex-col items-center gap-3 text-stone-400">
            <Loader2 className="w-6 h-6 animate-spin text-[#D89682]" />
            <span className="text-xs">Verifying security service…</span>
          </div>
        ) : (
          <>
            {adminAuthStatus === null && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                <span>
                  Security server could not be reached. Please refresh the page and ensure the server is running.
                </span>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium">
                {error}
              </div>
            )}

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
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError('');
                    }}
                    placeholder={isSetupMode ? 'Choose a strong password' : 'Enter admin password'}
                    autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                    className="w-full px-4 py-3 pr-11 rounded-xl bg-[#0A0A0A] border border-white/15 focus:border-[#D89682] text-sm text-[#faf7f2] placeholder-stone-600 outline-none transition-colors"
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
                    value={pin}
                    onChange={(e) => {
                      setPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                      setError('');
                    }}
                    placeholder="••••"
                    autoComplete="off"
                    className="w-full px-4 py-3 pr-11 rounded-xl bg-[#0A0A0A] border border-white/15 focus:border-[#D89682] text-sm tracking-[0.45em] font-mono text-[#faf7f2] placeholder-stone-600 outline-none transition-colors"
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

              <button
                type="submit"
                disabled={submitting || adminAuthStatus === null}
                className="w-full py-3.5 rounded-xl bg-gold-gradient text-[#0A0A0A] font-bold text-xs uppercase tracking-[0.18em] btn-gold-shimmer transition-transform active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isSetupMode ? 'Save Credentials & Unlock' : 'Verify & Unlock Panel'}</span>
              </button>
            </form>

            {/* Optional Firebase Admin Sign-in Hint */}
            <div className="pt-4 border-t border-white/10 space-y-2.5 text-center">
              {isFirebaseAdmin ? (
                <p className="text-[11px] text-[#D89682]">
                  Database admin signed in: {user?.email}
                </p>
              ) : (
                <>
                  <p className="text-[11px] text-stone-400">
                    Saving changes to the cloud database also requires signing in with your authorized Google admin account.
                  </p>
                  <button
                    type="button"
                    onClick={() => signInWithGoogle()}
                    className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-[#faf7f2] transition-colors cursor-pointer"
                  >
                    Sign in with Authorized Google Account
                  </button>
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
