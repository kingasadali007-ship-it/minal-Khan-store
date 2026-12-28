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
    <div className="bg-[#0A0A0A] text-[#faf7f2] min-h-screen py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#e8dfd0]/75 hover:text-[#F5C7B8] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#D89682]" />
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
              className="relative aspect-[4/5] w-full overflow-hidden bg-[#141210] border border-[#D89682]/25 cursor-zoom-in"
            >
              {currentImg ? (
                <SmartImage
                  src={currentImg}
                  alt={product.imageAlt?.trim() || product.name}
                  priority
                  shimmerVariant="dark"
                  style={{
                    transformOrigin: zoomOrigin,
                    transform: isZooming ? 'scale(1.6)' : 'scale(1)',
                  }}
                  className="w-full h-full object-cover transform-gpu transition-transform duration-200 ease-out"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#D89682]">
                  <Gift className="w-16 h-16" />
                </div>
              )}
              {hasSale && (
                <span className="absolute top-4 left-4 px-3 py-1 bg-[#D89682] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider tabular-nums pointer-events-none">
                  -{discountPct}% · Save Rs. {(product.price - product.salePrice!).toLocaleString()}
                </span>
              )}
              {!hasSale && product.badge && (
                <span className="absolute top-4 left-4 px-3 py-1 bg-[#0A0A0A]/85 text-[#F5C7B8] text-[11px] font-semibold uppercase tracking-[0.16em] border border-[#D89682]/40 pointer-events-none">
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
                    className={`w-20 h-20 overflow-hidden border-2 shrink-0 transition-all cursor-pointer bg-[#141210] ${
                      i === activeImage
                        ? 'border-[#D89682]'
                        : 'border-white/10 opacity-65 hover:opacity-100'
                    }`}
                  >
                    <SmartImage
                      src={img}
                      alt={`${product.name} ${i + 1}`}
                      priority={i < 4}
                      shimmerVariant="dark"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Purchase Panel */}
          <div className="lg:col-span-6 bg-[#121010] border border-[#D89682]/25 p-6 sm:p-8 space-y-6 lg:sticky lg:top-28">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D89682]">
                <span>{product.category}</span>
                {product.subcategory && (
                  <>
                    <span className="text-white/25">·</span>
                    <span className="text-[#F5C7B8]">{product.subcategory}</span>
                  </>
                )}
                {product.occasion && (
                  <>
                    <span className="text-white/25">·</span>
                    <span className="text-[#e8dfd0]/60">{product.occasion}</span>
                  </>
                )}
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#faf7f2] leading-tight">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                {averageRating > 0 && (
                  <div className="flex items-center gap-1.5 text-[#D89682]">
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
                    <span className="text-[#e8dfd0]/80 tabular-nums">
                      {averageRating.toFixed(1)} ({productReviews.length || product.reviewCount || 1}{' '}
                      {(productReviews.length || product.reviewCount || 1) === 1 ? 'review' : 'reviews'})
                    </span>
                  </div>
                )}
                {product.sku && (
                  <p className="text-[11px] font-mono text-[#e8dfd0]/45">SKU: {product.sku}</p>
                )}
              </div>
            </div>

            <div className="flex items-baseline gap-3 pb-5 border-b border-white/10 tabular-nums">
              <span className="text-2xl sm:text-3xl font-semibold text-[#F5C7B8]">
                Rs. {effectivePrice.toLocaleString()}
              </span>
              {hasSale && (
                <span className="text-base text-[#e8dfd0]/40 line-through">
                  Rs. {product.price.toLocaleString()}
                </span>
              )}
              <span
                className={`ml-auto text-xs font-semibold ${
                  outOfStock ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {outOfStock ? 'Out of Stock' : `${product.stock} in stock`}
              </span>
            </div>

            <p className="text-sm text-[#e8dfd0]/80 leading-relaxed whitespace-pre-line font-light">
              {product.description}
            </p>

            {/* Size Selector */}
            {product.sizes && product.sizes.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-[0.16em] text-[#e8dfd0]/85">Size</span>
                  <span className="text-[#D89682] font-semibold">{selectedSize}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`px-4 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                        selectedSize === sz
                          ? 'bg-[#D89682] text-[#0A0A0A] border-[#D89682]'
                          : 'bg-[#0A0A0A] text-[#faf7f2] border-white/15 hover:border-[#D89682]/60'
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
                  <span className="font-bold uppercase tracking-[0.16em] text-[#e8dfd0]/85">Color</span>
                  <span className="text-[#D89682] font-semibold">{selectedColor}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((cl) => (
                    <button
                      key={cl}
                      type="button"
                      onClick={() => setSelectedColor(cl)}
                      className={`px-4 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                        selectedColor === cl
                          ? 'bg-[#D89682] text-[#0A0A0A] border-[#D89682]'
                          : 'bg-[#0A0A0A] text-[#faf7f2] border-white/15 hover:border-[#D89682]/60'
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
              <div className="p-4 bg-[#0A0A0A] border border-[#D89682]/20 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D89682]">
                  What’s Included
                </p>
                <ul className="space-y-1.5 text-xs text-[#e8dfd0]/80">
                  {product.includedItems.map((item, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-[#D89682] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Specifications Table */}
            {product.specifications && product.specifications.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D89682]">
                  Specifications
                </p>
                <div className="border border-white/10 divide-y divide-white/10 text-xs">
                  {product.specifications.map((spec, idx) => (
                    <div key={`${spec.label}-${idx}`} className="grid grid-cols-12 px-3.5 py-2.5 bg-[#0A0A0A]">
                      <span className="col-span-5 text-[#e8dfd0]/60 font-medium">{spec.label}</span>
                      <span className="col-span-7 text-[#faf7f2] font-medium">{spec.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="flex items-center gap-4">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#e8dfd0]/85">
                Quantity
              </span>
              <div className="inline-flex items-center border border-[#D89682]/30 bg-[#0A0A0A]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-[#e8dfd0] hover:text-[#D89682] cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-bold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  className="p-2.5 text-[#e8dfd0] hover:text-[#D89682] cursor-pointer"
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
                  className="flex-1 py-3.5 px-6 bg-[#0A0A0A] hover:bg-[#1a1714] text-[#F5C7B8] font-bold text-xs uppercase tracking-[0.16em] flex items-center justify-center gap-2 border border-[#D89682]/45 disabled:opacity-45 cursor-pointer transition-colors"
                >
                  {addedFeedback ? (
                    <Check className="w-4 h-4 text-[#D89682]" />
                  ) : (
                    <ShoppingBag className="w-4 h-4 text-[#D89682]" />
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
                  className={`px-4 border flex items-center justify-center cursor-pointer transition-colors ${
                    wishlisted
                      ? 'bg-[#D89682] border-[#D89682] text-[#0A0A0A]'
                      : 'border-white/20 text-[#faf7f2] hover:border-[#D89682] hover:text-[#D89682]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={handleBuyNow}
                className="btn-gold-shimmer w-full py-3.5 text-xs font-bold uppercase tracking-[0.16em] disabled:opacity-45 cursor-pointer"
              >
                Buy Now — Proceed to Checkout
              </button>

              <button
                type="button"
                onClick={() => onInstantWhatsApp(product, quantity)}
                className="w-full py-3 border border-white/20 hover:border-[#D89682] text-[#faf7f2] hover:text-[#F5C7B8] text-xs font-semibold uppercase tracking-[0.14em] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#D89682]" />
                <span>Order or Enquire on WhatsApp</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/10 text-[11px] text-[#e8dfd0]/70">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#D89682] shrink-0" />
                <span>{storeSettings.estimatedDeliveryDays || '1–3 days nationwide'}</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#D89682] shrink-0" />
                <span>Advance Payment Verified</span>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Reviews & Interactive Review Form */}
        <section className="pt-10 border-t border-[#D89682]/20 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#D89682]">
                Verified Feedback
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#faf7f2]">
                Customer Reviews ({productReviews.length})
              </h2>
            </div>

            {productReviews.length === 0 ? (
              <div className="bg-[#121010] border border-[#D89682]/15 p-8 text-center space-y-2">
                <Star className="w-7 h-7 text-[#D89682]/60 mx-auto" />
                <p className="text-xs text-[#e8dfd0]/65">
                  No published reviews for this product yet. Be the first to share your experience.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {productReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="bg-[#121010] border border-[#D89682]/20 p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 text-[#D89682]">
                        {Array.from({ length: Math.min(5, rev.rating || 5) }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                      <span className="text-[11px] text-[#e8dfd0]/45">{rev.date}</span>
                    </div>
                    <p className="text-xs sm:text-[13px] text-[#e8dfd0]/85 italic font-light leading-relaxed">
                      “{rev.comment}”
                    </p>
                    <p className="text-xs font-semibold text-[#faf7f2]">
                      {rev.customerName}{' '}
                      <span className="text-[#D89682]/80 font-normal">· {rev.city}</span>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-[#121010] border border-[#D89682]/25 p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#faf7f2]">Write a Review</h3>
            {reviewSubmitted ? (
              <div className="p-4 bg-[#D89682]/12 border border-[#D89682]/35 text-xs text-[#F5C7B8] space-y-1">
                <p className="font-semibold">Review submitted for moderation.</p>
                <p className="text-[#e8dfd0]/70">
                  Once approved by our team, your feedback will appear publicly on this page.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-[#e8dfd0]/80 font-semibold mb-1.5">Your Rating</label>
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
                            star <= revRating ? 'text-[#D89682] fill-current' : 'text-white/25'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#e8dfd0]/80 font-semibold mb-1">Name *</label>
                    <input
                      type="text"
                      required
                      value={revName}
                      onChange={(e) => setRevName(e.target.value)}
                      placeholder="Your name"
                      className="w-full px-3 py-2.5 bg-[#0A0A0A] border border-[#D89682]/25 text-[#faf7f2] outline-none focus:border-[#D89682]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#e8dfd0]/80 font-semibold mb-1">City</label>
                    <input
                      type="text"
                      value={revCity}
                      onChange={(e) => setRevCity(e.target.value)}
                      placeholder="Lahore / Karachi"
                      className="w-full px-3 py-2.5 bg-[#0A0A0A] border border-[#D89682]/25 text-[#faf7f2] outline-none focus:border-[#D89682]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[#e8dfd0]/80 font-semibold mb-1">Your Review *</label>
                  <textarea
                    rows={3}
                    required
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    placeholder="Share your thoughts on quality and presentation..."
                    className="w-full px-3 py-2.5 bg-[#0A0A0A] border border-[#D89682]/25 text-[#faf7f2] outline-none focus:border-[#D89682]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="btn-gold-shimmer w-full py-3 text-[11px] font-bold uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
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
          <div className="space-y-6 pt-10 border-t border-[#D89682]/20">
            <h2 className="font-display text-2xl font-semibold text-[#faf7f2]">You May Also Like</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {related.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  variant="dark"
                  onSelectProduct={onSelectProduct}
                  onInstantWhatsApp={(prod) => onInstantWhatsApp(prod, 1)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Recently Viewed */}
        {recentlyViewed.length > 0 && (
          <div className="space-y-6 pt-10 border-t border-[#D89682]/20">
            <div className="flex items-center gap-2 text-[#D89682]">
              <Clock className="w-4 h-4" />
              <h2 className="font-display text-2xl font-semibold text-[#faf7f2]">Recently Viewed</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {recentlyViewed.map((p) => (
                <ProductCard
                  key={`rv-${p.id}`}
                  product={p}
                  variant="dark"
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
