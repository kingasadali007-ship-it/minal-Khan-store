import React, { useId } from 'react';

export interface MinalKhanLogoProps {
  /** Preset size for the emblem + typography */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /** Display the uppercase "MINAL KHAN" wordmark beside the SVG emblem */
  showText?: boolean;
  /** Optional subtitle/tagline beneath the brand name */
  showTagline?: boolean;
  tagline?: string;
  /** Light text on dark backgrounds (default) or dark ink on light surfaces */
  variant?: 'light' | 'dark';
  /** Enable subtle stacked 3D depth effect on the wordmark */
  enable3D?: boolean;
  /** Enable gentle specular shimmer sweep on the wordmark */
  shimmer?: boolean;
  /** Stack icon above text instead of horizontal layout */
  stacked?: boolean;
  className?: string;
}

/**
 * Reusable custom inline SVG brand logo component (`MinalKhanLogo`).
 * Features a minimalist luxury female side-profile silhouette with flowing hair
 * strands, a tilted 5-point pearl-tipped crown, and curving botanical leaves,
 * finished in a rich metallic rose-gold linear gradient (#F5C7B8 -> #D89682 -> #B76E5A).
 * No external PNG or image requests required.
 */
export const MinalKhanLogo: React.FC<MinalKhanLogoProps> = ({
  size = 'md',
  showText = true,
  showTagline = false,
  tagline = 'Luxury Lifestyle & Gifting',
  variant = 'light',
  enable3D = false,
  shimmer = false,
  stacked = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const gradMain = `mkRoseMain_${uid}`;
  const gradSoft = `mkRoseSoft_${uid}`;
  const gradLeaf = `mkRoseLeaf_${uid}`;
  const gradPearl = `mkRosePearl_${uid}`;

  const iconSizes: Record<NonNullable<MinalKhanLogoProps['size']>, string> = {
    xs: 'w-6 h-6',
    sm: 'w-9 h-9 sm:w-10 sm:h-10',
    md: 'w-11 h-11 sm:w-13 sm:h-13',
    lg: 'w-16 h-16 sm:w-20 sm:h-20',
    xl: 'w-28 h-28 sm:w-32 sm:h-32',
  };

  const titleSizes: Record<NonNullable<MinalKhanLogoProps['size']>, string> = {
    xs: 'text-[10px] sm:text-[11px] tracking-[0.22em]',
    sm: 'text-[13px] sm:text-[15px] tracking-[0.25em]',
    md: 'text-base sm:text-lg tracking-[0.28em]',
    lg: 'text-xl sm:text-2xl tracking-[0.3em]',
    xl: 'text-3xl sm:text-4xl tracking-[0.34em]',
  };

  const gapClass =
    size === 'xs' ? 'gap-2' : size === 'sm' ? 'gap-2.5' : stacked ? 'gap-3' : 'gap-3 sm:gap-3.5';

  const isLight = variant === 'light';

  return (
    <div
      className={`inline-flex ${
        stacked ? 'flex-col items-center text-center' : 'items-center'
      } ${gapClass} select-none ${className}`}
    >
      {/* Inline Scalable Vector Emblem — Metallic Rose-Gold Gradient */}
      <svg
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconSizes[size]} shrink-0 ${
          isLight
            ? 'drop-shadow-[0_2px_10px_rgba(245,199,184,0.22)]'
            : 'drop-shadow-[0_2px_6px_rgba(158,91,73,0.28)]'
        }`}
        role="img"
        aria-label="MINAL KHAN Logo Emblem"
      >
        <defs>
          <linearGradient id={gradMain} x1="18" y1="8" x2="104" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5C7B8" />
            <stop offset="48%" stopColor="#D89682" />
            <stop offset="100%" stopColor="#B76E5A" />
          </linearGradient>

          <linearGradient id={gradSoft} x1="25" y1="15" x2="95" y2="95" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FCE1D7" />
            <stop offset="50%" stopColor="#E5A998" />
            <stop offset="100%" stopColor="#B76E5A" />
          </linearGradient>

          <linearGradient id={gradLeaf} x1="12" y1="26" x2="52" y2="106" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5C7B8" />
            <stop offset="55%" stopColor="#D89682" />
            <stop offset="100%" stopColor="#9E5B49" />
          </linearGradient>

          <radialGradient id={gradPearl} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFF5F1" />
            <stop offset="52%" stopColor="#F5C7B8" />
            <stop offset="100%" stopColor="#B76E5A" />
          </radialGradient>
        </defs>

        {/* === Delicate Botanical Laurel Stem & Leaves (Left Arc) === */}
        <g>
          <path
            d="M44 98 C24 92, 16 72, 19 52 C21 40, 27 31, 35 26"
            stroke={`url(#${gradLeaf})`}
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
          />
          {/* Leaf pairs along left botanical curve */}
          <path
            d="M34 27 C30 22, 31 18, 37 19 C39 24, 37 26, 34 27 Z"
            fill={`url(#${gradLeaf})`}
          />
          <path
            d="M27 34 C21 31, 18 26, 23 23 C27 25, 29 30, 27 34 Z"
            fill={`url(#${gradLeaf})`}
          />
          <path
            d="M29 35 C34 32, 39 33, 39 38 C35 40, 31 39, 29 35 Z"
            fill={`url(#${gradLeaf})`}
          />
          <path
            d="M22 44 C15 41, 12 36, 16 32 C21 34, 23 39, 22 44 Z"
            fill={`url(#${gradLeaf})`}
          />
          <path
            d="M23 47 C29 44, 34 46, 33 51 C29 53, 25 51, 23 47 Z"
            fill={`url(#${gradLeaf})`}
          />
          <path
            d="M19 58 C12 56, 9 50, 13 46 C18 48, 20 53, 19 58 Z"
            fill={`url(#${gradLeaf})`}
          />
          <path
            d="M21 62 C27 59, 32 61, 30 66 C26 68, 22 66, 21 62 Z"
            fill={`url(#${gradLeaf})`}
          />
          <path
            d="M22 73 C15 72, 12 67, 15 62 C20 63, 23 68, 22 73 Z"
            fill={`url(#${gradLeaf})`}
          />
          <path
            d="M27 78 C32 76, 37 78, 34 83 C30 85, 27 83, 27 78 Z"
            fill={`url(#${gradLeaf})`}
          />
          <path
            d="M29 87 C23 89, 18 86, 19 81 C24 80, 28 83, 29 87 Z"
            fill={`url(#${gradLeaf})`}
          />
        </g>

        {/* === Tilted 5-Point Pearl-Tipped Royal Crown === */}
        <g transform="rotate(-17 59 24)">
          {/* Crown Base Band */}
          <path
            d="M41 31 Q59 26.5 77 31 L76 34.5 Q59 30 42 34.5 Z"
            fill={`url(#${gradMain})`}
          />
          {/* 5-Point Crown Arches */}
          <path
            d="M41.5 29.8 L38.5 19.5 L48.5 25 L51.5 15 L59 22.8 L66.5 15 L69.5 25 L79.5 19.5 L76.5 29.8"
            stroke={`url(#${gradSoft})`}
            strokeWidth="2.1"
            strokeLinejoin="round"
            strokeLinecap="round"
            fill="none"
          />
          {/* Subtle Center Jewel Diamond */}
          <polygon points="59,24.2 61.1,26.8 59,29.4 56.9,26.8" fill={`url(#${gradPearl})`} />
          {/* 5 Pearl Tips */}
          <circle cx="38.2" cy="18.2" r="2.2" fill={`url(#${gradPearl})`} />
          <circle cx="51.2" cy="13.8" r="2.2" fill={`url(#${gradPearl})`} />
          <circle cx="59" cy="10.8" r="2.6" fill={`url(#${gradPearl})`} />
          <path d="M59 13.4 L59 22.5" stroke={`url(#${gradSoft})`} strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="66.8" cy="13.8" r="2.2" fill={`url(#${gradPearl})`} />
          <circle cx="79.8" cy="18.2" r="2.2" fill={`url(#${gradPearl})`} />
        </g>

        {/* === Flowing Luxury Hair Strands (Sweeping Calligraphic Curves) === */}
        <path
          d="M72 34 C66 47, 45 48, 37 64 C33 72, 34 83, 41 91 C36 80, 38 69, 46 61 C56 51, 70 49, 75 36 Z"
          fill={`url(#${gradMain})`}
        />
        <path
          d="M78 36 C74 52, 56 55, 48 68 C42 78, 43 90, 50 99 C45 87, 47 76, 55 67 C65 57, 79 52, 81 37 Z"
          fill={`url(#${gradSoft})`}
        />
        <path
          d="M84 40 C82 56, 65 62, 59 76 C54 88, 59 101, 70 109 C62 98, 61 86, 66 75 C73 62, 86 55, 86 41 Z"
          fill={`url(#${gradMain})`}
        />
        <path
          d="M62 46 C50 49, 39 56, 33 67 C31 71, 31 76, 32 80 C34 70, 41 61, 52 54 C57 51, 61 49, 64 46 Z"
          fill={`url(#${gradLeaf})`}
          opacity="0.88"
        />
        <path
          d="M52 72 C49 80, 50 91, 56 98 C53 90, 53 81, 56 73 C57 70, 54 68, 52 72 Z"
          fill={`url(#${gradSoft})`}
          opacity="0.85"
        />

        {/* === Minimalist Female Side-Profile Silhouette (Right) === */}
        {/* Forehead -> Eyelash -> Nose -> Lips -> Chin -> Jawline */}
        <path
          d="M85 37 C89 44, 90.5 50, 91.2 55.5 C91.8 59.5, 96.2 63.5, 97.6 66.2 C98.5 68.1, 97.2 70.1, 94.6 70.8 C93.8 71.1, 93.4 72.1, 94.6 73.2 C95.8 74.2, 95.3 75.7, 93.5 76.4 C92.4 76.9, 92.2 78.1, 93.2 79.1 C94.2 80.1, 94.1 82.8, 91.8 85.4 C89.3 88.2, 83.2 89.2, 76.8 88.1 C72.2 87.3, 68.5 85.1, 66.4 82.2"
          stroke={`url(#${gradMain})`}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        {/* Delicate Eyelash Flick */}
        <path
          d="M89.2 56.8 C91.5 57.6, 93.4 57.3, 94.6 56.1"
          stroke={`url(#${gradSoft})`}
          strokeWidth="1.5"
          strokeLinecap="round"
          fill="none"
        />
        {/* Subtle Graceful Neck Curve */}
        <path
          d="M78.5 88.2 C73.8 92.6, 71.2 99.6, 71.2 106.5"
          stroke={`url(#${gradMain})`}
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
      </svg>

      {/* Luxury Uppercase Serif Brand Wordmark */}
      {showText && (
        <div className="flex flex-col leading-none">
          {isLight && enable3D ? (
            <span className={`mk-gold-3d-wrap font-display font-bold whitespace-nowrap ${titleSizes[size]}`}>
              <span aria-hidden="true" className="mk-gold-3d-depth">
                MINAL KHAN
              </span>
              <span className={`mk-gold-3d-face ${shimmer ? 'mk-gold-shimmer-text' : ''}`}>
                MINAL KHAN
              </span>
            </span>
          ) : (
            <span
              className={`font-display font-bold uppercase whitespace-nowrap leading-none ${titleSizes[size]} ${
                isLight ? (shimmer ? 'mk-gold-shimmer-text' : '') : ''
              }`}
              style={
                isLight
                  ? { color: '#E5A998' }
                  : { color: '#9E5B49' }
              }
            >
              MINAL KHAN
            </span>
          )}

          {showTagline && tagline && (
            <span
              className={`text-[9px] sm:text-[10px] font-medium uppercase tracking-[0.26em] mt-1.5 whitespace-nowrap ${
                isLight ? 'text-[#F5C7B8]/75' : 'text-[#9E5B49]/85'
              }`}
            >
              {tagline}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
