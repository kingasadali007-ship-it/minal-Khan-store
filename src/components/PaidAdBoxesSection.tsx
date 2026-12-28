import React, { useEffect, useState } from 'react';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { db } from '../firebase/config';
import { PaidAdSlot } from '../types';
import { useStore } from '../context/StoreContext';
import { AdBrandOverlay } from './AdBrandOverlay';
import { MkMonogramIcon } from './MkMonogramIcon';
import { SmartImage } from './SmartImage';

export const PAID_AD_SLOTS_CACHE_KEY = 'mk_paid_ad_slots_v1';
export const PAID_AD_SLOTS_UPDATED_EVENT = 'mk-paid-ad-slots-updated';
const SLOT_NUMBERS: Array<1 | 2 | 3 | 4 | 5 | 6> = [1, 2, 3, 4, 5, 6];

function isDateExpired(expiryDate?: string): boolean {
  if (!expiryDate || !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) return false;
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;
  return expiryDate < todayStr;
}

function isDateNotStarted(startDate?: string): boolean {
  if (!startDate || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return false;
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;
  return startDate > todayStr;
}

function readCachedSlots(): PaidAdSlot[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(PAID_AD_SLOTS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Six Paid Advertising Boxes ("It's My Earning") — separate from Google AdSense.
 * - Placed directly above the footer on the homepage.
 * - Desktop: 3 columns × 2 rows | Tablet: 2 columns | Mobile: 1 column.
 * - Displays ZERO fake advertisers, clicks, or earnings.
 * - Unbooked/expired slots render cleanly as available spaces with WhatsApp booking enquiry.
 */
export const PaidAdBoxesSection: React.FC = () => {
  const { storeSettings } = useStore();
  const [slots, setSlots] = useState<PaidAdSlot[]>(() => readCachedSlots() || []);

  useEffect(() => {
    let active = true;

    const fetchSlots = async () => {
      try {
        const snap = await getDocs(query(collection(db, 'paid_ad_slots'), limit(6)));
        if (!active) return;
        const loaded: PaidAdSlot[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<PaidAdSlot, 'id'>),
          id: d.id,
        }));
        setSlots(loaded);
        try {
          window.sessionStorage.setItem(PAID_AD_SLOTS_CACHE_KEY, JSON.stringify(loaded));
        } catch {
          // ignore session storage errors
        }
      } catch {
        // Leave empty slots as available spaces on transient/offline errors
      }
    };

    const cached = readCachedSlots();
    if (!cached) {
      fetchSlots();
    }

    const handleRefresh = () => {
      try {
        window.sessionStorage.removeItem(PAID_AD_SLOTS_CACHE_KEY);
      } catch {
        // ignore
      }
      fetchSlots();
    };

    window.addEventListener(PAID_AD_SLOTS_UPDATED_EVENT, handleRefresh);
    return () => {
      active = false;
      window.removeEventListener(PAID_AD_SLOTS_UPDATED_EVENT, handleRefresh);
    };
  }, []);

  const slotMap = new Map<number, PaidAdSlot>();
  slots.forEach((s) => {
    if (s.slotNumber >= 1 && s.slotNumber <= 6) {
      slotMap.set(s.slotNumber, s);
    }
  });

  const cleanPhone = (storeSettings.whatsappNumber || '923001234567').replace(/[^0-9]/g, '');

  return (
    <section
      aria-label="Paid Sponsored Partner Advertisements"
      className="py-14 sm:py-18 bg-[#0A0A0A] border-t border-[#D89682]/25"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#D89682]/20">
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#D89682]">
              Sponsored Partners
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#faf7f2]">
              It&apos;s My Earning
            </h2>
          </div>
          <p className="text-xs text-[#e8dfd0]/60 max-w-sm">
            Six direct partner advertising spaces reserved for verified businesses.
          </p>
        </div>

        {/* EXACTLY SIX boxes: Desktop 3x2, Tablet 2 cols, Mobile 1 col */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {SLOT_NUMBERS.map((num) => {
            const slot = slotMap.get(num);
            const hasLiveCreative =
              Boolean(slot?.enabled) &&
              slot?.status !== 'Expired' &&
              slot?.status !== 'Unpaid' &&
              !isDateExpired(slot?.expiryDate) &&
              !isDateNotStarted(slot?.startDate) &&
              Boolean(slot?.advertiserName?.trim()) &&
              Boolean(slot?.bannerImageUrl?.trim());

            const rawUrl = slot?.destinationUrl?.trim();
            const safeUrl =
              rawUrl && (rawUrl.startsWith('https://') || rawUrl.startsWith('http://'))
                ? rawUrl
                : '';

            if (hasLiveCreative && slot) {
              const cardContent = (
                <>
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#141110]">
                    <SmartImage
                      src={slot.bannerImageUrl}
                      alt={`${slot.advertiserName} — Sponsored`}
                      shimmerVariant="dark"
                      className="w-full h-full object-cover object-center transform-gpu transition-transform duration-300 ease-out group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/80 via-transparent to-[#0A0A0A]/35 pointer-events-none" />
                    <AdBrandOverlay label="Sponsored" />
                  </div>

                  <div className="p-4 flex-1 flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D89682]">
                        It&apos;s My Earning
                      </p>
                      <h3 className="font-display text-sm sm:text-base font-semibold text-[#faf7f2] group-hover:text-[#F5C7B8] transition-colors truncate">
                        {slot.advertiserName}
                      </h3>
                    </div>
                    {safeUrl && (
                      <span className="w-8 h-8 shrink-0 border border-[#D89682]/35 flex items-center justify-center text-[#D89682] group-hover:bg-[#D89682] group-hover:text-[#0A0A0A] transition-colors">
                        <ArrowUpRight className="w-4 h-4" />
                      </span>
                    )}
                  </div>
                </>
              );

              if (safeUrl) {
                return (
                  <a
                    key={`paid-slot-${num}`}
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="group flex flex-col bg-[#121010] border border-[#D89682]/32 hover:border-[#D89682] shadow-[0_12px_30px_rgba(0,0,0,0.45)] hover:shadow-[0_16px_38px_rgba(216, 150, 130,0.16)] transition-all duration-300 overflow-hidden"
                  >
                    {cardContent}
                  </a>
                );
              }

              return (
                <article
                  key={`paid-slot-${num}`}
                  className="group flex flex-col bg-[#121010] border border-[#D89682]/32 hover:border-[#D89682]/70 shadow-[0_12px_30px_rgba(0,0,0,0.45)] transition-all duration-300 overflow-hidden"
                >
                  {cardContent}
                </article>
              );
            }

            // Empty / Available Ad Slot (Zero fake advertisers)
            const waHref = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
              `Hello MINAL KHAN! I would like to book Paid Advertising Space #${num} on minalkhan.store.`
            )}`;

            return (
              <article
                key={`paid-slot-${num}`}
                className="group flex flex-col bg-[#121010] border border-[#D89682]/25 hover:border-[#D89682]/65 shadow-[0_12px_30px_rgba(0,0,0,0.45)] transition-all duration-300 overflow-hidden"
              >
                <div className="relative aspect-[16/9] w-full bg-gradient-to-br from-[#161010] via-[#0A0A0A] to-[#1a110f] flex flex-col items-center justify-center p-5 text-center border-b border-[#D89682]/30">
                  <AdBrandOverlay label="Sponsored" />
                  <MkMonogramIcon className="w-12 h-12 sm:w-14 sm:h-14 mb-2.5 drop-shadow-[0_4px_16px_rgba(245,199,184,0.22)]" />
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#F5C7B8]">
                    It&apos;s My Earning
                  </p>
                  <p className="text-[11px] text-[#e8dfd0]/50 mt-1">
                    Advertising Slot #{num} · Available
                  </p>
                </div>

                <div className="p-4 flex-1 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D89682]/80">
                      It&apos;s My Earning
                    </p>
                    <p className="font-display text-sm font-medium text-[#faf7f2]/85 truncate">
                      Space #{num} Open for Partner
                    </p>
                  </div>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#D89682]/40 text-[#F5C7B8] hover:bg-[#D89682] hover:text-[#0A0A0A] text-[10px] font-bold uppercase tracking-[0.12em] transition-colors shrink-0 whitespace-nowrap"
                  >
                    <MessageCircle className="w-3 h-3" />
                    <span>Book</span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
