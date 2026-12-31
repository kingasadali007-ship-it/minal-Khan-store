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
    <div className="bg-white text-[#1F1F1F] min-h-screen">
      {/* Banner */}
      <div className="relative bg-[#FFF5F8] text-[#1F1F1F] border-b border-[#FCE4EC] py-14 sm:py-18 overflow-hidden">
        <div className="relative z-10 max-w-3xl mx-auto px-4 text-center space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D94A77]">
            All Store Departments
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#1F1F1F]">Shop by Category</h1>
          <div className="mk-gold-rule w-20 mx-auto" />
          <p className="text-xs sm:text-sm text-[#4A4A4A] leading-relaxed font-light">
            Browse every curated department managed inside MINAL KHAN, complete with subcategories and live product counts.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        {/* Featured Spotlight Strip */}
        {featuredCategories.length > 0 && (
          <section className="space-y-6">
            <div className="pb-4 border-b border-[#FCE4EC]">
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#D94A77]">
                Spotlight
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1F1F1F] mt-1">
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
                    className="group relative h-56 rounded-2xl overflow-hidden border border-[#FCE4EC] hover:border-[#E85D88] bg-[#FFF5F8] text-left transform-gpu transition-[border-color,transform] duration-150 active:scale-[0.985] touch-manipulation cursor-pointer shadow-xs hover:shadow-md"
                  >
                    <SmartImage
                      src={cat.imageUrl || '/images/hero-luxury-atelier.jpg'}
                      alt={cat.name}
                      priority={idx < 3}
                      shimmerVariant="light"
                      containerClassName="relative w-full h-full"
                      className="w-full h-full object-cover opacity-95 transform-gpu transition-transform duration-300 ease-out group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/80 via-[#0A0A0A]/20 to-transparent pointer-events-none" />
                    <BannerLogoMark compact positionOverride="top-left" />
                    <span className="absolute top-3 right-3 z-20 px-2.5 py-0.5 bg-[#E85D88] text-white text-[9px] font-bold uppercase tracking-[0.16em] rounded-full">
                      Featured
                    </span>
                    <div className="absolute bottom-5 left-5 right-5 space-y-1">
                      <h3 className="font-display text-xl font-semibold text-white group-hover:text-[#FCE4EC] transition-colors">
                        {cat.name}
                      </h3>
                      <p className="text-[11px] text-[#FCE4EC]/85 tabular-nums">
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#FCE4EC] text-xs">
          <span className="inline-flex items-center gap-2 text-[#4A4A4A] tabular-nums">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#D94A77]" />
            Showing {activeCategories.length}{' '}
            {activeCategories.length === 1 ? 'Category' : 'Categories'}
          </span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3 py-2 bg-[#FFF5F8] border border-[#FCE4EC] rounded-lg text-xs text-[#1F1F1F] outline-none focus:border-[#D94A77] self-start sm:self-auto"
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
                <div className="group h-full bg-white rounded-2xl border border-[#FCE4EC] hover:border-[#D94A77] overflow-hidden text-left transition-all flex flex-col shadow-xs hover:shadow-md">
                  <button
                    type="button"
                    onClick={() => onSelectCategory(cat.name)}
                    className="relative aspect-[16/10] w-full bg-[#FFF0F5] overflow-hidden cursor-pointer text-left"
                  >
                    {cat.imageUrl ? (
                      <SmartImage
                        src={cat.imageUrl}
                        alt={cat.name}
                        shimmerVariant="light"
                        className="w-full h-full object-cover transform-gpu transition-transform duration-300 ease-out group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#D94A77]">
                        <Gift className="w-10 h-10" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/75 via-transparent to-transparent pointer-events-none" />
                    <BannerLogoMark compact positionOverride="top-left" />
                    <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between">
                      <h2 className="font-display text-xl font-semibold text-white group-hover:text-[#FCE4EC] transition-colors">
                        {cat.name}
                      </h2>
                      <span className="text-[11px] font-semibold text-[#FCE4EC] tabular-nums">
                        {count} {count === 1 ? 'Item' : 'Items'}
                      </span>
                    </div>
                  </button>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <p className="text-xs text-[#4A4A4A] leading-relaxed line-clamp-2 font-light">
                        {cat.description || 'Thoughtfully curated selections from MINAL KHAN.'}
                      </p>
                      {cat.subcategories && cat.subcategories.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {cat.subcategories.map((sub) => (
                            <button
                              key={sub}
                              type="button"
                              onClick={() => onSelectCategory(cat.name, sub)}
                              className="px-2 py-0.5 rounded bg-[#FFF5F8] border border-[#FCE4EC] hover:border-[#D94A77] text-[10px] text-[#4A4A4A] hover:text-[#D94A77] transition-colors cursor-pointer"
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
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#D94A77] hover:text-[#1F1F1F] transition-colors cursor-pointer self-start"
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
