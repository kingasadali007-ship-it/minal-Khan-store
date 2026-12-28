import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { INITIAL_ANNOUNCEMENTS } from '../utils/seedData';

interface AnnouncementBarProps {
  onNavigate?: (view: string) => void;
}

export const AnnouncementBar: React.FC<AnnouncementBarProps> = ({ onNavigate }) => {
  const { storeSettings } = useStore();
  const [dismissed, setDismissed] = useState(false);

  const items =
    storeSettings.announcements && storeSettings.announcements.length > 0
      ? storeSettings.announcements.filter((a) => a.isActive)
      : INITIAL_ANNOUNCEMENTS.filter((a) => a.isActive);

  const [activeIndex, setActiveIndex] = useState(0);
  const animationsEnabled = storeSettings.animationSettings?.enabled !== false;

  useEffect(() => {
    if (items.length <= 1 || !animationsEnabled) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [items.length, animationsEnabled]);

  if (dismissed || items.length === 0) return null;

  const current = items[activeIndex % items.length];

  return (
    <div className="relative bg-[#0A0A0A] text-[#F5C7B8] border-b border-[#D89682]/25 px-8 py-2 text-[11px] sm:text-xs">
      <div className="max-w-7xl mx-auto flex items-center justify-center min-h-[20px]">
        <AnimatePresence mode="wait">
          <motion.button
            key={current.id}
            type="button"
            initial={animationsEnabled ? { opacity: 0, y: 6 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={animationsEnabled ? { opacity: 0, y: -6 } : undefined}
            transition={{ duration: 0.28 }}
            onClick={() => {
              if (current.link && onNavigate) {
                onNavigate(current.link);
              }
            }}
            className="inline-flex items-center gap-2 tracking-[0.08em] font-medium hover:text-[#D89682] transition-colors cursor-pointer text-center"
          >
            <span className="truncate max-w-[82vw]">{current.text}</span>
            {current.link && <ArrowRight className="w-3 h-3 text-[#D89682] shrink-0 hidden sm:inline" />}
          </motion.button>
        </AnimatePresence>
      </div>

      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#F5C7B8]/60 hover:text-[#D89682] transition-colors p-1 cursor-pointer"
        aria-label="Close announcement"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
