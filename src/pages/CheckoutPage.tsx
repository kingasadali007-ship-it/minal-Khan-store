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

type PaymentOption = 'easypaisa' | 'jazzcash' | 'bank_transfer';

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
    const list: PaymentOption[] = [];
    if (simplePayments.easypaisa.enabled) list.push('easypaisa');
    if (simplePayments.jazzcash.enabled) list.push('jazzcash');
    if (simplePayments.bankTransfer.enabled) list.push('bank_transfer');
    return list;
  }, [simplePayments]);

  const [paymentOption, setPaymentOption] = useState<PaymentOption>(
    () => enabledMethods[0] || 'easypaisa'
  );
  const [submitting, setSubmitting] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [orderComplete, setOrderComplete] = useState<{
    orderNumber: string;
    total: number;
    methodLabel: string;
    hasReceipt: boolean;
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

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (enabledMethods.length === 0) {
      showToast('Payments are temporarily unavailable. Please contact WhatsApp support.', 'error');
      return;
    }

    if (
      !form.customerName.trim() ||
      !form.customerPhone.trim() ||
      !form.address.trim() ||
      !form.city.trim()
    ) {
      showToast('Please complete all required delivery details.', 'warning');
      return;
    }

    if (simplePayments.receiptRequired && !receiptDataUrl) {
      showToast(
        'Please upload your payment receipt screenshot before submitting your order.',
        'warning'
      );
      return;
    }

    setSubmitting(true);
    try {
      const items: OrderItemSummary[] = cart.map((item) => {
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

      const nowIso = new Date().toISOString();
      const chosenLabel = methodLabels[paymentOption];
      const hasReceipt = Boolean(receiptDataUrl);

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
        orderStatus: 'Payment Pending',
        paymentMethod: chosenLabel,
        gatewayProvider: paymentOption,
        paymentStatus: 'Pending Verification',
        paymentReceiptUrl: receiptDataUrl || undefined,
        paymentHistory: [
          {
            status: 'Pending Verification',
            note: hasReceipt
              ? `Order placed via ${chosenLabel} with payment receipt attached.`
              : `Order placed via ${chosenLabel} awaiting payment receipt verification.`,
            at: nowIso,
          },
        ],
      });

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
      });
      showToast(`Order ${orderNumber} placed — payment is Pending Verification.`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to place order. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (orderComplete) {
    const cleanPhone = (storeSettings.whatsappNumber || '923001234567').replace(/[^0-9]/g, '');
    const waText = encodeURIComponent(
      `Hello MINAL KHAN! I have placed Order ${orderComplete.orderNumber} (Total: Rs. ${orderComplete.total.toLocaleString()}, Method: ${orderComplete.methodLabel}). My payment status is Pending Verification. Please confirm once verified and share dispatch updates.`
    );
    return (
      <div className="bg-[#faf7f2] min-h-[75vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-[#D89682]/50 p-8 sm:p-10 text-center space-y-5 shadow-xl">
          <div className="w-16 h-16 rounded-full bg-[#0A0A0A] text-[#D89682] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
              <Clock className="w-3.5 h-3.5" />
              Pending Verification
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0A0A]">
              Order Received
            </h1>
            <p className="text-sm font-mono font-bold text-[#0A0A0A] bg-[#f2ece0] py-2 px-4 rounded-lg inline-block">
              {orderComplete.orderNumber}
            </p>
          </div>
          <div className="text-xs sm:text-sm text-stone-600 leading-relaxed space-y-1.5">
            <p>
              Payment Method: <strong className="text-[#0A0A0A]">{orderComplete.methodLabel}</strong> ·{' '}
              Amount: <strong className="text-[#0A0A0A]">Rs. {orderComplete.total.toLocaleString()}</strong>
            </p>
            <p>
              {orderComplete.hasReceipt
                ? 'Your payment receipt has been attached securely. Our team will review and confirm your payment before marking the order Paid.'
                : 'Your order is awaiting payment verification. Please share your transfer screenshot on WhatsApp so our team can confirm your payment.'}
            </p>
          </div>
          <div className="flex flex-col gap-3 pt-2">
            <a
              href={`https://wa.me/${cleanPhone}?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold-shimmer w-full py-3.5 rounded-lg text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Track & Confirm on WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => setCurrentView('home')}
              className="w-full py-3 rounded-lg bg-[#0A0A0A] text-[#F5C7B8] text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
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
      <div className="bg-[#faf7f2] min-h-[65vh] flex items-center justify-center px-4 py-16">
        <div className="bg-white rounded-2xl border border-[#e6dcc8] p-10 text-center space-y-4 max-w-md w-full">
          <h1 className="font-display text-xl font-bold text-[#0A0A0A]">No Items in Cart</h1>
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
    <div className="bg-[#faf7f2] min-h-screen py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#9E5B49]">
            Secure Advance Checkout
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0A0A0A]">
            Complete Your Gift Order
          </h1>
        </div>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Form */}
          <div className="lg:col-span-7 space-y-6">
            {/* Delivery Details */}
            <div className="bg-white rounded-2xl border border-[#e6dcc8] p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-[#0A0A0A] border-b border-[#f2ece0] pb-3">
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
                    className="w-full px-3 py-2.5 rounded-lg bg-[#faf7f2] border border-[#e6dcc8] outline-none focus:border-[#D89682]"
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
                    className="w-full px-3 py-2.5 rounded-lg bg-[#faf7f2] border border-[#e6dcc8] outline-none focus:border-[#D89682]"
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
                    className="w-full px-3 py-2.5 rounded-lg bg-[#faf7f2] border border-[#e6dcc8] outline-none focus:border-[#D89682]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">City *</label>
                  <input
                    required
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#faf7f2] border border-[#e6dcc8] outline-none focus:border-[#D89682]"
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
                    className="w-full px-3 py-2.5 rounded-lg bg-[#faf7f2] border border-[#e6dcc8] outline-none focus:border-[#D89682]"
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
                    className="w-full px-3 py-2.5 rounded-lg bg-[#faf7f2] border border-[#e6dcc8] outline-none focus:border-[#D89682]"
                  />
                </div>
              </div>
            </div>

            {/* Payment Selection */}
            <div className="bg-white rounded-2xl border border-[#e6dcc8] p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-[#f2ece0] pb-3">
                <h2 className="font-display text-base font-bold text-[#0A0A0A]">
                  2. Payment Method
                </h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9E5B49]">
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
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0A0A0A] text-[#D89682] font-bold"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Contact WhatsApp Support</span>
                  </a>
                </div>
              ) : (
                <>
                  {/* Method Radio Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    {enabledMethods.map((method) => {
                      const active = paymentOption === method;
                      const Icon = method === 'bank_transfer' ? Landmark : Smartphone;
                      return (
                        <label
                          key={method}
                          className={`flex flex-col items-start gap-2 p-3.5 rounded-xl border cursor-pointer transition-all ${
                            active
                              ? 'border-[#D89682] bg-[#0A0A0A] text-[#faf7f2] shadow-md'
                              : 'border-[#e6dcc8] bg-[#faf7f2] text-[#0A0A0A] hover:border-[#D89682]/60'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <Icon className={`w-4 h-4 ${active ? 'text-[#D89682]' : 'text-[#9E5B49]'}`} />
                            <input
                              type="radio"
                              name="payment"
                              checked={active}
                              onChange={() => setPaymentOption(method)}
                              className="accent-[#D89682]"
                            />
                          </div>
                          <div>
                            <span className="font-bold block">{methodLabels[method]}</span>
                            <span className={`text-[10px] ${active ? 'text-stone-300' : 'text-stone-500'}`}>
                              {method === 'bank_transfer' ? 'Online / IBFT Transfer' : 'Mobile Wallet'}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  {/* Selected Method Details Card */}
                  <div className="p-5 rounded-xl bg-[#0A0A0A] text-[#faf7f2] space-y-4 border border-[#D89682]/35 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#D89682]">
                          {methodLabels[paymentOption]} Account Details
                        </p>
                        <p className="text-stone-400 text-[11px] mt-0.5">
                          Send the exact payable amount below to complete your transfer.
                        </p>
                      </div>
                      <div className="bg-white/5 border border-[#D89682]/30 px-3 py-1.5 rounded-lg text-right">
                        <span className="block text-[9px] uppercase tracking-wider text-stone-400">
                          Exact Amount
                        </span>
                        <span className="font-mono font-bold text-sm text-[#F5C7B8] tabular-nums">
                          Rs. {payableTotal.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* Easypaisa Details */}
                    {paymentOption === 'easypaisa' && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="flex items-center justify-between bg-white/5 px-3 py-2.5 rounded-lg">
                            <div className="min-w-0 pr-2">
                              <span className="text-[#faf7f2]/55 block text-[10px]">
                                Easypaisa Number
                              </span>
                              <span className="font-mono font-semibold text-sm">
                                {simplePayments.easypaisa.accountNumber || 'Contact WhatsApp for number'}
                              </span>
                            </div>
                            {simplePayments.easypaisa.accountNumber && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy('Easypaisa Number', simplePayments.easypaisa.accountNumber)
                                }
                                className="text-[#D89682] shrink-0 cursor-pointer"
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
                          <div className="bg-white/5 px-3 py-2.5 rounded-lg">
                            <span className="text-[#faf7f2]/55 block text-[10px]">
                              Account Holder Name
                            </span>
                            <span className="font-semibold text-sm">
                              {simplePayments.easypaisa.accountHolderName || 'MINAL KHAN'}
                            </span>
                          </div>
                        </div>
                        {simplePayments.easypaisa.instructions && (
                          <p className="text-stone-300 leading-relaxed bg-white/[0.04] p-3 rounded-lg border border-white/10">
                            {simplePayments.easypaisa.instructions}
                          </p>
                        )}
                      </div>
                    )}

                    {/* JazzCash Details */}
                    {paymentOption === 'jazzcash' && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="flex items-center justify-between bg-white/5 px-3 py-2.5 rounded-lg">
                            <div className="min-w-0 pr-2">
                              <span className="text-[#faf7f2]/55 block text-[10px]">
                                JazzCash Number
                              </span>
                              <span className="font-mono font-semibold text-sm">
                                {simplePayments.jazzcash.accountNumber || 'Contact WhatsApp for number'}
                              </span>
                            </div>
                            {simplePayments.jazzcash.accountNumber && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy('JazzCash Number', simplePayments.jazzcash.accountNumber)
                                }
                                className="text-[#D89682] shrink-0 cursor-pointer"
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
                          <div className="bg-white/5 px-3 py-2.5 rounded-lg">
                            <span className="text-[#faf7f2]/55 block text-[10px]">
                              Account Holder Name
                            </span>
                            <span className="font-semibold text-sm">
                              {simplePayments.jazzcash.accountHolderName || 'MINAL KHAN'}
                            </span>
                          </div>
                        </div>
                        {simplePayments.jazzcash.instructions && (
                          <p className="text-stone-300 leading-relaxed bg-white/[0.04] p-3 rounded-lg border border-white/10">
                            {simplePayments.jazzcash.instructions}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Bank Account Transfer Details */}
                    {paymentOption === 'bank_transfer' && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="bg-white/5 px-3 py-2.5 rounded-lg">
                            <span className="text-[#faf7f2]/55 block text-[10px]">Bank Name</span>
                            <span className="font-semibold">
                              {simplePayments.bankTransfer.bankName || 'Contact WhatsApp for bank'}
                            </span>
                          </div>
                          <div className="bg-white/5 px-3 py-2.5 rounded-lg">
                            <span className="text-[#faf7f2]/55 block text-[10px]">Account Title</span>
                            <span className="font-semibold">
                              {simplePayments.bankTransfer.accountTitle || 'MINAL KHAN'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between bg-white/5 px-3 py-2.5 rounded-lg">
                            <div className="min-w-0 pr-2">
                              <span className="text-[#faf7f2]/55 block text-[10px]">Account Number</span>
                              <span className="font-mono font-semibold truncate block">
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
                                className="text-[#D89682] shrink-0 cursor-pointer"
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
                          <div className="flex items-center justify-between bg-white/5 px-3 py-2.5 rounded-lg">
                            <div className="min-w-0 pr-2">
                              <span className="text-[#faf7f2]/55 block text-[10px]">IBAN</span>
                              <span className="font-mono font-semibold truncate block">
                                {simplePayments.bankTransfer.iban || 'Not provided'}
                              </span>
                            </div>
                            {simplePayments.bankTransfer.iban && (
                              <button
                                type="button"
                                onClick={() => handleCopy('IBAN', simplePayments.bankTransfer.iban)}
                                className="text-[#D89682] shrink-0 cursor-pointer"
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
                          <p className="text-stone-300 leading-relaxed bg-white/[0.04] p-3 rounded-lg border border-white/10">
                            {simplePayments.bankTransfer.instructions}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Security Reminder */}
                    <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-400/30 flex items-start gap-2 text-[11px] text-amber-200">
                      <ShieldCheck className="w-4 h-4 text-[#D89682] shrink-0 mt-0.5" />
                      <span>
                        <strong>Security Notice:</strong> Never share your Easypaisa/JazzCash MPIN, OTP code, or banking password with anyone. MINAL KHAN only needs your payment screenshot receipt for manual verification.
                      </span>
                    </div>

                    {/* Receipt Upload */}
                    <div className="pt-2 border-t border-white/10 space-y-2.5">
                      <label className="font-bold text-[#F5C7B8] block">
                        Upload Payment Receipt / Screenshot{' '}
                        {simplePayments.receiptRequired ? '*' : '(Optional)'}
                      </label>
                      {receiptDataUrl ? (
                        <div className="flex items-center gap-3 p-2.5 rounded-lg bg-white/5 border border-[#D89682]/40">
                          <img
                            src={receiptDataUrl}
                            alt="Uploaded payment receipt preview"
                            className="w-12 h-12 rounded object-cover border border-white/15 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-[#F5C7B8] truncate">{receiptFileName}</p>
                            <p className="text-[10px] text-stone-400">
                              Saved securely for admin verification (Status: Pending Verification)
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setReceiptDataUrl('');
                              setReceiptFileName('');
                            }}
                            className="p-1.5 text-stone-400 hover:text-white cursor-pointer"
                            aria-label="Remove receipt"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <label className="flex items-center justify-center gap-2 px-4 py-3.5 rounded-lg border border-dashed border-[#D89682]/50 bg-white/5 hover:bg-white/10 cursor-pointer transition-colors">
                          <Upload className="w-4 h-4 text-[#D89682]" />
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
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right Summary */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#e6dcc8] p-6 space-y-5 lg:sticky lg:top-24 shadow-xs">
            <h2 className="font-display text-lg font-bold text-[#0A0A0A] border-b border-[#f2ece0] pb-3">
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
                      <span className="font-bold text-[#0A0A0A] shrink-0 tabular-nums">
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
                    <span className="font-bold text-[#0A0A0A] shrink-0 tabular-nums">
                      Rs. {(item.customBox.boxTotal * item.quantity).toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 pt-3 border-t border-[#f2ece0] text-xs tabular-nums">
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
              <div className="flex justify-between text-lg font-bold text-[#0A0A0A] pt-3 border-t border-[#e6dcc8]">
                <span>Total Payable</span>
                <span>Rs. {payableTotal.toLocaleString()}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || enabledMethods.length === 0}
              className="btn-gold-shimmer w-full py-4 rounded-lg text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <span>{submitting ? 'Submitting Order...' : 'Place Order'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-center gap-2 text-[11px] text-stone-500">
              <ShieldCheck className="w-4 h-4 text-[#D89682]" />
              <span>Status starts as Pending Verification until confirmed</span>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
