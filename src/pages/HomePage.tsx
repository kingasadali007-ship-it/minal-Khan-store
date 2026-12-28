import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Gift,
  ShieldCheck,
  Sparkles,
  Truck,
  MessageCircle,
  Star,
  Clock,
  Tag,
  Mail,
  CheckCircle2,
  Loader2,
  TrendingUp,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useToast } from '../components/ToastProvider';
import { HeroSlider } from '../components/HeroSlider';
import { TrustMarquee } from '../components/TrustMarquee';
import { ProductCard } from '../components/ProductCard';
import { SectionReveal, ProductSkeletonGrid } from '../components/MotionPrimitives';
import { BannerLogoMark } from '../components/BannerLogoMark';
import { BrandLogo } from '../components/BrandLogo';
import { AdBrandOverlay } from '../components/AdBrandOverlay';
import { AdSenseUnit, AdUnitStatus } from '../components/AdSenseUnit';
import { PaidAdBoxesSection } from '../components/PaidAdBoxesSection';
import { SmartImage } from '../components/SmartImage';
import { Product } from '../types';
import { DEFAULT_SECONDARY_PROMOS, mergeHomepageSections } from '../utils/seedData';
import {
  canActivateAdSenseInline,
  getAdDeviceVisibilityClass,
  getInlineAdSenseSlotId,
} from '../utils/adConfig';

interface HomePageProps {
  setCurrentView: (view: string) => void;
  onSelectProduct: (product: Product) => void;
  onInstantWhatsApp: (product: Product) => void;
  onSelectCategoryFilter: (categoryName: string) => void;
  onSelectOccasionFilter: (occasionName: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  setCurrentView,
  onSelectProduct,
  onInstantWhatsApp,
  onSelectCategoryFilter,
  onSelectOccasionFilter,
}) => {
  const {
    products,
    categories,
    occasions,
    reviews,
    blogs,
    storeSettings,
    loading,
    subscribeNewsletter,
  } = useStore();
  const { showToast } = useToast();

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNewsletter, setSubmittingNewsletter] = useState(false);
  const [newsletterJoined, setNewsletterJoined] = useState(false);

  const animEnabled =
    storeSettings.animationSettings?.enabled !== false &&
    storeSettings.animationSettings?.sectionReveals !== false;
  const goldShimmer = storeSettings.animationSettings?.goldShimmer !== false;

  const activeProducts = useMemo(
    () => products.filter((p) => p.isActive !== false),
    [products]
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    activeProducts.forEach((p) => {
      const k = p.category.toLowerCase();
      map.set(k, (map.get(k) || 0) + 1);
    });
    return map;
  }, [activeProducts]);

  const sortedActiveCategories = useMemo(
    () =>
      categories
        .filter((c) => c.isActive !== false)
        .sort((a, b) => {
          const featDiff = (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
          if (featDiff !== 0) return featDiff;
          return (a.order ?? 0) - (b.order ?? 0);
        }),
    [categories]
  );

  const featuredProducts = useMemo(() => {
    const f = activeProducts.filter((p) => p.isFeatured);
    return (f.length > 0 ? f : activeProducts).slice(0, 8);
  }, [activeProducts]);

  const bestSellers = useMemo(() => {
    const b = activeProducts.filter((p) => p.isBestSeller);
    return (b.length > 0 ? b : activeProducts).slice(0, 4);
  }, [activeProducts]);

  const newArrivals = useMemo(() => {
    const marked = activeProducts.filter((p) => p.isNewArrival);
    const base =
      marked.length > 0
        ? marked
        : [...activeProducts].sort((a, b) =>
            (b.createdAt || '').localeCompare(a.createdAt || '')
          );
    return base.slice(0, 4);
  }, [activeProducts]);

  const trendingProducts = useMemo(() => {
    const marked = activeProducts.filter((p) => p.isTrending);
    const base =
      marked.length > 0
        ? marked
        : [...activeProducts].sort(
            (a, b) => (b.reviewCount || 0) - (a.reviewCount || 0) || (b.isBestSeller ? 1 : 0) - (a.isBestSeller ? 1 : 0)
          );
    return base.slice(0, 4);
  }, [activeProducts]);

  const recommendedProducts = useMemo(() => {
    const marked = activeProducts.filter((p) => p.isRecommended);
    if (marked.length > 0) return marked.slice(0, 4);
    const offset = activeProducts.length > 4 ? 4 : 0;
    return activeProducts.slice(offset, offset + 4);
  }, [activeProducts]);

  const recentlyAddedProducts = useMemo(
    () =>
      [...activeProducts]
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        .slice(0, 4),
    [activeProducts]
  );

  const saleProducts = useMemo(
    () =>
      activeProducts
        .filter((p) => p.isOnSale || (p.salePrice && p.salePrice > 0 && p.salePrice < p.price))
        .slice(0, 4),
    [activeProducts]
  );

  const seasonalCollections = useMemo(() => {
    const activeOccs = occasions
      .filter((o) => o.isActive !== false)
      .slice(0, 5)
      .map((o) => ({
        id: o.id || o.slug,
        name: o.name,
        badge: o.badge || 'Collection',
        imageUrl: o.imageUrl || '/images/hero-celebration-gifts.jpg',
        type: 'occasion' as const,
      }));
    return activeOccs;
  }, [occasions]);

  const approvedReviews = useMemo(
    () => reviews.filter((r) => r.isApproved !== false).slice(0, 3),
    [reviews]
  );

  const orderedSections = useMemo(
    () => mergeHomepageSections(storeSettings.homepageSections),
    [storeSettings.homepageSections]
  );

  const secondaryPromos = useMemo(() => {
    const list =
      storeSettings.secondaryPromos && storeSettings.secondaryPromos.length > 0
        ? storeSettings.secondaryPromos
        : DEFAULT_SECONDARY_PROMOS;
    return list.filter((c) => c.isActive !== false).slice(0, 2);
  }, [storeSettings.secondaryPromos]);

  const promo = storeSettings.promoBanner;
  const sponsored = storeSettings.sponsoredAd;
  const cleanPhone = (storeSettings.whatsappNumber || '923001234567').replace(/[^0-9]/g, '');

  const navigateFromLink = (link?: string, fallback = 'shop') => {
    if (!link) {
      setCurrentView(fallback);
      return;
    }
    if (link.startsWith('http://') || link.startsWith('https://')) {
      window.open(link, '_blank', 'noopener,noreferrer');
      return;
    }
    const clean = link.replace(/^\//, '') || fallback;
    setCurrentView(clean === 'track-order' ? 'contact' : clean);
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newsletterEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      showToast('Please enter a valid email address.', 'warning');
      return;
    }
    setSubmittingNewsletter(true);
    try {
      await subscribeNewsletter(trimmed, 'homepage');
      setNewsletterJoined(true);
      setNewsletterEmail('');
      showToast('Welcome to the MINAL KHAN Circle!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not subscribe right now. Please try again.', 'error');
    } finally {
      setSubmittingNewsletter(false);
    }
  };

  const [inlineAdStatus, setInlineAdStatus] = useState<AdUnitStatus>('idle');
  const adDeviceClass = getAdDeviceVisibilityClass(sponsored);
  const inlineAdSenseActive =
    canActivateAdSenseInline(sponsored) && adDeviceClass !== 'hidden';
  const showInlinePartner =
    Boolean(sponsored?.enabled) &&
    sponsored?.mode !== 'adsense' &&
    sponsored?.mode !== 'custom' &&
    Boolean(sponsored?.title?.trim()) &&
    adDeviceClass !== 'hidden' &&
    (sponsored?.placement === 'lower-home' ||
      sponsored?.placement === 'both' ||
      sponsored?.placement === 'mid-home');

  const renderProductShelf = (
    keyId: string,
    sec: (typeof orderedSections)[number],
    items: Product[],
    defaults: { badge: string; title: string; cta: string; bgClass: string; showIcon?: boolean }
  ) => {
    if (!loading && items.length === 0) return null;
    return (
      <section key={keyId} className={`py-16 sm:py-22 ${defaults.bgClass} border-t border-[#D89682]/15`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <SectionReveal
            enabled={animEnabled}
            className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#D89682]/20"
          >
            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D89682]">
                {defaults.showIcon && <TrendingUp className="w-3.5 h-3.5" />}
                <span>{sec.badge || defaults.badge}</span>
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#faf7f2] tracking-wide">
                {sec.title || defaults.title}
              </h2>
              {sec.subtitle && (
                <p className="text-xs sm:text-sm text-[#e8dfd0]/65 max-w-xl font-light">
                  {sec.subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => navigateFromLink(sec.ctaLink, 'shop')}
              className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F5C7B8] hover:text-[#faf7f2] transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
            >
              <span>{sec.ctaText || defaults.cta}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </SectionReveal>

          {loading && products.length === 0 ? (
            <ProductSkeletonGrid count={4} variant="dark" />
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {items.map((prod, idx) => (
                <SectionReveal key={`${keyId}-${prod.id}`} enabled={animEnabled} delay={Math.min(idx * 0.04, 0.2)}>
                  <ProductCard
                    product={prod}
                    variant="dark"
                    onSelectProduct={onSelectProduct}
                    onInstantWhatsApp={onInstantWhatsApp}
                  />
                </SectionReveal>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  };

  const renderSection = (sec: (typeof orderedSections)[number]) => {
    if (sec.isEnabled === false) return null;

    switch (sec.id) {
      case 'hero':
        return <HeroSlider key="hero" onNavigate={setCurrentView} />;

      case 'trust':
        return <TrustMarquee key="trust" />;

      case 'categories':
        return (
          <section key="categories" className="py-16 sm:py-22 bg-[#0A0A0A]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <SectionReveal
                enabled={animEnabled}
                className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#D89682]/20"
              >
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D89682]">
                    {sec.badge || 'All Departments'}
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#faf7f2] tracking-wide">
                    {sec.title || 'Shop by Category'}
                  </h2>
                  {sec.subtitle && (
                    <p className="text-xs sm:text-sm text-[#e8dfd0]/65 max-w-xl font-light">
                      {sec.subtitle}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentView('categories')}
                  className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F5C7B8] hover:text-[#faf7f2] transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
                >
                  <span>View All Departments</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </SectionReveal>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
                {sortedActiveCategories.slice(0, 10).map((cat, idx) => {
                  const count = categoryCounts.get(cat.name.toLowerCase()) || 0;
                  return (
                    <SectionReveal
                      key={cat.id || cat.slug}
                      enabled={animEnabled}
                      delay={Math.min(idx * 0.04, 0.24)}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectCategoryFilter(cat.name)}
                        className="group w-full relative aspect-[4/5] overflow-hidden bg-[#141110] border border-[#D89682]/20 hover:border-[#D89682]/70 transform-gpu transition-[border-color,transform] duration-150 active:scale-[0.985] touch-manipulation text-left cursor-pointer"
                      >
                        <SmartImage
                          src={cat.imageUrl || '/images/hero-luxury-atelier.jpg'}
                          alt={cat.name}
                          priority={idx < 5}
                          shimmerVariant="dark"
                          className="w-full h-full object-cover transform-gpu transition-transform duration-300 ease-out group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/95 via-[#0A0A0A]/35 to-transparent pointer-events-none" />
                        <BannerLogoMark compact positionOverride="top-left" />
                        {cat.isFeatured && (
                          <span className="absolute top-2.5 right-2.5 z-20 px-2 py-0.5 bg-gradient-to-r from-[#9E5B49] to-[#D89682] text-[#0A0A0A] text-[9px] font-bold uppercase tracking-[0.14em] rounded-full">
                            Featured
                          </span>
                        )}
                        <div className="absolute bottom-4 left-4 right-4 space-y-1">
                          <h3 className="font-display text-sm sm:text-base font-semibold text-[#faf7f2] group-hover:text-[#F5C7B8] transition-colors tracking-wide">
                            {cat.name}
                          </h3>
                          <p className="text-[10px] text-[#e8dfd0]/65 truncate tracking-wide tabular-nums">
                            {count} {count === 1 ? 'Product' : 'Products'}
                            {cat.subcategories && cat.subcategories.length > 0
                              ? ` · ${cat.subcategories[0]}`
                              : ''}
                          </p>
                        </div>
                      </button>
                    </SectionReveal>
                  );
                })}
              </div>
            </div>
          </section>
        );

      case 'featured':
        return (
          <section
            key="featured"
            className="py-16 sm:py-22 bg-[#0D0B0B] border-t border-[#D89682]/15"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <SectionReveal
                enabled={animEnabled}
                className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#D89682]/20"
              >
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D89682]">
                    {sec.badge || 'Signature Picks'}
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#faf7f2] tracking-wide">
                    {sec.title || 'Featured Products'}
                  </h2>
                  {sec.subtitle && (
                    <p className="text-xs sm:text-sm text-[#e8dfd0]/65 max-w-xl font-light">
                      {sec.subtitle}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentView('shop')}
                  className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F5C7B8] hover:text-[#faf7f2] transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
                >
                  <span>Shop All Products</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </SectionReveal>

              {loading && products.length === 0 ? (
                <ProductSkeletonGrid count={4} variant="dark" />
              ) : featuredProducts.length === 0 ? (
                <div className="border border-[#D89682]/25 bg-[#121010] p-14 text-center space-y-3">
                  <Gift className="w-10 h-10 text-[#D89682] mx-auto" />
                  <h3 className="font-display text-lg font-semibold text-[#faf7f2]">
                    Our New Collection Is Arriving Soon
                  </h3>
                  <p className="text-xs text-[#e8dfd0]/60 max-w-md mx-auto">
                    Products added in the Admin Panel appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                  {featuredProducts.map((prod, idx) => (
                    <SectionReveal
                      key={prod.id}
                      enabled={animEnabled}
                      delay={Math.min(idx * 0.04, 0.2)}
                    >
                      <ProductCard
                        product={prod}
                        variant="dark"
                        priority={idx < 4}
                        onSelectProduct={onSelectProduct}
                        onInstantWhatsApp={onInstantWhatsApp}
                      />
                    </SectionReveal>
                  ))}
                </div>
              )}
            </div>
          </section>
        );

      case 'promo_dual':
        if (secondaryPromos.length === 0) return null;
        return (
          <section key="promo_dual" className="py-12 sm:py-16 bg-[#0A0A0A] border-t border-[#D89682]/15">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                {secondaryPromos.map((card, idx) => (
                  <SectionReveal key={card.id} enabled={animEnabled} delay={idx * 0.06}>
                    <div className="group relative min-h-[260px] sm:min-h-[300px] overflow-hidden border border-[#D89682]/25 hover:border-[#D89682]/65 transition-colors bg-[#141110] flex items-end">
                      <BannerLogoMark sizeOverride="sm" />
                      <SmartImage
                        src={card.imageUrl || '/images/hero-custom-giftbox.jpg'}
                        alt={card.title}
                        shimmerVariant="dark"
                        containerClassName="absolute inset-0"
                        className="w-full h-full object-cover opacity-55 transform-gpu transition-transform duration-300 ease-out group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/96 via-[#0A0A0A]/65 to-[#0A0A0A]/25 pointer-events-none" />
                      <div className="relative z-10 p-6 sm:p-8 space-y-3 max-w-md">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#D89682]">
                          {card.eyebrow}
                        </p>
                        <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#faf7f2] leading-snug">
                          {card.title}
                        </h3>
                        <p className="text-xs text-[#e8dfd0]/75 leading-relaxed font-light">
                          {card.subtitle}
                        </p>
                        <button
                          type="button"
                          onClick={() => navigateFromLink(card.ctaLink)}
                          className="inline-flex items-center gap-2 pt-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#F5C7B8] hover:text-[#faf7f2] cursor-pointer"
                        >
                          <span>{card.ctaText || 'Explore Now'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </SectionReveal>
                ))}
              </div>
            </div>
          </section>
        );

      case 'new_arrivals':
        return renderProductShelf('new_arrivals', sec, newArrivals, {
          badge: 'Just Landed',
          title: 'New Arrivals',
          cta: 'View All New',
          bgClass: 'bg-[#0D0B0B]',
        });

      case 'promo_banner':
        if (!promo?.enabled) return null;
        return (
          <section
            key="promo_banner"
            className="relative bg-glossy-obsidian text-[#faf7f2] overflow-hidden border-y border-[#D89682]/30"
          >
            <BannerLogoMark sizeOverride="md" positionOverride="top-left" />
            {promo.imageUrl && (
              <div className="absolute inset-0">
                <SmartImage
                  src={promo.imageUrl}
                  alt={promo.headline}
                  shimmerVariant="dark"
                  className="w-full h-full object-cover opacity-35"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A] via-[#0A0A0A]/85 to-[#0A0A0A]/55 pointer-events-none" />
              </div>
            )}
            <SectionReveal
              enabled={animEnabled}
              className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20"
            >
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
                <div className="space-y-3 max-w-2xl">
                  <div className="flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D89682]">
                    <Tag className="w-3.5 h-3.5" />
                    <span>{promo.eyebrow}</span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#faf7f2] leading-tight">
                    {promo.headline}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#e8dfd0]/75 leading-relaxed font-light">
                    {promo.subtext}
                  </p>
                  {promo.highlightCode && (
                    <p className="text-xs text-[#F5C7B8] font-medium pt-1">
                      Complimentary code{' '}
                      <strong className="tracking-[0.2em] font-mono border-b border-[#D89682]/50 pb-0.5">
                        {promo.highlightCode}
                      </strong>
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => navigateFromLink(promo.ctaLink)}
                  className={`${
                    goldShimmer ? 'btn-gold-shimmer' : 'bg-[#D89682] text-[#0A0A0A]'
                  } px-9 py-3.5 text-[12px] font-bold uppercase tracking-[0.18em] inline-flex items-center gap-2.5 shrink-0 cursor-pointer whitespace-nowrap`}
                >
                  <span>{promo.ctaText || 'Explore Offer'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </SectionReveal>
          </section>
        );

      case 'best_sellers':
        if (!loading && bestSellers.length === 0) return null;
        return (
          <section key="best_sellers" className="py-16 sm:py-22 bg-[#0A0A0A]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <SectionReveal
                enabled={animEnabled}
                className="text-center max-w-2xl mx-auto space-y-2.5"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D89682]">
                  {sec.badge || 'Most Loved'}
                </p>
                <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#faf7f2] tracking-wide">
                  {sec.title || 'Best Sellers'}
                </h2>
                <div className="mk-gold-rule w-24 mx-auto" />
                {sec.subtitle && (
                  <p className="text-xs sm:text-sm text-[#e8dfd0]/65 font-light">{sec.subtitle}</p>
                )}
              </SectionReveal>

              {loading && products.length === 0 ? (
                <ProductSkeletonGrid count={4} variant="dark" />
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
                  {bestSellers.map((prod, idx) => (
                    <SectionReveal key={prod.id} enabled={animEnabled} delay={idx * 0.05}>
                      <ProductCard
                        product={prod}
                        variant="dark"
                        onSelectProduct={onSelectProduct}
                        onInstantWhatsApp={onInstantWhatsApp}
                      />
                    </SectionReveal>
                  ))}
                </div>
              )}
            </div>
          </section>
        );

      case 'trending':
        return renderProductShelf('trending', sec, trendingProducts, {
          badge: 'In Demand',
          title: 'Trending Now',
          cta: 'Explore All',
          bgClass: 'bg-[#0D0B0B]',
          showIcon: true,
        });

      case 'box_builder':
        return (
          <section
            key="box_builder"
            className="relative bg-glossy-obsidian text-[#faf7f2] overflow-hidden border-y border-[#D89682]/20"
          >
            <BannerLogoMark sizeOverride="md" positionOverride="top-left" />
            <div className="absolute inset-0">
              <SmartImage
                src={sec.backgroundImageUrl || '/images/banner-bespoke-builder.jpg'}
                alt="Build your bespoke box"
                shimmerVariant="dark"
                className="w-full h-full object-cover opacity-50"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A]/96 via-[#0A0A0A]/80 to-[#0A0A0A]/35 pointer-events-none" />
            </div>

            <SectionReveal
              enabled={animEnabled}
              className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-26"
            >
              <div className="max-w-xl space-y-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D89682]">
                  {sec.badge || 'Bespoke Atelier'}
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#faf7f2] leading-tight">
                  {sec.title || 'Build Your Own Box'}
                </h2>
                <p className="text-sm text-[#e8dfd0]/80 leading-relaxed font-light">
                  {sec.subtitle ||
                    'Select matte black or ivory keepsake packaging, curate signature items inside, choose satin ribbon styling, and include a personal note card.'}
                </p>
                <div className="pt-3">
                  <button
                    type="button"
                    onClick={() => setCurrentView('box-builder')}
                    className={`${
                      goldShimmer ? 'btn-gold-shimmer' : 'bg-[#D89682] text-[#0A0A0A]'
                    } px-9 py-3.5 text-[12px] font-bold uppercase tracking-[0.18em] inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap`}
                  >
                    <Gift className="w-4 h-4" />
                    <span>{sec.ctaText || 'Start Building Your Box'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </SectionReveal>
          </section>
        );

      case 'sale':
        if (saleProducts.length === 0) return null;
        return (
          <section
            key="sale"
            className="py-16 sm:py-22 bg-[#0A0A0A] border-b border-[#D89682]/20"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <SectionReveal
                enabled={animEnabled}
                className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#D89682]/20"
              >
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D89682]">
                    {sec.badge || 'Limited Privileges'}
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#faf7f2]">
                    {sec.title || 'Special Offers & Discounts'}
                  </h2>
                  {sec.subtitle && (
                    <p className="text-xs sm:text-sm text-[#e8dfd0]/65 font-light">{sec.subtitle}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentView('shop')}
                  className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F5C7B8] hover:text-[#faf7f2] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>View Sale</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </SectionReveal>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
                {saleProducts.map((prod) => (
                  <ProductCard
                    key={prod.id}
                    product={prod}
                    variant="dark"
                    onSelectProduct={onSelectProduct}
                    onInstantWhatsApp={onInstantWhatsApp}
                  />
                ))}
              </div>
            </div>
          </section>
        );

      case 'recommended':
        return renderProductShelf('recommended', sec, recommendedProducts, {
          badge: 'Curated For You',
          title: 'Recommended Selections',
          cta: 'Browse Catalog',
          bgClass: 'bg-[#0D0B0B]',
        });

      case 'recently_added':
        return renderProductShelf('recently_added', sec, recentlyAddedProducts, {
          badge: 'Latest Catalog',
          title: 'Recently Added',
          cta: 'See All Latest',
          bgClass: 'bg-[#0A0A0A]',
        });

      case 'occasions':
      case 'seasonal_collections':
        if (seasonalCollections.length === 0) return null;
        return (
          <section
            key={sec.id}
            className="py-16 sm:py-22 bg-[#0D0B0B] border-t border-[#D89682]/15"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <SectionReveal
                enabled={animEnabled}
                className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#D89682]/20"
              >
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D89682]">
                    {sec.badge || 'Occasions & Seasons'}
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#faf7f2] tracking-wide">
                    {sec.title || 'Seasonal Collections'}
                  </h2>
                  {sec.subtitle && (
                    <p className="text-xs sm:text-sm text-[#e8dfd0]/65 max-w-xl font-light">
                      {sec.subtitle}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentView('occasions')}
                  className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F5C7B8] hover:text-[#faf7f2] transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
                >
                  <span>All Collections</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </SectionReveal>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
                {seasonalCollections.map((col, idx) => (
                  <SectionReveal key={col.id} enabled={animEnabled} delay={idx * 0.05}>
                    <button
                      type="button"
                      onClick={() => onSelectOccasionFilter(col.name)}
                      className="group w-full relative aspect-[3/4] overflow-hidden bg-[#141110] border border-[#D89682]/20 hover:border-[#D89682]/70 transform-gpu transition-[border-color,transform] duration-150 active:scale-[0.985] touch-manipulation text-left cursor-pointer"
                    >
                      <SmartImage
                        src={col.imageUrl}
                        alt={col.name}
                        shimmerVariant="dark"
                        className="w-full h-full object-cover transform-gpu transition-transform duration-300 ease-out group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/95 via-[#0A0A0A]/35 to-transparent pointer-events-none" />
                      <BannerLogoMark compact positionOverride="top-left" />
                      <div className="absolute bottom-4 left-4 right-4 space-y-1">
                        <span className="text-[10px] uppercase tracking-[0.2em] text-[#D89682] font-medium block">
                          {col.badge}
                        </span>
                        <h3 className="font-display text-base font-semibold text-[#faf7f2] group-hover:text-[#F5C7B8] transition-colors">
                          {col.name}
                        </h3>
                      </div>
                    </button>
                  </SectionReveal>
                ))}
              </div>
            </div>
          </section>
        );

      case 'brand_intro':
        return (
          <section
            key="brand_intro"
            className="py-16 sm:py-22 bg-[#0A0A0A] border-t border-[#D89682]/15"
          >
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
              <SectionReveal
                enabled={animEnabled}
                className="relative bg-glossy-obsidian border border-[#D89682]/30 p-10 sm:p-14 text-center space-y-6 overflow-hidden"
              >
                <div className="flex justify-center pt-1">
                  <BrandLogo variant="light" size="lg" showWordmark showTagline />
                </div>
                <div className="mk-gold-rule w-28 mx-auto" />
                <div className="space-y-3 max-w-2xl mx-auto">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D89682]">
                    {sec.badge || 'The House of MINAL KHAN'}
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#faf7f2]">
                    {sec.title || 'Crafted in Black & Gold'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#e8dfd0]/75 leading-relaxed font-light">
                    {sec.subtitle ||
                      'A modern luxury online store delivering curated products, refined obsidian-and-gold presentation, verified advance payments, and dedicated WhatsApp concierge service across Pakistan.'}
                  </p>
                </div>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => setCurrentView('about')}
                    className="px-7 py-3 border border-[#D89682]/50 text-[#F5C7B8] hover:bg-[#D89682] hover:text-[#0A0A0A] text-[11px] font-bold uppercase tracking-[0.18em] transition-colors cursor-pointer"
                  >
                    Our Story
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentView('shop')}
                    className={`${
                      goldShimmer ? 'btn-gold-shimmer' : 'bg-[#D89682] text-[#0A0A0A]'
                    } px-7 py-3 text-[11px] font-bold uppercase tracking-[0.18em] cursor-pointer`}
                  >
                    Explore Store
                  </button>
                </div>
              </SectionReveal>
            </div>
          </section>
        );

      case 'why_us':
        return (
          <section
            key="why_us"
            className="py-16 sm:py-22 bg-glossy-obsidian text-[#faf7f2] border-y border-[#D89682]/20"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <SectionReveal
                enabled={animEnabled}
                className="text-center max-w-2xl mx-auto space-y-2.5"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D89682]">
                  {sec.badge || 'Our Promise'}
                </p>
                <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#faf7f2]">
                  {sec.title || 'The MINAL KHAN Standard'}
                </h2>
                <div className="mk-gold-rule w-24 mx-auto" />
                {sec.subtitle && (
                  <p className="text-xs sm:text-sm text-[#e8dfd0]/65 font-light">{sec.subtitle}</p>
                )}
              </SectionReveal>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {[
                  {
                    icon: Sparkles,
                    title: 'Hand-Inspected Quality',
                    desc: 'Every item is carefully verified for authenticity and presentation prior to sealing.',
                  },
                  {
                    icon: Gift,
                    title: 'Signature Presentation',
                    desc: 'Obsidian black and champagne gold finishing with optional personalized note cards.',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'Verified Payments',
                    desc: 'Server-verified online gateways and advance bank transfer receipt confirmation.',
                  },
                  {
                    icon: Truck,
                    title: 'Protected Dispatch',
                    desc: 'Safely delivered across 100+ cities in Pakistan with discreet outer packaging.',
                  },
                ].map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <SectionReveal key={item.title} enabled={animEnabled} delay={idx * 0.05}>
                      <div className="h-full p-7 bg-[#121010] border border-[#D89682]/20 space-y-3.5">
                        <Icon className="w-5 h-5 text-[#D89682]" />
                        <h3 className="font-display text-base font-semibold text-[#faf7f2]">
                          {item.title}
                        </h3>
                        <p className="text-xs text-[#e8dfd0]/65 leading-relaxed font-light">
                          {item.desc}
                        </p>
                      </div>
                    </SectionReveal>
                  );
                })}
              </div>
            </div>
          </section>
        );

      case 'sponsored': {
        if (!sponsored) return null;

        if (inlineAdSenseActive) {
          const autoHide = sponsored.autoHideUnfilled !== false;
          if (autoHide && (inlineAdStatus === 'unfilled' || inlineAdStatus === 'blocked')) {
            return null;
          }
          const slotId = getInlineAdSenseSlotId(sponsored);
          const revealed = inlineAdStatus === 'filled';
          return (
            <section
              key="sponsored"
              aria-hidden={!revealed}
              className={`${adDeviceClass} relative ${
                revealed
                  ? 'py-10 sm:py-12 bg-[#0A0A0A] border-t border-white/[0.06] opacity-100'
                  : 'opacity-0 pointer-events-none h-0 overflow-visible'
              } transition-opacity duration-300`}
            >
              <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <div
                  className={`${
                    revealed ? 'relative' : 'absolute inset-x-4 sm:inset-x-6 -z-10'
                  } bg-[#121010]/95 border border-[#D89682]/20 overflow-hidden`}
                >
                  <div className="relative pt-14 px-3 pb-3 bg-[#0A0A0A]">
                    <AdBrandOverlay label={sponsored.sponsorLabel || 'Sponsored'} />
                    <AdSenseUnit
                      clientId={sponsored.adsenseClientId || ''}
                      slotId={slotId}
                      format={sponsored.adFormat === 'rectangle' ? 'rectangle' : 'horizontal'}
                      requireConsent={sponsored.requireConsent !== false}
                      minHeight={90}
                      onStatusChange={setInlineAdStatus}
                    />
                  </div>
                </div>
              </div>
            </section>
          );
        }

        if (!showInlinePartner) return null;
        return (
          <section key="sponsored" className={`${adDeviceClass} py-12 sm:py-16 bg-[#0A0A0A]`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <SectionReveal enabled={animEnabled}>
                <div className="relative bg-glossy-obsidian border border-[#D89682]/40 grid grid-cols-1 lg:grid-cols-12 items-center overflow-hidden">
                  <AdBrandOverlay label={sponsored.sponsorLabel || 'Sponsored'} />
                  <div className="lg:col-span-7 pt-16 px-7 pb-7 sm:pt-18 sm:px-10 sm:pb-10 space-y-4">
                    <span className="inline-block text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D89682] border-b border-[#D89682]/40 pb-1">
                      {sponsored.sponsorLabel || 'Sponsored'}
                    </span>
                    <h3 className="font-display text-xl sm:text-3xl font-semibold text-[#faf7f2]">
                      {sponsored.title}
                    </h3>
                    {sponsored.subtitle && (
                      <p className="text-xs sm:text-sm text-[#e8dfd0]/70 leading-relaxed max-w-xl font-light">
                        {sponsored.subtitle}
                      </p>
                    )}
                    {sponsored.ctaLink && (
                      <button
                        type="button"
                        onClick={() => navigateFromLink(sponsored.ctaLink)}
                        className="inline-flex items-center gap-2 px-6 py-2.5 border border-[#D89682]/55 text-[#F5C7B8] hover:bg-[#D89682] hover:text-[#0A0A0A] text-[11px] font-bold uppercase tracking-[0.18em] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>{sponsored.ctaText || 'Learn More'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {sponsored.imageUrl && (
                    <div className="lg:col-span-5 h-56 sm:h-64 lg:h-full bg-[#141110]">
                      <SmartImage
                        src={sponsored.imageUrl}
                        alt={sponsored.title}
                        shimmerVariant="dark"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
              </SectionReveal>
            </div>
          </section>
        );
      }

      case 'reviews':
        if (approvedReviews.length === 0) return null;
        return (
          <section key="reviews" className="py-16 sm:py-22 bg-[#0A0A0A]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <SectionReveal
                enabled={animEnabled}
                className="text-center max-w-2xl mx-auto space-y-2.5"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D89682]">
                  {sec.badge || 'Verified Feedback'}
                </p>
                <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#faf7f2]">
                  {sec.title || 'Words of Appreciation'}
                </h2>
                <div className="mk-gold-rule w-24 mx-auto" />
              </SectionReveal>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {approvedReviews.map((rev, idx) => (
                  <SectionReveal key={rev.id} enabled={animEnabled} delay={idx * 0.06}>
                    <div className="h-full p-7 bg-[#121010] border border-[#D89682]/20 flex flex-col justify-between gap-5">
                      <div className="space-y-4">
                        <div className="flex items-center gap-1 text-[#D89682]">
                          {Array.from({ length: Math.min(5, rev.rating || 5) }).map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-current" />
                          ))}
                        </div>
                        <p className="text-xs sm:text-[13px] text-[#e8dfd0]/85 leading-relaxed italic font-light">
                          “{rev.comment}”
                        </p>
                      </div>
                      <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#faf7f2]">{rev.customerName}</span>
                        <span className="text-[#D89682]/80">{rev.city}</span>
                      </div>
                    </div>
                  </SectionReveal>
                ))}
              </div>
            </div>
          </section>
        );

      case 'blogs':
        if (blogs.length === 0) return null;
        return (
          <section
            key="blogs"
            className="py-16 sm:py-22 bg-[#0D0B0B] border-t border-[#D89682]/15"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <SectionReveal
                enabled={animEnabled}
                className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#D89682]/20"
              >
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D89682]">
                    {sec.badge || 'Editorial'}
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#faf7f2]">
                    {sec.title || 'The MINAL KHAN Journal'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentView('blogs')}
                  className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F5C7B8] hover:text-[#faf7f2] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Read Journal</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </SectionReveal>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {blogs.slice(0, 2).map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => setCurrentView('blogs')}
                    className="group bg-[#121010] border border-[#D89682]/20 hover:border-[#D89682]/65 overflow-hidden grid grid-cols-1 sm:grid-cols-12 text-left transform-gpu transition-[border-color,transform] duration-150 active:scale-[0.985] touch-manipulation cursor-pointer"
                  >
                    <div className="sm:col-span-5 h-52 sm:h-full bg-[#141110] overflow-hidden">
                      <SmartImage
                        src={post.imageUrl || '/images/og-minal-khan.jpg'}
                        alt={post.title}
                        shimmerVariant="dark"
                        className="w-full h-full object-cover transform-gpu transition-transform duration-300 ease-out group-hover:scale-105"
                      />
                    </div>
                    <div className="sm:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <span className="text-[10px] uppercase tracking-[0.22em] text-[#D89682] font-medium block">
                          {post.category}
                        </span>
                        <h3 className="font-display text-base sm:text-lg font-semibold text-[#faf7f2] group-hover:text-[#F5C7B8] transition-colors leading-snug">
                          {post.title}
                        </h3>
                        <p className="text-xs text-[#e8dfd0]/65 line-clamp-2 leading-relaxed font-light">
                          {post.excerpt}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-[#e8dfd0]/55">
                        <Clock className="w-3 h-3 text-[#D89682]" />
                        {post.readTime}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>
        );

      case 'newsletter':
        return (
          <section key="newsletter" className="py-16 sm:py-20 bg-[#0A0A0A] border-t border-[#D89682]/20">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
              <SectionReveal
                enabled={animEnabled}
                className="bg-[#121010] border border-[#D89682]/30 p-8 sm:p-11 text-center space-y-5"
              >
                <div className="w-11 h-11 rounded-full bg-[#D89682]/12 border border-[#D89682]/35 flex items-center justify-center mx-auto text-[#D89682]">
                  <Mail className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D89682]">
                    {sec.badge || 'Private List'}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#faf7f2]">
                    {sec.title || 'Join the MINAL KHAN Circle'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#e8dfd0]/70 max-w-lg mx-auto font-light">
                    {sec.subtitle ||
                      'Receive early access to new arrivals, seasonal edits, and exclusive offers.'}
                  </p>
                </div>

                {newsletterJoined ? (
                  <div className="inline-flex items-center gap-2 px-5 py-3 bg-[#D89682]/15 border border-[#D89682]/40 text-[#F5C7B8] text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>You are subscribed to MINAL KHAN updates.</span>
                  </div>
                ) : (
                  <form
                    onSubmit={handleNewsletterSubmit}
                    className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto pt-1"
                  >
                    <input
                      type="email"
                      required
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="Enter your email address"
                      aria-label="Email address for newsletter"
                      className="flex-1 px-4 py-3 bg-[#0A0A0A] border border-[#D89682]/30 focus:border-[#D89682] text-xs text-[#faf7f2] placeholder-[#e8dfd0]/40 outline-none"
                    />
                    <button
                      type="submit"
                      disabled={submittingNewsletter}
                      className={`${
                        goldShimmer ? 'btn-gold-shimmer' : 'bg-[#D89682] text-[#0A0A0A]'
                      } px-6 py-3 text-[11px] font-bold uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50`}
                    >
                      {submittingNewsletter && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Subscribe</span>
                    </button>
                  </form>
                )}
              </SectionReveal>
            </div>
          </section>
        );

      case 'concierge':
        return (
          <section key="concierge" className="py-16 sm:py-22 bg-[#0D0B0B] border-t border-[#D89682]/15">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
              <SectionReveal
                enabled={animEnabled}
                className="bg-[#121010] border border-[#D89682]/30 p-9 sm:p-12 text-center space-y-5"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D89682]">
                  {sec.badge || 'WhatsApp Concierge'}
                </p>
                <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#faf7f2]">
                  {sec.title || 'Order Enquiries & Personal Assistance'}
                </h2>
                <p className="text-xs sm:text-sm text-[#e8dfd0]/70 max-w-lg mx-auto leading-relaxed font-light">
                  {sec.subtitle ||
                    'All customer support and order status updates are handled exclusively through our official WhatsApp concierge.'}
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
                  <a
                    href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                      'Hello MINAL KHAN! I would like to enquire about my order status.'
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${
                      goldShimmer ? 'btn-gold-shimmer' : 'bg-[#D89682] text-[#0A0A0A]'
                    } px-8 py-3.5 text-[12px] font-bold uppercase tracking-[0.18em] inline-flex items-center gap-2 whitespace-nowrap`}
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Enquire on WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setCurrentView('contact')}
                    className="px-8 py-3.5 border border-[#faf7f2]/30 hover:border-[#D89682] text-[#faf7f2] hover:text-[#F5C7B8] text-[12px] font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Contact & Support</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </SectionReveal>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  const hasFeatured = orderedSections.some((sec) => sec.id === 'featured' && sec.isEnabled !== false);

  return (
    <div className="w-full bg-[#0A0A0A]">
      {orderedSections.map((sec) => {
        const node = renderSection(sec);
        if (!node) return null;
        if (sec.id === 'featured') {
          return (
            <React.Fragment key="featured-with-ads">
              {node}
              <PaidAdBoxesSection />
            </React.Fragment>
          );
        }
        return node;
      })}
      {!hasFeatured && <PaidAdBoxesSection />}
    </div>
  );
};
