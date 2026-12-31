import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck,
  Landmark,
  Smartphone,
  Upload,
  CheckCircle2,
  MessageCircle,
  AlertCircle,
  Copy,
  Check,
  ArrowRight,
  Lock,
  Clock,
  X,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';
import { OrderItemSummary, SimplePaymentSettings } from '../types';
import { DEFAULT_SIMPLE_PAYMENTS } from '../utils/seedData';
import { processAndCompressImage } from '../utils/imageUtils';

interface CheckoutPageProps {
  setCurrentView: (view: string) => void;
}

type PaymentOption = 'cod' | 'easypaisa' | 'jazzcash' | 'bank_transfer';

export const CheckoutPage: React.FC<CheckoutPageProps> = ({ setCurrentView }) => {
  const {
    cart,
    cartSubtotal,
    cartDeliveryFee,
    clearCart,
    submitOrder,
    storeSettings,
    validateCoupon,
  } = useStore();
  const { user, userProfile } = useAuth();
  const { showToast } = useToast();

  // Merge simple payment settings safely with legacy bankDetails fallback
  const simplePayments: SimplePaymentSettings = useMemo(() => {
    const sp = storeSettings.simplePayments;
    const legacyBank = storeSettings.bankDetails;
    return {
      easypaisa: {
        ...DEFAULT_SIMPLE_PAYMENTS.easypaisa,
        ...(sp?.easypaisa || {}),
      },
      jazzcash: {
        ...DEFAULT_SIMPLE_PAYMENTS.jazzcash,
        ...(sp?.jazzcash || {}),
      },
      bankTransfer: {
        ...DEFAULT_SIMPLE_PAYMENTS.bankTransfer,
        bankName: sp?.bankTransfer?.bankName ?? legacyBank?.bankName ?? '',
        accountTitle: sp?.bankTransfer?.accountTitle ?? legacyBank?.accountTitle ?? 'MINAL KHAN',
        accountNumber: sp?.bankTransfer?.accountNumber ?? legacyBank?.accountNumber ?? '',
        iban: sp?.bankTransfer?.iban ?? legacyBank?.iban ?? '',
        instructions:
          sp?.bankTransfer?.instructions ??
          legacyBank?.instructions ??
          DEFAULT_SIMPLE_PAYMENTS.bankTransfer.instructions,
        enabled: sp?.bankTransfer?.enabled ?? legacyBank?.isActive !== false,
      },
      receiptRequired:
        sp?.receiptRequired ?? legacyBank?.receiptRequired ?? DEFAULT_SIMPLE_PAYMENTS.receiptRequired,
    };
  }, [storeSettings.simplePayments, storeSettings.bankDetails]);

  const enabledMethods: PaymentOption[] = useMemo(() => {
    const list: PaymentOption[] = ['cod'];
    if (simplePayments.easypaisa.enabled) list.push('easypaisa');
    if (simplePayments.jazzcash.enabled) list.push('jazzcash');
    if (simplePayments.bankTransfer.enabled) list.push('bank_transfer');
    return list;
  }, [simplePayments]);

  const [paymentOption, setPaymentOption] = useState<PaymentOption>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [orderComplete, setOrderComplete] = useState<{
    orderNumber: string;
    total: number;
    methodLabel: string;
    hasReceipt: boolean;
    isCodOrWa?: boolean;
    waUrl?: string;
  } | null>(null);
  const [receiptDataUrl, setReceiptDataUrl] = useState<string>('');
  const [receiptFileName, setReceiptFileName] = useState<string>('');

  useEffect(() => {
    if (enabledMethods.length > 0 && !enabledMethods.includes(paymentOption)) {
      setPaymentOption(enabledMethods[0]);
    }
  }, [enabledMethods, paymentOption]);

  const [form, setForm] = useState({
    customerName: userProfile?.name || user?.displayName || '',
    customerPhone: userProfile?.phone || '',
    whatsappNumber: userProfile?.phone || '',
    customerEmail: userProfile?.email || user?.email || '',
    city: userProfile?.city || 'Lahore',
    address: userProfile?.address || '',
    deliveryInstructions: '',
  });

  const appliedCode = (() => {
    try {
      return sessionStorage.getItem('mk_applied_coupon') || '';
    } catch {
      return '';
    }
  })();

  const couponCheck = appliedCode ? validateCoupon(appliedCode, cartSubtotal) : null;
  const discountAmount = couponCheck?.valid ? couponCheck.discount : 0;
  const payableTotal = Math.max(0, cartSubtotal - discountAmount) + cartDeliveryFee;

  const methodLabels: Record<PaymentOption, string> = {
    cod: 'Cash on Delivery (COD)',
    easypaisa: 'Easypaisa',
    jazzcash: 'JazzCash',
    bank_transfer: 'Bank Account Transfer',
  };

  const handleCopy = (label: string, text: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedField(label);
    showToast(`${label} copied`, 'info');
    window.setTimeout(() => setCopiedField(null), 1600);
  };

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image screenshot (JPG, PNG, or WEBP).', 'warning');
      return;
    }
    try {
      const compressed = await processAndCompressImage(file, 900, 900, 0.72);
      setReceiptDataUrl(compressed.dataUrl);
      setReceiptFileName(file.name);
      showToast('Payment receipt attached successfully.', 'success');
    } catch {
      showToast('Could not process receipt image. Please try another screenshot.', 'error');
    }
  };

  const buildOrderItems = (): OrderItemSummary[] =>
    cart.map((item) => {
      if (item.type === 'product') {
        const unit =
          item.product.salePrice && item.product.salePrice < item.product.price
            ? item.product.salePrice
            : item.product.price;
        return {
          productId: item.product.id,
          name: item.product.name,
          price: unit,
          quantity: item.quantity,
          subtotal: unit * item.quantity,
          type: 'product',
        };
      }
      return {
        name: `Custom Gift Box: ${item.customBox.box.name}`,
        price: item.customBox.boxTotal,
        quantity: item.quantity,
        subtotal: item.customBox.boxTotal * item.quantity,
        type: 'custom_box',
        boxDetails: {
          boxName: item.customBox.box.name,
          itemsSummary: item.customBox.items
            .map((it) => `${it.product.name} (x${it.quantity})`)
            .join(', '),
          ribbonColor: item.customBox.ribbonColor,
          message: item.customBox.giftMessage.message,
          to: item.customBox.giftMessage.recipient,
          from: item.customBox.giftMessage.sender,
        },
      };
    });

  const buildWhatsAppFullOrderUrl = (orderNumber: string, items: OrderItemSummary[], methodLabel: string) => {
    const cleanPhone = (storeSettings.whatsappNumber || '923001234567')
      .replace(/\D/g, '')
      .replace(/^0/, '92');
    const itemLines = items.map(
      (it, idx) =>
        `${idx + 1}. ${it.name} x${it.quantity} — Rs. ${it.subtotal.toLocaleString()}`
    );
    const lines = [
      `Assalam-o-Alaikum MINAL KHAN!`,
      `I would like to confirm my order:`,
      '',
      `Order ID: ${orderNumber}`,
      `Payment Method: ${methodLabel}`,
      '',
      '--- Items ---',
      ...itemLines,
      '',
      `Subtotal: Rs. ${cartSubtotal.toLocaleString()}`,
      discountAmount > 0 ? `Discount (${appliedCode}): -Rs. ${discountAmount.toLocaleString()}` : '',
      `Delivery Fee: ${cartDeliveryFee === 0 ? 'FREE' : `Rs. ${cartDeliveryFee.toLocaleString()}`}`,
      `Total Payable: Rs. ${payableTotal.toLocaleString()}`,
      '',
      '--- Delivery Details ---',
      `Name: ${form.customerName.trim()}`,
      `Phone: ${form.customerPhone.trim()}`,
      `WhatsApp: ${(form.whatsappNumber || form.customerPhone).trim()}`,
      `City: ${form.city.trim()}`,
      `Address: ${form.address.trim()}`,
      form.deliveryInstructions.trim() ? `Note: ${form.deliveryInstructions.trim()}` : '',
    ].filter((l) => l !== '');
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !form.customerName.trim() ||
      !form.customerPhone.trim() ||
      !form.address.trim() ||
      !form.city.trim()
    ) {
      showToast('Please complete all required delivery details.', 'warning');
      return;
    }

    const isCod = paymentOption === 'cod';
    if (!isCod && simplePayments.receiptRequired && !receiptDataUrl) {
      showToast(
        'Please upload your payment receipt screenshot before submitting your order.',
        'warning'
      );
      return;
    }

    setSubmitting(true);
    try {
      const items = buildOrderItems();
      const nowIso = new Date().toISOString();
      const chosenLabel = methodLabels[paymentOption];
      const hasReceipt = !isCod && Boolean(receiptDataUrl);

      const orderNumber = await submitOrder({
        customerName: form.customerName.trim(),
        customerPhone: form.customerPhone.trim(),
        whatsappNumber: (form.whatsappNumber || form.customerPhone).trim(),
        customerEmail: form.customerEmail.trim() || undefined,
        city: form.city.trim(),
        address: form.address.trim(),
        deliveryInstructions: form.deliveryInstructions.trim() || undefined,
        items,
        subtotal: cartSubtotal,
        discountAmount: discountAmount > 0 ? discountAmount : undefined,
        couponCode: discountAmount > 0 ? appliedCode : undefined,
        deliveryCharges: cartDeliveryFee,
        totalAmount: payableTotal,
        orderStatus: isCod ? 'New' : 'Payment Pending',
        paymentMethod: chosenLabel,
        gatewayProvider: isCod ? 'cod' : paymentOption,
        paymentStatus: 'Pending Verification',
        paymentReceiptUrl: !isCod ? receiptDataUrl || undefined : undefined,
        paymentHistory: [
          {
            status: 'Pending Verification',
            note: isCod
              ? 'Cash on Delivery (COD) order placed via website checkout.'
              : hasReceipt
              ? `Order placed via ${chosenLabel} with payment receipt attached.`
              : `Order placed via ${chosenLabel} awaiting payment receipt verification.`,
            at: nowIso,
          },
        ],
      });

      const waUrl = buildWhatsAppFullOrderUrl(orderNumber, items, chosenLabel);
      try {
        sessionStorage.removeItem('mk_applied_coupon');
      } catch {
        // ignore
      }
      clearCart();
      setOrderComplete({
        orderNumber,
        total: payableTotal,
        methodLabel: chosenLabel,
        hasReceipt,
        isCodOrWa: isCod,
        waUrl,
      });
      showToast(
        isCod
          ? `Order ${orderNumber} placed with Cash on Delivery!`
          : `Order ${orderNumber} placed — payment is Pending Verification.`,
        'success'
      );
    } catch (err: any) {
      showToast(err?.message || 'Failed to place order. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteOrderOnWhatsApp = async () => {
    if (
      !form.customerName.trim() ||
      !form.customerPhone.trim() ||
      !form.address.trim() ||
      !form.city.trim()
    ) {
      showToast('Please enter your Name, Phone, City, and Address first.', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const items = buildOrderItems();
      const nowIso = new Date().toISOString();
      const chosenLabel = 'WhatsApp Order (COD / Online)';
      const orderNumber = await submitOrder({
        customerName: form.customerName.trim(),
        customerPhone: form.customerPhone.trim(),
        whatsappNumber: (form.whatsappNumber || form.customerPhone).trim(),
        customerEmail: form.customerEmail.trim() || undefined,
        city: form.city.trim(),
        address: form.address.trim(),
        deliveryInstructions: form.deliveryInstructions.trim() || undefined,
        items,
        subtotal: cartSubtotal,
        discountAmount: discountAmount > 0 ? discountAmount : undefined,
        couponCode: discountAmount > 0 ? appliedCode : undefined,
        deliveryCharges: cartDeliveryFee,
        totalAmount: payableTotal,
        orderStatus: 'New',
        paymentMethod: chosenLabel,
        gatewayProvider: 'whatsapp',
        paymentStatus: 'Pending Verification',
        paymentHistory: [
          {
            status: 'Pending Verification',
            note: 'Order created and sent via Complete Order on WhatsApp.',
            at: nowIso,
          },
        ],
      });

      const waUrl = buildWhatsAppFullOrderUrl(orderNumber, items, chosenLabel);
      try {
        sessionStorage.removeItem('mk_applied_coupon');
      } catch {
        // ignore
      }
      clearCart();
      setOrderComplete({
        orderNumber,
        total: payableTotal,
        methodLabel: chosenLabel,
        hasReceipt: false,
        isCodOrWa: true,
        waUrl,
      });
      window.open(waUrl, '_blank', 'noopener,noreferrer');
      showToast(`Order ${orderNumber} saved — opening WhatsApp!`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not create WhatsApp order. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (orderComplete) {
    const cleanPhone = (storeSettings.whatsappNumber || '923001234567')
      .replace(/\D/g, '')
      .replace(/^0/, '92');
    const waHref =
      orderComplete.waUrl ||
      `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
        `Hello MINAL KHAN! I have placed Order ${orderComplete.orderNumber} (Total: Rs. ${orderComplete.total.toLocaleString()}, Method: ${orderComplete.methodLabel}). Please confirm and share dispatch updates.`
      )}`;
    return (
      <div className="bg-[#FFF5F8] min-h-[75vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-[#E85D88]/50 p-8 sm:p-10 text-center space-y-5 shadow-xl">
          <div className="w-16 h-16 rounded-full bg-[#FCE4EC] text-[#D94A77] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
              <Clock className="w-3.5 h-3.5" />
              {orderComplete.isCodOrWa ? 'Order Confirmed — Pending Dispatch' : 'Pending Verification'}
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1F1F]">
              Order Received
            </h1>
            <p className="text-sm font-mono font-bold text-[#1F1F1F] bg-[#FFF0F5] py-2 px-4 rounded-lg inline-block">
              {orderComplete.orderNumber}
            </p>
          </div>
          <div className="text-xs sm:text-sm text-stone-600 leading-relaxed space-y-1.5">
            <p>
              Payment Method: <strong className="text-[#1F1F1F]">{orderComplete.methodLabel}</strong> ·{' '}
              Amount: <strong className="text-[#1F1F1F]">Rs. {orderComplete.total.toLocaleString()}</strong>
            </p>
            <p>
              {orderComplete.isCodOrWa
                ? 'Thank you for ordering with MINAL KHAN! Our concierge team will confirm your order shortly and share tracking updates on WhatsApp.'
                : orderComplete.hasReceipt
                ? 'Your payment receipt has been attached securely. Our team will review and confirm your payment before marking the order Paid.'
                : 'Your order is awaiting payment verification. Please share your transfer screenshot on WhatsApp so our team can confirm your payment.'}
            </p>
          </div>
          <div className="flex flex-col gap-3 pt-2">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Track & Confirm on WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => setCurrentView('home')}
              className="w-full py-3 rounded-lg bg-white hover:bg-[#FFF5F8] text-[#D94A77] border border-[#F5B8CC] text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer transition-colors"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="bg-[#FFF5F8] min-h-[65vh] flex items-center justify-center px-4 py-16">
        <div className="bg-white rounded-2xl border border-[#FCE4EC] p-10 text-center space-y-4 max-w-md w-full">
          <h1 className="font-display text-xl font-bold text-[#1F1F1F]">No Items in Cart</h1>
          <p className="text-xs text-stone-500">Add gifts to your cart before proceeding to checkout.</p>
          <button
            type="button"
            onClick={() => setCurrentView('shop')}
            className="btn-gold-shimmer px-7 py-3 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            Browse Collection
          </button>
        </div>
      </div>
    );
  }

  const cleanSupportPhone = (storeSettings.whatsappNumber || '923001234567').replace(/[^0-9]/g, '');

  return (
    <div className="bg-[#FFF5F8] min-h-screen py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#D94A77]">
            Secure Checkout — COD & Online Transfer
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1F1F1F]">
            Complete Your Gift Order
          </h1>
        </div>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Form */}
          <div className="lg:col-span-7 space-y-6">
            {/* Delivery Details */}
            <div className="bg-white rounded-2xl border border-[#FCE4EC] p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-[#1F1F1F] border-b border-[#FFF0F5] pb-3">
                1. Recipient & Delivery Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Full Name *</label>
                  <input
                    required
                    type="text"
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Phone Number *</label>
                  <input
                    required
                    type="tel"
                    value={form.customerPhone}
                    onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                    placeholder="0300-1234567"
                    className="w-full px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">WhatsApp Number *</label>
                  <input
                    required
                    type="tel"
                    value={form.whatsappNumber}
                    onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                    placeholder="For tracking updates"
                    className="w-full px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">City *</label>
                  <input
                    required
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-stone-700 mb-1">Complete Address *</label>
                  <input
                    required
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="House / Street / Block / Area"
                    className="w-full px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-stone-700 mb-1">
                    Gift Note / Delivery Instructions (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={form.deliveryInstructions}
                    onChange={(e) => setForm({ ...form, deliveryInstructions: e.target.value })}
                    placeholder="Surprise delivery time, recipient note, or custom wrapping details..."
                    className="w-full px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
                  />
                </div>
              </div>
            </div>

            {/* Payment Selection */}
            <div className="bg-white rounded-2xl border border-[#FCE4EC] p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-[#FFF0F5] pb-3">
                <h2 className="font-display text-base font-bold text-[#1F1F1F]">
                  2. Payment Method
                </h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D94A77]">
                  <Lock className="w-3.5 h-3.5" />
                  Admin Verified
                </span>
              </div>

              {enabledMethods.length === 0 ? (
                <div className="p-5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-3">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                    <p>
                      Payment methods are currently being updated. Please contact our WhatsApp support team to complete your order.
                    </p>
                  </div>
                  <a
                    href={`https://wa.me/${cleanSupportPhone}?text=${encodeURIComponent(
                      `Hello MINAL KHAN! I would like to place an order worth Rs. ${payableTotal.toLocaleString()}. Please share payment details.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E85D88] hover:bg-[#D94A77] text-white font-bold transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Contact WhatsApp Support</span>
                  </a>
                </div>
              ) : (
                <>
                  {/* Method Radio Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                    {enabledMethods.map((method) => {
                      const active = paymentOption === method;
                      const Icon =
                        method === 'cod'
                          ? Truck
                          : method === 'bank_transfer'
                          ? Landmark
                          : Smartphone;
                      return (
                        <label
                          key={method}
                          className={`flex flex-col items-start gap-2 p-3.5 rounded-xl border cursor-pointer transition-all ${
                            active
                              ? 'border-[#E85D88] bg-[#FFF5F8] text-[#1F1F1F] shadow-sm ring-1 ring-[#E85D88]/30'
                              : 'border-[#FCE4EC] bg-white text-[#1F1F1F] hover:border-[#F5B8CC]'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <Icon className={`w-4 h-4 ${active ? 'text-[#D94A77]' : 'text-[#E85D88]'}`} />
                            <input
                              type="radio"
                              name="payment"
                              checked={active}
                              onChange={() => setPaymentOption(method)}
                              className="accent-[#E85D88]"
                            />
                          </div>
                          <div>
                            <span className="font-bold block">{methodLabels[method]}</span>
                            <span className={`text-[10px] ${active ? 'text-[#D94A77]' : 'text-[#4A4A4A]'}`}>
                              {method === 'cod'
                                ? 'Pay on Arrival'
                                : method === 'bank_transfer'
                                ? 'Online / IBFT Transfer'
                                : 'Mobile Wallet'}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  {/* Selected Method Details Card */}
                  <div className="p-5 rounded-xl bg-[#FFF5F8] text-[#1F1F1F] space-y-4 border border-[#F5B8CC] text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#FCE4EC]">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#D94A77]">
                          {methodLabels[paymentOption]} Account Details
                        </p>
                        <p className="text-[#4A4A4A] text-[11px] mt-0.5">
                          Send the exact payable amount below to complete your transfer.
                        </p>
                      </div>
                      <div className="bg-white border border-[#F5B8CC] px-3 py-1.5 rounded-lg text-right">
                        <span className="block text-[9px] uppercase tracking-wider text-[#4A4A4A]">
                          Exact Amount
                        </span>
                        <span className="font-mono font-bold text-sm text-[#D94A77] tabular-nums">
                          Rs. {payableTotal.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* Easypaisa Details */}
                    {paymentOption === 'easypaisa' && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="flex items-center justify-between bg-white border border-[#FCE4EC] px-3 py-2.5 rounded-lg">
                            <div className="min-w-0 pr-2">
                              <span className="text-[#4A4A4A] block text-[10px]">
                                Easypaisa Number
                              </span>
                              <span className="font-mono font-semibold text-sm text-[#1F1F1F]">
                                {simplePayments.easypaisa.accountNumber || 'Contact WhatsApp for number'}
                              </span>
                            </div>
                            {simplePayments.easypaisa.accountNumber && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy('Easypaisa Number', simplePayments.easypaisa.accountNumber)
                                }
                                className="text-[#D94A77] shrink-0 cursor-pointer"
                                aria-label="Copy Easypaisa number"
                              >
                                {copiedField === 'Easypaisa Number' ? (
                                  <Check className="w-4 h-4" />
                                ) : (
                                  <Copy className="w-4 h-4" />
                                )}
                              </button>
                            )}
                          </div>
                          <div className="bg-white border border-[#FCE4EC] px-3 py-2.5 rounded-lg">
                            <span className="text-[#4A4A4A] block text-[10px]">
                              Account Holder Name
                            </span>
                            <span className="font-semibold text-sm text-[#1F1F1F]">
                              {simplePayments.easypaisa.accountHolderName || 'MINAL KHAN'}
                            </span>
                          </div>
                        </div>
                        {simplePayments.easypaisa.instructions && (
                          <p className="text-[#4A4A4A] leading-relaxed bg-white p-3 rounded-lg border border-[#FCE4EC]">
                            {simplePayments.easypaisa.instructions}
                          </p>
                        )}
                      </div>
                    )}

                    {/* JazzCash Details */}
                    {paymentOption === 'jazzcash' && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="flex items-center justify-between bg-white border border-[#FCE4EC] px-3 py-2.5 rounded-lg">
                            <div className="min-w-0 pr-2">
                              <span className="text-[#4A4A4A] block text-[10px]">
                                JazzCash Number
                              </span>
                              <span className="font-mono font-semibold text-sm text-[#1F1F1F]">
                                {simplePayments.jazzcash.accountNumber || 'Contact WhatsApp for number'}
                              </span>
                            </div>
                            {simplePayments.jazzcash.accountNumber && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy('JazzCash Number', simplePayments.jazzcash.accountNumber)
                                }
                                className="text-[#D94A77] shrink-0 cursor-pointer"
                                aria-label="Copy JazzCash number"
                              >
                                {copiedField === 'JazzCash Number' ? (
                                  <Check className="w-4 h-4" />
                                ) : (
                                  <Copy className="w-4 h-4" />
                                )}
                              </button>
                            )}
                          </div>
                          <div className="bg-white border border-[#FCE4EC] px-3 py-2.5 rounded-lg">
                            <span className="text-[#4A4A4A] block text-[10px]">
                              Account Holder Name
                            </span>
                            <span className="font-semibold text-sm text-[#1F1F1F]">
                              {simplePayments.jazzcash.accountHolderName || 'MINAL KHAN'}
                            </span>
                          </div>
                        </div>
                        {simplePayments.jazzcash.instructions && (
                          <p className="text-[#4A4A4A] leading-relaxed bg-white p-3 rounded-lg border border-[#FCE4EC]">
                            {simplePayments.jazzcash.instructions}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Bank Account Transfer Details */}
                    {paymentOption === 'bank_transfer' && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="bg-white border border-[#FCE4EC] px-3 py-2.5 rounded-lg">
                            <span className="text-[#4A4A4A] block text-[10px]">Bank Name</span>
                            <span className="font-semibold text-[#1F1F1F]">
                              {simplePayments.bankTransfer.bankName || 'Contact WhatsApp for bank'}
                            </span>
                          </div>
                          <div className="bg-white border border-[#FCE4EC] px-3 py-2.5 rounded-lg">
                            <span className="text-[#4A4A4A] block text-[10px]">Account Title</span>
                            <span className="font-semibold text-[#1F1F1F]">
                              {simplePayments.bankTransfer.accountTitle || 'MINAL KHAN'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between bg-white border border-[#FCE4EC] px-3 py-2.5 rounded-lg">
                            <div className="min-w-0 pr-2">
                              <span className="text-[#4A4A4A] block text-[10px]">Account Number</span>
                              <span className="font-mono font-semibold text-[#1F1F1F] truncate block">
                                {simplePayments.bankTransfer.accountNumber || 'Contact WhatsApp'}
                              </span>
                            </div>
                            {simplePayments.bankTransfer.accountNumber && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(
                                    'Account Number',
                                    simplePayments.bankTransfer.accountNumber
                                  )
                                }
                                className="text-[#D94A77] shrink-0 cursor-pointer"
                                aria-label="Copy account number"
                              >
                                {copiedField === 'Account Number' ? (
                                  <Check className="w-4 h-4" />
                                ) : (
                                  <Copy className="w-4 h-4" />
                                )}
                              </button>
                            )}
                          </div>
                          <div className="flex items-center justify-between bg-white border border-[#FCE4EC] px-3 py-2.5 rounded-lg">
                            <div className="min-w-0 pr-2">
                              <span className="text-[#4A4A4A] block text-[10px]">IBAN</span>
                              <span className="font-mono font-semibold text-[#1F1F1F] truncate block">
                                {simplePayments.bankTransfer.iban || 'Not provided'}
                              </span>
                            </div>
                            {simplePayments.bankTransfer.iban && (
                              <button
                                type="button"
                                onClick={() => handleCopy('IBAN', simplePayments.bankTransfer.iban)}
                                className="text-[#D94A77] shrink-0 cursor-pointer"
                                aria-label="Copy IBAN"
                              >
                                {copiedField === 'IBAN' ? (
                                  <Check className="w-4 h-4" />
                                ) : (
                                  <Copy className="w-4 h-4" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                        {simplePayments.bankTransfer.instructions && (
                          <p className="text-[#4A4A4A] leading-relaxed bg-white p-3 rounded-lg border border-[#FCE4EC]">
                            {simplePayments.bankTransfer.instructions}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Cash on Delivery Info */}
                    {paymentOption === 'cod' ? (
                      <div className="space-y-2.5 text-[#4A4A4A] leading-relaxed">
                        <div className="flex items-start gap-2.5 bg-emerald-50 border border-emerald-200 p-3.5 rounded-lg text-[11px] text-emerald-900">
                          <Truck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>
                            Pay in cash when your luxury gift arrives at your doorstep anywhere in Pakistan. No receipt upload or advance transfer required.
                          </span>
                        </div>
                        <p className="text-[11px] text-[#4A4A4A]">
                          Estimated delivery: {storeSettings.estimatedDeliveryDays || '2–4 working days nationwide'}.
                        </p>
                      </div>
                    ) : (
                      <>
                        {/* Security Reminder */}
                        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2 text-[11px] text-amber-900">
                          <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <span>
                            <strong>Security Notice:</strong> Never share your Easypaisa/JazzCash MPIN, OTP code, or banking password with anyone. MINAL KHAN only needs your payment screenshot receipt for manual verification.
                          </span>
                        </div>

                        {/* Receipt Upload */}
                        <div className="pt-2 border-t border-[#FCE4EC] space-y-2.5">
                          <label className="font-bold text-[#1F1F1F] block">
                            Upload Payment Receipt / Screenshot{' '}
                            {simplePayments.receiptRequired ? '*' : '(Optional)'}
                          </label>
                          {receiptDataUrl ? (
                            <div className="flex items-center gap-3 p-2.5 rounded-lg bg-white border border-[#F5B8CC]">
                              <img
                                src={receiptDataUrl}
                                alt="Uploaded payment receipt preview"
                                className="w-12 h-12 rounded object-cover border border-[#FCE4EC] shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold text-[#1F1F1F] truncate">{receiptFileName}</p>
                                <p className="text-[10px] text-[#4A4A4A]">
                                  Saved securely for admin verification (Status: Pending Verification)
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setReceiptDataUrl('');
                                  setReceiptFileName('');
                                }}
                                className="p-1.5 text-[#4A4A4A] hover:text-[#D94A77] cursor-pointer"
                                aria-label="Remove receipt"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <label className="flex items-center justify-center gap-2 px-4 py-3.5 rounded-lg border border-dashed border-[#E85D88]/60 bg-white hover:bg-[#FCE4EC]/30 text-[#1F1F1F] cursor-pointer transition-colors">
                              <Upload className="w-4 h-4 text-[#D94A77]" />
                              <span className="truncate">Choose payment screenshot (JPG / PNG)</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleReceiptUpload}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right Summary */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#FCE4EC] p-6 space-y-5 lg:sticky lg:top-24 shadow-xs">
            <h2 className="font-display text-lg font-bold text-[#1F1F1F] border-b border-[#FFF0F5] pb-3">
              Order Summary
            </h2>

            <div className="space-y-3 max-h-60 overflow-y-auto pr-1 text-xs">
              {cart.map((item) => {
                if (item.type === 'product') {
                  const unit =
                    item.product.salePrice && item.product.salePrice < item.product.price
                      ? item.product.salePrice
                      : item.product.price;
                  return (
                    <div key={item.id} className="flex justify-between gap-3">
                      <span className="text-stone-700 truncate">
                        {item.product.name} <strong className="text-stone-400">×{item.quantity}</strong>
                      </span>
                      <span className="font-bold text-[#1F1F1F] shrink-0 tabular-nums">
                        Rs. {(unit * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  );
                }
                return (
                  <div key={item.id} className="flex justify-between gap-3">
                    <span className="text-stone-700 truncate">
                      Custom Box: {item.customBox.box.name}{' '}
                      <strong className="text-stone-400">×{item.quantity}</strong>
                    </span>
                    <span className="font-bold text-[#1F1F1F] shrink-0 tabular-nums">
                      Rs. {(item.customBox.boxTotal * item.quantity).toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 pt-3 border-t border-[#FFF0F5] text-xs tabular-nums">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span>Rs. {cartSubtotal.toLocaleString()}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Promo Discount ({appliedCode})</span>
                  <span>- Rs. {discountAmount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600">
                <span>Delivery</span>
                <span>{cartDeliveryFee === 0 ? 'FREE' : `Rs. ${cartDeliveryFee.toLocaleString()}`}</span>
              </div>
              <div className="flex justify-between text-lg font-bold text-[#1F1F1F] pt-3 border-t border-[#FCE4EC]">
                <span>Total Payable</span>
                <span>Rs. {payableTotal.toLocaleString()}</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="submit"
                disabled={submitting}
                className="btn-gold-shimmer w-full py-4 rounded-lg text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <span>
                  {submitting
                    ? 'Submitting Order...'
                    : paymentOption === 'cod'
                    ? 'Place Cash on Delivery Order'
                    : 'Place Order'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={handleCompleteOrderOnWhatsApp}
                className="w-full py-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Complete Order on WhatsApp</span>
              </button>
            </div>

            <div className="flex items-center justify-center gap-2 text-[11px] text-stone-500">
              <ShieldCheck className="w-4 h-4 text-[#E85D88]" />
              <span>Order ID generated instantly & saved to your account</span>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
