import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Heart, ShoppingBag, Check, Gift } from 'lucide-react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { useToast } from './ToastProvider';
import { SmartImage } from './SmartImage';

interface ProductCardProps {
  product: Product;
  onSelectProduct: (product: Product) => void;
  onInstantWhatsApp: (product: Product) => void;
  variant?: 'dark' | 'light';
  priority?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onSelectProduct,
  variant = 'dark',
  priority = false,
}) => {
  const { addToCart, toggleWishlist, isInWishlist } = useStore();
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

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      onClick={() => onSelectProduct(product)}
      className={`group flex flex-col cursor-pointer transform-gpu transition-[border-color,transform] duration-150 active:scale-[0.985] touch-manipulation border ${
        isDark
          ? 'bg-[#121010] border-[#D89682]/18 hover:border-[#D89682]/60'
          : 'bg-white border-[#e6dcc8] hover:border-[#D89682]'
      }`}
    >
      {/* 4:5 Studio Image Frame */}
      <div
        className={`relative aspect-[4/5] w-full overflow-hidden ${
          isDark ? 'bg-[#141110]' : 'bg-[#f2ece0]'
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
          <div className="w-full h-full flex items-center justify-center bg-[#141210] text-[#D89682]">
            <Gift className="w-10 h-10 opacity-60" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/55 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-300" />

        {/* Single understated text label */}
        {isOutOfStock ? (
          <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#0A0A0A]/90 text-[#faf7f2] text-[10px] font-semibold uppercase tracking-[0.16em]">
            Sold Out
          </span>
        ) : hasSale ? (
          <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#D89682] text-[#0A0A0A] text-[10px] font-bold uppercase tracking-[0.14em] tabular-nums">
            -{discountPct}%
          </span>
        ) : product.badge ? (
          <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#0A0A0A]/85 text-[#F5C7B8] text-[10px] font-medium uppercase tracking-[0.16em] border border-[#D89682]/30">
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
              ? 'bg-[#D89682] text-[#0A0A0A]'
              : 'bg-[#0A0A0A]/65 text-[#faf7f2] border border-white/15 hover:border-[#D89682] hover:text-[#D89682]'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div
            className={`text-[10px] uppercase tracking-[0.18em] font-medium truncate ${
              isDark ? 'text-[#D89682]/85' : 'text-[#9E5B49]'
            }`}
          >
            <span>{product.category}</span>
            {product.subcategory && (
              <>
                <span className="mx-1.5 opacity-45">·</span>
                <span className={isDark ? 'text-[#faf7f2]/55' : 'text-stone-500'}>
                  {product.subcategory}
                </span>
              </>
            )}
          </div>
          <h3
            className={`font-display text-sm sm:text-[15px] font-semibold leading-snug line-clamp-2 transition-colors ${
              isDark
                ? 'text-[#faf7f2] group-hover:text-[#F5C7B8]'
                : 'text-[#0A0A0A] group-hover:text-[#9E5B49]'
            }`}
          >
            {product.name}
          </h3>
          {typeof product.rating === 'number' && product.rating > 0 && (
            <div className="flex items-center gap-1 pt-0.5 text-[11px] tabular-nums">
              <span className="text-[#D89682] leading-none">
                {'★'.repeat(Math.min(5, Math.max(1, Math.round(product.rating))))}
              </span>
              <span className={isDark ? 'text-[#e8dfd0]/60' : 'text-stone-500'}>
                {product.rating.toFixed(1)}
                {product.reviewCount ? ` (${product.reviewCount})` : ''}
              </span>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-baseline gap-2.5 tabular-nums">
            <span
              className={`text-sm sm:text-[15px] font-semibold ${
                isDark ? 'text-[#F5C7B8]' : 'text-[#0A0A0A]'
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

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAdd}
            className={`w-full py-2.5 px-3 text-[11px] font-bold uppercase tracking-[0.18em] flex items-center justify-center gap-2 transform-gpu transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.97] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap touch-manipulation ${
              justAdded
                ? 'bg-[#D89682] text-[#0A0A0A] border border-[#D89682]'
                : isDark
                ? 'bg-transparent text-[#F5C7B8] border border-[#D89682]/40 hover:bg-[#D89682] hover:text-[#0A0A0A] hover:border-[#D89682]'
                : 'bg-[#0A0A0A] text-[#F5C7B8] border border-[#0A0A0A] hover:bg-[#1e1b17]'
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
        </div>
      </div>
    </motion.article>
  );
};
