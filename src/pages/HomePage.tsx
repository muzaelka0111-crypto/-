import { ArrowRight, Check, MessageCircle, Phone } from 'lucide-react';
import type { BeforeAfterCase, ClinicSettings, DoctorItem, Language, ServiceItem } from '../types.ts';
import { getTranslation } from '../i18n/translations.ts';
import { buildWhatsAppUrl, formatKgs, getDoctorFields, getServiceFields, getSettingsLocale } from '../utils/locale.ts';
import { ClinicImage } from '../components/ClinicImage.tsx';
import { CallbackForm } from '../components/CallbackForm.tsx';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider.tsx';
import { Dental3DViewer } from '../components/Dental3DViewer.tsx';
import { EditorialReveal, HairlineRule, ParallaxFrame } from '../components/EditorialMotion.tsx';

interface HomePageProps {
  lang: Language;
  settings: ClinicSettings;
  services: ServiceItem[];
  doctors: DoctorItem[];
  cases: BeforeAfterCase[];
  onNavigate: (path: string) => void;
}

export function HomePage({ lang, settings, services, doctors, cases, onNavigate }: HomePageProps) {
  const t = getTranslation(lang);
  const loc = getSettingsLocale(settings, lang);
  const waUrl = buildWhatsAppUrl(
    settings.whatsapp,
    lang === 'ky'
      ? `Саламатсызбы! ${settings.clinic_name} клиникасына консультацияга жазылгым келет.`
      : `Здравствуйте! Хочу записаться на консультацию в ${settings.clinic_name}.`
  );

  const featuredServices = services.slice(0, 6);
  const marqueeService = featuredServices[0];
  const secondaryServices = featuredServices.slice(1, 6);

  return (
    <div>
      {/* 1. Hero Section — Luxury Minimalist Opening */}
      <section className="relative luxury-hero-glow bg-[#FAF9F6] pt-14 pb-20 lg:pt-24 lg:pb-28 overflow-hidden">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
            <EditorialReveal
              immediate
              y={14}
              className="lg:col-span-6 flex flex-col justify-center space-y-8 py-2"
            >
              <div className="flex items-center gap-3.5 text-xs font-medium tracking-[0.16em] uppercase text-[#8F713D]">
                <span className="w-7 h-px bg-[#B5945B]" aria-hidden="true" />
                <span>{t.hero.eyebrow}</span>
              </div>

              <h1 className="font-serif text-[clamp(2.75rem,4.9vw,4.55rem)] leading-[1.03] font-medium text-[#0F1D2E]">
                {t.hero.title}
              </h1>

              <p className="text-base sm:text-[1.1rem] leading-[1.7] text-[#4B5563] max-w-xl">
                {t.hero.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('/booking')}
                  className="inline-flex items-center gap-2.5 px-8 py-4 rounded-md bg-[#0F1D2E] text-white text-sm font-medium hover:bg-[#192D46] shadow-[0_6px_18px_rgba(15,29,46,0.16)] transition-all duration-200 cursor-pointer whitespace-nowrap"
                >
                  {t.hero.primaryCta}
                  <ArrowRight className="w-4 h-4 text-[#DFCEAE]" />
                </button>

                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-md border border-[#D4CEC1] bg-white/90 text-[#0F1D2E] text-sm font-medium hover:border-[#B5945B] hover:bg-white transition-all duration-200 whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-[#B5945B]" />
                  {t.hero.secondaryCta}
                </a>
              </div>

              <div className="pt-6 border-t border-[#E5E0D5] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#4B5563]">
                <a
                  href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1.5 text-[#0F1D2E] font-medium hover:text-[#8F713D] tabular-nums transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-[#B5945B]" />
                  {settings.phone}
                </a>
                <span aria-hidden="true" className="text-[#B5945B]">·</span>
                <span>{loc.address}</span>
              </div>
            </EditorialReveal>

            <EditorialReveal
              immediate
              delay={0.12}
              y={18}
              className="lg:col-span-6"
            >
              <div className="relative h-[380px] sm:h-[480px] lg:h-full min-h-[470px] rounded-2xl overflow-hidden border border-[#E5E0D5] bg-[#EFECE6] shadow-[0_28px_70px_-28px_rgba(15,29,46,0.24)]">
                <ParallaxFrame offset={24} className="w-full h-full">
                  <ClinicImage
                    src="/src/assets/images/hero_dental_suite_1796221588706.jpg"
                    alt={`${settings.clinic_name} — ${t.hero.title}`}
                    className="w-full h-full object-cover"
                  />
                </ParallaxFrame>
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#0F1D2E]/75 via-[#0F1D2E]/10 to-transparent pointer-events-none"
                  aria-hidden="true"
                />
                <div className="absolute inset-3.5 rounded-xl ring-1 ring-inset ring-white/25 pointer-events-none" aria-hidden="true" />
                <div className="absolute bottom-7 left-7 right-7 flex items-end justify-between gap-4 text-white pointer-events-none">
                  <div>
                    <div className="text-[11px] tracking-[0.16em] uppercase text-[#DFCEAE]">
                      {settings.city}
                    </div>
                    <div className="font-serif text-xl sm:text-2xl font-medium mt-0.5">
                      {settings.clinic_name}
                    </div>
                  </div>
                  <div className="hidden sm:block text-right text-xs text-white/85">
                    {loc.hours}
                  </div>
                </div>
              </div>
            </EditorialReveal>
          </div>

          {/* 4-column architectural strip below hero */}
          <EditorialReveal delay={0.18} y={14}>
            <div className="mt-14 lg:mt-20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#E5E0D5] rounded-2xl bg-white shadow-[0_14px_40px_-20px_rgba(15,29,46,0.1)] overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-[#E5E0D5]">
              <button
                type="button"
                onClick={() => onNavigate('/contacts')}
                className="p-6 sm:p-7 text-left hover:bg-[#FAF9F6] transition-colors cursor-pointer group"
              >
                <div className="text-[11px] uppercase tracking-[0.1em] text-[#8F713D] mb-2">{t.hero.stripLocationLabel}</div>
                <div className="text-sm font-medium text-[#0F1D2E] flex items-center justify-between gap-2">
                  <span>{loc.address}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#B5945B] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
              <div className="p-6 sm:p-7">
                <div className="text-[11px] uppercase tracking-[0.1em] text-[#8F713D] mb-2">{t.hero.stripHoursLabel}</div>
                <div className="text-sm font-medium text-[#0F1D2E]">{loc.hours}</div>
              </div>
              <div className="p-6 sm:p-7">
                <div className="text-[11px] uppercase tracking-[0.1em] text-[#8F713D] mb-2">{t.hero.stripDirectionsLabel}</div>
                <div className="text-sm font-medium text-[#0F1D2E]">{t.hero.stripDirectionsValue}</div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/booking')}
                className="p-6 sm:p-7 text-left bg-[#0F1D2E] hover:bg-[#192D46] text-white transition-colors cursor-pointer group"
              >
                <div className="text-[11px] uppercase tracking-[0.1em] text-[#DFCEAE] mb-2">{t.hero.stripBookingLabel}</div>
                <div className="text-sm font-medium flex items-center justify-between gap-2">
                  <span>{t.hero.stripBookingValue}</span>
                  <ArrowRight className="w-4 h-4 text-[#DFCEAE] group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* 2. Featured Services — Asymmetric Editorial Bento Showcase */}
      <section className="py-24 lg:py-32 bg-white border-t border-[#E5E0D5]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <EditorialReveal className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-14 lg:mb-16">
            <div className="max-w-2xl space-y-4">
              <div className="flex items-center gap-3.5 text-xs font-medium tracking-[0.16em] uppercase text-[#8F713D]">
                <span className="w-7 h-px bg-[#B5945B]" aria-hidden="true" />
                <span>{t.nav.services}</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.95rem] leading-[1.08] font-medium text-[#0F1D2E]">
                {t.sections.servicesTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#4B5563] leading-[1.7] max-w-xl">
                {t.sections.servicesSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/services')}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#0F1D2E] hover:text-[#8F713D] border-b border-[#0F1D2E] hover:border-[#8F713D] pb-1 transition-colors self-start md:self-auto cursor-pointer whitespace-nowrap"
            >
              {t.sections.viewAllServices}
              <ArrowRight className="w-4 h-4" />
            </button>
          </EditorialReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8">
            {marqueeService && (() => {
              const sf = getServiceFields(marqueeService, lang);
              return (
                <EditorialReveal key={marqueeService.id} className="md:col-span-2">
                  <article className="h-full group luxury-card rounded-2xl border border-[#E5E0D5] bg-[#FAF9F6] overflow-hidden grid grid-cols-1 sm:grid-cols-12 hover:border-[#B5945B]">
                    <div className="sm:col-span-7 relative min-h-[260px] sm:min-h-[340px] overflow-hidden bg-[#EFECE6]">
                      <ClinicImage
                        src={marqueeService.image_url}
                        alt={sf.name}
                        className="w-full h-full object-cover editorial-image-zoom"
                      />
                    </div>
                    <div className="sm:col-span-5 p-7 sm:p-9 flex flex-col justify-between space-y-6">
                      <div className="space-y-3.5">
                        <div className="text-xs font-medium text-[#8F713D] tabular-nums">
                          01 · {t.sections.fromPrice} {formatKgs(marqueeService.price_from)} {t.sections.currency}
                        </div>
                        <h3 className="font-serif text-2xl sm:text-3xl font-medium text-[#0F1D2E] leading-tight">
                          <a
                            href={`/services/${marqueeService.slug}`}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigate(`/services/${marqueeService.slug}`);
                            }}
                            className="hover:text-[#8F713D] transition-colors"
                          >
                            {sf.name}
                          </a>
                        </h3>
                        <p className="text-sm text-[#4B5563] leading-[1.65]">{sf.shortDesc}</p>
                      </div>
                      <div className="pt-4 border-t border-[#E5E0D5] flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/services/${marqueeService.slug}`)}
                          className="text-xs font-medium text-[#0F1D2E] hover:text-[#8F713D] cursor-pointer whitespace-nowrap"
                        >
                          {t.sections.details}
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate(`/booking?service=${marqueeService.slug}`)}
                          className="text-xs font-medium px-4 py-2 rounded-md bg-[#0F1D2E] text-white hover:bg-[#192D46] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {t.nav.bookCta}
                        </button>
                      </div>
                    </div>
                  </article>
                </EditorialReveal>
              );
            })()}

            {secondaryServices.map((srv, idx) => {
              const sf = getServiceFields(srv, lang);
              return (
                <EditorialReveal key={srv.id} delay={Math.min(idx * 0.06, 0.24)}>
                  <article className="h-full group luxury-card rounded-2xl border border-[#E5E0D5] bg-[#FAF9F6] overflow-hidden flex flex-col justify-between hover:border-[#B5945B]">
                    <div>
                      <div className="aspect-[16/10] overflow-hidden bg-[#EFECE6]">
                        <ClinicImage
                          src={srv.image_url}
                          alt={sf.name}
                          className="w-full h-full object-cover editorial-image-zoom"
                        />
                      </div>
                      <div className="p-7 space-y-3">
                        <div className="text-xs text-[#8F713D] font-medium tabular-nums">
                          {String(idx + 2).padStart(2, '0')} · {t.sections.fromPrice} {formatKgs(srv.price_from)} {t.sections.currency}
                        </div>
                        <h3 className="font-serif text-2xl font-medium text-[#0F1D2E]">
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
                        </h3>
                        <p className="text-sm text-[#4B5563] leading-[1.65]">{sf.shortDesc}</p>
                      </div>
                    </div>
                    <div className="px-7 pb-7 pt-4 flex items-center justify-between gap-4 border-t border-[#E5E0D5]/70">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/services/${srv.slug}`)}
                        className="text-xs font-medium text-[#0F1D2E] hover:text-[#8F713D] cursor-pointer whitespace-nowrap"
                      >
                        {t.sections.details}
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate(`/booking?service=${srv.slug}`)}
                        className="text-xs font-medium px-4 py-2 rounded-md bg-[#0F1D2E] text-white hover:bg-[#192D46] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {t.nav.bookCta}
                      </button>
                    </div>
                  </article>
                </EditorialReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Why Choose Us — Midnight Navy Architectural Sanctuary Band */}
      <section className="navy-editorial-band text-white py-24 lg:py-32">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-16 items-start">
            <EditorialReveal className="lg:col-span-5 space-y-6">
              <div className="flex items-center gap-3.5 text-xs font-medium tracking-[0.16em] uppercase text-[#DFCEAE]">
                <span className="w-7 h-px bg-[#B5945B]" aria-hidden="true" />
                <span>{settings.clinic_name}</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.95rem] font-medium text-white leading-[1.08]">
                {t.sections.whyUsTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#CBD5E1] leading-[1.7]">
                {t.sections.whyUsSubtitle}
              </p>
              <div className="pt-4">
                <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-white/15 bg-[#16273B] shadow-[0_24px_50px_-20px_rgba(0,0,0,0.5)]">
                  <ParallaxFrame offset={20} className="w-full h-full">
                    <ClinicImage
                      src="/src/assets/images/clinic_reception_lobby_1796221589670.jpg"
                      alt={settings.clinic_name}
                      className="w-full h-full object-cover"
                    />
                  </ParallaxFrame>
                  <div className="absolute inset-3 rounded-xl ring-1 ring-inset ring-white/20 pointer-events-none" aria-hidden="true" />
                </div>
              </div>
            </EditorialReveal>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-9">
              {t.advantages.map((adv, idx) => (
                <EditorialReveal
                  key={idx}
                  delay={Math.min((idx % 4) * 0.05, 0.2)}
                  className="pt-6 border-t border-white/15 hover:border-[#B5945B]/70 transition-colors space-y-2"
                >
                  <div className="text-xs font-medium text-[#DFCEAE] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}.
                  </div>
                  <h3 className="font-serif text-xl sm:text-[1.4rem] font-medium text-white tracking-normal">
                    {adv.title}
                  </h3>
                  <p className="text-sm text-[#CBD5E1] leading-[1.65]">{adv.desc}</p>
                </EditorialReveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Doctors Spotlight — Editorial Portrait Gallery */}
      <section className="py-24 lg:py-32 bg-white border-b border-[#E5E0D5]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <EditorialReveal className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-14 lg:mb-16">
            <div className="max-w-2xl space-y-4">
              <div className="flex items-center gap-3.5 text-xs font-medium tracking-[0.16em] uppercase text-[#8F713D]">
                <span className="w-7 h-px bg-[#B5945B]" aria-hidden="true" />
                <span>{t.nav.doctors}</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.95rem] leading-[1.08] font-medium text-[#0F1D2E]">
                {t.sections.doctorsTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#4B5563] leading-[1.7] max-w-xl">
                {t.sections.doctorsSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/doctors')}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#0F1D2E] hover:text-[#8F713D] border-b border-[#0F1D2E] hover:border-[#8F713D] pb-1 transition-colors self-start md:self-auto cursor-pointer whitespace-nowrap"
            >
              {t.sections.allDoctors}
              <ArrowRight className="w-4 h-4" />
            </button>
          </EditorialReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7 lg:gap-8">
            {doctors.slice(0, 4).map((doc, idx) => {
              const df = getDoctorFields(doc, lang);
              return (
                <EditorialReveal key={doc.id} delay={idx * 0.06}>
                  <article className="h-full group luxury-card rounded-2xl border border-[#E5E0D5] bg-[#FAF9F6] overflow-hidden flex flex-col justify-between hover:border-[#B5945B]">
                    <div>
                      <div className="relative aspect-[3/4] overflow-hidden bg-[#EFECE6]">
                        <ClinicImage
                          src={doc.photo_url}
                          alt={doc.name}
                          className="w-full h-full object-cover object-top editorial-image-zoom"
                        />
                        <div
                          className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0F1D2E]/40 to-transparent pointer-events-none"
                          aria-hidden="true"
                        />
                      </div>
                      <div className="p-6 space-y-2.5">
                        <div className="text-xs font-medium text-[#8F713D]">{df.specialty}</div>
                        <h3 className="font-serif text-xl sm:text-2xl font-medium text-[#0F1D2E]">{doc.name}</h3>
                        <p className="text-sm text-[#4B5563] leading-[1.6] line-clamp-3">{df.directions}</p>
                        {doc.experience && (
                          <div className="text-xs text-[#6B7280] pt-1">
                            {t.doctorsPage.experience}: {doc.experience}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="px-6 pb-6 pt-2">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/booking?doctor=${doc.id}`)}
                        className="w-full py-3 px-4 rounded-md border border-[#0F1D2E] text-sm font-medium text-[#0F1D2E] bg-white hover:bg-[#0F1D2E] hover:text-white transition-colors cursor-pointer"
                      >
                        {t.sections.bookWithDoctor}
                      </button>
                    </div>
                  </article>
                </EditorialReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4.5 Interactive 3D Dental Sketches & Side-View Studio */}
      <section className="py-24 lg:py-32 bg-[#FAF9F6] border-b border-[#E5E0D5]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <EditorialReveal className="flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div className="max-w-2xl space-y-4">
              <div className="flex items-center gap-3.5 text-xs font-medium tracking-[0.16em] uppercase text-[#8F713D]">
                <span className="w-7 h-px bg-[#B5945B]" aria-hidden="true" />
                <span>{t.models3d.eyebrow}</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.85rem] leading-[1.08] font-medium text-[#0F1D2E]">
                {t.models3d.title}
              </h2>
              <p className="text-sm sm:text-base text-[#4B5563] leading-[1.7] max-w-xl">
                {t.models3d.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/models')}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#0F1D2E] hover:text-[#8F713D] border-b border-[#0F1D2E] hover:border-[#8F713D] pb-1 transition-colors self-start md:self-auto cursor-pointer whitespace-nowrap"
            >
              {t.models3d.openStudioCta}
              <ArrowRight className="w-4 h-4" />
            </button>
          </EditorialReveal>

          <Dental3DViewer
            lang={lang}
            compact
            onBookService={(slug) => onNavigate(`/booking?service=${slug}`)}
          />
        </div>
      </section>

      {/* 5. Before & After Showcase + Split Concierge Consultation */}
      <section className="py-24 lg:py-32 luxury-hero-glow bg-[#FAF9F6]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-24 lg:space-y-32">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
            <EditorialReveal className="lg:col-span-5 space-y-5">
              <div className="flex items-center gap-3.5 text-xs font-medium tracking-[0.16em] uppercase text-[#8F713D]">
                <span className="w-7 h-px bg-[#B5945B]" aria-hidden="true" />
                <span>{t.nav.works}</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.95rem] leading-[1.08] font-medium text-[#0F1D2E]">
                {t.sections.worksTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#4B5563] leading-[1.7]">
                {t.sections.worksSubtitle}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('/works')}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-md bg-[#0F1D2E] text-white text-sm font-medium hover:bg-[#192D46] shadow-[0_4px_14px_rgba(15,29,46,0.16)] transition-all cursor-pointer"
                >
                  {t.sections.allWorks}
                  <ArrowRight className="w-4 h-4 text-[#DFCEAE]" />
                </button>
              </div>
            </EditorialReveal>

            <EditorialReveal delay={0.1} className="lg:col-span-7">
              {cases.length > 0 ? (
                <BeforeAfterSlider
                  beforeImage={cases[0].before_image}
                  afterImage={cases[0].after_image}
                  beforeLabel={t.worksPage.beforeLabel}
                  afterLabel={t.worksPage.afterLabel}
                  title={cases[0].title_ru}
                />
              ) : (
                <div className="luxury-card p-7 sm:p-9 rounded-2xl border border-[#E5E0D5] bg-white grid grid-cols-1 sm:grid-cols-2 gap-7 items-center">
                  <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#EFECE6]">
                    <ParallaxFrame offset={16} className="w-full h-full">
                      <ClinicImage
                        src="/src/assets/images/aesthetic_smile_portrait_1796221591407.jpg"
                        alt={t.sections.worksTitle}
                        className="w-full h-full object-cover"
                      />
                    </ParallaxFrame>
                  </div>
                  <div className="space-y-3.5">
                    <div className="font-serif text-2xl text-[#0F1D2E]">{t.worksPage.emptyTitle}</div>
                    <p className="text-sm text-[#4B5563] leading-[1.65]">{t.worksPage.emptyDesc}</p>
                    <div className="flex flex-wrap gap-2 text-xs text-[#8F713D] pt-1">
                      <span className="inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        {t.worksPage.categories.veneers}
                      </span>
                      <span>·</span>
                      <span>{t.worksPage.categories.implants}</span>
                      <span>·</span>
                      <span>{t.worksPage.categories.orthodontics}</span>
                    </div>
                  </div>
                </div>
              )}
            </EditorialReveal>
          </div>

          <HairlineRule />

          {/* Architectural Split Consultation Panel */}
          <EditorialReveal>
            <div className="rounded-2xl border border-[#E5E0D5] bg-white overflow-hidden shadow-[0_24px_60px_-28px_rgba(15,29,46,0.16)] grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-5 navy-editorial-band text-white p-9 sm:p-11 lg:p-14 flex flex-col justify-between space-y-10">
                <div className="space-y-4">
                  <div className="flex items-center gap-3.5 text-xs font-medium tracking-[0.16em] uppercase text-[#DFCEAE]">
                    <span className="w-7 h-px bg-[#B5945B]" aria-hidden="true" />
                    <span>{settings.clinic_name}</span>
                  </div>
                  <h2 className="font-serif text-3xl sm:text-4xl font-medium text-white">
                    {t.sections.consultationTitle}
                  </h2>
                  <p className="text-sm sm:text-base text-[#CBD5E1] leading-[1.7]">
                    {t.sections.consultationSubtitle}
                  </p>
                </div>
                <div className="pt-6 border-t border-white/15 space-y-2.5 text-sm">
                  <div className="font-medium text-[#DFCEAE] tabular-nums">{settings.phone}</div>
                  <div className="text-[#CBD5E1]">{loc.address}</div>
                  <div className="text-xs text-[#94A3B8]">{loc.hours}</div>
                </div>
              </div>
              <div className="lg:col-span-7 p-9 sm:p-11 lg:p-14 bg-white flex flex-col justify-center">
                <CallbackForm lang={lang} source="callback" />
              </div>
            </div>
          </EditorialReveal>
        </div>
      </section>
    </div>
  );
}
