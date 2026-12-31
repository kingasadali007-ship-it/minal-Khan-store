import React, { useState } from 'react';
import {
  MessageCircle,
  ArrowUpRight,
  ShieldCheck,
  MapPin,
  Gift,
  Clock,
  Send,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useStore } from '../context/StoreContext';
import { BrandLogo } from '../components/BrandLogo';

const PageHero: React.FC<{ eyebrow: string; title: string; subtitle?: string }> = ({
  eyebrow,
  title,
  subtitle,
}) => (
  <div className="bg-[#FFF5F8] text-[#1F1F1F] border-b border-[#FCE4EC] py-14 sm:py-16">
    <div className="max-w-3xl mx-auto px-4 text-center space-y-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#D94A77]">
        {eyebrow}
      </p>
      <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#1F1F1F]">{title}</h1>
      <div className="mk-gold-rule w-20 mx-auto" />
      {subtitle && (
        <p className="text-xs sm:text-sm text-[#4A4A4A] leading-relaxed">{subtitle}</p>
      )}
    </div>
  </div>
);

export const AboutUsPage: React.FC = () => {
  const { storeSettings } = useStore();
  const policies = storeSettings.policies;

  return (
    <div className="bg-white min-h-screen">
      <PageHero
        eyebrow="Our Atelier"
        title="About MINAL KHAN"
        subtitle="Curated luxury gifting, keepsake presentation, and nationwide delivery across Pakistan."
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="bg-white rounded-2xl border border-[#FCE4EC] p-8 sm:p-10 space-y-6 text-sm text-stone-700 leading-relaxed shadow-xs">
          <div className="flex justify-center pb-2">
            <BrandLogo variant="dark" size="lg" showWordmark showTagline />
          </div>
          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[#1F1F1F]">Our Story</h2>
            <p className="whitespace-pre-line">{policies?.aboutStory}</p>
          </div>
          <div className="space-y-3 pt-4 border-t border-[#FFF0F5]">
            <h2 className="font-display text-xl font-bold text-[#1F1F1F]">Our Mission</h2>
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

  // Optional direct inquiry form saved to Firestore contact_messages
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [inquirySubject, setInquirySubject] = useState('Product Enquiry');
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sentOk, setSentOk] = useState(false);
  const [sendError, setSendError] = useState('');

  const cleanPhone = (storeSettings.whatsappNumber || '923001234567').replace(/[^0-9]/g, '');
  const composedMessage = `Hello MINAL KHAN! Topic: ${topic}.${note.trim() ? `\nDetails: ${note.trim()}` : ''}`;
  const waHref = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(composedMessage)}`;

  const handleSubmitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendError('');
    setSentOk(false);

    const name = senderName.trim();
    const email = senderEmail.trim().toLowerCase();
    const phone = senderPhone.trim();
    const subject = inquirySubject.trim() || 'Product Enquiry';
    const message = inquiryMessage.trim();

    if (!name || name.length > 120) {
      setSendError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
      setSendError('Please enter a valid email address.');
      return;
    }
    if (message.length < 3 || message.length > 2000) {
      setSendError('Please write a brief message (3–2000 characters).');
      return;
    }

    setSending(true);
    try {
      const payload: Record<string, unknown> = {
        name,
        email,
        subject: subject.slice(0, 120),
        message,
        status: 'New',
        createdAt: serverTimestamp(),
      };
      if (phone) payload.phone = phone.slice(0, 30);
      await addDoc(collection(db, 'contact_messages'), payload);
      setSentOk(true);
      setSenderName('');
      setSenderEmail('');
      setSenderPhone('');
      setInquiryMessage('');
    } catch {
      setSendError('Could not send your message right now. Please try WhatsApp above.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-[#FFF5F8] min-h-screen">
      <PageHero
        eyebrow="Customer Concierge"
        title="Speak With Our Concierge"
        subtitle="Reach us instantly on WhatsApp or send an enquiry directly to our team."
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-5 bg-gradient-to-br from-[#FFF5F8] to-[#FCE4EC] text-[#1F1F1F] rounded-2xl border border-[#F5B8CC] p-7 space-y-6">
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D94A77]">
                Official Support Line
              </p>
              <h2 className="font-display text-2xl font-bold text-[#1F1F1F]">Direct WhatsApp Care</h2>
              <p className="text-xs text-[#4A4A4A] leading-relaxed">
                Message us directly on WhatsApp for fast, personal help with orders, custom boxes, and gift ideas.
              </p>
            </div>

            <div className="space-y-3 text-xs text-[#4A4A4A]">
              <div className="flex items-start gap-2.5">
                <MessageCircle className="w-4 h-4 text-[#D94A77] shrink-0 mt-0.5" />
                <span>+{cleanPhone}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#D94A77] shrink-0 mt-0.5" />
                <span>Daily support · Fast dispatch confirmation</span>
              </div>
              {storeSettings.address && (
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#D94A77] shrink-0 mt-0.5" />
                  <span>{storeSettings.address}</span>
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-7 bg-white rounded-2xl border border-[#FCE4EC] p-7 space-y-5 shadow-xs">
            <h3 className="font-display text-lg font-bold text-[#1F1F1F]">
              Start a WhatsApp Message
            </h3>
            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">How can we help?</label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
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
                  className="w-full px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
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

        <form
          onSubmit={handleSubmitInquiry}
          className="bg-white rounded-2xl border border-[#FCE4EC] p-7 space-y-4 shadow-xs text-xs"
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#D94A77]">
              Direct Message
            </p>
            <h3 className="font-display text-lg font-bold text-[#1F1F1F]">
              Leave a Message for Our Team
            </h3>
          </div>

          {sentOk && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Thank you! Your message has been received by our concierge team.</span>
            </div>
          )}

          {sendError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">
              {sendError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                maxLength={120}
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Your name"
                className="w-full px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Email *</label>
              <input
                type="email"
                required
                maxLength={160}
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Phone (Optional)</label>
              <input
                type="tel"
                maxLength={30}
                value={senderPhone}
                onChange={(e) => setSenderPhone(e.target.value)}
                placeholder="03XX-XXXXXXX"
                className="w-full px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Subject *</label>
              <input
                type="text"
                required
                maxLength={120}
                value={inquirySubject}
                onChange={(e) => setInquirySubject(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">Message *</label>
            <textarea
              rows={4}
              required
              maxLength={2000}
              value={inquiryMessage}
              onChange={(e) => setInquiryMessage(e.target.value)}
              placeholder="Write your question, custom gift request, or advertising enquiry..."
              className="w-full px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
            />
          </div>

          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#E85D88] text-white border border-[#E85D88] text-xs font-bold uppercase tracking-[0.16em] hover:bg-[#D94A77] transition-colors cursor-pointer disabled:opacity-60"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>{sending ? 'Sending...' : 'Send Message'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export const PrivacyPolicyPage: React.FC = () => {
  const { storeSettings } = useStore();
  return (
    <div className="bg-[#FFF5F8] min-h-screen">
      <PageHero eyebrow="Policies" title="Privacy Policy" />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white rounded-2xl border border-[#FCE4EC] p-8 sm:p-10 space-y-5 text-sm text-stone-700 leading-relaxed whitespace-pre-line shadow-xs">
          <div className="flex items-center gap-2 text-[#D94A77] text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-[#E85D88]" />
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
    <div className="bg-[#FFF5F8] min-h-screen">
      <PageHero eyebrow="Policies" title="Terms & Delivery" />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="bg-white rounded-2xl border border-[#FCE4EC] p-8 sm:p-10 space-y-6 text-sm text-stone-700 leading-relaxed shadow-xs">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-[#1F1F1F] flex items-center gap-2">
              <Gift className="w-4 h-4 text-[#E85D88]" />
              Terms of Service
            </h2>
            <p className="whitespace-pre-line">{storeSettings.policies?.termsPolicy}</p>
          </div>
          <div className="space-y-2 pt-5 border-t border-[#FFF0F5]">
            <h2 className="font-display text-lg font-bold text-[#1F1F1F]">Shipping & Delivery</h2>
            <p className="whitespace-pre-line">{storeSettings.policies?.shippingPolicy}</p>
          </div>
          <div className="space-y-2 pt-5 border-t border-[#FFF0F5]">
            <h2 className="font-display text-lg font-bold text-[#1F1F1F]">Returns & Replacements</h2>
            <p className="whitespace-pre-line">{storeSettings.policies?.returnPolicy}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
