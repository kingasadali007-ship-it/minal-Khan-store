import React, { useState } from 'react';
import { MessageCircle, ArrowUpRight, ShieldCheck, MapPin, Gift, Clock } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandLogo } from '../components/BrandLogo';

const PageHero: React.FC<{ eyebrow: string; title: string; subtitle?: string }> = ({
  eyebrow,
  title,
  subtitle,
}) => (
  <div className="bg-[#0A0A0A] text-[#faf7f2] border-b border-[#D89682]/25 py-14 sm:py-16">
    <div className="max-w-3xl mx-auto px-4 text-center space-y-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#D89682]">
        {eyebrow}
      </p>
      <h1 className="font-display text-3xl sm:text-5xl font-bold">{title}</h1>
      {subtitle && (
        <p className="text-xs sm:text-sm text-[#faf7f2]/75 leading-relaxed">{subtitle}</p>
      )}
    </div>
  </div>
);

export const AboutUsPage: React.FC = () => {
  const { storeSettings } = useStore();
  const policies = storeSettings.policies;

  return (
    <div className="bg-[#faf7f2] min-h-screen">
      <PageHero
        eyebrow="Our Atelier"
        title="About MINAL KHAN"
        subtitle="Curated luxury gifting, keepsake presentation, and nationwide delivery across Pakistan."
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="bg-white rounded-2xl border border-[#e6dcc8] p-8 sm:p-10 space-y-6 text-sm text-stone-700 leading-relaxed shadow-xs">
          <div className="flex justify-center pb-2">
            <BrandLogo variant="dark" size="lg" showWordmark showTagline />
          </div>
          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[#0A0A0A]">Our Story</h2>
            <p className="whitespace-pre-line">{policies?.aboutStory}</p>
          </div>
          <div className="space-y-3 pt-4 border-t border-[#f2ece0]">
            <h2 className="font-display text-xl font-bold text-[#0A0A0A]">Our Mission</h2>
            <p className="whitespace-pre-line">{policies?.aboutMission}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { storeSettings } = useStore();
  const [topic, setTopic] = useState('Product Enquiry');
  const [note, setNote] = useState('');

  const cleanPhone = (storeSettings.whatsappNumber || '923001234567').replace(/[^0-9]/g, '');
  const composedMessage = `Hello MINAL KHAN! Topic: ${topic}.${note.trim() ? `\nDetails: ${note.trim()}` : ''}`;
  const waHref = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(composedMessage)}`;

  return (
    <div className="bg-[#faf7f2] min-h-screen">
      <PageHero
        eyebrow="WhatsApp-Only Customer Support"
        title="Speak With Our Concierge"
        subtitle="All customer enquiries, custom gift requests, and order status updates are handled exclusively through WhatsApp."
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-5 bg-[#0A0A0A] text-[#faf7f2] rounded-2xl border border-[#D89682]/30 p-7 space-y-6">
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D89682]">
              Official Support Line
            </p>
            <h2 className="font-display text-2xl font-bold">Direct WhatsApp Care</h2>
            <p className="text-xs text-[#faf7f2]/70 leading-relaxed">
              We do not use email forms or ticket queues — message us directly on WhatsApp for fast, personal help.
            </p>
          </div>

          <div className="space-y-3 text-xs text-[#faf7f2]/80">
            <div className="flex items-start gap-2.5">
              <MessageCircle className="w-4 h-4 text-[#D89682] shrink-0 mt-0.5" />
              <span>+{cleanPhone}</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-[#D89682] shrink-0 mt-0.5" />
              <span>Daily support · Fast dispatch confirmation</span>
            </div>
            {storeSettings.address && (
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#D89682] shrink-0 mt-0.5" />
                <span>{storeSettings.address}</span>
              </div>
            )}
          </div>
        </div>

        <div className="md:col-span-7 bg-white rounded-2xl border border-[#e6dcc8] p-7 space-y-5 shadow-xs">
          <h3 className="font-display text-lg font-bold text-[#0A0A0A]">
            Start a WhatsApp Message
          </h3>
          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">How can we help?</label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#faf7f2] border border-[#e6dcc8] outline-none focus:border-[#D89682]"
              >
                <option>Product Enquiry</option>
                <option>Custom Gift Box Request</option>
                <option>Order Status / Tracking</option>
                <option>Corporate & Bulk Gifting</option>
                <option>Payment Verification</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">Message (Optional)</label>
              <textarea
                rows={4}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Share your gift idea, occasion date, or MK order reference..."
                className="w-full px-3 py-2.5 rounded-lg bg-[#faf7f2] border border-[#e6dcc8] outline-none focus:border-[#D89682]"
              />
            </div>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold-shimmer w-full py-3.5 rounded-lg text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Open WhatsApp Chat</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export const PrivacyPolicyPage: React.FC = () => {
  const { storeSettings } = useStore();
  return (
    <div className="bg-[#faf7f2] min-h-screen">
      <PageHero eyebrow="Policies" title="Privacy Policy" />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white rounded-2xl border border-[#e6dcc8] p-8 sm:p-10 space-y-5 text-sm text-stone-700 leading-relaxed whitespace-pre-line shadow-xs">
          <div className="flex items-center gap-2 text-[#9E5B49] text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-[#D89682]" />
            <span>Your Privacy Matters</span>
          </div>
          <p>{storeSettings.policies?.privacyPolicy}</p>
        </div>
      </div>
    </div>
  );
};

export const TermsDeliveryPage: React.FC = () => {
  const { storeSettings } = useStore();
  return (
    <div className="bg-[#faf7f2] min-h-screen">
      <PageHero eyebrow="Policies" title="Terms & Delivery" />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="bg-white rounded-2xl border border-[#e6dcc8] p-8 sm:p-10 space-y-6 text-sm text-stone-700 leading-relaxed shadow-xs">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-[#0A0A0A] flex items-center gap-2">
              <Gift className="w-4 h-4 text-[#D89682]" />
              Terms of Service
            </h2>
            <p className="whitespace-pre-line">{storeSettings.policies?.termsPolicy}</p>
          </div>
          <div className="space-y-2 pt-5 border-t border-[#f2ece0]">
            <h2 className="font-display text-lg font-bold text-[#0A0A0A]">Shipping & Delivery</h2>
            <p className="whitespace-pre-line">{storeSettings.policies?.shippingPolicy}</p>
          </div>
          <div className="space-y-2 pt-5 border-t border-[#f2ece0]">
            <h2 className="font-display text-lg font-bold text-[#0A0A0A]">Returns & Replacements</h2>
            <p className="whitespace-pre-line">{storeSettings.policies?.returnPolicy}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
