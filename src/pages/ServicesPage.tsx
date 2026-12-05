import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Language, ServiceItem } from '../types.ts';
import { getTranslation } from '../i18n/translations.ts';
import { formatKgs, getServiceFields } from '../utils/locale.ts';
import { ClinicImage } from '../components/ClinicImage.tsx';
import { PageHero } from '../components/PageHero.tsx';
import { ClinicalScopeSection } from '../components/ClinicalScopeSection.tsx';
import { EditorialReveal, HairlineRule } from '../components/EditorialMotion.tsx';

interface ServicesPageProps {
  lang: Language;
  services: ServiceItem[];
  onNavigate: (path: string) => void;
}

const categoryLabels: Record<string, Record<Language, string>> = {
  all: { ru: 'Все услуги', ky: 'Бардык кызматтар', en: 'All Services' },
  surgery: { ru: 'Имплантация и хирургия', ky: 'Имплантация жана хирургия', en: 'Implants & Surgery' },
  aesthetics: { ru: 'Эстетика и виниры', ky: 'Эстетика жана винирлер', en: 'Aesthetics & Veneers' },
  orthodontics: { ru: 'Ортодонтия', ky: 'Ортодонтия', en: 'Orthodontics' },
  prosthodontics: { ru: 'Протезирование', ky: 'Протездөө', en: 'Prosthodontics' },
  therapy: { ru: 'Терапия и каналы', ky: 'Терапия жана каналдар', en: 'Restorative & Endodontics' },
  hygiene: { ru: 'Гигиена', ky: 'Гигиена', en: 'Hygiene' },
  pediatrics: { ru: 'Детская стоматология', ky: 'Балдар стоматологиясы', en: 'Pediatric' },
  diagnostics: { ru: 'Диагностика', ky: 'Диагностика', en: 'Diagnostics' },
};

export function ServicesPage({ lang, services, onNavigate }: ServicesPageProps) {
  const [filter, setFilter] = useState('all');
  const t = getTranslation(lang);

  const categories = ['all', 'surgery', 'aesthetics', 'prosthodontics', 'orthodontics', 'therapy', 'hygiene', 'pediatrics', 'diagnostics'];
  const visible = filter === 'all' ? services : services.filter((s) => s.category === filter);

  return (
    <div className="bg-[#FAF9F6]">
      <PageHero
        eyebrow={t.nav.services}
        title={t.sections.servicesTitle}
        subtitle={t.sections.servicesSubtitle}
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-12">
        {/* Category Filter Buttons */}
        <EditorialReveal immediate y={8} className="flex flex-wrap gap-2.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-4 py-2.5 rounded-md text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                filter === cat
                  ? 'bg-[#0F1D2E] text-white shadow-[0_2px_10px_rgba(15,29,46,0.16)]'
                  : 'bg-white border border-[#E5E0D5] text-[#4B5563] hover:text-[#0F1D2E] hover:border-[#B5945B]'
              }`}
            >
              {categoryLabels[cat]?.[lang] || cat}
            </button>
          ))}
        </EditorialReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8">
          {visible.map((srv, idx) => {
            const sf = getServiceFields(srv, lang);
            return (
              <EditorialReveal key={srv.id} delay={Math.min((idx % 3) * 0.06, 0.18)}>
                <article className="h-full group luxury-card rounded-2xl border border-[#E5E0D5] bg-white overflow-hidden flex flex-col justify-between hover:border-[#B5945B]">
                  <div>
                    <div className="aspect-[16/10] overflow-hidden bg-[#EFECE6]">
                      <ClinicImage
                        src={srv.image_url}
                        alt={sf.name}
                        className="w-full h-full object-cover editorial-image-zoom"
                      />
                    </div>
                    <div className="p-7 space-y-3">
                      <div className="text-xs font-medium text-[#8F713D] tabular-nums">
                        {String(idx + 1).padStart(2, '0')} · {t.sections.fromPrice} {formatKgs(srv.price_from)} {t.sections.currency} · {srv.duration_min} {t.sections.minutes}
                      </div>
                      <h2 className="font-serif text-2xl font-medium text-[#0F1D2E]">
                        <a
                          href={`/services/${srv.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/services/${srv.slug}`);
                          }}
                          className="hover:text-[#8F713D] transition-colors"
                        >
                          {sf.name}
                        </a>
                      </h2>
                      <p className="text-sm text-[#4B5563] leading-[1.65]">{sf.shortDesc}</p>
                    </div>
                  </div>

                  <div className="px-7 pb-7 pt-4 flex items-center justify-between gap-3 border-t border-[#E5E0D5]/70">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/services/${srv.slug}`)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F1D2E] hover:text-[#8F713D] cursor-pointer whitespace-nowrap"
                    >
                      {t.sections.details}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/booking?service=${srv.slug}`)}
                      className="px-4 py-2 rounded-md bg-[#0F1D2E] text-white text-xs font-medium hover:bg-[#192D46] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {t.nav.bookCta}
                    </button>
                  </div>
                </article>
              </EditorialReveal>
            );
          })}
        </div>

        {/* Interactive 3D Models Banner */}
        <EditorialReveal>
          <div className="rounded-2xl navy-editorial-band text-white p-8 sm:p-11 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="text-[11px] uppercase tracking-[0.14em] text-[#DFCEAE]">{t.models3d.eyebrow}</div>
              <h2 className="font-serif text-2xl sm:text-3xl text-white">{t.models3d.title}</h2>
              <p className="text-sm text-[#CBD5E1] leading-[1.65]">{t.models3d.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/models')}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-md bg-[#B5945B] text-[#0F1D2E] text-sm font-semibold hover:bg-[#DFCEAE] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              {t.models3d.openStudioCta}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </EditorialReveal>

        <HairlineRule />

        {/* Everything Dentists & Pediatric Specialist Do */}
        <ClinicalScopeSection lang={lang} onNavigate={onNavigate} />
      </div>
    </div>
  );
}
