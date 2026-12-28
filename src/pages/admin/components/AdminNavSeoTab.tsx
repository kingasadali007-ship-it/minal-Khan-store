import React, { useState, useEffect } from 'react';
import {
  Menu as MenuIcon,
  Search,
  Mail,
  Plus,
  Trash2,
  MoveUp,
  MoveDown,
  Save,
  Loader2,
  Eye,
  EyeOff,
  Download,
  RefreshCw,
  Image as ImageIcon,
} from 'lucide-react';
import { useStore } from '../../../context/StoreContext';
import { useToast } from '../../../components/ToastProvider';
import {
  NavigationMenuItem,
  SeoSettings,
  SecondaryPromoCard,
} from '../../../types';
import {
  DEFAULT_NAVIGATION_LINKS,
  DEFAULT_SEO_SETTINGS,
  DEFAULT_SECONDARY_PROMOS,
} from '../../../utils/seedData';

export const AdminNavSeoTab: React.FC = () => {
  const {
    storeSettings,
    updateStoreSettings,
    newsletterSubscribers,
    loadNewsletterSubscribers,
    deleteNewsletterSubscriber,
  } = useStore();
  const { showToast, confirmAction } = useToast();

  // 1. Navigation Menu Links
  const [navLinks, setNavLinks] = useState<NavigationMenuItem[]>(() =>
    (storeSettings.navigationLinks?.length
      ? storeSettings.navigationLinks
      : DEFAULT_NAVIGATION_LINKS
    ).filter((l) => l.target !== 'track-order')
  );
  const [newLabel, setNewLabel] = useState('');
  const [newTarget, setNewTarget] = useState('shop');
  const [savingNav, setSavingNav] = useState(false);

  // 2. SEO Settings
  const [seo, setSeo] = useState<SeoSettings>({
    ...DEFAULT_SEO_SETTINGS,
    ...(storeSettings.seoSettings || {}),
  });
  const [savingSeo, setSavingSeo] = useState(false);

  // 3. Secondary Dual Promo Banners
  const [promos, setPromos] = useState<SecondaryPromoCard[]>(() =>
    storeSettings.secondaryPromos?.length
      ? storeSettings.secondaryPromos
      : DEFAULT_SECONDARY_PROMOS
  );
  const [savingPromos, setSavingPromos] = useState(false);

  // 4. Newsletter Subscribers (on-demand — zero automatic Firestore reads!)
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [subsLoaded, setSubsLoaded] = useState(false);

  useEffect(() => {
    if (storeSettings.navigationLinks?.length) {
      setNavLinks(storeSettings.navigationLinks.filter((l) => l.target !== 'track-order'));
    }
  }, [storeSettings.navigationLinks]);

  useEffect(() => {
    if (storeSettings.seoSettings) {
      setSeo({ ...DEFAULT_SEO_SETTINGS, ...storeSettings.seoSettings });
    }
  }, [storeSettings.seoSettings]);

  useEffect(() => {
    if (storeSettings.secondaryPromos?.length) {
      setPromos(storeSettings.secondaryPromos);
    }
  }, [storeSettings.secondaryPromos]);

  const handleMoveNav = (idx: number, dir: 'up' | 'down') => {
    const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= navLinks.length) return;
    const copy = [...navLinks];
    const tmp = copy[idx];
    copy[idx] = copy[targetIdx];
    copy[targetIdx] = tmp;
    setNavLinks(copy.map((item, i) => ({ ...item, order: i + 1 })));
  };

  const handleAddNav = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim() || !newTarget.trim()) return;
    const item: NavigationMenuItem = {
      id: `nav_${Date.now()}`,
      label: newLabel.trim(),
      target: newTarget.trim(),
      isVisible: true,
      order: navLinks.length + 1,
    };
    setNavLinks([...navLinks, item]);
    setNewLabel('');
    setNewTarget('shop');
  };

  const handleSaveNav = async () => {
    setSavingNav(true);
    try {
      const normalized = navLinks
        .filter((l) => l.target !== 'track-order')
        .map((l, i) => ({ ...l, order: i + 1 }));
      await updateStoreSettings({ navigationLinks: normalized });
      showToast('Navigation menu updated.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not save navigation menu.', 'error');
    } finally {
      setSavingNav(false);
    }
  };

  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSeo(true);
    try {
      await updateStoreSettings({ seoSettings: seo });
      showToast('SEO settings saved.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not save SEO settings.', 'error');
    } finally {
      setSavingSeo(false);
    }
  };

  const handleSavePromos = async () => {
    setSavingPromos(true);
    try {
      await updateStoreSettings({ secondaryPromos: promos });
      showToast('Editorial promo banners saved.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not save promo banners.', 'error');
    } finally {
      setSavingPromos(false);
    }
  };

  const handleLoadSubscribers = async () => {
    setLoadingSubs(true);
    try {
      await loadNewsletterSubscribers();
      setSubsLoaded(true);
      showToast('Newsletter subscribers loaded.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to load subscribers.', 'error');
    } finally {
      setLoadingSubs(false);
    }
  };

  const handleExportCsv = () => {
    if (newsletterSubscribers.length === 0) return;
    const csv = ['Email,SubscribedAt,Source']
      .concat(
        newsletterSubscribers.map(
          (s) =>
            `"${s.email}","${s.subscribedAt || ''}","${s.source || 'homepage'}"`
        )
      )
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'minal-khan-newsletter-subscribers.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="pb-4 border-b border-stone-200">
        <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
          Navigation Menus, SEO, Dual Promos & Newsletter
        </h2>
        <p className="text-xs text-stone-500">
          Manage header navigation links, search engine metadata, homepage dual editorial cards, and newsletter subscribers (loaded on demand to protect Firestore quota).
        </p>
      </div>

      {/* 1. NAVIGATION MENU */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2.5">
            <MenuIcon className="w-5 h-5 text-[#9E5B49]" />
            <div>
              <h3 className="font-display text-base font-bold text-[#0A0A0A]">
                Header Navigation Menu
              </h3>
              <p className="text-[11px] text-stone-500">
                Reorder, rename, hide, or add links. Categories automatically renders the live Mega Menu.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSaveNav}
            disabled={savingNav}
            className="px-4 py-2 bg-[#0A0A0A] text-[#D89682] rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {savingNav ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save Menu</span>
          </button>
        </div>

        <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl overflow-hidden">
          {navLinks.map((item, idx) => (
            <div
              key={item.id}
              className={`p-3 flex flex-wrap sm:flex-nowrap items-center gap-3 text-xs ${
                item.isVisible ? 'bg-white' : 'bg-stone-50 opacity-65'
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-[#0A0A0A] text-[#D89682] flex items-center justify-center text-[10px] font-mono font-bold shrink-0">
                {idx + 1}
              </span>
              <input
                value={item.label}
                onChange={(e) =>
                  setNavLinks(navLinks.map((l) => (l.id === item.id ? { ...l, label: e.target.value } : l)))
                }
                className="flex-1 min-w-[120px] px-2.5 py-1.5 border border-stone-200 rounded-lg font-semibold text-[#0A0A0A] outline-none focus:border-[#D89682]"
              />
              <input
                value={item.target}
                onChange={(e) =>
                  setNavLinks(navLinks.map((l) => (l.id === item.id ? { ...l, target: e.target.value } : l)))
                }
                className="w-36 px-2.5 py-1.5 border border-stone-200 rounded-lg font-mono text-[11px] text-stone-600 outline-none focus:border-[#D89682]"
              />
              <div className="flex items-center gap-1 shrink-0 ml-auto">
                <button
                  type="button"
                  onClick={() => handleMoveNav(idx, 'up')}
                  disabled={idx === 0}
                  className="p-1.5 rounded border border-stone-200 disabled:opacity-30 cursor-pointer"
                >
                  <MoveUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveNav(idx, 'down')}
                  disabled={idx === navLinks.length - 1}
                  className="p-1.5 rounded border border-stone-200 disabled:opacity-30 cursor-pointer"
                >
                  <MoveDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setNavLinks(
                      navLinks.map((l) =>
                        l.id === item.id ? { ...l, isVisible: !l.isVisible } : l
                      )
                    )
                  }
                  className="p-1.5 rounded border border-stone-200 cursor-pointer"
                  title="Toggle visibility"
                >
                  {item.isVisible ? (
                    <Eye className="w-3.5 h-3.5 text-[#0A0A0A]" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-stone-400" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setNavLinks(navLinks.filter((l) => l.id !== item.id))}
                  className="p-1.5 rounded border border-stone-200 text-rose-500 hover:bg-rose-50 cursor-pointer"
                  title="Remove link"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddNav} className="flex flex-col sm:flex-row gap-2.5 text-xs">
          <input
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="New link label (e.g. Offers)"
            className="flex-1 px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
          />
          <input
            value={newTarget}
            onChange={(e) => setNewTarget(e.target.value)}
            placeholder="Target (shop, categories, blogs, contact...)"
            className="sm:w-56 px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono outline-none focus:border-[#D89682]"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-[#faf7f2] border border-[#D89682]/50 text-[#0A0A0A] rounded-xl font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#D89682]/15 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Link</span>
          </button>
        </form>
      </section>

      {/* 2. SEO SETTINGS */}
      <form
        onSubmit={handleSaveSeo}
        className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4 text-xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2.5">
            <Search className="w-5 h-5 text-[#9E5B49]" />
            <div>
              <h3 className="font-display text-base font-bold text-[#0A0A0A]">SEO Settings</h3>
              <p className="text-[11px] text-stone-500">
                Global title, description, keywords, canonical URL, and social share image.
              </p>
            </div>
          </div>
          <button
            type="submit"
            disabled={savingSeo}
            className="px-4 py-2 bg-[#0A0A0A] text-[#D89682] rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {savingSeo ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save SEO</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block font-semibold text-stone-700 mb-1">Default Site Title</label>
            <input
              value={seo.siteTitle}
              onChange={(e) => setSeo({ ...seo, siteTitle: e.target.value })}
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-stone-700 mb-1">Default Meta Description</label>
            <textarea
              rows={2}
              value={seo.metaDescription}
              onChange={(e) => setSeo({ ...seo, metaDescription: e.target.value })}
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-stone-700 mb-1">Meta Keywords (comma-separated)</label>
            <input
              value={seo.metaKeywords}
              onChange={(e) => setSeo({ ...seo, metaKeywords: e.target.value })}
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
            />
          </div>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Canonical Base URL</label>
            <input
              value={seo.canonicalBaseUrl || ''}
              onChange={(e) => setSeo({ ...seo, canonicalBaseUrl: e.target.value })}
              placeholder="https://minalkhan.store"
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono outline-none focus:border-[#D89682]"
            />
          </div>
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Default Social / OG Image URL</label>
            <input
              value={seo.ogImageUrl || ''}
              onChange={(e) => setSeo({ ...seo, ogImageUrl: e.target.value })}
              placeholder="/images/og-minal-khan.jpg"
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono outline-none focus:border-[#D89682]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-stone-700 mb-1">
              Google Search Console Verification Code (Optional)
            </label>
            <input
              value={seo.googleSiteVerification || ''}
              onChange={(e) => setSeo({ ...seo, googleSiteVerification: e.target.value.trim() })}
              placeholder="Paste the content value from Google's HTML verification meta tag"
              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono outline-none focus:border-[#D89682]"
            />
          </div>
        </div>
      </form>

      {/* 3. SECONDARY DUAL PROMO BANNERS */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2.5">
            <ImageIcon className="w-5 h-5 text-[#9E5B49]" />
            <div>
              <h3 className="font-display text-base font-bold text-[#0A0A0A]">
                Dual Editorial Promo Banners
              </h3>
              <p className="text-[11px] text-stone-500">
                Two side-by-side luxury campaign banners displayed on the homepage.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSavePromos}
            disabled={savingPromos}
            className="px-4 py-2 bg-[#0A0A0A] text-[#D89682] rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {savingPromos ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save Banners</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {promos.map((card, i) => (
            <div key={card.id} className="p-4 bg-[#faf7f2] rounded-xl border border-stone-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#0A0A0A]">Promo Card #{i + 1}</span>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={card.isActive}
                    onChange={(e) =>
                      setPromos(
                        promos.map((p) => (p.id === card.id ? { ...p, isActive: e.target.checked } : p))
                      )
                    }
                    className="accent-[#0A0A0A]"
                  />
                  <span>Active</span>
                </label>
              </div>
              <input
                value={card.eyebrow}
                onChange={(e) =>
                  setPromos(promos.map((p) => (p.id === card.id ? { ...p, eyebrow: e.target.value } : p)))
                }
                placeholder="Eyebrow"
                className="w-full px-3 py-1.5 bg-white border border-stone-300 rounded-lg"
              />
              <input
                value={card.title}
                onChange={(e) =>
                  setPromos(promos.map((p) => (p.id === card.id ? { ...p, title: e.target.value } : p)))
                }
                placeholder="Headline"
                className="w-full px-3 py-1.5 bg-white border border-stone-300 rounded-lg font-semibold"
              />
              <textarea
                rows={2}
                value={card.subtitle}
                onChange={(e) =>
                  setPromos(promos.map((p) => (p.id === card.id ? { ...p, subtitle: e.target.value } : p)))
                }
                placeholder="Subtitle"
                className="w-full px-3 py-1.5 bg-white border border-stone-300 rounded-lg"
              />
              <input
                value={card.imageUrl}
                onChange={(e) =>
                  setPromos(promos.map((p) => (p.id === card.id ? { ...p, imageUrl: e.target.value } : p)))
                }
                placeholder="Image URL"
                className="w-full px-3 py-1.5 bg-white border border-stone-300 rounded-lg font-mono text-[11px]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={card.ctaText}
                  onChange={(e) =>
                    setPromos(promos.map((p) => (p.id === card.id ? { ...p, ctaText: e.target.value } : p)))
                  }
                  placeholder="Button Label"
                  className="px-3 py-1.5 bg-white border border-stone-300 rounded-lg"
                />
                <input
                  value={card.ctaLink}
                  onChange={(e) =>
                    setPromos(promos.map((p) => (p.id === card.id ? { ...p, ctaLink: e.target.value } : p)))
                  }
                  placeholder="/shop"
                  className="px-3 py-1.5 bg-white border border-stone-300 rounded-lg font-mono text-[11px]"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. NEWSLETTER SUBSCRIBERS (ON-DEMAND) */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2.5">
            <Mail className="w-5 h-5 text-[#9E5B49]" />
            <div>
              <h3 className="font-display text-base font-bold text-[#0A0A0A]">
                Newsletter Subscribers
              </h3>
              <p className="text-[11px] text-stone-500">
                Loaded on demand (max 100 latest) to avoid unnecessary Firestore reads.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {newsletterSubscribers.length > 0 && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3.5 py-2 border border-stone-300 text-[#0A0A0A] rounded-xl font-bold inline-flex items-center gap-1.5 hover:bg-stone-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleLoadSubscribers}
              disabled={loadingSubs}
              className="px-4 py-2 bg-[#0A0A0A] text-[#D89682] rounded-xl font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {loadingSubs ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>{subsLoaded ? 'Refresh' : 'Load Subscribers'}</span>
            </button>
          </div>
        </div>

        {!subsLoaded ? (
          <p className="text-stone-500 py-6 text-center">
            Click “Load Subscribers” to view collected newsletter emails from Firestore.
          </p>
        ) : newsletterSubscribers.length === 0 ? (
          <p className="text-stone-500 py-6 text-center">No subscribers yet.</p>
        ) : (
          <div className="border border-stone-200 rounded-xl divide-y divide-stone-100 max-h-72 overflow-y-auto">
            {newsletterSubscribers.map((sub) => (
              <div key={sub.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-[#0A0A0A]">{sub.email}</p>
                  <p className="text-[10px] text-stone-500">
                    {sub.source || 'homepage'} ·{' '}
                    {sub.subscribedAt ? new Date(sub.subscribedAt).toLocaleString() : '—'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await confirmAction({
                      title: 'Remove subscriber?',
                      message: sub.email,
                      confirmText: 'Remove',
                      danger: true,
                    });
                    if (!ok) return;
                    try {
                      await deleteNewsletterSubscriber(sub.id);
                      showToast('Subscriber removed.', 'success');
                    } catch {
                      showToast('Could not remove subscriber.', 'error');
                    }
                  }}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                  title="Delete subscriber"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
