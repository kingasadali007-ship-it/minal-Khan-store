import React, { useEffect, useRef, useState } from 'react';
import {
  AD_CONSENT_EVENT,
  AdConsentChoice,
  isValidAdSenseClientId,
  isValidAdSenseSlotId,
  readAdConsent,
} from '../utils/adConfig';

export type AdUnitStatus = 'idle' | 'awaiting-consent' | 'loading' | 'filled' | 'unfilled' | 'blocked';

declare global {
  interface Window {
    adsbygoogle?: unknown[] & { requestNonPersonalizedAds?: number };
  }
}

interface AdSenseUnitProps {
  clientId: string;
  slotId: string;
  format?: 'auto' | 'horizontal' | 'rectangle';
  requireConsent?: boolean;
  minHeight?: number;
  className?: string;
  onStatusChange?: (status: AdUnitStatus) => void;
}

const FILL_TIMEOUT_MS = 12000;

/**
 * Real Google AdSense unit renderer.
 * - Loads ONLY the official Google AdSense script (`pagead2.googlesyndication.com`).
 * - Never executes arbitrary JS from database settings.
 * - Respects user consent choice (non-personalized ads when declined).
 * - Watches `data-ad-status` so unfilled/blocked slots collapse cleanly instead of leaving empty boxes.
 */
export const AdSenseUnit: React.FC<AdSenseUnitProps> = ({
  clientId,
  slotId,
  format = 'auto',
  requireConsent = true,
  minHeight = 60,
  className = '',
  onStatusChange,
}) => {
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedKeyRef = useRef<string | null>(null);
  const onStatusChangeRef = useRef(onStatusChange);
  onStatusChangeRef.current = onStatusChange;

  const [consent, setConsent] = useState<AdConsentChoice>(() => readAdConsent());

  useEffect(() => {
    const handleConsentChange = (e: Event) => {
      const detail = (e as CustomEvent<AdConsentChoice>).detail;
      setConsent(detail ?? readAdConsent());
    };
    window.addEventListener(AD_CONSENT_EVENT, handleConsentChange);
    return () => window.removeEventListener(AD_CONSENT_EVENT, handleConsentChange);
  }, []);

  const cleanClient = clientId.trim();
  const cleanSlot = slotId.trim();
  const idsValid = isValidAdSenseClientId(cleanClient) && isValidAdSenseSlotId(cleanSlot);
  const canLoadForConsent = !requireConsent || consent !== null;

  useEffect(() => {
    if (!idsValid) {
      onStatusChangeRef.current?.('blocked');
      return;
    }

    if (!canLoadForConsent) {
      onStatusChangeRef.current?.('awaiting-consent');
      return;
    }

    const slotKey = `${cleanClient}:${cleanSlot}:${consent ?? 'default'}`;
    const insEl = insRef.current;
    if (!insEl) return;

    let cancelled = false;
    onStatusChangeRef.current?.('loading');

    const reportStatus = (next: AdUnitStatus) => {
      if (!cancelled) onStatusChangeRef.current?.(next);
    };

    const queue = (window.adsbygoogle = window.adsbygoogle || []);
    if (consent === 'declined') {
      queue.requestNonPersonalizedAds = 1;
    } else if (consent === 'accepted') {
      queue.requestNonPersonalizedAds = 0;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[data-mk-adsense="${cleanClient}"]`
    );

    let scriptEl = existingScript;
    const handleScriptError = () => reportStatus('blocked');

    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.async = true;
      scriptEl.crossOrigin = 'anonymous';
      scriptEl.dataset.mkAdsense = cleanClient;
      scriptEl.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        cleanClient
      )}`;
      scriptEl.addEventListener('error', handleScriptError);
      document.head.appendChild(scriptEl);
    } else if (scriptEl.dataset.mkAdsenseError === '1') {
      reportStatus('blocked');
      return;
    }

    const onErrorRemember = () => {
      if (scriptEl) scriptEl.dataset.mkAdsenseError = '1';
      reportStatus('blocked');
    };
    scriptEl.addEventListener('error', onErrorRemember);

    const observer = new MutationObserver(() => {
      const adStatus = insEl.getAttribute('data-ad-status');
      if (adStatus === 'filled') {
        reportStatus('filled');
      } else if (adStatus === 'unfilled') {
        reportStatus('unfilled');
      }
    });

    observer.observe(insEl, {
      attributes: true,
      attributeFilter: ['data-ad-status'],
    });

    const initialAttr = insEl.getAttribute('data-ad-status');
    if (initialAttr === 'filled') {
      reportStatus('filled');
    } else if (initialAttr === 'unfilled') {
      reportStatus('unfilled');
    }

    if (pushedKeyRef.current !== slotKey) {
      try {
        queue.push({});
        pushedKeyRef.current = slotKey;
      } catch {
        reportStatus('blocked');
      }
    }

    const timeoutId = window.setTimeout(() => {
      const currentAttr = insEl.getAttribute('data-ad-status');
      if (currentAttr === 'filled') {
        reportStatus('filled');
      } else {
        reportStatus('unfilled');
      }
    }, FILL_TIMEOUT_MS);

    return () => {
      cancelled = true;
      observer.disconnect();
      window.clearTimeout(timeoutId);
      scriptEl?.removeEventListener('error', handleScriptError);
      scriptEl?.removeEventListener('error', onErrorRemember);
    };
  }, [idsValid, canLoadForConsent, cleanClient, cleanSlot, consent]);

  if (!idsValid || !canLoadForConsent) {
    return null;
  }

  return (
    <ins
      ref={insRef}
      key={`${cleanClient}-${cleanSlot}-${consent ?? 'default'}`}
      className={`adsbygoogle block w-full ${className}`}
      style={{ display: 'block', width: '100%', minHeight: `${minHeight}px` }}
      data-ad-client={cleanClient}
      data-ad-slot={cleanSlot}
      data-ad-format={format}
      data-full-width-responsive="true"
    />
  );
};
