import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { BeforeAfterCase, Language } from '../types.ts';
import { getTranslation } from '../i18n/translations.ts';
import { getCaseFields } from '../utils/locale.ts';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider.tsx';
import { PageHero } from '../components/PageHero.tsx';
import { EditorialReveal } from '../components/EditorialMotion.tsx';

interface WorksPageProps {
  lang: Language;
  cases: BeforeAfterCase[];
  onNavigate: (path: string) => void;
}

export function WorksPage({ lang, cases, onNavigate }: WorksPageProps) {
  const [category, setCategory] = useState<'all' | 'veneers' | 'implants' | 'orthodontics' | 'restoration'>('all');
  const t = getTranslation(lang);

  const filtered = category === 'all' ? cases : cases.filter((c) => c.category === category);
  const categories = ['all', 'veneers', 'implants', 'orthodontics', 'restoration'] as const;

  return (
    <div className="bg-[#FAF9F6]">
      <PageHero
        eyebrow={t.nav.works}
        title={t.worksPage.title}
        subtitle={t.worksPage.subtitle}
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-12">
        <EditorialReveal immediate y={8} className="flex flex-wrap gap-2.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-4 py-2.5 rounded-md text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                category === cat
                  ? 'bg-[#0F1D2E] text-white shadow-[0_2px_10px_rgba(15,29,46,0.16)]'
                  : 'bg-white border border-[#E5E0D5] text-[#4B5563] hover:text-[#0F1D2E] hover:border-[#B5945B]'
              }`}
            >
              {t.worksPage.categories[cat]}
            </button>
          ))}
        </EditorialReveal>

        {filtered.length === 0 ? (
          <EditorialReveal>
            <div className="luxury-card rounded-2xl border border-[#E5E0D5] bg-white p-12 sm:p-16 text-center max-w-2xl mx-auto space-y-5">
              <h2 className="font-serif text-3xl text-[#0F1D2E]">{t.worksPage.emptyTitle}</h2>
              <p className="text-sm sm:text-base text-[#4B5563] leading-[1.7]">{t.worksPage.emptyDesc}</p>
              <div className="pt-3 flex flex-wrap justify-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate('/booking')}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-md bg-[#0F1D2E] text-white text-sm font-medium hover:bg-[#192D46] transition-colors cursor-pointer"
                >
                  {t.sections.bookNow}
                  <ArrowRight className="w-4 h-4 text-[#DFCEAE]" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/admin')}
                  className="px-7 py-3.5 rounded-md border border-[#E5E0D5] text-[#0F1D2E] text-sm font-medium hover:border-[#B5945B] transition-colors cursor-pointer"
                >
                  {t.worksPage.openAdmin}
                </button>
              </div>
            </div>
          </EditorialReveal>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
            {filtered.map((item, idx) => {
              const cf = getCaseFields(item, lang);
              return (
                <EditorialReveal key={item.id} delay={Math.min((idx % 2) * 0.08, 0.16)}>
                  <article className="h-full luxury-card rounded-2xl border border-[#E5E0D5] bg-white p-7 space-y-5">
                    <BeforeAfterSlider
                      beforeImage={item.before_image}
                      afterImage={item.after_image}
                      beforeLabel={t.worksPage.beforeLabel}
                      afterLabel={t.worksPage.afterLabel}
                      title={cf.title}
                    />
                    <div className="space-y-2 pt-2">
                      <div className="text-xs font-medium text-[#8F713D]">{t.worksPage.categories[item.category]}</div>
                      <h2 className="font-serif text-2xl text-[#0F1D2E]">{cf.title}</h2>
                      <p className="text-sm text-[#4B5563] leading-[1.65]">{cf.description}</p>
                    </div>
                  </article>
                </EditorialReveal>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
