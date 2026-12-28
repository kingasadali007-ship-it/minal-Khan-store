import React from 'react';
import { Sparkles, ShieldCheck, Gift, Truck, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { INITIAL_TRUST_ITEMS } from '../utils/seedData';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Sparkles,
  ShieldCheck,
  Gift,
  Truck,
  Phone,
};

export const TrustMarquee: React.FC = () => {
  const { storeSettings } = useStore();
  const items =
    storeSettings.trustItems && storeSettings.trustItems.length > 0
      ? storeSettings.trustItems.filter((i) => i.isActive)
      : INITIAL_TRUST_ITEMS;

  if (items.length === 0) return null;

  const loopItems = [...items, ...items];

  return (
    <div className="bg-[#141210] border-y border-[#D89682]/20 py-3.5 overflow-hidden select-none">
      <div className="animate-mk-marquee items-center gap-10 pr-10">
        {loopItems.map((item, idx) => {
          const IconComp = (item.icon && ICON_MAP[item.icon]) || Sparkles;
          return (
            <div key={`${item.id}-${idx}`} className="flex items-center gap-3 shrink-0">
              <IconComp className="w-4 h-4 text-[#D89682]" />
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold tracking-[0.08em] uppercase text-[#faf7f2]">
                  {item.title}
                </span>
                {item.subtitle && (
                  <>
                    <span className="text-[#D89682]/50">·</span>
                    <span className="text-[#faf7f2]/60 font-light">{item.subtitle}</span>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
