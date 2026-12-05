import { ArrowLeft, ArrowRight, Check, Clock } from 'lucide-react';
import type { Language, ServiceItem } from '../types.ts';
import { getTranslation } from '../i18n/translations.ts';
import { formatKgs, getServiceFields } from '../utils/locale.ts';
import { ClinicImage } from '../components/ClinicImage.tsx';
import { Dental3DViewer, type DentalModelKey } from '../components/Dental3DViewer.tsx';
import { EditorialReveal, HairlineRule, ParallaxFrame } from '../components/EditorialMotion.tsx';

interface ServiceDetailPageProps {
  lang: Language;
  service: ServiceItem | undefined;
  otherServices: ServiceItem[];
  onNavigate: (path: string) => void;
}

export function ServiceDetailPage({ lang, service, otherServices, onNavigate }: ServiceDetailPageProps) {
  const t = getTranslation(lang);

  if (!service) {
    return (
      <div className="py-28 text-center space-y-5">
        <h1 className="font-serif text-3xl text-[#0F1D2E]">Услуга не найдена</h1>
        <button
          type="button"
          onClick={() => onNavigate('/services')}
          className="px-6 py-3 rounded-md bg-[#0F1D2E] text-white text-sm cursor-pointer"
        >
          {t.serviceDetail.backToServices}
        </button>
      </div>
    );
  }

  const sf = getServiceFields(service, lang);
  const service3DMap: Partial<Record<string, DentalModelKey>> = {
    implantology: 'implant',
    'oral-surgery': 'implant',
    prosthetics: 'prosthesis',
    veneers: 'veneer',
    'aesthetic-dentistry': 'veneer',
    'pediatric-dentistry': 'pediatric',
  };
  const matched3DModel = service3DMap[service.slug];

  return (
    <div className="bg-[#FAF9F6]">
      <section className="luxury-hero-glow border-b border-[#E5E0D5]/80 py-14 lg:py-24">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <button
            type="button"
            onClick={() => onNavigate('/services')}
            className="inline-flex items-center gap-2 text-sm text-[#4B5563] hover:text-[#0F1D2E] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#B5945B]" />
            {t.serviceDetail.backToServices}
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-stretch">
            <EditorialReveal immediate y={14} className="lg:col-span-6 space-y-7 flex flex-col justify-center">
              <div className="flex items-center gap-3.5 text-xs font-medium tracking-[0.16em] uppercase text-[#8F713D]">
                <span className="w-7 h-px bg-[#B5945B]" aria-hidden="true" />
                <span>{t.nav.services}</span>
              </div>
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.06] font-medium text-[#0F1D2E]">
                {sf.name}
              </h1>
              <p className="text-base sm:text-lg text-[#4B5563] leading-[1.7]">{sf.fullDesc}</p>

              <div className="grid grid-cols-2 gap-5 pt-2">
                <div className="p-6 rounded-2xl border border-[#E5E0D5] bg-white shadow-[0_8px_24px_-16px_rgba(15,29,46,0.1)]">
                  <div className="text-[11px] uppercase tracking-[0.1em] text-[#8F713D] mb-2">
                    {t.serviceDetail.priceLabel}
                  </div>
                  <div className="text-lg font-semibold text-[#0F1D2E] tabular-nums">
                    {t.sections.fromPrice} {formatKgs(service.price_from)}
                    {service.price_to ? ` – ${formatKgs(service.price_to)}` : ''} {t.sections.currency}
                  </div>
                </div>
                <div className="p-6 rounded-2xl border border-[#E5E0D5] bg-white shadow-[0_8px_24px_-16px_rgba(15,29,46,0.1)]">
                  <div className="text-[11px] uppercase tracking-[0.1em] text-[#8F713D] mb-2">
                    {t.serviceDetail.durationLabel}
                  </div>
                  <div className="text-lg font-semibold text-[#0F1D2E] flex items-center gap-2 tabular-nums">
                    <Clock className="w-4 h-4 text-[#B5945B]" />
                    {service.duration_min} {t.sections.minutes}
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#6B7280]">{t.serviceDetail.priceDisclaimer}</p>

              <div>
                <button
                  type="button"
                  onClick={() => onNavigate(`/booking?service=${service.slug}`)}
                  className="inline-flex items-center gap-2 px-8 py-4 rounded-md bg-[#0F1D2E] text-white text-sm font-medium hover:bg-[#192D46] shadow-[0_6px_18px_rgba(15,29,46,0.16)] transition-all cursor-pointer"
                >
                  {t.sections.bookNow}
                  <ArrowRight className="w-4 h-4 text-[#DFCEAE]" />
                </button>
              </div>
            </EditorialReveal>

            <EditorialReveal immediate delay={0.1} y={16} className="lg:col-span-6">
              <div className="relative h-[360px] lg:h-full min-h-[420px] rounded-2xl overflow-hidden border border-[#E5E0D5] bg-[#EFECE6] shadow-[0_24px_60px_-24px_rgba(15,29,46,0.24)]">
                <ParallaxFrame offset={20} className="w-full h-full">
                  <ClinicImage src={service.image_url} alt={sf.name} className="w-full h-full object-cover" />
                </ParallaxFrame>
                <div className="absolute inset-3 rounded-xl ring-1 ring-inset ring-white/25 pointer-events-none" aria-hidden="true" />
              </div>
            </EditorialReveal>
          </div>
        </div>
      </section>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-20">
        {/* Advantages & Treatment Stages */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10">
          <EditorialReveal>
            <div className="h-full luxury-card rounded-2xl border border-[#E5E0D5] bg-white p-9 sm:p-11 space-y-6">
              <h2 className="font-serif text-3xl text-[#0F1D2E]">{t.serviceDetail.advantagesTitle}</h2>
              <ul className="space-y-4">
                {sf.advantages.map((adv, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm sm:text-base text-[#374151] leading-relaxed">
                    <Check className="w-4 h-4 text-[#B5945B] shrink-0 mt-1" />
                    <span>{adv}</span>
                  </li>
                ))}
              </ul>
            </div>
          </EditorialReveal>

          <EditorialReveal delay={0.08}>
            <div className="h-full luxury-card rounded-2xl border border-[#E5E0D5] bg-white p-9 sm:p-11 space-y-6">
              <h2 className="font-serif text-3xl text-[#0F1D2E]">{t.serviceDetail.stagesTitle}</h2>
              <ol className="space-y-4.5">
                {sf.stages.map((stage, idx) => (
                  <li key={idx} className="flex items-start gap-4 text-sm sm:text-base text-[#374151] leading-relaxed">
                    <span className="font-serif text-lg font-semibold text-[#8F713D] tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span className="pt-0.5">{stage}</span>
                  </li>
                ))}
              </ol>
            </div>
          </EditorialReveal>
        </div>

        {/* Embedded Interactive 3D Sketch for Implants, Prosthetics, Veneers & Pediatric Dentistry */}
        {matched3DModel && (
          <div className="space-y-8">
            <EditorialReveal className="max-w-2xl space-y-3">
              <div className="flex items-center gap-3.5 text-xs font-medium tracking-[0.16em] uppercase text-[#8F713D]">
                <span className="w-7 h-px bg-[#B5945B]" aria-hidden="true" />
                <span>{t.models3d.eyebrow}</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#0F1D2E]">{t.models3d.title}</h2>
              <p className="text-sm sm:text-base text-[#4B5563] leading-[1.7]">{t.models3d.subtitle}</p>
            </EditorialReveal>
            <Dental3DViewer
              lang={lang}
              initialModel={matched3DModel}
              compact
              onBookService={(slug) => onNavigate(`/booking?service=${slug}`)}
            />
          </div>
        )}

        {/* Dedicated Booking Callout */}
        <EditorialReveal>
          <div className="rounded-2xl navy-editorial-band text-white p-9 sm:p-12 lg:p-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-8 shadow-[0_24px_60px_-24px_rgba(15,29,46,0.3)]">
            <div className="space-y-3 max-w-xl">
              <h2 className="font-serif text-3xl sm:text-4xl text-white">{t.serviceDetail.ctaTitle}</h2>
              <p className="text-sm sm:text-base text-[#CBD5E1] leading-[1.7]">{t.serviceDetail.ctaDesc}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(`/booking?service=${service.slug}`)}
              className="inline-flex items-center gap-2 px-8 py-4 rounded-md bg-[#B5945B] text-[#0F1D2E] text-sm font-semibold hover:bg-[#DFCEAE] transition-colors cursor-pointer shrink-0"
            >
              {t.sections.bookNow}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </EditorialReveal>

        <HairlineRule />

        {/* Related Services */}
        <EditorialReveal className="space-y-8">
          <h3 className="font-serif text-2xl sm:text-3xl text-[#0F1D2E]">{t.sections.servicesTitle}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {otherServices.slice(0, 4).map((item) => {
              const itemFields = getServiceFields(item, lang);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(`/services/${item.slug}`)}
                  className="luxury-card text-left p-6 rounded-2xl border border-[#E5E0D5] bg-white hover:border-[#B5945B] cursor-pointer space-y-2.5"
                >
                  <div className="text-xs font-medium text-[#8F713D] tabular-nums">
                    {t.sections.fromPrice} {formatKgs(item.price_from)} {t.sections.currency}
                  </div>
                  <div className="font-serif text-xl text-[#0F1D2E]">{itemFields.name}</div>
                </button>
              );
            })}
          </div>
        </EditorialReveal>
      </div>
    </div>
  );
}
