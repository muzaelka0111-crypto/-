import { useState } from 'react';
import { Sparkles } from 'lucide-react';

interface ClinicImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function ClinicImage({ src, alt, className = '' }: ClinicImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EFECE6] via-[#FAF9F6] to-[#E5DFD2] text-[#0F1D2E]/70 p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sparkles className="w-6 h-6 text-[#B5945B] mb-2" strokeWidth={1.5} />
        <span className="font-serif text-sm tracking-wide text-[#0F1D2E]/80 max-w-[200px]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
