import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, ArrowRight, Pause, Play, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { INITIAL_HERO_BANNERS } from '../utils/seedData';
import { HeroBanner } from '../types';
import { BannerLogoMark } from './BannerLogoMark';
import { SmartImage } from './SmartImage';

interface HeroSliderProps {
  onNavigate: (view: string) => void;
}

export const HeroSlider: React.FC<HeroSliderProps> = ({ onNavigate }) => {
  const { storeSettings } = useStore();
  const anim = storeSettings.animationSettings;
  const animationsEnabled = anim?.enabled !== false;
  const autoSlideEnabled = animationsEnabled && anim?.heroAutoSlide !== false;
  const slideDurationSec = Math.max(
    3,
    Number(anim?.heroSlideDuration ?? storeSettings.heroAutoSlideDuration ?? 6)
  );
  const slideDurationMs = slideDurationSec * 1000;
  const transitionStyle = anim?.heroTransition || 'kenburns';

  const banners: HeroBanner[] =
    storeSettings.heroBanners && storeSettings.heroBanners.length > 0
      ? storeSettings.heroBanners.filter((b) => b.isActive)
      : INITIAL_HERO_BANNERS.filter((b) => b.isActive);

  const activeBanners = banners.length > 0 ? banners : INITIAL_HERO_BANNERS;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);

  const nextSlide = useCallback(() => {
    setDirection(1);
    setCurrentIndex((prev) => (prev + 1) % activeBanners.length);
  }, [activeBanners.length]);

  const prevSlide = useCallback(() => {
    setDirection(-1);
    setCurrentIndex((prev) => (prev - 1 + activeBanners.length) % activeBanners.length);
  }, [activeBanners.length]);

  useEffect(() => {
    if (activeBanners.length <= 1 || !autoSlideEnabled || isPaused) return;
    const timer = window.setInterval(nextSlide, slideDurationMs);
    return () => window.clearInterval(timer);
  }, [activeBanners.length, autoSlideEnabled, isPaused, nextSlide, slideDurationMs]);

  const activeBanner = activeBanners[currentIndex % activeBanners.length];

  const handleCtaClick = (link: string) => {
    const cleanPath = link.replace(/^\//, '') || 'shop';
    onNavigate(cleanPath);
  };

  return (
    <section
      id="hero-banner-slider"
      className="relative w-full overflow-hidden bg-[#FFF5F8] min-h-[560px] sm:min-h-[640px] lg:min-h-[720px] flex flex-col select-none border-b border-[#FCE4EC]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Featured luxury campaign slideshow"
    >
      {/* Top Celebration Ribbon on the Hero Banner */}
      <div className="relative z-40 w-full bg-gradient-to-r from-[#D94A77] via-[#E85D88] to-[#D94A77] text-white border-b border-white/25 shadow-[0_6px_22px_rgba(217,74,119,0.28)] px-4 py-2.5 sm:py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2.5 sm:gap-4">
          <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FCE4EC] shrink-0" aria-hidden="true" />
          <span className="font-display text-xs sm:text-sm lg:text-base font-bold uppercase tracking-[0.26em] sm:tracking-[0.34em] text-white drop-shadow-[0_1px_2px_rgba(120,20,55,0.25)] whitespace-nowrap">
            Happy New Year 2027
          </span>
          <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FCE4EC] shrink-0" aria-hidden="true" />
        </div>
      </div>

      {/* Main Hero Canvas */}
      <div className="relative flex-1 w-full flex items-center">
        {/* Animated Full-Bleed Campaign Imagery */}
        <AnimatePresence mode="sync" custom={direction}>
          <motion.div
            key={activeBanner.id}
            custom={direction}
            initial={
              !animationsEnabled
                ? false
                : transitionStyle === 'slide'
                ? { opacity: 0.35, x: direction > 0 ? '6%' : '-6%' }
                : { opacity: 0 }
            }
            animate={{ opacity: 1, x: 0 }}
            exit={
              !animationsEnabled
                ? { opacity: 0 }
                : transitionStyle === 'slide'
                ? { opacity: 0, x: direction > 0 ? '-6%' : '6%' }
                : { opacity: 0 }
            }
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 will-change-[transform,opacity]"
          >
            <SmartImage
              src={activeBanner.imageUrl || '/images/hero-luxury-atelier.jpg'}
              alt={activeBanner.title}
              priority
              shimmerVariant="light"
              containerClassName="relative w-full h-full bg-[#FFF5F8]"
              className={`w-full h-full object-cover object-center transform-gpu ${
                animationsEnabled && transitionStyle === 'kenburns' ? 'animate-kenburns' : ''
              }`}
            />
            {/* Luminous White & Soft Blush Scrim for Luxury Daylight Aesthetic */}
            <div className="absolute inset-0 bg-gradient-to-r from-white/92 via-[#FFF5F8]/72 to-[#FFF5F8]/14 pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-[#FFF5F8]/30 pointer-events-none" />
          </motion.div>
        </AnimatePresence>

        {/* Subtle Architectural Rose-Pink Hairline Frame (Desktop) */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute inset-6 border border-[#E85D88]/20 rounded-2xl"
        />

        {/* Official Inline SVG MinalKhanLogo Glass Pill on Every Hero Banner */}
        <BannerLogoMark sizeOverride="md" positionOverride="top-left" />

        {/* Slide Content with Staggered 3D Perspective Editorial Text Reveal */}
        <div
          className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-10 py-16 sm:py-24"
          style={{ perspective: '900px' }}
        >
        <AnimatePresence initial={false}>
          <motion.div
            key={`content-${activeBanner.id}`}
            initial={animationsEnabled ? { opacity: 0, y: 14 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={animationsEnabled ? { opacity: 0, y: -8 } : undefined}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-2xl space-y-5 sm:space-y-6 bg-white/88 backdrop-blur-md border border-[#FCE4EC] rounded-3xl p-6 sm:p-9 lg:p-10 shadow-[0_20px_50px_-24px_rgba(217,74,119,0.24)] will-change-[transform,opacity]"
          >
            {activeBanner.badge && (
              <div className="flex items-center gap-3 text-[#D94A77] text-[11px] font-semibold uppercase tracking-[0.26em]">
                <span className="w-10 h-px bg-[#E85D88] animate-gold-line" />
                <span>{activeBanner.badge}</span>
              </div>
            )}

            <h1 className="font-display text-3xl sm:text-5xl lg:text-[56px] font-semibold tracking-[0.01em] text-[#1F1F1F] leading-[1.09]">
              {activeBanner.title}
            </h1>

            <p className="text-sm sm:text-base lg:text-lg text-[#4A4A4A] font-normal leading-relaxed max-w-xl">
              {activeBanner.subtitle}
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 sm:gap-4">
              <button
                type="button"
                onClick={() => handleCtaClick(activeBanner.ctaLink)}
                className={`${
                  anim?.goldShimmer !== false
                    ? 'btn-gold-shimmer'
                    : 'bg-[#E85D88] hover:bg-[#D94A77] text-white'
                } rounded-full px-8 sm:px-9 py-3.5 text-[12px] font-bold tracking-[0.18em] uppercase inline-flex items-center justify-center gap-2.5 shadow-lg shadow-[#E85D88]/25 transform-gpu transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer whitespace-nowrap touch-manipulation`}
              >
                <span>{activeBanner.ctaText || 'Explore Collection'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('box-builder')}
                className="rounded-full px-8 py-3.5 bg-white hover:bg-[#FCE4EC] text-[#1F1F1F] font-semibold text-[12px] tracking-[0.16em] uppercase border border-[#E85D88]/45 hover:border-[#D94A77] transform-gpu transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap touch-manipulation"
              >
                <span>Build Your Box</span>
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Minimalist Slide Controls & Synchronized Gold Progress */}
      {activeBanners.length > 1 && (
        <>
          <button
            type="button"
            onClick={prevSlide}
            className="hidden md:flex absolute left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/90 hover:bg-[#E85D88] text-[#1F1F1F] hover:text-white border border-[#FCE4EC] shadow-md items-center justify-center backdrop-blur-xs transform-gpu transition-[background-color,color,transform] duration-150 active:scale-95 cursor-pointer touch-manipulation"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={nextSlide}
            className="hidden md:flex absolute right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/90 hover:bg-[#E85D88] text-[#1F1F1F] hover:text-white border border-[#FCE4EC] shadow-md items-center justify-center backdrop-blur-xs transform-gpu transition-[background-color,color,transform] duration-150 active:scale-95 cursor-pointer touch-manipulation"
            aria-label="Next slide"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <div className="absolute bottom-7 left-4 sm:left-8 right-4 sm:right-8 max-w-7xl mx-auto z-20 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 bg-white/85 backdrop-blur-sm border border-[#FCE4EC] rounded-full px-3.5 py-2 shadow-sm">
              {activeBanners.map((b, idx) => {
                const isActive = idx === currentIndex;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setDirection(idx > currentIndex ? 1 : -1);
                      setCurrentIndex(idx);
                    }}
                    aria-label={`Go to slide ${idx + 1}`}
                    className={`relative h-[3px] rounded-full overflow-hidden transition-all duration-300 cursor-pointer ${
                      isActive ? 'w-12 bg-[#E85D88]/25' : 'w-5 bg-[#E85D88]/25 hover:bg-[#E85D88]/55'
                    }`}
                  >
                    {isActive && (
                      <span
                        key={`${b.id}-${isPaused ? 'p' : 'r'}-${currentIndex}`}
                        className={`block h-full w-full bg-[#E85D88] ${
                          autoSlideEnabled && !isPaused ? 'animate-mk-progress' : ''
                        }`}
                        style={
                          autoSlideEnabled && !isPaused
                            ? { animationDuration: `${slideDurationSec}s` }
                            : undefined
                        }
                      />
                    )}
                  </button>
                );
              })}
              <span className="ml-1 text-[11px] font-semibold tracking-[0.18em] text-[#4A4A4A] tabular-nums">
                0{currentIndex + 1} / 0{activeBanners.length}
              </span>
            </div>

            {autoSlideEnabled && (
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                className="p-2.5 rounded-full bg-white/90 border border-[#FCE4EC] text-[#4A4A4A] hover:text-[#D94A77] hover:border-[#E85D88] shadow-sm transition-colors cursor-pointer"
                aria-label={isPaused ? 'Resume slideshow' : 'Pause slideshow'}
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>
        </>
      )}
      </div>
    </section>
  );
};
