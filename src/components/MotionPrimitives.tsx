import React from 'react';
import { motion } from 'motion/react';

interface SectionRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  enabled?: boolean;
  yOffset?: number;
}

/**
 * Lightweight GPU-composited scroll reveal wrapper.
 * Automatically honors reduced-motion preferences and admin animation toggle.
 */
export const SectionReveal: React.FC<SectionRevealProps> = ({
  children,
  className = '',
  delay = 0,
  enabled = true,
  yOffset = 14,
}) => {
  if (!enabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.28, delay: Math.min(delay, 0.12), ease: [0.22, 1, 0.36, 1] }}
      className={`will-change-[transform,opacity] ${className}`}
    >
      {children}
    </motion.div>
  );
};

interface PageTransitionProps {
  viewKey: string;
  children: React.ReactNode;
  enabled?: boolean;
}

export const PageTransition: React.FC<PageTransitionProps> = ({
  viewKey,
  children,
  enabled = true,
}) => {
  if (!enabled) {
    return <>{children}</>;
  }

  return (
    <motion.div
      key={viewKey}
      initial={{ opacity: 0.92, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
      className="will-change-[transform,opacity]"
    >
      {children}
    </motion.div>
  );
};

export const ProductSkeletonCard: React.FC<{ variant?: 'dark' | 'light' }> = ({ variant = 'light' }) => {
  const isDark = variant === 'dark';
  const shimmer = isDark ? 'mk-skeleton-dark' : 'mk-skeleton';
  return (
    <div
      className={`border rounded-2xl overflow-hidden flex flex-col ${
        isDark ? 'bg-[#121010] border-[#D89682]/15' : 'bg-white border-[#FCE4EC]'
      }`}
    >
      <div className={`aspect-[4/5] w-full ${shimmer}`} />
      <div className="p-4 sm:p-5 space-y-2.5">
        <div className={`h-2.5 w-16 rounded ${shimmer}`} />
        <div className={`h-4 w-4/5 rounded ${shimmer}`} />
        <div className={`h-3.5 w-1/3 rounded ${shimmer}`} />
        <div className="pt-2">
          <div className={`h-9 w-full rounded-lg ${shimmer}`} />
        </div>
      </div>
    </div>
  );
};

export const ProductSkeletonGrid: React.FC<{ count?: number; variant?: 'dark' | 'light' }> = ({
  count = 4,
  variant = 'light',
}) => (
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
    {Array.from({ length: count }).map((_, idx) => (
      <ProductSkeletonCard key={idx} variant={variant} />
    ))}
  </div>
);
