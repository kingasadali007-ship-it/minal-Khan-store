import React from 'react';
import { ArrowRight, Gift } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SectionReveal } from '../components/MotionPrimitives';
import { BannerLogoMark } from '../components/BannerLogoMark';
import { SmartImage } from '../components/SmartImage';

interface OccasionsPageProps {
  onSelectOccasion: (occasionName: string) => void;
}

export const OccasionsPage: React.FC<OccasionsPageProps> = ({ onSelectOccasion }) => {
  const { occasions, products, storeSettings } = useStore();
  const animEnabled = storeSettings.animationSettings?.enabled !== false;

  return (
    <div className="bg-[#faf7f2] min-h-screen">
      <div className="relative bg-glossy-obsidian text-[#faf7f2] border-b border-[#D89682]/25 py-14 sm:py-16 overflow-hidden">
        <BannerLogoMark sizeOverride="sm" />
        <div className="relative z-10 max-w-3xl mx-auto px-4 text-center space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#D89682]">
            Milestones & Celebrations
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold">Gifts by Occasion</h1>
          <p className="text-xs sm:text-sm text-[#faf7f2]/70 leading-relaxed">
            Curated gifts for weddings, anniversaries, birthdays, Eid, graduations, and corporate appreciation across Pakistan.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {occasions.filter((o) => o.isActive !== false).map((occ, idx) => {
            const count = products.filter(
              (p) => p.isActive !== false && p.occasion?.toLowerCase() === occ.name.toLowerCase()
            ).length;

            return (
              <SectionReveal key={occ.id || occ.slug} enabled={animEnabled} delay={Math.min(idx * 0.04, 0.25)}>
                <button
                  type="button"
                  onClick={() => onSelectOccasion(occ.name)}
                  className="group w-full h-full bg-white rounded-2xl border border-[#e6dcc8] hover:border-[#D89682] overflow-hidden text-left shadow-xs hover:shadow-xl transform-gpu transition-[border-color,box-shadow,transform] duration-150 active:scale-[0.985] touch-manipulation flex flex-col cursor-pointer"
                >
                  <div className="relative aspect-[16/10] w-full bg-[#141110] overflow-hidden">
                    {occ.imageUrl ? (
                      <SmartImage
                        src={occ.imageUrl}
                        alt={occ.name}
                        priority={idx < 3}
                        shimmerVariant="dark"
                        className="w-full h-full object-cover transform-gpu transition-transform duration-300 ease-out group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#D89682]">
                        <Gift className="w-10 h-10" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/90 via-transparent to-transparent pointer-events-none" />
                    <BannerLogoMark compact positionOverride="top-left" />
                    <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between">
                      <div>
                        {occ.badge && (
                          <span className="text-[10px] uppercase tracking-[0.18em] text-[#D89682] font-semibold block">
                            {occ.badge}
                          </span>
                        )}
                        <h2 className="font-display text-xl font-bold text-[#faf7f2]">{occ.name}</h2>
                      </div>
                      <span className="text-[11px] font-semibold text-[#F5C7B8] tabular-nums">
                        {count} {count === 1 ? 'Item' : 'Items'}
                      </span>
                    </div>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <p className="text-xs text-stone-600 leading-relaxed line-clamp-2">
                      {occ.description || 'Thoughtful keepsakes paired for memorable moments.'}
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#0A0A0A] group-hover:text-[#9E5B49] transition-colors">
                      <span>Browse Gifts</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#D89682] group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </button>
              </SectionReveal>
            );
          })}
        </div>
      </div>
    </div>
  );
};
