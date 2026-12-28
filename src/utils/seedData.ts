import {
  Category,
  Occasion,
  GiftBox,
  StoreSettings,
  Product,
  HomepageSectionConfig,
  CustomerReview,
  BlogPost,
  FAQItem,
  AnimationSettings,
  BrandSettings,
  PromoBannerConfig,
  SponsoredAdConfig,
  PolicyContent,
  PaymentGatewaySettings,
  SimplePaymentSettings,
  Coupon,
  NavigationMenuItem,
  SeoSettings,
  SecondaryPromoCard,
} from '../types';

export const DEFAULT_ANIMATION_SETTINGS: AnimationSettings = {
  enabled: true,
  heroAutoSlide: true,
  heroSlideDuration: 6,
  heroTransition: 'kenburns',
  sectionReveals: true,
  goldShimmer: true,
  pageTransitions: true,
  introEnabled: true,
  introDuration: 2.6,
  introStyle: 'royal-spin',
};

export const DEFAULT_SIMPLE_PAYMENTS: SimplePaymentSettings = {
  easypaisa: {
    enabled: true,
    accountNumber: '',
    accountHolderName: 'MINAL KHAN',
    instructions:
      'Send the exact order total via Easypaisa, take a clear screenshot of the confirmation, and upload it below before placing your order.',
  },
  jazzcash: {
    enabled: true,
    accountNumber: '',
    accountHolderName: 'MINAL KHAN',
    instructions:
      'Send the exact order total via JazzCash, take a clear screenshot of the confirmation, and upload it below before placing your order.',
  },
  bankTransfer: {
    enabled: true,
    bankName: 'Meezan Bank Ltd.',
    accountTitle: 'MINAL KHAN',
    accountNumber: '',
    iban: '',
    instructions:
      'Transfer the exact order total via online banking or ATM, then upload a clear screenshot of the transfer receipt below.',
  },
  receiptRequired: true,
};

export const DEFAULT_PROMO_BANNER: PromoBannerConfig = {
  enabled: true,
  eyebrow: 'SEASONAL OFFER',
  headline: 'Signature Gift Box Privileges',
  subtext:
    'Enjoy complimentary gold-embossed calligraphy cards and free nationwide delivery across Pakistan on qualifying orders.',
  ctaText: 'Shop Featured Gifts',
  ctaLink: '/shop',
  highlightCode: '',
  imageUrl: '/images/banner-bespoke-builder.jpg',
};

export const DEFAULT_BRAND_SETTINGS: BrandSettings = {
  enable3DWordmark: true,
  goldShimmerOnLogo: true,
  logoStyle: 'crest',
  tagline: 'Luxury Lifestyle & Gifting',
  bannerLogoEnabled: true,
  bannerLogoPosition: 'top-right',
  bannerLogoSize: 'md',
  goldTone: 'champagne',
  displayFont: 'Cinzel',
};

export const DEFAULT_SPONSORED_AD: SponsoredAdConfig = {
  enabled: false,
  mode: 'adsense',
  sponsorLabel: 'Sponsored',
  title: '',
  subtitle: '',
  imageUrl: '',
  ctaText: 'Learn More',
  ctaLink: '',
  placement: 'bottom-left',
  size: 'compact',
  frequency: 'once-per-session',
  networkName: '',
  networkStatus: 'not-configured',
  adsenseClientId: '',
  adsenseSlotId: '',
  adsenseInlineSlotId: '',
  adFormat: 'auto',
  customNetworkId: '',
  showOnDesktop: true,
  showOnTablet: true,
  showOnMobile: true,
  requireConsent: true,
  autoHideUnfilled: true,
  excludedPages: ['admin', 'cart', 'checkout', 'auth'],
  lastVerifiedNote: '',
};

export const DEFAULT_NAVIGATION_LINKS: NavigationMenuItem[] = [
  { id: 'nav_home', label: 'Home', target: 'home', isVisible: true, order: 1 },
  { id: 'nav_shop', label: 'Shop All', target: 'shop', isVisible: true, order: 2 },
  { id: 'nav_categories', label: 'Categories', target: 'categories', isVisible: true, order: 3, isMegaMenu: true },
  { id: 'nav_occasions', label: 'Collections', target: 'occasions', isVisible: true, order: 4 },
  { id: 'nav_builder', label: 'Custom Box', target: 'box-builder', isVisible: true, order: 5 },
  { id: 'nav_blogs', label: 'Journal', target: 'blogs', isVisible: true, order: 6 },
  { id: 'nav_contact', label: 'WhatsApp Support', target: 'contact', isVisible: true, order: 7 },
];

export const DEFAULT_SEO_SETTINGS: SeoSettings = {
  siteTitle: 'MINAL KHAN | Luxury Multi-Category Online Store in Pakistan',
  metaDescription:
    'Shop curated luxury products across categories at MINAL KHAN. Fragrances, watches, accessories, leather goods, chocolates, home essentials & bespoke boxes delivered nationwide.',
  metaKeywords:
    'MINAL KHAN, luxury online store Pakistan, perfumes, watches, accessories, custom boxes, nationwide delivery',
  ogImageUrl: '/images/og-minal-khan.jpg',
  canonicalBaseUrl: 'https://minalkhan.store',
};

export const DEFAULT_SECONDARY_PROMOS: SecondaryPromoCard[] = [
  {
    id: 'sp_1',
    eyebrow: 'NEW SEASON',
    title: 'Curated Signature Editions',
    subtitle: 'Hand-selected luxury essentials prepared with matte black & gold presentation.',
    imageUrl: '/images/hero-custom-giftbox.jpg',
    ctaText: 'Explore New Arrivals',
    ctaLink: '/shop',
    isActive: true,
  },
  {
    id: 'sp_2',
    eyebrow: 'LIMITED PRIVILEGES',
    title: 'Exclusive Value Bundles',
    subtitle: 'Save on featured best sellers and seasonal favorites with nationwide delivery.',
    imageUrl: '/images/sponsored-showcase.jpg',
    ctaText: 'Shop Special Offers',
    ctaLink: '/shop',
    isActive: true,
  },
];

export const DEFAULT_PAYMENT_GATEWAYS: PaymentGatewaySettings = {
  bankTransferEnabled: true,
  jazzCashEnabled: true,
  jazzCashLabel: 'JazzCash Mobile Wallet / Card',
  easypaisaEnabled: true,
  easypaisaLabel: 'Easypaisa Mobile Account',
  cardEnabled: true,
  cardLabel: 'Visa / Mastercard (Online Gateway)',
};

export const DEFAULT_POLICIES: PolicyContent = {
  aboutStory:
    'MINAL KHAN is a luxury gifting house crafted for Pakistan’s most meaningful celebrations. Every order is prepared inside our atelier with meticulous presentation — rigid keepsake boxes, satin ribbons, sealed note cards, and protective nationwide shipping.',
  aboutMission:
    'Our mission is to turn thoughtful gestures into enduring keepsakes through authentic fragrances, timepieces, leather goods, fine jewellery, chocolates, and bespoke gift hampers delivered with personal care.',
  shippingPolicy:
    'We dispatch across 100+ cities in Pakistan using trusted courier partners. Major metropolitan deliveries (Lahore, Karachi, Islamabad, Rawalpindi) arrive within 1–3 business days. Nationwide orders arrive in 2–4 business days. Every parcel is cushioned for fragile transit with zero pricing invoices enclosed inside surprise gifts.',
  returnPolicy:
    'Because bespoke gift boxes and personalized keepsakes are prepared specifically for each order, returns apply only to items damaged in transit or incorrect items received. Please message our WhatsApp support desk within 24 hours of delivery with unboxing photos for swift replacement assistance.',
  privacyPolicy:
    'We collect only the contact and delivery details required to fulfill your gift order and provide WhatsApp order updates. We never sell or rent customer information to third parties. Online card and wallet transactions are routed strictly through official gateway providers and verified server-side. When optional third-party sponsored advertising (such as Google AdSense) is enabled and approved, advertising partners may use cookies to serve relevant or non-personalized ads according to your consent preference. You may choose Essential Only (non-personalized ads) or Accept Personalized ads when prompted, and ads are never displayed on cart, checkout, sign-in, or admin pages.',
  termsPolicy:
    'All orders are fulfilled on advance payment (verified bank transfer or enabled online payment gateways). Prices are displayed in Pakistani Rupees (PKR). Custom engraving and calligraphy card requests should be reviewed carefully before confirming your order.',
};

export const INITIAL_COUPONS: Coupon[] = [];

export const INITIAL_CATEGORIES: Omit<Category, 'id'>[] = [
  {
    name: 'Perfumes',
    slug: 'perfumes',
    description: 'Oriental fragrances, pure attars, and luxury crystal decanters',
    imageUrl: '/images/hero-luxury-atelier.jpg',
    subcategories: ['Oud & Attars', 'Eau de Parfum', 'Gift Sets', 'Unisex'],
    order: 1,
    isActive: true,
  },
  {
    name: 'Watches',
    slug: 'watches',
    description: 'Timeless luxury chronographs and matching couple timepieces',
    imageUrl: '/images/hero-custom-giftbox.jpg',
    subcategories: ['For Him', 'For Her', 'Couple Sets', 'Chronographs'],
    order: 2,
    isActive: true,
  },
  {
    name: 'Wallets',
    slug: 'wallets',
    description: 'Handcrafted full-grain leather wallets and executive cardholders',
    imageUrl: '/images/hero-custom-giftbox.jpg',
    subcategories: ['Bi-Fold Wallets', 'Card Holders', 'Monogrammed'],
    order: 3,
    isActive: true,
  },
  {
    name: 'Chocolates',
    slug: 'chocolates',
    description: 'Gourmet Belgian truffles and stuffed organic Medjool dates',
    imageUrl: '/images/hero-celebration-gifts.jpg',
    subcategories: ['Truffle Boxes', 'Stuffed Dates', 'Celebration Assortments'],
    order: 4,
    isActive: true,
  },
  {
    name: 'Mugs',
    slug: 'mugs',
    description: 'Ceramic calligraphy mugs and smart warming gift sets',
    imageUrl: '/images/og-minal-khan.jpg',
    subcategories: ['Custom Name Mugs', 'Warmer Sets', 'Couple Mugs'],
    order: 5,
    isActive: true,
  },
  {
    name: 'Flowers',
    slug: 'flowers',
    description: 'Velvet floral hatboxes and everlasting rose arrangements',
    imageUrl: '/images/hero-celebration-gifts.jpg',
    subcategories: ['Hatboxes', 'Long-Stem Roses', 'Dried Arrangements'],
    order: 6,
    isActive: true,
  },
  {
    name: 'Jewellery',
    slug: 'jewellery',
    description: 'Sterling silver, zircon, and gold-plated fine jewellery',
    imageUrl: '/images/sponsored-showcase.jpg',
    subcategories: ['Pendants', 'Rings', 'Bracelets', 'Bridal Sets'],
    order: 7,
    isActive: true,
  },
  {
    name: 'Gift Boxes',
    slug: 'gift-boxes',
    description: 'Curated signature keepsake chests and custom hampers',
    imageUrl: '/images/banner-bespoke-builder.jpg',
    subcategories: ['For Him', 'For Her', 'Wedding Hampers', 'Corporate'],
    order: 8,
    isActive: true,
  },
  {
    name: 'Personalized Gifts',
    slug: 'personalized-gifts',
    description: 'Engraved pens, monogrammed leather, and custom keepsakes',
    imageUrl: '/images/banner-bespoke-builder.jpg',
    subcategories: ['Engraved Pens', 'Name Plates', 'Keepsake Cards'],
    order: 9,
    isActive: true,
  },
  {
    name: 'Accessories',
    slug: 'accessories',
    description: 'Cufflinks, silk shawls, tie pins, and brooch gift sets',
    imageUrl: '/images/sponsored-showcase.jpg',
    subcategories: ['Cufflinks', 'Shawls', 'Executive Sets'],
    order: 10,
    isActive: true,
  },
];

export const INITIAL_OCCASIONS: Omit<Occasion, 'id'>[] = [
  { name: 'Birthday', slug: 'birthday', badge: 'Celebration', imageUrl: '/images/hero-celebration-gifts.jpg', order: 1, isActive: true },
  { name: 'Anniversary', slug: 'anniversary', badge: 'Milestone', imageUrl: '/images/hero-custom-giftbox.jpg', order: 2, isActive: true },
  { name: 'Wedding', slug: 'wedding', badge: 'Heirloom', imageUrl: '/images/og-minal-khan.jpg', order: 3, isActive: true },
  { name: 'Engagement', slug: 'engagement', badge: 'Keepsake', imageUrl: '/images/sponsored-showcase.jpg', order: 4, isActive: true },
  { name: 'Eid', slug: 'eid', badge: 'Festive', imageUrl: '/images/hero-luxury-atelier.jpg', order: 5, isActive: true },
  { name: "Mother's Day", slug: 'mothers-day', badge: 'With Gratitude', imageUrl: '/images/hero-celebration-gifts.jpg', order: 6, isActive: true },
  { name: "Father's Day", slug: 'fathers-day', badge: 'Executive', imageUrl: '/images/hero-custom-giftbox.jpg', order: 7, isActive: true },
  { name: 'Corporate Gifts', slug: 'corporate-gifts', badge: 'Bespoke', imageUrl: '/images/banner-bespoke-builder.jpg', order: 8, isActive: true },
  { name: 'Graduation', slug: 'graduation', badge: 'Achievement', imageUrl: '/images/sponsored-showcase.jpg', order: 9, isActive: true },
  { name: "Valentine's Day", slug: 'valentines-day', badge: 'Romance', imageUrl: '/images/hero-luxury-atelier.jpg', order: 10, isActive: true },
];

export const INITIAL_GIFT_BOXES: Omit<GiftBox, 'id'>[] = [
  {
    name: 'Obsidian Matte Velvet Keepsake Box',
    price: 1600,
    description: 'Ultra-matte black rigid keepsake chest with brushed gold clasp, velvet interior lining, and satin ribbon.',
    color: 'Obsidian & Gold',
    dimensions: '32cm x 24cm x 11cm',
    imageUrl: '/images/hero-luxury-atelier.jpg',
    isActive: true,
    order: 1,
  },
  {
    name: 'Royal Champagne Ivory Celebration Box',
    price: 1450,
    description: 'Warm ivory keepsake box trimmed with gold foil borders and tied with a champagne satin bow.',
    color: 'Ivory & Gold',
    dimensions: '28cm x 20cm x 9cm',
    imageUrl: '/images/og-minal-khan.jpg',
    isActive: true,
    order: 2,
  },
  {
    name: 'Signature Atelier Executive Chest',
    price: 2100,
    description: 'Two-tier presentation chest designed for watches, perfumes, leather goods, and sealed calligraphy cards.',
    color: 'Matte Black & Brass',
    dimensions: '35cm x 25cm x 13cm',
    imageUrl: '/images/hero-custom-giftbox.jpg',
    isActive: true,
    order: 3,
  },
  {
    name: 'Artisan Keepsake Ribbon Suite',
    price: 1850,
    description: 'Hand-assembled presentation box finished with dual champagne ribbons and an antique brass wax seal.',
    color: 'Charcoal & Champagne',
    dimensions: '30cm x 22cm x 10cm',
    imageUrl: '/images/banner-bespoke-builder.jpg',
    isActive: true,
    order: 4,
  },
];

export const INITIAL_ANNOUNCEMENTS = [
  {
    id: 'ann_1',
    text: 'Complimentary Nationwide Delivery on orders above Rs. 4,500',
    link: '/shop',
    isActive: true,
    order: 1,
  },
  {
    id: 'ann_2',
    text: 'Design your custom keepsake hamper in our Gift Box Atelier',
    link: '/gift-box',
    isActive: true,
    order: 2,
  },
  {
    id: 'ann_3',
    text: 'Dedicated WhatsApp-only concierge & direct order status updates',
    link: '/contact',
    isActive: true,
    order: 3,
  },
  {
    id: 'ann_4',
    text: 'Express dispatch to Lahore, Karachi, Islamabad & 100+ cities',
    link: '/shipping',
    isActive: true,
    order: 4,
  },
];

export const INITIAL_TRUST_ITEMS = [
  { id: 'trust_1', title: 'Curated Luxury Quality', subtitle: 'Hand-inspected gifts and keepsake boxes', icon: 'Sparkles', isActive: true },
  { id: 'trust_2', title: 'Verified Advance Payments', subtitle: 'Bank transfer & supported online gateways', icon: 'ShieldCheck', isActive: true },
  { id: 'trust_3', title: 'Bespoke Gift Presentation', subtitle: 'Satin ribbons & complimentary note cards', icon: 'Gift', isActive: true },
  { id: 'trust_4', title: 'Nationwide Pakistan Delivery', subtitle: 'Protective courier transit to 100+ cities', icon: 'Truck', isActive: true },
  { id: 'trust_5', title: 'WhatsApp-Only Concierge', subtitle: 'Direct support & order status tracking', icon: 'Phone', isActive: true },
];

export const INITIAL_HERO_BANNERS = [
  {
    id: 'banner_1',
    title: 'Timeless Luxury Gifting, Crafted in Black & Gold',
    subtitle:
      'Discover curated fragrances, fine timepieces, handcrafted leather goods, and keepsake gift boxes delivered across Pakistan.',
    ctaText: 'Explore Collection',
    ctaLink: '/shop',
    imageUrl: '/images/hero-luxury-atelier.jpg',
    badge: 'SIGNATURE COLLECTION',
    isActive: true,
    order: 1,
  },
  {
    id: 'banner_2',
    title: 'Design Your Bespoke Keepsake Gift Box',
    subtitle:
      'Pair luxury boxes with handpicked items, satin champagne ribbons, and a complimentary calligraphy card.',
    ctaText: 'Build Your Box',
    ctaLink: '/gift-box',
    imageUrl: '/images/hero-custom-giftbox.jpg',
    badge: 'BESPOKE ATELIER',
    isActive: true,
    order: 2,
  },
  {
    id: 'banner_3',
    title: 'Delivered With Care Across Pakistan',
    subtitle:
      'Celebrate birthdays, weddings, anniversaries, and Eid with protective nationwide delivery and zero price invoices inside.',
    ctaText: 'Shop Occasions',
    ctaLink: '/occasions',
    imageUrl: '/images/hero-celebration-gifts.jpg',
    badge: 'NATIONWIDE DELIVERY',
    isActive: true,
    order: 3,
  },
];

export const DEFAULT_HOMEPAGE_SECTIONS: HomepageSectionConfig[] = [
  { id: 'hero', name: 'Hero Banner Slideshow', isEnabled: true, order: 1 },
  { id: 'trust', name: 'Trust & Service Highlights', isEnabled: true, order: 2, backgroundColor: '#0A0A0A', textColor: 'light' },
  { id: 'categories', name: 'Shop by Category', isEnabled: true, order: 3, badge: 'ALL DEPARTMENTS', title: 'Shop by Category', subtitle: 'Explore dynamic store departments curated by MINAL KHAN', textColor: 'light' },
  { id: 'featured', name: 'Featured Products', isEnabled: true, order: 4, badge: 'SIGNATURE PICKS', title: 'Featured Products', subtitle: 'Handpicked selections representing the finest quality in our catalog', textColor: 'light' },
  { id: 'promo_dual', name: 'Dual Editorial Promo Banners', isEnabled: true, order: 5, badge: 'FEATURED CAMPAIGNS', title: 'Curated Highlights', textColor: 'light' },
  { id: 'new_arrivals', name: 'New Arrivals', isEnabled: true, order: 6, badge: 'JUST LANDED', title: 'New Arrivals', subtitle: 'Fresh additions crafted to elevate every moment', textColor: 'light' },
  { id: 'promo_banner', name: 'Primary Promotional Banner', isEnabled: true, order: 7, badge: 'SPECIAL OFFER', title: 'Seasonal Privileges', subtitle: 'Complimentary finishing and nationwide delivery perks', backgroundColor: '#0A0A0A', textColor: 'light' },
  { id: 'best_sellers', name: 'Best Sellers', isEnabled: true, order: 8, badge: 'MOST LOVED', title: 'Best Sellers', subtitle: 'Top-rated customer favorites ordered nationwide', textColor: 'light' },
  { id: 'trending', name: 'Trending Products', isEnabled: true, order: 9, badge: 'IN DEMAND', title: 'Trending Now', subtitle: 'Most explored pieces across our storefront this week', textColor: 'light' },
  { id: 'box_builder', name: 'Custom Gift Box Builder Feature', isEnabled: true, order: 10, badge: 'BESPOKE ATELIER', title: 'Build Your Own Box', subtitle: 'Select keepsake packaging, handpick items, and add a personal note card', ctaText: 'Start Building', ctaLink: '/gift-box', backgroundImageUrl: '/images/banner-bespoke-builder.jpg', backgroundOverlayOpacity: 78, backgroundOverlayColor: '#0A0A0A', backgroundPosition: 'center', textColor: 'light' },
  { id: 'sale', name: 'Special Offers & Discounted Products', isEnabled: true, order: 11, badge: 'LIMITED PRIVILEGES', title: 'Special Offers & Discounts', subtitle: 'Exclusive savings on selected products', backgroundColor: '#0A0A0A', textColor: 'light' },
  { id: 'recommended', name: 'Recommended Products', isEnabled: true, order: 12, badge: 'CURATED FOR YOU', title: 'Recommended Selections', subtitle: 'Thoughtful pairings selected by our studio team', textColor: 'light' },
  { id: 'recently_added', name: 'Recently Added', isEnabled: true, order: 13, badge: 'LATEST CATALOG', title: 'Recently Added', subtitle: 'The latest items added directly from our inventory', textColor: 'light' },
  { id: 'seasonal_collections', name: 'Seasonal Collections', isEnabled: true, order: 14, badge: 'OCCASIONS & SEASONS', title: 'Seasonal Collections', subtitle: 'Tailored edits for celebrations, milestones, and seasonal moments', textColor: 'light' },
  { id: 'brand_intro', name: 'MINAL KHAN Brand Introduction', isEnabled: true, order: 15, badge: 'THE HOUSE OF MINAL KHAN', title: 'Crafted in Black & Gold', subtitle: 'A modern luxury online store delivering quality products, refined presentation, and personal WhatsApp concierge across Pakistan.', textColor: 'light' },
  { id: 'why_us', name: 'The MINAL KHAN Standard', isEnabled: true, order: 16, badge: 'OUR PROMISE', title: 'The MINAL KHAN Standard', subtitle: 'Refined packaging, verified payments, and personal WhatsApp care', backgroundColor: '#0A0A0A', textColor: 'light' },
  { id: 'sponsored', name: 'Sponsored Advertisement Band', isEnabled: true, order: 17, textColor: 'light' },
  { id: 'reviews', name: 'Customer Reviews', isEnabled: true, order: 18, badge: 'VERIFIED FEEDBACK', title: 'Words of Appreciation', subtitle: 'Reflections from customers across Pakistan', textColor: 'light' },
  { id: 'blogs', name: 'The Journal (Blogs)', isEnabled: true, order: 19, badge: 'EDITORIAL', title: 'The MINAL KHAN Journal', subtitle: 'Guides, inspiration, and style notes', textColor: 'light' },
  { id: 'newsletter', name: 'Newsletter Subscription', isEnabled: true, order: 20, badge: 'PRIVATE LIST', title: 'Join the MINAL KHAN Circle', subtitle: 'Receive early access to new arrivals, seasonal edits, and exclusive offers.', textColor: 'light' },
  { id: 'concierge', name: 'WhatsApp Support & Order Enquiry', isEnabled: true, order: 21, badge: 'WHATSAPP CONCIERGE', title: 'Order Enquiries & Personal Assistance', subtitle: 'All customer support and order status updates are handled exclusively through our official WhatsApp line.', backgroundColor: '#0A0A0A', textColor: 'light' },
];

export function mergeHomepageSections(saved?: HomepageSectionConfig[]): HomepageSectionConfig[] {
  if (!saved || saved.length === 0) {
    return [...DEFAULT_HOMEPAGE_SECTIONS].sort((a, b) => a.order - b.order);
  }
  const filteredSaved = saved
    .filter((s) => s && s.id && s.id !== 'track_order')
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const savedMap = new Map(filteredSaved.map((s) => [s.id, s]));

  // If the saved list matches the old shorter schema, preserve Admin customization on known IDs
  // while slotting new default sections in their natural editorial order.
  if (filteredSaved.length < DEFAULT_HOMEPAGE_SECTIONS.length) {
    return DEFAULT_HOMEPAGE_SECTIONS.map((def) => {
      const existing = savedMap.get(def.id);
      if (existing) {
        return {
          ...def,
          ...existing,
          // Keep default order when merging older lists so new sections sit in the right flow
          order: def.order,
        };
      }
      return def;
    }).sort((a, b) => a.order - b.order);
  }

  const extras = DEFAULT_HOMEPAGE_SECTIONS.filter((def) => !savedMap.has(def.id));
  return [...filteredSaved, ...extras].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export const INITIAL_REVIEWS: CustomerReview[] = [
  {
    id: 'rev_1',
    customerName: 'Ayesha Siddiqui',
    city: 'Lahore',
    rating: 5,
    comment:
      'The matte black keepsake box looked extraordinary. The fragrance quality and gold note card made our anniversary unforgettable.',
    productName: 'Signature Gift Box',
    date: '2025-01-14',
    isApproved: true,
    isFeatured: true,
  },
  {
    id: 'rev_2',
    customerName: 'Bilal Farooq',
    city: 'Karachi',
    rating: 5,
    comment:
      'Ordered a couple watch set for my sister’s wedding. WhatsApp updates were prompt and delivery reached Clifton the very next day.',
    productName: 'Couple Timepiece Set',
    date: '2025-01-20',
    isApproved: true,
    isFeatured: true,
  },
  {
    id: 'rev_3',
    customerName: 'Maham Tariq',
    city: 'Islamabad',
    rating: 5,
    comment:
      'The custom gift box builder made curation effortless. Every detail — satin ribbon, wax seal, protective wrapping — felt genuinely luxury.',
    productName: 'Custom Gift Hamper',
    date: '2025-02-02',
    isApproved: true,
    isFeatured: true,
  },
];

export const INITIAL_BLOGS: BlogPost[] = [
  {
    id: 'blog_1',
    title: 'How to Curate a Timeless Luxury Wedding Gift Box in Pakistan',
    slug: 'curate-luxury-wedding-gift-box-pakistan',
    excerpt:
      'Pairing ideas featuring keepsake packaging, oriental fragrances, timepieces, and personalized calligraphy cards.',
    content:
      'When selecting a wedding gift, presentation carries as much meaning as the objects inside.\n\n1. Start with Keepsake Packaging\nA rigid matte black or champagne ivory chest becomes a lasting home for wedding memories long after the celebration.\n\n2. Balance Classic Pairings\nCombining matching watches or fragrances with gourmet Belgian chocolates brings together refined taste and warmth.\n\n3. Finish With a Personal Card\nA gold-edged note card written with heartfelt wishes turns a fine gift into an heirloom gesture.',
    imageUrl: '/images/og-minal-khan.jpg',
    category: 'Gifting Guide',
    date: '2025-01-10',
    author: 'MINAL KHAN Atelier',
    readTime: '4 min read',
    published: true,
  },
  {
    id: 'blog_2',
    title: 'Why Artisanal Fragrances Remain a Signature Gift',
    slug: 'why-artisanal-fragrances-remain-signature-gift',
    excerpt:
      'Choosing lasting amber, oud, and floral compositions housed in presentation-ready crystal flacons.',
    content:
      'Fragrance holds a timeless role across milestones, weddings, and Eid celebrations.\n\nPure oil extractions and carefully balanced Eau de Parfum blends linger gracefully on skin and fabric, offering a quiet daily reminder of the giver.\n\nPresented inside a velvet-lined black and gold box, a crystal decanter feels unmistakably elevated.',
    imageUrl: '/images/hero-luxury-atelier.jpg',
    category: 'Fragrance',
    date: '2025-01-25',
    author: 'MINAL KHAN Atelier',
    readTime: '3 min read',
    published: true,
  },
];

export const INITIAL_FAQS: FAQItem[] = [
  {
    id: 'faq_1',
    question: 'How do I place an order on MINAL KHAN?',
    answer:
      'Browse our catalog or craft a hamper inside Build Your Own Box. Add your items to the cart, enter delivery details, choose your preferred payment method (Bank Transfer or supported online gateway), and confirm your order reference on WhatsApp.',
    category: 'Ordering',
    order: 1,
  },
  {
    id: 'faq_2',
    question: 'What payment methods are accepted?',
    answer:
      'We accept Advance Bank Transfer with receipt verification, and online payment options (JazzCash, Easypaisa, and Visa/Mastercard) when enabled by our gateway credentials. We do not offer Cash on Delivery.',
    category: 'Payment',
    order: 2,
  },
  {
    id: 'faq_3',
    question: 'How do I check my order status?',
    answer:
      'All order status enquiries and dispatch updates are handled directly through our official WhatsApp concierge. Simply tap WhatsApp Support and share your MK order reference number.',
    category: 'Support',
    order: 3,
  },
  {
    id: 'faq_4',
    question: 'How long does delivery take across Pakistan?',
    answer:
      'Lahore, Karachi, Islamabad, and Rawalpindi orders typically arrive within 1 to 3 business days. Other cities nationwide take 2 to 4 business days with protective fragile packaging.',
    category: 'Delivery',
    order: 4,
  },
  {
    id: 'faq_5',
    question: 'Are price invoices placed inside surprise gifts?',
    answer:
      'No. Because all orders are settled in advance, we never include pricing receipts inside the recipient parcel — only your personalized note card.',
    category: 'Gifting',
    order: 5,
  },
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  whatsappNumber: '923001234567',
  whatsappHelpButtonText: 'WhatsApp Support',
  whatsappHelpMessage:
    'Hello MINAL KHAN! I would like assistance with luxury gifts and delivery across Pakistan.',
  whatsappHelpEnabled: true,
  storeName: 'MINAL KHAN',
  tagline: 'Luxury Gifts & Customized Gift Boxes',
  defaultLanguage: 'en',
  deliveryCharges: 250,
  freeDeliveryThreshold: 4500,
  estimatedDeliveryDays: '1 to 3 business days across Pakistan',
  shippingNotes: 'Multi-layer cushioned transit packaging with signature MINAL KHAN seals.',
  contactPhone: '+92 300 1234567',
  address: 'Lahore & Karachi — Nationwide Delivery Across Pakistan',
  announcement: 'Complimentary Nationwide Delivery on orders over Rs. 4,500',
  announcements: INITIAL_ANNOUNCEMENTS,
  trustItems: INITIAL_TRUST_ITEMS,
  heroBanners: INITIAL_HERO_BANNERS,
  heroAutoSlideDuration: 6,
  homepageSections: DEFAULT_HOMEPAGE_SECTIONS,
  themeSettings: {
    primaryColor: '#0A0A0A',
    secondaryColor: '#1e1b17',
    blushColor: '#f2ece0',
    accentColor: '#D89682',
    creamBg: '#faf7f2',
    charcoalText: '#1c1917',
    primaryGreen: '#0A0A0A',
    goldAccent: '#D89682',
    blushPinkAccent: '#f2ece0',
  },
  bankDetails: {
    bankName: 'Meezan Bank Ltd / Bank Alfalah / HBL',
    accountTitle: 'MINAL KHAN GIFT STORE',
    accountNumber: '0102030405060708',
    iban: 'PK00MEZN0001020304050607',
    branch: 'Gulberg Main Boulevard Branch, Lahore',
    instructions:
      '1. Transfer the exact order total via online banking or ATM.\n2. Save a clear screenshot of the payment confirmation.\n3. Upload the receipt below before placing your order.\n4. Our team will verify and confirm dispatch on WhatsApp.',
    qrImageUrl: '',
    receiptRequired: true,
    isActive: true,
  },
  paymentGateways: DEFAULT_PAYMENT_GATEWAYS,
  animationSettings: DEFAULT_ANIMATION_SETTINGS,
  brandSettings: DEFAULT_BRAND_SETTINGS,
  seoSettings: DEFAULT_SEO_SETTINGS,
  navigationLinks: DEFAULT_NAVIGATION_LINKS,
  secondaryPromos: DEFAULT_SECONDARY_PROMOS,
  promoBanner: DEFAULT_PROMO_BANNER,
  sponsoredAd: DEFAULT_SPONSORED_AD,
  policies: DEFAULT_POLICIES,
  isInitialized: true,
};

// Manual reference data (NEVER auto-seeded over live Firestore products)
export const INITIAL_PRODUCTS: Product[] = [];
