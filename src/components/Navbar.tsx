import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  Shield,
  ChevronDown,
  ArrowRight,
  Gift,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';
import { Product } from '../types';
import { DEFAULT_NAVIGATION_LINKS } from '../utils/seedData';

interface NavbarProps {
  currentView: string;
  setCurrentView: (view: string) => void;
  onOpenSearch: () => void;
  onSelectProduct?: (product: Product) => void;
  onSelectCategoryFilter?: (categoryName: string, subcategoryName?: string) => void;
  onSearchSubmit?: (query: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  setCurrentView,
  onOpenSearch,
  onSelectProduct,
  onSelectCategoryFilter,
  onSearchSubmit,
}) => {
  const { cartItemsCount, wishlist, categories, products, storeSettings } = useStore();
  const { user, isAdmin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileCatsOpen, setMobileCatsOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [cartBump, setCartBump] = useState(false);

  // Live inline search
  const [searchText, setSearchText] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);
  const megaTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (cartItemsCount > 0) {
      setCartBump(true);
      const t = window.setTimeout(() => setCartBump(false), 380);
      return () => window.clearTimeout(t);
    }
  }, [cartItemsCount]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    return () => {
      if (megaTimerRef.current) window.clearTimeout(megaTimerRef.current);
    };
  }, []);

  const navLinks = useMemo(() => {
    const configured =
      storeSettings.navigationLinks && storeSettings.navigationLinks.length > 0
        ? storeSettings.navigationLinks
        : DEFAULT_NAVIGATION_LINKS;
    return configured
      .filter((item) => item.isVisible !== false && item.target !== 'track-order' && item.target !== '/track-order')
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [storeSettings.navigationLinks]);

  const activeCategories = useMemo(
    () =>
      categories
        .filter((c) => c.isActive !== false)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [categories]
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    products
      .filter((p) => p.isActive !== false)
      .forEach((p) => {
        const key = p.category.toLowerCase();
        counts.set(key, (counts.get(key) || 0) + 1);
      });
    return counts;
  }, [products]);

  const spotlightCategory = useMemo(
    () => activeCategories.find((c) => c.isFeatured) || activeCategories[0] || null,
    [activeCategories]
  );

  const liveSearchResults = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return { matchingProducts: [], matchingCategories: [] };
    const matchingProducts = products
      .filter(
        (p) =>
          p.isActive !== false &&
          (p.name.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            (p.subcategory || '').toLowerCase().includes(q) ||
            (p.sku || '').toLowerCase().includes(q) ||
            (p.tags || []).some((t) => t.toLowerCase().includes(q)))
      )
      .slice(0, 5);
    const matchingCategories = activeCategories
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.subcategories || []).some((s) => s.toLowerCase().includes(q))
      )
      .slice(0, 4);
    return { matchingProducts, matchingCategories };
  }, [searchText, products, activeCategories]);

  const handleNav = (rawTarget: string) => {
    setMobileOpen(false);
    setMegaOpen(false);
    if (rawTarget.startsWith('http://') || rawTarget.startsWith('https://')) {
      window.open(rawTarget, '_blank', 'noopener,noreferrer');
      return;
    }
    const clean = rawTarget.replace(/^\//, '') || 'home';
    setCurrentView(clean === 'track-order' ? 'contact' : clean);
  };

  const handleCategoryPick = (catName: string, subName?: string) => {
    setMegaOpen(false);
    setMobileOpen(false);
    setSearchFocused(false);
    setSearchText('');
    if (onSelectCategoryFilter) {
      onSelectCategoryFilter(catName, subName);
    } else {
      setCurrentView('shop');
    }
  };

  const handleSearchFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchText.trim();
    if (!q) {
      onOpenSearch();
      return;
    }
    setSearchFocused(false);
    if (onSearchSubmit) {
      onSearchSubmit(q);
    } else {
      setCurrentView('shop');
    }
  };

  const openMega = () => {
    if (megaTimerRef.current) window.clearTimeout(megaTimerRef.current);
    setMegaOpen(true);
  };

  const closeMegaDelayed = () => {
    if (megaTimerRef.current) window.clearTimeout(megaTimerRef.current);
    megaTimerRef.current = window.setTimeout(() => setMegaOpen(false), 160);
  };

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#0A0A0A]/96 backdrop-blur-md shadow-2xl border-b border-[#D89682]/30'
          : 'bg-[#0A0A0A] border-b border-[#D89682]/20'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-[68px] sm:h-[76px] flex items-center justify-between gap-3 lg:gap-5">
          {/* Left: Mobile menu button + Brand Logo */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden p-2 -ml-2 text-[#faf7f2] hover:text-[#D89682] transition-colors cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => handleNav('home')}
              className="flex items-center cursor-pointer focus:outline-none shrink-0"
              aria-label="MINAL KHAN Home"
            >
              <BrandLogo variant="light" size="sm" showWordmark showTagline={false} />
            </button>
          </div>

          {/* Center: Inline Desktop Search Bar */}
          <div ref={searchWrapRef} className="hidden md:block relative flex-1 max-w-md lg:max-w-lg mx-2">
            <form onSubmit={handleSearchFormSubmit} className="relative">
              <Search className="w-4 h-4 text-[#D89682]/75 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchText}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchText(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Search products, categories, SKU..."
                aria-label="Search store"
                className="w-full pl-10 pr-9 py-2 bg-[#141210] border border-[#D89682]/25 focus:border-[#D89682] text-xs text-[#faf7f2] placeholder-[#e8dfd0]/45 rounded-lg outline-none transition-colors"
              />
              {searchText && (
                <button
                  type="button"
                  onClick={() => setSearchText('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#e8dfd0]/50 hover:text-[#faf7f2] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>

            {/* Instant Search Dropdown */}
            <AnimatePresence>
              {searchFocused && searchText.trim().length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.16 }}
                  className="absolute left-0 right-0 top-[calc(100%+8px)] bg-[#121010] border border-[#D89682]/35 shadow-2xl rounded-xl overflow-hidden z-50"
                >
                  {liveSearchResults.matchingCategories.length === 0 &&
                  liveSearchResults.matchingProducts.length === 0 ? (
                    <div className="p-5 text-center space-y-1">
                      <p className="text-xs text-[#e8dfd0]/70">No matches for “{searchText.trim()}”.</p>
                      <button
                        type="button"
                        onClick={() => handleNav('shop')}
                        className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D89682] hover:underline cursor-pointer"
                      >
                        Browse All Products
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-white/10">
                      {liveSearchResults.matchingCategories.length > 0 && (
                        <div className="p-3 space-y-1.5">
                          <p className="px-2 text-[10px] uppercase tracking-[0.18em] text-[#D89682] font-semibold">
                            Categories
                          </p>
                          <div className="flex flex-wrap gap-1.5 px-2">
                            {liveSearchResults.matchingCategories.map((cat) => (
                              <button
                                key={cat.id || cat.slug}
                                type="button"
                                onClick={() => handleCategoryPick(cat.name)}
                                className="px-2.5 py-1 bg-[#1b1814] border border-[#D89682]/25 hover:border-[#D89682] text-[11px] text-[#faf7f2] rounded-md transition-colors cursor-pointer"
                              >
                                {cat.name}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {liveSearchResults.matchingProducts.length > 0 && (
                        <div className="p-2 space-y-1">
                          <p className="px-2 pt-1 text-[10px] uppercase tracking-[0.18em] text-[#D89682] font-semibold">
                            Products
                          </p>
                          {liveSearchResults.matchingProducts.map((prod) => {
                            const eff =
                              prod.salePrice && prod.salePrice > 0 && prod.salePrice < prod.price
                                ? prod.salePrice
                                : prod.price;
                            return (
                              <button
                                key={prod.id}
                                type="button"
                                onClick={() => {
                                  setSearchFocused(false);
                                  setSearchText('');
                                  if (onSelectProduct) onSelectProduct(prod);
                                  else setCurrentView('shop');
                                }}
                                className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 text-left transition-colors cursor-pointer"
                              >
                                <div className="w-10 h-12 rounded bg-[#1c1915] overflow-hidden shrink-0 border border-white/10">
                                  {prod.imageUrl ? (
                                    <img
                                      src={prod.imageUrl}
                                      alt={prod.name}
                                      className="w-full h-full object-cover"
                                      referrerPolicy="no-referrer"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-[#D89682]">
                                      <Gift className="w-4 h-4" />
                                    </div>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-semibold text-[#faf7f2] truncate">
                                    {prod.name}
                                  </p>
                                  <p className="text-[10px] text-[#e8dfd0]/55 truncate">
                                    {prod.category}
                                    {prod.subcategory ? ` · ${prod.subcategory}` : ''}
                                  </p>
                                </div>
                                <span className="text-xs font-semibold text-[#F5C7B8] tabular-nums shrink-0">
                                  Rs. {eff.toLocaleString()}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <button
                        type="submit"
                        onClick={handleSearchFormSubmit}
                        className="w-full py-2.5 px-4 bg-[#171411] hover:bg-[#1f1b16] text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D89682] flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>View All Results for “{searchText.trim()}”</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right: Compact utility icon group */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              className="md:hidden p-2 rounded-lg text-[#faf7f2]/85 hover:text-[#D89682] hover:bg-white/5 transition-colors cursor-pointer"
              aria-label="Search store"
              title="Search store"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => handleNav('wishlist')}
              className="relative p-2 rounded-lg text-[#faf7f2]/85 hover:text-[#D89682] hover:bg-white/5 transition-colors cursor-pointer hidden sm:inline-flex"
              aria-label="Wishlist"
              title="Saved Wishlist"
            >
              <Heart className="w-[18px] h-[18px]" />
              {wishlist.length > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#D89682] text-[#0A0A0A] text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {wishlist.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNav(user ? 'account' : 'auth')}
              className="p-2 rounded-lg text-[#faf7f2]/85 hover:text-[#D89682] hover:bg-white/5 transition-colors cursor-pointer hidden sm:inline-flex"
              aria-label="Account"
              title={user ? 'My Account' : 'Sign In'}
            >
              <User className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => handleNav('admin')}
              className={`p-2 rounded-lg transition-colors cursor-pointer hidden sm:inline-flex ${
                isAdmin
                  ? 'text-[#D89682] hover:bg-[#D89682]/10'
                  : 'text-[#faf7f2]/70 hover:text-[#D89682] hover:bg-white/5'
              }`}
              aria-label="Admin Panel"
              title="Admin Panel"
            >
              <Shield className="w-[18px] h-[18px]" />
            </button>

            <motion.button
              type="button"
              animate={cartBump ? { scale: [1, 1.18, 1] } : { scale: 1 }}
              transition={{ duration: 0.34 }}
              onClick={() => handleNav('cart')}
              className="relative flex items-center gap-2 px-3 py-2 rounded-lg bg-[#D89682]/15 border border-[#D89682]/40 text-[#F5C7B8] hover:bg-[#D89682] hover:text-[#0A0A0A] transition-colors cursor-pointer"
              aria-label="Shopping Cart"
            >
              <ShoppingBag className="w-[17px] h-[17px]" />
              <span className="text-xs font-bold tabular-nums">{cartItemsCount}</span>
            </motion.button>
          </div>
        </div>

        {/* Secondary Clean Single-Row Desktop Navigation Bar with Mega Menu */}
        <nav
          className="hidden lg:flex items-center justify-center gap-7 xl:gap-9 py-2.5 border-t border-white/8 relative"
          aria-label="Primary navigation"
        >
          {navLinks.map((link) => {
            const cleanTarget = link.target.replace(/^\//, '') || 'home';
            const active = currentView === cleanTarget;
            const isMega = Boolean(link.isMegaMenu || cleanTarget === 'categories');

            if (isMega) {
              return (
                <div
                  key={link.id}
                  onMouseEnter={openMega}
                  onMouseLeave={closeMegaDelayed}
                  className="relative"
                >
                  <button
                    type="button"
                    data-active={active || megaOpen ? 'true' : 'false'}
                    onClick={() => handleNav(link.target)}
                    className={`nav-gold-link inline-flex items-center gap-1 whitespace-nowrap text-[11px] uppercase tracking-[0.16em] font-medium transition-colors cursor-pointer ${
                      active || megaOpen ? 'text-[#D89682]' : 'text-[#faf7f2]/85 hover:text-[#D89682]'
                    }`}
                  >
                    <span>{link.label}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        megaOpen ? 'rotate-180 text-[#D89682]' : ''
                      }`}
                    />
                  </button>
                </div>
              );
            }

            return (
              <button
                key={link.id}
                type="button"
                data-active={active ? 'true' : 'false'}
                onClick={() => handleNav(link.target)}
                className={`nav-gold-link whitespace-nowrap text-[11px] uppercase tracking-[0.16em] font-medium transition-colors cursor-pointer ${
                  active ? 'text-[#D89682]' : 'text-[#faf7f2]/85 hover:text-[#D89682]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Desktop Category Mega Menu */}
      <AnimatePresence>
        {megaOpen && activeCategories.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onMouseEnter={openMega}
            onMouseLeave={closeMegaDelayed}
            className="hidden lg:block absolute left-0 right-0 top-full bg-[#0d0b09]/98 backdrop-blur-xl border-b border-[#D89682]/30 shadow-2xl z-40"
          >
            <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8 grid grid-cols-12 gap-8">
              <div className="col-span-8 xl:col-span-9 space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D89682]">
                    Store Departments & Subcategories
                  </p>
                  <button
                    type="button"
                    onClick={() => handleNav('categories')}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F5C7B8] hover:text-[#faf7f2] cursor-pointer"
                  >
                    <span>All Categories</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                <div className="grid grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-5 max-h-[340px] overflow-y-auto pr-2">
                  {activeCategories.map((cat) => {
                    const count = categoryCounts.get(cat.name.toLowerCase()) || 0;
                    return (
                      <div key={cat.id || cat.slug} className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() => handleCategoryPick(cat.name)}
                          className="group w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                        >
                          <span className="font-display text-xs font-semibold text-[#faf7f2] group-hover:text-[#F5C7B8] transition-colors truncate">
                            {cat.name}
                          </span>
                          <span className="text-[10px] text-[#D89682]/75 tabular-nums shrink-0">
                            {count}
                          </span>
                        </button>
                        {cat.subcategories && cat.subcategories.length > 0 && (
                          <ul className="space-y-1 pl-0.5">
                            {cat.subcategories.slice(0, 4).map((sub) => (
                              <li key={sub}>
                                <button
                                  type="button"
                                  onClick={() => handleCategoryPick(cat.name, sub)}
                                  className="text-[11px] text-[#e8dfd0]/60 hover:text-[#D89682] transition-colors text-left cursor-pointer"
                                >
                                  {sub}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Featured Category Spotlight */}
              {spotlightCategory && (
                <div className="col-span-4 xl:col-span-3">
                  <button
                    type="button"
                    onClick={() => handleCategoryPick(spotlightCategory.name)}
                    className="group relative w-full h-full min-h-[240px] overflow-hidden border border-[#D89682]/25 hover:border-[#D89682]/70 text-left transition-colors cursor-pointer bg-[#141210]"
                  >
                    <img
                      src={spotlightCategory.imageUrl || '/images/hero-luxury-atelier.jpg'}
                      alt={spotlightCategory.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-108"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/95 via-[#0A0A0A]/40 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 space-y-1.5">
                      <span className="text-[10px] uppercase tracking-[0.22em] text-[#D89682] font-semibold block">
                        Featured Department
                      </span>
                      <h4 className="font-display text-lg font-semibold text-[#faf7f2] group-hover:text-[#F5C7B8] transition-colors">
                        {spotlightCategory.name}
                      </h4>
                      {spotlightCategory.description && (
                        <p className="text-[11px] text-[#e8dfd0]/70 line-clamp-2 font-light">
                          {spotlightCategory.description}
                        </p>
                      )}
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.18em] text-[#F5C7B8] pt-1 font-semibold">
                        <span>Explore</span>
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Smooth Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="lg:hidden overflow-hidden bg-[#12100d] border-t border-[#D89682]/20 max-h-[82vh] overflow-y-auto"
          >
            <div className="px-4 py-4 space-y-1.5">
              {navLinks.map((link) => {
                const cleanTarget = link.target.replace(/^\//, '') || 'home';
                const active = currentView === cleanTarget;
                const isMega = Boolean(link.isMegaMenu || cleanTarget === 'categories');

                if (isMega && activeCategories.length > 0) {
                  return (
                    <div key={link.id} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => setMobileCatsOpen((v) => !v)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs uppercase tracking-[0.16em] font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#D89682]/15 text-[#D89682]'
                            : 'text-[#faf7f2]/85 hover:bg-white/5 hover:text-[#D89682]'
                        }`}
                      >
                        <span>{link.label}</span>
                        <ChevronDown
                          className={`w-4 h-4 transition-transform ${
                            mobileCatsOpen ? 'rotate-180 text-[#D89682]' : ''
                          }`}
                        />
                      </button>
                      <AnimatePresence>
                        {mobileCatsOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden pl-4 pr-2 space-y-1 pb-1"
                          >
                            <button
                              type="button"
                              onClick={() => handleNav('categories')}
                              className="w-full text-left py-2 px-2 text-[11px] font-semibold text-[#D89682] cursor-pointer"
                            >
                              View All Departments →
                            </button>
                            {activeCategories.map((cat) => (
                              <div key={cat.id || cat.slug} className="space-y-0.5">
                                <button
                                  type="button"
                                  onClick={() => handleCategoryPick(cat.name)}
                                  className="w-full flex items-center justify-between py-1.5 px-2 text-xs text-[#faf7f2]/85 hover:text-[#D89682] cursor-pointer"
                                >
                                  <span>{cat.name}</span>
                                  <span className="text-[10px] text-[#e8dfd0]/45 tabular-nums">
                                    {categoryCounts.get(cat.name.toLowerCase()) || 0}
                                  </span>
                                </button>
                              </div>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                }

                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => handleNav(link.target)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-xs uppercase tracking-[0.16em] font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#D89682]/15 text-[#D89682]'
                        : 'text-[#faf7f2]/85 hover:bg-white/5 hover:text-[#D89682]'
                    }`}
                  >
                    {link.label}
                  </button>
                );
              })}

              <div className="pt-3 mt-3 border-t border-white/10 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleNav('wishlist')}
                  className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-white/5 text-[#faf7f2]/85 text-[11px] font-medium cursor-pointer"
                >
                  <Heart className="w-4 h-4 text-[#D89682]" />
                  <span>Wishlist</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav(user ? 'account' : 'auth')}
                  className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-white/5 text-[#faf7f2]/85 text-[11px] font-medium cursor-pointer"
                >
                  <User className="w-4 h-4 text-[#D89682]" />
                  <span>{user ? 'Account' : 'Sign In'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('admin')}
                  className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-white/5 text-[#faf7f2]/85 text-[11px] font-medium cursor-pointer"
                >
                  <Shield className="w-4 h-4 text-[#D89682]" />
                  <span>Admin</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
