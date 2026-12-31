import { useState } from 'react';
import { Shirt } from 'lucide-react';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
}

export function ProductImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  containerClassName = 'w-full h-full',
}: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const trimmed = src.trim();
  const showFallback = !trimmed || failedSrc === trimmed;

  if (showFallback) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-surface via-primary-soft/50 to-sky-soft/60 text-muted px-6 text-center ${containerClassName}`}
        role="img"
        aria-label={alt}
      >
        <div className="w-14 h-14 rounded-2xl bg-white/80 flex items-center justify-center text-primary shadow-sm">
          <Shirt className="w-7 h-7" strokeWidth={1.6} />
        </div>
        <span className="text-xs font-medium text-muted line-clamp-2 max-w-[180px]">{alt}</span>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-surface ${containerClassName}`}>
      <img
        src={trimmed}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(trimmed)}
        className={className}
        loading="lazy"
      />
    </div>
  );
}
