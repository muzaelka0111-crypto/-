import { ArrowRight, Check } from 'lucide-react';
import type { Language } from '../types.ts';
import { getTranslation } from '../i18n/translations.ts';
import { EditorialReveal, HairlineRule } from './EditorialMotion.tsx';

interface ClinicalScopeSectionProps {
  lang: Language;
  onNavigate: (path: string) => void;
  showHeader?: boolean;
}

export function ClinicalScopeSection({ lang, onNavigate, showHeader = true }: ClinicalScopeSectionProps) {
  const t = getTranslation(lang);
  const scope = t.clinicalScope;

  return (
    <div className="space-y-16 lg:space-y-20">
      {showHeader && (
        <EditorialReveal className="max-w-3xl space-y-4">
          <div className="flex items-center gap-3.5 text-xs font-medium tracking-[0.16em] uppercase text-[#8F713D]">
            <span className="w-7 h-px bg-[#B5945B]" aria-hidden="true" />
            <span>{scope.eyebrow}</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.85rem] leading-[1.08] font-medium text-[#0F1D2E]">
            {scope.title}
          </h2>
          <p className="text-sm sm:text-base text-[#4B5563] leading-[1.7]">{scope.subtitle}</p>
        </EditorialReveal>
      )}

      {/* Pediatric Dentistry Comprehensive Block */}
      <EditorialReveal>
        <div className="rounded-2xl border border-[#E5E0D5] bg-white p-8 sm:p-11 lg:p-14 shadow-[0_20px_50px_-28px_rgba(15,29,46,0.12)] space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E5E0D5]">
            <div className="space-y-3 max-w-2xl">
              <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#8F713D]">
                {scope.pediatricBadge}
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl lg:text-[2.25rem] text-[#0F1D2E] leading-tight">
                {scope.pediatricTitle}
              </h3>
              <p className="text-sm sm:text-base text-[#4B5563] leading-[1.7]">{scope.pediatricLead}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/booking?service=pediatric-dentistry')}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-md bg-[#0F1D2E] text-white text-sm font-medium hover:bg-[#192D46] shadow-[0_4px_14px_rgba(15,29,46,0.16)] transition-all cursor-pointer self-start lg:self-auto shrink-0 whitespace-nowrap"
            >
              {t.sections.bookNow}
              <ArrowRight className="w-4 h-4 text-[#DFCEAE]" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8">
            {scope.pediatricProcedures.map((proc, idx) => (
              <div
                key={idx}
                className="p-6 rounded-xl bg-[#FAF9F6] border border-[#E5E0D5]/80 hover:border-[#B5945B] transition-colors space-y-2.5"
              >
                <div className="text-xs font-medium text-[#8F713D] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}.
                </div>
                <h4 className="font-serif text-xl text-[#0F1D2E] leading-snug">{proc.title}</h4>
                <p className="text-sm text-[#4B5563] leading-[1.65]">{proc.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </EditorialReveal>

      <HairlineRule />

      {/* Complete Clinical Matrix (Adult & Restorative Disciplines) */}
      <div className="space-y-8">
        <EditorialReveal>
          <h3 className="font-serif text-2xl sm:text-3xl text-[#0F1D2E]">{scope.allDirectionsTitle}</h3>
        </EditorialReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-7 lg:gap-8">
          {scope.allDirections.map((dir, idx) => (
            <EditorialReveal key={idx} delay={Math.min(idx * 0.06, 0.18)}>
              <div className="h-full luxury-card rounded-2xl border border-[#E5E0D5] bg-white p-8 space-y-5 hover:border-[#B5945B]">
                <div className="flex items-center justify-between gap-3 border-b border-[#E5E0D5] pb-4">
                  <h4 className="font-serif text-2xl text-[#0F1D2E]">{dir.title}</h4>
                  <span className="font-serif text-sm text-[#8F713D] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>
                <ul className="space-y-3">
                  {dir.items.map((item, j) => (
                    <li key={j} className="flex items-start gap-2.5 text-sm sm:text-base text-[#374151] leading-relaxed">
                      <Check className="w-4 h-4 text-[#B5945B] shrink-0 mt-1" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </EditorialReveal>
          ))}
        </div>
      </div>
    </div>
  );
}
