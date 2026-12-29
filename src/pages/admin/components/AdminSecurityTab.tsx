import React, { useState } from 'react';
import { ShieldCheck, KeyRound, Lock, LogOut, Loader2 } from 'lucide-react';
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
    changeAdminPin,
    exitAdminKeyMode,
    signInWithGoogle,
  } = useAuth();
  const { showToast } = useToast();

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(currentPin)) {
      showToast('Enter your current 4–6 digit Security PIN.', 'error');
      return;
    }
    if (!/^\d{4,6}$/.test(newPin)) {
      showToast('New Security PIN must be 4 to 6 digits.', 'error');
      return;
    }
    if (newPin !== confirmNewPin) {
      showToast('New PIN confirmation does not match.', 'error');
      return;
    }
    setSaving(true);
    const result = await changeAdminPin(currentPin, newPin);
    setSaving(false);
    if (!result.ok) {
      showToast(result.error || 'Could not update Security PIN.', 'error');
      return;
    }
    setCurrentPin('');
    setNewPin('');
    setConfirmNewPin('');
    showToast('Security PIN updated and saved securely in Firestore.', 'success');
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="pb-4 border-b border-stone-200">
        <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
          Admin Security &amp; Session Control
        </h2>
        <p className="text-xs text-stone-500">
          Admin access is protected by Firebase Google Sign-In ({adminEmail}) and an encrypted Security PIN stored in Cloud Firestore.
        </p>
      </div>

      {/* Firebase Auth Status */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0A0A0A] text-[#D89682] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-[#0A0A0A]">Firebase Google Authentication</h3>
            <p className="text-xs text-stone-500">
              {isFirebaseAdmin
                ? `Verified authorized admin session (${user?.email}).`
                : `Sign in with ${adminEmail} to manage store data.`}
            </p>
          </div>
        </div>
        {!isFirebaseAdmin && (
          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="px-4 py-2 rounded-xl bg-[#0A0A0A] text-[#D89682] text-xs font-bold uppercase tracking-wider cursor-pointer shrink-0"
          >
            Connect Google
          </button>
        )}
      </div>

      {/* Update Security PIN (Firestore) */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#9E5B49]" />
          <h3 className="font-display text-base font-bold text-[#0A0A0A]">
            Update Security PIN
          </h3>
        </div>
        <p className="text-xs text-stone-500 leading-relaxed">
          Your PIN is salted and hashed with PBKDF2-SHA256 in your browser before being saved to an admin-only Firestore document. The raw PIN is never stored anywhere.
        </p>

        <form onSubmit={handleChangePin} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="sm:col-span-2">
            <label className="block font-semibold text-stone-700 mb-1">Current Security PIN *</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              required
              value={currentPin}
              onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••"
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono tracking-[0.3em] outline-none focus:border-[#D89682]"
            />
          </div>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">New Security PIN (4–6 digits) *</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              required
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••"
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono tracking-[0.3em] outline-none focus:border-[#D89682]"
            />
          </div>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Confirm New PIN *</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              required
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
              <span>Update Security PIN</span>
            </button>
          </div>
        </form>
      </section>

      {/* Lock Session */}
      <div className="bg-[#0A0A0A] text-[#faf7f2] rounded-2xl border border-[#D89682]/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-[#faf7f2]">Lock Admin Session</h3>
          <p className="text-xs text-stone-400">
            Clear your unlocked PIN session immediately and return to the storefront.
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
