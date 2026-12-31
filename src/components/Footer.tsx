import React from 'react';
import { MessageCircle, ArrowUpRight, MapPin, ShieldCheck, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  setCurrentView: (view: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ setCurrentView }) => {
  const { storeSettings } = useStore();
  const cleanPhone = (storeSettings.whatsappNumber || '923001234567').replace(/[^0-9]/g, '');
  const waHref = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
    storeSettings.whatsappHelpMessage || 'Hello MINAL KHAN! I need assistance with my gift order.'
  )}`;

  return (
    <footer className="bg-[#FFF5F8] text-[#1F1F1F] border-t border-[#FCE4EC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setCurrentView('home')}
              className="cursor-pointer"
            >
              <BrandLogo variant="dark" size="md" showWordmark showTagline />
            </button>
            <p className="text-xs sm:text-[13px] text-[#4A4A4A] leading-relaxed max-w-xs">
              Luxury gifts, curated fragrances, timepieces, leather goods, and bespoke keepsake boxes delivered across Pakistan with care.
            </p>
            <div className="flex items-center gap-4 text-[11px] text-[#D94A77] font-medium pt-1">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Verified Orders
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5" />
                100+ Cities
              </span>
            </div>
          </div>

          {/* Explore */}
          <div className="space-y-4">
            <h4 className="font-display text-xs uppercase tracking-[0.22em] text-[#D94A77] font-bold">
              Collections
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-[13px] text-[#4A4A4A]">
              {[
                { label: 'Shop All Gifts', view: 'shop' },
                { label: 'Categories', view: 'categories' },
                { label: 'Occasions', view: 'occasions' },
                { label: 'Build Your Own Box', view: 'box-builder' },
                { label: 'Gifting Journal', view: 'blogs' },
              ].map((link) => (
                <li key={link.view}>
                  <button
                    type="button"
                    onClick={() => setCurrentView(link.view)}
                    className="hover:text-[#D94A77] transition-colors cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Information */}
          <div className="space-y-4">
            <h4 className="font-display text-xs uppercase tracking-[0.22em] text-[#D94A77] font-bold">
              Information
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-[13px] text-[#4A4A4A]">
              {[
                { label: 'About Us', view: 'about' },
                { label: 'Contact Us', view: 'contact' },
                { label: 'Shipping & Delivery', view: 'shipping' },
                { label: 'Return & Exchange Policy', view: 'terms' },
                { label: 'Privacy Policy', view: 'privacy' },
                { label: 'FAQs', view: 'faq' },
              ].map((link) => (
                <li key={link.label}>
                  <button
                    type="button"
                    onClick={() => setCurrentView(link.view)}
                    className="hover:text-[#D94A77] transition-colors cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
              <li>
                <a
                  href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                    'Hello MINAL KHAN! I would like to enquire about my order status.'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#D94A77] transition-colors inline-flex items-center gap-1"
                >
                  <span>Order Enquiry (WhatsApp)</span>
                  <ArrowUpRight className="w-3 h-3 opacity-70" />
                </a>
              </li>
            </ul>
          </div>

          {/* WhatsApp-Only Support & Socials */}
          <div className="space-y-4">
            <h4 className="font-display text-xs uppercase tracking-[0.22em] text-[#D94A77] font-bold">
              Customer Care
            </h4>
            <p className="text-xs text-[#4A4A4A] leading-relaxed">
              24/7 WhatsApp concierge for instant orders, luxury gift wrapping requests, and live tracking updates.
            </p>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-[0.14em] transition-colors shadow-sm"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chat on WhatsApp</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>

            <div className="flex items-center gap-2.5 pt-1 text-[11px] font-semibold">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-white border border-[#FCE4EC] hover:border-[#E85D88] text-[#1F1F1F] hover:text-[#D94A77] transition-colors"
              >
                WhatsApp
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-white border border-[#FCE4EC] hover:border-[#E85D88] text-[#1F1F1F] hover:text-[#D94A77] transition-colors"
              >
                Instagram
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-white border border-[#FCE4EC] hover:border-[#E85D88] text-[#1F1F1F] hover:text-[#D94A77] transition-colors"
              >
                Facebook
              </a>
            </div>

            {storeSettings.address && (
              <p className="flex items-start gap-2 text-[11px] text-[#4A4A4A] pt-1">
                <MapPin className="w-3.5 h-3.5 text-[#D94A77] shrink-0 mt-0.5" />
                <span>{storeSettings.address}</span>
              </p>
            )}
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#FCE4EC] flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#5C5454]">
          <p>© {new Date().getFullYear()} MINAL KHAN. All rights reserved.</p>
          <p>Cash on Delivery & Online Transfer · Pakistan Nationwide Delivery · 24/7 WhatsApp Support</p>
        </div>
      </div>
    </footer>
  );
};
