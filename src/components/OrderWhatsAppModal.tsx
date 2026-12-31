import React, { useState } from 'react';
import { X, MessageCircle, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useToast } from './ToastProvider';
import { Product, CustomGiftBox, CartItem } from '../types';

interface OrderWhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  singleProduct?: { product: Product; quantity: number };
  singleBox?: CustomGiftBox;
  cartItems?: CartItem[];
  customTotal?: number;
}

export const OrderWhatsAppModal: React.FC<OrderWhatsAppModalProps> = ({
  isOpen,
  onClose,
  singleProduct,
  singleBox,
  cartItems,
  customTotal,
}) => {
  const { generateWhatsAppOrderUrl, submitOrder } = useStore();
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Lahore');
  const [address, setAddress] = useState('');
  const [instructions, setInstructions] = useState('');
  const [sending, setSending] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !address.trim()) {
      showToast('Please enter your name, phone number, and delivery address.', 'warning');
      return;
    }

    setSending(true);
    try {
      const items = singleProduct
        ? [
            {
              productId: singleProduct.product.id,
              name: singleProduct.product.name,
              price: singleProduct.product.salePrice ?? singleProduct.product.price,
              quantity: singleProduct.quantity,
              subtotal:
                (singleProduct.product.salePrice ?? singleProduct.product.price) *
                singleProduct.quantity,
              type: 'product' as const,
            },
          ]
        : singleBox
        ? [
            {
              name: `Custom Gift Box: ${singleBox.box.name}`,
              price: singleBox.boxTotal,
              quantity: 1,
              subtotal: singleBox.boxTotal,
              type: 'custom_box' as const,
            },
          ]
        : (cartItems || []).map((item) =>
            item.type === 'product'
              ? {
                  productId: item.product.id,
                  name: item.product.name,
                  price: item.product.salePrice ?? item.product.price,
                  quantity: item.quantity,
                  subtotal: (item.product.salePrice ?? item.product.price) * item.quantity,
                  type: 'product' as const,
                }
              : {
                  name: `Custom Gift Box: ${item.customBox.box.name}`,
                  price: item.customBox.boxTotal,
                  quantity: item.quantity,
                  subtotal: item.customBox.boxTotal * item.quantity,
                  type: 'custom_box' as const,
                }
          );

      const total = customTotal ?? items.reduce((s, it) => s + it.subtotal, 0);

      await submitOrder({
        customerName: name.trim(),
        customerPhone: phone.trim(),
        whatsappNumber: phone.trim(),
        city: city.trim(),
        address: address.trim(),
        deliveryInstructions: instructions.trim() || undefined,
        items,
        subtotal: total,
        deliveryCharges: 0,
        totalAmount: total,
        orderStatus: 'New',
        paymentMethod: 'WhatsApp / Cash on Delivery',
        paymentStatus: 'Pending Verification',
      });

      const url = generateWhatsAppOrderUrl({
        customerName: name.trim(),
        customerPhone: phone.trim(),
        customerAddress: address.trim(),
        city: city.trim(),
        instructions: instructions.trim(),
        singleProduct,
        singleBox,
        cartItems,
      });

      window.open(url, '_blank', 'noopener,noreferrer');
      showToast('Order reference created — continue on WhatsApp!', 'success');
      onClose();
    } catch {
      showToast('Could not prepare WhatsApp order. Please try again.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-2xl border border-[#FCE4EC] overflow-hidden shadow-2xl"
      >
        <div className="bg-[#FFF5F8] px-6 py-4 flex items-center justify-between border-b border-[#FCE4EC]">
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#D94A77] font-semibold">
              WhatsApp Concierge
            </p>
            <h3 className="font-display text-base font-bold text-[#1F1F1F]">
              Confirm Your Gift Order
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#4A4A4A] hover:text-[#D94A77] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-[#1F1F1F] mb-1">Full Name *</label>
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] text-[#1F1F1F] outline-none focus:border-[#E85D88]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#1F1F1F] mb-1">WhatsApp Number *</label>
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] text-[#1F1F1F] outline-none focus:border-[#E85D88]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#1F1F1F] mb-1">City *</label>
              <input
                required
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] text-[#1F1F1F] outline-none focus:border-[#E85D88]"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-[#1F1F1F] mb-1">Delivery Address *</label>
            <input
              required
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] text-[#1F1F1F] outline-none focus:border-[#E85D88]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#1F1F1F] mb-1">Note / Card Message</label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] text-[#1F1F1F] outline-none focus:border-[#E85D88]"
            />
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[#4A4A4A] pt-1">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Order saved with unique ID — complete instantly on WhatsApp (COD available).</span>
          </div>

          <button
            type="submit"
            disabled={sending}
            className="w-full py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{sending ? 'Preparing...' : 'Complete Order on WhatsApp'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
