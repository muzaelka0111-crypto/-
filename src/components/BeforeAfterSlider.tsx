import { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { ClinicImage } from './ClinicImage.tsx';

interface BeforeAfterSliderProps {
  beforeImage: string;
  afterImage: string;
  beforeLabel: string;
  afterLabel: string;
  title: string;
}

export function BeforeAfterSlider({
  beforeImage,
  afterImage,
  beforeLabel,
  afterLabel,
  title,
}: BeforeAfterSliderProps) {
  const [position, setPosition] = useState(50);

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#E5E0D5] bg-[#EFECE6] shadow-[0_14px_34px_-18px_rgba(15,29,46,0.22)] select-none">
        <ClinicImage src={afterImage} alt={`${title} — ${afterLabel}`} className="w-full h-full object-cover" />
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <ClinicImage src={beforeImage} alt={`${title} — ${beforeLabel}`} className="w-full h-full object-cover" />
        </div>

        {/* Vertical divider */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-[#DFCEAE] shadow-[0_0_10px_rgba(15,29,46,0.45)] pointer-events-none"
          style={{ left: `${position}%` }}
        >
          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-[#0F1D2E] text-[#DFCEAE] border-2 border-[#DFCEAE] flex items-center justify-center shadow-lg">
            <MoveHorizontal className="w-4 h-4" />
          </div>
        </div>

        {/* Corner text markers */}
        <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-md bg-[#0F1D2E]/85 backdrop-blur-sm text-white text-xs font-medium pointer-events-none">
          {beforeLabel}
        </span>
        <span className="absolute top-3.5 right-3.5 px-3 py-1 rounded-md bg-white/95 backdrop-blur-sm text-[#0F1D2E] text-xs font-medium pointer-events-none">
          {afterLabel}
        </span>

        <input
          type="range"
          min={5}
          max={95}
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label={title}
          className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize touch-none"
        />
      </div>

      <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280]">
        <button
          type="button"
          onClick={() => setPosition(100)}
          className="hover:text-[#0F1D2E] underline underline-offset-4 cursor-pointer"
        >
          {beforeLabel}
        </button>
        <button
          type="button"
          onClick={() => setPosition(50)}
          className="hover:text-[#0F1D2E] cursor-pointer"
        >
          50 / 50
        </button>
        <button
          type="button"
          onClick={() => setPosition(0)}
          className="hover:text-[#0F1D2E] underline underline-offset-4 cursor-pointer"
        >
          {afterLabel}
        </button>
      </div>
    </div>
  );
}
