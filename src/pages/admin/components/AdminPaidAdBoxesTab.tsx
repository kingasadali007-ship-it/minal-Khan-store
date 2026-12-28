import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';
import {
  Crown,
  Loader2,
  Upload,
  Save,
  RotateCcw,
  Trash2,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Banknote,
  Calendar,
  Eye,
  EyeOff,
} from 'lucide-react';
import { db } from '../../../firebase/config';
import { PaidAdRecord, PaidAdSlot, PaidAdSlotStatus } from '../../../types';
import { useToast } from '../../../components/ToastProvider';
import { processAndCompressImage } from '../../../utils/imageUtils';
import { PAID_AD_SLOTS_UPDATED_EVENT } from '../../../components/PaidAdBoxesSection';
import { AdBrandOverlay } from '../../../components/AdBrandOverlay';
import { MkMonogramIcon } from '../../../components/MkMonogramIcon';

const SLOT_NUMBERS: Array<1 | 2 | 3 | 4 | 5 | 6> = [1, 2, 3, 4, 5, 6];

interface SlotDraft {
  slotNumber: 1 | 2 | 3 | 4 | 5 | 6;
  enabled: boolean;
  advertiserName: string;
  advertiserContact: string;
  bannerImageUrl: string;
  destinationUrl: string;
  startDate: string;
  expiryDate: string;
  price: string;
  paymentReceived: string;
  status: PaidAdSlotStatus;
  paymentMethod: string;
  paymentReference: string;
  notes: string;
  activeRecordId?: string;
}

function emptyDraft(slotNumber: 1 | 2 | 3 | 4 | 5 | 6): SlotDraft {
  return {
    slotNumber,
    enabled: false,
    advertiserName: '',
    advertiserContact: '',
    bannerImageUrl: '',
    destinationUrl: '',
    startDate: '',
    expiryDate: '',
    price: '',
    paymentReceived: '',
    status: 'Unpaid',
    paymentMethod: 'Bank Transfer',
    paymentReference: '',
    notes: '',
  };
}

function isPastDate(dateStr?: string): boolean {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  return dateStr < today;
}

function formatPKR(value: number): string {
  return `PKR ${Math.round(value || 0).toLocaleString('en-PK')}`;
}

export const AdminPaidAdBoxesTab: React.FC = () => {
  const { showToast, confirmAction } = useToast();
  const [loading, setLoading] = useState(true);
  const [selectedSlot, setSelectedSlot] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [drafts, setDrafts] = useState<Record<number, SlotDraft>>(() => {
    const map: Record<number, SlotDraft> = {};
    SLOT_NUMBERS.forEach((n) => (map[n] = emptyDraft(n)));
    return map;
  });
  const [records, setRecords] = useState<PaidAdRecord[]>([]);
  const [savingSlot, setSavingSlot] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [slotsSnap, recordsSnap] = await Promise.all([
        getDocs(query(collection(db, 'paid_ad_slots'), limit(6))),
        getDocs(query(collection(db, 'paid_ad_records'), orderBy('createdAt', 'desc'), limit(100))),
      ]);

      const loadedSlots = new Map<number, PaidAdSlot>();
      slotsSnap.docs.forEach((d) => {
        const data = d.data() as PaidAdSlot;
        if (data.slotNumber >= 1 && data.slotNumber <= 6) {
          loadedSlots.set(data.slotNumber, { ...data, id: d.id });
        }
      });

      const loadedRecords: PaidAdRecord[] = recordsSnap.docs.map((d) => ({
        ...(d.data() as Omit<PaidAdRecord, 'id'>),
        id: d.id,
      }));
      setRecords(loadedRecords);

      const nextDrafts: Record<number, SlotDraft> = {};
      SLOT_NUMBERS.forEach((n) => {
        const slot = loadedSlots.get(n);
        const activeRec = loadedRecords.find((r) => r.slotNumber === n && !r.isArchived);
        nextDrafts[n] = {
          slotNumber: n,
          enabled: Boolean(slot?.enabled),
          advertiserName: slot?.advertiserName || activeRec?.advertiserName || '',
          advertiserContact: activeRec?.advertiserContact || '',
          bannerImageUrl: slot?.bannerImageUrl || activeRec?.bannerImageUrl || '',
          destinationUrl: slot?.destinationUrl || activeRec?.destinationUrl || '',
          startDate: slot?.startDate || activeRec?.startDate || '',
          expiryDate: slot?.expiryDate || activeRec?.expiryDate || '',
          price: activeRec ? String(activeRec.price ?? '') : '',
          paymentReceived: activeRec ? String(activeRec.paymentReceived ?? '') : '',
          status: slot?.status || activeRec?.paymentStatus || 'Unpaid',
          paymentMethod: activeRec?.paymentMethod || 'Bank Transfer',
          paymentReference: activeRec?.paymentReference || '',
          notes: activeRec?.notes || '',
          activeRecordId: activeRec?.id,
        };
      });
      setDrafts(nextDrafts);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load paid advertising slots.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = drafts[selectedSlot] || emptyDraft(selectedSlot);

  const updateCurrent = (patch: Partial<SlotDraft>) => {
    setDrafts((prev) => ({
      ...prev,
      [selectedSlot]: { ...prev[selectedSlot], ...patch },
    }));
  };

  const totals = useMemo(() => {
    const totalIncome = records.reduce((sum, r) => sum + (Number(r.paymentReceived) || 0), 0);
    const totalAgreed = records.reduce((sum, r) => sum + (Number(r.price) || 0), 0);
    const outstanding = Math.max(0, totalAgreed - totalIncome);
    const activeCount = SLOT_NUMBERS.filter((n) => {
      const d = drafts[n];
      return (
        d?.enabled &&
        d.advertiserName.trim() &&
        d.bannerImageUrl.trim() &&
        (d.status === 'Active' || d.status === 'Paid') &&
        !isPastDate(d.expiryDate)
      );
    }).length;
    return { totalIncome, totalAgreed, outstanding, activeCount };
  }, [records, drafts]);

  const handleUploadBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const compressed = await processAndCompressImage(file, 960, 540, 0.78);
      if (compressed.dataUrl.length > 260000) {
        showToast('Image is still large for Firestore. Try a smaller JPG/WebP or paste an image URL.', 'error');
        return;
      }
      updateCurrent({ bannerImageUrl: compressed.dataUrl });
      showToast('Banner compressed & ready. Click Save Slot to publish.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not process image.', 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    const d = current;
    const priceNum = Math.max(0, Number(d.price) || 0);
    const receivedNum = Math.max(0, Number(d.paymentReceived) || 0);

    if (d.destinationUrl.trim() && !/^https?:\/\//i.test(d.destinationUrl.trim())) {
      showToast('Destination URL must start with https:// or http://', 'error');
      return;
    }

    setSavingSlot(d.slotNumber);
    try {
      const nowIso = new Date().toISOString();
      const slotId = `slot_${d.slotNumber}`;

      // 1. Public display document (NO financial or contact fields!)
      const publicPayload: Omit<PaidAdSlot, 'id'> = {
        slotNumber: d.slotNumber,
        enabled: d.enabled,
        advertiserName: d.advertiserName.trim(),
        bannerImageUrl: d.bannerImageUrl.trim(),
        destinationUrl: d.destinationUrl.trim(),
        startDate: d.startDate,
        expiryDate: d.expiryDate,
        status: d.status,
        updatedAt: nowIso,
      };
      await setDoc(doc(db, 'paid_ad_slots', slotId), publicPayload, { merge: true });

      // 2. Private admin-only payment record (created/updated if advertiser name or payment exists)
      if (d.advertiserName.trim() || priceNum > 0 || receivedNum > 0) {
        const recId = d.activeRecordId || `adrec_${d.slotNumber}_${Date.now()}`;
        const existingRec = records.find((r) => r.id === recId);
        const recPayload: Omit<PaidAdRecord, 'id'> = {
          slotNumber: d.slotNumber,
          advertiserName: d.advertiserName.trim() || `Slot #${d.slotNumber} Advertiser`,
          advertiserContact: d.advertiserContact.trim(),
          bannerImageUrl: d.bannerImageUrl.trim(),
          destinationUrl: d.destinationUrl.trim(),
          startDate: d.startDate,
          expiryDate: d.expiryDate,
          price: priceNum,
          paymentReceived: receivedNum,
          paymentStatus: d.status,
          paymentMethod: d.paymentMethod.trim(),
          paymentReference: d.paymentReference.trim(),
          notes: d.notes.trim(),
          isArchived: false,
          createdAt: existingRec?.createdAt || nowIso,
          updatedAt: nowIso,
        };
        await setDoc(doc(db, 'paid_ad_records', recId), recPayload, { merge: true });
        updateCurrent({ activeRecordId: recId });
      }

      window.dispatchEvent(new CustomEvent(PAID_AD_SLOTS_UPDATED_EVENT));
      await loadData();
      showToast(`Paid Advertising Slot #${d.slotNumber} saved.`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save advertising slot.', 'error');
    } finally {
      setSavingSlot(null);
    }
  };

  const handleArchiveAndReplace = async () => {
    const ok = await confirmAction({
      title: `Archive & Reset Slot #${current.slotNumber}?`,
      message:
        'The current advertiser record and actual recorded payment remain saved in your payment history. The storefront slot will become available for a new advertiser.',
      confirmText: 'Archive & Clear Slot',
    });
    if (!ok) return;

    setSavingSlot(current.slotNumber);
    try {
      const nowIso = new Date().toISOString();
      if (current.activeRecordId) {
        await updateDoc(doc(db, 'paid_ad_records', current.activeRecordId), {
          isArchived: true,
          paymentStatus: current.status === 'Paid' ? 'Paid' : 'Expired',
          updatedAt: nowIso,
        });
      }
      await setDoc(
        doc(db, 'paid_ad_slots', `slot_${current.slotNumber}`),
        {
          slotNumber: current.slotNumber,
          enabled: false,
          advertiserName: '',
          bannerImageUrl: '',
          destinationUrl: '',
          startDate: '',
          expiryDate: '',
          status: 'Unpaid',
          updatedAt: nowIso,
        },
        { merge: true }
      );
      window.dispatchEvent(new CustomEvent(PAID_AD_SLOTS_UPDATED_EVENT));
      await loadData();
      showToast(`Slot #${current.slotNumber} archived and ready for a new advertiser.`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not archive slot.', 'error');
    } finally {
      setSavingSlot(null);
    }
  };

  const handleDeleteRecord = async (rec: PaidAdRecord) => {
    const ok = await confirmAction({
      title: 'Delete advertiser record?',
      message: `Remove payment record for "${rec.advertiserName}" (${formatPKR(rec.paymentReceived)})? This updates total recorded income.`,
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteDoc(doc(db, 'paid_ad_records', rec.id));
      await loadData();
      showToast('Advertiser record deleted.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete record.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
            Six Paid Advertising Boxes — It&apos;s My Earning
          </h2>
          <p className="text-xs text-stone-500">
            Your own direct paid advertising inventory (separate from Google AdSense). Records actual payments only — zero fake advertisers or fabricated earnings.
          </p>
        </div>
      </div>

      {/* Real Recorded Income KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0A0A0A] text-[#faf7f2] rounded-2xl p-4 border border-[#D89682]/30 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D89682]">
            Actual Income Received
          </p>
          <p className="font-display text-xl sm:text-2xl font-bold tabular-nums">
            {formatPKR(totals.totalIncome)}
          </p>
          <p className="text-[10px] text-[#faf7f2]/55">Sum of recorded payments only</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-stone-200 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">
            Total Contracted
          </p>
          <p className="font-display text-xl sm:text-2xl font-bold text-[#0A0A0A] tabular-nums">
            {formatPKR(totals.totalAgreed)}
          </p>
          <p className="text-[10px] text-stone-500">Agreed pricing across records</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-stone-200 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">
            Balance Pending
          </p>
          <p className="font-display text-xl sm:text-2xl font-bold text-amber-700 tabular-nums">
            {formatPKR(totals.outstanding)}
          </p>
          <p className="text-[10px] text-stone-500">Unpaid / partial balance</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-stone-200 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">
            Active Live Slots
          </p>
          <p className="font-display text-xl sm:text-2xl font-bold text-emerald-700 tabular-nums">
            {totals.activeCount} / 6
          </p>
          <p className="text-[10px] text-stone-500">Shown 3×2 above footer</p>
        </div>
      </div>

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-stone-500">
          <Loader2 className="w-4 h-4 animate-spin text-[#D89682]" />
          <span>Loading six advertising slots...</span>
        </div>
      ) : (
        <>
          {/* 6-Slot Selector Grid (mirrors storefront 3×2 layout) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {SLOT_NUMBERS.map((n) => {
              const d = drafts[n];
              const expired = isPastDate(d?.expiryDate);
              const selected = selectedSlot === n;
              const live =
                Boolean(d?.enabled) &&
                Boolean(d?.advertiserName.trim()) &&
                Boolean(d?.bannerImageUrl.trim()) &&
                (d.status === 'Active' || d.status === 'Paid') &&
                !expired;

              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => setSelectedSlot(n)}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                    selected
                      ? 'bg-[#0A0A0A] text-[#faf7f2] border-[#D89682] shadow-md'
                      : 'bg-white text-[#0A0A0A] border-stone-200 hover:border-[#D89682]/60'
                  }`}
                >
                  <div className="w-14 h-10 rounded-lg overflow-hidden bg-stone-900 border border-[#D89682]/30 shrink-0 flex items-center justify-center">
                    {d?.bannerImageUrl ? (
                      <img
                        src={d.bannerImageUrl}
                        alt={`Slot ${n}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Crown className="w-4 h-4 text-[#D89682]/60" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#D89682]">
                        Slot #{n}
                      </span>
                      <span
                        className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                          live
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : expired
                            ? 'bg-rose-500/20 text-rose-400'
                            : selected
                            ? 'bg-white/10 text-stone-300'
                            : 'bg-stone-100 text-stone-500'
                        }`}
                      >
                        {live ? 'Live' : expired ? 'Expired' : d?.status || 'Unpaid'}
                      </span>
                    </div>
                    <p className="text-xs font-semibold truncate mt-0.5">
                      {d?.advertiserName.trim() || 'Available Space'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Slot Editor Form */}
          <form
            onSubmit={handleSaveSlot}
            className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5 text-xs"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0A0A0A]">
                  Editing Advertising Slot #{current.slotNumber}
                </h3>
                <p className="text-[11px] text-stone-500">
                  Financial and contact fields stay strictly private (Admin-only Firestore collection).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateCurrent({ enabled: !current.enabled })}
                  className={`px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    current.enabled
                      ? 'bg-[#0A0A0A] text-[#D89682]'
                      : 'bg-stone-200 text-stone-600'
                  }`}
                >
                  {current.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{current.enabled ? 'Enabled' : 'Disabled'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleArchiveAndReplace}
                  disabled={savingSlot === current.slotNumber}
                  className="px-3 py-1.5 rounded-lg border border-stone-300 bg-[#faf7f2] hover:border-[#D89682] text-stone-700 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Archive &amp; Replace</span>
                </button>
                <button
                  type="submit"
                  disabled={savingSlot === current.slotNumber}
                  className="px-4 py-1.5 rounded-lg bg-[#0A0A0A] text-[#D89682] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {savingSlot === current.slotNumber ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>Save Slot</span>
                </button>
              </div>
            </div>

            {isPastDate(current.expiryDate) && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2 text-[11px]">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>
                  Expiry date ({current.expiryDate}) has passed — this slot is automatically hidden on the storefront. Update dates or click <strong>Archive &amp; Replace</strong>.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Advertiser / Business Name
                </label>
                <input
                  type="text"
                  value={current.advertiserName}
                  onChange={(e) => updateCurrent({ advertiserName: e.target.value })}
                  placeholder="e.g. Royal Jewellers Lahore"
                  className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Advertiser Contact (Private — Admin Only)
                </label>
                <input
                  type="text"
                  value={current.advertiserContact}
                  onChange={(e) => updateCurrent({ advertiserContact: e.target.value })}
                  placeholder="WhatsApp / contact person"
                  className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block font-semibold text-stone-700 mb-1">
                  Banner Image (Upload Compressed or Paste URL — 16:9 recommended)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={current.bannerImageUrl}
                    onChange={(e) => updateCurrent({ bannerImageUrl: e.target.value })}
                    placeholder="https://... or upload below"
                    className="flex-1 px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono text-[11px] outline-none focus:border-[#D89682]"
                  />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadBanner}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="px-4 py-2 rounded-xl border border-[#D89682]/50 bg-[#faf7f2] hover:bg-[#D89682]/15 font-bold text-[#0A0A0A] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    <span>Upload Banner</span>
                  </button>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block font-semibold text-stone-700 mb-1">
                  Destination URL (Optional, https://...)
                </label>
                <input
                  type="text"
                  value={current.destinationUrl}
                  onChange={(e) => updateCurrent({ destinationUrl: e.target.value })}
                  placeholder="https://advertiser-website.com"
                  className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono text-[11px] outline-none focus:border-[#D89682]"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1 inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Start Date
                </label>
                <input
                  type="date"
                  value={current.startDate}
                  onChange={(e) => updateCurrent({ startDate: e.target.value })}
                  className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1 inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Expiry Date
                </label>
                <input
                  type="date"
                  value={current.expiryDate}
                  onChange={(e) => updateCurrent({ expiryDate: e.target.value })}
                  className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1 inline-flex items-center gap-1">
                  <Banknote className="w-3 h-3" /> Advertising Price (PKR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={current.price}
                  onChange={(e) => updateCurrent({ price: e.target.value })}
                  placeholder="0"
                  className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Actual Payment Received (PKR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={current.paymentReceived}
                  onChange={(e) => updateCurrent({ paymentReceived: e.target.value })}
                  placeholder="0"
                  className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Slot Status</label>
                <select
                  value={current.status}
                  onChange={(e) => updateCurrent({ status: e.target.value as PaidAdSlotStatus })}
                  className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                >
                  <option value="Active">Active (Live on Storefront)</option>
                  <option value="Paid">Paid (Live on Storefront)</option>
                  <option value="Unpaid">Unpaid (Hidden until Paid)</option>
                  <option value="Expired">Expired (Hidden)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Payment Method &amp; Reference (Private)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={current.paymentMethod}
                    onChange={(e) => updateCurrent({ paymentMethod: e.target.value })}
                    placeholder="Bank / JazzCash"
                    className="px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                  />
                  <input
                    type="text"
                    value={current.paymentReference}
                    onChange={(e) => updateCurrent({ paymentReference: e.target.value })}
                    placeholder="Ref / TID #"
                    className="px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono outline-none focus:border-[#D89682]"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block font-semibold text-stone-700 mb-1">Admin Notes (Private)</label>
                <input
                  type="text"
                  value={current.notes}
                  onChange={(e) => updateCurrent({ notes: e.target.value })}
                  placeholder="Invoice notes or renewal agreement"
                  className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>
            </div>

            {/* Live Storefront Preview */}
            <div className="pt-4 border-t border-stone-100 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Storefront Card Preview (Slot #{current.slotNumber})
              </span>
              <div className="max-w-sm bg-[#121010] border border-[#D89682]/35 overflow-hidden text-[#faf7f2] shadow-lg">
                <div className="relative aspect-[16/9] bg-[#181512] flex items-center justify-center overflow-hidden">
                  {current.bannerImageUrl ? (
                    <img
                      src={current.bannerImageUrl}
                      alt={current.advertiserName || 'Preview'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center space-y-1.5">
                      <MkMonogramIcon className="w-12 h-12 mx-auto" />
                      <p className="text-[10px] text-[#e8dfd0]/60 uppercase tracking-widest">
                        Upload 16:9 Banner
                      </p>
                    </div>
                  )}
                  <AdBrandOverlay label="Sponsored" />
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D89682]">
                      It&apos;s My Earning
                    </p>
                    <p className="font-display text-sm font-semibold truncate">
                      {current.advertiserName || `Space #${current.slotNumber} Open for Partner`}
                    </p>
                  </div>
                  {current.destinationUrl && <ExternalLink className="w-4 h-4 text-[#D89682] shrink-0" />}
                </div>
              </div>
            </div>
          </form>

          {/* Private Advertiser Payment History */}
          <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div>
                <h3 className="font-display text-base font-bold text-[#0A0A0A]">
                  Advertiser Records &amp; Actual Payment History
                </h3>
                <p className="text-[11px] text-stone-500">
                  Private Admin-only ledger showing every active and archived paid advertising record.
                </p>
              </div>
              <span className="text-xs font-bold text-[#0A0A0A] tabular-nums">
                Total Received: {formatPKR(totals.totalIncome)}
              </span>
            </div>

            {records.length === 0 ? (
              <p className="text-xs text-stone-500 text-center py-8">
                No advertiser payment records yet. Actual recorded payments will appear here.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 text-stone-500 uppercase text-[10px] tracking-wider">
                      <th className="py-2 pr-3">Slot</th>
                      <th className="py-2 pr-3">Advertiser</th>
                      <th className="py-2 pr-3">Dates</th>
                      <th className="py-2 pr-3">Price</th>
                      <th className="py-2 pr-3">Received</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {records.map((rec) => (
                      <tr key={rec.id} className={rec.isArchived ? 'opacity-65' : ''}>
                        <td className="py-2.5 pr-3 font-mono font-bold">#{rec.slotNumber}</td>
                        <td className="py-2.5 pr-3">
                          <p className="font-semibold text-[#0A0A0A]">{rec.advertiserName}</p>
                          {rec.advertiserContact && (
                            <p className="text-[10px] text-stone-500">{rec.advertiserContact}</p>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 text-[11px] text-stone-600 whitespace-nowrap">
                          {rec.startDate || '—'} → {rec.expiryDate || '—'}
                        </td>
                        <td className="py-2.5 pr-3 tabular-nums">{formatPKR(rec.price)}</td>
                        <td className="py-2.5 pr-3 font-bold text-emerald-700 tabular-nums">
                          {formatPKR(rec.paymentReceived)}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className="px-2 py-0.5 rounded bg-stone-100 text-[10px] font-bold">
                            {rec.isArchived ? 'Archived' : rec.paymentStatus}
                          </span>
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord(rec)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                            title="Delete record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
