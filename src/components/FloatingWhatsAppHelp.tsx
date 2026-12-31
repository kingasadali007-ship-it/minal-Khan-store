import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const FloatingWhatsAppHelp: React.FC = () => {
  const { storeSettings } = useStore();
  if (storeSettings.whatsappHelpEnabled === false) return null;

  const cleanNum = (storeSettings.whatsappNumber || '923001234567')
    .replace(/\D/g, '')
    .replace(/^0/, '92');
  const text = encodeURIComponent(
    storeSettings.whatsappHelpMessage ||
      'Hello MINAL KHAN! I need assistance with gifts and order tracking.'
  );

  return (
    <a
      href={`https://wa.me/${cleanNum}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp customer support"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-full bg-white hover:bg-[#FFF5F8] text-[#1F1F1F] border border-emerald-500/40 shadow-xl transition-transform duration-200 hover:-translate-y-0.5"
    >
      <span className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md">
        <MessageCircle className="w-4 h-4" />
      </span>
      <span className="text-xs font-semibold tracking-wide hidden sm:inline whitespace-nowrap pr-1">
        {storeSettings.whatsappHelpButtonText || 'Chat on WhatsApp'}
      </span>
    </a>
  );
};
