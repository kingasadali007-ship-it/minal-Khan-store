import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  writeBatch,
  query,
  where,
  limit,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import { firestoreTracker } from '../utils/firestoreDebug';
import {
  CACHE_KEYS,
  STORE_CACHE_TTL_MS,
  ORDERS_CACHE_TTL_MS,
  readTimedCache,
  writeTimedCache,
  readSessionTimedCache,
  writeSessionTimedCache,
} from '../utils/storeCache';
import {
  Product,
  Category,
  Occasion,
  GiftBox,
  CartItem,
  CustomGiftBox,
  Order,
  OrderStatus,
  PaymentStatus,
  PaymentHistoryEntry,
  StoreSettings,
  HeroBanner,
  HomepageSectionConfig,
  CustomerReview,
  BlogPost,
  FAQItem,
  Coupon,
  UserProfile,
  NewsletterSubscriber,
} from '../types';
import {
  DEFAULT_STORE_SETTINGS,
  INITIAL_CATEGORIES,
  INITIAL_OCCASIONS,
  INITIAL_REVIEWS,
  INITIAL_BLOGS,
  INITIAL_FAQS,
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_ANIMATION_SETTINGS,
  DEFAULT_PROMO_BANNER,
  DEFAULT_SPONSORED_AD,
  DEFAULT_PAYMENT_GATEWAYS,
  DEFAULT_SIMPLE_PAYMENTS,
  DEFAULT_POLICIES,
} from '../utils/seedData';
import { useAuth } from './AuthContext';

export type FirestoreConnectionStatus = 'ONLINE' | 'CONNECTING' | 'OFFLINE / TEMPORARILY UNAVAILABLE';

interface StoreContextType {
  products: Product[];
  categories: Category[];
  occasions: Occasion[];
  giftBoxes: GiftBox[];
  orders: Order[];
  storeSettings: StoreSettings;
  reviews: CustomerReview[];
  blogs: BlogPost[];
  faqs: FAQItem[];
  coupons: Coupon[];
  customers: UserProfile[];
  loadCustomersDirectory: () => Promise<void>;
  newsletterSubscribers: NewsletterSubscriber[];
  loadNewsletterSubscribers: () => Promise<void>;
  subscribeNewsletter: (email: string, source?: string) => Promise<void>;
  deleteNewsletterSubscriber: (id: string) => Promise<void>;
  recentlyViewedIds: string[];
  trackProductView: (productId: string) => void;
  loading: boolean;
  firestoreError: string | null;
  quotaExceeded: boolean;
  firestoreUpgradeUrl: string;
  firestoreConnectionStatus: FirestoreConnectionStatus;
  isTemporarilyUnavailable: boolean;
  connectionNotice: string | null;
  
  // Cart
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number, variants?: { size?: string; color?: string }) => void;
  addCustomBoxToCart: (customBox: CustomGiftBox) => void;
  updateCartQuantity: (itemId: string, quantity: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  cartSubtotal: number;
  cartDeliveryFee: number;
  cartTotal: number;
  cartItemsCount: number;

  // Wishlist
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;

  // WhatsApp Order & Support
  generateWhatsAppOrderUrl: (options: {
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    city?: string;
    instructions?: string;
    cartItems?: CartItem[];
    singleProduct?: { product: Product; quantity: number };
    singleBox?: CustomGiftBox;
  }) => string;
  submitOrder: (orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt'>) => Promise<string>;

  // Admin Actions: Products
  addProduct: (product: Omit<Product, 'id'>) => Promise<string>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  updateStock: (productId: string, newStock: number) => Promise<void>;
  saveProduct: (product: Omit<Product, 'id'>, id?: string) => Promise<string>;
  deleteProductItem: (id: string) => Promise<void>;
  
  // Admin Actions: Categories
  addCategory: (cat: Omit<Category, 'id'>) => Promise<string>;
  updateCategory: (id: string, updates: Partial<Category>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  saveCategory: (cat: Omit<Category, 'id'>, id?: string) => Promise<string>;
  deleteCategoryItem: (id: string) => Promise<void>;

  // Admin Actions: Occasions
  addOccasion: (occ: Omit<Occasion, 'id'>) => Promise<string>;
  updateOccasion: (id: string, updates: Partial<Occasion>) => Promise<void>;
  deleteOccasion: (id: string) => Promise<void>;
  saveOccasion: (occ: Omit<Occasion, 'id'>, id?: string) => Promise<string>;
  deleteOccasionItem: (id: string) => Promise<void>;

  // Admin Actions: Gift Boxes
  addGiftBox: (box: Omit<GiftBox, 'id'>) => Promise<string>;
  updateGiftBox: (id: string, updates: Partial<GiftBox>) => Promise<void>;
  deleteGiftBox: (id: string) => Promise<void>;
  saveGiftBox: (box: Omit<GiftBox, 'id'>, id?: string) => Promise<string>;
  deleteGiftBoxItem: (id: string) => Promise<void>;

  // Admin Actions: Hero Banners
  addHeroBanner: (banner: Omit<HeroBanner, 'id'>) => Promise<void>;
  updateHeroBanner: (id: string, updates: Partial<HeroBanner>) => Promise<void>;
  deleteHeroBanner: (id: string) => Promise<void>;

  // Admin Actions: Homepage Sections
  updateHomepageSections: (sections: HomepageSectionConfig[]) => Promise<void>;
  toggleHomepageSection: (id: string, isEnabled: boolean) => Promise<void>;
  updateHomepageSectionConfig: (id: string, updates: Partial<HomepageSectionConfig>) => Promise<void>;

  // Reviews
  addCustomerReview: (review: Omit<CustomerReview, 'id' | 'date' | 'isApproved'>) => Promise<string>;
  updateReviewStatus: (id: string, isApproved: boolean) => Promise<void>;
  toggleFeatureReview: (id: string, isFeatured: boolean) => Promise<void>;
  deleteCustomerReview: (id: string) => Promise<void>;

  // Blog Posts
  addBlogPost: (post: Omit<BlogPost, 'id' | 'date'>) => Promise<string>;
  updateBlogPost: (id: string, updates: Partial<BlogPost>) => Promise<void>;
  deleteBlogPost: (id: string) => Promise<void>;

  // FAQs
  addFAQItem: (faq: Omit<FAQItem, 'id'>) => Promise<string>;
  updateFAQItem: (id: string, updates: Partial<FAQItem>) => Promise<void>;
  deleteFAQItem: (id: string) => Promise<void>;

  // Coupons
  addCoupon: (coupon: Omit<Coupon, 'id'>) => Promise<string>;
  updateCoupon: (id: string, updates: Partial<Coupon>) => Promise<void>;
  deleteCoupon: (id: string) => Promise<void>;
  validateCoupon: (code: string, orderSubtotal: number) => { valid: boolean; discount: number; coupon?: Coupon; message: string };

  // Order & Settings
  updateOrderStatus: (orderId: string, status: OrderStatus, trackingNumber?: string, courierPartner?: string, adminNotes?: string) => Promise<void>;
  updateOrderPayment: (orderId: string, paymentStatus: PaymentStatus, paymentNote: string, actorEmail?: string, nextOrderStatus?: OrderStatus) => Promise<void>;
  updateStoreSettings: (settings: Partial<StoreSettings>) => Promise<void>;
  updateSettings: (settings: Partial<StoreSettings>) => Promise<void>;
  refreshStoreData: () => Promise<void>;
  refreshOrders: () => Promise<void>;
  seedInitialDataIfEmpty: (forceReset?: boolean) => Promise<void>;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

function mergeStoreSettings(incoming: Partial<StoreSettings>): StoreSettings {
  return {
    ...DEFAULT_STORE_SETTINGS,
    ...incoming,
    defaultLanguage: 'en',
    bankDetails: {
      ...DEFAULT_STORE_SETTINGS.bankDetails!,
      ...(incoming.bankDetails || {}),
    },
    paymentGateways: {
      ...DEFAULT_PAYMENT_GATEWAYS,
      ...(incoming.paymentGateways || {}),
    },
    simplePayments: {
      easypaisa: {
        ...DEFAULT_SIMPLE_PAYMENTS.easypaisa,
        ...(incoming.simplePayments?.easypaisa || {}),
      },
      jazzcash: {
        ...DEFAULT_SIMPLE_PAYMENTS.jazzcash,
        ...(incoming.simplePayments?.jazzcash || {}),
      },
      bankTransfer: {
        ...DEFAULT_SIMPLE_PAYMENTS.bankTransfer,
        bankName:
          incoming.simplePayments?.bankTransfer?.bankName ??
          incoming.bankDetails?.bankName ??
          DEFAULT_SIMPLE_PAYMENTS.bankTransfer.bankName,
        accountTitle:
          incoming.simplePayments?.bankTransfer?.accountTitle ??
          incoming.bankDetails?.accountTitle ??
          DEFAULT_SIMPLE_PAYMENTS.bankTransfer.accountTitle,
        accountNumber:
          incoming.simplePayments?.bankTransfer?.accountNumber ??
          incoming.bankDetails?.accountNumber ??
          '',
        iban:
          incoming.simplePayments?.bankTransfer?.iban ??
          incoming.bankDetails?.iban ??
          '',
        instructions:
          incoming.simplePayments?.bankTransfer?.instructions ??
          incoming.bankDetails?.instructions ??
          DEFAULT_SIMPLE_PAYMENTS.bankTransfer.instructions,
      },
      receiptRequired:
        incoming.simplePayments?.receiptRequired ??
        incoming.bankDetails?.receiptRequired ??
        true,
    },
    animationSettings: {
      ...DEFAULT_ANIMATION_SETTINGS,
      ...(incoming.animationSettings || {}),
    },
    promoBanner: {
      ...DEFAULT_PROMO_BANNER,
      ...(incoming.promoBanner || {}),
    },
    sponsoredAd: {
      ...DEFAULT_SPONSORED_AD,
      ...(incoming.sponsoredAd || {}),
    },
    policies: {
      ...DEFAULT_POLICIES,
      ...(incoming.policies || {}),
    },
  };
}

function slimProduct(raw: Product): Product {
  const clean: Product = {
    id: raw.id,
    name: raw.name || 'Untitled Product',
    price: Number(raw.price) || 0,
    description: raw.description || '',
    category: raw.category || 'Gift Boxes',
    stock: Math.max(0, Number(raw.stock ?? 0)),
    imageUrl: raw.imageUrl || '',
    isActive: raw.isActive !== false,
  };
  if (raw.salePrice && Number(raw.salePrice) > 0) clean.salePrice = Number(raw.salePrice);
  if (raw.subcategory) clean.subcategory = raw.subcategory;
  if (raw.occasion) clean.occasion = raw.occasion;
  if (raw.seasonalCollection) clean.seasonalCollection = raw.seasonalCollection;
  if (raw.sku) clean.sku = raw.sku;
  if (raw.badge) clean.badge = raw.badge;
  if (raw.lowStockThreshold !== undefined) clean.lowStockThreshold = raw.lowStockThreshold;
  if (Array.isArray(raw.images) && raw.images.length > 0) clean.images = raw.images.filter(Boolean);
  if (Array.isArray(raw.tags) && raw.tags.length > 0) clean.tags = raw.tags.filter(Boolean);
  if (Array.isArray(raw.includedItems) && raw.includedItems.length > 0) clean.includedItems = raw.includedItems.filter(Boolean);
  if (Array.isArray(raw.sizes) && raw.sizes.length > 0) clean.sizes = raw.sizes.filter(Boolean);
  if (Array.isArray(raw.colors) && raw.colors.length > 0) clean.colors = raw.colors.filter(Boolean);
  if (Array.isArray(raw.specifications) && raw.specifications.length > 0) clean.specifications = raw.specifications;
  if (raw.isFeatured) clean.isFeatured = true;
  if (raw.isBestSeller) clean.isBestSeller = true;
  if (raw.isNewArrival) clean.isNewArrival = true;
  if (raw.isTrending) clean.isTrending = true;
  if (raw.isPersonalized) clean.isPersonalized = true;
  if (raw.isGiftBoxEligible) clean.isGiftBoxEligible = true;
  if (raw.isOnSale) clean.isOnSale = true;
  if (raw.rating) clean.rating = raw.rating;
  if (raw.reviewCount) clean.reviewCount = raw.reviewCount;
  if (raw.seoTitle) clean.seoTitle = raw.seoTitle;
  if (raw.seoDescription) clean.seoDescription = raw.seoDescription;
  if (raw.imageAlt) clean.imageAlt = raw.imageAlt;
  if (raw.createdAt) clean.createdAt = raw.createdAt;
  if (raw.updatedAt) clean.updatedAt = raw.updatedAt;
  return clean;
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, userProfile, updateCustomerProfile, isAdmin, loading: authLoading } = useAuth();

  // Products state — hydrated instantly from 15-min localStorage cache (falls back gracefully on quota/offline)
  const [products, setProducts] = useState<Product[]>(() => {
    const cached = readTimedCache<Product[]>(CACHE_KEYS.products);
    return cached && Array.isArray(cached.data) ? cached.data : [];
  });

  // Cleanup legacy localStorage cache keys if present
  useEffect(() => {
    try {
      localStorage.removeItem('minal_products_cache');
    } catch {
      // ignore
    }
  }, []);

  const [categories, setCategories] = useState<Category[]>(() => {
    const cached = readTimedCache<Category[]>(CACHE_KEYS.categories);
    if (cached && Array.isArray(cached.data) && cached.data.length > 0) return cached.data;
    return INITIAL_CATEGORIES.map((c, i) => ({ ...c, id: `cat_${i + 1}` }));
  });
  const [occasions, setOccasions] = useState<Occasion[]>(() => {
    const cached = readTimedCache<Occasion[]>(CACHE_KEYS.occasions);
    if (cached && Array.isArray(cached.data) && cached.data.length > 0) return cached.data;
    return INITIAL_OCCASIONS.map((o, i) => ({ ...o, id: `occ_${i + 1}` }));
  });
  const [giftBoxes, setGiftBoxes] = useState<GiftBox[]>(() => {
    const cached = readTimedCache<GiftBox[]>(CACHE_KEYS.giftBoxes);
    if (cached && Array.isArray(cached.data)) return cached.data;
    try {
      const saved = localStorage.getItem('minal_gift_boxes_cache');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.filter((b: GiftBox) => b.id && !['box_1', 'box_2', 'box_3'].includes(b.id));
        }
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [orders, setOrders] = useState<Order[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => {
    const cached = readTimedCache<StoreSettings>(CACHE_KEYS.settings);
    return cached?.data ? mergeStoreSettings(cached.data) : DEFAULT_STORE_SETTINGS;
  });
  const [reviews, setReviews] = useState<CustomerReview[]>(() => {
    const cached = readTimedCache<CustomerReview[]>(CACHE_KEYS.reviews);
    return cached && Array.isArray(cached.data) && cached.data.length > 0
      ? cached.data
      : INITIAL_REVIEWS;
  });
  const [blogs, setBlogs] = useState<BlogPost[]>(() => {
    const cached = readTimedCache<BlogPost[]>(CACHE_KEYS.blogs);
    return cached && Array.isArray(cached.data) && cached.data.length > 0
      ? cached.data
      : INITIAL_BLOGS;
  });
  const [faqs, setFaqs] = useState<FAQItem[]>(() => {
    const cached = readTimedCache<FAQItem[]>(CACHE_KEYS.faqs);
    return cached && Array.isArray(cached.data) && cached.data.length > 0
      ? cached.data
      : INITIAL_FAQS;
  });
  const [coupons, setCoupons] = useState<Coupon[]>(() => {
    const cached = readTimedCache<Coupon[]>(CACHE_KEYS.coupons);
    return cached && Array.isArray(cached.data) ? cached.data : [];
  });
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [newsletterSubscribers, setNewsletterSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('mk_recently_viewed');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  // If we already have fresh cached products, skip showing a blocking loading skeleton
  const [loading, setLoading] = useState<boolean>(() => {
    const cached = readTimedCache<Product[]>(CACHE_KEYS.products);
    return !cached || !Array.isArray(cached.data);
  });
  const [firestoreError, setFirestoreError] = useState<string | null>(null);
  const [firestoreConnectionStatus, setFirestoreConnectionStatus] = useState<FirestoreConnectionStatus>('ONLINE');
  const [connectionNotice, setConnectionNotice] = useState<string | null>(null);

  const isTemporarilyUnavailable = firestoreConnectionStatus === 'OFFLINE / TEMPORARILY UNAVAILABLE';

  const markOnline = () => {
    setFirestoreConnectionStatus('ONLINE');
    setConnectionNotice(null);
  };

  const handleListenerNotice = (colName: string, error: any) => {
    const errMsg = error?.message || String(error);
    const errCode = error?.code || '';
    const isUnavailable =
      errCode === 'unavailable' ||
      errMsg.toLowerCase().includes('unavailable') ||
      errMsg.toLowerCase().includes('could not reach cloud firestore') ||
      errMsg.toLowerCase().includes('transport errored') ||
      errMsg.toLowerCase().includes('offline mode');

    const isQuota =
      errCode === 'resource-exhausted' ||
      errMsg.toLowerCase().includes('resource-exhausted') ||
      errMsg.toLowerCase().includes('quota') ||
      errMsg.toLowerCase().includes('read units');

    if (isQuota) {
      setFirestoreError(
        'Daily Firestore read limit reached. Showing cached storefront data — quota resets at midnight Pacific.'
      );
      setFirestoreConnectionStatus('OFFLINE / TEMPORARILY UNAVAILABLE');
      setConnectionNotice(
        'Serving cached catalog data while Firestore read quota resets at midnight Pacific.'
      );
    } else if (isUnavailable) {
      setFirestoreConnectionStatus('OFFLINE / TEMPORARILY UNAVAILABLE');
      setConnectionNotice(
        'Operating in cached mode while Firestore reconnects.'
      );
    } else {
      console.warn(`Firestore ${colName} notice:`, errMsg);
    }
  };

  // Listen to browser network changes to anticipate Firestore connectivity
  useEffect(() => {
    const handleOnline = () => {
      setFirestoreConnectionStatus((prev) => (prev === 'OFFLINE / TEMPORARILY UNAVAILABLE' ? 'CONNECTING' : prev));
    };
    const handleOffline = () => {
      setFirestoreConnectionStatus('OFFLINE / TEMPORARILY UNAVAILABLE');
      setConnectionNotice('Device network is offline. Firestore client is operating in offline mode.');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const quotaExceeded = Boolean(
    firestoreError &&
      (firestoreError.toLowerCase().includes('quota') ||
        firestoreError.toLowerCase().includes('resource-exhausted') ||
        firestoreError.toLowerCase().includes('read units'))
  );

  const firestoreUpgradeUrl =
    'https://console.firebase.google.com/project/gen-lang-client-0020252580/firestore/databases/ai-studio-a24d489b-c489-4454-b16b-9da9c19c4374/data?openUpgradeDialog=true';

  // Cart state persisted locally
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('minal_gift_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('minal_gift_cart', JSON.stringify(cart));
  }, [cart]);

  // Wishlist state
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('minal_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (userProfile?.wishlist) {
      setWishlist(userProfile.wishlist);
    }
  }, [userProfile]);

  // One-time bounded storefront data loader with 15-minute localStorage TTL caching.
  // ZERO onSnapshot listeners on the public storefront — eliminates continuous polling & read quota burn.
  const loadStorefrontData = async (forceRefresh = false) => {
    const fetchSettings = async () => {
      const cached = readTimedCache<StoreSettings>(CACHE_KEYS.settings, STORE_CACHE_TTL_MS);
      if (!forceRefresh && cached && !cached.expired) return;
      try {
        firestoreTracker.logRead({
          collection: 'store_settings',
          operation: 'getDoc',
          caller: 'StoreContext:storeSettingsFetch',
          docCount: 1,
        });
        const snap = await getDoc(doc(db, 'store_settings', 'main'));
        if (snap.exists()) {
          const merged = mergeStoreSettings(snap.data() as Partial<StoreSettings>);
          setStoreSettings(merged);
          writeTimedCache(CACHE_KEYS.settings, merged);
        }
        markOnline();
      } catch (err) {
        handleListenerNotice('store_settings', err);
      }
    };

    const fetchProducts = async () => {
      const cached = readTimedCache<Product[]>(CACHE_KEYS.products, STORE_CACHE_TTL_MS);
      if (!forceRefresh && cached && !cached.expired) {
        setLoading(false);
        return;
      }
      try {
        firestoreTracker.logRead({
          collection: 'products',
          operation: 'getDocs',
          caller: 'StoreContext:productsFetch',
        });
        const snap = await getDocs(query(collection(db, 'products'), limit(120)));
        const prods: Product[] = [];
        snap.forEach((docSnap) => {
          prods.push(slimProduct({ id: docSnap.id, ...(docSnap.data() as Omit<Product, 'id'>) }));
        });
        setProducts(prods);
        writeTimedCache(CACHE_KEYS.products, prods);
        setFirestoreError(null);
        markOnline();
      } catch (err) {
        handleListenerNotice('products', err);
        // Keep stale cached products cleanly if quota exceeded or offline
      } finally {
        setLoading(false);
      }
    };

    const fetchCategories = async () => {
      const cached = readTimedCache<Category[]>(CACHE_KEYS.categories, STORE_CACHE_TTL_MS);
      if (!forceRefresh && cached && !cached.expired) return;
      try {
        firestoreTracker.logRead({
          collection: 'categories',
          operation: 'getDocs',
          caller: 'StoreContext:auxiliaryInit',
        });
        const catSnap = await getDocs(query(collection(db, 'categories'), limit(40)));
        if (!catSnap.empty) {
          const cats: Category[] = [];
          catSnap.forEach((docSnap) => {
            cats.push({ id: docSnap.id, ...(docSnap.data() as Omit<Category, 'id'>) });
          });
          setCategories(cats);
          writeTimedCache(CACHE_KEYS.categories, cats);
        }
      } catch (err) {
        handleListenerNotice('categories', err);
      }
    };

    const fetchOccasions = async () => {
      const cached = readTimedCache<Occasion[]>(CACHE_KEYS.occasions, STORE_CACHE_TTL_MS);
      if (!forceRefresh && cached && !cached.expired) return;
      try {
        firestoreTracker.logRead({
          collection: 'occasions',
          operation: 'getDocs',
          caller: 'StoreContext:auxiliaryInit',
        });
        const occSnap = await getDocs(query(collection(db, 'occasions'), limit(30)));
        if (!occSnap.empty) {
          const occs: Occasion[] = [];
          occSnap.forEach((docSnap) => {
            occs.push({ id: docSnap.id, ...(docSnap.data() as Omit<Occasion, 'id'>) });
          });
          setOccasions(occs);
          writeTimedCache(CACHE_KEYS.occasions, occs);
        }
      } catch (err) {
        handleListenerNotice('occasions', err);
      }
    };

    const fetchGiftBoxes = async () => {
      const cached = readTimedCache<GiftBox[]>(CACHE_KEYS.giftBoxes, STORE_CACHE_TTL_MS);
      if (!forceRefresh && cached && !cached.expired) return;
      try {
        firestoreTracker.logRead({
          collection: 'gift_boxes',
          operation: 'getDocs',
          caller: 'StoreContext:auxiliaryInit',
        });
        const boxSnap = await getDocs(query(collection(db, 'gift_boxes'), limit(30)));
        if (!boxSnap.empty) {
          const boxes: GiftBox[] = [];
          boxSnap.forEach((docSnap) => {
            boxes.push({ id: docSnap.id, ...(docSnap.data() as Omit<GiftBox, 'id'>) });
          });
          setGiftBoxes(boxes);
          writeTimedCache(CACHE_KEYS.giftBoxes, boxes);
        }
      } catch (err) {
        handleListenerNotice('gift_boxes', err);
      }
    };

    const fetchReviews = async () => {
      const cached = readTimedCache<CustomerReview[]>(CACHE_KEYS.reviews, STORE_CACHE_TTL_MS);
      if (!forceRefresh && cached && !cached.expired) return;
      try {
        firestoreTracker.logRead({
          collection: 'reviews',
          operation: 'getDocs',
          caller: 'StoreContext:auxiliaryInit',
        });
        const revSnap = await getDocs(query(collection(db, 'reviews'), limit(60)));
        if (!revSnap.empty) {
          const revs: CustomerReview[] = [];
          revSnap.forEach((docSnap) => {
            revs.push({ id: docSnap.id, ...(docSnap.data() as Omit<CustomerReview, 'id'>) });
          });
          setReviews(revs);
          writeTimedCache(CACHE_KEYS.reviews, revs);
        }
      } catch (err) {
        handleListenerNotice('reviews', err);
      }
    };

    const fetchBlogs = async () => {
      const cached = readTimedCache<BlogPost[]>(CACHE_KEYS.blogs, STORE_CACHE_TTL_MS);
      if (!forceRefresh && cached && !cached.expired) return;
      try {
        firestoreTracker.logRead({
          collection: 'blogs',
          operation: 'getDocs',
          caller: 'StoreContext:auxiliaryInit',
        });
        const blogSnap = await getDocs(query(collection(db, 'blogs'), limit(30)));
        if (!blogSnap.empty) {
          const blgs: BlogPost[] = [];
          blogSnap.forEach((docSnap) => {
            blgs.push({ id: docSnap.id, ...(docSnap.data() as Omit<BlogPost, 'id'>) });
          });
          setBlogs(blgs);
          writeTimedCache(CACHE_KEYS.blogs, blgs);
        }
      } catch (err) {
        handleListenerNotice('blogs', err);
      }
    };

    const fetchFaqs = async () => {
      const cached = readTimedCache<FAQItem[]>(CACHE_KEYS.faqs, STORE_CACHE_TTL_MS);
      if (!forceRefresh && cached && !cached.expired) return;
      try {
        firestoreTracker.logRead({
          collection: 'faqs',
          operation: 'getDocs',
          caller: 'StoreContext:auxiliaryInit',
        });
        const faqSnap = await getDocs(query(collection(db, 'faqs'), limit(40)));
        if (!faqSnap.empty) {
          const fqs: FAQItem[] = [];
          faqSnap.forEach((docSnap) => {
            fqs.push({ id: docSnap.id, ...(docSnap.data() as Omit<FAQItem, 'id'>) });
          });
          fqs.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
          setFaqs(fqs);
          writeTimedCache(CACHE_KEYS.faqs, fqs);
        }
      } catch (err) {
        handleListenerNotice('faqs', err);
      }
    };

    const fetchCoupons = async () => {
      const cached = readTimedCache<Coupon[]>(CACHE_KEYS.coupons, STORE_CACHE_TTL_MS);
      if (!forceRefresh && cached && !cached.expired) return;
      try {
        firestoreTracker.logRead({
          collection: 'coupons',
          operation: 'getDocs',
          caller: 'StoreContext:auxiliaryInit',
        });
        const couponSnap = await getDocs(query(collection(db, 'coupons'), limit(40)));
        if (!couponSnap.empty) {
          const list: Coupon[] = [];
          couponSnap.forEach((docSnap) => {
            list.push({ id: docSnap.id, ...(docSnap.data() as Omit<Coupon, 'id'>) });
          });
          setCoupons(list);
          writeTimedCache(CACHE_KEYS.coupons, list);
        }
      } catch (err) {
        handleListenerNotice('coupons', err);
      }
    };

    await Promise.allSettled([
      fetchSettings(),
      fetchProducts(),
      fetchCategories(),
      fetchOccasions(),
      fetchGiftBoxes(),
      fetchReviews(),
      fetchBlogs(),
      fetchFaqs(),
      fetchCoupons(),
    ]);
  };

  useEffect(() => {
    loadStorefrontData(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshStoreData = async () => {
    await loadStorefrontData(true);
  };

  // Sync global animation preference to root HTML element
  useEffect(() => {
    const enabled = storeSettings.animationSettings?.enabled !== false;
    if (enabled) {
      document.documentElement.classList.remove('mk-no-motion');
    } else {
      document.documentElement.classList.add('mk-no-motion');
    }
  }, [storeSettings.animationSettings?.enabled]);

  // Sync Admin Brand & Theme gold palette and display typography to CSS custom properties
  useEffect(() => {
    const brand = storeSettings.brandSettings;
    const tone = brand?.goldTone || 'champagne';
    const font = brand?.displayFont || 'Cinzel';
    const root = document.documentElement;

    const paletteMap = {
      champagne: {
        gold: '#d89682',
        light: '#f5c7b8',
        dark: '#9e5b49',
        shadow: '#4e2b22',
      },
      classic: {
        gold: '#d89682',
        light: '#f5c7b8',
        dark: '#9e5b49',
        shadow: '#4e2b22',
      },
      antique: {
        gold: '#b76e5a',
        light: '#e5a998',
        dark: '#7d4436',
        shadow: '#381e18',
      },
    } as const;

    const activePalette = paletteMap[tone] || paletteMap.champagne;
    root.style.setProperty('--mk-gold', activePalette.gold);
    root.style.setProperty('--mk-gold-light', activePalette.light);
    root.style.setProperty('--mk-gold-dark', activePalette.dark);
    root.style.setProperty('--mk-gold-shadow', activePalette.shadow);
    root.style.setProperty('--font-display', `'${font}', Georgia, serif`);
  }, [storeSettings.brandSettings?.goldTone, storeSettings.brandSettings?.displayFont]);

  // On-demand customer directory fetch (called ONLY when admin opens Customers tab)
  const loadCustomersDirectory = async () => {
    try {
      firestoreTracker.logRead({
        collection: 'users',
        operation: 'getDocs',
        caller: 'AdminDashboard:customersTab',
      });
      const snap = await getDocs(query(collection(db, 'users'), limit(150)));
      const list: UserProfile[] = [];
      snap.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...(docSnap.data() as Omit<UserProfile, 'id'>) });
      });
      setCustomers(list);
    } catch (err) {
      console.warn('Could not load customers directory:', err);
    }
  };

  // On-demand newsletter subscribers fetch (called ONLY when admin opens Newsletter tab)
  const loadNewsletterSubscribers = async () => {
    try {
      firestoreTracker.logRead({
        collection: 'newsletter_subscribers',
        operation: 'getDocs',
        caller: 'AdminDashboard:newsletterTab',
      });
      const snap = await getDocs(query(collection(db, 'newsletter_subscribers'), limit(100)));
      const list: NewsletterSubscriber[] = [];
      snap.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...(docSnap.data() as Omit<NewsletterSubscriber, 'id'>) });
      });
      list.sort(
        (a, b) =>
          (new Date(b.subscribedAt || 0).getTime() || 0) -
          (new Date(a.subscribedAt || 0).getTime() || 0)
      );
      setNewsletterSubscribers(list);
    } catch (err) {
      console.warn('Could not load newsletter subscribers:', err);
    }
  };

  const subscribeNewsletter = async (rawEmail: string, source = 'homepage') => {
    const email = rawEmail.trim().toLowerCase();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email) || email.length > 160) {
      throw new Error('Please enter a valid email address.');
    }
    const safeId = `sub_${email.replace(/[^a-z0-9]/g, '_').slice(0, 110)}`;
    const payload: Omit<NewsletterSubscriber, 'id'> = {
      email,
      subscribedAt: new Date().toISOString(),
      source,
    };
    await setDoc(doc(db, 'newsletter_subscribers', safeId), payload);
  };

  const deleteNewsletterSubscriber = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'newsletter_subscribers', id));
      setNewsletterSubscribers((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `newsletter_subscribers/${id}`);
    }
  };

  // Local-only Recently Viewed tracker (zero Firestore reads)
  const trackProductView = (productId: string) => {
    if (!productId) return;
    setRecentlyViewedIds((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 10);
      try {
        localStorage.setItem('mk_recently_viewed', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // One-time bounded Orders fetch (ZERO onSnapshot listeners):
  // - Guests use localStorage only (0 Firestore reads).
  // - Signed-in customers use sessionStorage 5-min cache + getDocs(limit(25)).
  // - Admins use sessionStorage 5-min cache + getDocs(limit(60)) with manual refreshOrders().
  const ordersSubActiveRef = React.useRef<string | null>(null);

  const loadOrdersOnce = async (forceRefresh = false) => {
    if (!isAdmin && !user?.uid) {
      try {
        const guestSaved = localStorage.getItem('minal_guest_orders');
        setOrders(guestSaved ? JSON.parse(guestSaved) : []);
      } catch {
        setOrders([]);
      }
      return;
    }

    const cacheKey = `${CACHE_KEYS.userOrdersPrefix}${isAdmin ? 'admin' : user?.uid}`;
    const cached = readSessionTimedCache<Order[]>(cacheKey, ORDERS_CACHE_TTL_MS);
    if (cached && Array.isArray(cached.data)) {
      setOrders(cached.data);
      if (!forceRefresh && !cached.expired) return;
    }

    try {
      const q = isAdmin
        ? query(collection(db, 'orders'), limit(60))
        : query(collection(db, 'orders'), where('userId', '==', user!.uid), limit(25));
      firestoreTracker.logRead({
        collection: 'orders',
        operation: 'getDocs',
        caller: isAdmin ? 'StoreContext:adminOrders' : 'StoreContext:userOrders',
      });
      const snap = await getDocs(q);
      const ords: Order[] = [];
      snap.forEach((docSnap) => {
        ords.push({ id: docSnap.id, ...(docSnap.data() as Omit<Order, 'id'>) });
      });
      ords.sort(
        (a, b) =>
          (new Date(b.createdAt || 0).getTime() || 0) -
          (new Date(a.createdAt || 0).getTime() || 0)
      );
      setOrders(ords);
      writeSessionTimedCache(cacheKey, ords);
      markOnline();
    } catch (error) {
      handleListenerNotice('orders', error);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    const subKey = isAdmin ? 'admin' : user?.uid ? `user_${user.uid}` : 'guest';
    if (ordersSubActiveRef.current === subKey) return;
    ordersSubActiveRef.current = subKey;
    loadOrdersOnce(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isAdmin, user?.uid]);

  const refreshOrders = async () => {
    await loadOrdersOnce(true);
  };

  // Manual administrative seed function (DO NOT run automatically on render)
  // NOTE: Products are strictly excluded - real Firestore catalog is never overwritten or seeded with demo items.
  const seedInitialDataIfEmpty = async (forceReset = false) => {
    try {
      const catSnap = await getDocs(collection(db, 'categories'));
      if (catSnap.empty || forceReset) {
        const batch = writeBatch(db);
        INITIAL_CATEGORIES.forEach((cat) => {
          const docRef = doc(collection(db, 'categories'));
          batch.set(docRef, { ...cat, id: docRef.id });
        });
        await batch.commit();
      }

      const occSnap = await getDocs(collection(db, 'occasions'));
      if (occSnap.empty || forceReset) {
        const batch = writeBatch(db);
        INITIAL_OCCASIONS.forEach((occ) => {
          const docRef = doc(collection(db, 'occasions'));
          batch.set(docRef, { ...occ, id: docRef.id });
        });
        await batch.commit();
      }

      const revSnap = await getDocs(collection(db, 'reviews'));
      if (revSnap.empty || forceReset) {
        const batch = writeBatch(db);
        INITIAL_REVIEWS.forEach((rev) => {
          const docRef = doc(collection(db, 'reviews'));
          batch.set(docRef, { ...rev, id: docRef.id });
        });
        await batch.commit();
      }

      const blogSnap = await getDocs(collection(db, 'blogs'));
      if (blogSnap.empty || forceReset) {
        const batch = writeBatch(db);
        INITIAL_BLOGS.forEach((blog) => {
          const docRef = doc(collection(db, 'blogs'));
          batch.set(docRef, { ...blog, id: docRef.id });
        });
        await batch.commit();
      }

      const faqSnap = await getDocs(collection(db, 'faqs'));
      if (faqSnap.empty || forceReset) {
        const batch = writeBatch(db);
        INITIAL_FAQS.forEach((faq) => {
          const docRef = doc(collection(db, 'faqs'));
          batch.set(docRef, { ...faq, id: docRef.id });
        });
        await batch.commit();
      }

      // Seed store settings document if missing or forced
      const settingRef = doc(db, 'store_settings', 'main');
      if (forceReset) {
        await setDoc(settingRef, {
          ...DEFAULT_STORE_SETTINGS,
          isInitialized: true,
          updatedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.warn('Seed operation notice:', err);
    }
  };

  // Cart operations (variant-aware)
  const addToCart = (
    product: Product,
    quantity = 1,
    variants?: { size?: string; color?: string }
  ) => {
    const selectedSize = variants?.size?.trim() || undefined;
    const selectedColor = variants?.color?.trim() || undefined;

    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (item) =>
          item.type === 'product' &&
          item.product.id === product.id &&
          (item.selectedSize || undefined) === selectedSize &&
          (item.selectedColor || undefined) === selectedColor
      );
      if (existingIdx > -1) {
        const updated = [...prev];
        const currentQty = updated[existingIdx].quantity;
        const newQty = Math.min(product.stock, currentQty + quantity);
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: newQty,
        };
        return updated;
      } else {
        const initialQty = Math.min(product.stock, Math.max(1, quantity));
        return [
          ...prev,
          {
            type: 'product',
            id: `prod_${product.id}_${selectedSize || 'std'}_${selectedColor || 'std'}_${Date.now()}`,
            product,
            quantity: initialQty,
            ...(selectedSize ? { selectedSize } : {}),
            ...(selectedColor ? { selectedColor } : {}),
          },
        ];
      }
    });
  };

  const addCustomBoxToCart = (customBox: CustomGiftBox) => {
    setCart((prev) => [
      ...prev,
      {
        type: 'custom_box',
        id: customBox.id || `custom_box_${Date.now()}`,
        customBox,
        quantity: 1,
      },
    ]);
  };

  const updateCartQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          if (item.type === 'product') {
            const capped = Math.min(item.product.stock, quantity);
            return { ...item, quantity: capped };
          }
          return { ...item, quantity };
        }
        return item;
      })
    );
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== itemId));
  };

  const clearCart = () => {
    setCart([]);
  };

  // Cart financial calculations
  const cartSubtotal = cart.reduce((acc, item) => {
    if (item.type === 'product') {
      const activePrice = item.product.salePrice ?? item.product.price;
      return acc + activePrice * item.quantity;
    } else {
      return acc + item.customBox.boxTotal * item.quantity;
    }
  }, 0);

  const isFreeDelivery =
    storeSettings.freeDeliveryThreshold > 0 &&
    cartSubtotal >= storeSettings.freeDeliveryThreshold;

  const cartDeliveryFee = cart.length === 0 ? 0 : isFreeDelivery ? 0 : storeSettings.deliveryCharges;
  const cartTotal = cartSubtotal + cartDeliveryFee;
  const cartItemsCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  // Wishlist operations
  const toggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      let next: string[];
      if (prev.includes(productId)) {
        next = prev.filter((id) => id !== productId);
      } else {
        next = [...prev, productId];
      }
      localStorage.setItem('minal_wishlist', JSON.stringify(next));
      if (user) {
        updateCustomerProfile({ wishlist: next }).catch(console.error);
      }
      return next;
    });
  };

  const isInWishlist = (productId: string) => wishlist.includes(productId);

  // WhatsApp Order generator - strictly uses dynamic storeSettings.whatsappNumber
  const generateWhatsAppOrderUrl = (options: {
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    city?: string;
    instructions?: string;
    cartItems?: CartItem[];
    singleProduct?: { product: Product; quantity: number };
    singleBox?: CustomGiftBox;
  }) => {
    const rawNumber = storeSettings.whatsappNumber.replace(/[^0-9]/g, '');
    const targetPhone = rawNumber || '923001234567';

    let message = `*${storeSettings.storeName.toUpperCase()}*\n`;
    message += `_${storeSettings.tagline}_\n\n`;
    message += `🌟 *NEW GIFT ORDER REQUEST*\n`;
    message += `------------------------------\n`;
    message += `👤 *Customer Name:* ${options.customerName || 'Valued Customer'}\n`;
    message += `📞 *Phone:* ${options.customerPhone}\n`;
    message += `📍 *Delivery Address:* ${options.customerAddress}`;
    if (options.city) message += `, ${options.city}`;
    message += `\n`;

    if (options.instructions?.trim()) {
      message += `📝 *Instructions:* ${options.instructions}\n`;
    }

    message += `\n📦 *ORDER DETAILS:*\n`;

    let subtotal = 0;

    // Case 1: Single Product
    if (options.singleProduct) {
      const p = options.singleProduct.product;
      const unitPrice = p.salePrice ?? p.price;
      const lineTotal = unitPrice * options.singleProduct.quantity;
      subtotal += lineTotal;
      message += `• *${p.name}*\n`;
      message += `  Qty: ${options.singleProduct.quantity} x Rs. ${unitPrice.toLocaleString()} = Rs. ${lineTotal.toLocaleString()}\n`;
    }

    // Case 2: Single Custom Gift Box
    else if (options.singleBox) {
      const b = options.singleBox;
      subtotal += b.boxTotal;
      message += `🎁 *CUSTOM GIFT BOX: ${b.box.name}*\n`;
      message += `  • Box Base: Rs. ${b.box.price.toLocaleString()}\n`;
      message += `  • Ribbon: ${b.ribbonColor}\n`;
      if (b.giftMessage.recipient) message += `  • To: ${b.giftMessage.recipient}\n`;
      if (b.giftMessage.sender) message += `  • From: ${b.giftMessage.sender}\n`;
      if (b.giftMessage.message) message += `  • Card Message: "${b.giftMessage.message}"\n`;
      message += `  • *Included Items:*\n`;
      b.items.forEach((item, idx) => {
        const itemPrice = item.product.salePrice ?? item.product.price;
        message += `    ${idx + 1}. ${item.product.name} (Qty: ${item.quantity}) - Rs. ${(itemPrice * item.quantity).toLocaleString()}\n`;
      });
      message += `  *Box Total:* Rs. ${b.boxTotal.toLocaleString()}\n`;
    }

    // Case 3: Cart Items
    else if (options.cartItems && options.cartItems.length > 0) {
      options.cartItems.forEach((item, i) => {
        if (item.type === 'product') {
          const unitPrice = item.product.salePrice ?? item.product.price;
          const lineTotal = unitPrice * item.quantity;
          subtotal += lineTotal;
          message += `${i + 1}. *${item.product.name}*\n`;
          message += `   Qty: ${item.quantity} x Rs. ${unitPrice.toLocaleString()} = Rs. ${lineTotal.toLocaleString()}\n`;
        } else {
          const b = item.customBox;
          const lineTotal = b.boxTotal * item.quantity;
          subtotal += lineTotal;
          message += `${i + 1}. 🎁 *Custom Gift Box: ${b.box.name}* (Qty: ${item.quantity})\n`;
          message += `   Ribbon: ${b.ribbonColor}\n`;
          if (b.giftMessage.recipient) message += `   To: ${b.giftMessage.recipient} | From: ${b.giftMessage.sender || 'Anonymous'}\n`;
          if (b.giftMessage.message) message += `   Note: "${b.giftMessage.message}"\n`;
          message += `   Items: ${b.items.map((it) => `${it.product.name} (x${it.quantity})`).join(', ')}\n`;
          message += `   Total: Rs. ${lineTotal.toLocaleString()}\n`;
        }
      });
    }

    const isFree = storeSettings.freeDeliveryThreshold > 0 && subtotal >= storeSettings.freeDeliveryThreshold;
    const deliveryFee = subtotal === 0 ? 0 : isFree ? 0 : storeSettings.deliveryCharges;
    const finalTotal = subtotal + deliveryFee;

    message += `------------------------------\n`;
    message += `💵 *Subtotal:* Rs. ${subtotal.toLocaleString()}\n`;
    message += `🚚 *Delivery Charges:* ${deliveryFee === 0 ? 'FREE' : `Rs. ${deliveryFee.toLocaleString()}`}\n`;
    message += `💰 *TOTAL AMOUNT:* Rs. ${finalTotal.toLocaleString()}\n`;
    message += `------------------------------\n`;
    message += `_Please confirm my order and share dispatch timing. Thank you!_`;

    return `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`;
  };

  // Submit Order to Firestore
  const submitOrder = async (orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt'>): Promise<string> => {
    try {
      const orderDocRef = doc(collection(db, 'orders'));
      const orderNumber = `MK-${Math.floor(100000 + Math.random() * 900000)}`;
      const fullOrder: Order = {
        ...orderData,
        id: orderDocRef.id,
        orderNumber,
        userId: user?.uid || orderData.userId || '',
        createdAt: new Date().toISOString(),
      };
      await setDoc(orderDocRef, fullOrder);

      // Local storage backup for guest instant tracking
      try {
        const guestSaved = JSON.parse(localStorage.getItem('minal_guest_orders') || '[]');
        localStorage.setItem('minal_guest_orders', JSON.stringify([fullOrder, ...guestSaved]));
      } catch {
        // ignore
      }
      setOrders((prev) => [fullOrder, ...prev.filter((o) => o.id !== fullOrder.id)]);

      return orderNumber;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'orders');
    }
  };

  // Admin Actions — compact documents (omit empty optional fields) & keep 15-min cache synchronized
  const addProduct = async (product: Omit<Product, 'id'>): Promise<string> => {
    try {
      const docRef = doc(collection(db, 'products'));
      const now = new Date().toISOString();
      const cleanProduct = slimProduct({
        ...product,
        id: docRef.id,
        sku: product.sku?.trim() || `MK-${Math.floor(1000 + Math.random() * 9000)}`,
        createdAt: now,
        updatedAt: now,
      } as Product);
      if (cleanProduct.salePrice && cleanProduct.salePrice > 0) {
        cleanProduct.isOnSale = true;
      }
      await setDoc(docRef, cleanProduct);
      setProducts((prev) => {
        const next = [cleanProduct, ...prev.filter((p) => p.id !== docRef.id)];
        writeTimedCache(CACHE_KEYS.products, next);
        return next;
      });
      return docRef.id;
    } catch (err) {
      console.warn('Firestore addProduct error:', err);
      handleFirestoreError(err, OperationType.CREATE, 'products');
      throw err;
    }
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    try {
      const docRef = doc(db, 'products', id);
      const cleanUpdates: Record<string, any> = {
        updatedAt: new Date().toISOString(),
      };
      Object.entries(updates).forEach(([key, value]) => {
        if (value !== undefined) {
          cleanUpdates[key] = value;
        }
      });
      await setDoc(docRef, cleanUpdates, { merge: true });
      setProducts((prev) => {
        const next = prev.map((p) => (p.id === id ? slimProduct({ ...p, ...cleanUpdates } as Product) : p));
        writeTimedCache(CACHE_KEYS.products, next);
        return next;
      });
    } catch (err) {
      console.warn('Firestore updateProduct error:', err);
      handleFirestoreError(err, OperationType.UPDATE, `products/${id}`);
      throw err;
    }
  };

  const deleteProduct = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'products', id));
      setProducts((prev) => {
        const next = prev.filter((p) => p.id !== id);
        writeTimedCache(CACHE_KEYS.products, next);
        return next;
      });
    } catch (err) {
      console.warn('Firestore deleteProduct error:', err);
      handleFirestoreError(err, OperationType.DELETE, `products/${id}`);
      throw err;
    }
  };

  const updateStock = async (productId: string, newStock: number) => {
    const safeStock = Math.max(0, newStock);
    await updateProduct(productId, { stock: safeStock });
  };

  const addCategory = async (cat: Omit<Category, 'id'>): Promise<string> => {
    try {
      const docRef = doc(collection(db, 'categories'));
      const newCat: Category = { ...cat, id: docRef.id };
      await setDoc(docRef, newCat);
      setCategories((prev) => {
        const next = [...prev.filter((c) => c.id !== docRef.id), newCat];
        writeTimedCache(CACHE_KEYS.categories, next);
        return next;
      });
      return docRef.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'categories');
      throw err;
    }
  };

  const updateCategory = async (id: string, updates: Partial<Category>) => {
    try {
      await updateDoc(doc(db, 'categories', id), updates);
      setCategories((prev) => {
        const next = prev.map((c) => (c.id === id ? { ...c, ...updates } : c));
        writeTimedCache(CACHE_KEYS.categories, next);
        return next;
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `categories/${id}`);
      throw err;
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'categories', id));
      setCategories((prev) => {
        const next = prev.filter((c) => c.id !== id);
        writeTimedCache(CACHE_KEYS.categories, next);
        return next;
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `categories/${id}`);
      throw err;
    }
  };

  const addOccasion = async (occ: Omit<Occasion, 'id'>): Promise<string> => {
    try {
      const docRef = doc(collection(db, 'occasions'));
      const newOcc: Occasion = { ...occ, id: docRef.id };
      await setDoc(docRef, newOcc);
      setOccasions((prev) => {
        const next = [...prev.filter((o) => o.id !== docRef.id), newOcc];
        writeTimedCache(CACHE_KEYS.occasions, next);
        return next;
      });
      return docRef.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'occasions');
      throw err;
    }
  };

  const updateOccasion = async (id: string, updates: Partial<Occasion>) => {
    try {
      await updateDoc(doc(db, 'occasions', id), updates);
      setOccasions((prev) => {
        const next = prev.map((o) => (o.id === id ? { ...o, ...updates } : o));
        writeTimedCache(CACHE_KEYS.occasions, next);
        return next;
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `occasions/${id}`);
      throw err;
    }
  };

  const deleteOccasion = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'occasions', id));
      setOccasions((prev) => {
        const next = prev.filter((o) => o.id !== id);
        writeTimedCache(CACHE_KEYS.occasions, next);
        return next;
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `occasions/${id}`);
      throw err;
    }
  };

  const addGiftBox = async (box: Omit<GiftBox, 'id'>): Promise<string> => {
    try {
      const docRef = doc(collection(db, 'gift_boxes'));
      const newBox: GiftBox = { ...box, id: docRef.id };
      await setDoc(docRef, newBox);
      setGiftBoxes((prev) => {
        const updated = [newBox, ...prev.filter((b) => b.id !== docRef.id)];
        writeTimedCache(CACHE_KEYS.giftBoxes, updated);
        return updated;
      });
      return docRef.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'gift_boxes');
      throw err;
    }
  };

  const updateGiftBox = async (id: string, updates: Partial<GiftBox>): Promise<void> => {
    if (!id || typeof id !== 'string') {
      throw new Error('Invalid Gift Box ID provided for update');
    }
    try {
      const docRef = doc(db, 'gift_boxes', id);
      await setDoc(docRef, updates, { merge: true });
      setGiftBoxes((prev) => {
        const updated = prev.map((b) => (b.id === id ? { ...b, ...updates } : b));
        writeTimedCache(CACHE_KEYS.giftBoxes, updated);
        return updated;
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `gift_boxes/${id}`);
      throw err;
    }
  };

  const deleteGiftBox = async (id: string): Promise<void> => {
    if (!id || typeof id !== 'string') {
      throw new Error('Invalid Gift Box ID provided for deletion');
    }
    try {
      const docRef = doc(db, 'gift_boxes', id);
      await deleteDoc(docRef);
      setGiftBoxes((prev) => {
        const updated = prev.filter((b) => b.id !== id);
        writeTimedCache(CACHE_KEYS.giftBoxes, updated);
        return updated;
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `gift_boxes/${id}`);
      throw err;
    }
  };

  // Update order status and handle inventory automation & tracking:
  const updateOrderStatus = async (
    orderId: string,
    newStatus: OrderStatus,
    trackingNumber?: string,
    courierPartner?: string,
    adminNotes?: string
  ) => {
    try {
      const targetOrder = orders.find((o) => o.id === orderId);
      if (!targetOrder) return;

      if (newStatus === 'Confirmed' && targetOrder.orderStatus === 'New') {
        for (const item of targetOrder.items) {
          if (item.productId) {
            const currentProd = products.find((p) => p.id === item.productId);
            if (currentProd) {
              const nextStock = Math.max(0, currentProd.stock - item.quantity);
              await updateProduct(currentProd.id, { stock: nextStock });
            }
          }
        }
      } else if (
        newStatus === 'Cancelled' &&
        (targetOrder.orderStatus === 'Confirmed' ||
          targetOrder.orderStatus === 'Preparing' ||
          targetOrder.orderStatus === 'Ready')
      ) {
        for (const item of targetOrder.items) {
          if (item.productId) {
            const currentProd = products.find((p) => p.id === item.productId);
            if (currentProd) {
              const nextStock = currentProd.stock + item.quantity;
              await updateProduct(currentProd.id, { stock: nextStock });
            }
          }
        }
      }

      const updates: Record<string, any> = { orderStatus: newStatus };
      if (trackingNumber !== undefined) updates.trackingNumber = trackingNumber;
      if (courierPartner !== undefined) updates.courierPartner = courierPartner;
      if (adminNotes !== undefined) updates.adminNotes = adminNotes;

      await updateDoc(doc(db, 'orders', orderId), updates);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...updates } : o)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const updateOrderPayment = async (
    orderId: string,
    paymentStatus: PaymentStatus,
    paymentNote: string,
    actorEmail?: string,
    nextOrderStatus?: OrderStatus
  ) => {
    try {
      const targetOrder = orders.find((o) => o.id === orderId);
      const entry: PaymentHistoryEntry = {
        status: paymentStatus,
        note: paymentNote.trim() || `Marked as ${paymentStatus}`,
        at: new Date().toISOString(),
        ...(actorEmail ? { by: actorEmail } : {}),
      };
      const existingHistory = Array.isArray(targetOrder?.paymentHistory)
        ? targetOrder!.paymentHistory!
        : [];
      const nextHistory = [...existingHistory, entry];
      const updates: Record<string, any> = {
        paymentStatus,
        paymentNote: paymentNote.trim(),
        paymentHistory: nextHistory,
        updatedAt: entry.at,
      };
      if (nextOrderStatus) {
        updates.orderStatus = nextOrderStatus;
      }
      await updateDoc(doc(db, 'orders', orderId), updates);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...updates } : o)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const updateStoreSettings = async (settingsUpdates: Partial<StoreSettings>) => {
    try {
      const ref = doc(db, 'store_settings', 'main');
      await setDoc(ref, settingsUpdates, { merge: true });
      setStoreSettings((prev) => {
        const next: StoreSettings = {
          ...prev,
          ...settingsUpdates,
          ...(settingsUpdates.brandSettings
            ? { brandSettings: { ...(prev.brandSettings || {}), ...settingsUpdates.brandSettings } as StoreSettings['brandSettings'] }
            : {}),
          ...(settingsUpdates.animationSettings
            ? { animationSettings: { ...(prev.animationSettings || {}), ...settingsUpdates.animationSettings } as StoreSettings['animationSettings'] }
            : {}),
          ...(settingsUpdates.promoBanner
            ? { promoBanner: { ...(prev.promoBanner || {}), ...settingsUpdates.promoBanner } as StoreSettings['promoBanner'] }
            : {}),
          ...(settingsUpdates.sponsoredAd
            ? { sponsoredAd: { ...(prev.sponsoredAd || {}), ...settingsUpdates.sponsoredAd } as StoreSettings['sponsoredAd'] }
            : {}),
          ...(settingsUpdates.seoSettings
            ? { seoSettings: { ...(prev.seoSettings || {}), ...settingsUpdates.seoSettings } as StoreSettings['seoSettings'] }
            : {}),
          ...(settingsUpdates.simplePayments
            ? { simplePayments: settingsUpdates.simplePayments }
            : {}),
        };
        writeTimedCache(CACHE_KEYS.settings, next);
        return next;
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'store_settings/main');
    }
  };

  // Hero Banners
  const addHeroBanner = async (banner: Omit<HeroBanner, 'id'>) => {
    const newBanner: HeroBanner = {
      ...banner,
      id: `banner_${Date.now()}`,
      order: (storeSettings.heroBanners?.length ?? 0) + 1,
      isActive: banner.isActive !== undefined ? banner.isActive : true,
    };
    const updated = [...(storeSettings.heroBanners || []), newBanner];
    await updateStoreSettings({ heroBanners: updated });
  };

  const updateHeroBanner = async (id: string, updates: Partial<HeroBanner>) => {
    const updated = (storeSettings.heroBanners || []).map((b) =>
      b.id === id ? { ...b, ...updates } : b
    );
    await updateStoreSettings({ heroBanners: updated });
  };

  const deleteHeroBanner = async (id: string) => {
    const updated = (storeSettings.heroBanners || []).filter((b) => b.id !== id);
    await updateStoreSettings({ heroBanners: updated });
  };

  // Homepage Sections
  const updateHomepageSections = async (sections: HomepageSectionConfig[]) => {
    await updateStoreSettings({ homepageSections: sections });
  };

  const toggleHomepageSection = async (id: string, isEnabled: boolean) => {
    const currentSections = storeSettings.homepageSections?.length
      ? storeSettings.homepageSections
      : DEFAULT_HOMEPAGE_SECTIONS;
    const updated = currentSections.map((sec) =>
      sec.id === id ? { ...sec, isEnabled } : sec
    );
    await updateStoreSettings({ homepageSections: updated });
  };

  const updateHomepageSectionConfig = async (id: string, updates: Partial<HomepageSectionConfig>) => {
    const currentSections = storeSettings.homepageSections?.length
      ? storeSettings.homepageSections
      : DEFAULT_HOMEPAGE_SECTIONS;
    const updated = currentSections.map((sec) =>
      sec.id === id ? { ...sec, ...updates } : sec
    );
    await updateStoreSettings({ homepageSections: updated });
  };

  // Reviews
  const addCustomerReview = async (review: Omit<CustomerReview, 'id' | 'date' | 'isApproved'>): Promise<string> => {
    const docRef = doc(collection(db, 'reviews'));
    const newReview: CustomerReview = {
      ...review,
      id: docRef.id,
      date: new Date().toISOString().split('T')[0],
      isApproved: false,
      isFeatured: false,
    };
    await setDoc(docRef, newReview);
    setReviews((prev) => {
      const next = [newReview, ...prev.filter((r) => r.id !== docRef.id)];
      writeTimedCache(CACHE_KEYS.reviews, next);
      return next;
    });
    return docRef.id;
  };

  const updateReviewStatus = async (id: string, isApproved: boolean) => {
    await updateDoc(doc(db, 'reviews', id), { isApproved });
    setReviews((prev) => {
      const next = prev.map((r) => (r.id === id ? { ...r, isApproved } : r));
      writeTimedCache(CACHE_KEYS.reviews, next);
      return next;
    });
  };

  const toggleFeatureReview = async (id: string, isFeatured: boolean) => {
    await updateDoc(doc(db, 'reviews', id), { isFeatured });
    setReviews((prev) => {
      const next = prev.map((r) => (r.id === id ? { ...r, isFeatured } : r));
      writeTimedCache(CACHE_KEYS.reviews, next);
      return next;
    });
  };

  const deleteCustomerReview = async (id: string) => {
    await deleteDoc(doc(db, 'reviews', id));
    setReviews((prev) => {
      const next = prev.filter((r) => r.id !== id);
      writeTimedCache(CACHE_KEYS.reviews, next);
      return next;
    });
  };

  // Blog Posts
  const addBlogPost = async (post: Omit<BlogPost, 'id' | 'date'>): Promise<string> => {
    const docRef = doc(collection(db, 'blogs'));
    const newPost: BlogPost = {
      ...post,
      id: docRef.id,
      date: new Date().toISOString().split('T')[0],
    };
    await setDoc(docRef, newPost);
    setBlogs((prev) => {
      const next = [newPost, ...prev.filter((b) => b.id !== docRef.id)];
      writeTimedCache(CACHE_KEYS.blogs, next);
      return next;
    });
    return docRef.id;
  };

  const updateBlogPost = async (id: string, updates: Partial<BlogPost>) => {
    await updateDoc(doc(db, 'blogs', id), updates);
    setBlogs((prev) => {
      const next = prev.map((b) => (b.id === id ? { ...b, ...updates } : b));
      writeTimedCache(CACHE_KEYS.blogs, next);
      return next;
    });
  };

  const deleteBlogPost = async (id: string) => {
    await deleteDoc(doc(db, 'blogs', id));
    setBlogs((prev) => {
      const next = prev.filter((b) => b.id !== id);
      writeTimedCache(CACHE_KEYS.blogs, next);
      return next;
    });
  };

  // FAQs
  const addFAQItem = async (faq: Omit<FAQItem, 'id'>): Promise<string> => {
    const docRef = doc(collection(db, 'faqs'));
    const newFaq: FAQItem = {
      ...faq,
      id: docRef.id,
      order: faq.order ?? (faqs.length + 1),
    };
    await setDoc(docRef, newFaq);
    setFaqs((prev) => {
      const next = [...prev.filter((f) => f.id !== docRef.id), newFaq];
      writeTimedCache(CACHE_KEYS.faqs, next);
      return next;
    });
    return docRef.id;
  };

  const updateFAQItem = async (id: string, updates: Partial<FAQItem>) => {
    await updateDoc(doc(db, 'faqs', id), updates);
    setFaqs((prev) => {
      const next = prev.map((f) => (f.id === id ? { ...f, ...updates } : f));
      writeTimedCache(CACHE_KEYS.faqs, next);
      return next;
    });
  };

  const deleteFAQItem = async (id: string) => {
    await deleteDoc(doc(db, 'faqs', id));
    setFaqs((prev) => {
      const next = prev.filter((f) => f.id !== id);
      writeTimedCache(CACHE_KEYS.faqs, next);
      return next;
    });
  };

  // Coupons CRUD & Validation
  const addCoupon = async (coupon: Omit<Coupon, 'id'>): Promise<string> => {
    const docRef = doc(collection(db, 'coupons'));
    const normalized: Coupon = {
      ...coupon,
      id: docRef.id,
      code: coupon.code.trim().toUpperCase(),
      value: Math.max(0, Number(coupon.value) || 0),
      minOrderAmount: Math.max(0, Number(coupon.minOrderAmount) || 0),
      usedCount: Number(coupon.usedCount) || 0,
      isActive: Boolean(coupon.isActive),
      createdAt: new Date().toISOString(),
    };
    await setDoc(docRef, normalized);
    setCoupons((prev) => {
      const next = [normalized, ...prev.filter((c) => c.id !== docRef.id)];
      writeTimedCache(CACHE_KEYS.coupons, next);
      return next;
    });
    return docRef.id;
  };

  const updateCoupon = async (id: string, updates: Partial<Coupon>) => {
    const cleanUpdates: Partial<Coupon> = {
      ...updates,
      ...(updates.code ? { code: updates.code.trim().toUpperCase() } : {}),
    };
    await setDoc(doc(db, 'coupons', id), cleanUpdates, { merge: true });
    setCoupons((prev) => {
      const next = prev.map((c) => (c.id === id ? { ...c, ...cleanUpdates } : c));
      writeTimedCache(CACHE_KEYS.coupons, next);
      return next;
    });
  };

  const deleteCoupon = async (id: string) => {
    await deleteDoc(doc(db, 'coupons', id));
    setCoupons((prev) => {
      const next = prev.filter((c) => c.id !== id);
      writeTimedCache(CACHE_KEYS.coupons, next);
      return next;
    });
  };

  const validateCoupon = (code: string, orderSubtotal: number) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      return { valid: false, discount: 0, message: 'Enter a promo code to apply.' };
    }
    const found = coupons.find((c) => c.code.toUpperCase() === normalized);
    if (!found || !found.isActive) {
      return { valid: false, discount: 0, message: 'This promo code is invalid or inactive.' };
    }
    if (found.expiresAt && new Date(found.expiresAt).getTime() < Date.now()) {
      return { valid: false, discount: 0, message: 'This promo code has expired.' };
    }
    if (found.usageLimit && (found.usedCount ?? 0) >= found.usageLimit) {
      return { valid: false, discount: 0, message: 'This promo code has reached its usage limit.' };
    }
    if (orderSubtotal < (found.minOrderAmount || 0)) {
      return {
        valid: false,
        discount: 0,
        message: `Minimum order of Rs. ${found.minOrderAmount.toLocaleString()} required for ${found.code}.`,
      };
    }
    const rawDiscount =
      found.discountType === 'percent'
        ? Math.round((orderSubtotal * Math.min(100, found.value)) / 100)
        : Math.round(found.value);
    const discount = Math.min(orderSubtotal, Math.max(0, rawDiscount));
    return {
      valid: true,
      discount,
      coupon: found,
      message: `${found.code} applied — you save Rs. ${discount.toLocaleString()}!`,
    };
  };

  // Convenience Admin aliases
  const saveProduct = async (product: Omit<Product, 'id'>, id?: string): Promise<string> => {
    if (id) {
      await updateProduct(id, product);
      return id;
    }
    return await addProduct(product);
  };

  const saveCategory = async (cat: Omit<Category, 'id'>, id?: string): Promise<string> => {
    if (id) {
      await updateCategory(id, cat);
      return id;
    }
    return await addCategory(cat);
  };

  const saveOccasion = async (occ: Omit<Occasion, 'id'>, id?: string): Promise<string> => {
    if (id) {
      await updateOccasion(id, occ);
      return id;
    }
    return await addOccasion(occ);
  };

  const saveGiftBox = async (box: Omit<GiftBox, 'id'>, id?: string): Promise<string> => {
    if (id) {
      await updateGiftBox(id, box);
      return id;
    }
    return await addGiftBox(box);
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        categories,
        occasions,
        giftBoxes,
        orders,
        storeSettings,
        reviews,
        blogs,
        faqs,
        coupons,
        customers,
        loadCustomersDirectory,
        newsletterSubscribers,
        loadNewsletterSubscribers,
        subscribeNewsletter,
        deleteNewsletterSubscriber,
        recentlyViewedIds,
        trackProductView,
        loading,
        firestoreError,
        quotaExceeded,
        firestoreUpgradeUrl,
        firestoreConnectionStatus,
        isTemporarilyUnavailable,
        connectionNotice,
        cart,
        addToCart,
        addCustomBoxToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        cartSubtotal,
        cartDeliveryFee,
        cartTotal,
        cartItemsCount,
        wishlist,
        toggleWishlist,
        isInWishlist,
        generateWhatsAppOrderUrl,
        submitOrder,
        addProduct,
        updateProduct,
        deleteProduct,
        updateStock,
        addCategory,
        updateCategory,
        deleteCategory,
        addOccasion,
        updateOccasion,
        deleteOccasion,
        addGiftBox,
        updateGiftBox,
        deleteGiftBox,
        updateOrderStatus,
        updateOrderPayment,
        updateStoreSettings,
        refreshStoreData,
        refreshOrders,
        seedInitialDataIfEmpty,
        saveProduct,
        deleteProductItem: deleteProduct,
        saveCategory,
        deleteCategoryItem: deleteCategory,
        saveOccasion,
        deleteOccasionItem: deleteOccasion,
        saveGiftBox,
        deleteGiftBoxItem: deleteGiftBox,
        updateSettings: updateStoreSettings,
        addHeroBanner,
        updateHeroBanner,
        deleteHeroBanner,
        updateHomepageSections,
        toggleHomepageSection,
        updateHomepageSectionConfig,
        addCustomerReview,
        updateReviewStatus,
        toggleFeatureReview,
        deleteCustomerReview,
        addBlogPost,
        updateBlogPost,
        deleteBlogPost,
        addFAQItem,
        updateFAQItem,
        deleteFAQItem,
        addCoupon,
        updateCoupon,
        deleteCoupon,
        validateCoupon,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
}
