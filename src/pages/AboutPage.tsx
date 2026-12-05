import { ArrowRight, ShieldCheck, Microscope, FileCheck2 } from 'lucide-react';
import type { ClinicSettings, Language } from '../types.ts';
import { getTranslation } from '../i18n/translations.ts';
import { getSettingsLocale } from '../utils/locale.ts';
import { ClinicImage } from '../components/ClinicImage.tsx';
import { PageHero } from '../components/PageHero.tsx';
import { EditorialReveal, HairlineRule, ParallaxFrame } from '../components/EditorialMotion.tsx';

interface AboutPageProps {
  lang: Language;
  settings: ClinicSettings;
  onNavigate: (path: string) => void;
}

export function AboutPage({ lang, settings, onNavigate }: AboutPageProps) {
  const t = getTranslation(lang);
  const loc = getSettingsLocale(settings, lang);

  return (
    <div className="bg-[#FAF9F6]">
      <PageHero eyebrow={settings.clinic_name} title={t.about.title} subtitle={t.about.subtitle} />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-20 lg:space-y-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <EditorialReveal className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-[#E5E0D5] bg-[#EFECE6] min-h-[380px] shadow-[0_24px_60px_-28px_rgba(15,29,46,0.2)]">
            <ParallaxFrame offset={20} className="w-full h-full">
              <ClinicImage
                src="/src/assets/images/clinic_reception_lobby_1796221589670.jpg"
                alt={settings.clinic_name}
                className="w-full h-full object-cover"
              />
            </ParallaxFrame>
            <div className="absolute inset-3 rounded-xl ring-1 ring-inset ring-white/25 pointer-events-none" aria-hidden="true" />
          </EditorialReveal>

          <EditorialReveal delay={0.1} className="lg:col-span-5 luxury-card rounded-2xl border border-[#E5E0D5] bg-white p-9 sm:p-11 flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              <Microscope className="w-7 h-7 text-[#B5945B]" strokeWidth={1.5} />
              <h2 className="font-serif text-3xl text-[#0F1D2E]">{t.about.equipmentTitle}</h2>
              <p className="text-sm sm:text-base text-[#4B5563] leading-[1.7]">{t.about.equipmentText}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/booking')}
              className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-md bg-[#0F1D2E] text-white text-sm font-medium hover:bg-[#192D46] shadow-[0_4px_14px_rgba(15,29,46,0.16)] transition-all cursor-pointer"
            >
              {t.sections.bookNow}
              <ArrowRight className="w-4 h-4 text-[#DFCEAE]" />
            </button>
          </EditorialReveal>
        </div>

        <HairlineRule />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
          <EditorialReveal>
            <div className="h-full luxury-card rounded-2xl border border-[#E5E0D5] bg-white p-9 sm:p-11 space-y-4">
              <ShieldCheck className="w-7 h-7 text-[#B5945B]" strokeWidth={1.5} />
              <h2 className="font-serif text-2xl sm:text-3xl text-[#0F1D2E]">{t.about.sterilizationTitle}</h2>
              <p className="text-sm sm:text-base text-[#4B5563] leading-[1.7]">{t.about.sterilizationText}</p>
            </div>
          </EditorialReveal>
          <EditorialReveal delay={0.08}>
            <div className="h-full luxury-card rounded-2xl border border-[#E5E0D5] bg-white p-9 sm:p-11 space-y-4">
              <FileCheck2 className="w-7 h-7 text-[#B5945B]" strokeWidth={1.5} />
              <h2 className="font-serif text-2xl sm:text-3xl text-[#0F1D2E]">{t.about.warrantyTitle}</h2>
              <p className="text-sm sm:text-base text-[#4B5563] leading-[1.7]">{loc.warrantyNote}</p>
            </div>
          </EditorialReveal>
        </div>

        <EditorialReveal>
          <div className="rounded-2xl navy-editorial-band text-white p-9 sm:p-12 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center shadow-[0_24px_60px_-24px_rgba(15,29,46,0.3)]">
            <div className="lg:col-span-6 space-y-6">
              <div className="flex items-center gap-3.5 text-xs font-medium tracking-[0.16em] uppercase text-[#DFCEAE]">
                <span className="w-7 h-px bg-[#B5945B]" aria-hidden="true" />
                <span>{settings.city}</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl text-white">{t.sections.whyUsTitle}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 pt-2">
                {t.advantages.map((adv, idx) => (
                  <div key={idx} className="text-sm text-[#E5E0D5] border-t border-white/10 pt-3.5">
                    <span className="font-medium text-[#DFCEAE] mr-2 tabular-nums">{String(idx + 1).padStart(2, '0')}.</span>
                    {adv.title}
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:col-span-6 relative aspect-[4/3] rounded-xl overflow-hidden border border-white/15 bg-[#16273B]">
              <ParallaxFrame offset={18} className="w-full h-full">
                <ClinicImage
                  src="/src/assets/images/dental_diagnostics_tech_1796221593753.jpg"
                  alt={t.about.equipmentTitle}
                  className="w-full h-full object-cover"
                />
              </ParallaxFrame>
            </div>
          </div>
        </EditorialReveal>
      </div>
    </div>
  );
}
