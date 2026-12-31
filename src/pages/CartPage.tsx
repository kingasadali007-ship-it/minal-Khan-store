import React, { useState } from 'react';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  Gift,
  Tag,
  MessageCircle,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useToast } from '../components/ToastProvider';

interface CartPageProps {
  setCurrentView: (view: string) => void;
  onOpenWhatsAppCartOrder: () => void;
}

export const CartPage: React.FC<CartPageProps> = ({
  setCurrentView,
  onOpenWhatsAppCartOrder,
}) => {
  const {
    cart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    cartSubtotal,
    cartDeliveryFee,
    storeSettings,
    validateCoupon,
  } = useStore();
  const { showToast, confirmAction } = useToast();

  const [couponInput, setCouponInput] = useState(() => {
    try {
      return sessionStorage.getItem('mk_applied_coupon') || '';
    } catch {
      return '';
    }
  });
  const [appliedCode, setAppliedCode] = useState(() => {
    try {
      return sessionStorage.getItem('mk_applied_coupon') || '';
    } catch {
      return '';
    }
  });

  const couponCheck = appliedCode ? validateCoupon(appliedCode, cartSubtotal) : null;
  const discountAmount = couponCheck?.valid ? couponCheck.discount : 0;
  const finalTotal = Math.max(0, cartSubtotal - discountAmount) + cartDeliveryFee;
  const threshold = storeSettings.freeDeliveryThreshold || 4500;
  const remainingForFree = Math.max(0, threshold - cartSubtotal);
  const freePct = Math.min(100, Math.round((cartSubtotal / Math.max(1, threshold)) * 100));

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateCoupon(couponInput, cartSubtotal);
    if (check.valid) {
      const code = couponInput.trim().toUpperCase();
      setAppliedCode(code);
      try {
        sessionStorage.setItem('mk_applied_coupon', code);
      } catch {
        // ignore
      }
      showToast(check.message, 'success');
    } else {
      showToast(check.message, 'warning');
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCode('');
    setCouponInput('');
    try {
      sessionStorage.removeItem('mk_applied_coupon');
    } catch {
      // ignore
    }
  };

  if (cart.length === 0) {
    return (
      <div className="bg-[#FFF5F8] min-h-[70vh] flex items-center justify-center px-4 py-16">
        <div className="bg-white rounded-2xl border border-[#FCE4EC] p-12 text-center max-w-md w-full space-y-5 shadow-xs">
          <div className="w-16 h-16 rounded-full bg-[#FCE4EC] text-[#D94A77] flex items-center justify-center mx-auto">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[#1F1F1F]">Your Gift Cart Is Empty</h1>
            <p className="text-xs text-stone-500 leading-relaxed">
              Explore our curated collection or design a bespoke gift box for someone special.
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => setCurrentView('shop')}
              className="btn-gold-shimmer w-full py-3 rounded-lg text-xs font-bold uppercase tracking-[0.14em] cursor-pointer"
            >
              Explore Gifts
            </button>
            <button
              type="button"
              onClick={() => setCurrentView('box-builder')}
              className="w-full py-3 rounded-lg bg-white hover:bg-[#FFF5F8] text-[#D94A77] border border-[#F5B8CC] text-xs font-bold uppercase tracking-[0.14em] cursor-pointer transition-colors"
            >
              Build Your Own Box
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FFF5F8] min-h-screen py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#D94A77]">
              Order Review
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1F1F1F]">
              Your Gift Cart
            </h1>
          </div>
          <button
            type="button"
            onClick={async () => {
              const ok = await confirmAction({
                title: 'Clear Gift Cart?',
                message: 'This will remove all items and custom gift boxes from your cart.',
                confirmText: 'Clear Cart',
                danger: true,
              });
              if (ok) {
                clearCart();
                handleRemoveCoupon();
              }
            }}
            className="text-xs font-semibold text-stone-500 hover:text-rose-600 cursor-pointer self-start sm:self-auto"
          >
            Empty Cart
          </button>
        </div>

        {/* Free Delivery Progress */}
        <div className="bg-white text-[#1F1F1F] rounded-xl p-4 sm:p-5 border border-[#FCE4EC] shadow-xs space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-2 font-medium text-[#1F1F1F]">
              <Truck className="w-4 h-4 text-[#D94A77]" />
              {remainingForFree === 0
                ? 'You have unlocked FREE Nationwide Delivery across Pakistan!'
                : `Add Rs. ${remainingForFree.toLocaleString()} more for FREE Nationwide Delivery`}
            </span>
            <span className="text-[#D94A77] font-bold tabular-nums">{freePct}%</span>
          </div>
          <div className="w-full h-1.5 bg-[#FCE4EC] rounded-full overflow-hidden">
            <div
              className="h-full bg-gold-gradient transition-all duration-500"
              style={{ width: `${freePct}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Items */}
          <div className="lg:col-span-8 space-y-4">
            {cart.map((item) => {
              if (item.type === 'product') {
                const unitPrice = item.product.salePrice && item.product.salePrice < item.product.price
                  ? item.product.salePrice
                  : item.product.price;
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-[#FCE4EC] p-4 sm:p-5 flex gap-4 items-center"
                  >
                    <div className="w-20 h-24 rounded-xl overflow-hidden bg-[#FFF5F8] border border-[#FCE4EC] shrink-0">
                      {item.product.imageUrl ? (
                        <img
                          src={item.product.imageUrl}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#E85D88]">
                          <Gift className="w-6 h-6" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <p className="text-[10px] uppercase tracking-[0.16em] text-[#D94A77] font-semibold">
                        {item.product.category}
                      </p>
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#1F1F1F] truncate">
                        {item.product.name}
                      </h3>
                      {(item.selectedSize || item.selectedColor) && (
                        <p className="text-[11px] text-[#D94A77] font-medium">
                          {[
                            item.selectedSize ? `Size: ${item.selectedSize}` : '',
                            item.selectedColor ? `Color: ${item.selectedColor}` : '',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                      <p className="text-xs font-bold text-stone-700 tabular-nums">
                        Rs. {unitPrice.toLocaleString()} each
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2.5 shrink-0">
                      <span className="text-sm font-bold text-[#1F1F1F] tabular-nums">
                        Rs. {(unitPrice * item.quantity).toLocaleString()}
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center border border-[#FCE4EC] rounded-lg bg-[#FFF5F8]">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                            className="p-1.5 text-stone-700 cursor-pointer"
                            aria-label="Decrease"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                            className="p-1.5 text-stone-700 cursor-pointer"
                            aria-label="Increase"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="p-1.5 text-stone-400 hover:text-rose-600 cursor-pointer"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              const b = item.customBox;
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-[#E85D88]/60 p-4 sm:p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase tracking-[0.18em] text-[#D94A77] font-bold">
                        Custom Gift Box
                      </span>
                      <h3 className="font-display text-base font-bold text-[#1F1F1F]">
                        {b.box.name}
                      </h3>
                      <p className="text-xs text-stone-600">
                        Ribbon: {b.ribbonColor} · {b.items.reduce((a, i) => a + i.quantity, 0)} items inside
                      </p>
                      {b.giftMessage.recipient && (
                        <p className="text-[11px] text-stone-500 italic">
                          Card for {b.giftMessage.recipient}
                          {b.giftMessage.message ? `: “${b.giftMessage.message}”` : ''}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0 space-y-2">
                      <span className="text-sm font-bold text-[#1F1F1F] block tabular-nums">
                        Rs. {(b.boxTotal * item.quantity).toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        className="text-xs text-stone-400 hover:text-rose-600 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary & Coupon */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#FCE4EC] p-6 space-y-5 shadow-xs lg:sticky lg:top-24">
            <h2 className="font-display text-lg font-bold text-[#1F1F1F] border-b border-[#FFF0F5] pb-3">
              Order Summary
            </h2>

            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#E85D88]" />
                Promo Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="ENTER CODE"
                  className="flex-1 px-3 py-2 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] text-xs font-mono uppercase outline-none focus:border-[#E85D88]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#E85D88] hover:bg-[#D94A77] text-white text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
                >
                  Apply
                </button>
              </div>
              {couponCheck?.valid && (
                <div className="flex items-center justify-between text-[11px] text-emerald-700 font-medium">
                  <span>{couponCheck.message}</span>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="text-stone-400 hover:text-rose-600 underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}
            </form>

            <div className="space-y-2.5 text-xs border-t border-[#FFF0F5] pt-4 tabular-nums">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span className="font-semibold text-[#1F1F1F]">Rs. {cartSubtotal.toLocaleString()}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Discount ({appliedCode})</span>
                  <span>- Rs. {discountAmount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600">
                <span>Delivery Charges</span>
                <span className="font-semibold text-[#1F1F1F]">
                  {cartDeliveryFee === 0 ? 'FREE' : `Rs. ${cartDeliveryFee.toLocaleString()}`}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#1F1F1F] pt-3 border-t border-[#FCE4EC]">
                <span>Total</span>
                <span>Rs. {finalTotal.toLocaleString()}</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setCurrentView('checkout')}
                className="btn-gold-shimmer w-full py-3.5 rounded-lg text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenWhatsAppCartOrder}
                className="w-full py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Complete Order on WhatsApp</span>
              </button>
            </div>

            <p className="text-[11px] text-stone-500 text-center">
              Cash on Delivery (COD) & Online Transfer accepted across Pakistan.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
