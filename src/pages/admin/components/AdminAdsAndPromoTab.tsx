import React, { useEffect, useState } from 'react';
import {
  Megaphone,
  Sparkles,
  Loader2,
  Eye,
  EyeOff,
  ArrowUpRight,
  Info,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  X,
  Copy,
  Download,
  ExternalLink,
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Lock,
  Monitor,
  Tablet,
  Smartphone,
  FileText,
} from 'lucide-react';
import { useStore } from '../../../context/StoreContext';
import { useToast } from '../../../components/ToastProvider';
import { PromoBannerConfig, SponsoredAdConfig } from '../../../types';
import { DEFAULT_PROMO_BANNER, DEFAULT_SPONSORED_AD } from '../../../utils/seedData';
import {
  ALWAYS_BLOCKED_AD_VIEWS,
  OPTIONAL_EXCLUDABLE_VIEWS,
  buildAdsTxtLine,
  getAdSenseStatusSummary,
  isValidAdSenseClientId,
  isValidAdSenseSlotId,
} from '../../../utils/adConfig';

export const AdminAdsAndPromoTab: React.FC = () => {
  const { storeSettings, updateSettings } = useStore();
  const { showToast } = useToast();

  const [promo, setPromo] = useState<PromoBannerConfig>({
    ...DEFAULT_PROMO_BANNER,
    ...(storeSettings.promoBanner || {}),
  });
  const [ad, setAd] = useState<SponsoredAdConfig>({
    ...DEFAULT_SPONSORED_AD,
    ...(storeSettings.sponsoredAd || {}),
  });
  const [saving, setSaving] = useState(false);
  const [livePreviewOpen, setLivePreviewOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [adsTxtCheck, setAdsTxtCheck] = useState<'idle' | 'checking' | 'found' | 'missing'>('idle');

  useEffect(() => {
    setPromo({ ...DEFAULT_PROMO_BANNER, ...(storeSettings.promoBanner || {}) });
    setAd({ ...DEFAULT_SPONSORED_AD, ...(storeSettings.sponsoredAd || {}) });
  }, [storeSettings.promoBanner, storeSettings.sponsoredAd]);

  const isAdSense = ad.mode === 'adsense';
  const isCustom = ad.mode === 'custom';
  const clientValid = isValidAdSenseClientId(ad.adsenseClientId);
  const cornerSlotValid = isValidAdSenseSlotId(ad.adsenseSlotId);
  const inlineSlotValid = isValidAdSenseSlotId(ad.adsenseInlineSlotId);
  const adsTxtLine = buildAdsTxtLine(ad.adsenseClientId);
  const statusSummary = getAdSenseStatusSummary(ad);
  const isStandard = ad.size === 'standard';

  const needsCornerSlot = ad.placement === 'bottom-left' || ad.placement === 'both' || !ad.placement;
  const needsInlineSlot = ad.placement === 'lower-home' || ad.placement === 'mid-home' || ad.placement === 'both';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      isAdSense &&
      ad.networkStatus === 'approved-active' &&
      (!clientValid || (needsCornerSlot && !cornerSlotValid) || (needsInlineSlot && !inlineSlotValid && !cornerSlotValid))
    ) {
      showToast(
        'Cannot mark AdSense as Approved & Active without a valid ca-pub-... ID and numeric Slot ID.',
        'error'
      );
      return;
    }

    setSaving(true);
    try {
      const normalizedExcluded = Array.from(
        new Set([...ALWAYS_BLOCKED_AD_VIEWS, ...(ad.excludedPages || [])])
      );
      await updateSettings({
        promoBanner: promo,
        sponsoredAd: {
          ...ad,
          adsenseClientId: (ad.adsenseClientId || '').trim(),
          adsenseSlotId: (ad.adsenseSlotId || '').trim(),
          adsenseInlineSlotId: (ad.adsenseInlineSlotId || '').trim(),
          customNetworkId: (ad.customNetworkId || '').trim(),
          excludedPages: normalizedExcluded,
        },
      });
      showToast('Promotional banner and advertising settings saved.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save advertising settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleExcludedPage = (viewId: string) => {
    const current = new Set(ad.excludedPages || []);
    if (current.has(viewId)) {
      current.delete(viewId);
    } else {
      current.add(viewId);
    }
    ALWAYS_BLOCKED_AD_VIEWS.forEach((v) => current.add(v));
    setAd({ ...ad, excludedPages: Array.from(current) });
  };

  const handleCopyAdsTxt = async () => {
    if (!adsTxtLine) {
      showToast('Enter a valid ca-pub-... Publisher ID first.', 'error');
      return;
    }
    try {
      await navigator.clipboard.writeText(adsTxtLine);
      showToast('ads.txt line copied to clipboard.', 'success');
    } catch {
      showToast('Could not copy automatically. Select and copy the line manually.', 'error');
    }
  };

  const handleDownloadAdsTxt = () => {
    if (!adsTxtLine) {
      showToast('Enter a valid ca-pub-... Publisher ID first.', 'error');
      return;
    }
    const blob = new Blob([`${adsTxtLine}\n`], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ads.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Downloaded ads.txt — upload it to your domain root (minalkhan.store/ads.txt).', 'success');
  };

  const handleCheckAdsTxt = async () => {
    setAdsTxtCheck('checking');
    try {
      const res = await fetch('/ads.txt', { method: 'GET', cache: 'no-store' });
      const text = res.ok ? await res.text() : '';
      if (res.ok && text.toLowerCase().includes('google.com')) {
        setAdsTxtCheck('found');
      } else {
        setAdsTxtCheck('missing');
      }
    } catch {
      setAdsTxtCheck('missing');
    }
  };

  const checklistItems: Array<{ label: string; ok: boolean; detail: string }> = [
    {
      label: 'Official AdSense Script Loader',
      ok: true,
      detail: 'Loads only Google’s official adsbygoogle.js — never executes arbitrary DB scripts.',
    },
    {
      label: 'Publisher Client ID Format',
      ok: isAdSense ? clientValid : !isCustom ? Boolean(ad.title?.trim()) : Boolean(ad.customNetworkId?.trim()),
      detail: isAdSense
        ? clientValid
          ? ad.adsenseClientId || ''
          : 'Enter a valid ca-pub-XXXXXXXXXXXXXXXX ID'
        : isCustom
        ? ad.customNetworkId?.trim() || 'Pending future network unit ID'
        : ad.title?.trim()
        ? 'Direct partner headline configured'
        : 'Add direct sponsor details or switch to Google AdSense',
    },
    {
      label: 'Ad Unit Slot ID Format',
      ok: isAdSense ? (needsCornerSlot ? cornerSlotValid : inlineSlotValid || cornerSlotValid) : true,
      detail: isAdSense
        ? cornerSlotValid || inlineSlotValid
          ? 'Numeric slot ID format verified'
          : 'Enter numeric slot ID(s) from Google AdSense'
        : 'Not required for direct partner mode',
    },
    {
      label: 'Domain Approval Status',
      ok: isAdSense ? ad.networkStatus === 'approved-active' : !isCustom && Boolean(ad.title?.trim()),
      detail: isAdSense
        ? ad.networkStatus === 'approved-active'
          ? 'Marked Approved & Active by admin'
          : 'Pending domain approval in Google AdSense'
        : isCustom
        ? 'Awaiting official SDK integration'
        : 'Direct sponsor does not require external approval',
    },
    {
      label: 'Auto-Hide Unfilled Slots',
      ok: ad.autoHideUnfilled !== false,
      detail:
        ad.autoHideUnfilled !== false
          ? 'Empty/blocked ad boxes collapse automatically'
          : 'Warning: Disabled — unfilled slots could reserve blank space',
    },
    {
      label: 'Consent & Policy-Safe Pages',
      ok: ad.requireConsent !== false,
      detail: 'Admin, Cart, Checkout, and Sign-In are permanently blocked from showing ads.',
    },
  ];

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
            Advertising Management & Promotional Banner
          </h2>
          <p className="text-xs text-stone-500">
            Configure real Google AdSense placements, device visibility, privacy consent, ads.txt readiness, and seasonal homepage promotions.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 bg-[#0A0A0A] text-[#D89682] text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#1b1814] flex items-center gap-2 self-start sm:self-auto cursor-pointer disabled:opacity-50"
        >
          {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>Save Changes</span>
        </button>
      </div>

      {/* PROMOTIONAL BANNER */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0A0A0A] text-[#D89682] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#0A0A0A]">
                Promotional Offer Banner
              </h3>
              <p className="text-xs text-stone-500">
                Full-width luxury banner with the official Crowned M crest displayed on the homepage.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPromo((p) => ({ ...p, enabled: !p.enabled }))}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              promo.enabled ? 'bg-[#0A0A0A] text-[#D89682]' : 'bg-stone-200 text-stone-600'
            }`}
          >
            {promo.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{promo.enabled ? 'Enabled (ON)' : 'Hidden (OFF)'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Eyebrow Label</label>
            <input
              type="text"
              value={promo.eyebrow}
              onChange={(e) => setPromo({ ...promo, eyebrow: e.target.value })}
              placeholder="SEASONAL OFFER"
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            />
          </div>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Highlight Coupon Code (Optional)</label>
            <input
              type="text"
              value={promo.highlightCode || ''}
              onChange={(e) =>
                setPromo({ ...promo, highlightCode: e.target.value.toUpperCase() })
              }
              placeholder="e.g. MINAL10"
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono uppercase outline-none focus:border-[#D89682]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-stone-700 mb-1">Headline</label>
            <input
              type="text"
              value={promo.headline}
              onChange={(e) => setPromo({ ...promo, headline: e.target.value })}
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-stone-700 mb-1">Subtext</label>
            <textarea
              rows={2}
              value={promo.subtext}
              onChange={(e) => setPromo({ ...promo, subtext: e.target.value })}
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            />
          </div>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Button Label</label>
            <input
              type="text"
              value={promo.ctaText}
              onChange={(e) => setPromo({ ...promo, ctaText: e.target.value })}
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            />
          </div>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Button Link</label>
            <input
              type="text"
              value={promo.ctaLink}
              onChange={(e) => setPromo({ ...promo, ctaLink: e.target.value })}
              placeholder="/shop"
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-stone-700 mb-1">Background Image URL</label>
            <input
              type="text"
              value={promo.imageUrl || ''}
              onChange={(e) => setPromo({ ...promo, imageUrl: e.target.value })}
              placeholder="/images/banner-bespoke-builder.jpg"
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            />
          </div>
        </div>
      </section>

      {/* REAL ADVERTISING SYSTEM */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0A0A0A] text-[#D89682] flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#0A0A0A]">
                Sponsored Advertising System (Real Networks)
              </h3>
              <p className="text-xs text-stone-500">
                Subtle bottom-corner placement clearly labeled “Sponsored” — zero fake ads, zero empty boxes, never covers shopping or WhatsApp controls.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setLivePreviewOpen((v) => !v)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-stone-300 bg-[#faf7f2] hover:border-[#D89682] text-[#0A0A0A] cursor-pointer"
            >
              {livePreviewOpen ? 'Close Preview' : 'Live Preview'}
            </button>

            <button
              type="button"
              onClick={() => setAd((a) => ({ ...a, enabled: !a.enabled }))}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                ad.enabled ? 'bg-[#0A0A0A] text-[#D89682]' : 'bg-stone-200 text-stone-600'
              }`}
            >
              {ad.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{ad.enabled ? 'Master ON' : 'Master OFF'}</span>
            </button>
          </div>
        </div>

        {/* Honest Status Banner */}
        <div
          className={`p-3.5 rounded-xl border text-[11px] flex items-start gap-2.5 ${
            statusSummary.tone === 'ready'
              ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
              : 'bg-[#faf7f2] border-[#D89682]/40 text-stone-800'
          }`}
        >
          {statusSummary.tone === 'ready' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : statusSummary.tone === 'pending' ? (
            <Clock className="w-4 h-4 text-[#9E5B49] shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="w-4 h-4 text-[#9E5B49] shrink-0 mt-0.5" />
          )}
          <div className="space-y-0.5">
            <p className="font-bold">Network Status: {statusSummary.label}</p>
            <p className="text-stone-600 leading-relaxed">{statusSummary.detail}</p>
          </div>
        </div>

        {/* Core Controls Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Advertising Network</label>
            <select
              value={ad.mode || 'adsense'}
              onChange={(e) =>
                setAd({
                  ...ad,
                  mode: e.target.value as SponsoredAdConfig['mode'],
                })
              }
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            >
              <option value="adsense">Google AdSense (Recommended)</option>
              <option value="partner">Direct Partner / Sponsor</option>
              <option value="custom">Other Future Network</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">Ad Placement</label>
            <select
              value={ad.placement}
              onChange={(e) =>
                setAd({
                  ...ad,
                  placement: e.target.value as SponsoredAdConfig['placement'],
                })
              }
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            >
              <option value="bottom-left">Bottom-Left Corner Only</option>
              <option value="lower-home">Homepage Inline Section Only</option>
              <option value="both">Both Corner & Homepage Inline</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">Corner Card Size</label>
            <select
              value={ad.size || 'compact'}
              onChange={(e) =>
                setAd({
                  ...ad,
                  size: e.target.value === 'standard' ? 'standard' : 'compact',
                })
              }
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            >
              <option value="compact">Compact (264px max)</option>
              <option value="standard">Standard (316px max)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">Dismiss Frequency</label>
            <select
              value={ad.frequency || 'once-per-session'}
              onChange={(e) =>
                setAd({
                  ...ad,
                  frequency: e.target.value as SponsoredAdConfig['frequency'],
                })
              }
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            >
              <option value="always">Always show (until dismissed)</option>
              <option value="once-per-session">Once per browser session</option>
              <option value="once-per-day">Once per day (24 hours)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">Disclosure Label</label>
            <input
              type="text"
              value={ad.sponsorLabel}
              onChange={(e) => setAd({ ...ad, sponsorLabel: e.target.value })}
              placeholder="Sponsored"
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            />
          </div>

          {(isAdSense || isCustom) && (
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Approval Status</label>
              <select
                value={ad.networkStatus || 'not-configured'}
                onChange={(e) =>
                  setAd({
                    ...ad,
                    networkStatus: e.target.value as SponsoredAdConfig['networkStatus'],
                  })
                }
                className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              >
                <option value="not-configured">Not Configured</option>
                <option value="pending-approval">Pending Approval</option>
                <option value="approved-active">Approved & Active</option>
              </select>
            </div>
          )}
        </div>

        {/* Google AdSense Credentials & Validation */}
        {isAdSense && (
          <div className="space-y-4 pt-4 border-t border-stone-100">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="lg:col-span-2">
                <label className="flex items-center justify-between font-semibold text-stone-700 mb-1">
                  <span>Publisher Client ID</span>
                  {ad.adsenseClientId && (
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                        clientValid ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {clientValid ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> Valid format
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-3 h-3" /> Expect ca-pub-... digits
                        </>
                      )}
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  value={ad.adsenseClientId || ''}
                  onChange={(e) => setAd({ ...ad, adsenseClientId: e.target.value.trim() })}
                  placeholder="ca-pub-1234567890123456"
                  className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono outline-none focus:border-[#D89682]"
                />
              </div>

              <div>
                <label className="flex items-center justify-between font-semibold text-stone-700 mb-1">
                  <span>Corner Slot ID</span>
                  {ad.adsenseSlotId && (
                    <span className={cornerSlotValid ? 'text-emerald-700' : 'text-amber-700'}>
                      {cornerSlotValid ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  value={ad.adsenseSlotId || ''}
                  onChange={(e) => setAd({ ...ad, adsenseSlotId: e.target.value.trim() })}
                  placeholder="1234567890"
                  className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono outline-none focus:border-[#D89682]"
                />
              </div>

              <div>
                <label className="flex items-center justify-between font-semibold text-stone-700 mb-1">
                  <span>Homepage Slot ID</span>
                  {ad.adsenseInlineSlotId && (
                    <span className={inlineSlotValid ? 'text-emerald-700' : 'text-amber-700'}>
                      {inlineSlotValid ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  value={ad.adsenseInlineSlotId || ''}
                  onChange={(e) => setAd({ ...ad, adsenseInlineSlotId: e.target.value.trim() })}
                  placeholder="Optional (falls back)"
                  className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono outline-none focus:border-[#D89682]"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Ad Format</label>
                <select
                  value={ad.adFormat || 'auto'}
                  onChange={(e) =>
                    setAd({ ...ad, adFormat: e.target.value as SponsoredAdConfig['adFormat'] })
                  }
                  className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                >
                  <option value="auto">Responsive Auto</option>
                  <option value="horizontal">Horizontal Banner</option>
                  <option value="rectangle">Compact Rectangle</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <label className="block font-semibold text-stone-700 mb-1">
                  Admin Verification Note (Optional)
                </label>
                <input
                  type="text"
                  value={ad.lastVerifiedNote || ''}
                  onChange={(e) => setAd({ ...ad, lastVerifiedNote: e.target.value })}
                  placeholder="e.g. Submitted minalkhan.store for AdSense review on 2026-12-27"
                  className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>
            </div>

            {/* ads.txt Generator */}
            <div className="rounded-xl bg-[#faf7f2] border border-stone-200 p-4 space-y-2.5 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-[#0A0A0A]">
                  <FileText className="w-4 h-4 text-[#9E5B49]" />
                  <span>ads.txt Authorization File</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCheckAdsTxt}
                    disabled={adsTxtCheck === 'checking'}
                    className="px-2.5 py-1 rounded-lg border border-stone-300 bg-white text-[11px] font-semibold text-stone-700 hover:border-[#D89682] cursor-pointer"
                  >
                    {adsTxtCheck === 'checking' ? 'Checking...' : 'Check /ads.txt'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyAdsTxt}
                    disabled={!adsTxtLine}
                    className="px-2.5 py-1 rounded-lg border border-stone-300 bg-white text-[11px] font-semibold text-stone-700 hover:border-[#D89682] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Copy Line
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadAdsTxt}
                    disabled={!adsTxtLine}
                    className="px-2.5 py-1 rounded-lg bg-[#0A0A0A] text-[#D89682] text-[11px] font-semibold hover:bg-[#1b1814] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" /> Download ads.txt
                  </button>
                </div>
              </div>

              {adsTxtLine ? (
                <code className="block w-full px-3 py-2 bg-white border border-stone-200 rounded-lg font-mono text-[11px] text-stone-800 break-all">
                  {adsTxtLine}
                </code>
              ) : (
                <p className="text-[11px] text-stone-500">
                  Enter a valid <span className="font-mono">ca-pub-...</span> Publisher ID above to generate your official Google AdSense <span className="font-mono">ads.txt</span> entry.
                </p>
              )}

              {adsTxtCheck === 'found' && (
                <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> /ads.txt is reachable on this host and contains a google.com entry.
                </p>
              )}
              {adsTxtCheck === 'missing' && (
                <p className="text-[11px] text-amber-800 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" /> /ads.txt is not yet uploaded on this host. Place the downloaded file at <span className="font-mono ml-0.5">https://minalkhan.store/ads.txt</span>.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Future Network Mode */}
        {isCustom && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-4 border-t border-stone-100">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Network Name</label>
              <input
                type="text"
                value={ad.networkName || ''}
                onChange={(e) => setAd({ ...ad, networkName: e.target.value })}
                placeholder="e.g. Media.net, Ezoic, Carbon"
                className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Publisher / Zone / Unit ID
              </label>
              <input
                type="text"
                value={ad.customNetworkId || ''}
                onChange={(e) => setAd({ ...ad, customNetworkId: e.target.value.trim() })}
                placeholder="Enter your approved unit ID"
                className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono outline-none focus:border-[#D89682]"
              />
            </div>
            <div className="sm:col-span-2 text-[11px] text-stone-500 flex items-start gap-2">
              <Info className="w-3.5 h-3.5 text-[#9E5B49] shrink-0 mt-0.5" />
              <span>
                For security, arbitrary third-party JavaScript snippets are never executed from database settings. Store approved future network credentials here until the official network SDK is integrated into the codebase.
              </span>
            </div>
          </div>
        )}

        {/* Direct Partner Mode */}
        {!isAdSense && !isCustom && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-4 border-t border-stone-100">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-stone-700 mb-1">Direct Sponsor Headline</label>
              <input
                type="text"
                value={ad.title}
                onChange={(e) => setAd({ ...ad, title: e.target.value })}
                placeholder="Leave blank to stay hidden until you have a paying direct sponsor"
                className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-stone-700 mb-1">Short Description</label>
              <textarea
                rows={2}
                value={ad.subtitle}
                onChange={(e) => setAd({ ...ad, subtitle: e.target.value })}
                placeholder="One-line description shown inside the subtle corner card"
                className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-stone-700 mb-1">Image URL</label>
              <input
                type="text"
                value={ad.imageUrl}
                onChange={(e) => setAd({ ...ad, imageUrl: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Button Label</label>
              <input
                type="text"
                value={ad.ctaText}
                onChange={(e) => setAd({ ...ad, ctaText: e.target.value })}
                placeholder="Learn More"
                className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Target Link URL</label>
              <input
                type="text"
                value={ad.ctaLink}
                onChange={(e) => setAd({ ...ad, ctaLink: e.target.value })}
                placeholder="https://partner-site.example"
                className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>
          </div>
        )}

        {/* Device Visibility & Privacy / Policy Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-4 border-t border-stone-100 text-xs">
          <div className="space-y-3">
            <h4 className="font-bold text-[#0A0A0A] uppercase tracking-wider text-[11px]">
              Device Visibility & Safety
            </h4>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 bg-[#faf7f2] cursor-pointer">
                <input
                  type="checkbox"
                  checked={ad.showOnDesktop !== false}
                  onChange={(e) => setAd({ ...ad, showOnDesktop: e.target.checked })}
                  className="accent-[#0A0A0A]"
                />
                <Monitor className="w-3.5 h-3.5 text-stone-600" />
                <span>Desktop</span>
              </label>
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 bg-[#faf7f2] cursor-pointer">
                <input
                  type="checkbox"
                  checked={ad.showOnTablet !== false}
                  onChange={(e) => setAd({ ...ad, showOnTablet: e.target.checked })}
                  className="accent-[#0A0A0A]"
                />
                <Tablet className="w-3.5 h-3.5 text-stone-600" />
                <span>Tablet</span>
              </label>
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 bg-[#faf7f2] cursor-pointer">
                <input
                  type="checkbox"
                  checked={ad.showOnMobile !== false}
                  onChange={(e) => setAd({ ...ad, showOnMobile: e.target.checked })}
                  className="accent-[#0A0A0A]"
                />
                <Smartphone className="w-3.5 h-3.5 text-stone-600" />
                <span>Mobile</span>
              </label>
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ad.requireConsent !== false}
                  onChange={(e) => setAd({ ...ad, requireConsent: e.target.checked })}
                  className="accent-[#0A0A0A] mt-0.5"
                />
                <span>
                  <strong className="text-stone-800">Require cookie consent before loading AdSense</strong>
                  <span className="block text-[11px] text-stone-500">
                    Shows a subtle bar allowing visitors to choose personalized or essential non-personalized ads.
                  </span>
                </span>
              </label>
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ad.autoHideUnfilled !== false}
                  onChange={(e) => setAd({ ...ad, autoHideUnfilled: e.target.checked })}
                  className="accent-[#0A0A0A] mt-0.5"
                />
                <span>
                  <strong className="text-stone-800">Auto-hide unfilled or blocked ad units</strong>
                  <span className="block text-[11px] text-stone-500">
                    Prevents empty dark boxes whenever Google returns no ad or a visitor blocks ads.
                  </span>
                </span>
              </label>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-[#0A0A0A] uppercase tracking-wider text-[11px]">
              Blocked & Excluded Pages
            </h4>
            <div className="flex flex-wrap gap-2">
              {ALWAYS_BLOCKED_AD_VIEWS.map((viewId) => (
                <span
                  key={viewId}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-100 border border-stone-200 text-stone-600 text-[11px] font-semibold"
                >
                  <Lock className="w-3 h-3" />
                  <span className="capitalize">{viewId}</span>
                </span>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {OPTIONAL_EXCLUDABLE_VIEWS.map((v) => {
                const checked = (ad.excludedPages || []).includes(v.id);
                return (
                  <label
                    key={v.id}
                    className="flex items-center gap-2 text-[11px] text-stone-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleExcludedPage(v.id)}
                      className="accent-[#0A0A0A]"
                    />
                    <span>{v.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Embedded Preview Box */}
        <div className="pt-4 border-t border-stone-100 space-y-2.5">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-stone-500">
            Admin Preview — Bottom-Left Corner ({isStandard ? 'Standard' : 'Compact'} · {ad.enabled ? 'Enabled' : 'Disabled'})
          </span>
          <div
            className={`${
              isStandard ? 'max-w-[316px]' : 'max-w-[264px]'
            } bg-[#121010] text-[#faf7f2] border border-[#D89682]/25 overflow-hidden shadow-lg`}
          >
            <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/[0.08]">
              <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#e8dfd0]/65">
                {ad.sponsorLabel || 'Sponsored'}
              </span>
              <X className="w-3 h-3 text-[#faf7f2]/40" />
            </div>
            {isAdSense || isCustom ? (
              <div className="p-3.5 text-[11px] text-[#e8dfd0]/75 space-y-1">
                <p className="font-semibold text-[#faf7f2]">
                  {isAdSense ? 'Google AdSense Placement' : ad.networkName || 'Future Ad Network'}
                </p>
                <p className="text-[10px] text-[#D89682]">{statusSummary.label}</p>
                <p className="text-[10px] text-[#e8dfd0]/50">
                  Real ads appear here only after network approval and fill confirmation.
                </p>
              </div>
            ) : (
              <div className={`${isStandard ? 'p-3 gap-3' : 'p-2.5 gap-2.5'} flex items-center`}>
                {ad.imageUrl && (
                  <img
                    src={ad.imageUrl}
                    alt={ad.title || 'Preview'}
                    className={`${
                      isStandard ? 'w-12 h-12' : 'w-10 h-10'
                    } object-cover shrink-0 border border-[#D89682]/20`}
                  />
                )}
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-xs font-medium text-[#faf7f2] line-clamp-1">
                    {ad.title || 'No active direct sponsor set'}
                  </p>
                  <p className="text-[11px] text-[#e8dfd0]/60 line-clamp-2 leading-snug">
                    {ad.subtitle || 'Hidden on storefront until real sponsor content is configured.'}
                  </p>
                  {ad.ctaLink && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.12em] text-[#D89682]">
                      <span>{ad.ctaText || 'Learn More'}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* HONEST PERFORMANCE & EARNINGS REPORTING */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0A0A0A] text-[#D89682] flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#0A0A0A]">
                Revenue & Performance Reporting
              </h3>
              <p className="text-xs text-stone-500">
                Real earnings, impressions, RPM, and click reports — zero simulated numbers.
              </p>
            </div>
          </div>

          <a
            href="https://www.google.com/adsense/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-300 bg-[#faf7f2] hover:border-[#D89682] text-xs font-bold text-[#0A0A0A] self-start sm:self-auto"
          >
            <span>Open AdSense Console</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="rounded-xl bg-[#faf7f2] border border-[#D89682]/30 p-4 text-xs text-stone-700 space-y-1.5">
          <p className="font-bold text-[#0A0A0A] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#9E5B49]" />
            <span>Reporting Source Notice</span>
          </p>
          <p className="leading-relaxed">
            This store never displays fake impressions, fake clicks, or fabricated revenue estimates. Live earnings, RPM, and fill rates are reported directly inside your official Google AdSense Console. Displaying those metrics inside this Admin Panel requires connecting server-side Google AdSense Management API OAuth credentials (kept strictly off the client browser).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {checklistItems.map((item) => (
            <div
              key={item.label}
              className="flex items-start gap-2.5 p-3 rounded-xl border border-stone-200 bg-white"
            >
              {item.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <p className="font-bold text-[#0A0A0A]">{item.label}</p>
                <p className="text-[11px] text-stone-500 break-words">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* STEP-BY-STEP GOOGLE ADSENSE SETUP GUIDE */}
      <section className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        <button
          type="button"
          onClick={() => setGuideOpen((v) => !v)}
          className="w-full px-5 sm:px-6 py-4 flex items-center justify-between text-left hover:bg-[#faf7f2]/70 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-[#9E5B49]" />
            <div>
              <h3 className="font-display text-sm font-bold text-[#0A0A0A]">
                Step-by-Step Google AdSense Setup Guide
              </h3>
              <p className="text-[11px] text-stone-500">
                Follow these steps to connect minalkhan.store and start generating real advertising revenue.
              </p>
            </div>
          </div>
          {guideOpen ? (
            <ChevronUp className="w-4 h-4 text-stone-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-stone-500" />
          )}
        </button>

        {guideOpen && (
          <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-stone-100 space-y-3 text-xs text-stone-700">
            <ol className="list-decimal list-inside space-y-2 leading-relaxed">
              <li>
                Create or sign in to your official <strong>Google AdSense</strong> account and add{' '}
                <span className="font-mono">minalkhan.store</span> under <em>Sites</em>.
              </li>
              <li>
                Copy your Publisher Client ID (<span className="font-mono">ca-pub-XXXXXXXXXXXXXXXX</span>) from AdSense and paste it into the field above.
              </li>
              <li>
                Click <strong>Download ads.txt</strong> above and upload it to your live domain root so it resolves at{' '}
                <span className="font-mono">https://minalkhan.store/ads.txt</span>.
              </li>
              <li>
                In AdSense under <em>Ads → By ad unit</em>, create one responsive display unit for the bottom-left corner card (and optionally a second horizontal unit for the homepage). Paste the numeric Slot ID(s) above.
              </li>
              <li>
                Keep Approval Status set to <strong>Pending Approval</strong> and save your changes. Google reviews your site and policy compliance before approving live ads.
              </li>
              <li>
                Once Google approves <span className="font-mono">minalkhan.store</span>, switch Approval Status to <strong>Approved & Active</strong>, turn <strong>Master ON</strong>, and save. Unfilled slots stay hidden automatically.
              </li>
              <li>
                <strong>Policy Reminder:</strong> Never encourage visitors to click ads, never click your own ads, and keep checkout/cart/admin pages blocked.
              </li>
            </ol>
          </div>
        )}
      </section>

      {/* Admin-Only Floating Live Preview */}
      {livePreviewOpen && (
        <aside
          aria-label="Admin sponsored preview"
          className={`fixed bottom-5 left-4 sm:left-5 z-50 w-[calc(100vw-6.5rem)] ${
            isStandard ? 'max-w-[316px]' : 'max-w-[264px]'
          } bg-[#121010]/96 backdrop-blur-md border border-[#D89682]/45 shadow-2xl overflow-hidden`}
        >
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/10">
            <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#D89682]">
              Preview · {ad.sponsorLabel || 'Sponsored'}
            </span>
            <button
              type="button"
              onClick={() => setLivePreviewOpen(false)}
              className="text-[#faf7f2]/60 hover:text-[#D89682] cursor-pointer"
              aria-label="Close live preview"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {isAdSense || isCustom ? (
            <div className="p-3.5 text-[11px] text-[#e8dfd0]/75 space-y-1">
              <p className="font-semibold text-[#faf7f2]">
                {isAdSense ? 'Google AdSense Placement' : ad.networkName || 'Future Ad Network'}
              </p>
              <p className="text-[10px] text-[#D89682]">{statusSummary.label}</p>
            </div>
          ) : (
            <div className={`${isStandard ? 'p-3 gap-3' : 'p-2.5 gap-2.5'} flex items-center`}>
              {ad.imageUrl && (
                <img
                  src={ad.imageUrl}
                  alt={ad.title || 'Preview'}
                  className={`${
                    isStandard ? 'w-12 h-12' : 'w-10 h-10'
                  } object-cover shrink-0 border border-[#D89682]/20`}
                />
              )}
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-xs font-medium text-[#faf7f2] line-clamp-1">
                  {ad.title || 'Sponsor Headline'}
                </p>
                <p className="text-[11px] text-[#e8dfd0]/65 line-clamp-2 leading-snug">
                  {ad.subtitle || 'Live Admin preview (hidden on storefront while empty/OFF).'}
                </p>
              </div>
            </div>
          )}
        </aside>
      )}
    </form>
  );
};
