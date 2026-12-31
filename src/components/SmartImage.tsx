import React, { useEffect, useRef, useState } from 'react';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  priority?: boolean;
  referrerPolicy?: React.HTMLAttributeReferrerPolicy;
  style?: React.CSSProperties;
  onLoad?: () => void;
  onError?: () => void;
  hideSkeleton?: boolean;
  shimmerVariant?: 'dark' | 'light';
}

/**
 * High-speed image wrapper with:
 * - Eager + high fetchPriority for above-the-fold images (Hero, top product cards, detail hero)
 * - Lazy + async decoding for below-the-fold imagery
 * - Sleek dark/rose-gold shimmer placeholder while loading (no blank boxes or layout shifts)
 * - Instant frame-1 display when already cached by the browser
 */
export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover object-center',
  containerClassName = 'relative w-full h-full',
  priority = false,
  referrerPolicy = 'no-referrer',
  style,
  onLoad,
  onError,
  hideSkeleton = false,
  shimmerVariant = 'light',
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  const handleLoad = () => {
    setLoaded(true);
    onLoad?.();
  };

  const handleError = () => {
    setErrored(true);
    onError?.();
  };

  const showShimmer = !hideSkeleton && !loaded && !errored;
  const shimmerClass = shimmerVariant === 'dark' ? 'mk-skeleton-dark' : 'mk-skeleton';

  return (
    <div className={containerClassName}>
      {showShimmer && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 pointer-events-none ${shimmerClass}`}
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : undefined}
        referrerPolicy={referrerPolicy}
        onLoad={handleLoad}
        onError={handleError}
        style={style}
        className={`${className} transition-opacity duration-200 ease-out will-change-[opacity] ${
          loaded || errored ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};
