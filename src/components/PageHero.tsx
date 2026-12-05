import type { ReactNode } from 'react';
import { EditorialReveal, HairlineRule } from './EditorialMotion.tsx';

interface PageHeroProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export function PageHero({ eyebrow, title, subtitle, action }: PageHeroProps) {
  return (
    <section className="relative bg-gradient-to-b from-[#F4F0E7] via-[#F8F5EE] to-[#FAF9F6] pt-16 pb-12 lg:pt-24 lg:pb-16">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-10 lg:pb-12">
          <EditorialReveal immediate y={14} className="max-w-3xl space-y-4">
            {eyebrow && (
              <div className="flex items-center gap-3.5 text-xs font-medium tracking-[0.16em] uppercase text-[#8F713D]">
                <span className="w-7 h-px bg-[#B5945B]" aria-hidden="true" />
                <span>{eyebrow}</span>
              </div>
            )}
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.6rem] leading-[1.06] font-medium text-[#0F1D2E]">
              {title}
            </h1>
            {subtitle && (
              <p className="text-base sm:text-lg text-[#4B5563] leading-relaxed max-w-2xl pt-1">
                {subtitle}
              </p>
            )}
          </EditorialReveal>
          {action && (
            <EditorialReveal immediate delay={0.1} y={10} className="shrink-0">
              {action}
            </EditorialReveal>
          )}
        </div>
        <HairlineRule />
      </div>
    </section>
  );
}
