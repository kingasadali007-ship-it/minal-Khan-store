import React, { useEffect, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BrandLogo } from './BrandLogo';
import { useStore } from '../context/StoreContext';

const INTRO_SESSION_KEY = 'mk_intro_seen_session';

const GOLD_PARTICLES = [
  { left: '16%', bottom: '20%', size: 4, delay: '0s', dur: '3.6s' },
  { left: '28%', bottom: '30%', size: 3, delay: '0.4s', dur: '3.2s' },
  { left: '42%', bottom: '18%', size: 5, delay: '0.2s', dur: '4.1s' },
  { left: '56%', bottom: '26%', size: 3, delay: '0.7s', dur: '3.5s' },
  { left: '68%', bottom: '22%', size: 4, delay: '0.1s', dur: '3.9s' },
  { left: '80%', bottom: '28%', size: 3, delay: '0.5s', dur: '3.4s' },
  { left: '34%', bottom: '42%', size: 2.5, delay: '0.9s', dur: '2.9s' },
  { left: '62%', bottom: '40%', size: 2.5, delay: '0.6s', dur: '3.1s' },
];

interface SplashScreenProps {
  onFinish: () => void;
  forcePreview?: boolean;
  overrideDuration?: number;
  overrideStyle?: 'royal-spin' | 'gold-emerge' | 'minimal-sheen';
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onFinish,
  forcePreview = false,
  overrideDuration,
  overrideStyle,
}) => {
  const { storeSettings, loading: storeLoading } = useStore();
  const anim = storeSettings.animationSettings;

  const introEnabled = forcePreview ? true : anim?.introEnabled !== false;
  const introStyle = overrideStyle ?? anim?.introStyle ?? 'royal-spin';
  const configuredDurationSec = Math.min(
    4.0,
    Math.max(2.0, Number(overrideDuration ?? anim?.introDuration ?? 2.6))
  );

  const [visible, setVisible] = useState(true);
  const finishedRef = useRef(false);

  const completeIntro = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setVisible(false);
    if (!forcePreview) {
      try {
        sessionStorage.setItem(INTRO_SESSION_KEY, '1');
      } catch {
        // ignore storage errors
      }
    }
    window.setTimeout(onFinish, 450);
  }, [forcePreview, onFinish]);

  useEffect(() => {
    if (!introEnabled) {
      onFinish();
      return;
    }

    if (!forcePreview) {
      try {
        if (sessionStorage.getItem(INTRO_SESSION_KEY) === '1') {
          onFinish();
          return;
        }
      } catch {
        // ignore storage errors
      }
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const totalMs = prefersReduced ? 650 : Math.round(configuredDurationSec * 1000);
    const hideTimer = window.setTimeout(completeIntro, totalMs);

    return () => {
      window.clearTimeout(hideTimer);
    };
  }, [introEnabled, forcePreview, configuredDurationSec, completeIntro, onFinish]);

  if (!introEnabled) return null;

  const crestAnimClass =
    introStyle === 'royal-spin'
      ? 'mk-intro-crest-spin'
      : introStyle === 'gold-emerge'
      ? 'mk-intro-crest-emerge'
      : '';

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[220] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-white via-[#FFF5F8] to-[#FCE4EC] select-none"
          role="dialog"
          aria-modal="true"
          aria-label="MINAL KHAN luxury opening intro"
        >
          {/* Soft Blush Spotlight Glow */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 44%, rgba(232, 93, 136, 0.16) 0%, rgba(252, 228, 236, 0.45) 32%, rgba(255, 255, 255, 0) 64%)',
            }}
          />

          {/* Subtle Rose-Pink Floating Sparkle Particles */}
          <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
            {GOLD_PARTICLES.map((p, idx) => (
              <span
                key={idx}
                className="mk-intro-dust"
                style={{
                  left: p.left,
                  bottom: p.bottom,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  animationDelay: p.delay,
                  animationDuration: p.dur,
                }}
              />
            ))}
          </div>

          {/* Center 3D Stage */}
          <div className="mk-intro-stage relative z-10 flex flex-col items-center gap-6 px-6">
            {/* 3D Orbiting Rose-Pink Halo + Existing Logo Crest */}
            <div className="relative flex items-center justify-center w-36 h-36 sm:w-44 sm:h-44">
              <div
                aria-hidden="true"
                className="mk-intro-ring-orbit absolute inset-0 rounded-full border border-[#E85D88]/35 bg-white/55 backdrop-blur-xs"
                style={{
                  boxShadow:
                    '0 0 40px rgba(232, 93, 136, 0.18), inset 0 0 24px rgba(252, 228, 236, 0.5)',
                }}
              >
                <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#E85D88] shadow-[0_0_12px_rgba(232,93,136,0.75)]" />
              </div>

              <div
                className={`${crestAnimClass} relative flex items-center justify-center`}
                style={{
                  filter: 'drop-shadow(0 12px 24px rgba(217, 74, 119, 0.2))',
                }}
              >
                <div className="scale-110 sm:scale-125">
                  <BrandLogo
                    variant="dark"
                    size="xl"
                    showWordmark={false}
                    enable3DOverride
                    shimmerOverride
                  />
                </div>
              </div>
            </div>

            {/* 3D Rose-Pink MINAL KHAN Lettering */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="text-center space-y-2.5"
            >
              <h2 className="mk-gold-3d-wrap font-display text-3xl sm:text-5xl font-bold tracking-[0.34em] pl-[0.34em]">
                <span aria-hidden="true" className="mk-gold-3d-depth">
                  MINAL KHAN
                </span>
                <span className="mk-gold-3d-face mk-gold-shimmer-text">MINAL KHAN</span>
              </h2>
              <p className="text-[10px] sm:text-xs uppercase tracking-[0.36em] text-[#4A4A4A] font-medium">
                Luxury Lifestyle & Bespoke Gifting
              </p>
            </motion.div>

            {/* Subtle Progress Hairline */}
            <div className="w-44 sm:w-52 h-[2px] bg-[#FCE4EC] overflow-hidden rounded-full mt-1">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: configuredDurationSec, ease: 'easeInOut' }}
                className="w-full h-full origin-left bg-gradient-to-r from-[#D94A77] via-[#F284A5] to-[#E85D88]"
              />
            </div>

            {storeLoading && !forcePreview && (
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#D94A77] animate-pulse">
                Loading collection...
              </p>
            )}
          </div>

          {/* Skip Intro Button */}
          <button
            type="button"
            onClick={completeIntro}
            className="absolute bottom-7 right-6 sm:bottom-8 sm:right-8 z-20 px-4 py-2 rounded-full border border-[#E85D88]/40 bg-white/85 hover:bg-[#FCE4EC] text-[#D94A77] text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] shadow-sm transition-colors cursor-pointer"
          >
            {forcePreview ? 'Close Preview' : 'Skip Intro'}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
