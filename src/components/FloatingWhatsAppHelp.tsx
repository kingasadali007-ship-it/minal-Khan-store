import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const FloatingWhatsAppHelp: React.FC = () => {
  const { storeSettings } = useStore();
  if (storeSettings.whatsappHelpEnabled === false) return null;

  const cleanNum = (storeSettings.whatsappNumber || '923001234567').replace(/[^0-9]/g, '');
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
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#0A0A0A] hover:bg-[#1e1b17] text-[#F5C7B8] border border-[#D89682]/60 shadow-2xl transition-transform duration-300 hover:-translate-y-0.5"
    >
      <span className="w-7 h-7 rounded-full bg-[#D89682] text-[#0A0A0A] flex items-center justify-center shrink-0">
        <MessageCircle className="w-4 h-4" />
      </span>
      <span className="text-xs font-semibold tracking-wide hidden sm:inline whitespace-nowrap">
        {storeSettings.whatsappHelpButtonText || 'WhatsApp Support'}
      </span>
    </a>
  );
};
