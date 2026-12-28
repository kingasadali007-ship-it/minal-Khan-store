import React, { useEffect, useState } from 'react';
import { FileText, Loader2 } from 'lucide-react';
import { useStore } from '../../../context/StoreContext';
import { useToast } from '../../../components/ToastProvider';
import { PolicyContent } from '../../../types';
import { DEFAULT_POLICIES } from '../../../utils/seedData';

const POLICY_FIELDS: { key: keyof PolicyContent; label: string; hint: string; rows: number }[] = [
  {
    key: 'aboutStory',
    label: 'About Us — Brand Story',
    hint: 'Displayed on the About MINAL KHAN page.',
    rows: 4,
  },
  {
    key: 'aboutMission',
    label: 'About Us — Atelier Mission',
    hint: 'Your brand promise and craftsmanship focus.',
    rows: 3,
  },
  {
    key: 'shippingPolicy',
    label: 'Shipping & Delivery Policy',
    hint: 'Delivery timelines, fragile care, and nationwide courier details.',
    rows: 4,
  },
  {
    key: 'returnPolicy',
    label: 'Returns, Damage & Replacement Policy',
    hint: 'Clear guidelines for bespoke gifts and transit-damage claims.',
    rows: 4,
  },
  {
    key: 'privacyPolicy',
    label: 'Privacy Policy',
    hint: 'How customer delivery details and online payment sessions are handled.',
    rows: 4,
  },
  {
    key: 'termsPolicy',
    label: 'Terms & Conditions',
    hint: 'Ordering, advance payment, and customization policies.',
    rows: 4,
  },
];

export const AdminPoliciesTab: React.FC = () => {
  const { storeSettings, updateSettings } = useStore();
  const { showToast } = useToast();

  const [policies, setPolicies] = useState<PolicyContent>({
    ...DEFAULT_POLICIES,
    ...(storeSettings.policies || {}),
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPolicies({ ...DEFAULT_POLICIES, ...(storeSettings.policies || {}) });
  }, [storeSettings.policies]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateSettings({ policies });
      showToast('Website policies and story updated successfully.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save policies.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
            Website Content & Legal Policies
          </h2>
          <p className="text-xs text-stone-500">
            Update About Us copy, shipping rules, return policy, privacy policy, and terms without touching code.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 bg-[#0A0A0A] text-[#D89682] text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#1b1814] flex items-center gap-2 self-start sm:self-auto cursor-pointer disabled:opacity-50"
        >
          {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>Save All Content</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5">
        {POLICY_FIELDS.map((field) => (
          <div key={field.key} className="bg-white rounded-2xl border border-stone-200 p-5 space-y-2">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#9E5B49]" />
              <label className="text-xs font-bold uppercase tracking-wider text-[#0A0A0A]">
                {field.label}
              </label>
            </div>
            <p className="text-[11px] text-stone-500">{field.hint}</p>
            <textarea
              rows={field.rows}
              value={policies[field.key] || ''}
              onChange={(e) => setPolicies({ ...policies, [field.key]: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-[#faf7f2] border border-stone-300 rounded-xl text-xs text-stone-800 leading-relaxed outline-none focus:border-[#D89682]"
            />
          </div>
        ))}
      </div>
    </form>
  );
};
