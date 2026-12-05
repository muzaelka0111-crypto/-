import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Language, ServiceItem } from '../types.ts';
import { getTranslation } from '../i18n/translations.ts';
import { formatKgs, getServiceFields } from '../utils/locale.ts';
import { PageHero } from '../components/PageHero.tsx';
import { EditorialReveal } from '../components/EditorialMotion.tsx';

interface PricesPageProps {
  lang: Language;
  services: ServiceItem[];
  onNavigate: (path: string) => void;
}

const categoryGroups: Record<string, Record<Language, string>> = {
  all: { ru: 'Все направления', ky: 'Бардык багыттар', en: 'All Categories' },
  diagnostics: { ru: 'Диагностика', ky: 'Диагностика', en: 'Diagnostics' },
  hygiene: { ru: 'Гигиена и профилактика', ky: 'Гигиена жана алдын алуу', en: 'Hygiene' },
  therapy: { ru: 'Терапия и эндодонтия', ky: 'Терапия жана эндодонтия', en: 'Restorative & Endodontics' },
  aesthetics: { ru: 'Эстетика и виниры', ky: 'Эстетика жана винирлер', en: 'Aesthetics & Veneers' },
  prosthodontics: { ru: 'Протезирование', ky: 'Протездөө', en: 'Prosthodontics' },
  surgery: { ru: 'Имплантация и хирургия', ky: 'Имплантация жана хирургия', en: 'Implants & Surgery' },
  orthodontics: { ru: 'Ортодонтия', ky: 'Ортодонтия', en: 'Orthodontics' },
  pediatrics: { ru: 'Детская стоматология', ky: 'Балдар стоматологиясы', en: 'Pediatric' },
};

export function PricesPage({ lang, services, onNavigate }: PricesPageProps) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const t = getTranslation(lang);

  const visible = selectedCategory === 'all' ? services : services.filter((s) => s.category === selectedCategory);
  const categories = Object.keys(categoryGroups);

  return (
    <div className="bg-[#FAF9F6]">
      <PageHero
        eyebrow={t.nav.prices}
        title={t.pricesPage.title}
        subtitle={t.pricesPage.subtitle}
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-12">
        <EditorialReveal immediate y={8} className="flex flex-wrap gap-2.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2.5 rounded-md text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-[#0F1D2E] text-white shadow-[0_2px_10px_rgba(15,29,46,0.16)]'
                  : 'bg-white border border-[#E5E0D5] text-[#4B5563] hover:text-[#0F1D2E] hover:border-[#B5945B]'
              }`}
            >
              {categoryGroups[cat][lang]}
            </button>
          ))}
        </EditorialReveal>

        <EditorialReveal>
          <div className="rounded-2xl border border-[#E5E0D5] bg-white overflow-hidden shadow-[0_14px_40px_-20px_rgba(15,29,46,0.1)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E0D5] bg-[#F7F4ED] text-xs font-semibold tracking-wide uppercase text-[#8F713D]">
                    <th className="py-4 px-7">{t.pricesPage.serviceCol}</th>
                    <th className="py-4 px-5 whitespace-nowrap">{t.pricesPage.durationCol}</th>
                    <th className="py-4 px-5 whitespace-nowrap">{t.pricesPage.priceCol}</th>
                    <th className="py-4 px-7 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0D5]">
                  {visible.map((srv) => {
                    const sf = getServiceFields(srv, lang);
                    return (
                      <tr key={srv.id} className="hover:bg-[#FAF9F6] transition-colors">
                        <td className="py-6 px-7 max-w-xl">
                          <button
                            type="button"
                            onClick={() => onNavigate(`/services/${srv.slug}`)}
                            className="font-serif text-xl sm:text-2xl font-medium text-[#0F1D2E] hover:text-[#8F713D] text-left cursor-pointer transition-colors"
                          >
                            {sf.name}
                          </button>
                          <p className="text-xs sm:text-sm text-[#4B5563] mt-1.5 leading-relaxed">{sf.shortDesc}</p>
                        </td>
                        <td className="py-6 px-5 text-sm text-[#4B5563] whitespace-nowrap tabular-nums">
                          {srv.duration_min} {t.sections.minutes}
                        </td>
                        <td className="py-6 px-5 text-sm sm:text-base font-semibold text-[#0F1D2E] whitespace-nowrap tabular-nums">
                          {t.sections.fromPrice} {formatKgs(srv.price_from)}
                          {srv.price_to ? ` – ${formatKgs(srv.price_to)}` : ''} {t.sections.currency}
                        </td>
                        <td className="py-6 px-7 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onNavigate(`/booking?service=${srv.slug}`)}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-[#0F1D2E] text-white text-xs font-medium hover:bg-[#192D46] transition-colors cursor-pointer"
                          >
                            {t.nav.bookCta}
                            <ArrowRight className="w-3.5 h-3.5 text-[#DFCEAE]" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </EditorialReveal>

        <EditorialReveal>
          <div className="p-7 sm:p-8 rounded-2xl border border-[#E5E0D5] bg-white text-sm text-[#4B5563] leading-[1.7]">
            {t.pricesPage.disclaimer}
          </div>
        </EditorialReveal>
      </div>
    </div>
  );
}
