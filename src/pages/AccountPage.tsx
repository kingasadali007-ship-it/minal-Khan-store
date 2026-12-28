import React, { useState } from 'react';
import {
  User,
  LogOut,
  Package,
  Save,
  Shield,
  MapPin,
  Plus,
  Trash2,
  Edit2,
  Heart,
  MessageCircle,
  Check,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../components/ToastProvider';
import { SavedAddress } from '../types';

interface AccountPageProps {
  setCurrentView: (view: string) => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({ setCurrentView }) => {
  const { user, userProfile, isAdmin, logout, updateCustomerProfile } = useAuth();
  const { orders, wishlist, storeSettings } = useStore();
  const { showToast, confirmAction } = useToast();

  const [activeTab, setActiveTab] = useState<'profile' | 'addresses' | 'orders'>('profile');

  // Profile fields
  const [name, setName] = useState(userProfile?.name || user?.displayName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [city, setCity] = useState(userProfile?.city || '');
  const [address, setAddress] = useState(userProfile?.address || '');
  const [saving, setSaving] = useState(false);

  // Saved addresses CRUD
  const savedAddresses: SavedAddress[] = userProfile?.savedAddresses || [];
  const [editingAddr, setEditingAddr] = useState<Partial<SavedAddress> | null>(null);
  const [savingAddr, setSavingAddr] = useState(false);

  const cleanPhone = (storeSettings.whatsappNumber || '923001234567').replace(/[^0-9]/g, '');

  if (!user) {
    return (
      <div className="bg-[#0A0A0A] text-[#faf7f2] min-h-[70vh] flex items-center justify-center px-4 py-16">
        <div className="bg-[#121010] border border-[#D89682]/30 p-10 max-w-md w-full text-center space-y-4">
          <User className="w-10 h-10 text-[#D89682] mx-auto" />
          <h1 className="font-display text-2xl font-semibold text-[#faf7f2]">Customer Account</h1>
          <p className="text-xs text-[#e8dfd0]/65 font-light">
            Sign in to manage your profile, saved delivery addresses, wishlist, and order history.
          </p>
          <button
            type="button"
            onClick={() => setCurrentView('auth')}
            className="btn-gold-shimmer px-7 py-3 text-xs font-bold uppercase tracking-[0.16em] cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateCustomerProfile({ name, phone, city, address });
      showToast('Profile saved successfully.', 'success');
    } catch {
      showToast('Could not update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAddr?.recipientName?.trim() || !editingAddr?.address?.trim() || !editingAddr?.city?.trim()) {
      showToast('Please enter recipient name, city, and full address.', 'warning');
      return;
    }
    setSavingAddr(true);
    try {
      const id = editingAddr.id || `addr_${Date.now()}`;
      const isDefault = Boolean(editingAddr.isDefault) || savedAddresses.length === 0;
      const newEntry: SavedAddress = {
        id,
        label: editingAddr.label?.trim() || 'Home',
        recipientName: editingAddr.recipientName.trim(),
        phone: editingAddr.phone?.trim() || '',
        city: editingAddr.city.trim(),
        address: editingAddr.address.trim(),
        isDefault,
      };
      const base = editingAddr.id
        ? savedAddresses.map((a) => (a.id === id ? newEntry : a))
        : [...savedAddresses, newEntry];
      const next = isDefault
        ? base.map((a) => ({ ...a, isDefault: a.id === id }))
        : base;
      await updateCustomerProfile({ savedAddresses: next });
      setEditingAddr(null);
      showToast('Saved address updated.', 'success');
    } catch {
      showToast('Failed to save address.', 'error');
    } finally {
      setSavingAddr(false);
    }
  };

  const handleDeleteAddress = async (addr: SavedAddress) => {
    const ok = await confirmAction({
      title: `Remove "${addr.label}" address?`,
      message: `${addr.city} — ${addr.address}`,
      confirmText: 'Remove',
      danger: true,
    });
    if (!ok) return;
    const next = savedAddresses.filter((a) => a.id !== addr.id);
    if (addr.isDefault && next.length > 0) {
      next[0] = { ...next[0], isDefault: true };
    }
    try {
      await updateCustomerProfile({ savedAddresses: next });
      showToast('Address removed.', 'success');
    } catch {
      showToast('Could not remove address.', 'error');
    }
  };

  const handleSetDefaultAddress = async (id: string) => {
    const next = savedAddresses.map((a) => ({ ...a, isDefault: a.id === id }));
    try {
      await updateCustomerProfile({ savedAddresses: next });
      showToast('Default delivery address updated.', 'success');
    } catch {
      showToast('Could not update default address.', 'error');
    }
  };

  return (
    <div className="bg-[#0A0A0A] text-[#faf7f2] min-h-screen py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Header Card */}
        <div className="bg-glossy-obsidian text-[#faf7f2] p-6 sm:p-8 border border-[#D89682]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-[0.26em] text-[#D89682] font-semibold">
              MINAL KHAN Member
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold">
              {userProfile?.name || user.email}
            </h1>
            <p className="text-xs text-[#e8dfd0]/60">{user.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCurrentView('wishlist')}
              className="px-4 py-2 border border-[#D89682]/35 text-[#F5C7B8] hover:bg-[#D89682]/10 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Heart className="w-3.5 h-3.5" />
              <span>Wishlist ({wishlist.length})</span>
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setCurrentView('admin')}
                className="btn-gold-shimmer px-4 py-2 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin Panel</span>
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                await logout();
                setCurrentView('home');
              }}
              className="px-4 py-2 border border-white/15 hover:border-white/35 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#D89682]/20 pb-3">
          {[
            { id: 'profile', label: 'Profile', icon: User },
            { id: 'addresses', label: `Saved Addresses (${savedAddresses.length})`, icon: MapPin },
            { id: 'orders', label: `Orders & Payments (${orders.length})`, icon: Package },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`px-4 py-2.5 text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 transition-colors cursor-pointer border ${
                  active
                    ? 'bg-[#D89682] text-[#0A0A0A] border-[#D89682]'
                    : 'bg-[#121010] text-[#e8dfd0]/75 border-white/10 hover:border-[#D89682]/50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-[#121010] border border-[#D89682]/20 p-6 sm:p-8 space-y-5 text-xs max-w-2xl"
          >
            <h2 className="font-display text-lg font-semibold text-[#faf7f2]">Personal Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-[#e8dfd0]/80 mb-1.5">Full Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#D89682]/25 text-[#faf7f2] outline-none focus:border-[#D89682]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#e8dfd0]/80 mb-1.5">Phone / WhatsApp</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#D89682]/25 text-[#faf7f2] outline-none focus:border-[#D89682]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#e8dfd0]/80 mb-1.5">Primary City</label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#D89682]/25 text-[#faf7f2] outline-none focus:border-[#D89682]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[#e8dfd0]/80 mb-1.5">Default Delivery Address</label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#D89682]/25 text-[#faf7f2] outline-none focus:border-[#D89682]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="btn-gold-shimmer px-7 py-3 text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </form>
        )}

        {/* Saved Addresses Tab */}
        {activeTab === 'addresses' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-[#faf7f2]">
                Saved Delivery Addresses
              </h2>
              <button
                type="button"
                onClick={() =>
                  setEditingAddr({
                    label: 'Home',
                    recipientName: userProfile?.name || '',
                    phone: userProfile?.phone || '',
                    city: '',
                    address: '',
                    isDefault: savedAddresses.length === 0,
                  })
                }
                className="btn-gold-shimmer px-4 py-2 text-[11px] font-bold uppercase tracking-[0.16em] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Address</span>
              </button>
            </div>

            {editingAddr && (
              <form
                onSubmit={handleSaveAddress}
                className="bg-[#121010] border border-[#D89682]/40 p-6 space-y-4 text-xs"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h3 className="font-semibold uppercase tracking-[0.14em] text-[#D89682]">
                    {editingAddr.id ? 'Edit Address' : 'New Delivery Address'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingAddr(null)}
                    className="text-[#e8dfd0]/50 hover:text-[#faf7f2] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-[#e8dfd0]/80 mb-1">Label (e.g. Home, Office)</label>
                    <input
                      value={editingAddr.label || ''}
                      onChange={(e) => setEditingAddr({ ...editingAddr, label: e.target.value })}
                      className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#D89682]/25 text-[#faf7f2] outline-none focus:border-[#D89682]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#e8dfd0]/80 mb-1">Recipient Name *</label>
                    <input
                      required
                      value={editingAddr.recipientName || ''}
                      onChange={(e) => setEditingAddr({ ...editingAddr, recipientName: e.target.value })}
                      className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#D89682]/25 text-[#faf7f2] outline-none focus:border-[#D89682]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#e8dfd0]/80 mb-1">Phone / WhatsApp</label>
                    <input
                      value={editingAddr.phone || ''}
                      onChange={(e) => setEditingAddr({ ...editingAddr, phone: e.target.value })}
                      className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#D89682]/25 text-[#faf7f2] outline-none focus:border-[#D89682]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#e8dfd0]/80 mb-1">City *</label>
                    <input
                      required
                      value={editingAddr.city || ''}
                      onChange={(e) => setEditingAddr({ ...editingAddr, city: e.target.value })}
                      className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#D89682]/25 text-[#faf7f2] outline-none focus:border-[#D89682]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-[#e8dfd0]/80 mb-1">Street Address *</label>
                    <textarea
                      required
                      rows={2}
                      value={editingAddr.address || ''}
                      onChange={(e) => setEditingAddr({ ...editingAddr, address: e.target.value })}
                      className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#D89682]/25 text-[#faf7f2] outline-none focus:border-[#D89682]"
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 cursor-pointer text-[#e8dfd0]/80">
                  <input
                    type="checkbox"
                    checked={Boolean(editingAddr.isDefault)}
                    onChange={(e) => setEditingAddr({ ...editingAddr, isDefault: e.target.checked })}
                    className="accent-[#D89682]"
                  />
                  <span>Set as default delivery address</span>
                </label>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingAddr(null)}
                    className="px-4 py-2 border border-white/15 text-[#e8dfd0]/75 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingAddr}
                    className="btn-gold-shimmer px-5 py-2 font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                  >
                    {savingAddr ? 'Saving...' : 'Save Address'}
                  </button>
                </div>
              </form>
            )}

            {savedAddresses.length === 0 ? (
              <div className="bg-[#121010] border border-[#D89682]/20 p-10 text-center text-xs text-[#e8dfd0]/60 space-y-2">
                <MapPin className="w-7 h-7 text-[#D89682]/60 mx-auto" />
                <p>No saved addresses yet. Add your home, office, or gift recipient addresses.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {savedAddresses.map((addr) => (
                  <div
                    key={addr.id}
                    className={`bg-[#121010] border p-5 space-y-3 text-xs ${
                      addr.isDefault ? 'border-[#D89682]' : 'border-white/15'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-sm font-semibold text-[#faf7f2]">
                            {addr.label}
                          </span>
                          {addr.isDefault && (
                            <span className="px-2 py-0.5 bg-[#D89682] text-[#0A0A0A] text-[9px] font-bold uppercase tracking-[0.14em]">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-[#F5C7B8] font-medium">{addr.recipientName}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingAddr(addr)}
                          className="p-1.5 text-[#e8dfd0]/65 hover:text-[#D89682] cursor-pointer"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr)}
                          className="p-1.5 text-rose-400 hover:text-rose-300 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-[#e8dfd0]/75 leading-relaxed">
                      {addr.address}, {addr.city}
                    </p>
                    {addr.phone && <p className="text-[#e8dfd0]/55">{addr.phone}</p>}

                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefaultAddress(addr.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D89682] hover:underline pt-1 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>Set as Default</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Order History & Payment Records Tab */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#faf7f2] flex items-center gap-2">
              <Package className="w-4 h-4 text-[#D89682]" />
              <span>Order History & Payment Records</span>
            </h2>
            {orders.length === 0 ? (
              <div className="bg-[#121010] border border-[#D89682]/20 p-10 text-center space-y-3">
                <p className="text-xs text-[#e8dfd0]/65">No orders placed yet.</p>
                <button
                  type="button"
                  onClick={() => setCurrentView('shop')}
                  className="btn-gold-shimmer px-6 py-2.5 text-[11px] font-bold uppercase tracking-[0.16em] cursor-pointer"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((ord) => {
                  const waHref = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                    `Hello MINAL KHAN! I would like to enquire about my order ${ord.orderNumber}.`
                  )}`;
                  return (
                    <div
                      key={ord.id}
                      className="bg-[#121010] border border-[#D89682]/20 p-5 sm:p-6 space-y-4 text-xs"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
                        <div>
                          <p className="font-mono text-sm font-bold text-[#F5C7B8]">
                            {ord.orderNumber}
                          </p>
                          <p className="text-[#e8dfd0]/60">
                            {ord.city} · {new Date(ord.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-1 bg-[#1b1814] border border-[#D89682]/30 text-[#F5C7B8] font-semibold">
                            {ord.orderStatus}
                          </span>
                          <span className="px-2.5 py-1 bg-[#0A0A0A] border border-white/15 text-[#e8dfd0]/80">
                            {ord.paymentStatus}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] text-[#e8dfd0]/75">
                        <div>
                          <span className="text-[#e8dfd0]/45 block uppercase tracking-wider text-[10px]">
                            Payment Method
                          </span>
                          <span className="font-semibold text-[#faf7f2]">
                            {ord.paymentMethod}
                            {ord.gatewayProvider ? ` (${ord.gatewayProvider})` : ''}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#e8dfd0]/45 block uppercase tracking-wider text-[10px]">
                            Reference
                          </span>
                          <span className="font-mono text-[#faf7f2]">
                            {ord.paymentReference || '—'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#e8dfd0]/45 block uppercase tracking-wider text-[10px]">
                            Total Paid / Due
                          </span>
                          <span className="text-sm font-bold text-[#F5C7B8] tabular-nums">
                            Rs. {ord.totalAmount.toLocaleString()}
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-[11px] text-[#e8dfd0]/55">
                          {ord.items.length} {ord.items.length === 1 ? 'item' : 'items'}
                        </p>
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#D89682]/45 text-[#F5C7B8] hover:bg-[#D89682] hover:text-[#0A0A0A] font-bold uppercase tracking-[0.14em] text-[10px] transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Enquire on WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
