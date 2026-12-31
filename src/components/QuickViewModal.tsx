import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ShoppingBag, MessageCircle, Minus, Plus, Check, Heart, ExternalLink, Gift } from 'lucide-react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { useToast } from './ToastProvider';
import { SmartImage } from './SmartImage';

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
  onViewFullDetail: (product: Product) => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({
  product,
  onClose,
  onViewFullDetail,
}) => {
  const { addToCart, toggleWishlist, isInWishlist, storeSettings } = useStore();
  const { showToast } = useToast();
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [giftNote, setGiftNote] = useState('');
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (product) {
      setQuantity(1);
      setSelectedSize(product.sizes?.[0] || '');
      setSelectedColor(product.colors?.[0] || '');
      setGiftNote('');
      setJustAdded(false);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  const hasSale =
    product &&
    typeof product.salePrice === 'number' &&
    product.salePrice > 0 &&
    product.salePrice < product.price;
  const effectivePrice = product ? (hasSale ? product.salePrice! : product.price) : 0;
  const outOfStock = product ? product.stock <= 0 : true;
  const wishlisted = product ? isInWishlist(product.id) : false;

  const cleanWaPhone = (storeSettings.whatsappNumber || '923001234567')
    .replace(/\D/g, '')
    .replace(/^0/, '92');

  const buildWhatsAppUrl = () => {
    if (!product) return '#';
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://minalkhan.store';
    const productUrl = `${origin}/shop?product=${encodeURIComponent(product.id)}`;
    const variantParts = [
      selectedSize ? `Size: ${selectedSize}` : '',
      selectedColor ? `Color: ${selectedColor}` : '',
      giftNote.trim() ? `Gift Note: ${giftNote.trim()}` : '',
    ].filter(Boolean);
    const lines = [
      'Assalam-o-Alaikum MINAL KHAN! I would like to order:',
      '',
      `Product: ${product.name}`,
      product.sku ? `SKU: ${product.sku}` : '',
      `Price: Rs. ${effectivePrice.toLocaleString()}`,
      `Quantity: ${quantity}`,
      `Total: Rs. ${(effectivePrice * quantity).toLocaleString()}`,
      variantParts.length > 0 ? `Option: ${variantParts.join(' | ')}` : '',
      `Link: ${productUrl}`,
      '',
      'Please confirm availability and delivery.',
    ].filter((l) => l !== '');
    return `https://wa.me/${cleanWaPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  const handleAddToCart = () => {
    if (!product || outOfStock) return;
    addToCart(product, quantity, selectedSize || undefined, selectedColor || undefined);
    setJustAdded(true);
    showToast(`Added "${product.name}" (x${quantity}) to your cart`, 'success');
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-[105] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl bg-white border border-[#FCE4EC] rounded-2xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col md:flex-row"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close quick view"
              className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-white/95 border border-[#FCE4EC] text-[#1F1F1F] hover:border-[#E85D88] hover:text-[#D94A77] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Product Image */}
            <div className="md:w-[46%] relative aspect-[4/4] md:aspect-auto bg-[#FFF5F8] shrink-0 overflow-hidden">
              {product.imageUrl ? (
                <SmartImage
                  src={product.imageUrl}
                  alt={product.imageAlt?.trim() || product.name}
                  priority
                  shimmerVariant="light"
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#D94A77]">
                  <Gift className="w-12 h-12 opacity-60" />
                </div>
              )}
              {hasSale && (
                <span className="absolute top-3.5 left-3.5 px-2.5 py-1 bg-[#E85D88] text-white text-[10px] font-bold uppercase tracking-[0.14em] tabular-nums rounded-full shadow-sm">
                  -{Math.round(((product.price - product.salePrice!) / product.price) * 100)}%
                </span>
              )}
            </div>

            {/* Product Details */}
            <div className="flex-1 p-5 sm:p-7 overflow-y-auto flex flex-col justify-between gap-5 text-[#1F1F1F]">
              <div className="space-y-3.5">
                <div className="pr-8">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#D94A77] font-semibold">
                    {product.category}
                    {product.sku ? ` · SKU: ${product.sku}` : ''}
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1F1F1F] mt-1 leading-snug">
                    {product.name}
                  </h2>
                </div>

                <div className="flex items-baseline gap-2.5 tabular-nums pb-3 border-b border-[#FCE4EC]">
                  <span className="text-xl sm:text-2xl font-semibold text-[#1F1F1F]">
                    Rs. {effectivePrice.toLocaleString()}
                  </span>
                  {hasSale && (
                    <span className="text-sm text-stone-400 line-through">
                      Rs. {product.price.toLocaleString()}
                    </span>
                  )}
                  <span
                    className={`ml-auto text-[11px] font-semibold ${
                      outOfStock ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    {outOfStock ? 'Out of Stock' : 'In Stock'}
                  </span>
                </div>

                {product.description && (
                  <p className="text-xs text-[#4A4A4A] leading-relaxed line-clamp-3 font-normal">
                    {product.description}
                  </p>
                )}

                {product.sizes && product.sizes.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] uppercase tracking-[0.16em] text-[#D94A77] font-semibold block">
                      Size / Box Option
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {product.sizes.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setSelectedSize(sz)}
                          className={`px-3 py-1.5 text-[11px] font-semibold rounded-lg border cursor-pointer transition-colors ${
                            selectedSize === sz
                              ? 'bg-[#E85D88] text-white border-[#E85D88]'
                              : 'bg-[#FFF5F8] text-[#1F1F1F] border-[#FCE4EC] hover:border-[#E85D88]'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {product.colors && product.colors.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] uppercase tracking-[0.16em] text-[#D94A77] font-semibold block">
                      Color / Finish
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {product.colors.map((cl) => (
                        <button
                          key={cl}
                          type="button"
                          onClick={() => setSelectedColor(cl)}
                          className={`px-3 py-1.5 text-[11px] font-semibold rounded-lg border cursor-pointer transition-colors ${
                            selectedColor === cl
                              ? 'bg-[#E85D88] text-white border-[#E85D88]'
                              : 'bg-[#FFF5F8] text-[#1F1F1F] border-[#FCE4EC] hover:border-[#E85D88]'
                          }`}
                        >
                          {cl}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
                  <div className="sm:col-span-5">
                    <span className="text-[10px] uppercase tracking-[0.16em] text-[#4A4A4A] font-semibold block mb-1">
                      Quantity
                    </span>
                    <div className="inline-flex items-center border border-[#FCE4EC] rounded-lg bg-[#FFF5F8] w-full justify-between">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="p-2 text-[#4A4A4A] hover:text-[#D94A77] cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-bold tabular-nums text-[#1F1F1F]">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                        className="p-2 text-[#4A4A4A] hover:text-[#D94A77] cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="sm:col-span-7">
                    <span className="text-[10px] uppercase tracking-[0.16em] text-[#4A4A4A] font-semibold block mb-1">
                      Gift Note (Optional)
                    </span>
                    <input
                      type="text"
                      value={giftNote}
                      onChange={(e) => setGiftNote(e.target.value)}
                      placeholder="Short note for card..."
                      className="w-full px-3 py-2 text-xs rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] focus:border-[#E85D88] text-[#1F1F1F] placeholder-[#6B6164] outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={handleAddToCart}
                    className={`flex-1 py-3 px-4 rounded-lg text-[11px] font-bold uppercase tracking-[0.15em] flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-40 ${
                      justAdded
                        ? 'bg-[#D94A77] text-white'
                        : 'bg-[#E85D88] text-white border border-[#E85D88] hover:bg-[#D94A77] hover:border-[#D94A77]'
                    }`}
                  >
                    {justAdded ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                    <span>{justAdded ? 'Added to Cart' : outOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleWishlist(product.id);
                      showToast(wishlisted ? 'Removed from wishlist' : 'Saved to wishlist', 'info');
                    }}
                    aria-label="Toggle wishlist"
                    className={`px-3.5 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                      wishlisted
                        ? 'bg-[#E85D88] border-[#E85D88] text-white'
                        : 'border-[#FCE4EC] text-[#1F1F1F] hover:border-[#E85D88] hover:text-[#D94A77]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Order via WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewFullDetail(product);
                  }}
                  className="w-full py-2 text-[11px] text-[#D94A77] hover:text-[#1F1F1F] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span>View Full Product Details</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
