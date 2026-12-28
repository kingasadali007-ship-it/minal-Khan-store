import React from 'react';
import { useStore } from '../context/StoreContext';
import { MinalKhanLogo } from './MinalKhanLogo';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  showTagline?: boolean;
  className?: string;
  /** Optional overrides (used by Admin Brand & Theme live preview) */
  enable3DOverride?: boolean;
  shimmerOverride?: boolean;
  logoStyleOverride?: 'crest' | 'minimal';
  taglineOverride?: string;
}

/**
 * Shared brand logo wrapper that renders the unified inline SVG `MinalKhanLogo`
 * across header, footer, 3D intro splash screen, auth, info pages, and admin.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'light',
  size = 'md',
  showWordmark = true,
  showTagline = false,
  className = '',
  enable3DOverride,
  shimmerOverride,
  taglineOverride,
}) => {
  const { storeSettings } = useStore();
  const brand = storeSettings.brandSettings;

  const enable3D = enable3DOverride ?? brand?.enable3DWordmark !== false;
  const shimmer =
    shimmerOverride ??
    (brand?.goldShimmerOnLogo !== false && storeSettings.animationSettings?.enabled !== false);
  const tagline = taglineOverride ?? brand?.tagline ?? 'Luxury Lifestyle & Gifting';

  return (
    <MinalKhanLogo
      variant={variant}
      size={size}
      showText={showWordmark}
      showTagline={showTagline}
      tagline={tagline}
      enable3D={enable3D}
      shimmer={shimmer}
      className={className}
    />
  );
};
