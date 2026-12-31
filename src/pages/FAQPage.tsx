import React, { useState } from 'react';
import { ChevronDown, Search, MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface FAQPageProps {
  setCurrentView: (view: string) => void;
}

export const FAQPage: React.FC<FAQPageProps> = () => {
  const { faqs, storeSettings } = useStore();
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [query, setQuery] = useState('');

  const filtered = faqs.filter(
    (f) =>
      f.question.toLowerCase().includes(query.toLowerCase()) ||
      f.answer.toLowerCase().includes(query.toLowerCase())
  );

  const cleanPhone = (storeSettings.whatsappNumber || '923001234567').replace(/[^0-9]/g, '');

  return (
    <div className="bg-white min-h-screen">
      <div className="bg-[#FFF5F8] text-[#1F1F1F] border-b border-[#FCE4EC] py-14 sm:py-16">
        <div className="max-w-3xl mx-auto px-4 text-center space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#D94A77]">
            Help Desk
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#1F1F1F]">
            Frequently Asked Questions
          </h1>
          <div className="mk-gold-rule w-20 mx-auto" />
          <p className="text-xs sm:text-sm text-[#4A4A4A]">
            Orders, Cash on Delivery, WhatsApp tracking, and nationwide delivery across Pakistan.
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search questions..."
            className="w-full pl-10 pr-4 py-3 bg-white border border-[#FCE4EC] rounded-xl text-xs sm:text-sm outline-none focus:border-[#E85D88]"
          />
        </div>

        <div className="space-y-3">
          {filtered.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={faq.id}
                className="bg-white rounded-2xl border border-[#FCE4EC] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full p-5 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-[#FFF5F8] transition-colors"
                >
                  <span className="font-display text-sm sm:text-base font-bold text-[#1F1F1F]">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#E85D88] shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-2 text-xs sm:text-sm text-stone-600 leading-relaxed border-t border-[#FFF0F5]">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="p-7 rounded-2xl bg-[#FFF5F8] border border-[#FCE4EC] text-[#1F1F1F] flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="font-display text-lg font-bold text-[#1F1F1F]">Still have a question?</h3>
            <p className="text-xs text-[#4A4A4A]">
              Reach our gifting team directly on WhatsApp.
            </p>
          </div>
          <a
            href={`https://wa.me/${cleanPhone}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-gold-shimmer px-6 py-3 rounded-lg text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 shrink-0"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Chat on WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
};
