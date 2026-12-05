import type { ClinicSettings, Language, ServiceItem } from '../types.ts';
import { getTranslation } from '../i18n/translations.ts';
import { buildWhatsAppUrl, getServiceFields, getSettingsLocale } from '../utils/locale.ts';

interface FooterProps {
  onNavigate: (path: string) => void;
  lang: Language;
  settings: ClinicSettings;
  services: ServiceItem[];
}

export function Footer({ onNavigate, lang, settings, services }: FooterProps) {
  const t = getTranslation(lang);
  const loc = getSettingsLocale(settings, lang);
  const waUrl = buildWhatsAppUrl(settings.whatsapp, `Здравствуйте! Обращаюсь с сайта ${settings.clinic_name}.`);

  const navLinks = [
    { path: '/', label: t.nav.home },
    { path: '/about', label: t.nav.about },
    { path: '/services', label: t.nav.services },
    { path: '/doctors', label: t.nav.doctors },
    { path: '/works', label: t.nav.works },
    { path: '/models', label: t.nav.models },
    { path: '/prices', label: t.nav.prices },
    { path: '/reviews', label: t.nav.reviews },
    { path: '/booking', label: t.nav.booking },
    { path: '/contacts', label: t.nav.contacts },
  ];

  return (
    <footer className="relative navy-editorial-band text-[#E5E0D5]">
      <div className="h-px w-full bg-gradient-to-r from-transparent via-[#B5945B]/55 to-transparent" aria-hidden="true" />
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-18 lg:py-24">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-14 pb-16 border-b border-white/10">
          <div className="space-y-4">
            <div className="font-serif text-2xl sm:text-3xl font-semibold tracking-[0.08em] text-white">
              {settings.clinic_name}
            </div>
            <div className="w-10 h-px bg-[#B5945B]/70" aria-hidden="true" />
            <p className="text-sm leading-relaxed text-[#CBD5E1]">{loc.address}</p>
            <p className="text-xs leading-relaxed text-[#94A3B8]">{loc.hours}</p>
            <p className="text-xs leading-relaxed text-[#94A3B8] pt-1">{t.footer.privacyNote}</p>
          </div>

          <div>
            <h3 className="font-sans text-xs font-semibold tracking-wider text-[#DFCEAE] mb-4">
              {t.footer.navigation}
            </h3>
            <ul className="space-y-2.5 text-sm">
              {navLinks.map((link) => (
                <li key={link.path}>
                  <a
                    href={link.path}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(link.path);
                    }}
                    className="text-[#CBD5E1] hover:text-white transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-sans text-xs font-semibold tracking-wider text-[#DFCEAE] mb-4">
              {t.footer.servicesCol}
            </h3>
            <ul className="space-y-2.5 text-sm">
              {services.slice(0, 7).map((srv) => {
                const sf = getServiceFields(srv, lang);
                return (
                  <li key={srv.id}>
                    <a
                      href={`/services/${srv.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/services/${srv.slug}`);
                      }}
                      className="text-[#CBD5E1] hover:text-white transition-colors"
                    >
                      {sf.name}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="space-y-3 text-sm">
            <h3 className="font-sans text-xs font-semibold tracking-wider text-[#DFCEAE] mb-4">
              {t.footer.contactsCol}
            </h3>
            <div>
              <a
                href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                className="text-white font-medium hover:text-[#DFCEAE] transition-colors tabular-nums"
              >
                {settings.phone}
              </a>
            </div>
            <div>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#CBD5E1] hover:text-white transition-colors"
              >
                WhatsApp · +{settings.whatsapp}
              </a>
            </div>
            <div className="text-[#CBD5E1]">Instagram · {settings.instagram}</div>
            <div>
              <a href={`mailto:${settings.email}`} className="text-[#CBD5E1] hover:text-white transition-colors">
                {settings.email}
              </a>
            </div>
            <div className="pt-3">
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/admin');
                }}
                className="text-xs text-[#94A3B8] hover:text-[#DFCEAE] transition-colors underline underline-offset-4"
              >
                {t.footer.adminLink}
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#94A3B8]">
          <span>© {new Date().getFullYear()} {settings.clinic_name}. {settings.city}.</span>
          <span>SSL · GDPR-aligned patient data protection</span>
        </div>
      </div>
    </footer>
  );
}
