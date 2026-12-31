export interface Product {
  id: string;
  name: string;
  price: number;
  salePrice?: number;
  description: string;
  category: string;
  subcategory?: string;
  occasion?: string;
  stock: number;
  lowStockThreshold?: number;
  sku?: string;
  imageUrl: string;
  images?: string[];
  thumbnail?: string;
  isActive: boolean;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  isTrending?: boolean;
  isNewArrival?: boolean;
  isRecommended?: boolean;
  isPersonalized?: boolean;
  isGiftBoxEligible?: boolean;
  isOnSale?: boolean;
  seasonalCollection?: string;
  sizes?: string[];
  colors?: string[];
  specifications?: { label: string; value: string }[];
  badge?: string;
  tags?: string[];
  keywords?: string[];
  rating?: number;
  reviewCount?: number;
  includedItems?: string[];
  seoTitle?: string;
  seoDescription?: string;
  imageAlt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  subcategories?: string[];
  order?: number;
  isActive?: boolean;
  isFeatured?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  imageAlt?: string;
}

export interface Occasion {
  id: string;
  name: string;
  slug: string;
  description?: string;
  badge?: string;
  imageUrl?: string;
  order?: number;
  isActive?: boolean;
}

export interface GiftBox {
  id: string;
  name: string;
  price: number;
  description?: string;
  color?: string;
  dimensions?: string;
  imageUrl?: string;
  isActive: boolean;
  order?: number;
}

export interface CustomGiftBoxItem {
  product: Product;
  quantity: number;
}

export interface CustomGiftBox {
  id: string;
  box: GiftBox;
  items: CustomGiftBoxItem[];
  ribbonColor: string;
  giftMessage: {
    recipient: string;
    sender: string;
    message: string;
  };
  boxTotal: number;
}

export interface CartStandardItem {
  type: 'product';
  id: string;
  product: Product;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
}

export interface CartCustomBoxItem {
  type: 'custom_box';
  id: string;
  customBox: CustomGiftBox;
  quantity: number;
}

export type CartItem = CartStandardItem | CartCustomBoxItem;

export type OrderStatus =
  | 'Pending'
  | 'Payment Pending'
  | 'Payment Verified'
  | 'Confirmed'
  | 'Preparing'
  | 'Ready'
  | 'Dispatched'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'New';

export type PaymentStatus =
  | 'Pending Verification'
  | 'Paid'
  | 'Rejected'
  | 'Payment Pending'
  | 'Payment Verified'
  | 'Payment Rejected'
  | 'Gateway Pending'
  | 'Paid Online';

export interface PaymentHistoryEntry {
  status: PaymentStatus;
  note: string;
  at: string;
  by?: string;
}

export interface OrderItemSummary {
  productId?: string;
  name: string;
  price: number;
  quantity: number;
  subtotal: number;
  type: 'product' | 'custom_box';
  boxDetails?: {
    boxName: string;
    itemsSummary: string;
    ribbonColor?: string;
    message?: string;
    to?: string;
    from?: string;
  };
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  whatsappNumber: string;
  address: string;
  city: string;
  deliveryInstructions?: string;
  items: OrderItemSummary[];
  subtotal: number;
  discountAmount?: number;
  couponCode?: string;
  deliveryCharges: number;
  totalAmount: number;
  orderStatus: OrderStatus;
  paymentMethod: string;
  gatewayProvider?: 'bank_transfer' | 'jazzcash' | 'easypaisa' | 'card';
  paymentReference?: string;
  paymentStatus: PaymentStatus;
  paymentReceiptUrl?: string;
  paymentNote?: string;
  paymentHistory?: PaymentHistoryEntry[];
  adminNotes?: string;
  trackingNumber?: string;
  courierPartner?: string;
  userId?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface BankPaymentDetails {
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  iban: string;
  branch: string;
  instructions: string;
  qrImageUrl?: string;
  receiptRequired: boolean;
  isActive: boolean;
}

export interface PaymentGatewaySettings {
  bankTransferEnabled: boolean;
  jazzCashEnabled: boolean;
  jazzCashLabel?: string;
  easypaisaEnabled: boolean;
  easypaisaLabel?: string;
  cardEnabled: boolean;
  cardLabel?: string;
}

export interface MobileWalletAccount {
  enabled: boolean;
  accountNumber: string;
  accountHolderName: string;
  instructions: string;
}

export interface SimpleBankTransferSettings {
  enabled: boolean;
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  iban: string;
  instructions: string;
}

export interface SimplePaymentSettings {
  easypaisa: MobileWalletAccount;
  jazzcash: MobileWalletAccount;
  bankTransfer: SimpleBankTransferSettings;
  receiptRequired: boolean;
}

export interface AnimationSettings {
  enabled: boolean;
  heroAutoSlide: boolean;
  heroSlideDuration: number; // seconds
  heroTransition: 'fade' | 'slide' | 'kenburns';
  sectionReveals: boolean;
  goldShimmer: boolean;
  pageTransitions: boolean;
  introEnabled?: boolean;
  introDuration?: number; // seconds (2.0 - 4.0)
  introStyle?: 'royal-spin' | 'gold-emerge' | 'minimal-sheen';
}

export interface PromoBannerConfig {
  enabled: boolean;
  eyebrow: string;
  headline: string;
  subtext: string;
  ctaText: string;
  ctaLink: string;
  highlightCode?: string;
  imageUrl?: string;
}

export interface BrandSettings {
  enable3DWordmark: boolean;
  goldShimmerOnLogo: boolean;
  logoStyle: 'crest' | 'minimal';
  tagline: string;
  bannerLogoEnabled: boolean;
  bannerLogoPosition: 'top-left' | 'top-right' | 'bottom-right';
  bannerLogoSize: 'sm' | 'md' | 'lg';
  goldTone: 'champagne' | 'classic' | 'antique';
  displayFont: 'Cinzel' | 'Playfair Display' | 'Cormorant Garamond';
}

export interface SponsoredAdConfig {
  enabled: boolean;
  mode?: 'partner' | 'adsense' | 'custom';
  sponsorLabel: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  ctaText: string;
  ctaLink: string;
  placement: 'bottom-left' | 'lower-home' | 'both' | 'mid-home';
  size?: 'compact' | 'standard';
  frequency?: 'always' | 'once-per-session' | 'once-per-day';
  networkName?: string;
  networkStatus?: 'not-configured' | 'pending-approval' | 'approved-active';
  adsenseClientId?: string;
  adsenseSlotId?: string;
  adsenseInlineSlotId?: string;
  adFormat?: 'auto' | 'horizontal' | 'rectangle';
  customNetworkId?: string;
  showOnDesktop?: boolean;
  showOnTablet?: boolean;
  showOnMobile?: boolean;
  requireConsent?: boolean;
  autoHideUnfilled?: boolean;
  excludedPages?: string[];
  lastVerifiedNote?: string;
}

export interface PolicyContent {
  aboutStory: string;
  aboutMission: string;
  shippingPolicy: string;
  returnPolicy: string;
  privacyPolicy: string;
  termsPolicy: string;
}

export interface Coupon {
  id: string;
  code: string;
  description?: string;
  discountType: 'percent' | 'fixed';
  value: number;
  minOrderAmount: number;
  isActive: boolean;
  expiresAt?: string;
  usageLimit?: number;
  usedCount?: number;
  createdAt?: string;
}

export interface AnnouncementItem {
  id: string;
  text: string;
  link?: string;
  isActive: boolean;
  order?: number;
}

export interface TrustItem {
  id: string;
  title: string;
  subtitle?: string;
  icon?: string;
  isActive: boolean;
}

export interface HeroBanner {
  id: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  imageUrl: string;
  mobileImageUrl?: string;
  badge?: string;
  isActive: boolean;
  order?: number;
}

export interface HomepageSectionConfig {
  id: string;
  name: string;
  isEnabled: boolean;
  order: number;
  badge?: string;
  title?: string;
  subtitle?: string;
  ctaText?: string;
  ctaLink?: string;
  backgroundImageUrl?: string;
  mobileBackgroundImageUrl?: string;
  backgroundOverlayOpacity?: number;
  backgroundOverlayColor?: string;
  backgroundPosition?: 'center' | 'top' | 'bottom' | 'left' | 'right';
  backgroundColor?: string;
  textColor?: 'dark' | 'light';
}

export interface CustomerReview {
  id: string;
  customerName: string;
  city: string;
  rating: number;
  comment: string;
  productId?: string;
  productName?: string;
  date: string;
  isApproved: boolean;
  isFeatured?: boolean;
}

export interface SavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  city: string;
  address: string;
  isDefault?: boolean;
}

export interface NavigationMenuItem {
  id: string;
  label: string;
  target: string;
  isVisible: boolean;
  order: number;
  isMegaMenu?: boolean;
}

export interface SeoSettings {
  siteTitle: string;
  metaDescription: string;
  metaKeywords: string;
  ogImageUrl?: string;
  canonicalBaseUrl?: string;
  googleSiteVerification?: string;
}

export type PaidAdSlotStatus = 'Active' | 'Expired' | 'Unpaid' | 'Paid';

/**
 * Public display document stored at `paid_ad_slots/slot_1` .. `paid_ad_slots/slot_6`.
 * Contains ONLY public storefront display fields — zero financial or contact data.
 */
export interface PaidAdSlot {
  id: string; // slot_1 .. slot_6
  slotNumber: 1 | 2 | 3 | 4 | 5 | 6;
  enabled: boolean;
  advertiserName: string;
  bannerImageUrl: string;
  destinationUrl?: string;
  startDate?: string; // YYYY-MM-DD
  expiryDate?: string; // YYYY-MM-DD
  status: PaidAdSlotStatus;
  updatedAt?: string;
}

/**
 * Private admin-only payment & advertiser record stored at `paid_ad_records/{recordId}`.
 * Never publicly readable. Tracks actual recorded payments only (zero fake earnings).
 */
export interface PaidAdRecord {
  id: string;
  slotNumber: 1 | 2 | 3 | 4 | 5 | 6;
  advertiserName: string;
  advertiserContact?: string;
  bannerImageUrl?: string;
  destinationUrl?: string;
  startDate?: string;
  expiryDate?: string;
  price: number; // Agreed price in PKR
  paymentReceived: number; // Actual cash/transfer recorded in PKR
  paymentStatus: PaidAdSlotStatus;
  paymentMethod?: string;
  paymentReference?: string;
  notes?: string;
  isArchived?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface SecondaryPromoCard {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  ctaText: string;
  ctaLink: string;
  isActive: boolean;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  subscribedAt: string;
  source?: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  imageUrl: string;
  category: string;
  date: string;
  author: string;
  readTime: string;
  published: boolean;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category?: string;
  order?: number;
}

export interface ThemeSettings {
  primaryColor: string;
  secondaryColor: string;
  blushColor: string;
  accentColor: string;
  creamBg: string;
  charcoalText: string;
  primaryGreen?: string;
  goldAccent?: string;
  blushPinkAccent?: string;
}

export interface StoreSettings {
  id?: string;
  whatsappNumber: string;
  storeName: string;
  tagline: string;
  defaultLanguage: 'en';
  deliveryCharges: number;
  freeDeliveryThreshold: number;
  estimatedDeliveryDays?: string;
  shippingNotes?: string;
  contactPhone?: string;
  address?: string;
  announcement?: string;
  announcements?: AnnouncementItem[];
  trustItems?: TrustItem[];
  heroBanners?: HeroBanner[];
  heroAutoSlideDuration?: number;
  homepageSections?: HomepageSectionConfig[];
  themeSettings?: ThemeSettings;
  whatsappHelpButtonText?: string;
  whatsappHelpMessage?: string;
  whatsappHelpEnabled?: boolean;
  bankDetails?: BankPaymentDetails;
  paymentGateways?: PaymentGatewaySettings;
  simplePayments?: SimplePaymentSettings;
  animationSettings?: AnimationSettings;
  brandSettings?: BrandSettings;
  seoSettings?: SeoSettings;
  navigationLinks?: NavigationMenuItem[];
  secondaryPromos?: SecondaryPromoCard[];
  promoBanner?: PromoBannerConfig;
  sponsoredAd?: SponsoredAdConfig;
  policies?: PolicyContent;
  isInitialized?: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  role?: 'admin' | 'customer';
  wishlist?: string[];
  savedAddresses?: SavedAddress[];
  createdAt?: string;
}
