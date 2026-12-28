import React, { useEffect, useState } from 'react';
import { Crown, Loader2, Sparkles, Type, Palette, Eye, EyeOff, Image as ImageIcon } from 'lucide-react';
import { useStore } from '../../../context/StoreContext';
import { useToast } from '../../../components/ToastProvider';
import { BrandLogo } from '../../../components/BrandLogo';
import { BannerLogoMark } from '../../../components/BannerLogoMark';
import { BrandSettings } from '../../../types';
import { DEFAULT_BRAND_SETTINGS } from '../../../utils/seedData';

const GOLD_TONE_OPTIONS: {
  id: BrandSettings['goldTone'];
  label: string;
  desc: string;
  swatches: [string, string, string];
}[] = [
  {
    id: 'champagne',
    label: 'Champagne Gold',
    desc: 'Warm, refined satin gold with soft ivory highlights (Recommended).',
    swatches: ['#F5C7B8', '#D89682', '#9E5B49'],
  },
  {
    id: 'classic',
    label: 'Classic Metallic Gold',
    desc: 'Crisp heritage gold for bold black-tie contrast.',
    swatches: ['#f2d974', '#c9a227', '#8d6c10'],
  },
  {
    id: 'antique',
    label: 'Antique Brass Gold',
    desc: 'Muted, understated burnished brass for quiet luxury.',
    swatches: ['#e2ca90', '#b89448', '#7c6028'],
  },
];

const FONT_OPTIONS: {
  id: BrandSettings['displayFont'];
  label: string;
  sample: string;
}[] = [
  { id: 'Cinzel', label: 'Cinzel (Architectural Serif)', sample: 'TIMELESS LUXURY GIFTING' },
  { id: 'Playfair Display', label: 'Playfair Display (Editorial Serif)', sample: 'Timeless Luxury Gifting' },
  { id: 'Cormorant Garamond', label: 'Cormorant Garamond (Couture Serif)', sample: 'Timeless Luxury Gifting' },
];

export const AdminBrandThemeTab: React.FC = () => {
  const { storeSettings, updateSettings } = useStore();
  const { showToast } = useToast();

  const [brand, setBrand] = useState<BrandSettings>({
    ...DEFAULT_BRAND_SETTINGS,
    ...(storeSettings.brandSettings || {}),
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setBrand({
      ...DEFAULT_BRAND_SETTINGS,
      ...(storeSettings.brandSettings || {}),
    });
  }, [storeSettings.brandSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateSettings({ brandSettings: brand });
      showToast('Brand identity, 3D logo, and theme settings saved.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save brand & theme settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const activeSwatches =
    GOLD_TONE_OPTIONS.find((t) => t.id === brand.goldTone)?.swatches ||
    GOLD_TONE_OPTIONS[0].swatches;

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
            Brand Identity, 3D Logo & Luxury Theme
          </h2>
          <p className="text-xs text-stone-500">
            Customize the 3D metallic gold MINAL KHAN wordmark, Crowned M crest placement on every banner, gold palette tone, and display typography.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 bg-[#0A0A0A] text-[#D89682] text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#1b1814] flex items-center gap-2 self-start sm:self-auto cursor-pointer disabled:opacity-50"
        >
          {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>Save Theme</span>
        </button>
      </div>

      {/* LIVE 3D LOGO PREVIEW */}
      <section className="bg-glossy-obsidian rounded-2xl border border-[#D89682]/35 p-8 sm:p-10 text-center space-y-4 overflow-hidden">
        <span className="inline-block text-[10px] font-semibold uppercase tracking-[0.26em] text-[#D89682]/85">
          Live Branding Preview
        </span>
        <div
          className="flex items-center justify-center py-4"
          style={
            {
              '--mk-gold-light': activeSwatches[0],
              '--mk-gold': activeSwatches[1],
              '--mk-gold-dark': activeSwatches[2],
              '--font-display': `'${brand.displayFont}', Georgia, serif`,
            } as React.CSSProperties
          }
        >
          <BrandLogo
            variant="light"
            size="lg"
            showWordmark
            showTagline
            enable3DOverride={brand.enable3DWordmark}
            shimmerOverride={brand.goldShimmerOnLogo}
            logoStyleOverride={brand.logoStyle}
            taglineOverride={brand.tagline}
          />
        </div>
        <p className="text-[11px] text-[#e8dfd0]/60">
          Updates appear instantaneously in preview and apply site-wide after saving.
        </p>
      </section>

      {/* 3D LOGO & WORDMARK CONTROLS */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-stone-100">
          <div className="w-10 h-10 rounded-xl bg-[#0A0A0A] text-[#D89682] flex items-center justify-center shrink-0">
            <Crown className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#0A0A0A]">
              Crowned M Logo & 3D Metallic Lettering
            </h3>
            <p className="text-xs text-stone-500">
              Adjust emblem style, depth effect, metallic sheen, and tagline copy.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#faf7f2] border border-stone-200 cursor-pointer">
            <div>
              <span className="font-bold text-[#0A0A0A] block">3D Metallic Gold Lettering</span>
              <span className="text-[11px] text-stone-500">Layered depth extrusion & specular highlight</span>
            </div>
            <input
              type="checkbox"
              checked={brand.enable3DWordmark}
              onChange={(e) => setBrand({ ...brand, enable3DWordmark: e.target.checked })}
              className="accent-[#0A0A0A] w-4 h-4 shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#faf7f2] border border-stone-200 cursor-pointer">
            <div>
              <span className="font-bold text-[#0A0A0A] block">Gold Shimmer on Wordmark</span>
              <span className="text-[11px] text-stone-500">Slow metallic light sweep (respects reduced motion)</span>
            </div>
            <input
              type="checkbox"
              checked={brand.goldShimmerOnLogo}
              onChange={(e) => setBrand({ ...brand, goldShimmerOnLogo: e.target.checked })}
              className="accent-[#0A0A0A] w-4 h-4 shrink-0"
            />
          </label>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">Logo Emblem Style</label>
            <select
              value={brand.logoStyle}
              onChange={(e) =>
                setBrand({ ...brand, logoStyle: e.target.value === 'minimal' ? 'minimal' : 'crest' })
              }
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            >
              <option value="crest">Octagonal Crowned Crest (Signature)</option>
              <option value="minimal">Minimal Crowned M Monogram</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">Brand Tagline</label>
            <input
              type="text"
              value={brand.tagline}
              onChange={(e) => setBrand({ ...brand, tagline: e.target.value })}
              placeholder="Luxury Lifestyle & Gifting"
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            />
          </div>
        </div>
      </section>

      {/* LOGO ON EVERY BANNER */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0A0A0A] text-[#D89682] flex items-center justify-center shrink-0">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#0A0A0A]">
                Official Logo on Every Banner
              </h3>
              <p className="text-xs text-stone-500">
                Places the Crowned M emblem consistently on hero slides, promo banners, seasonal campaigns, and sponsored bands.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setBrand((b) => ({ ...b, bannerLogoEnabled: !b.bannerLogoEnabled }))}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto ${
              brand.bannerLogoEnabled ? 'bg-[#0A0A0A] text-[#D89682]' : 'bg-stone-200 text-stone-600'
            }`}
          >
            {brand.bannerLogoEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{brand.bannerLogoEnabled ? 'Shown on Banners' : 'Hidden'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Banner Logo Position</label>
            <select
              value={brand.bannerLogoPosition}
              onChange={(e) =>
                setBrand({
                  ...brand,
                  bannerLogoPosition: e.target.value as BrandSettings['bannerLogoPosition'],
                })
              }
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            >
              <option value="top-right">Top Right (Recommended — clear of headline)</option>
              <option value="top-left">Top Left</option>
              <option value="bottom-right">Bottom Right</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">Banner Logo Size</label>
            <select
              value={brand.bannerLogoSize}
              onChange={(e) =>
                setBrand({
                  ...brand,
                  bannerLogoSize: e.target.value as BrandSettings['bannerLogoSize'],
                })
              }
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            >
              <option value="sm">Subtle (Small)</option>
              <option value="md">Balanced (Medium)</option>
              <option value="lg">Prominent (Large)</option>
            </select>
          </div>
        </div>

        {/* Live Banner Placement Preview */}
        <div className="relative h-44 sm:h-52 rounded-xl overflow-hidden border border-[#D89682]/30 bg-[#0A0A0A]">
          <img
            src="/images/hero-luxury-atelier.jpg"
            alt="Banner placement preview"
            className="w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A]/92 via-[#0A0A0A]/65 to-transparent" />
          {brand.bannerLogoEnabled && (
            <BannerLogoMark
              forceShow
              positionOverride={brand.bannerLogoPosition}
              sizeOverride={brand.bannerLogoSize}
            />
          )}
          <div className="relative z-10 h-full flex flex-col justify-center px-6 sm:px-8 max-w-md space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#D89682]">
              Campaign Preview
            </span>
            <p className="font-display text-xl sm:text-2xl font-semibold text-[#faf7f2] leading-tight">
              Timeless Luxury Gifting
            </p>
            <p className="text-[11px] text-[#e8dfd0]/75">
              Verify the crest never overlaps headline text across screen sizes.
            </p>
          </div>
        </div>
      </section>

      {/* GOLD PALETTE & TYPOGRAPHY */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-stone-100">
            <div className="w-9 h-9 rounded-xl bg-[#0A0A0A] text-[#D89682] flex items-center justify-center shrink-0">
              <Palette className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-[#0A0A0A]">Gold Tone Palette</h3>
              <p className="text-[11px] text-stone-500">Paired with glossy black, ivory & warm cream</p>
            </div>
          </div>

          <div className="space-y-2.5">
            {GOLD_TONE_OPTIONS.map((opt) => {
              const active = brand.goldTone === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBrand({ ...brand, goldTone: opt.id })}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                    active
                      ? 'border-[#D89682] bg-[#faf7f2] shadow-xs'
                      : 'border-stone-200 hover:border-stone-300'
                  }`}
                >
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-[#0A0A0A] block">{opt.label}</span>
                    <span className="text-[11px] text-stone-500 block">{opt.desc}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {opt.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="w-5 h-5 rounded-full border border-black/15"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-stone-100">
            <div className="w-9 h-9 rounded-xl bg-[#0A0A0A] text-[#D89682] flex items-center justify-center shrink-0">
              <Type className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-[#0A0A0A]">Display Typography</h3>
              <p className="text-[11px] text-stone-500">Used for headlines, brand name & banners</p>
            </div>
          </div>

          <div className="space-y-2.5">
            {FONT_OPTIONS.map((opt) => {
              const active = brand.displayFont === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBrand({ ...brand, displayFont: opt.id })}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer space-y-1 ${
                    active
                      ? 'border-[#D89682] bg-[#faf7f2] shadow-xs'
                      : 'border-stone-200 hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-stone-600">{opt.label}</span>
                    {active && <Sparkles className="w-3.5 h-3.5 text-[#9E5B49]" />}
                  </div>
                  <p
                    className="text-lg font-semibold text-[#0A0A0A]"
                    style={{ fontFamily: `'${opt.id}', Georgia, serif` }}
                  >
                    {opt.sample}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </form>
  );
};
