import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Heart, ShoppingBag, Check, Gift, Eye, MessageCircle } from 'lucide-react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { useToast } from './ToastProvider';
import { SmartImage } from './SmartImage';

interface ProductCardProps {
  product: Product;
  onSelectProduct: (product: Product) => void;
  onQuickView?: (product: Product) => void;
  onInstantWhatsApp: (product: Product) => void;
  variant?: 'dark' | 'light';
  priority?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onSelectProduct,
  onQuickView,
  variant = 'light',
  priority = false,
}) => {
  const { addToCart, toggleWishlist, isInWishlist, storeSettings } = useStore();
  const { showToast } = useToast();
  const [justAdded, setJustAdded] = useState(false);

  const wishlisted = isInWishlist(product.id);
  const hasSale =
    typeof product.salePrice === 'number' &&
    product.salePrice > 0 &&
    product.salePrice < product.price;
  const effectivePrice = hasSale ? product.salePrice! : product.price;
  const discountPct = hasSale
    ? Math.round(((product.price - product.salePrice!) / product.price) * 100)
    : 0;
  const isOutOfStock = product.stock <= 0;
  const isDark = variant === 'dark';

  const cleanWaPhone = (storeSettings.whatsappNumber || '923001234567')
    .replace(/\D/g, '')
    .replace(/^0/, '92');
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://minalkhan.store';
  const productUrl = `${origin}/shop?product=${encodeURIComponent(product.id)}`;
  const whatsappOrderText = encodeURIComponent(
    [
      'Assalam-o-Alaikum MINAL KHAN! I would like to order:',
      '',
      `Product: ${product.name}`,
      product.sku ? `SKU: ${product.sku}` : '',
      `Price: Rs. ${effectivePrice.toLocaleString()}`,
      'Quantity: 1',
      `Link: ${productUrl}`,
      '',
      'Please confirm availability and delivery.',
    ]
      .filter(Boolean)
      .join('\n')
  );
  const whatsappHref = `https://wa.me/${cleanWaPhone}?text=${whatsappOrderText}`;

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    addToCart(product, 1);
    setJustAdded(true);
    showToast(`Added "${product.name}" to your gift cart`, 'success');
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  const handleWish = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(product.id);
    showToast(
      wishlisted ? 'Removed from wishlist' : `Saved "${product.name}" to wishlist`,
      'info'
    );
  };

  const handleQuickView = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onQuickView) {
      onQuickView(product);
    } else {
      onSelectProduct(product);
    }
  };

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      onClick={() => onSelectProduct(product)}
      className={`group flex flex-col cursor-pointer rounded-2xl overflow-hidden transform-gpu transition-[border-color,box-shadow,transform] duration-150 active:scale-[0.985] touch-manipulation border ${
        isDark
          ? 'bg-[#121010] border-[#D89682]/18 hover:border-[#D89682]/60'
          : 'bg-white border-[#FCE4EC] hover:border-[#E85D88] shadow-[0_6px_22px_-12px_rgba(232,93,136,0.22)] hover:shadow-[0_14px_30px_-14px_rgba(217,74,119,0.28)]'
      }`}
    >
      {/* 4:5 Studio Image Frame */}
      <div
        className={`relative aspect-[4/5] w-full overflow-hidden ${
          isDark ? 'bg-[#141110]' : 'bg-[#FFF5F8]'
        }`}
      >
        {product.imageUrl ? (
          <SmartImage
            src={product.imageUrl}
            alt={product.imageAlt?.trim() || product.name}
            priority={priority}
            shimmerVariant={isDark ? 'dark' : 'light'}
            className="w-full h-full object-cover object-center transform-gpu transition-transform duration-300 ease-out group-hover:scale-105"
          />
        ) : (
          <div
            className={`w-full h-full flex items-center justify-center ${
              isDark ? 'bg-[#141210] text-[#D89682]' : 'bg-[#FFF5F8] text-[#E85D88]'
            }`}
          >
            <Gift className="w-10 h-10 opacity-60" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#1F1F1F]/22 via-transparent to-transparent opacity-30 group-hover:opacity-50 transition-opacity duration-300 pointer-events-none" />

        {/* Single understated text label */}
        {isOutOfStock ? (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#1F1F1F]/90 text-white text-[10px] font-semibold uppercase tracking-[0.16em]">
            Sold Out
          </span>
        ) : hasSale ? (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#E85D88] text-white text-[10px] font-bold uppercase tracking-[0.14em] tabular-nums shadow-sm">
            -{discountPct}%
          </span>
        ) : product.badge ? (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#FCE4EC] text-[#D94A77] text-[10px] font-bold uppercase tracking-[0.14em] border border-[#F5B8CC]">
            {product.badge}
          </span>
        ) : null}

        {/* Wishlist toggle */}
        <button
          type="button"
          onClick={handleWish}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-xs transform-gpu transition-[background-color,border-color,color,transform] duration-150 active:scale-90 cursor-pointer touch-manipulation ${
            wishlisted
              ? 'bg-[#E85D88] text-white'
              : isDark
              ? 'bg-[#0A0A0A]/65 text-[#faf7f2] border border-white/15 hover:border-[#D89682] hover:text-[#D89682]'
              : 'bg-white/92 text-[#1F1F1F] border border-[#FCE4EC] hover:border-[#E85D88] hover:text-[#D94A77] shadow-xs'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
        </button>

        {/* Quick View Action */}
        <button
          type="button"
          onClick={handleQuickView}
          aria-label={`Quick view ${product.name}`}
          className={`absolute bottom-2.5 inset-x-2.5 py-2 rounded-lg backdrop-blur-xs border text-[10px] font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-1.5 opacity-95 sm:opacity-0 sm:translate-y-1.5 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 transition-all duration-200 cursor-pointer ${
            isDark
              ? 'bg-[#0A0A0A]/85 border-[#D89682]/40 text-[#F5C7B8] hover:bg-[#D89682] hover:text-[#0A0A0A]'
              : 'bg-white/95 border-[#FCE4EC] text-[#1F1F1F] hover:bg-[#E85D88] hover:border-[#E85D88] hover:text-white shadow-sm'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Quick View</span>
        </button>
      </div>

      {/* Card Body */}
      <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <div
            className={`text-[10px] uppercase tracking-[0.18em] font-semibold truncate ${
              isDark ? 'text-[#D89682]/85' : 'text-[#D94A77]'
            }`}
          >
            <span>{product.category}</span>
            {product.subcategory && (
              <>
                <span className="mx-1.5 opacity-45">·</span>
                <span className={isDark ? 'text-[#faf7f2]/55' : 'text-[#4A4A4A]'}>
                  {product.subcategory}
                </span>
              </>
            )}
          </div>
          <h3
            className={`font-display text-xs sm:text-[14px] font-semibold leading-snug line-clamp-2 transition-colors ${
              isDark
                ? 'text-[#faf7f2] group-hover:text-[#F5C7B8]'
                : 'text-[#1F1F1F] group-hover:text-[#D94A77]'
            }`}
          >
            {product.name}
          </h3>
          {typeof product.rating === 'number' && product.rating > 0 && (
            <div className="flex items-center gap-1 pt-0.5 text-[11px] tabular-nums">
              <span className="text-[#E85D88] leading-none">
                {'★'.repeat(Math.min(5, Math.max(1, Math.round(product.rating))))}
              </span>
              <span className={isDark ? 'text-[#e8dfd0]/60' : 'text-[#4A4A4A]'}>
                {product.rating.toFixed(1)}
                {product.reviewCount ? ` (${product.reviewCount})` : ''}
              </span>
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span
              className={`text-sm sm:text-[15px] font-bold ${
                isDark ? 'text-[#F5C7B8]' : 'text-[#1F1F1F]'
              }`}
            >
              Rs. {effectivePrice.toLocaleString()}
            </span>
            {hasSale && (
              <span
                className={`text-xs line-through ${
                  isDark ? 'text-[#faf7f2]/40' : 'text-stone-400'
                }`}
              >
                Rs. {product.price.toLocaleString()}
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAdd}
              className={`w-full py-2.5 px-3 rounded-lg text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-1.5 transform-gpu transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.97] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap touch-manipulation ${
                justAdded
                  ? 'bg-[#D94A77] text-white border border-[#D94A77]'
                  : isDark
                  ? 'bg-transparent text-[#F5C7B8] border border-[#D89682]/40 hover:bg-[#D89682] hover:text-[#0A0A0A] hover:border-[#D89682]'
                  : 'bg-[#E85D88] text-white border border-[#E85D88] hover:bg-[#D94A77] hover:border-[#D94A77] shadow-xs'
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{isOutOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
                </>
              )}
            </button>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.1em] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap touch-manipulation"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Order on WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </motion.article>
  );
};

