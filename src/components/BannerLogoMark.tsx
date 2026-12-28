import React from 'react';
import { useStore } from '../context/StoreContext';
import { MinalKhanLogo } from './MinalKhanLogo';

interface BannerLogoMarkProps {
  /** Force visibility in Admin live preview regardless of store setting */
  forceShow?: boolean;
  /** Compact variant for collection/category/occasion cards */
  compact?: boolean;
  positionOverride?: 'top-left' | 'top-right' | 'bottom-right';
  sizeOverride?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Prominent dark translucent glass pill overlaying `MinalKhanLogo` on the front
 * of every Collection Banner and collection card across the website.
 * Glass styling: rgba(10, 10, 10, 0.72), backdrop-filter: blur(8px), 1px #D89682 border.
 */
export const BannerLogoMark: React.FC<BannerLogoMarkProps> = ({
  forceShow = false,
  compact = false,
  positionOverride,
  sizeOverride,
  className = '',
}) => {
  const { storeSettings } = useStore();
  const brand = storeSettings.brandSettings;

  const enabled = forceShow || brand?.bannerLogoEnabled !== false;
  if (!enabled) return null;

  // Default to clean top-left corner placement on collection banners
  const position = positionOverride ?? 'top-left';
  const size = sizeOverride ?? (compact ? 'xs' : 'sm');

  const positionClasses: Record<typeof position, string> = compact
    ? {
        'top-left': 'top-2.5 left-2.5',
        'top-right': 'top-2.5 right-2.5',
        'bottom-right': 'bottom-2.5 right-2.5',
      }
    : {
        'top-left': 'top-3 left-3 sm:top-5 sm:left-6',
        'top-right': 'top-3 right-3 sm:top-5 sm:right-6',
        'bottom-right': 'bottom-3 right-3 sm:bottom-5 sm:right-6',
      };

  const pillPadding = compact
    ? 'px-2.5 py-1'
    : size === 'lg'
    ? 'px-4 py-2 sm:px-5 sm:py-2.5'
    : size === 'md'
    ? 'px-3.5 py-1.5 sm:px-4 sm:py-2'
    : 'px-3 py-1.5';

  const logoSize = compact ? 'xs' : size === 'lg' ? 'md' : 'sm';

  return (
    <div
      className={`pointer-events-none select-none absolute z-30 ${positionClasses[position]} ${className}`}
    >
      <div
        className={`inline-flex items-center rounded-full border border-[#D89682] shadow-[0_6px_22px_rgba(0,0,0,0.65)] ${pillPadding}`}
        style={{
          backgroundColor: 'rgba(10, 10, 10, 0.72)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
        }}
      >
        <MinalKhanLogo size={logoSize} showText variant="light" />
      </div>
    </div>
  );
};
