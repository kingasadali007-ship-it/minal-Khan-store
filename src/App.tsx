import React, { useState, useEffect, Suspense, lazy } from 'react';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { StoreProvider, useStore } from './context/StoreContext';
import { ToastProvider } from './components/ToastProvider';
import { PageTransition } from './components/MotionPrimitives';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AnnouncementBar } from './components/AnnouncementBar';
import { SplashScreen } from './components/SplashScreen';
import { FloatingWhatsAppHelp } from './components/FloatingWhatsAppHelp';
import { CartDrawer } from './components/CartDrawer';
import { QuickViewModal } from './components/QuickViewModal';
import { HomePage } from './pages/HomePage';
import { OrderWhatsAppModal } from './components/OrderWhatsAppModal';
import { ErrorBoundary } from './components/ErrorBoundary';

const ShopPage = lazy(() => import('./pages/ShopPage').then((m) => ({ default: m.ShopPage })));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage').then((m) => ({ default: m.CategoriesPage })));
const OccasionsPage = lazy(() => import('./pages/OccasionsPage').then((m) => ({ default: m.OccasionsPage })));
const GiftBoxBuilderPage = lazy(() => import('./pages/GiftBoxBuilderPage').then((m) => ({ default: m.GiftBoxBuilderPage })));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage })));
const CartPage = lazy(() => import('./pages/CartPage').then((m) => ({ default: m.CartPage })));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage })));
const BlogsPage = lazy(() => import('./pages/BlogsPage').then((m) => ({ default: m.BlogsPage })));
const FAQPage = lazy(() => import('./pages/FAQPage').then((m) => ({ default: m.FAQPage })));
const ShippingPage = lazy(() => import('./pages/ShippingPage').then((m) => ({ default: m.ShippingPage })));
const WishlistPage = lazy(() => import('./pages/WishlistPage').then((m) => ({ default: m.WishlistPage })));
const AccountPage = lazy(() => import('./pages/AccountPage').then((m) => ({ default: m.AccountPage })));
const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const AboutUsPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.AboutUsPage })));
const ContactPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.ContactPage })));
const PrivacyPolicyPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.PrivacyPolicyPage })));
const TermsDeliveryPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.TermsDeliveryPage })));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
import { SearchModal } from './components/SearchModal';
import { SEOHead } from './components/SEOHead';
import { Product, CustomGiftBox } from './types';

function AppContent() {
  const { storeSettings, cart, cartTotal, products } = useStore();
  const [showSplash, setShowSplash] = useState(true);

  const getPathToView = (path: string): string => {
    const p = path.toLowerCase();
    if (p === '/admin' || p.startsWith('/admin/')) return 'admin';
    if (p === '/shop' || p.startsWith('/shop/')) return 'shop';
    if (p === '/categories' || p.startsWith('/categories/')) return 'categories';
    if (p === '/occasions' || p.startsWith('/occasions/')) return 'occasions';
    if (p === '/gift-box' || p === '/build-a-box' || p.startsWith('/gift-box/')) return 'box-builder';
    if (p === '/checkout' || p.startsWith('/checkout/')) return 'checkout';
    // Public order tracking removed — route directly to WhatsApp concierge / support
    if (p === '/track-order' || p.startsWith('/track-order/')) return 'contact';
    if (p === '/blogs' || p === '/blog' || p.startsWith('/blogs/')) return 'blogs';
    if (p === '/faq' || p === '/faqs' || p.startsWith('/faq/')) return 'faq';
    if (p === '/shipping' || p.startsWith('/shipping/')) return 'shipping';
    if (p === '/about' || p.startsWith('/about/')) return 'about';
    if (p === '/contact' || p.startsWith('/contact/')) return 'contact';
    if (p === '/privacy' || p.startsWith('/privacy/')) return 'privacy';
    if (p === '/terms' || p.startsWith('/terms/')) return 'terms';
    if (p === '/cart') return 'cart';
    if (p === '/wishlist') return 'wishlist';
    if (p === '/account') return 'account';
    if (p === '/auth') return 'auth';
    return 'home';
  };

  const [currentView, setCurrentView] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.toLowerCase();
      if (hash === '#admin') return 'admin';
      const search = new URLSearchParams(window.location.search);
      if (search.get('product')) return 'product-detail';
      if (search.get('gateway')) return 'checkout';
      return getPathToView(window.location.pathname);
    }
    return 'home';
  });

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [subcategoryFilter, setSubcategoryFilter] = useState<string>('All');
  const [occasionFilter, setOccasionFilter] = useState<string>('All');
  const [searchFilter, setSearchFilter] = useState<string>('');

  // WhatsApp Order Modal State
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [modalSingleProduct, setModalSingleProduct] = useState<{ product: Product; quantity: number } | undefined>(undefined);
  const [modalSingleBox, setModalSingleBox] = useState<CustomGiftBox | undefined>(undefined);
  const [isCartMode, setIsCartMode] = useState(false);

  // Search Modal State
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Slide-out Cart Drawer & Quick View Modal
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && products.length > 0 && !selectedProduct) {
      const search = new URLSearchParams(window.location.search);
      const prodId = search.get('product');
      if (prodId) {
        const found = products.find((p) => p.id === prodId || p.sku === prodId);
        if (found) {
          setSelectedProduct(found);
          setCurrentView('product-detail');
        }
      }
    }
  }, [products, selectedProduct]);

  const navigateToView = (rawView: string) => {
    const clean = rawView.replace(/^\//, '').trim() || 'home';
    const mapped =
      clean === 'gift-box' || clean === 'build-a-box'
        ? 'box-builder'
        : clean === 'track-order'
        ? 'contact'
        : clean.startsWith('shop?')
        ? 'shop'
        : clean;

    if (typeof window !== 'undefined') {
      const viewToPathMap: Record<string, string> = {
        home: '/',
        shop: '/shop',
        categories: '/categories',
        occasions: '/occasions',
        'box-builder': '/gift-box',
        checkout: '/checkout',
        blogs: '/blogs',
        faq: '/faq',
        shipping: '/shipping',
        about: '/about',
        contact: '/contact',
        privacy: '/privacy',
        terms: '/terms',
        cart: '/cart',
        wishlist: '/wishlist',
        account: '/account',
        auth: '/auth',
        admin: '/admin',
      };
      const targetPath = viewToPathMap[mapped] || '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ view: mapped }, '', targetPath);
      }
    }
    setCurrentView(mapped);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const handlePopState = () => {
      if (typeof window !== 'undefined') {
        const search = new URLSearchParams(window.location.search);
        const prodId = search.get('product');
        if (prodId && products.length > 0) {
          const found = products.find((p) => p.id === prodId || p.sku === prodId);
          if (found) {
            setSelectedProduct(found);
            setCurrentView('product-detail');
            return;
          }
        }
        setCurrentView(getPathToView(window.location.pathname));
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [products]);

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    if (typeof window !== 'undefined') {
      window.history.pushState(
        { view: 'product-detail', productId: product.id },
        '',
        `/shop?product=${product.id}`
      );
    }
    setCurrentView('product-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInstantWhatsAppProduct = (product: Product, quantity = 1) => {
    setModalSingleProduct({ product, quantity });
    setModalSingleBox(undefined);
    setIsCartMode(false);
    setIsWhatsAppModalOpen(true);
  };

  const handleInstantWhatsAppBox = (box: CustomGiftBox) => {
    setModalSingleProduct(undefined);
    setModalSingleBox(box);
    setIsCartMode(false);
    setIsWhatsAppModalOpen(true);
  };

  const handleOpenCartWhatsApp = () => {
    setModalSingleProduct(undefined);
    setModalSingleBox(undefined);
    setIsCartMode(true);
    setIsWhatsAppModalOpen(true);
  };

  const handleSelectCategoryFilter = (catName: string, subName?: string) => {
    setCategoryFilter(catName);
    setSubcategoryFilter(subName || 'All');
    setOccasionFilter('All');
    setSearchFilter('');
    navigateToView('shop');
  };

  const handleSelectOccasionFilter = (occName: string) => {
    setOccasionFilter(occName);
    setCategoryFilter('All');
    setSubcategoryFilter('All');
    setSearchFilter('');
    navigateToView('shop');
  };

  const handleSearchSubmit = (query: string) => {
    setSearchFilter(query);
    setCategoryFilter('All');
    setSubcategoryFilter('All');
    setOccasionFilter('All');
    navigateToView('shop');
  };

  const pageTransitionsEnabled =
    storeSettings.animationSettings?.enabled !== false &&
    storeSettings.animationSettings?.pageTransitions !== false;

  const RouteFallback = (
    <div className="min-h-[60vh] flex items-center justify-center bg-white">
      <div className="w-8 h-8 rounded-full border-2 border-[#FCE4EC] border-t-[#E85D88] animate-spin" />
    </div>
  );

  if (currentView === 'admin') {
    return (
      <>
        <SEOHead currentView="admin" />
        <ErrorBoundary
          fallbackTitle="Admin Dashboard Error"
          fallbackDescription="The Admin Dashboard encountered an unexpected issue. Your store and Firestore data remain intact."
          onReturnHome={() => navigateToView('home')}
        >
          <Suspense fallback={RouteFallback}>
            <AdminDashboard onExitAdmin={() => navigateToView('home')} />
          </Suspense>
        </ErrorBoundary>
      </>
    );
  }

  return (
    <div
      className="min-h-screen flex flex-col font-sans bg-white text-[#1F1F1F] selection:bg-[#E85D88] selection:text-white overflow-x-hidden w-full max-w-full"
    >
      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}

      <SEOHead
        currentView={currentView}
        selectedProduct={selectedProduct}
        categoryFilter={categoryFilter}
        occasionFilter={occasionFilter}
      />

      <AnnouncementBar onNavigate={navigateToView} />

      <Navbar
        currentView={currentView}
        setCurrentView={navigateToView}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenCartDrawer={() => setIsCartDrawerOpen(true)}
        onSelectProduct={handleSelectProduct}
        onSelectCategoryFilter={handleSelectCategoryFilter}
        onSearchSubmit={handleSearchSubmit}
      />

      <main className="flex-1 w-full max-w-full overflow-x-hidden">
        <PageTransition viewKey={currentView} enabled={pageTransitionsEnabled}>
          <Suspense fallback={RouteFallback}>
            {currentView === 'home' && (
              <HomePage
                setCurrentView={navigateToView}
                onSelectProduct={handleSelectProduct}
                onQuickView={(p) => setQuickViewProduct(p)}
                onInstantWhatsApp={(p) => handleInstantWhatsAppProduct(p, 1)}
                onSelectCategoryFilter={(cat) => handleSelectCategoryFilter(cat)}
                onSelectOccasionFilter={handleSelectOccasionFilter}
              />
            )}

            {currentView === 'shop' && (
              <ShopPage
                setCurrentView={navigateToView}
                onSelectProduct={handleSelectProduct}
                onQuickView={(p) => setQuickViewProduct(p)}
                onInstantWhatsApp={(p) => handleInstantWhatsAppProduct(p, 1)}
                initialCategoryFilter={categoryFilter}
                initialSubcategoryFilter={subcategoryFilter}
                initialOccasionFilter={occasionFilter}
                initialSearchQuery={searchFilter}
              />
            )}

            {currentView === 'categories' && (
              <CategoriesPage onSelectCategory={handleSelectCategoryFilter} />
            )}

            {currentView === 'occasions' && (
              <OccasionsPage onSelectOccasion={handleSelectOccasionFilter} />
            )}

            {currentView === 'box-builder' && (
              <GiftBoxBuilderPage
                setCurrentView={navigateToView}
                onOpenWhatsAppBoxOrder={handleInstantWhatsAppBox}
              />
            )}

            {currentView === 'product-detail' && selectedProduct && (
              <ProductDetailPage
                product={selectedProduct}
                onBack={() => navigateToView('shop')}
                onInstantWhatsApp={handleInstantWhatsAppProduct}
                setCurrentView={navigateToView}
                onSelectProduct={handleSelectProduct}
              />
            )}

            {currentView === 'cart' && (
              <CartPage
                setCurrentView={navigateToView}
                onOpenWhatsAppCartOrder={handleOpenCartWhatsApp}
              />
            )}

            {currentView === 'checkout' && (
              <CheckoutPage setCurrentView={navigateToView} />
            )}

            {currentView === 'blogs' && (
              <BlogsPage setCurrentView={navigateToView} />
            )}

            {currentView === 'faq' && <FAQPage setCurrentView={navigateToView} />}

            {currentView === 'shipping' && <ShippingPage setCurrentView={navigateToView} />}

            {currentView === 'wishlist' && (
              <WishlistPage
                setCurrentView={navigateToView}
                onSelectProduct={handleSelectProduct}
                onQuickView={(p) => setQuickViewProduct(p)}
                onInstantWhatsApp={(p) => handleInstantWhatsAppProduct(p, 1)}
              />
            )}

            {currentView === 'account' && <AccountPage setCurrentView={navigateToView} />}

            {currentView === 'auth' && <AuthPage setCurrentView={navigateToView} />}

            {currentView === 'about' && <AboutUsPage />}
            {currentView === 'contact' && <ContactPage />}
            {currentView === 'privacy' && <PrivacyPolicyPage />}
            {currentView === 'terms' && <TermsDeliveryPage />}
            </Suspense>
        </PageTransition>
      </main>

      <Footer setCurrentView={navigateToView} />

      <FloatingWhatsAppHelp />

      <CartDrawer
        isOpen={isCartDrawerOpen}
        onClose={() => setIsCartDrawerOpen(false)}
        onCheckout={() => navigateToView('checkout')}
        onViewCartPage={() => navigateToView('cart')}
        onWhatsAppCheckout={() => handleOpenCartWhatsApp()}
      />

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onViewFullDetail={handleSelectProduct}
      />

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectProduct={handleSelectProduct}
      />

      <OrderWhatsAppModal
        isOpen={isWhatsAppModalOpen}
        onClose={() => setIsWhatsAppModalOpen(false)}
        singleProduct={modalSingleProduct}
        singleBox={modalSingleBox}
        cartItems={isCartMode ? cart : undefined}
        customTotal={isCartMode ? cartTotal : undefined}
      />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <StoreProvider>
          <ToastProvider>
            <AppContent />
          </ToastProvider>
        </StoreProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
