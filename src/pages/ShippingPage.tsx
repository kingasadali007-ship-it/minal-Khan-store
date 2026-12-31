import React from 'react';
import { Truck, Clock, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface ShippingPageProps {
  setCurrentView: (view: string) => void;
}

export const ShippingPage: React.FC<ShippingPageProps> = ({ setCurrentView }) => {
  const { storeSettings } = useStore();

  return (
    <div className="bg-white min-h-screen">
      <div className="bg-[#FFF5F8] text-[#1F1F1F] border-b border-[#FCE4EC] py-14 sm:py-16">
        <div className="max-w-3xl mx-auto px-4 text-center space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#D94A77]">
            Nationwide Logistics
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#1F1F1F]">Shipping & Delivery</h1>
          <div className="mk-gold-rule w-20 mx-auto" />
          <p className="text-xs sm:text-sm text-[#4A4A4A]">
            Protective packaging and tracked dispatch to 100+ cities across Pakistan.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-[#FCE4EC] p-6 text-center space-y-2">
            <Truck className="w-6 h-6 text-[#E85D88] mx-auto" />
            <h3 className="font-display text-sm font-bold text-[#1F1F1F]">Delivery Fee</h3>
            <p className="text-xs text-stone-600 tabular-nums">
              Rs. {storeSettings.deliveryCharges.toLocaleString()} flat · FREE over Rs.{' '}
              {storeSettings.freeDeliveryThreshold.toLocaleString()}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-[#FCE4EC] p-6 text-center space-y-2">
            <Clock className="w-6 h-6 text-[#E85D88] mx-auto" />
            <h3 className="font-display text-sm font-bold text-[#1F1F1F]">Transit Window</h3>
            <p className="text-xs text-stone-600">
              {storeSettings.estimatedDeliveryDays || '1–3 business days nationwide'}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-[#FCE4EC] p-6 text-center space-y-2">
            <ShieldCheck className="w-6 h-6 text-[#E85D88] mx-auto" />
            <h3 className="font-display text-sm font-bold text-[#1F1F1F]">Gift Discretion</h3>
            <p className="text-xs text-stone-600">No pricing invoices inside surprise gift parcels.</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#FCE4EC] p-8 space-y-6 text-sm text-stone-700 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-display text-lg font-bold text-[#1F1F1F]">Shipping Policy</h2>
            <p className="whitespace-pre-line">{storeSettings.policies?.shippingPolicy}</p>
          </section>
          <section className="space-y-2 pt-5 border-t border-[#FFF0F5]">
            <h2 className="font-display text-lg font-bold text-[#1F1F1F]">Returns & Replacements</h2>
            <p className="whitespace-pre-line">{storeSettings.policies?.returnPolicy}</p>
          </section>
        </div>

        <div className="text-center">
          <button
            type="button"
            onClick={() => setCurrentView('shop')}
            className="btn-gold-shimmer px-8 py-3.5 rounded-lg text-xs font-bold uppercase tracking-[0.14em] cursor-pointer"
          >
            Explore Gifts
          </button>
        </div>
      </div>
    </div>
  );
};
