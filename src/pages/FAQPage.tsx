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
    <div className="bg-[#faf7f2] min-h-screen">
      <div className="bg-[#0A0A0A] text-[#faf7f2] border-b border-[#D89682]/25 py-14 sm:py-16">
        <div className="max-w-3xl mx-auto px-4 text-center space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#D89682]">
            Help Desk
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold">
            Frequently Asked Questions
          </h1>
          <p className="text-xs sm:text-sm text-[#faf7f2]/75">
            Orders, advance payments, WhatsApp tracking, and nationwide delivery across Pakistan.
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
            className="w-full pl-10 pr-4 py-3 bg-white border border-[#e6dcc8] rounded-xl text-xs sm:text-sm outline-none focus:border-[#D89682]"
          />
        </div>

        <div className="space-y-3">
          {filtered.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={faq.id}
                className="bg-white rounded-2xl border border-[#e6dcc8] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full p-5 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-[#faf7f2] transition-colors"
                >
                  <span className="font-display text-sm sm:text-base font-bold text-[#0A0A0A]">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#D89682] shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-2 text-xs sm:text-sm text-stone-600 leading-relaxed border-t border-[#f2ece0]">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="p-7 rounded-2xl bg-[#0A0A0A] border border-[#D89682]/30 text-[#faf7f2] flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="font-display text-lg font-bold">Still have a question?</h3>
            <p className="text-xs text-[#faf7f2]/70">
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
