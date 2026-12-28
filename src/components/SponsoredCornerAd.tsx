import React, { useEffect, useState } from 'react';
import { X, ArrowUpRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { AdSenseUnit, AdUnitStatus } from './AdSenseUnit';
import { AdBrandOverlay } from './AdBrandOverlay';
import {
  canActivateAdSenseCorner,
  getAdDeviceVisibilityClass,
  isViewBlockedForAds,
} from '../utils/adConfig';

interface SponsoredCornerAdProps {
  currentView: string;
  onNavigate: (view: string) => void;
}

const SESSION_DISMISS_KEY = 'mk_sponsored_dismissed_session';
const DAY_DISMISS_KEY = 'mk_sponsored_dismissed_day';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function isDismissedByFrequency(frequency?: 'always' | 'once-per-session' | 'once-per-day'): boolean {
  if (typeof window === 'undefined' || !frequency || frequency === 'always') return false;
  try {
    if (frequency === 'once-per-session') {
      return window.sessionStorage.getItem(SESSION_DISMISS_KEY) === '1';
    }
    if (frequency === 'once-per-day') {
      const ts = Number(window.localStorage.getItem(DAY_DISMISS_KEY) || 0);
      return ts > 0 && Date.now() - ts < ONE_DAY_MS;
    }
  } catch {
    return false;
  }
  return false;
}

function recordDismiss(frequency?: 'always' | 'once-per-session' | 'once-per-day'): void {
  if (typeof window === 'undefined') return;
  try {
    if (frequency === 'once-per-session') {
      window.sessionStorage.setItem(SESSION_DISMISS_KEY, '1');
    } else if (frequency === 'once-per-day') {
      window.localStorage.setItem(DAY_DISMISS_KEY, String(Date.now()));
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

/**
 * Subtle ChatGPT-inspired bottom-left Sponsored placement.
 * - Never overlaps the WhatsApp button (bottom-right), header navigation, cart, or checkout controls.
 * - Clearly displays the "Sponsored" micro-label with a clean dismiss button.
 * - Shows ZERO fake ads and ZERO empty boxes:
 *   In Google AdSense mode, stays visually hidden until Google confirms `data-ad-status="filled"`,
 *   and unmounts completely if unfilled or blocked.
 */
export const SponsoredCornerAd: React.FC<SponsoredCornerAdProps> = ({
  currentView,
  onNavigate,
}) => {
  const { storeSettings } = useStore();
  const ad = storeSettings.sponsoredAd;
  const frequency = ad?.frequency || 'once-per-session';

  const [dismissed, setDismissed] = useState<boolean>(() => isDismissedByFrequency(frequency));
  const [adStatus, setAdStatus] = useState<AdUnitStatus>('idle');

  useEffect(() => {
    setDismissed(isDismissedByFrequency(frequency));
  }, [frequency]);

  const placementAllowsCorner =
    ad?.placement === 'bottom-left' || ad?.placement === 'both' || !ad?.placement;

  const isAdSenseMode = ad?.mode === 'adsense';
  const isCustomMode = ad?.mode === 'custom';
  const activeAdSense = canActivateAdSenseCorner(ad);
  const hasValidPartnerContent = !isAdSenseMode && !isCustomMode && Boolean(ad?.title?.trim());

  const deviceClass = getAdDeviceVisibilityClass(ad);
  const blockedView = isViewBlockedForAds(currentView, ad);

  const shouldMount =
    Boolean(ad?.enabled) &&
    !dismissed &&
    !blockedView &&
    placementAllowsCorner &&
    deviceClass !== 'hidden' &&
    (activeAdSense || hasValidPartnerContent);

  if (!shouldMount || !ad) {
    return null;
  }

  // If AdSense fails, is blocked, or returns unfilled and auto-hide is enabled, unmount completely.
  const autoHideUnfilled = ad.autoHideUnfilled !== false;
  if (activeAdSense && autoHideUnfilled && (adStatus === 'unfilled' || adStatus === 'blocked')) {
    return null;
  }

  // Keep container in flow with measurable width while AdSense checks fill,
  // but visually hidden so shoppers never see an empty box.
  const isVisuallyRevealed = !activeAdSense || adStatus === 'filled';

  const handleDismiss = () => {
    recordDismiss(frequency);
    setDismissed(true);
  };

  const link = ad.ctaLink?.trim();
  const isExternalLink = Boolean(link && (link.startsWith('http://') || link.startsWith('https://')));

  const handleInternalOpen = () => {
    if (!link || isExternalLink) return;
    onNavigate(link.replace(/^\//, '') || 'shop');
  };

  const isStandard = ad.size === 'standard';
  const widthClass = isStandard ? 'max-w-[316px]' : 'max-w-[264px]';

  const partnerInner = (
    <>
      {ad.imageUrl && (
        <img
          src={ad.imageUrl}
          alt={ad.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          className={`${
            isStandard ? 'w-12 h-12' : 'w-10 h-10'
          } object-cover shrink-0 border border-[#D89682]/20 bg-[#181512]`}
        />
      )}
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-xs font-medium text-[#faf7f2] group-hover:text-[#F5C7B8] transition-colors line-clamp-1">
          {ad.title}
        </p>
        {ad.subtitle && (
          <p className="text-[11px] text-[#e8dfd0]/60 line-clamp-2 leading-snug">
            {ad.subtitle}
          </p>
        )}
        {link && (
          <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.12em] text-[#D89682] pt-0.5">
            <span>{ad.ctaText || 'Learn More'}</span>
            <ArrowUpRight className="w-3 h-3" />
          </span>
        )}
      </div>
    </>
  );

  return (
    <aside
      aria-label="Sponsored placement"
      aria-hidden={!isVisuallyRevealed}
      className={`${deviceClass} fixed bottom-5 left-4 sm:left-5 z-30 w-[calc(100vw-6.5rem)] ${widthClass} bg-[#0A0A0A]/94 backdrop-blur-md border border-[#D89682]/65 shadow-[0_12px_34px_rgba(0,0,0,0.82)] overflow-hidden transition-all duration-300 ${
        isVisuallyRevealed
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-2 pointer-events-none'
      }`}
    >
      {/* Persistent MinalKhanLogo + Sponsored micro-header visible above active ads */}
      <div className="relative z-30 flex items-center justify-between gap-2 px-3 py-1.5 bg-[#0A0A0A] border-b border-[#D89682]/35">
        <AdBrandOverlay inline label={ad.sponsorLabel || 'Sponsored'} className="min-w-0" />
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss sponsored placement"
          className="text-[#F5C7B8]/55 hover:text-[#F5C7B8] transition-colors p-0.5 cursor-pointer shrink-0"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      {activeAdSense ? (
        <div className="relative p-2 bg-[#0A0A0A]">
          <AdSenseUnit
            clientId={ad.adsenseClientId || ''}
            slotId={ad.adsenseSlotId || ''}
            format={ad.adFormat || 'auto'}
            requireConsent={ad.requireConsent !== false}
            minHeight={50}
            onStatusChange={setAdStatus}
          />
        </div>
      ) : isExternalLink && link ? (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className={`${isStandard ? 'p-3 gap-3' : 'p-2.5 gap-2.5'} flex items-center cursor-pointer group`}
        >
          {partnerInner}
        </a>
      ) : (
        <div
          onClick={link ? handleInternalOpen : undefined}
          className={`${isStandard ? 'p-3 gap-3' : 'p-2.5 gap-2.5'} flex items-center ${
            link ? 'cursor-pointer group' : ''
          }`}
        >
          {partnerInner}
        </div>
      )}
    </aside>
  );
};
