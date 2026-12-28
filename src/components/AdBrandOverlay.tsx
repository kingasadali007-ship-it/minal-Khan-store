import React from 'react';
import { MkMonogramIcon } from './MkMonogramIcon';

interface AdBrandOverlayProps {
  /** Compact inline mode for tight headers (e.g. floating corner ad top bar) */
  inline?: boolean;
  /** Optional subtle label displayed beside the brand mark (e.g. "Sponsored") */
  label?: string;
  className?: string;
}

/**
 * Persistent top overlay badge pinned at `position: absolute; top: 12px; left: 12px; z-index: 30;`
 * inside every Advertisement / Promo box container featuring the official MINAL KHAN
 * circular "MK" monogram SVG logo + "MINAL KHAN" name in metallic rose-gold (#F5C7B8).
 */
export const AdBrandOverlay: React.FC<AdBrandOverlayProps> = ({
  inline = false,
  label,
  className = '',
}) => {
  const brandPillInner = (
    <>
      <MkMonogramIcon className={inline ? 'w-5 h-5' : 'w-6 h-6'} />
      <span className="font-display text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-[#F5C7B8] whitespace-nowrap leading-none">
        MINAL KHAN
      </span>
      {label && (
        <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#F5C7B8]/85 border-l border-[#D89682]/50 pl-2 leading-none whitespace-nowrap">
          {label}
        </span>
      )}
    </>
  );

  if (inline) {
    return (
      <div className={`inline-flex items-center gap-2 select-none pointer-events-none ${className}`}>
        {brandPillInner}
      </div>
    );
  }

  return (
    <div
      className={`pointer-events-none select-none ${className}`}
      style={{
        position: 'absolute',
        top: '12px',
        left: '12px',
        zIndex: 30,
      }}
    >
      <div
        className="inline-flex items-center gap-2 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full border border-[#D89682] shadow-[0_6px_20px_rgba(0,0,0,0.82)]"
        style={{
          backgroundColor: 'rgba(10, 10, 10, 0.78)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
        }}
      >
        {brandPillInner}
      </div>
    </div>
  );
};
