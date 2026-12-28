import { SponsoredAdConfig } from '../types';

export const ALWAYS_BLOCKED_AD_VIEWS = ['admin', 'cart', 'checkout', 'auth'] as const;

export const OPTIONAL_EXCLUDABLE_VIEWS: Array<{ id: string; label: string }> = [
  { id: 'account', label: 'Customer Account' },
  { id: 'box-builder', label: 'Custom Gift Box Builder' },
  { id: 'wishlist', label: 'Wishlist' },
  { id: 'contact', label: 'WhatsApp Support / Contact' },
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'terms', label: 'Terms & Delivery' },
];

export const AD_CONSENT_STORAGE_KEY = 'mk_ad_consent';
export const AD_CONSENT_EVENT = 'mk-ad-consent-change';
export const ADSENSE_CERT_AUTHORITY_ID = 'f08c47fec0942fa0';

export type AdConsentChoice = 'accepted' | 'declined' | null;

const ADSENSE_CLIENT_REGEX = /^ca-pub-\d{10,20}$/;
const ADSENSE_SLOT_REGEX = /^\d{6,20}$/;

export function isValidAdSenseClientId(value?: string): boolean {
  if (!value) return false;
  return ADSENSE_CLIENT_REGEX.test(value.trim());
}

export function isValidAdSenseSlotId(value?: string): boolean {
  if (!value) return false;
  return ADSENSE_SLOT_REGEX.test(value.trim());
}

export function buildAdsTxtLine(clientId?: string): string {
  const trimmed = (clientId || '').trim();
  if (!isValidAdSenseClientId(trimmed)) return '';
  const pubId = trimmed.replace(/^ca-/, '');
  return `google.com, ${pubId}, DIRECT, ${ADSENSE_CERT_AUTHORITY_ID}`;
}

export function isViewBlockedForAds(view: string, ad?: SponsoredAdConfig): boolean {
  if ((ALWAYS_BLOCKED_AD_VIEWS as readonly string[]).includes(view)) {
    return true;
  }
  const extraExcluded = ad?.excludedPages || [];
  return extraExcluded.includes(view);
}

/**
 * Generates Tailwind responsive display classes honoring desktop, tablet, and mobile settings.
 * Breakpoints: mobile <640px, tablet 640px–1023px (`sm`..`lg`), desktop >=1024px (`lg+`).
 */
export function getAdDeviceVisibilityClass(ad?: SponsoredAdConfig): string {
  const mobile = ad?.showOnMobile !== false;
  const tablet = ad?.showOnTablet !== false;
  const desktop = ad?.showOnDesktop !== false;

  if (!mobile && !tablet && !desktop) return 'hidden';

  const parts: string[] = [];
  parts.push(mobile ? 'block' : 'hidden');
  parts.push(tablet ? 'sm:block' : 'sm:hidden');
  parts.push(desktop ? 'lg:block' : 'lg:hidden');
  return parts.join(' ');
}

export function readAdConsent(): AdConsentChoice {
  if (typeof window === 'undefined') return null;
  try {
    const value = window.localStorage.getItem(AD_CONSENT_STORAGE_KEY);
    if (value === 'accepted' || value === 'declined') return value;
  } catch {
    return null;
  }
  return null;
}

export function saveAdConsent(choice: 'accepted' | 'declined'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AD_CONSENT_STORAGE_KEY, choice);
  } catch {
    // Ignore storage quota or restricted browsing mode errors
  }
  window.dispatchEvent(new CustomEvent(AD_CONSENT_EVENT, { detail: choice }));
}

export function canActivateAdSenseCorner(ad?: SponsoredAdConfig): boolean {
  if (!ad?.enabled || ad.mode !== 'adsense') return false;
  if (ad.networkStatus !== 'approved-active') return false;
  if (!isValidAdSenseClientId(ad.adsenseClientId)) return false;
  if (!isValidAdSenseSlotId(ad.adsenseSlotId)) return false;
  const placement = ad.placement || 'bottom-left';
  return placement === 'bottom-left' || placement === 'both';
}

export function canActivateAdSenseInline(ad?: SponsoredAdConfig): boolean {
  if (!ad?.enabled || ad.mode !== 'adsense') return false;
  if (ad.networkStatus !== 'approved-active') return false;
  if (!isValidAdSenseClientId(ad.adsenseClientId)) return false;
  const slotId = ad.adsenseInlineSlotId?.trim() || ad.adsenseSlotId?.trim();
  if (!isValidAdSenseSlotId(slotId)) return false;
  const placement = ad.placement || 'bottom-left';
  return placement === 'lower-home' || placement === 'mid-home' || placement === 'both';
}

export function getInlineAdSenseSlotId(ad?: SponsoredAdConfig): string {
  const inlineSlot = ad?.adsenseInlineSlotId?.trim();
  if (isValidAdSenseSlotId(inlineSlot)) return inlineSlot!;
  const cornerSlot = ad?.adsenseSlotId?.trim();
  if (isValidAdSenseSlotId(cornerSlot)) return cornerSlot!;
  return '';
}

export function getAdSenseStatusSummary(ad?: SponsoredAdConfig): {
  tone: 'ready' | 'pending' | 'incomplete';
  label: string;
  detail: string;
} {
  if (!ad) {
    return {
      tone: 'incomplete',
      label: 'Not Configured',
      detail: 'Enable advertising and configure your approved network details to go live.',
    };
  }

  if (ad.mode === 'adsense') {
    const clientOk = isValidAdSenseClientId(ad.adsenseClientId);
    const cornerOk = isValidAdSenseSlotId(ad.adsenseSlotId);
    const inlineOk = isValidAdSenseSlotId(ad.adsenseInlineSlotId);
    const needsInline = ad.placement === 'lower-home' || ad.placement === 'mid-home';
    const slotOk = needsInline ? inlineOk || cornerOk : cornerOk;

    if (!clientOk || !slotOk) {
      return {
        tone: 'incomplete',
        label: 'Not Connected — Invalid or Missing IDs',
        detail:
          'Enter a valid Publisher ID (ca-pub-...) and numeric Ad Unit Slot ID before activating.',
      };
    }

    if (ad.networkStatus === 'approved-active') {
      return {
        tone: 'ready',
        label: ad.enabled
          ? 'Configured — Serving Only When Google Fills'
          : 'Configured — Currently Turned OFF',
        detail:
          'Live ads are delivered directly by Google AdSense once your domain and ads.txt are approved. Unfilled slots collapse automatically.',
      };
    }

    return {
      tone: 'pending',
      label: 'Pending Google AdSense Approval',
      detail:
        'IDs match the required format. Ads remain completely hidden on the storefront until approval is confirmed and Approval Status is set to Approved & Active.',
    };
  }

  if (ad.mode === 'custom') {
    if (!ad.networkName?.trim() || !ad.customNetworkId?.trim()) {
      return {
        tone: 'incomplete',
        label: 'Not Connected — Missing Network Details',
        detail: 'Enter the future advertising network name and approved publisher/unit ID.',
      };
    }
    return {
      tone: 'pending',
      label: 'Saved — Requires Official SDK Integration',
      detail:
        'No arbitrary third-party scripts are executed from database settings. Connect the official network SDK before going live.',
    };
  }

  const hasPartner = Boolean(ad.title?.trim());
  if (!hasPartner) {
    return {
      tone: 'incomplete',
      label: 'No Active Direct Sponsor',
      detail: 'Add a real partner headline, description, and destination link to display a direct sponsorship.',
    };
  }

  return {
    tone: ad.enabled ? 'ready' : 'pending',
    label: ad.enabled ? 'Direct Sponsor Active' : 'Direct Sponsor Saved (OFF)',
    detail: ad.enabled
      ? 'Displayed cleanly with the Sponsored label and dismiss button.'
      : 'Turn the master switch ON to display this direct sponsorship.',
  };
}
