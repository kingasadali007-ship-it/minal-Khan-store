import React, { useState } from 'react';
import { TicketPercent, Plus, Trash2, Edit2, X, Check, Calendar, Loader2 } from 'lucide-react';
import { useStore } from '../../../context/StoreContext';
import { useToast } from '../../../components/ToastProvider';
import { Coupon } from '../../../types';

export const AdminCouponsTab: React.FC = () => {
  const { coupons, addCoupon, updateCoupon, deleteCoupon } = useStore();
  const { showToast, confirmAction } = useToast();

  const [editing, setEditing] = useState<Partial<Coupon> | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.code || !editing.value || editing.value <= 0) {
      showToast('Enter a valid coupon code and positive discount value.', 'error');
      return;
    }

    const normalizedCode = editing.code.trim().toUpperCase().replace(/\s+/g, '');
    setSaving(true);
    try {
      const payload: Omit<Coupon, 'id'> = {
        code: normalizedCode,
        description: editing.description?.trim() || '',
        discountType: editing.discountType === 'fixed' ? 'fixed' : 'percent',
        value: Number(editing.value),
        minOrderAmount: Math.max(0, Number(editing.minOrderAmount || 0)),
        isActive: editing.isActive !== false,
        expiresAt: editing.expiresAt || '',
        usageLimit: editing.usageLimit ? Number(editing.usageLimit) : 0,
        usedCount: editing.usedCount || 0,
      };
      if (editing.id) {
        await updateCoupon(editing.id, payload);
        showToast(`Coupon ${normalizedCode} updated.`, 'success');
      } else {
        await addCoupon(payload);
        showToast(`Coupon ${normalizedCode} created.`, 'success');
      }
      setEditing(null);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save coupon.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (coupon: Coupon) => {
    const ok = await confirmAction({
      title: `Delete coupon "${coupon.code}"?`,
      message: 'Customers will no longer be able to apply this promotional code at checkout.',
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteCoupon(coupon.id);
      showToast(`Coupon ${coupon.code} removed.`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete coupon.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
            Coupons & Promo Codes ({coupons.length})
          </h2>
          <p className="text-xs text-stone-500">
            Create percentage or fixed PKR discounts with minimum spend rules and expiry dates.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              code: '',
              description: '',
              discountType: 'percent',
              value: 10,
              minOrderAmount: 0,
              isActive: true,
              expiresAt: '',
              usageLimit: 0,
            })
          }
          className="px-4 py-2.5 bg-[#0A0A0A] text-[#D89682] text-xs font-bold uppercase tracking-wider rounded-xl flex items-center gap-1.5 hover:bg-[#1b1814] transition-colors self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Coupon</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="p-5 sm:p-6 bg-[#faf7f2] rounded-2xl border border-[#D89682]/40 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#e5dfd3]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0A0A0A]">
              {editing.id ? `Edit Coupon: ${editing.code}` : 'Create New Coupon'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-stone-400 hover:text-stone-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Coupon Code *</label>
              <input
                type="text"
                required
                value={editing.code || ''}
                onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })}
                placeholder="e.g. MINAL10"
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl font-mono uppercase outline-none focus:border-[#D89682]"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">Discount Type</label>
              <select
                value={editing.discountType || 'percent'}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    discountType: e.target.value === 'fixed' ? 'fixed' : 'percent',
                  })
                }
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              >
                <option value="percent">Percentage (%)</option>
                <option value="fixed">Fixed Amount (PKR)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Discount Value * {editing.discountType === 'fixed' ? '(PKR)' : '(%)'}
              </label>
              <input
                type="number"
                min={1}
                max={editing.discountType === 'percent' ? 95 : 500000}
                required
                value={editing.value ?? ''}
                onChange={(e) => setEditing({ ...editing, value: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">Minimum Order (PKR)</label>
              <input
                type="number"
                min={0}
                value={editing.minOrderAmount ?? 0}
                onChange={(e) =>
                  setEditing({ ...editing, minOrderAmount: Number(e.target.value) })
                }
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">Expiry Date (Optional)</label>
              <input
                type="date"
                value={editing.expiresAt ? editing.expiresAt.slice(0, 10) : ''}
                onChange={(e) => setEditing({ ...editing, expiresAt: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">Usage Limit (0 = unlimited)</label>
              <input
                type="number"
                min={0}
                value={editing.usageLimit ?? 0}
                onChange={(e) => setEditing({ ...editing, usageLimit: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block font-semibold text-stone-700 mb-1">Internal Description</label>
              <input
                type="text"
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                placeholder="e.g. Festive celebration 10% off on orders above PKR 5,000"
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>

            <label className="flex items-center gap-2 font-semibold text-stone-800 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.isActive !== false}
                onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                className="accent-[#0A0A0A]"
              />
              <span>Active & redeemable at checkout</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#e5dfd3]">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold hover:bg-stone-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-[#0A0A0A] text-[#D89682] rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-[#1b1814] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save Coupon</span>
            </button>
          </div>
        </form>
      )}

      {coupons.length === 0 ? (
        <div className="p-10 bg-white rounded-2xl border border-stone-200 text-center space-y-2">
          <TicketPercent className="w-8 h-8 text-[#D89682] mx-auto opacity-70" />
          <p className="text-sm font-semibold text-stone-800">No coupons created yet</p>
          <p className="text-xs text-stone-500">
            Click "New Coupon" to create promotional codes for your customers.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {coupons.map((coupon) => (
            <div
              key={coupon.id}
              className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col justify-between gap-4 shadow-2xs"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block font-mono font-bold text-sm tracking-wider px-2.5 py-1 rounded-lg bg-[#0A0A0A] text-[#D89682]">
                      {coupon.code}
                    </span>
                    <p className="text-lg font-display font-bold text-[#0A0A0A] mt-2 tabular-nums">
                      {coupon.discountType === 'percent'
                        ? `${coupon.value}% OFF`
                        : `PKR ${coupon.value.toLocaleString()} OFF`}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      coupon.isActive
                        ? 'bg-[#0A0A0A] text-[#D89682]'
                        : 'bg-stone-200 text-stone-600'
                    }`}
                  >
                    {coupon.isActive ? 'Active' : 'Paused'}
                  </span>
                </div>
                {coupon.description && (
                  <p className="text-xs text-stone-600 leading-relaxed">{coupon.description}</p>
                )}
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-stone-500">
                  <span>Min: PKR {(coupon.minOrderAmount || 0).toLocaleString()}</span>
                  {coupon.expiresAt && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      Exp: {coupon.expiresAt.slice(0, 10)}
                    </span>
                  )}
                  <span>
                    Used: {coupon.usedCount || 0}
                    {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ''}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await updateCoupon(coupon.id, { isActive: !coupon.isActive });
                      showToast(
                        `${coupon.code} ${!coupon.isActive ? 'activated' : 'paused'}.`,
                        'info'
                      );
                    } catch (err: any) {
                      showToast(err?.message || 'Failed to update coupon.', 'error');
                    }
                  }}
                  className="text-xs font-semibold text-stone-700 hover:text-[#0A0A0A] flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 text-[#9E5B49]" />
                  <span>{coupon.isActive ? 'Pause' : 'Activate'}</span>
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setEditing(coupon)}
                    className="p-1.5 text-stone-600 hover:text-[#0A0A0A] rounded-lg hover:bg-stone-100 cursor-pointer"
                    title="Edit coupon"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(coupon)}
                    className="p-1.5 text-rose-500 hover:text-rose-700 rounded-lg hover:bg-rose-50 cursor-pointer"
                    title="Delete coupon"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
