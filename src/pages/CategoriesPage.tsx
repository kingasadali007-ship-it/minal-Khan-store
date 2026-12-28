import React, { useState, useMemo } from 'react';
import { ArrowRight, Gift, SlidersHorizontal } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SectionReveal } from '../components/MotionPrimitives';
import { BannerLogoMark } from '../components/BannerLogoMark';
import { SmartImage } from '../components/SmartImage';

interface CategoriesPageProps {
  onSelectCategory: (categoryName: string, subcategoryName?: string) => void;
}

export const CategoriesPage: React.FC<CategoriesPageProps> = ({ onSelectCategory }) => {
  const { categories, products, storeSettings } = useStore();
  const animEnabled = storeSettings.animationSettings?.enabled !== false;
  const [sortBy, setSortBy] = useState<'order' | 'name' | 'count'>('order');

  const productCountByCat = useMemo(() => {
    const map = new Map<string, number>();
    products
      .filter((p) => p.isActive !== false)
      .forEach((p) => {
        const k = p.category.toLowerCase();
        map.set(k, (map.get(k) || 0) + 1);
      });
    return map;
  }, [products]);

  const activeCategories = useMemo(() => {
    const list = categories.filter((c) => c.isActive !== false);
    const sorted = [...list].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'count') {
        const ca = productCountByCat.get(a.name.toLowerCase()) || 0;
        const cb = productCountByCat.get(b.name.toLowerCase()) || 0;
        return cb - ca || a.name.localeCompare(b.name);
      }
      return (a.order ?? 0) - (b.order ?? 0);
    });
    return sorted;
  }, [categories, sortBy, productCountByCat]);

  const featuredCategories = useMemo(
    () => activeCategories.filter((c) => c.isFeatured),
    [activeCategories]
  );

  return (
    <div className="bg-[#0A0A0A] text-[#faf7f2] min-h-screen">
      {/* Banner */}
      <div className="relative bg-glossy-obsidian text-[#faf7f2] border-b border-[#D89682]/25 py-14 sm:py-18 overflow-hidden">
        <BannerLogoMark sizeOverride="sm" />
        <div className="relative z-10 max-w-3xl mx-auto px-4 text-center space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D89682]">
            All Store Departments
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold">Shop by Category</h1>
          <div className="mk-gold-rule w-20 mx-auto" />
          <p className="text-xs sm:text-sm text-[#e8dfd0]/70 leading-relaxed font-light">
            Browse every curated department managed inside MINAL KHAN, complete with subcategories and live product counts.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        {/* Featured Spotlight Strip */}
        {featuredCategories.length > 0 && (
          <section className="space-y-6">
            <div className="pb-4 border-b border-[#D89682]/20">
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#D89682]">
                Spotlight
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#faf7f2] mt-1">
                Featured Departments
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {featuredCategories.map((cat, idx) => {
                const count = productCountByCat.get(cat.name.toLowerCase()) || 0;
                return (
                  <button
                    key={`feat-${cat.id || cat.slug}`}
                    type="button"
                    onClick={() => onSelectCategory(cat.name)}
                    className="group relative h-56 overflow-hidden border border-[#D89682]/40 hover:border-[#D89682] bg-[#141110] text-left transform-gpu transition-[border-color,transform] duration-150 active:scale-[0.985] touch-manipulation cursor-pointer"
                  >
                    <SmartImage
                      src={cat.imageUrl || '/images/hero-luxury-atelier.jpg'}
                      alt={cat.name}
                      priority={idx < 3}
                      shimmerVariant="dark"
                      containerClassName="relative w-full h-full"
                      className="w-full h-full object-cover opacity-70 transform-gpu transition-transform duration-300 ease-out group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/95 via-[#0A0A0A]/45 to-transparent pointer-events-none" />
                    <BannerLogoMark compact positionOverride="top-left" />
                    <span className="absolute top-3 right-3 z-20 px-2.5 py-0.5 bg-gradient-to-r from-[#9E5B49] to-[#D89682] text-[#0A0A0A] text-[9px] font-bold uppercase tracking-[0.16em] rounded-full">
                      Featured
                    </span>
                    <div className="absolute bottom-5 left-5 right-5 space-y-1">
                      <h3 className="font-display text-xl font-semibold text-[#faf7f2] group-hover:text-[#F5C7B8] transition-colors">
                        {cat.name}
                      </h3>
                      <p className="text-[11px] text-[#e8dfd0]/70 tabular-nums">
                        {count} {count === 1 ? 'Product' : 'Products'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10 text-xs">
          <span className="inline-flex items-center gap-2 text-[#e8dfd0]/75 tabular-nums">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#D89682]" />
            Showing {activeCategories.length}{' '}
            {activeCategories.length === 1 ? 'Category' : 'Categories'}
          </span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3 py-2 bg-[#121010] border border-[#D89682]/30 text-xs text-[#faf7f2] outline-none focus:border-[#D89682] self-start sm:self-auto"
          >
            <option value="order">Sort: Store Order</option>
            <option value="name">Sort: Name (A–Z)</option>
            <option value="count">Sort: Most Products</option>
          </select>
        </div>

        {/* All Categories Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeCategories.map((cat, idx) => {
            const count = productCountByCat.get(cat.name.toLowerCase()) || 0;
            return (
              <SectionReveal
                key={cat.id || cat.slug}
                enabled={animEnabled}
                delay={Math.min(idx * 0.04, 0.25)}
              >
                <div className="group h-full bg-[#121010] border border-[#D89682]/20 hover:border-[#D89682]/65 overflow-hidden text-left transition-all flex flex-col">
                  <button
                    type="button"
                    onClick={() => onSelectCategory(cat.name)}
                    className="relative aspect-[16/10] w-full bg-[#181512] overflow-hidden cursor-pointer text-left"
                  >
                    {cat.imageUrl ? (
                      <SmartImage
                        src={cat.imageUrl}
                        alt={cat.name}
                        shimmerVariant="dark"
                        className="w-full h-full object-cover transform-gpu transition-transform duration-300 ease-out group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#D89682]">
                        <Gift className="w-10 h-10" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/90 via-transparent to-transparent pointer-events-none" />
                    <BannerLogoMark compact positionOverride="top-left" />
                    <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between">
                      <h2 className="font-display text-xl font-semibold text-[#faf7f2] group-hover:text-[#F5C7B8] transition-colors">
                        {cat.name}
                      </h2>
                      <span className="text-[11px] font-semibold text-[#D89682] tabular-nums">
                        {count} {count === 1 ? 'Item' : 'Items'}
                      </span>
                    </div>
                  </button>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <p className="text-xs text-[#e8dfd0]/65 leading-relaxed line-clamp-2 font-light">
                        {cat.description || 'Thoughtfully curated selections from MINAL KHAN.'}
                      </p>
                      {cat.subcategories && cat.subcategories.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {cat.subcategories.map((sub) => (
                            <button
                              key={sub}
                              type="button"
                              onClick={() => onSelectCategory(cat.name, sub)}
                              className="px-2 py-0.5 border border-white/15 hover:border-[#D89682]/60 text-[10px] text-[#e8dfd0]/75 hover:text-[#F5C7B8] transition-colors cursor-pointer"
                            >
                              {sub}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectCategory(cat.name)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#F5C7B8] hover:text-[#faf7f2] transition-colors cursor-pointer self-start"
                    >
                      <span>Explore Department</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>
              </SectionReveal>
            );
          })}
        </div>
      </div>
    </div>
  );
};
