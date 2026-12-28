import React, { useState, useMemo } from 'react';
import { MessageCircle, Search, PackageCheck, ArrowUpRight, Clock } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Order } from '../types';

interface TrackOrderPageProps {
  setCurrentView: (view: string) => void;
}

export const TrackOrderPage: React.FC<TrackOrderPageProps> = ({ setCurrentView }) => {
  const { storeSettings, orders } = useStore();
  const [orderRef, setOrderRef] = useState('');

  const cleanPhone = (storeSettings.whatsappNumber || '923001234567').replace(/[^0-9]/g, '');

  const localOrders: Order[] = useMemo(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('minal_guest_orders') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }, []);

  const combined = useMemo(() => {
    const map = new Map<string, Order>();
    [...orders, ...localOrders].forEach((o) => {
      if (o.orderNumber) map.set(o.orderNumber.toUpperCase(), o);
    });
    return Array.from(map.values()).slice(0, 6);
  }, [orders, localOrders]);

  const matchedOrder = orderRef.trim()
    ? combined.find((o) => o.orderNumber.toUpperCase() === orderRef.trim().toUpperCase())
    : null;

  const waTrackHref = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
    orderRef.trim()
      ? `Hello MINAL KHAN! Please share the live status and courier tracking update for my order reference: ${orderRef.trim().toUpperCase()}.`
      : 'Hello MINAL KHAN! I would like to track my gift order status.'
  )}`;

  return (
    <div className="bg-[#faf7f2] min-h-screen">
      <div className="bg-[#0A0A0A] text-[#faf7f2] border-b border-[#D89682]/25 py-14 sm:py-16">
        <div className="max-w-3xl mx-auto px-4 text-center space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#D89682]">
            WhatsApp-Only Tracking Desk
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold">Track Your Order</h1>
          <p className="text-xs sm:text-sm text-[#faf7f2]/75 leading-relaxed">
            All order status enquiries and courier tracking updates are handled directly through our official WhatsApp concierge.
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        {/* Main WhatsApp Tracking Card */}
        <div className="bg-white rounded-2xl border border-[#e6dcc8] p-6 sm:p-8 shadow-xs space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#0A0A0A]">
              Check Live Status on WhatsApp
            </h2>
            <p className="text-xs text-stone-500">
              Enter your order reference (e.g. MK-123456) and tap below to connect directly with our support team.
            </p>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={orderRef}
              onChange={(e) => setOrderRef(e.target.value.toUpperCase())}
              placeholder="MK-XXXXXX"
              className="w-full pl-10 pr-4 py-3 rounded-lg bg-[#faf7f2] border border-[#e6dcc8] text-sm font-mono uppercase outline-none focus:border-[#D89682]"
            />
          </div>

          {matchedOrder && (
            <div className="p-4 rounded-xl bg-[#faf7f2] border border-[#D89682]/40 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-[#0A0A0A]">{matchedOrder.orderNumber}</span>
                <span className="font-bold text-[#9E5B49]">{matchedOrder.orderStatus}</span>
              </div>
              <p className="text-stone-600">
                City: {matchedOrder.city} · Total: Rs. {matchedOrder.totalAmount.toLocaleString()}
              </p>
              {matchedOrder.trackingNumber && (
                <p className="text-stone-700 font-medium">
                  Courier: {matchedOrder.courierPartner || 'Express'} · Tracking ID:{' '}
                  <span className="font-mono">{matchedOrder.trackingNumber}</span>
                </p>
              )}
            </div>
          )}

          <a
            href={waTrackHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-gold-shimmer w-full py-3.5 rounded-lg text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Request Tracking Update on WhatsApp</span>
            <ArrowUpRight className="w-4 h-4" />
          </a>

          <div className="flex items-center justify-center gap-2 text-[11px] text-stone-500">
            <Clock className="w-3.5 h-3.5 text-[#D89682]" />
            <span>Our team responds promptly with courier verification and live dispatch details.</span>
          </div>
        </div>

        {/* Saved Recent Orders on this device */}
        {combined.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-display text-sm uppercase tracking-[0.18em] font-bold text-[#0A0A0A]">
              Recent Orders on This Account / Device
            </h3>
            <div className="space-y-2.5">
              {combined.map((ord) => (
                <div
                  key={ord.id || ord.orderNumber}
                  className="bg-white rounded-xl border border-[#e6dcc8] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <PackageCheck className="w-4 h-4 text-[#D89682]" />
                      <span className="font-mono font-bold text-[#0A0A0A]">{ord.orderNumber}</span>
                      <span className="text-stone-300">·</span>
                      <span className="font-semibold text-[#9E5B49]">{ord.orderStatus}</span>
                    </div>
                    <p className="text-stone-500 tabular-nums">
                      {ord.city} · Rs. {ord.totalAmount.toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOrderRef(ord.orderNumber)}
                    className="px-3.5 py-1.5 rounded-lg border border-[#e6dcc8] hover:border-[#D89682] text-[#0A0A0A] font-semibold cursor-pointer self-start sm:self-auto"
                  >
                    Select Reference
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="text-center">
          <button
            type="button"
            onClick={() => setCurrentView('shop')}
            className="text-xs font-bold uppercase tracking-[0.16em] text-[#9E5B49] hover:text-[#0A0A0A] cursor-pointer"
          >
            Continue Exploring Gifts
          </button>
        </div>
      </div>
    </div>
  );
};
