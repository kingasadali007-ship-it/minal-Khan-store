import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ShoppingBag, Trash2, Plus, Minus, ArrowRight, MessageCircle, Gift, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onCheckout: () => void;
  onViewCartPage: () => void;
  onWhatsAppCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  onCheckout,
  onViewCartPage,
  onWhatsAppCheckout,
}) => {
  const {
    cart,
    cartSubtotal,
    cartDeliveryFee,
    cartTotal,
    storeSettings,
    updateCartQuantity,
    removeFromCart,
  } = useStore();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const freeThreshold = Number(storeSettings.freeDeliveryThreshold) || 3000;
  const remainingForFree = Math.max(0, freeThreshold - cartSubtotal);
  const progressPct = freeThreshold > 0 ? Math.min(100, (cartSubtotal / freeThreshold) * 100) : 100;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Shopping Cart Drawer"
            className="relative z-10 w-full max-w-md bg-white text-[#1F1F1F] border-l border-[#FCE4EC] shadow-2xl h-full flex flex-col"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-[#FCE4EC] flex items-center justify-between bg-[#FFF5F8]">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4 text-[#D94A77]" />
                <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-[#1F1F1F]">
                  Your Gift Bag ({cart.reduce((s, i) => s + i.quantity, 0)})
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close cart drawer"
                className="p-1.5 rounded-lg text-[#4A4A4A] hover:text-[#D94A77] hover:bg-[#FCE4EC] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Free Delivery Progress */}
            {cart.length > 0 && freeThreshold > 0 && (
              <div className="px-5 py-3 bg-[#FFF5F8] border-b border-[#FCE4EC] space-y-1.5">
                <div className="flex items-center gap-2 text-[11px] text-[#4A4A4A]">
                  <Truck className="w-3.5 h-3.5 text-[#D94A77] shrink-0" />
                  {remainingForFree === 0 ? (
                    <span className="text-emerald-700 font-semibold">
                      Congratulations! You unlocked FREE nationwide delivery.
                    </span>
                  ) : (
                    <span>
                      Add <strong className="text-[#D94A77] tabular-nums">Rs. {remainingForFree.toLocaleString()}</strong> more for FREE delivery
                    </span>
                  )}
                </div>
                <div className="h-1.5 rounded-full bg-[#FCE4EC] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#D94A77] via-[#E85D88] to-[#F284A5] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Items List */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5 bg-white">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-3 py-12">
                  <div className="w-14 h-14 rounded-full bg-[#FFF5F8] border border-[#FCE4EC] flex items-center justify-center text-[#D94A77]">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <p className="font-display text-base font-semibold text-[#1F1F1F]">
                    Your gift bag is empty
                  </p>
                  <p className="text-xs text-[#4A4A4A] max-w-xs">
                    Explore luxury gifts, perfumes, and custom keepsake boxes across Pakistan.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-gold-shimmer px-6 py-2.5 rounded-full text-[11px] font-bold uppercase tracking-[0.16em] cursor-pointer mt-2"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : (
                cart.map((item) => {
                  const isProduct = item.type === 'product';
                  const title = isProduct
                    ? item.product.name
                    : `Custom Box: ${item.customBox.box.name}`;
                  const img = isProduct
                    ? item.product.imageUrl
                    : item.customBox.box.imageUrl;
                  const unitPrice = isProduct
                    ? item.product.salePrice && item.product.salePrice < item.product.price
                      ? item.product.salePrice
                      : item.product.price
                    : item.customBox.boxTotal;
                  const meta = isProduct
                    ? [item.selectedSize, item.selectedColor].filter(Boolean).join(' · ')
                    : `${item.customBox.items.length} curated items`;

                  return (
                    <div
                      key={item.id}
                      className="flex gap-3 p-3 rounded-xl bg-[#FFF5F8] border border-[#FCE4EC]"
                    >
                      <div className="w-16 h-20 rounded-lg bg-white overflow-hidden shrink-0 border border-[#FCE4EC]">
                        {img ? (
                          <img
                            src={img}
                            alt={title}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#D94A77]">
                            <Gift className="w-5 h-5" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#1F1F1F] line-clamp-2 leading-snug">
                              {title}
                            </p>
                            {meta && (
                              <p className="text-[10px] text-[#D94A77] mt-0.5 truncate">{meta}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                            aria-label="Remove item"
                            className="text-stone-400 hover:text-rose-600 p-0.5 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <div className="inline-flex items-center border border-[#FCE4EC] rounded-md bg-white">
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                              className="p-1.5 text-[#4A4A4A] hover:text-[#D94A77] cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-6 text-center text-[11px] font-bold tabular-nums text-[#1F1F1F]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                              className="p-1.5 text-[#4A4A4A] hover:text-[#D94A77] cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="text-xs font-semibold text-[#1F1F1F] tabular-nums">
                            Rs. {(unitPrice * item.quantity).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Totals & CTAs */}
            {cart.length > 0 && (
              <div className="p-5 bg-[#FFF5F8] border-t border-[#FCE4EC] space-y-3.5">
                <div className="space-y-1.5 text-xs tabular-nums">
                  <div className="flex justify-between text-[#4A4A4A]">
                    <span>Subtotal</span>
                    <span>Rs. {cartSubtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-[#4A4A4A]">
                    <span>Delivery</span>
                    <span>{cartDeliveryFee === 0 ? 'FREE' : `Rs. ${cartDeliveryFee.toLocaleString()}`}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-[#1F1F1F] pt-2 border-t border-[#FCE4EC]">
                    <span>Total</span>
                    <span>Rs. {cartTotal.toLocaleString()}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onCheckout();
                    }}
                    className="btn-gold-shimmer w-full py-3 rounded-lg text-[11px] font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Checkout (COD / Online)</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onWhatsAppCheckout();
                    }}
                    className="w-full py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Complete Order on WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onViewCartPage();
                    }}
                    className="w-full py-1.5 text-[11px] text-[#4A4A4A] hover:text-[#D94A77] font-medium cursor-pointer transition-colors"
                  >
                    View Full Shopping Bag
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
