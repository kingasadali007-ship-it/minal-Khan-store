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
import { SmartImage } from '../components/SmartImage';
import { Product } from '../types';
import { DEFAULT_SECONDARY_PROMOS, mergeHomepageSections } from '../utils/seedData';

interface HomePageProps {
  setCurrentView: (view: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickView?: (product: Product) => void;
  onInstantWhatsApp: (product: Product) => void;
  onSelectCategoryFilter: (categoryName: string) => void;
  onSelectOccasionFilter: (occasionName: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  setCurrentView,
  onSelectProduct,
  onQuickView,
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


  const renderProductShelf = (
    keyId: string,
    sec: (typeof orderedSections)[number],
    items: Product[],
    defaults: { badge: string; title: string; cta: string; bgClass: string; showIcon?: boolean }
  ) => {
    if (!loading && items.length === 0) return null;
    return (
      <section key={keyId} className={`py-16 sm:py-22 ${defaults.bgClass} border-t border-[#FCE4EC]`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <SectionReveal
            enabled={animEnabled}
            className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#FCE4EC]"
          >
            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D94A77]">
                {defaults.showIcon && <TrendingUp className="w-3.5 h-3.5" />}
                <span>{sec.badge || defaults.badge}</span>
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#1F1F1F] tracking-wide">
                {sec.title || defaults.title}
              </h2>
              {sec.subtitle && (
                <p className="text-xs sm:text-sm text-[#4A4A4A] max-w-xl font-normal">
                  {sec.subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => navigateFromLink(sec.ctaLink, 'shop')}
              className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D94A77] hover:text-[#1F1F1F] transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
            >
              <span>{sec.ctaText || defaults.cta}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </SectionReveal>

          {loading && products.length === 0 ? (
            <ProductSkeletonGrid count={4} variant="light" />
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {items.map((prod, idx) => (
                <SectionReveal key={`${keyId}-${prod.id}`} enabled={animEnabled} delay={Math.min(idx * 0.04, 0.2)}>
                  <ProductCard
                    product={prod}
                    variant="light"
                    onSelectProduct={onSelectProduct}
                    onQuickView={onQuickView}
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
          <section key="categories" className="py-16 sm:py-22 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <SectionReveal
                enabled={animEnabled}
                className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#FCE4EC]"
              >
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D94A77]">
                    {sec.badge || 'All Departments'}
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#1F1F1F] tracking-wide">
                    {sec.title || 'Shop by Category'}
                  </h2>
                  {sec.subtitle && (
                    <p className="text-xs sm:text-sm text-[#4A4A4A] max-w-xl font-normal">
                      {sec.subtitle}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentView('categories')}
                  className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D94A77] hover:text-[#1F1F1F] transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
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
                        className="group w-full relative aspect-[4/5] rounded-2xl overflow-hidden bg-[#FFF5F8] border border-[#FCE4EC] hover:border-[#E85D88] shadow-[0_6px_22px_-12px_rgba(232,93,136,0.22)] hover:shadow-[0_14px_30px_-14px_rgba(217,74,119,0.28)] transform-gpu transition-[border-color,box-shadow,transform] duration-150 active:scale-[0.985] touch-manipulation text-left cursor-pointer"
                      >
                        <SmartImage
                          src={cat.imageUrl || '/images/hero-luxury-atelier.jpg'}
                          alt={cat.name}
                          priority={idx < 5}
                          shimmerVariant="light"
                          className="w-full h-full object-cover transform-gpu transition-transform duration-300 ease-out group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#1F1F1F]/78 via-[#1F1F1F]/18 to-transparent pointer-events-none" />
                        <BannerLogoMark compact positionOverride="top-left" />
                        {cat.isFeatured && (
                          <span className="absolute top-2.5 right-2.5 z-20 px-2.5 py-0.5 bg-[#E85D88] text-white text-[9px] font-bold uppercase tracking-[0.14em] rounded-full shadow-xs">
                            Featured
                          </span>
                        )}
                        <div className="absolute bottom-4 left-4 right-4 space-y-1">
                          <h3 className="font-display text-sm sm:text-base font-semibold text-white group-hover:text-[#FCE4EC] transition-colors tracking-wide">
                            {cat.name}
                          </h3>
                          <p className="text-[10px] text-white/85 truncate tracking-wide tabular-nums">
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
            className="py-16 sm:py-22 bg-[#FFF5F8] border-t border-[#FCE4EC]"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <SectionReveal
                enabled={animEnabled}
                className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#FCE4EC]"
              >
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D94A77]">
                    {sec.badge || 'Signature Picks'}
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#1F1F1F] tracking-wide">
                    {sec.title || 'Featured Products'}
                  </h2>
                  {sec.subtitle && (
                    <p className="text-xs sm:text-sm text-[#4A4A4A] max-w-xl font-normal">
                      {sec.subtitle}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentView('shop')}
                  className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D94A77] hover:text-[#1F1F1F] transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
                >
                  <span>Shop All Products</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </SectionReveal>

              {loading && products.length === 0 ? (
                <ProductSkeletonGrid count={4} variant="light" />
              ) : featuredProducts.length === 0 ? (
                <div className="rounded-2xl border border-[#FCE4EC] bg-white p-14 text-center space-y-3">
                  <Gift className="w-10 h-10 text-[#E85D88] mx-auto" />
                  <h3 className="font-display text-lg font-semibold text-[#1F1F1F]">
                    Our New Collection Is Arriving Soon
                  </h3>
                  <p className="text-xs text-[#4A4A4A] max-w-md mx-auto">
                    Our curated collection is being refreshed right now. Please check back shortly or message our concierge on WhatsApp.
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
                        variant="light"
                        priority={idx < 4}
                        onSelectProduct={onSelectProduct}
                        onQuickView={onQuickView}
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
          <section key="promo_dual" className="py-12 sm:py-16 bg-white border-t border-[#FCE4EC]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                {secondaryPromos.map((card, idx) => (
                  <SectionReveal key={card.id} enabled={animEnabled} delay={idx * 0.06}>
                    <div className="group relative min-h-[260px] sm:min-h-[300px] rounded-2xl overflow-hidden border border-[#FCE4EC] hover:border-[#E85D88] shadow-[0_10px_30px_-16px_rgba(232,93,136,0.22)] transition-colors bg-[#FFF5F8] flex items-end">
                      <BannerLogoMark sizeOverride="sm" />
                      <SmartImage
                        src={card.imageUrl || '/images/hero-custom-giftbox.jpg'}
                        alt={card.title}
                        shimmerVariant="light"
                        containerClassName="absolute inset-0"
                        className="w-full h-full object-cover opacity-85 transform-gpu transition-transform duration-300 ease-out group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-white/95 via-[#FFF5F8]/70 to-transparent pointer-events-none" />
                      <div className="relative z-10 p-6 sm:p-8 space-y-2.5 max-w-md">
                        <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#D94A77]">
                          {card.eyebrow}
                        </p>
                        <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#1F1F1F] leading-snug">
                          {card.title}
                        </h3>
                        <p className="text-xs text-[#4A4A4A] leading-relaxed font-normal">
                          {card.subtitle}
                        </p>
                        <button
                          type="button"
                          onClick={() => navigateFromLink(card.ctaLink)}
                          className="inline-flex items-center gap-2 pt-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#D94A77] hover:text-[#1F1F1F] cursor-pointer"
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
          bgClass: 'bg-[#FFF5F8]',
        });

      case 'promo_banner':
        if (!promo?.enabled) return null;
        return (
          <section
            key="promo_banner"
            className="relative bg-blush-luxe text-[#1F1F1F] overflow-hidden border-y border-[#FCE4EC]"
          >
            <BannerLogoMark sizeOverride="md" positionOverride="top-left" />
            {promo.imageUrl && (
              <div className="absolute inset-0">
                <SmartImage
                  src={promo.imageUrl}
                  alt={promo.headline}
                  shimmerVariant="light"
                  className="w-full h-full object-cover opacity-35"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#FFF5F8]/95 via-[#FFF5F8]/84 to-white/60 pointer-events-none" />
              </div>
            )}
            <SectionReveal
              enabled={animEnabled}
              className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20"
            >
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 bg-white/82 backdrop-blur-md border border-[#FCE4EC] rounded-3xl p-7 sm:p-10 shadow-[0_18px_46px_-22px_rgba(217,74,119,0.2)]">
                <div className="space-y-3 max-w-2xl">
                  <div className="flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D94A77]">
                    <Tag className="w-3.5 h-3.5" />
                    <span>{promo.eyebrow}</span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#1F1F1F] leading-tight">
                    {promo.headline}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#4A4A4A] leading-relaxed font-normal">
                    {promo.subtext}
                  </p>
                  {promo.highlightCode && (
                    <p className="text-xs text-[#D94A77] font-medium pt-1">
                      Complimentary code{' '}
                      <strong className="tracking-[0.2em] font-mono bg-[#FCE4EC] px-2.5 py-0.5 rounded-full border border-[#F5B8CC]">
                        {promo.highlightCode}
                      </strong>
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => navigateFromLink(promo.ctaLink)}
                  className={`${
                    goldShimmer ? 'btn-gold-shimmer' : 'bg-[#E85D88] hover:bg-[#D94A77] text-white'
                  } rounded-full px-9 py-3.5 text-[12px] font-bold uppercase tracking-[0.18em] inline-flex items-center gap-2.5 shrink-0 cursor-pointer whitespace-nowrap`}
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
          <section key="best_sellers" className="py-16 sm:py-22 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <SectionReveal
                enabled={animEnabled}
                className="text-center max-w-2xl mx-auto space-y-2.5"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D94A77]">
                  {sec.badge || 'Most Loved'}
                </p>
                <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#1F1F1F] tracking-wide">
                  {sec.title || 'Best Sellers'}
                </h2>
                <div className="mk-gold-rule w-24 mx-auto" />
                {sec.subtitle && (
                  <p className="text-xs sm:text-sm text-[#4A4A4A] font-normal">{sec.subtitle}</p>
                )}
              </SectionReveal>

              {loading && products.length === 0 ? (
                <ProductSkeletonGrid count={4} variant="light" />
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
                  {bestSellers.map((prod, idx) => (
                    <SectionReveal key={prod.id} enabled={animEnabled} delay={idx * 0.05}>
                      <ProductCard
                        product={prod}
                        variant="light"
                        onSelectProduct={onSelectProduct}
                        onQuickView={onQuickView}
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
          bgClass: 'bg-[#FFF5F8]',
          showIcon: true,
        });

      case 'box_builder':
        return (
          <section
            key="box_builder"
            className="relative bg-blush-luxe text-[#1F1F1F] overflow-hidden border-y border-[#FCE4EC]"
          >
            <BannerLogoMark sizeOverride="md" positionOverride="top-left" />
            <div className="absolute inset-0">
              <SmartImage
                src={sec.backgroundImageUrl || '/images/banner-bespoke-builder.jpg'}
                alt="Build your bespoke box"
                shimmerVariant="light"
                className="w-full h-full object-cover opacity-55"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-[#FFF5F8]/78 to-[#FFF5F8]/20 pointer-events-none" />
            </div>

            <SectionReveal
              enabled={animEnabled}
              className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24"
            >
              <div className="max-w-xl space-y-5 bg-white/88 backdrop-blur-md border border-[#FCE4EC] rounded-3xl p-7 sm:p-10 shadow-[0_20px_50px_-24px_rgba(217,74,119,0.22)]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D94A77]">
                  {sec.badge || 'Bespoke Atelier'}
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#1F1F1F] leading-tight">
                  {sec.title || 'Build Your Own Box'}
                </h2>
                <p className="text-sm text-[#4A4A4A] leading-relaxed font-normal">
                  {sec.subtitle ||
                    'Select matte black or ivory keepsake packaging, curate signature items inside, choose satin ribbon styling, and include a personal note card.'}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setCurrentView('box-builder')}
                    className={`${
                      goldShimmer ? 'btn-gold-shimmer' : 'bg-[#E85D88] hover:bg-[#D94A77] text-white'
                    } rounded-full px-9 py-3.5 text-[12px] font-bold uppercase tracking-[0.18em] inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap`}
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
            className="py-16 sm:py-22 bg-white border-b border-[#FCE4EC]"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <SectionReveal
                enabled={animEnabled}
                className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#FCE4EC]"
              >
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D94A77]">
                    {sec.badge || 'Limited Privileges'}
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#1F1F1F]">
                    {sec.title || 'Special Offers & Discounts'}
                  </h2>
                  {sec.subtitle && (
                    <p className="text-xs sm:text-sm text-[#4A4A4A] font-normal">{sec.subtitle}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentView('shop')}
                  className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D94A77] hover:text-[#1F1F1F] transition-colors cursor-pointer whitespace-nowrap"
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
                    variant="light"
                    onSelectProduct={onSelectProduct}
                    onQuickView={onQuickView}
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
          bgClass: 'bg-[#FFF5F8]',
        });

      case 'recently_added':
        return renderProductShelf('recently_added', sec, recentlyAddedProducts, {
          badge: 'Latest Catalog',
          title: 'Recently Added',
          cta: 'See All Latest',
          bgClass: 'bg-white',
        });

      case 'occasions':
      case 'seasonal_collections':
        if (seasonalCollections.length === 0) return null;
        return (
          <section
            key={sec.id}
            className="py-16 sm:py-22 bg-[#FFF5F8] border-t border-[#FCE4EC]"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <SectionReveal
                enabled={animEnabled}
                className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#FCE4EC]"
              >
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D94A77]">
                    {sec.badge || 'Occasions & Seasons'}
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#1F1F1F] tracking-wide">
                    {sec.title || 'Seasonal Collections'}
                  </h2>
                  {sec.subtitle && (
                    <p className="text-xs sm:text-sm text-[#4A4A4A] max-w-xl font-normal">
                      {sec.subtitle}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentView('occasions')}
                  className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D94A77] hover:text-[#1F1F1F] transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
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
                      className="group w-full relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#FFF5F8] border border-[#FCE4EC] hover:border-[#E85D88] shadow-[0_6px_22px_-12px_rgba(232,93,136,0.22)] hover:shadow-[0_14px_30px_-14px_rgba(217,74,119,0.28)] transform-gpu transition-[border-color,box-shadow,transform] duration-150 active:scale-[0.985] touch-manipulation text-left cursor-pointer"
                    >
                      <SmartImage
                        src={col.imageUrl}
                        alt={col.name}
                        shimmerVariant="light"
                        className="w-full h-full object-cover transform-gpu transition-transform duration-300 ease-out group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1F1F1F]/78 via-[#1F1F1F]/18 to-transparent pointer-events-none" />
                      <BannerLogoMark compact positionOverride="top-left" />
                      <div className="absolute bottom-4 left-4 right-4 space-y-1">
                        <span className="text-[10px] uppercase tracking-[0.2em] text-[#FCE4EC] font-medium block">
                          {col.badge}
                        </span>
                        <h3 className="font-display text-base font-semibold text-white group-hover:text-[#FCE4EC] transition-colors">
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
            className="py-16 sm:py-22 bg-white border-t border-[#FCE4EC]"
          >
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
              <SectionReveal
                enabled={animEnabled}
                className="relative rounded-3xl bg-[#FFF5F8] border border-[#FCE4EC] p-10 sm:p-14 text-center space-y-6 overflow-hidden shadow-[0_12px_36px_-22px_rgba(232,93,136,0.22)]"
              >
                <div className="flex justify-center pt-1">
                  <BrandLogo variant="dark" size="lg" showWordmark showTagline />
                </div>
                <div className="mk-gold-rule w-28 mx-auto" />
                <div className="space-y-3 max-w-2xl mx-auto">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D94A77]">
                    {sec.badge || 'The House of MINAL KHAN'}
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#1F1F1F]">
                    {sec.title || 'Luxury Gifting, Delivered Nationwide'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#4A4A4A] leading-relaxed font-normal">
                    {sec.subtitle ||
                      'A modern luxury online store delivering curated products, refined rose-gold presentation, Cash on Delivery, and dedicated WhatsApp concierge service across Pakistan.'}
                  </p>
                </div>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => setCurrentView('about')}
                    className="px-7 py-3 rounded-full border border-[#E85D88] text-[#D94A77] bg-white hover:bg-[#FCE4EC] text-[11px] font-bold uppercase tracking-[0.18em] transition-colors cursor-pointer"
                  >
                    Our Story
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentView('shop')}
                    className={`${
                      goldShimmer ? 'btn-gold-shimmer' : 'bg-[#E85D88] hover:bg-[#D94A77] text-white'
                    } px-7 py-3 rounded-full text-[11px] font-bold uppercase tracking-[0.18em] cursor-pointer`}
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
            className="py-16 sm:py-22 bg-[#FFF5F8] text-[#1F1F1F] border-y border-[#FCE4EC]"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <SectionReveal
                enabled={animEnabled}
                className="text-center max-w-2xl mx-auto space-y-2.5"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D94A77]">
                  {sec.badge || 'Our Promise'}
                </p>
                <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#1F1F1F]">
                  {sec.title || 'The MINAL KHAN Standard'}
                </h2>
                <div className="mk-gold-rule w-24 mx-auto" />
                {sec.subtitle && (
                  <p className="text-xs sm:text-sm text-[#4A4A4A] font-normal">{sec.subtitle}</p>
                )}
              </SectionReveal>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {[
                  {
                    icon: ShieldCheck,
                    title: '100% Original Products',
                    desc: 'Every gift, fragrance, and accessory is carefully hand-inspected for authenticity before sealing.',
                  },
                  {
                    icon: Gift,
                    title: 'Luxury Gift Wrapping',
                    desc: 'Signature obsidian black and rose-gold finishing with satin ribbons and complimentary note cards.',
                  },
                  {
                    icon: Truck,
                    title: 'Cash on Delivery Across Pakistan',
                    desc: 'COD and instant online transfer delivery to 100+ cities nationwide with protective packaging.',
                  },
                  {
                    icon: MessageCircle,
                    title: '24/7 WhatsApp Support',
                    desc: 'Direct personal concierge for custom gift orders, instant checkout help, and order tracking.',
                  },
                ].map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <SectionReveal key={item.title} enabled={animEnabled} delay={idx * 0.05}>
                      <div className="h-full p-7 rounded-2xl bg-white border border-[#FCE4EC] hover:border-[#E85D88] shadow-[0_6px_22px_-12px_rgba(232,93,136,0.18)] transition-colors space-y-3.5">
                        <div className="w-10 h-10 rounded-xl bg-[#FCE4EC] border border-[#F5B8CC]/60 flex items-center justify-center">
                          <Icon className="w-5 h-5 text-[#D94A77]" />
                        </div>
                        <h3 className="font-display text-base font-semibold text-[#1F1F1F]">
                          {item.title}
                        </h3>
                        <p className="text-xs text-[#4A4A4A] leading-relaxed font-normal">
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

      case 'sponsored':
        return null;

      case 'reviews':
        if (approvedReviews.length === 0) return null;
        return (
          <section key="reviews" className="py-16 sm:py-22 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <SectionReveal
                enabled={animEnabled}
                className="text-center max-w-2xl mx-auto space-y-2.5"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D94A77]">
                  {sec.badge || 'Verified Feedback'}
                </p>
                <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#1F1F1F]">
                  {sec.title || 'Words of Appreciation'}
                </h2>
                <div className="mk-gold-rule w-24 mx-auto" />
              </SectionReveal>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {approvedReviews.map((rev, idx) => (
                  <SectionReveal key={rev.id} enabled={animEnabled} delay={idx * 0.06}>
                    <div className="h-full p-7 rounded-2xl bg-[#FFF5F8] border border-[#FCE4EC] flex flex-col justify-between gap-5">
                      <div className="space-y-4">
                        <div className="flex items-center gap-1 text-[#E85D88]">
                          {Array.from({ length: Math.min(5, rev.rating || 5) }).map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-current" />
                          ))}
                        </div>
                        <p className="text-xs sm:text-[13px] text-[#4A4A4A] leading-relaxed italic font-normal">
                          “{rev.comment}”
                        </p>
                      </div>
                      <div className="pt-4 border-t border-[#FCE4EC] flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#1F1F1F]">{rev.customerName}</span>
                        <span className="text-[#D94A77] font-medium">{rev.city}</span>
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
            className="py-16 sm:py-22 bg-[#FFF5F8] border-t border-[#FCE4EC]"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <SectionReveal
                enabled={animEnabled}
                className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#FCE4EC]"
              >
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D94A77]">
                    {sec.badge || 'Editorial'}
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#1F1F1F]">
                    {sec.title || 'The MINAL KHAN Journal'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentView('blogs')}
                  className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D94A77] hover:text-[#1F1F1F] transition-colors cursor-pointer whitespace-nowrap"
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
                    className="group bg-white rounded-2xl border border-[#FCE4EC] hover:border-[#E85D88] shadow-[0_6px_22px_-12px_rgba(232,93,136,0.18)] hover:shadow-md overflow-hidden grid grid-cols-1 sm:grid-cols-12 text-left transform-gpu transition-[border-color,box-shadow,transform] duration-150 active:scale-[0.985] touch-manipulation cursor-pointer"
                  >
                    <div className="sm:col-span-5 h-52 sm:h-full bg-[#FFF5F8] overflow-hidden">
                      <SmartImage
                        src={post.imageUrl || '/images/og-minal-khan.jpg'}
                        alt={post.title}
                        shimmerVariant="light"
                        className="w-full h-full object-cover transform-gpu transition-transform duration-300 ease-out group-hover:scale-105"
                      />
                    </div>
                    <div className="sm:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <span className="text-[10px] uppercase tracking-[0.22em] text-[#D94A77] font-semibold block">
                          {post.category}
                        </span>
                        <h3 className="font-display text-base sm:text-lg font-semibold text-[#1F1F1F] group-hover:text-[#D94A77] transition-colors leading-snug">
                          {post.title}
                        </h3>
                        <p className="text-xs text-[#4A4A4A] line-clamp-2 leading-relaxed font-normal">
                          {post.excerpt}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-[#4A4A4A]">
                        <Clock className="w-3 h-3 text-[#D94A77]" />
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
          <section key="newsletter" className="py-16 sm:py-20 bg-white border-t border-[#FCE4EC]">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
              <SectionReveal
                enabled={animEnabled}
                className="rounded-3xl bg-[#FFF5F8] border border-[#FCE4EC] p-8 sm:p-11 text-center space-y-5"
              >
                <div className="w-11 h-11 rounded-full bg-white border border-[#FCE4EC] flex items-center justify-center mx-auto text-[#D94A77]">
                  <Mail className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D94A77]">
                    {sec.badge || 'Private List'}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1F1F]">
                    {sec.title || 'Join the MINAL KHAN Circle'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#4A4A4A] max-w-lg mx-auto font-normal">
                    {sec.subtitle ||
                      'Receive early access to new arrivals, seasonal edits, and exclusive offers.'}
                  </p>
                </div>

                {newsletterJoined ? (
                  <div className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white border border-[#E85D88] text-[#D94A77] text-xs font-semibold">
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
                      className="flex-1 px-4 py-3 rounded-full bg-white border border-[#FCE4EC] focus:border-[#E85D88] text-xs text-[#1F1F1F] placeholder-[#6B6164] outline-none"
                    />
                    <button
                      type="submit"
                      disabled={submittingNewsletter}
                      className={`${
                        goldShimmer ? 'btn-gold-shimmer' : 'bg-[#E85D88] hover:bg-[#D94A77] text-white'
                      } px-6 py-3 rounded-full text-[11px] font-bold uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50`}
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
          <section key="concierge" className="py-16 sm:py-22 bg-[#FFF5F8] border-t border-[#FCE4EC]">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
              <SectionReveal
                enabled={animEnabled}
                className="rounded-3xl bg-white border border-[#FCE4EC] p-9 sm:p-12 text-center space-y-5 shadow-[0_12px_36px_-22px_rgba(232,93,136,0.2)]"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D94A77]">
                  {sec.badge || 'WhatsApp Concierge'}
                </p>
                <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#1F1F1F]">
                  {sec.title || 'Order Enquiries & Personal Assistance'}
                </h2>
                <p className="text-xs sm:text-sm text-[#4A4A4A] max-w-lg mx-auto leading-relaxed font-normal">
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
                    className="px-8 py-3.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[12px] font-bold uppercase tracking-[0.18em] inline-flex items-center gap-2 whitespace-nowrap transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Enquire on WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setCurrentView('contact')}
                    className="px-8 py-3.5 rounded-full border border-[#FCE4EC] hover:border-[#E85D88] hover:bg-[#FFF5F8] text-[#1F1F1F] hover:text-[#D94A77] text-[12px] font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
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

  return (
    <div className="w-full bg-white">
      {orderedSections.map((sec) => renderSection(sec))}
    </div>
  );
};
