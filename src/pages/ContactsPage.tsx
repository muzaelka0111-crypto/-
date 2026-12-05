import { Mail, MapPin, MessageCircle, Phone, Clock, Instagram } from 'lucide-react';
import type { ClinicSettings, Language } from '../types.ts';
import { getTranslation } from '../i18n/translations.ts';
import { buildWhatsAppUrl, getSettingsLocale } from '../utils/locale.ts';
import { ClinicMap } from '../components/ClinicMap.tsx';
import { ClinicImage } from '../components/ClinicImage.tsx';
import { CallbackForm } from '../components/CallbackForm.tsx';
import { PageHero } from '../components/PageHero.tsx';
import { EditorialReveal, HairlineRule, ParallaxFrame } from '../components/EditorialMotion.tsx';

interface ContactsPageProps {
  lang: Language;
  settings: ClinicSettings;
}

export function ContactsPage({ lang, settings }: ContactsPageProps) {
  const t = getTranslation(lang);
  const loc = getSettingsLocale(settings, lang);
  const waUrl = buildWhatsAppUrl(settings.whatsapp, `Здравствуйте! Пишу с страницы контактов ${settings.clinic_name}.`);

  return (
    <div className="bg-[#FAF9F6]">
      <PageHero
        eyebrow={settings.city}
        title={t.contactsPage.title}
        subtitle={t.contactsPage.subtitle}
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-20 lg:space-y-24">
        {/* Info + Interactive Map */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <EditorialReveal className="lg:col-span-5 luxury-card rounded-2xl border border-[#E5E0D5] bg-white p-8 sm:p-10 flex flex-col justify-between space-y-7">
            <div className="space-y-6">
              <div className="flex items-start gap-3.5">
                <MapPin className="w-5 h-5 text-[#B5945B] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs text-[#6B7280]">{t.contactsPage.addressLabel}</div>
                  <div className="text-base font-medium text-[#0F1D2E] mt-0.5">{loc.address}</div>
                  <div className="text-xs text-[#6B7280] mt-1 tabular-nums">
                    {settings.lat.toFixed(4)}, {settings.lng.toFixed(4)}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Phone className="w-5 h-5 text-[#B5945B] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs text-[#6B7280]">{t.contactsPage.phoneLabel}</div>
                  <a
                    href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                    className="text-base font-medium text-[#0F1D2E] hover:text-[#8F713D] mt-0.5 block tabular-nums"
                  >
                    {settings.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Clock className="w-5 h-5 text-[#B5945B] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs text-[#6B7280]">{t.contactsPage.hoursLabel}</div>
                  <div className="text-sm text-[#1F2937] mt-0.5">{loc.hours}</div>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Mail className="w-5 h-5 text-[#B5945B] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs text-[#6B7280]">{t.contactsPage.emailLabel}</div>
                  <a href={`mailto:${settings.email}`} className="text-sm text-[#0F1D2E] hover:text-[#8F713D] mt-0.5 block">
                    {settings.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Instagram className="w-5 h-5 text-[#B5945B] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs text-[#6B7280]">Instagram</div>
                  <div className="text-sm text-[#0F1D2E] mt-0.5">{settings.instagram}</div>
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-[#E5E0D5] flex flex-wrap gap-3">
              <a
                href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-[#0F1D2E] text-white text-xs font-medium hover:bg-[#192D46] transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#DFCEAE]" />
                {t.formCommon.callNow}
              </a>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-md border border-[#E5E0D5] bg-[#FAF9F6] text-[#0F1D2E] text-xs font-medium hover:border-[#B5945B] transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#B5945B]" />
                WhatsApp
              </a>
            </div>
          </EditorialReveal>

          <EditorialReveal delay={0.1} className="lg:col-span-7">
            <ClinicMap settings={settings} lang={lang} />
          </EditorialReveal>
        </div>

        <HairlineRule />

        {/* Entrance Photos & Feedback Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <EditorialReveal className="lg:col-span-6 space-y-5">
            <h2 className="font-serif text-3xl text-[#0F1D2E]">{t.contactsPage.entranceTitle}</h2>
            <div className="relative aspect-[16/10] rounded-2xl overflow-hidden border border-[#E5E0D5] bg-[#EFECE6] shadow-[0_18px_45px_-22px_rgba(15,29,46,0.2)]">
              <ParallaxFrame offset={18} className="w-full h-full">
                <ClinicImage
                  src="/src/assets/images/clinic_reception_lobby_1796221589670.jpg"
                  alt={t.contactsPage.entranceTitle}
                  className="w-full h-full object-cover"
                />
              </ParallaxFrame>
              <div className="absolute inset-2.5 rounded-xl ring-1 ring-inset ring-white/25 pointer-events-none" aria-hidden="true" />
            </div>
            <p className="text-sm text-[#4B5563] leading-relaxed">{t.contactsPage.entranceCaption}</p>
          </EditorialReveal>

          <EditorialReveal delay={0.08} className="lg:col-span-6 luxury-card rounded-2xl border border-[#E5E0D5] bg-white p-8 sm:p-10 space-y-6">
            <h2 className="font-serif text-3xl text-[#0F1D2E]">{t.contactsPage.feedbackTitle}</h2>
            <CallbackForm lang={lang} source="contact" />
          </EditorialReveal>
        </div>
      </div>
    </div>
  );
}
