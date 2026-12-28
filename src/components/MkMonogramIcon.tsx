import React, { useId } from 'react';

interface MkMonogramIconProps {
  className?: string;
}

/**
 * Official MINAL KHAN circular "MK" monogram inline SVG logo
 * in metallic rose-gold (#F5C7B8 -> #D89682 -> #B76E5A) on deep jet black (#0A0A0A).
 * Matches the site's Google Search favicon and luxury rose-gold branding.
 */
export const MkMonogramIcon: React.FC<MkMonogramIconProps> = ({
  className = 'w-6 h-6',
}) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `mkMono_${uid}`;

  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label="MINAL KHAN MK Monogram"
    >
      <defs>
        <linearGradient id={gradId} x1="12" y1="8" x2="108" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5C7B8" />
          <stop offset="52%" stopColor="#E5A998" />
          <stop offset="100%" stopColor="#B76E5A" />
        </linearGradient>
      </defs>
      {/* Deep Jet Black Circular Medallion */}
      <circle cx="60" cy="60" r="56" fill="#0A0A0A" stroke={`url(#${gradId})`} strokeWidth="4" />
      <circle cx="60" cy="60" r="48" fill="none" stroke={`url(#${gradId})`} strokeWidth="1.2" strokeOpacity="0.5" />
      {/* Subtle Rose-Gold MK Serif Monogram */}
      <text
        x="60"
        y="74"
        textAnchor="middle"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontSize="44"
        fontWeight="700"
        letterSpacing="1.5"
        fill="#F5C7B8"
      >
        MK
      </text>
      {/* Delicate Accent Hairline Beneath Monogram */}
      <line x1="34" y1="86" x2="86" y2="86" stroke={`url(#${gradId})`} strokeWidth="1.8" strokeOpacity="0.8" />
    </svg>
  );
};
