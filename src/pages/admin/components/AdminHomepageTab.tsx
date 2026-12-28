import React, { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  Edit2,
  X,
  Eye,
  EyeOff,
  MoveUp,
  MoveDown,
  Image as ImageIcon,
  Palette,
  Sparkles,
  Loader2,
  Play,
} from 'lucide-react';
import { useStore } from '../../../context/StoreContext';
import { useToast } from '../../../components/ToastProvider';
import { SplashScreen } from '../../../components/SplashScreen';
import { AnimationSettings, HeroBanner, HomepageSectionConfig } from '../../../types';
import { DEFAULT_ANIMATION_SETTINGS, mergeHomepageSections } from '../../../utils/seedData';

const WALLPAPER_PRESETS = [
  { name: 'Luxury Atelier', url: '/images/hero-luxury-atelier.jpg' },
  { name: 'Custom Gift Box', url: '/images/hero-custom-giftbox.jpg' },
  { name: 'Celebration Gifts', url: '/images/hero-celebration-gifts.jpg' },
  { name: 'Bespoke Builder', url: '/images/banner-bespoke-builder.jpg' },
];

export const AdminHomepageTab: React.FC = () => {
  const {
    storeSettings,
    updateHomepageSections,
    toggleHomepageSection,
    updateHomepageSectionConfig,
    addHeroBanner,
    updateHeroBanner,
    deleteHeroBanner,
    updateSettings,
  } = useStore();
  const { showToast, confirmAction } = useToast();

  // --------------------------------------------------------------------------
  // LIVE ANIMATION SETTINGS
  // --------------------------------------------------------------------------
  const [anim, setAnim] = useState<AnimationSettings>({
    ...DEFAULT_ANIMATION_SETTINGS,
    ...(storeSettings.animationSettings || {}),
  });
  const [savingAnim, setSavingAnim] = useState(false);
  const [previewIntro, setPreviewIntro] = useState(false);

  useEffect(() => {
    setAnim({
      ...DEFAULT_ANIMATION_SETTINGS,
      ...(storeSettings.animationSettings || {}),
    });
  }, [storeSettings.animationSettings]);

  const handleSaveAnimations = async () => {
    setSavingAnim(true);
    try {
      await updateSettings({
        animationSettings: anim,
        heroAutoSlideDuration: anim.heroSlideDuration,
      });
      showToast('Live animation settings saved.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save animation settings.', 'error');
    } finally {
      setSavingAnim(false);
    }
  };

  // --------------------------------------------------------------------------
  // HERO BANNERS MANAGEMENT
  // --------------------------------------------------------------------------
  const [editingBanner, setEditingBanner] = useState<Partial<HeroBanner> | null>(null);
  const banners = storeSettings.heroBanners || [];

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBanner?.title || !editingBanner?.imageUrl) {
      showToast('Please provide a banner title and image URL.', 'error');
      return;
    }

    try {
      if (editingBanner.id) {
        await updateHeroBanner(editingBanner.id, editingBanner);
        showToast('Hero banner updated.', 'success');
      } else {
        await addHeroBanner({
          title: editingBanner.title,
          subtitle: editingBanner.subtitle || '',
          imageUrl: editingBanner.imageUrl,
          ctaText: editingBanner.ctaText || 'Shop Collection',
          ctaLink: editingBanner.ctaLink || '/shop',
          badge: editingBanner.badge || 'MINAL KHAN',
          isActive: editingBanner.isActive !== false,
          order: editingBanner.order || banners.length + 1,
        });
        showToast('Hero banner added.', 'success');
      }
      setEditingBanner(null);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save banner.', 'error');
    }
  };

  // --------------------------------------------------------------------------
  // HOMEPAGE SECTIONS CONFIGURATION
  // --------------------------------------------------------------------------
  const sections: HomepageSectionConfig[] = mergeHomepageSections(storeSettings.homepageSections);

  const sortedSections = [...sections].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const [editingSection, setEditingSection] = useState<HomepageSectionConfig | null>(null);

  const moveSection = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sortedSections.length) return;

    const newSections = [...sortedSections];
    const temp = newSections[index];
    newSections[index] = newSections[targetIndex];
    newSections[targetIndex] = temp;

    const updated = newSections.map((sec, idx) => ({ ...sec, order: idx + 1 }));
    try {
      await updateHomepageSections(updated);
      showToast('Section order updated.', 'info');
    } catch (err: any) {
      showToast(err?.message || 'Failed to reorder sections.', 'error');
    }
  };

  const handleSaveSectionConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSection) return;
    try {
      await updateHomepageSectionConfig(editingSection.id, editingSection);
      setEditingSection(null);
      showToast('Section customization saved.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save section settings.', 'error');
    }
  };

  return (
    <div className="space-y-10">
      <div className="pb-4 border-b border-stone-200">
        <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
          Homepage Banners, Layout & Live Animations
        </h2>
        <p className="text-xs text-stone-500">
          Control hero carousel slides, section order & visibility, custom backgrounds, and global storefront animation behavior.
        </p>
      </div>

      {/* 1. LIVE ANIMATIONS CONTROL */}
      <section className="bg-white rounded-2xl border border-[#D89682]/30 p-5 sm:p-6 space-y-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0A0A0A] text-[#D89682] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#0A0A0A]">
                Live Animations & Carousel Controls
              </h3>
              <p className="text-xs text-stone-500">
                Lightweight, smooth transitions respecting customer reduced-motion preferences.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSaveAnimations}
            disabled={savingAnim}
            className="px-4 py-2 bg-[#0A0A0A] text-[#D89682] rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 hover:bg-[#1b1814] cursor-pointer disabled:opacity-50 self-start sm:self-auto"
          >
            {savingAnim && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Save Motion Settings</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#faf7f2] border border-stone-200 cursor-pointer">
            <span className="font-semibold text-[#0A0A0A]">Enable Animations Globally</span>
            <input
              type="checkbox"
              checked={anim.enabled}
              onChange={(e) => setAnim({ ...anim, enabled: e.target.checked })}
              className="accent-[#0A0A0A] w-4 h-4"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#faf7f2] border border-stone-200 cursor-pointer">
            <span className="font-semibold text-[#0A0A0A]">Hero Auto-Slide</span>
            <input
              type="checkbox"
              checked={anim.heroAutoSlide}
              onChange={(e) => setAnim({ ...anim, heroAutoSlide: e.target.checked })}
              className="accent-[#0A0A0A] w-4 h-4"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#faf7f2] border border-stone-200 cursor-pointer">
            <span className="font-semibold text-[#0A0A0A]">Scroll Section Reveals</span>
            <input
              type="checkbox"
              checked={anim.sectionReveals}
              onChange={(e) => setAnim({ ...anim, sectionReveals: e.target.checked })}
              className="accent-[#0A0A0A] w-4 h-4"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#faf7f2] border border-stone-200 cursor-pointer">
            <span className="font-semibold text-[#0A0A0A]">Gold Button Shimmer</span>
            <input
              type="checkbox"
              checked={anim.goldShimmer}
              onChange={(e) => setAnim({ ...anim, goldShimmer: e.target.checked })}
              className="accent-[#0A0A0A] w-4 h-4"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#faf7f2] border border-stone-200 cursor-pointer">
            <span className="font-semibold text-[#0A0A0A]">Smooth Page Transitions</span>
            <input
              type="checkbox"
              checked={anim.pageTransitions}
              onChange={(e) => setAnim({ ...anim, pageTransitions: e.target.checked })}
              className="accent-[#0A0A0A] w-4 h-4"
            />
          </label>

          <div className="p-3.5 rounded-xl bg-[#faf7f2] border border-stone-200 space-y-1.5">
            <label className="block font-semibold text-[#0A0A0A]">
              Hero Transition Style
            </label>
            <select
              value={anim.heroTransition}
              onChange={(e) =>
                setAnim({
                  ...anim,
                  heroTransition: e.target.value as AnimationSettings['heroTransition'],
                })
              }
              className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg outline-none"
            >
              <option value="kenburns">Ken Burns (Slow Zoom)</option>
              <option value="fade">Cross Fade</option>
              <option value="slide">Smooth Slide</option>
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-3 p-3.5 rounded-xl bg-[#faf7f2] border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="font-semibold text-[#0A0A0A]">
                Hero Slide Interval: {anim.heroSlideDuration}s
              </span>
              <p className="text-[11px] text-stone-500">
                Time each banner stays visible before sliding automatically (3–12 seconds).
              </p>
            </div>
            <input
              type="range"
              min={3}
              max={12}
              step={1}
              value={anim.heroSlideDuration}
              onChange={(e) =>
                setAnim({ ...anim, heroSlideDuration: Number(e.target.value) })
              }
              className="w-full sm:w-56 accent-[#9E5B49] cursor-pointer"
            />
          </div>

          {/* 3D Website Intro Controls */}
          <div className="sm:col-span-2 lg:col-span-3 p-4 rounded-xl bg-[#0A0A0A] text-[#faf7f2] border border-[#D89682]/35 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div>
                <p className="font-display text-sm font-bold text-[#F5C7B8]">
                  3D Website Intro Animation
                </p>
                <p className="text-[11px] text-stone-400">
                  Luxury 3D rotating Crowned M &amp; metallic gold MINAL KHAN opening shown once per browsing session with a Skip Intro button.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewIntro(true)}
                className="px-4 py-2 rounded-xl bg-[#D89682] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 hover:bg-[#F5C7B8] cursor-pointer self-start sm:self-auto shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Preview 3D Intro</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 cursor-pointer">
                <span className="font-semibold text-[#F5C7B8]">Enable 3D Intro</span>
                <input
                  type="checkbox"
                  checked={anim.introEnabled !== false}
                  onChange={(e) => setAnim({ ...anim, introEnabled: e.target.checked })}
                  className="accent-[#D89682] w-4 h-4"
                />
              </label>

              <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
                <label className="block font-semibold text-[#F5C7B8] text-[11px]">
                  Intro Style
                </label>
                <select
                  value={anim.introStyle ?? 'royal-spin'}
                  onChange={(e) =>
                    setAnim({
                      ...anim,
                      introStyle: e.target.value as NonNullable<AnimationSettings['introStyle']>,
                    })
                  }
                  className="w-full px-2.5 py-1.5 bg-[#1b1814] text-[#faf7f2] border border-white/15 rounded-lg outline-none"
                >
                  <option value="royal-spin">Royal 360° Spin</option>
                  <option value="gold-emerge">3D Gold Emerge</option>
                  <option value="minimal-sheen">Minimal Luxury Sheen</option>
                </select>
              </div>

              <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[#F5C7B8]">Duration</span>
                  <span className="font-mono text-[#D89682]">
                    {(anim.introDuration ?? 2.6).toFixed(1)}s
                  </span>
                </div>
                <input
                  type="range"
                  min={2.0}
                  max={4.0}
                  step={0.2}
                  value={anim.introDuration ?? 2.6}
                  onChange={(e) => setAnim({ ...anim, introDuration: Number(e.target.value) })}
                  className="w-full accent-[#D89682] cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {previewIntro && (
        <SplashScreen
          forcePreview
          overrideDuration={anim.introDuration ?? 2.6}
          overrideStyle={anim.introStyle ?? 'royal-spin'}
          onFinish={() => setPreviewIntro(false)}
        />
      )}

      {/* 2. HERO SLIDER BANNERS */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#0A0A0A]">
              Hero Slider Banners ({banners.length})
            </h3>
            <p className="text-xs text-stone-500">
              High-resolution promotional slides shown at the top of the homepage.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setEditingBanner({
                title: '',
                subtitle: '',
                imageUrl: '/images/hero-luxury-atelier.jpg',
                ctaText: 'Explore Collection',
                ctaLink: '/shop',
                badge: 'MINAL KHAN',
                isActive: true,
                order: banners.length + 1,
              })
            }
            className="px-4 py-2 bg-[#0A0A0A] text-[#D89682] text-xs font-bold uppercase tracking-wider rounded-xl flex items-center gap-1.5 hover:bg-[#1b1814] cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Hero Banner</span>
          </button>
        </div>

        {editingBanner && (
          <form
            onSubmit={handleSaveBanner}
            className="p-5 bg-[#faf7f2] rounded-2xl border border-[#D89682]/40 space-y-4 shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-[#e5dfd3] pb-3">
              <h4 className="font-bold text-xs text-[#0A0A0A] uppercase tracking-wider">
                {editingBanner.id ? 'Edit Hero Banner' : 'New Hero Banner'}
              </h4>
              <button
                type="button"
                onClick={() => setEditingBanner(null)}
                className="text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-stone-700 mb-1">Banner Headline *</label>
                <input
                  type="text"
                  required
                  value={editingBanner.title || ''}
                  onChange={(e) => setEditingBanner({ ...editingBanner, title: e.target.value })}
                  placeholder="e.g. Exquisite Gifting, Thoughtfully Curated"
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-stone-700 mb-1">Subtitle</label>
                <textarea
                  rows={2}
                  value={editingBanner.subtitle || ''}
                  onChange={(e) => setEditingBanner({ ...editingBanner, subtitle: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-stone-700 mb-1">Banner Image URL *</label>
                <input
                  type="text"
                  required
                  value={editingBanner.imageUrl || ''}
                  onChange={(e) => setEditingBanner({ ...editingBanner, imageUrl: e.target.value })}
                  placeholder="/images/hero-luxury-atelier.jpg or https://..."
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <span className="text-[10px] text-stone-400 self-center">Studio presets:</span>
                  {WALLPAPER_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => setEditingBanner({ ...editingBanner, imageUrl: p.url })}
                      className="px-2 py-0.5 bg-white border border-stone-300 hover:border-[#D89682] text-[10px] text-[#0A0A0A] rounded-md cursor-pointer"
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Eyebrow Badge</label>
                <input
                  type="text"
                  value={editingBanner.badge || ''}
                  onChange={(e) => setEditingBanner({ ...editingBanner, badge: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Button Text</label>
                <input
                  type="text"
                  value={editingBanner.ctaText || ''}
                  onChange={(e) => setEditingBanner({ ...editingBanner, ctaText: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Button Link</label>
                <input
                  type="text"
                  value={editingBanner.ctaLink || ''}
                  onChange={(e) => setEditingBanner({ ...editingBanner, ctaLink: e.target.value })}
                  placeholder="/shop"
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>
              <label className="flex items-center gap-2 pt-5 font-semibold text-stone-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingBanner.isActive !== false}
                  onChange={(e) =>
                    setEditingBanner({ ...editingBanner, isActive: e.target.checked })
                  }
                  className="accent-[#0A0A0A]"
                />
                <span>Active on homepage slider</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#e5dfd3]">
              <button
                type="button"
                onClick={() => setEditingBanner(null)}
                className="px-4 py-2 bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold hover:bg-stone-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#0A0A0A] text-[#D89682] rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-[#1b1814] cursor-pointer"
              >
                Save Banner
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {banners.map((b) => (
            <div
              key={b.id}
              className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-2xs flex flex-col"
            >
              <div className="relative h-32 bg-[#0A0A0A] overflow-hidden">
                <img src={b.imageUrl} alt={b.title} className="w-full h-full object-cover" />
                <span
                  className={`absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold ${
                    b.isActive ? 'bg-[#0A0A0A] text-[#D89682]' : 'bg-stone-600 text-white'
                  }`}
                >
                  {b.isActive ? 'Active' : 'Hidden'}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                <div>
                  <h4 className="font-bold text-xs text-[#0A0A0A] line-clamp-1">{b.title}</h4>
                  <p className="text-[11px] text-stone-500 line-clamp-2 mt-0.5">{b.subtitle}</p>
                </div>
                <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
                  <span className="text-[10px] font-mono text-stone-400 truncate">
                    {b.ctaLink}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingBanner(b)}
                      className="p-1.5 text-stone-600 hover:text-[#0A0A0A] rounded-lg hover:bg-stone-100 cursor-pointer"
                      title="Edit banner"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await confirmAction({
                          title: `Delete banner "${b.title}"?`,
                          message: 'This slide will be removed from your homepage hero carousel.',
                          confirmText: 'Delete',
                          danger: true,
                        });
                        if (!ok) return;
                        try {
                          await deleteHeroBanner(b.id);
                          showToast('Banner deleted.', 'success');
                        } catch (err: any) {
                          showToast(err?.message || 'Failed to delete banner.', 'error');
                        }
                      }}
                      className="p-1.5 text-rose-500 hover:text-rose-700 rounded-lg hover:bg-rose-50 cursor-pointer"
                      title="Delete banner"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. HOMEPAGE SECTIONS ORDER & VISIBILITY */}
      <div className="space-y-4 pt-6 border-t border-stone-200">
        <div>
          <h3 className="font-display text-base font-bold text-[#0A0A0A]">
            Storefront Section Order & Visibility
          </h3>
          <p className="text-xs text-stone-500">
            Reorder homepage sections or toggle visibility anytime.
          </p>
        </div>

        {editingSection && (
          <form
            onSubmit={handleSaveSectionConfig}
            className="p-5 sm:p-6 bg-[#faf7f2] rounded-2xl border border-[#D89682]/40 space-y-5 shadow-md"
          >
            <div className="flex items-center justify-between border-b border-[#e5dfd3] pb-3">
              <div>
                <h4 className="font-bold text-sm text-[#0A0A0A] uppercase tracking-wider">
                  Customize Section: {editingSection.name}
                </h4>
                <p className="text-[11px] text-stone-500">ID: {editingSection.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSection(null)}
                className="text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Headline</label>
                <input
                  type="text"
                  value={editingSection.title || ''}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, title: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Eyebrow Badge</label>
                <input
                  type="text"
                  value={editingSection.badge || ''}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, badge: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-stone-700 mb-1">Subtitle</label>
                <input
                  type="text"
                  value={editingSection.subtitle || ''}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, subtitle: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Button Label</label>
                <input
                  type="text"
                  value={editingSection.ctaText || ''}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, ctaText: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Button Link</label>
                <input
                  type="text"
                  value={editingSection.ctaLink || ''}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, ctaLink: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-[#e5dfd3]">
              <h5 className="font-bold text-xs text-[#0A0A0A] flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[#9E5B49]" />
                <span>Background Wallpaper & Overlay</span>
              </h5>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    value={editingSection.backgroundImageUrl || ''}
                    onChange={(e) =>
                      setEditingSection({ ...editingSection, backgroundImageUrl: e.target.value })
                    }
                    placeholder="/images/hero-luxury-atelier.jpg or leave blank"
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {WALLPAPER_PRESETS.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() =>
                          setEditingSection({
                            ...editingSection,
                            backgroundImageUrl: p.url,
                            backgroundOverlayOpacity: editingSection.backgroundOverlayOpacity ?? 0.8,
                            backgroundOverlayColor: editingSection.backgroundOverlayColor || '#0A0A0A',
                            textColor: 'light',
                          })
                        }
                        className="px-2 py-0.5 bg-white border border-stone-300 hover:border-[#D89682] text-[10px] text-[#0A0A0A] rounded-md cursor-pointer"
                      >
                        {p.name}
                      </button>
                    ))}
                    {editingSection.backgroundImageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingSection({ ...editingSection, backgroundImageUrl: '' })
                        }
                        className="px-2 py-0.5 text-[10px] text-rose-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Overlay Opacity: {Math.round((editingSection.backgroundOverlayOpacity ?? 0.8) * 100)}%
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={editingSection.backgroundOverlayOpacity ?? 0.8}
                    onChange={(e) =>
                      setEditingSection({
                        ...editingSection,
                        backgroundOverlayOpacity: parseFloat(e.target.value),
                      })
                    }
                    className="w-full accent-[#9E5B49] cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Background Position
                  </label>
                  <select
                    value={editingSection.backgroundPosition || 'center'}
                    onChange={(e) =>
                      setEditingSection({
                        ...editingSection,
                        backgroundPosition: e.target.value as HomepageSectionConfig['backgroundPosition'],
                      })
                    }
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                  >
                    <option value="center">Center</option>
                    <option value="top">Top</option>
                    <option value="bottom">Bottom</option>
                    <option value="left">Left</option>
                    <option value="right">Right</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#e5dfd3]">
              <button
                type="button"
                onClick={() => setEditingSection(null)}
                className="px-4 py-2 bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#0A0A0A] text-[#D89682] rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Save Section
              </button>
            </div>
          </form>
        )}

        <div className="bg-white rounded-2xl border border-stone-200 divide-y divide-stone-100 overflow-hidden">
          {sortedSections.map((sec, idx) => (
            <div
              key={sec.id}
              className={`p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                sec.isEnabled === false ? 'bg-stone-50 opacity-60' : 'hover:bg-[#faf7f2]'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-[#0A0A0A] text-[#D89682] flex items-center justify-center text-[11px] font-mono font-bold">
                  {idx + 1}
                </span>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-xs text-[#0A0A0A]">{sec.name}</span>
                    {sec.backgroundImageUrl && (
                      <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-[#faf7f2] border border-[#D89682]/30 text-[#0A0A0A] font-semibold">
                        <ImageIcon className="w-3 h-3 text-[#9E5B49]" />
                        <span>Wallpaper</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    {sec.title ? `"${sec.title}"` : 'Default copy'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => moveSection(idx, 'up')}
                  disabled={idx === 0}
                  className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-100 disabled:opacity-30 cursor-pointer"
                  title="Move up"
                >
                  <MoveUp className="w-3.5 h-3.5 text-stone-700" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(idx, 'down')}
                  disabled={idx === sortedSections.length - 1}
                  className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-100 disabled:opacity-30 cursor-pointer"
                  title="Move down"
                >
                  <MoveDown className="w-3.5 h-3.5 text-stone-700" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingSection(sec)}
                  className="p-1.5 rounded-lg border border-[#D89682]/40 bg-[#faf7f2] hover:bg-[#0A0A0A] hover:text-[#D89682] text-[#0A0A0A] transition-colors cursor-pointer"
                  title="Customize section"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await toggleHomepageSection(sec.id, sec.isEnabled === false);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    sec.isEnabled !== false
                      ? 'bg-[#0A0A0A] text-[#D89682]'
                      : 'bg-stone-200 text-stone-600'
                  }`}
                >
                  {sec.isEnabled !== false ? (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Visible</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Hidden</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
