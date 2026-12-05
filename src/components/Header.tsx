import { useState } from 'react';
import { Menu, MessageCircle, Phone, X } from 'lucide-react';
import type { ClinicSettings, Language } from '../types.ts';
import { getTranslation } from '../i18n/translations.ts';
import { buildWhatsAppUrl } from '../utils/locale.ts';

interface HeaderProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  settings: ClinicSettings;
}

export function Header({ currentPath, onNavigate, lang, onChangeLang, settings }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = getTranslation(lang);

  const primaryNav = [
    { path: '/about', label: t.nav.about },
    { path: '/services', label: t.nav.services },
    { path: '/doctors', label: t.nav.doctors },
    { path: '/works', label: t.nav.works },
    { path: '/models', label: t.nav.models },
    { path: '/prices', label: t.nav.prices },
    { path: '/contacts', label: t.nav.contacts },
  ];

  const allNav = [
    { path: '/', label: t.nav.home },
    ...primaryNav,
    { path: '/reviews', label: t.nav.reviews },
    { path: '/booking', label: t.nav.booking },
  ];

  const handleLink = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  const waUrl = buildWhatsAppUrl(
    settings.whatsapp,
    lang === 'ky'
      ? `Саламатсызбы! ${settings.clinic_name} клиникасына жазылгым келет.`
      : lang === 'en'
        ? `Hello! I would like to book a dental consultation at ${settings.clinic_name}.`
        : `Здравствуйте! Хочу записаться на приём в ${settings.clinic_name}.`
  );

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6]/90 backdrop-blur-lg border-b border-[#E5E0D5]/90 shadow-[0_1px_12px_rgba(15,29,46,0.03)]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 lg:h-[74px] flex items-center justify-between gap-3 sm:gap-6 lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLink('/');
          }}
          className="font-serif text-xl sm:text-2xl font-semibold tracking-[0.08em] text-[#0F1D2E] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B5945B]"
        >
          {settings.clinic_name}
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-5 xl:gap-6 text-[13px] xl:text-[13.5px] font-medium text-[#374151]" aria-label="Main navigation">
          {primaryNav.map((item) => {
            const active = currentPath === item.path || (item.path === '/services' && currentPath.startsWith('/services/'));
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleLink(item.path);
                }}
                className={`whitespace-nowrap shrink-0 py-1.5 border-b-[1.5px] transition-colors duration-200 ${
                  active
                    ? 'text-[#0F1D2E] border-[#B5945B]'
                    : 'border-transparent text-[#4B5563] hover:text-[#0F1D2E] hover:border-[#B5945B]/60'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Language Switch, WhatsApp/Phone & Primary Action */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-0.5 border border-[#E5E0D5] rounded-md p-0.5 bg-white/90">
            {(['ru', 'ky', 'en'] as Language[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLang(code)}
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === code ? 'bg-[#0F1D2E] text-[#FAF9F6]' : 'text-[#4B5563] hover:text-[#0F1D2E]'
                }`}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>

          <a
            href={`tel:${settings.phone.replace(/\s+/g, '')}`}
            className="hidden xl:inline-flex items-center gap-1.5 text-xs font-medium text-[#0F1D2E] hover:text-[#8F713D] transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            <Phone className="w-3.5 h-3.5 text-[#B5945B]" strokeWidth={1.75} />
            {settings.phone}
          </a>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp"
            className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#E5E0D5] bg-white text-[#0F1D2E] hover:border-[#B5945B] hover:text-[#8F713D] transition-colors shrink-0"
          >
            <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
          </a>

          <button
            type="button"
            onClick={() => handleLink('/booking')}
            className="px-4 sm:px-5 py-2.5 text-xs sm:text-[13px] font-medium bg-[#0F1D2E] text-white rounded-md hover:bg-[#192D46] shadow-[0_2px_10px_rgba(15,29,46,0.14)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.nav.bookCta}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#E5E0D5] bg-white text-[#0F1D2E]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#FAF9F6] border-t border-[#E5E0D5] px-4 py-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 border border-[#E5E0D5] rounded-md p-0.5 bg-white">
              {(['ru', 'ky', 'en'] as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                    lang === code ? 'bg-[#0F1D2E] text-white' : 'text-[#4B5563]'
                  }`}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
            <a
              href={`tel:${settings.phone.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F1D2E] tabular-nums"
            >
              <Phone className="w-3.5 h-3.5 text-[#B5945B]" />
              {settings.phone}
            </a>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {allNav.map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleLink(item.path);
                }}
                className={`px-3 py-2.5 rounded-md text-sm font-medium border transition-colors ${
                  currentPath === item.path
                    ? 'bg-[#0F1D2E] text-white border-[#0F1D2E]'
                    : 'bg-white text-[#1F2937] border-[#E5E0D5]'
                }`}
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="flex gap-2 pt-2">
            <a
              href={`tel:${settings.phone.replace(/\s+/g, '')}`}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-md border border-[#0F1D2E] text-sm font-medium text-[#0F1D2E] bg-white"
            >
              <Phone className="w-4 h-4" />
              {t.formCommon.callNow}
            </a>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-md bg-[#0F1D2E] text-white text-sm font-medium"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
