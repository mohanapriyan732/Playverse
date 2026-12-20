import { useEffect, useState } from 'react';

interface Props {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallbackIcon?: string;
  fallbackText?: string;
}

/** Image with a graceful neon fallback for broken or missing artwork. */
export function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackIcon = 'sports_esports',
  fallbackText,
}: Props) {
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [src]);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-1 bg-gradient-to-br from-surface-container-high via-primary-container/50 to-violet/30 ${className}`}
      >
        <span className="material-symbols-outlined text-headline-md text-on-surface-variant" aria-hidden="true">
          {fallbackIcon}
        </span>
        {fallbackText && (
          <span className="max-w-full px-2 text-center font-label text-label-sm uppercase tracking-widest text-on-surface-variant">
            {fallbackText}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
