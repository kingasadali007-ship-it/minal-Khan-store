import React, { useEffect, useState } from 'react';
import {
  Smartphone,
  Building2,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { useStore } from '../../../context/StoreContext';
import { useToast } from '../../../components/ToastProvider';
import { SimplePaymentSettings } from '../../../types';
import { DEFAULT_SIMPLE_PAYMENTS } from '../../../utils/seedData';

export const AdminPaymentsTab: React.FC = () => {
  const { storeSettings, updateSettings } = useStore();
  const { showToast } = useToast();

  const buildInitialState = (): SimplePaymentSettings => {
    const sp = storeSettings.simplePayments;
    const legacyBank = storeSettings.bankDetails;
    return {
      easypaisa: {
        ...DEFAULT_SIMPLE_PAYMENTS.easypaisa,
        ...(sp?.easypaisa || {}),
      },
      jazzcash: {
        ...DEFAULT_SIMPLE_PAYMENTS.jazzcash,
        ...(sp?.jazzcash || {}),
      },
      bankTransfer: {
        ...DEFAULT_SIMPLE_PAYMENTS.bankTransfer,
        bankName: sp?.bankTransfer?.bankName ?? legacyBank?.bankName ?? '',
        accountTitle: sp?.bankTransfer?.accountTitle ?? legacyBank?.accountTitle ?? 'MINAL KHAN',
        accountNumber: sp?.bankTransfer?.accountNumber ?? legacyBank?.accountNumber ?? '',
        iban: sp?.bankTransfer?.iban ?? legacyBank?.iban ?? '',
        instructions: sp?.bankTransfer?.instructions ?? legacyBank?.instructions ?? DEFAULT_SIMPLE_PAYMENTS.bankTransfer.instructions,
        enabled: sp?.bankTransfer?.enabled ?? (legacyBank?.isActive !== false),
      },
      receiptRequired:
        sp?.receiptRequired ?? legacyBank?.receiptRequired ?? DEFAULT_SIMPLE_PAYMENTS.receiptRequired,
    };
  };

  const [form, setForm] = useState<SimplePaymentSettings>(buildInitialState);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(buildInitialState());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeSettings.simplePayments, storeSettings.bankDetails]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleaned: SimplePaymentSettings = {
        easypaisa: {
          enabled: form.easypaisa.enabled,
          accountNumber: form.easypaisa.accountNumber.trim(),
          accountHolderName: form.easypaisa.accountHolderName.trim(),
          instructions: form.easypaisa.instructions.trim(),
        },
        jazzcash: {
          enabled: form.jazzcash.enabled,
          accountNumber: form.jazzcash.accountNumber.trim(),
          accountHolderName: form.jazzcash.accountHolderName.trim(),
          instructions: form.jazzcash.instructions.trim(),
        },
        bankTransfer: {
          enabled: form.bankTransfer.enabled,
          bankName: form.bankTransfer.bankName.trim(),
          accountTitle: form.bankTransfer.accountTitle.trim(),
          accountNumber: form.bankTransfer.accountNumber.trim(),
          iban: form.bankTransfer.iban.trim(),
          instructions: form.bankTransfer.instructions.trim(),
        },
        receiptRequired: form.receiptRequired,
      };

      await updateSettings({
        simplePayments: cleaned,
        // Keep legacy bankDetails & gateway visibility flags synchronized for existing readers
        bankDetails: {
          bankName: cleaned.bankTransfer.bankName,
          accountTitle: cleaned.bankTransfer.accountTitle,
          accountNumber: cleaned.bankTransfer.accountNumber,
          iban: cleaned.bankTransfer.iban,
          branch: storeSettings.bankDetails?.branch || '',
          instructions: cleaned.bankTransfer.instructions,
          receiptRequired: cleaned.receiptRequired,
          isActive: cleaned.bankTransfer.enabled,
        },
        paymentGateways: {
          bankTransferEnabled: cleaned.bankTransfer.enabled,
          jazzCashEnabled: cleaned.jazzcash.enabled,
          easypaisaEnabled: cleaned.easypaisa.enabled,
          cardEnabled: false,
          jazzCashLabel: 'JazzCash',
          easypaisaLabel: 'Easypaisa',
          cardLabel: 'Card Checkout (Disabled)',
        },
      });

      showToast('Payment settings saved successfully.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save payment settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const enabledCount =
    (form.easypaisa.enabled ? 1 : 0) +
    (form.jazzcash.enabled ? 1 : 0) +
    (form.bankTransfer.enabled ? 1 : 0);

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0A0A0A]">Payment Settings</h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Manage Easypaisa, JazzCash, and Bank Account Transfer. Customers only see the methods you enable here.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 bg-[#0A0A0A] text-[#D89682] text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#1b1814] flex items-center gap-2 self-start sm:self-auto cursor-pointer disabled:opacity-50"
        >
          {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>Save Payment Settings</span>
        </button>
      </div>

      {/* Security Notice */}
      <div className="p-4 rounded-2xl bg-[#0A0A0A] text-[#faf7f2] border border-[#D89682]/30 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#D89682] shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs">
          <p className="font-bold text-[#F5C7B8] uppercase tracking-wider text-[11px]">
            Manual Verification & Customer Security Policy
          </p>
          <p className="text-stone-300 leading-relaxed">
            Customers transfer the exact order amount to your account and can upload a payment screenshot.
            Every order starts as <strong className="text-[#F5C7B8]">Pending Verification</strong>—it is never marked Paid automatically until you review and approve the receipt in the Orders tab.
            Never ask customers for their MPIN, Easypaisa PIN, OTP, or banking password.
          </p>
        </div>
      </div>

      {/* Global Status + Receipt Requirement */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Lock className="w-4 h-4 text-[#9E5B49] shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-bold text-[#0A0A0A]">
              Require payment receipt / screenshot upload at checkout
            </p>
            <p className="text-stone-500 mt-0.5">
              When enabled, customers must attach their transfer screenshot before submitting an order.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full ${
              enabledCount > 0
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            {enabledCount > 0 ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
            <span>{enabledCount} of 3 Active</span>
          </span>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={form.receiptRequired}
              onChange={(e) => setForm({ ...form, receiptRequired: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-stone-200 rounded-full peer peer-checked:bg-[#0A0A0A] after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5 peer-checked:after:bg-[#D89682]" />
          </label>
        </div>
      </div>

      {/* 1. Easypaisa */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-200">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#0A0A0A]">1. Easypaisa</h3>
              <p className="text-[11px] text-stone-500">Mobile wallet transfer to your Easypaisa account</p>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-bold cursor-pointer select-none">
            <span className={form.easypaisa.enabled ? 'text-emerald-700' : 'text-stone-400'}>
              {form.easypaisa.enabled ? 'Enabled' : 'Disabled'}
            </span>
            <input
              type="checkbox"
              checked={form.easypaisa.enabled}
              onChange={(e) =>
                setForm({
                  ...form,
                  easypaisa: { ...form.easypaisa, enabled: e.target.checked },
                })
              }
              className="accent-[#0A0A0A] w-4 h-4"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              Easypaisa Account / Mobile Number
            </label>
            <input
              type="text"
              value={form.easypaisa.accountNumber}
              onChange={(e) =>
                setForm({
                  ...form,
                  easypaisa: { ...form.easypaisa, accountNumber: e.target.value },
                })
              }
              placeholder="e.g., 0300-1234567"
              className="w-full px-3 py-2.5 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono outline-none focus:border-[#D89682]"
            />
          </div>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Account Holder Name</label>
            <input
              type="text"
              value={form.easypaisa.accountHolderName}
              onChange={(e) =>
                setForm({
                  ...form,
                  easypaisa: { ...form.easypaisa, accountHolderName: e.target.value },
                })
              }
              placeholder="Full name registered on Easypaisa"
              className="w-full px-3 py-2.5 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-stone-700 mb-1">Payment Instructions</label>
            <textarea
              rows={2}
              value={form.easypaisa.instructions}
              onChange={(e) =>
                setForm({
                  ...form,
                  easypaisa: { ...form.easypaisa, instructions: e.target.value },
                })
              }
              placeholder="Instructions displayed to the customer at checkout..."
              className="w-full px-3 py-2.5 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            />
          </div>
        </div>
      </section>

      {/* 2. JazzCash */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center border border-amber-200">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#0A0A0A]">2. JazzCash</h3>
              <p className="text-[11px] text-stone-500">Mobile wallet transfer to your JazzCash account</p>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-bold cursor-pointer select-none">
            <span className={form.jazzcash.enabled ? 'text-emerald-700' : 'text-stone-400'}>
              {form.jazzcash.enabled ? 'Enabled' : 'Disabled'}
            </span>
            <input
              type="checkbox"
              checked={form.jazzcash.enabled}
              onChange={(e) =>
                setForm({
                  ...form,
                  jazzcash: { ...form.jazzcash, enabled: e.target.checked },
                })
              }
              className="accent-[#0A0A0A] w-4 h-4"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              JazzCash Account / Mobile Number
            </label>
            <input
              type="text"
              value={form.jazzcash.accountNumber}
              onChange={(e) =>
                setForm({
                  ...form,
                  jazzcash: { ...form.jazzcash, accountNumber: e.target.value },
                })
              }
              placeholder="e.g., 0300-1234567"
              className="w-full px-3 py-2.5 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono outline-none focus:border-[#D89682]"
            />
          </div>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Account Holder Name</label>
            <input
              type="text"
              value={form.jazzcash.accountHolderName}
              onChange={(e) =>
                setForm({
                  ...form,
                  jazzcash: { ...form.jazzcash, accountHolderName: e.target.value },
                })
              }
              placeholder="Full name registered on JazzCash"
              className="w-full px-3 py-2.5 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-stone-700 mb-1">Payment Instructions</label>
            <textarea
              rows={2}
              value={form.jazzcash.instructions}
              onChange={(e) =>
                setForm({
                  ...form,
                  jazzcash: { ...form.jazzcash, instructions: e.target.value },
                })
              }
              placeholder="Instructions displayed to the customer at checkout..."
              className="w-full px-3 py-2.5 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            />
          </div>
        </div>
      </section>

      {/* 3. Bank Account Transfer */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#faf7f2] text-[#9E5B49] flex items-center justify-center border border-[#D89682]/40">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#0A0A0A]">
                3. Bank Account Transfer
              </h3>
              <p className="text-[11px] text-stone-500">Direct online banking or IBFT transfer</p>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-bold cursor-pointer select-none">
            <span className={form.bankTransfer.enabled ? 'text-emerald-700' : 'text-stone-400'}>
              {form.bankTransfer.enabled ? 'Enabled' : 'Disabled'}
            </span>
            <input
              type="checkbox"
              checked={form.bankTransfer.enabled}
              onChange={(e) =>
                setForm({
                  ...form,
                  bankTransfer: { ...form.bankTransfer, enabled: e.target.checked },
                })
              }
              className="accent-[#0A0A0A] w-4 h-4"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Bank Name</label>
            <input
              type="text"
              value={form.bankTransfer.bankName}
              onChange={(e) =>
                setForm({
                  ...form,
                  bankTransfer: { ...form.bankTransfer, bankName: e.target.value },
                })
              }
              placeholder="e.g., Meezan Bank Ltd."
              className="w-full px-3 py-2.5 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            />
          </div>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Account Title</label>
            <input
              type="text"
              value={form.bankTransfer.accountTitle}
              onChange={(e) =>
                setForm({
                  ...form,
                  bankTransfer: { ...form.bankTransfer, accountTitle: e.target.value },
                })
              }
              placeholder="MINAL KHAN"
              className="w-full px-3 py-2.5 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            />
          </div>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Account Number</label>
            <input
              type="text"
              value={form.bankTransfer.accountNumber}
              onChange={(e) =>
                setForm({
                  ...form,
                  bankTransfer: { ...form.bankTransfer, accountNumber: e.target.value },
                })
              }
              placeholder="Enter bank account number"
              className="w-full px-3 py-2.5 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono outline-none focus:border-[#D89682]"
            />
          </div>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">IBAN</label>
            <input
              type="text"
              value={form.bankTransfer.iban}
              onChange={(e) =>
                setForm({
                  ...form,
                  bankTransfer: { ...form.bankTransfer, iban: e.target.value },
                })
              }
              placeholder="PK00 XXXX 0000 0000 0000 0000"
              className="w-full px-3 py-2.5 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono outline-none focus:border-[#D89682]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-stone-700 mb-1">Payment Instructions</label>
            <textarea
              rows={2}
              value={form.bankTransfer.instructions}
              onChange={(e) =>
                setForm({
                  ...form,
                  bankTransfer: { ...form.bankTransfer, instructions: e.target.value },
                })
              }
              placeholder="Instructions displayed to the customer at checkout..."
              className="w-full px-3 py-2.5 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            />
          </div>
        </div>
      </section>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 bg-[#0A0A0A] text-[#D89682] text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#1b1814] flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>Save Payment Settings</span>
        </button>
      </div>
    </form>
  );
};
