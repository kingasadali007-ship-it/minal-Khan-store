import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  Heart,
  ShoppingBag,
  MessageCircle,
  ShieldCheck,
  Truck,
  Gift,
  Minus,
  Plus,
  Check,
  Star,
  Clock,
  Loader2,
} from 'lucide-react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { useToast } from '../components/ToastProvider';
import { ProductCard } from '../components/ProductCard';
import { SmartImage } from '../components/SmartImage';

interface ProductDetailPageProps {
  product: Product;
  onBack: () => void;
  onInstantWhatsApp: (product: Product, quantity: number) => void;
  setCurrentView: (view: string) => void;
  onSelectProduct: (product: Product) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  product,
  onBack,
  onInstantWhatsApp,
  setCurrentView,
  onSelectProduct,
}) => {
  const {
    addToCart,
    toggleWishlist,
    isInWishlist,
    products,
    reviews,
    addCustomerReview,
    storeSettings,
    recentlyViewedIds,
    trackProductView,
  } = useStore();
  const { showToast } = useToast();

  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>(product.sizes?.[0] || '');
  const [selectedColor, setSelectedColor] = useState<string>(product.colors?.[0] || '');
  const [zoomOrigin, setZoomOrigin] = useState('50% 50%');
  const [isZooming, setIsZooming] = useState(false);

  // Review form state
  const [revName, setRevName] = useState('');
  const [revCity, setRevCity] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  useEffect(() => {
    setQuantity(1);
    setActiveImage(0);
    setSelectedSize(product.sizes?.[0] || '');
    setSelectedColor(product.colors?.[0] || '');
    setReviewSubmitted(false);
    trackProductView(product.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  const gallery = useMemo(() => {
    const list = [product.imageUrl, ...(product.images || [])].filter(
      (u): u is string => Boolean(u && u.trim())
    );
    return Array.from(new Set(list));
  }, [product]);

  const currentImg = gallery[activeImage] || product.imageUrl;

  const hasSale =
    typeof product.salePrice === 'number' &&
    product.salePrice > 0 &&
    product.salePrice < product.price;
  const effectivePrice = hasSale ? product.salePrice! : product.price;
  const discountPct = hasSale
    ? Math.round(((product.price - product.salePrice!) / product.price) * 100)
    : 0;
  const wishlisted = isInWishlist(product.id);
  const outOfStock = product.stock <= 0;

  const productReviews = useMemo(() => {
    const approved = reviews.filter((r) => r.isApproved !== false);
    const exact = approved.filter(
      (r) =>
        r.productId === product.id ||
        (r.productName && r.productName.toLowerCase() === product.name.toLowerCase())
    );
    return exact;
  }, [reviews, product]);

  const averageRating = useMemo(() => {
    if (productReviews.length > 0) {
      const sum = productReviews.reduce((acc, r) => acc + (r.rating || 5), 0);
      return sum / productReviews.length;
    }
    return product.rating || 0;
  }, [productReviews, product.rating]);

  const related = useMemo(
    () =>
      products
        .filter(
          (p) =>
            p.id !== product.id &&
            p.isActive !== false &&
            p.category.toLowerCase() === product.category.toLowerCase()
        )
        .slice(0, 4),
    [products, product]
  );

  const recentlyViewed = useMemo(() => {
    const map = new Map(
      products.filter((p) => p.isActive !== false && p.id !== product.id).map((p) => [p.id, p])
    );
    return recentlyViewedIds
      .map((id) => map.get(id))
      .filter((p): p is Product => Boolean(p))
      .slice(0, 4);
  }, [recentlyViewedIds, products, product.id]);

  const buildVariantPayload = () => {
    const payload: { size?: string; color?: string } = {};
    if (selectedSize) payload.size = selectedSize;
    if (selectedColor) payload.color = selectedColor;
    return Object.keys(payload).length > 0 ? payload : undefined;
  };

  const handleAdd = () => {
    if (outOfStock) return;
    addToCart(product, quantity, buildVariantPayload());
    setAddedFeedback(true);
    showToast(`Added ${quantity} × "${product.name}" to your cart`, 'success');
    window.setTimeout(() => setAddedFeedback(false), 1500);
  };

  const handleBuyNow = () => {
    if (outOfStock) return;
    addToCart(product, quantity, buildVariantPayload());
    setCurrentView('checkout');
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revComment.trim()) {
      showToast('Please enter your name and review comment.', 'warning');
      return;
    }
    setSubmittingReview(true);
    try {
      await addCustomerReview({
        customerName: revName.trim(),
        city: revCity.trim() || 'Pakistan',
        rating: revRating,
        comment: revComment.trim(),
        productId: product.id,
        productName: product.name,
      });
      setRevName('');
      setRevCity('');
      setRevRating(5);
      setRevComment('');
      setReviewSubmitted(true);
      showToast('Thank you! Your review has been submitted for approval.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not submit review right now.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin(`${x}% ${y}%`);
  };

  return (
    <div className="bg-white text-[#1F1F1F] min-h-screen py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#4A4A4A] hover:text-[#D94A77] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#D94A77]" />
          <span>Back to Shop</span>
        </button>

        {/* Main Product Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Interactive Gallery with Zoom */}
          <div className="lg:col-span-6 space-y-4">
            <div
              onMouseEnter={() => setIsZooming(true)}
              onMouseLeave={() => setIsZooming(false)}
              onMouseMove={handleMouseMove}
              className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden bg-[#FFF5F8] border border-[#FCE4EC] cursor-zoom-in"
            >
              {currentImg ? (
                <SmartImage
                  src={currentImg}
                  alt={product.imageAlt?.trim() || product.name}
                  priority
                  shimmerVariant="light"
                  style={{
                    transformOrigin: zoomOrigin,
                    transform: isZooming ? 'scale(1.6)' : 'scale(1)',
                  }}
                  className="w-full h-full object-cover transform-gpu transition-transform duration-200 ease-out"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#D94A77]">
                  <Gift className="w-16 h-16" />
                </div>
              )}
              {hasSale && (
                <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#E85D88] text-white text-xs font-bold uppercase tracking-wider tabular-nums pointer-events-none">
                  -{discountPct}% · Save Rs. {(product.price - product.salePrice!).toLocaleString()}
                </span>
              )}
              {!hasSale && product.badge && (
                <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#FCE4EC] text-[#D94A77] text-[11px] font-semibold uppercase tracking-[0.16em] border border-[#F5B8CC] pointer-events-none">
                  {product.badge}
                </span>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                {gallery.map((img, i) => (
                  <button
                    key={img + i}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer bg-[#FFF5F8] ${
                      i === activeImage
                        ? 'border-[#D94A77]'
                        : 'border-[#FCE4EC] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <SmartImage
                      src={img}
                      alt={`${product.name} ${i + 1}`}
                      priority={i < 4}
                      shimmerVariant="light"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Purchase Panel */}
          <div className="lg:col-span-6 bg-[#FFF5F8] border border-[#FCE4EC] rounded-2xl p-6 sm:p-8 space-y-6 lg:sticky lg:top-28">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D94A77]">
                <span>{product.category}</span>
                {product.subcategory && (
                  <>
                    <span className="text-[#D94A77]/40">·</span>
                    <span className="text-[#1F1F1F]">{product.subcategory}</span>
                  </>
                )}
                {product.occasion && (
                  <>
                    <span className="text-[#D94A77]/40">·</span>
                    <span className="text-[#4A4A4A]">{product.occasion}</span>
                  </>
                )}
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1F1F] leading-tight">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                {averageRating > 0 && (
                  <div className="flex items-center gap-1.5 text-[#E85D88]">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < Math.round(averageRating) ? 'fill-current' : 'opacity-30'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[#4A4A4A] tabular-nums">
                      {averageRating.toFixed(1)} ({productReviews.length || product.reviewCount || 1}{' '}
                      {(productReviews.length || product.reviewCount || 1) === 1 ? 'review' : 'reviews'})
                    </span>
                  </div>
                )}
                {product.sku && (
                  <p className="text-[11px] font-mono text-[#4A4A4A]">SKU: {product.sku}</p>
                )}
              </div>
            </div>

            <div className="flex items-baseline gap-3 pb-5 border-b border-[#FCE4EC] tabular-nums">
              <span className="text-2xl sm:text-3xl font-semibold text-[#1F1F1F]">
                Rs. {effectivePrice.toLocaleString()}
              </span>
              {hasSale && (
                <span className="text-base text-stone-400 line-through">
                  Rs. {product.price.toLocaleString()}
                </span>
              )}
              <span
                className={`ml-auto text-xs font-semibold ${
                  outOfStock ? 'text-rose-600' : 'text-emerald-700'
                }`}
              >
                {outOfStock ? 'Out of Stock' : `${product.stock} in stock`}
              </span>
            </div>

            <p className="text-sm text-[#4A4A4A] leading-relaxed whitespace-pre-line font-light">
              {product.description}
            </p>

            {/* Size Selector */}
            {product.sizes && product.sizes.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-[0.16em] text-[#1F1F1F]">Size</span>
                  <span className="text-[#D94A77] font-semibold">{selectedSize}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        selectedSize === sz
                          ? 'bg-[#E85D88] text-white border-[#E85D88]'
                          : 'bg-white text-[#1F1F1F] border-[#FCE4EC] hover:border-[#E85D88]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Color Selector */}
            {product.colors && product.colors.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-[0.16em] text-[#1F1F1F]">Color</span>
                  <span className="text-[#D94A77] font-semibold">{selectedColor}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((cl) => (
                    <button
                      key={cl}
                      type="button"
                      onClick={() => setSelectedColor(cl)}
                      className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        selectedColor === cl
                          ? 'bg-[#E85D88] text-white border-[#E85D88]'
                          : 'bg-white text-[#1F1F1F] border-[#FCE4EC] hover:border-[#E85D88]'
                      }`}
                    >
                      {cl}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Included Items */}
            {product.includedItems && product.includedItems.length > 0 && (
              <div className="p-4 rounded-xl bg-white border border-[#FCE4EC] space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D94A77]">
                  What’s Included
                </p>
                <ul className="space-y-1.5 text-xs text-[#4A4A4A]">
                  {product.includedItems.map((item, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-[#D94A77] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Specifications Table */}
            {product.specifications && product.specifications.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D94A77]">
                  Specifications
                </p>
                <div className="rounded-xl overflow-hidden border border-[#FCE4EC] divide-y divide-[#FCE4EC] text-xs">
                  {product.specifications.map((spec, idx) => (
                    <div key={`${spec.label}-${idx}`} className="grid grid-cols-12 px-3.5 py-2.5 bg-white">
                      <span className="col-span-5 text-[#4A4A4A] font-medium">{spec.label}</span>
                      <span className="col-span-7 text-[#1F1F1F] font-medium">{spec.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="flex items-center gap-4">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#1F1F1F]">
                Quantity
              </span>
              <div className="inline-flex items-center rounded-lg border border-[#FCE4EC] bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-[#4A4A4A] hover:text-[#D94A77] cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-bold tabular-nums text-[#1F1F1F]">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  className="p-2.5 text-[#4A4A4A] hover:text-[#D94A77] cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* CTAs */}
            <div className="space-y-3">
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={handleAdd}
                  className="flex-1 py-3.5 px-6 rounded-lg bg-[#E85D88] hover:bg-[#D94A77] text-white font-bold text-xs uppercase tracking-[0.16em] flex items-center justify-center gap-2 border border-[#E85D88] hover:border-[#D94A77] disabled:opacity-45 cursor-pointer transition-colors"
                >
                  {addedFeedback ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <ShoppingBag className="w-4 h-4" />
                  )}
                  <span>
                    {addedFeedback ? 'Added to Cart' : outOfStock ? 'Out of Stock' : 'Add to Cart'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    toggleWishlist(product.id);
                    showToast(wishlisted ? 'Removed from wishlist' : 'Saved to wishlist', 'info');
                  }}
                  aria-label="Toggle wishlist"
                  className={`px-4 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                    wishlisted
                      ? 'bg-[#E85D88] border-[#E85D88] text-white'
                      : 'bg-white border-[#FCE4EC] text-[#1F1F1F] hover:border-[#E85D88] hover:text-[#D94A77]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={handleBuyNow}
                className="btn-gold-shimmer w-full py-3.5 rounded-lg text-xs font-bold uppercase tracking-[0.16em] disabled:opacity-45 cursor-pointer"
              >
                Buy Now — Proceed to Checkout
              </button>

              {(() => {
                const cleanWa = (storeSettings.whatsappNumber || '923001234567')
                  .replace(/\D/g, '')
                  .replace(/^0/, '92');
                const origin =
                  typeof window !== 'undefined' ? window.location.origin : 'https://minalkhan.store';
                const prodUrl = `${origin}/shop?product=${encodeURIComponent(product.id)}`;
                const variantLine = [
                  selectedSize ? `Size/Box: ${selectedSize}` : '',
                  selectedColor ? `Color: ${selectedColor}` : '',
                ]
                  .filter(Boolean)
                  .join(' | ');
                const waMessage = [
                  'Assalam-o-Alaikum MINAL KHAN! I would like to order:',
                  '',
                  `Product: ${product.name}`,
                  product.sku ? `SKU: ${product.sku}` : '',
                  `Price: Rs. ${effectivePrice.toLocaleString()}`,
                  variantLine ? `Variant: ${variantLine}` : '',
                  `Quantity: ${quantity}`,
                  `Total: Rs. ${(effectivePrice * quantity).toLocaleString()}`,
                  `Link: ${prodUrl}`,
                  '',
                  'Please confirm availability and Cash on Delivery / payment details.',
                ]
                  .filter((line) => line !== '')
                  .join('\n');
                return (
                  <a
                    href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(waMessage)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 px-6 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-colors shadow-sm"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Order via WhatsApp</span>
                  </a>
                );
              })()}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[#FCE4EC] text-[11px] text-[#4A4A4A]">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#D94A77] shrink-0" />
                <span>{storeSettings.estimatedDeliveryDays || '1–3 days nationwide'}</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#D94A77] shrink-0" />
                <span>Cash on Delivery & Online Transfer</span>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Reviews & Interactive Review Form */}
        <section className="pt-10 border-t border-[#FCE4EC] grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#D94A77]">
                Verified Feedback
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#1F1F1F]">
                Customer Reviews ({productReviews.length})
              </h2>
            </div>

            {productReviews.length === 0 ? (
              <div className="bg-[#FFF5F8] border border-[#FCE4EC] rounded-xl p-8 text-center space-y-2">
                <Star className="w-7 h-7 text-[#E85D88] mx-auto" />
                <p className="text-xs text-[#4A4A4A]">
                  No published reviews for this product yet. Be the first to share your experience.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {productReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="bg-[#FFF5F8] border border-[#FCE4EC] rounded-xl p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 text-[#E85D88]">
                        {Array.from({ length: Math.min(5, rev.rating || 5) }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                      <span className="text-[11px] text-[#4A4A4A]">{rev.date}</span>
                    </div>
                    <p className="text-xs sm:text-[13px] text-[#4A4A4A] italic font-light leading-relaxed">
                      “{rev.comment}”
                    </p>
                    <p className="text-xs font-semibold text-[#1F1F1F]">
                      {rev.customerName}{' '}
                      <span className="text-[#D94A77] font-normal">· {rev.city}</span>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-[#FFF5F8] border border-[#FCE4EC] rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#1F1F1F]">Write a Review</h3>
            {reviewSubmitted ? (
              <div className="p-4 rounded-xl bg-white border border-[#E85D88]/50 text-xs text-[#1F1F1F] space-y-1">
                <p className="font-semibold text-[#D94A77]">Review submitted for moderation.</p>
                <p className="text-[#4A4A4A]">
                  Once approved by our team, your feedback will appear publicly on this page.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-[#4A4A4A] font-semibold mb-1.5">Your Rating</label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRevRating(star)}
                        className="p-1 cursor-pointer"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= revRating ? 'text-[#E85D88] fill-current' : 'text-stone-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#4A4A4A] font-semibold mb-1">Name *</label>
                    <input
                      type="text"
                      required
                      value={revName}
                      onChange={(e) => setRevName(e.target.value)}
                      placeholder="Your name"
                      className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#FCE4EC] text-[#1F1F1F] outline-none focus:border-[#D94A77]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#4A4A4A] font-semibold mb-1">City</label>
                    <input
                      type="text"
                      value={revCity}
                      onChange={(e) => setRevCity(e.target.value)}
                      placeholder="Lahore / Karachi"
                      className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#FCE4EC] text-[#1F1F1F] outline-none focus:border-[#D94A77]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[#4A4A4A] font-semibold mb-1">Your Review *</label>
                  <textarea
                    rows={3}
                    required
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    placeholder="Share your thoughts on quality and presentation..."
                    className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#FCE4EC] text-[#1F1F1F] outline-none focus:border-[#D94A77]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="btn-gold-shimmer w-full py-3 rounded-lg text-[11px] font-bold uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submittingReview && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Submit Review</span>
                </button>
              </form>
            )}
          </div>
        </section>

        {/* Related */}
        {related.length > 0 && (
          <div className="space-y-6 pt-10 border-t border-[#FCE4EC]">
            <h2 className="font-display text-2xl font-semibold text-[#1F1F1F]">You May Also Like</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {related.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  variant="light"
                  onSelectProduct={onSelectProduct}
                  onInstantWhatsApp={(prod) => onInstantWhatsApp(prod, 1)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Recently Viewed */}
        {recentlyViewed.length > 0 && (
          <div className="space-y-6 pt-10 border-t border-[#FCE4EC]">
            <div className="flex items-center gap-2 text-[#D94A77]">
              <Clock className="w-4 h-4" />
              <h2 className="font-display text-2xl font-semibold text-[#1F1F1F]">Recently Viewed</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {recentlyViewed.map((p) => (
                <ProductCard
                  key={`rv-${p.id}`}
                  product={p}
                  variant="light"
                  onSelectProduct={onSelectProduct}
                  onInstantWhatsApp={(prod) => onInstantWhatsApp(prod, 1)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
