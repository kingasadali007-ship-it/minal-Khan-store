import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  AD_CONSENT_EVENT,
  AdConsentChoice,
  canActivateAdSenseCorner,
  canActivateAdSenseInline,
  isViewBlockedForAds,
  readAdConsent,
  saveAdConsent,
} from '../utils/adConfig';

interface AdConsentBannerProps {
  currentView: string;
  onNavigate: (view: string) => void;
}

/**
 * Lightweight, non-blocking privacy consent notice.
 * Appears ONLY when an approved Google AdSense unit is enabled AND consent mode is active
 * AND the visitor has not yet chosen personalized vs. non-personalized advertising.
 */
export const AdConsentBanner: React.FC<AdConsentBannerProps> = ({
  currentView,
  onNavigate,
}) => {
  const { storeSettings } = useStore();
  const ad = storeSettings.sponsoredAd;
  const [consent, setConsent] = useState<AdConsentChoice>(() => readAdConsent());

  useEffect(() => {
    const sync = (e: Event) => {
      const detail = (e as CustomEvent<AdConsentChoice>).detail;
      setConsent(detail ?? readAdConsent());
    };
    window.addEventListener(AD_CONSENT_EVENT, sync);
    return () => window.removeEventListener(AD_CONSENT_EVENT, sync);
  }, []);

  const hasActiveAdSense = canActivateAdSenseCorner(ad) || canActivateAdSenseInline(ad);
  const shouldShow =
    hasActiveAdSense &&
    ad?.requireConsent !== false &&
    consent === null &&
    !isViewBlockedForAds(currentView, ad);

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.aside
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.25 }}
          aria-label="Advertising privacy preference"
          className="fixed bottom-4 left-4 right-20 sm:right-auto sm:max-w-sm z-40 bg-[#121010]/96 backdrop-blur-md border border-[#D89682]/30 shadow-[0_14px_40px_rgba(0,0,0,0.68)] p-4 text-[#faf7f2]"
        >
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#D89682] shrink-0 mt-0.5" />
            <div className="space-y-2.5 min-w-0">
              <p className="text-[11px] leading-relaxed text-[#e8dfd0]/80">
                Optional sponsored ads may use cookies to support this store. Choose whether to allow personalized ads or essential non-personalized ads only.{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="text-[#D89682] underline underline-offset-2 hover:text-[#F5C7B8] cursor-pointer"
                >
                  Privacy Policy
                </button>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => saveAdConsent('accepted')}
                  className="px-3 py-1.5 bg-[#D89682] text-[#0A0A0A] text-[10px] font-bold uppercase tracking-[0.14em] hover:bg-[#F5C7B8] transition-colors cursor-pointer"
                >
                  Accept Personalized
                </button>
                <button
                  type="button"
                  onClick={() => saveAdConsent('declined')}
                  className="px-3 py-1.5 border border-white/20 text-[#faf7f2]/85 text-[10px] font-semibold uppercase tracking-[0.14em] hover:border-[#D89682]/50 hover:text-[#F5C7B8] transition-colors cursor-pointer"
                >
                  Essential Only
                </button>
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
