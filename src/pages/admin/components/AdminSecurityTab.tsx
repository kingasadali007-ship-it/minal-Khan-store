import React, { useState } from 'react';
import { ShieldCheck, KeyRound, Lock, LogOut, Loader2, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../components/ToastProvider';

interface AdminSecurityTabProps {
  onExitAdmin: () => void;
}

export const AdminSecurityTab: React.FC<AdminSecurityTabProps> = ({ onExitAdmin }) => {
  const {
    user,
    isFirebaseAdmin,
    adminEmail,
    adminAuthStatus,
    changeAdminCredentials,
    exitAdminKeyMode,
    signInWithGoogle,
  } = useAuth();
  const { showToast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');
  const [saving, setSaving] = useState(false);

  const envManaged = Boolean(adminAuthStatus?.envManaged);

  const handleChangeCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword && newPassword.length < 8) {
      showToast('New password must be at least 8 characters.', 'error');
      return;
    }
    if (newPin && !/^\d{4,6}$/.test(newPin)) {
      showToast('New PIN must be 4 to 6 digits.', 'error');
      return;
    }
    if (newPin && newPin !== confirmNewPin) {
      showToast('New PIN confirmation does not match.', 'error');
      return;
    }
    setSaving(true);
    const result = await changeAdminCredentials(
      currentPassword,
      currentPin,
      newPassword || currentPassword,
      newPin || currentPin
    );
    setSaving(false);
    if (!result.ok) {
      showToast(result.error || 'Could not update credentials.', 'error');
      return;
    }
    setCurrentPassword('');
    setCurrentPin('');
    setNewPassword('');
    setNewPin('');
    setConfirmNewPin('');
    showToast('Admin password and security PIN updated.', 'success');
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="pb-4 border-b border-stone-200">
        <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
          Admin Security &amp; Session Control
        </h2>
        <p className="text-xs text-stone-500">
          Manage your two-step Admin Password and separate 4–6 digit security PIN, plus cloud database authentication.
        </p>
      </div>

      {/* Firebase Auth Status */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0A0A0A] text-[#D89682] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-[#0A0A0A]">Cloud Database Session</h3>
            <p className="text-xs text-stone-500">
              {isFirebaseAdmin
                ? `Signed in as authorized admin (${user?.email}).`
                : `Sign in with ${adminEmail} to save changes to Firestore.`}
            </p>
          </div>
        </div>
        {!isFirebaseAdmin && (
          <button
            type="button"
            onClick={async () => {
              try {
                await signInWithGoogle();
              } catch (err: unknown) {
                const code = (err as { code?: string })?.code || '';
                if (code === 'auth/unauthorized-domain') {
                  showToast(
                    `Add "${window.location.hostname}" under Firebase Console → Authentication → Settings → Authorized domains.`,
                    'error'
                  );
                } else if (code !== 'auth/popup-closed-by-user') {
                  showToast('Google Sign-In could not be completed. Please try again.', 'error');
                }
              }
            }}
            className="px-4 py-2 rounded-xl bg-[#0A0A0A] text-[#D89682] text-xs font-bold uppercase tracking-wider cursor-pointer shrink-0"
          >
            Connect Google
          </button>
        )}
      </div>

      {/* Change Password & PIN */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#9E5B49]" />
          <h3 className="font-display text-base font-bold text-[#0A0A0A]">
            Update Admin Password &amp; Security PIN
          </h3>
        </div>

        {envManaged ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Your Admin Password and PIN are currently managed via server environment variables. Update them in your hosting environment settings to rotate credentials.
            </p>
          </div>
        ) : (
          <form onSubmit={handleChangeCredentials} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Current Password *</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Current PIN *</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                required
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono tracking-[0.3em] outline-none focus:border-[#D89682]"
              />
            </div>
            <div className="sm:col-span-2 h-px bg-stone-100" />
            <div className="sm:col-span-2">
              <label className="block font-semibold text-stone-700 mb-1">
                New Password (leave blank to keep current)
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">New PIN (4–6 digits)</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••"
                className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono tracking-[0.3em] outline-none focus:border-[#D89682]"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Confirm New PIN</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={confirmNewPin}
                onChange={(e) => setConfirmNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••"
                className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono tracking-[0.3em] outline-none focus:border-[#D89682]"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 bg-[#0A0A0A] text-[#D89682] rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
                <span>Update Credentials</span>
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Lock Session */}
      <div className="bg-[#0A0A0A] text-[#faf7f2] rounded-2xl border border-[#D89682]/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-[#faf7f2]">Lock Admin Session</h3>
          <p className="text-xs text-stone-400">
            Clear your temporary memory session immediately and return to the storefront.
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await exitAdminKeyMode();
            showToast('Admin session locked.', 'info');
            onExitAdmin();
          }}
          className="px-4 py-2.5 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Lock &amp; Exit</span>
        </button>
      </div>
    </div>
  );
};
