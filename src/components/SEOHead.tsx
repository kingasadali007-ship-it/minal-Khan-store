import React, { useEffect } from 'react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';

interface SEOHeadProps {
  currentView: string;
  selectedProduct?: Product | null;
  categoryFilter?: string;
  occasionFilter?: string;
}

const DEFAULT_BASE_URL = 'https://minalkhan.store';

export const SEOHead: React.FC<SEOHeadProps> = ({
  currentView,
  selectedProduct,
  categoryFilter,
  occasionFilter,
}) => {
  const { storeSettings, categories } = useStore();
  const seo = storeSettings.seoSettings;

  useEffect(() => {
    const BASE_URL = (seo?.canonicalBaseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '');
    const defaultOg = seo?.ogImageUrl
      ? seo.ogImageUrl.startsWith('http')
        ? seo.ogImageUrl
        : `${BASE_URL}${seo.ogImageUrl.startsWith('/') ? '' : '/'}${seo.ogImageUrl}`
      : `${BASE_URL}/images/og-minal-khan.jpg`;

    // 1. Compute Page-Specific SEO Metadata
    let title = seo?.siteTitle || 'MINAL KHAN | Premium Luxury Online Store in Pakistan';
    let description =
      seo?.metaDescription ||
      'Shop premium curated products in Pakistan at MINAL KHAN. Fragrances, watches, wallets, chocolates, jewellery, home essentials and bespoke gift boxes.';
    const keywords = seo?.metaKeywords || '';
    let canonicalPath = '/';
    let isNoIndex = false;
    let ogType = 'website';
    let ogImage = defaultOg;

    // Breadcrumb array
    const breadcrumbs = [
      { name: 'Home', url: `${BASE_URL}/` },
    ];

    switch (currentView) {
      case 'home':
        title = seo?.siteTitle || 'MINAL KHAN | Premium Luxury Online Store in Pakistan';
        canonicalPath = '/';
        break;

      case 'shop': {
        if (categoryFilter && categoryFilter !== 'All') {
          const matchedCat = categories.find(
            (c) => c.name.toLowerCase() === categoryFilter.toLowerCase()
          );
          title =
            matchedCat?.seoTitle?.trim() ||
            `${categoryFilter} | Shop Online at MINAL KHAN`;
          description =
            matchedCat?.seoDescription?.trim() ||
            `Explore ${categoryFilter.toLowerCase()} at MINAL KHAN Pakistan. Quality products, luxury presentation, verified payments, and nationwide delivery.`;
          breadcrumbs.push({ name: 'Shop All', url: `${BASE_URL}/shop` });
          breadcrumbs.push({
            name: categoryFilter,
            url: `${BASE_URL}/shop?category=${encodeURIComponent(matchedCat?.slug || categoryFilter)}`,
          });
        } else if (occasionFilter && occasionFilter !== 'All') {
          title = `${occasionFilter} Collection | MINAL KHAN`;
          description = `Explore curated ${occasionFilter.toLowerCase()} selections and seasonal offers at MINAL KHAN with nationwide delivery across Pakistan.`;
          breadcrumbs.push({ name: 'Shop All', url: `${BASE_URL}/shop` });
        } else {
          title = 'Shop All Products | MINAL KHAN Online Store Pakistan';
          description =
            'Browse perfumes, watches, accessories, leather goods, chocolates, home essentials and custom boxes with nationwide delivery across Pakistan.';
          breadcrumbs.push({ name: 'Shop All', url: `${BASE_URL}/shop` });
        }
        canonicalPath = '/shop';
        break;
      }

      case 'categories':
        title = 'Shop by Category | MINAL KHAN Online Store';
        description =
          'Browse dynamic shopping categories at MINAL KHAN including perfumes, watches, leather goods, accessories, chocolates, and lifestyle essentials.';
        canonicalPath = '/categories';
        breadcrumbs.push({ name: 'Categories', url: `${BASE_URL}/categories` });
        break;

      case 'occasions':
        title = 'Seasonal Collections & Occasions | MINAL KHAN';
        description =
          'Explore curated seasonal collections and milestone edits for Eid, weddings, birthdays, anniversaries, and corporate orders across Pakistan.';
        canonicalPath = '/occasions';
        breadcrumbs.push({ name: 'Collections', url: `${BASE_URL}/occasions` });
        break;

      case 'box-builder':
        title = 'Build Your Own Custom Box | MINAL KHAN';
        description =
          'Design your bespoke box: handpick premium items, select luxury box and satin ribbon finishes, and add a personalized note card.';
        canonicalPath = '/gift-box';
        breadcrumbs.push({ name: 'Build Your Own Box', url: `${BASE_URL}/gift-box` });
        break;

      case 'product-detail':
        if (selectedProduct && selectedProduct.isActive !== false) {
          title =
            selectedProduct.seoTitle?.trim() ||
            `${selectedProduct.name} | MINAL KHAN`;
          description =
            selectedProduct.seoDescription?.trim() ||
            (selectedProduct.description
              ? `${selectedProduct.description.slice(0, 150)}... Order online at MINAL KHAN Pakistan.`
              : `Order ${selectedProduct.name} from MINAL KHAN with nationwide delivery across Pakistan.`);
          canonicalPath = `/shop?product=${selectedProduct.id}`;
          ogType = 'product';
          if (selectedProduct.imageUrl) {
            ogImage = selectedProduct.imageUrl;
          }
          breadcrumbs.push({ name: 'Shop All', url: `${BASE_URL}/shop` });
          if (selectedProduct.category) {
            breadcrumbs.push({
              name: selectedProduct.category,
              url: `${BASE_URL}/shop`,
            });
          }
          breadcrumbs.push({
            name: selectedProduct.name,
            url: `${BASE_URL}/shop?product=${selectedProduct.id}`,
          });
        } else {
          title = 'Product Unavailable | MINAL KHAN';
          description = 'This product is currently unavailable or has been removed from our catalog.';
          isNoIndex = true;
          canonicalPath = '/shop';
        }
        break;

      case 'cart':
        title = 'Gift Cart | MINAL KHAN';
        description = 'Review your selected luxury gifts and custom gift hampers.';
        canonicalPath = '/cart';
        isNoIndex = true;
        break;

      case 'checkout':
        title = 'Secure Checkout | Advance Bank Transfer | MINAL KHAN';
        description = 'Complete your gift order with secure advance bank transfer verification.';
        canonicalPath = '/checkout';
        isNoIndex = true;
        break;

      case 'blogs':
        title = 'Gifting Journal & Inspiration | MINAL KHAN Pakistan';
        description = 'Curated gifting ideas, etiquette guides, anniversary gifts and luxury hampers advice in Pakistan.';
        canonicalPath = '/blogs';
        breadcrumbs.push({ name: 'Journal', url: `${BASE_URL}/blogs` });
        break;

      case 'faq':
        title = 'Frequently Asked Questions & Support | MINAL KHAN';
        description = 'Answers regarding advance bank transfers, express delivery in Karachi, Lahore & Islamabad, and customized gift boxes.';
        canonicalPath = '/faq';
        breadcrumbs.push({ name: 'FAQ', url: `${BASE_URL}/faq` });
        break;

      case 'shipping':
        title = 'Shipping, Delivery & Payment Policy | MINAL KHAN';
        description = 'Nationwide courier shipping timelines, advance bank transfer verification, and safe transit guarantees.';
        canonicalPath = '/shipping';
        breadcrumbs.push({ name: 'Shipping Policy', url: `${BASE_URL}/shipping` });
        break;

      case 'wishlist':
        title = 'Saved Wishlist | MINAL KHAN';
        description = 'Your favorite luxury gifts and custom hampers saved for later.';
        canonicalPath = '/wishlist';
        isNoIndex = true;
        break;

      case 'account':
      case 'auth':
        title = 'Customer Portal | MINAL KHAN';
        description = 'Customer account and order history.';
        canonicalPath = '/account';
        isNoIndex = true;
        break;

      case 'about':
        title = 'About Us | The Art of Luxury Gifting | MINAL KHAN';
        description =
          'Learn about MINAL KHAN - Pakistan’s premier destination for bespoke, unforgettable gift-giving experiences.';
        canonicalPath = '/about';
        breadcrumbs.push({ name: 'About Us', url: `${BASE_URL}/about` });
        break;

      case 'contact':
        title = 'Contact & VIP WhatsApp Concierge | MINAL KHAN';
        description =
          'Reach out to our gifting specialists for custom orders, corporate hampers, and express same-day delivery support in Pakistan.';
        canonicalPath = '/contact';
        breadcrumbs.push({ name: 'Contact Us', url: `${BASE_URL}/contact` });
        break;

      case 'privacy':
        title = 'Privacy Policy | MINAL KHAN';
        canonicalPath = '/privacy';
        isNoIndex = true;
        break;

      case 'terms':
        title = 'Terms of Service & Delivery Information | MINAL KHAN';
        canonicalPath = '/terms';
        isNoIndex = true;
        break;

      case 'admin':
        title = 'Admin Management Portal | MINAL KHAN';
        canonicalPath = '/admin';
        isNoIndex = true;
        break;

      default:
        break;
    }

    // 2. Apply document title
    document.title = title;

    // 3. Helper to safely update or create <meta> tags
    const setMetaTag = (attrName: string, attrVal: string, content: string) => {
      let meta = document.querySelector(`meta[${attrName}="${attrVal}"]`) as HTMLMetaElement | null;
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute(attrName, attrVal);
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', content);
    };

    // 4. Update Meta Description, Keywords & Robots
    setMetaTag('name', 'description', description);
    if (keywords.trim()) {
      setMetaTag('name', 'keywords', keywords.trim());
    }
    setMetaTag(
      'name',
      'robots',
      isNoIndex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );
    setMetaTag('name', 'googlebot', isNoIndex ? 'noindex, nofollow' : 'index, follow');

    if (seo?.googleSiteVerification?.trim()) {
      setMetaTag('name', 'google-site-verification', seo.googleSiteVerification.trim());
    }

    // 5. Update Open Graph & Twitter Tags
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:url', `${BASE_URL}${canonicalPath}`);
    setMetaTag('property', 'og:type', ogType);
    setMetaTag('property', 'og:image', ogImage);

    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', ogImage);
    setMetaTag('name', 'twitter:url', `${BASE_URL}${canonicalPath}`);

    // 6. Update Canonical Link
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', `${BASE_URL}${canonicalPath}`);

    // 7. Inject Dynamic BreadcrumbList Structured Data (JSON-LD)
    const breadcrumbScriptId = 'minal-jsonld-breadcrumbs';
    let breadcrumbScript = document.getElementById(breadcrumbScriptId) as HTMLScriptElement | null;
    if (breadcrumbs.length > 1 && !isNoIndex) {
      const breadcrumbData = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbs.map((b, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: b.name,
          item: b.url,
        })),
      };
      if (!breadcrumbScript) {
        breadcrumbScript = document.createElement('script');
        breadcrumbScript.id = breadcrumbScriptId;
        breadcrumbScript.type = 'application/ld+json';
        document.head.appendChild(breadcrumbScript);
      }
      breadcrumbScript.textContent = JSON.stringify(breadcrumbData);
    } else if (breadcrumbScript) {
      breadcrumbScript.remove();
    }

    // 8. Inject Dynamic Product Structured Data (JSON-LD)
    const productScriptId = 'minal-jsonld-product';
    let productScript = document.getElementById(productScriptId) as HTMLScriptElement | null;
    if (currentView === 'product-detail' && selectedProduct && !isNoIndex) {
      const effectivePrice = selectedProduct.salePrice ?? selectedProduct.price;
      const productSchema: Record<string, any> = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: selectedProduct.name,
        image: selectedProduct.imageUrl ? [selectedProduct.imageUrl] : [ogImage],
        description:
          selectedProduct.seoDescription?.trim() ||
          selectedProduct.description ||
          `${selectedProduct.name} at MINAL KHAN`,
        sku: selectedProduct.sku || `MK-${selectedProduct.id.slice(0, 8)}`,
        brand: {
          '@type': 'Brand',
          name: 'MINAL KHAN',
        },
        category: selectedProduct.category,
        offers: {
          '@type': 'Offer',
          url: `${BASE_URL}/shop?product=${selectedProduct.id}`,
          priceCurrency: 'PKR',
          price: effectivePrice,
          availability:
            selectedProduct.stock > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: {
            '@type': 'Organization',
            name: 'MINAL KHAN',
          },
        },
      };

      // Only emit aggregateRating when real reviewCount and rating exist (never fake schema)
      if (
        typeof selectedProduct.reviewCount === 'number' &&
        selectedProduct.reviewCount > 0 &&
        typeof selectedProduct.rating === 'number' &&
        selectedProduct.rating > 0
      ) {
        productSchema.aggregateRating = {
          '@type': 'AggregateRating',
          ratingValue: selectedProduct.rating,
          reviewCount: selectedProduct.reviewCount,
        };
      }

      if (!productScript) {
        productScript = document.createElement('script');
        productScript.id = productScriptId;
        productScript.type = 'application/ld+json';
        document.head.appendChild(productScript);
      }
      productScript.textContent = JSON.stringify(productSchema);
    } else if (productScript) {
      productScript.remove();
    }
  }, [currentView, selectedProduct, categoryFilter, occasionFilter, categories, seo?.siteTitle, seo?.metaDescription, seo?.metaKeywords, seo?.ogImageUrl, seo?.canonicalBaseUrl, seo?.googleSiteVerification]);

  return null;
};
