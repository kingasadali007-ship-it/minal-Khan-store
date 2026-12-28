import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, ArrowRight, Pause, Play } from 'lucide-react';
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
      className="relative w-full overflow-hidden bg-[#0A0A0A] min-h-[540px] sm:min-h-[620px] lg:min-h-[700px] flex items-center select-none border-b border-[#D89682]/20"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Featured luxury campaign slideshow"
    >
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
            shimmerVariant="dark"
            containerClassName="relative w-full h-full bg-[#0A0A0A]"
            className={`w-full h-full object-cover object-center transform-gpu ${
              animationsEnabled && transitionStyle === 'kenburns' ? 'animate-kenburns' : ''
            }`}
          />
          {/* Deep Luxury Obsidian Scrim for crisp WCAG contrast */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A]/96 via-[#0A0A0A]/72 to-[#0A0A0A]/18 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-transparent to-[#0A0A0A]/45 pointer-events-none" />
        </motion.div>
      </AnimatePresence>

      {/* Subtle Architectural Gold Hairline Frame (Desktop) */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute inset-6 border border-[#D89682]/15"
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
            className="max-w-2xl space-y-6 will-change-[transform,opacity]"
          >
            {activeBanner.badge && (
              <div className="flex items-center gap-3 text-[#D89682] text-[11px] font-semibold uppercase tracking-[0.28em]">
                <span className="w-10 h-px bg-[#D89682] animate-gold-line" />
                <span>{activeBanner.badge}</span>
              </div>
            )}

            <h1 className="font-display text-3xl sm:text-5xl lg:text-[62px] font-semibold tracking-[0.01em] text-[#faf7f2] leading-[1.08] drop-shadow-[0_6px_22px_rgba(0,0,0,0.65)]">
              {activeBanner.title}
            </h1>

            <p className="text-sm sm:text-base lg:text-lg text-[#e8dfd0]/80 font-light leading-relaxed max-w-xl">
              {activeBanner.subtitle}
            </p>

            <div className="pt-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <button
                type="button"
                onClick={() => handleCtaClick(activeBanner.ctaLink)}
                className={`${
                  anim?.goldShimmer !== false ? 'btn-gold-shimmer' : 'bg-[#D89682] text-[#0A0A0A]'
                } px-9 py-3.5 text-[12px] font-bold tracking-[0.2em] uppercase inline-flex items-center justify-center gap-2.5 shadow-2xl transform-gpu transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer whitespace-nowrap touch-manipulation`}
              >
                <span>{activeBanner.ctaText || 'Explore Collection'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('box-builder')}
                className="px-8 py-3.5 bg-transparent hover:bg-[#faf7f2]/10 text-[#faf7f2] font-semibold text-[12px] tracking-[0.18em] uppercase border border-[#faf7f2]/35 hover:border-[#D89682] transform-gpu transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap touch-manipulation"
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
            className="hidden md:flex absolute left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-[#0A0A0A]/55 hover:bg-[#D89682] text-[#faf7f2] hover:text-[#0A0A0A] border border-[#D89682]/30 items-center justify-center backdrop-blur-xs transform-gpu transition-[background-color,color,transform] duration-150 active:scale-95 cursor-pointer touch-manipulation"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={nextSlide}
            className="hidden md:flex absolute right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-[#0A0A0A]/55 hover:bg-[#D89682] text-[#faf7f2] hover:text-[#0A0A0A] border border-[#D89682]/30 items-center justify-center backdrop-blur-xs transform-gpu transition-[background-color,color,transform] duration-150 active:scale-95 cursor-pointer touch-manipulation"
            aria-label="Next slide"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <div className="absolute bottom-7 left-4 sm:left-8 right-4 sm:right-8 max-w-7xl mx-auto z-20 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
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
                    className={`relative h-[2px] overflow-hidden transition-all duration-300 cursor-pointer ${
                      isActive ? 'w-14 bg-white/25' : 'w-6 bg-white/25 hover:bg-white/55'
                    }`}
                  >
                    {isActive && (
                      <span
                        key={`${b.id}-${isPaused ? 'p' : 'r'}-${currentIndex}`}
                        className={`block h-full w-full bg-[#D89682] ${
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
              <span className="ml-2 text-[11px] font-medium tracking-[0.22em] text-[#e8dfd0]/70 tabular-nums">
                0{currentIndex + 1} / 0{activeBanners.length}
              </span>
            </div>

            {autoSlideEnabled && (
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                className="p-2 rounded-full bg-[#0A0A0A]/60 border border-[#D89682]/30 text-[#faf7f2]/80 hover:text-[#D89682] transition-colors cursor-pointer"
                aria-label={isPaused ? 'Resume slideshow' : 'Pause slideshow'}
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
};
