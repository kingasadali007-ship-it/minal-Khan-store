import React, { useState, useMemo, useEffect } from 'react';
import { Search, SlidersHorizontal, Gift, X, Clock } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { ProductSkeletonGrid } from '../components/MotionPrimitives';
import { BannerLogoMark } from '../components/BannerLogoMark';
import { SmartImage } from '../components/SmartImage';
import { Product } from '../types';

interface ShopPageProps {
  setCurrentView: (view: string) => void;
  onSelectProduct: (product: Product) => void;
  onInstantWhatsApp: (product: Product) => void;
  initialCategoryFilter?: string;
  initialSubcategoryFilter?: string;
  initialOccasionFilter?: string;
  initialSearchQuery?: string;
}

export const ShopPage: React.FC<ShopPageProps> = ({
  onSelectProduct,
  onInstantWhatsApp,
  initialCategoryFilter = 'All',
  initialSubcategoryFilter = 'All',
  initialOccasionFilter = 'All',
  initialSearchQuery = '',
}) => {
  const { products, categories, occasions, loading, recentlyViewedIds } = useStore();

  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategoryFilter);
  const [selectedSubcategory, setSelectedSubcategory] = useState(initialSubcategoryFilter);
  const [selectedOccasion, setSelectedOccasion] = useState(initialOccasionFilter);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<
    'featured' | 'popularity' | 'newest' | 'price-low' | 'price-high' | 'discount'
  >('featured');
  const [visibleCount, setVisibleCount] = useState(12);

  useEffect(() => {
    setVisibleCount(12);
  }, [searchQuery, selectedCategory, selectedSubcategory, selectedOccasion, minPrice, maxPrice, onSaleOnly, inStockOnly, sortBy]);

  useEffect(() => {
    setSelectedCategory(initialCategoryFilter);
    setSelectedSubcategory(initialSubcategoryFilter || 'All');
  }, [initialCategoryFilter, initialSubcategoryFilter]);

  useEffect(() => {
    setSelectedOccasion(initialOccasionFilter);
  }, [initialOccasionFilter]);

  useEffect(() => {
    if (initialSearchQuery) {
      setSearchQuery(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  const activeCategoryObj = useMemo(
    () =>
      categories.find((c) => c.name.toLowerCase() === selectedCategory.toLowerCase()) || null,
    [categories, selectedCategory]
  );

  const availableSubcategories = useMemo(() => {
    const fromCat = activeCategoryObj?.subcategories || [];
    const fromProds = products
      .filter(
        (p) =>
          selectedCategory === 'All' ||
          p.category.toLowerCase() === selectedCategory.toLowerCase()
      )
      .map((p) => p.subcategory)
      .filter((s): s is string => Boolean(s && s.trim()));
    return Array.from(new Set([...fromCat, ...fromProds]));
  }, [activeCategoryObj, products, selectedCategory]);

  const filteredProducts = useMemo(() => {
    let list = products.filter((p) => p.isActive !== false);

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.subcategory || '').toLowerCase().includes(q) ||
          (p.occasion || '').toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q) ||
          (p.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }

    if (selectedCategory !== 'All') {
      list = list.filter((p) => p.category.toLowerCase() === selectedCategory.toLowerCase());
    }

    if (selectedSubcategory !== 'All') {
      list = list.filter(
        (p) => (p.subcategory || '').toLowerCase() === selectedSubcategory.toLowerCase()
      );
    }

    if (selectedOccasion !== 'All') {
      list = list.filter(
        (p) =>
          (p.occasion || '').toLowerCase() === selectedOccasion.toLowerCase() ||
          (p.seasonalCollection || '').toLowerCase() === selectedOccasion.toLowerCase()
      );
    }

    if (inStockOnly) {
      list = list.filter((p) => p.stock > 0);
    }

    if (onSaleOnly) {
      list = list.filter(
        (p) => p.isOnSale || (typeof p.salePrice === 'number' && p.salePrice > 0 && p.salePrice < p.price)
      );
    }

    const minVal = parseFloat(minPrice);
    if (!Number.isNaN(minVal) && minVal >= 0) {
      list = list.filter((p) => {
        const eff = p.salePrice && p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : p.price;
        return eff >= minVal;
      });
    }

    const maxVal = parseFloat(maxPrice);
    if (!Number.isNaN(maxVal) && maxVal > 0) {
      list = list.filter((p) => {
        const eff = p.salePrice && p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : p.price;
        return eff <= maxVal;
      });
    }

    const getDiscountPct = (p: Product) => {
      if (typeof p.salePrice === 'number' && p.salePrice > 0 && p.salePrice < p.price) {
        return ((p.price - p.salePrice) / p.price) * 100;
      }
      return 0;
    };

    const sorted = [...list];
    sorted.sort((a, b) => {
      const priceA = a.salePrice && a.salePrice > 0 && a.salePrice < a.price ? a.salePrice : a.price;
      const priceB = b.salePrice && b.salePrice > 0 && b.salePrice < b.price ? b.salePrice : b.price;
      if (sortBy === 'price-low') return priceA - priceB;
      if (sortBy === 'price-high') return priceB - priceA;
      if (sortBy === 'newest') return (b.createdAt || '').localeCompare(a.createdAt || '');
      if (sortBy === 'popularity') {
        return (
          (b.reviewCount || 0) - (a.reviewCount || 0) ||
          (b.isBestSeller ? 1 : 0) - (a.isBestSeller ? 1 : 0) ||
          (b.rating || 0) - (a.rating || 0)
        );
      }
      if (sortBy === 'discount') return getDiscountPct(b) - getDiscountPct(a);
      return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
    });
    return sorted;
  }, [
    products,
    searchQuery,
    selectedCategory,
    selectedSubcategory,
    selectedOccasion,
    inStockOnly,
    onSaleOnly,
    minPrice,
    maxPrice,
    sortBy,
  ]);

  const recentlyViewedProducts = useMemo(() => {
    if (!recentlyViewedIds.length) return [];
    const map = new Map(products.filter((p) => p.isActive !== false).map((p) => [p.id, p]));
    return recentlyViewedIds.map((id) => map.get(id)).filter((p): p is Product => Boolean(p)).slice(0, 4);
  }, [recentlyViewedIds, products]);

  const hasActiveFilters = Boolean(
    searchQuery ||
      selectedCategory !== 'All' ||
      selectedSubcategory !== 'All' ||
      selectedOccasion !== 'All' ||
      inStockOnly ||
      onSaleOnly ||
      minPrice ||
      maxPrice
  );

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedSubcategory('All');
    setSelectedOccasion('All');
    setMinPrice('');
    setMaxPrice('');
    setOnSaleOnly(false);
    setInStockOnly(false);
    setSortBy('featured');
  };

  return (
    <div className="bg-[#0A0A0A] text-[#faf7f2] min-h-screen">
      {/* Dynamic Header / Category Banner */}
      <div className="relative bg-glossy-obsidian text-[#faf7f2] border-b border-[#D89682]/20 py-14 sm:py-20 overflow-hidden">
        {activeCategoryObj?.imageUrl && (
          <>
            <SmartImage
              src={activeCategoryObj.imageUrl}
              alt={activeCategoryObj.name}
              priority
              shimmerVariant="dark"
              containerClassName="absolute inset-0"
              className="w-full h-full object-cover opacity-30"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0A0A0A]/80 via-[#0A0A0A]/75 to-[#0A0A0A]/95 pointer-events-none" />
          </>
        )}
        <BannerLogoMark sizeOverride="sm" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D89682]">
            {selectedCategory !== 'All' ? 'Store Department' : 'MINAL KHAN Collection'}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#faf7f2]">
            {selectedCategory !== 'All'
              ? selectedCategory
              : selectedOccasion !== 'All'
              ? `${selectedOccasion} Collection`
              : 'All Products'}
          </h1>
          <div className="mk-gold-rule w-20 mx-auto" />
          <p className="text-xs sm:text-sm text-[#e8dfd0]/70 max-w-xl mx-auto font-light">
            {activeCategoryObj?.description ||
              'Explore our complete luxury catalog — refined quality, curated presentation, and nationwide delivery across Pakistan.'}
          </p>
          <p className="text-[11px] text-[#F5C7B8] uppercase tracking-[0.2em] font-semibold tabular-nums pt-1">
            {filteredProducts.length} {filteredProducts.length === 1 ? 'Product' : 'Products'} Available
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {/* Filter Bar */}
        <div className="bg-[#121010] border border-[#D89682]/20 p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-[#D89682]/70 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, SKU, keywords..."
                className="w-full pl-9 pr-3 py-2.5 bg-[#0A0A0A] border border-[#D89682]/25 text-xs text-[#faf7f2] placeholder-[#e8dfd0]/40 outline-none focus:border-[#D89682]"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setSelectedSubcategory('All');
              }}
              className="px-3 py-2.5 bg-[#0A0A0A] border border-[#D89682]/25 text-xs text-[#faf7f2] font-medium outline-none focus:border-[#D89682]"
            >
              <option value="All">All Categories</option>
              {categories
                .filter((c) => c.isActive !== false)
                .map((c) => (
                  <option key={c.id || c.slug} value={c.name}>
                    {c.name}
                  </option>
                ))}
            </select>

            <select
              value={selectedOccasion}
              onChange={(e) => setSelectedOccasion(e.target.value)}
              className="px-3 py-2.5 bg-[#0A0A0A] border border-[#D89682]/25 text-xs text-[#faf7f2] font-medium outline-none focus:border-[#D89682]"
            >
              <option value="All">All Occasions</option>
              {occasions
                .filter((o) => o.isActive !== false)
                .map((o) => (
                  <option key={o.id || o.slug} value={o.name}>
                    {o.name}
                  </option>
                ))}
            </select>

            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="Min Rs."
                aria-label="Minimum price"
                className="w-1/2 px-2.5 py-2.5 bg-[#0A0A0A] border border-[#D89682]/25 text-xs text-[#faf7f2] placeholder-[#e8dfd0]/40 outline-none focus:border-[#D89682]"
              />
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Max Rs."
                aria-label="Maximum price"
                className="w-1/2 px-2.5 py-2.5 bg-[#0A0A0A] border border-[#D89682]/25 text-xs text-[#faf7f2] placeholder-[#e8dfd0]/40 outline-none focus:border-[#D89682]"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-3 py-2.5 bg-[#0A0A0A] border border-[#D89682]/25 text-xs text-[#faf7f2] font-medium outline-none focus:border-[#D89682]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="popularity">Sort: Popularity</option>
              <option value="newest">Sort: Latest Added</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="discount">Biggest Discount</option>
            </select>
          </div>

          {/* Subcategory filter row */}
          {availableSubcategories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e8dfd0]/55 shrink-0 mr-1">
                Subcategory:
              </span>
              <button
                type="button"
                onClick={() => setSelectedSubcategory('All')}
                className={`px-3 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors border ${
                  selectedSubcategory === 'All'
                    ? 'bg-[#D89682] text-[#0A0A0A] border-[#D89682]'
                    : 'bg-transparent text-[#e8dfd0]/75 border-white/15 hover:border-[#D89682]/50'
                }`}
              >
                All
              </button>
              {availableSubcategories.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSelectedSubcategory(sub)}
                  className={`px-3 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors border ${
                    selectedSubcategory === sub
                      ? 'bg-[#D89682] text-[#0A0A0A] border-[#D89682]'
                      : 'bg-transparent text-[#e8dfd0]/75 border-white/15 hover:border-[#D89682]/50'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10 text-xs">
            <div className="flex flex-wrap items-center gap-5">
              <span className="inline-flex items-center gap-1.5 text-[#e8dfd0]/75 font-medium tabular-nums">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#D89682]" />
                {filteredProducts.length} {filteredProducts.length === 1 ? 'Product' : 'Products'}
              </span>
              <label className="inline-flex items-center gap-2 cursor-pointer text-[#e8dfd0]/80">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="accent-[#D89682]"
                />
                <span>In stock only</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer text-[#e8dfd0]/80">
                <input
                  type="checkbox"
                  checked={onSaleOnly}
                  onChange={(e) => setOnSaleOnly(e.target.checked)}
                  className="accent-[#D89682]"
                />
                <span>On sale / discounted</span>
              </label>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-[#D89682] font-semibold hover:text-[#faf7f2] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Grid */}
        {loading && products.length === 0 ? (
          <ProductSkeletonGrid count={8} variant="dark" />
        ) : filteredProducts.length === 0 ? (
          <div className="bg-[#121010] border border-[#D89682]/20 p-14 text-center space-y-3">
            <Gift className="w-10 h-10 text-[#D89682] mx-auto" />
            <h3 className="font-display text-lg font-semibold text-[#faf7f2]">No Matching Products</h3>
            <p className="text-xs text-[#e8dfd0]/60">
              Try clearing your filters or searching with a broader term.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-2 px-6 py-2.5 bg-[#D89682] text-[#0A0A0A] text-xs font-bold uppercase tracking-[0.16em] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {filteredProducts.slice(0, visibleCount).map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  variant="dark"
                  priority={idx < 4}
                  onSelectProduct={onSelectProduct}
                  onInstantWhatsApp={onInstantWhatsApp}
                />
              ))}
            </div>
            {filteredProducts.length > visibleCount && (
              <div className="text-center space-y-2.5 pt-2">
                <p className="text-[11px] text-[#e8dfd0]/55 tabular-nums">
                  Showing {Math.min(visibleCount, filteredProducts.length)} of {filteredProducts.length} products
                </p>
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + 12)}
                  className="px-8 py-3 border border-[#D89682]/50 text-[#F5C7B8] hover:bg-[#D89682] hover:text-[#0A0A0A] text-xs font-bold uppercase tracking-[0.18em] transition-colors cursor-pointer"
                >
                  Load More Products
                </button>
              </div>
            )}
          </div>
        )}

        {/* Recently Viewed Shelf (localStorage — zero Firestore reads) */}
        {recentlyViewedProducts.length > 0 && (
          <section className="pt-12 border-t border-[#D89682]/20 space-y-6">
            <div className="flex items-center gap-2 text-[#D89682]">
              <Clock className="w-4 h-4" />
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#faf7f2]">
                Recently Viewed
              </h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {recentlyViewedProducts.map((p) => (
                <ProductCard
                  key={`rv-${p.id}`}
                  product={p}
                  variant="dark"
                  onSelectProduct={onSelectProduct}
                  onInstantWhatsApp={onInstantWhatsApp}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
