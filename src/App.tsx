import { useCallback, useEffect, useState } from 'react';
import { Phone } from 'lucide-react';
import type { BeforeAfterCase, ClinicSettings, DoctorItem, Language, ReviewItem, ServiceItem } from './types.ts';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { ChatbotWidget } from './components/ChatbotWidget.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { ServicesPage } from './pages/ServicesPage.tsx';
import { ServiceDetailPage } from './pages/ServiceDetailPage.tsx';
import { DoctorsPage } from './pages/DoctorsPage.tsx';
import { PricesPage } from './pages/PricesPage.tsx';
import { WorksPage } from './pages/WorksPage.tsx';
import { Models3DPage } from './pages/Models3DPage.tsx';
import { ReviewsPage } from './pages/ReviewsPage.tsx';
import { BookingPage } from './pages/BookingPage.tsx';
import { ContactsPage } from './pages/ContactsPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { PayPage } from './pages/PayPage.tsx';

export default function App() {
  const [lang, setLang] = useState<Language>('ru');
  const [locationUrl, setLocationUrl] = useState(() => window.location.pathname + window.location.search);
  const [settings, setSettings] = useState<ClinicSettings | null>(null);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [cases, setCases] = useState<BeforeAfterCase[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const loadClinicData = useCallback(async () => {
    try {
      const res = await fetch('/api/clinic');
      if (!res.ok) return;
      const data = await res.json();
      setSettings(data.settings);
      setServices(data.services || []);
      setDoctors(data.doctors || []);
      setCases(data.cases || []);
      setReviews(data.reviews || []);
    } catch {
      // Keep UI resilient
    }
  }, []);

  useEffect(() => {
    loadClinicData();
  }, [loadClinicData]);

  useEffect(() => {
    const onPop = () => setLocationUrl(window.location.pathname + window.location.search);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Listen for Google Maps Platform Demo Key quota exhaustion events
  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Sync SEO title, GSC verification meta, and Google Analytics when configured in Admin
  useEffect(() => {
    if (!settings) return;
    document.documentElement.lang = lang;
    document.title = `${settings.clinic_name} — ${
      lang === 'ky'
        ? 'Бишкектеги премиум стоматология'
        : lang === 'en'
          ? 'Luxury Dental Clinic in Bishkek'
          : 'Премиальная стоматология в Бишкеке'
    }`;

    if (settings.gsc_verification) {
      let meta = document.querySelector('meta[name="google-site-verification"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'google-site-verification');
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', settings.gsc_verification);
    }

    if (settings.ga_measurement_id && /^G-[A-Z0-9]+$/i.test(settings.ga_measurement_id)) {
      const existing = document.getElementById('clinic-ga-script');
      if (!existing) {
        const script = document.createElement('script');
        script.id = 'clinic-ga-script';
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(settings.ga_measurement_id)}`;
        document.head.appendChild(script);
      }
    }
  }, [settings, lang]);

  const navigate = useCallback((nextPath: string) => {
    if (nextPath !== window.location.pathname + window.location.search) {
      window.history.pushState({}, '', nextPath);
      setLocationUrl(nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  if (!settings) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center">
        <div className="font-serif text-2xl tracking-[0.08em] text-[#0F1D2E]">AURA DENTAL</div>
      </div>
    );
  }

  const [rawPathname, searchStr = ''] = locationUrl.split('?');
  const pathname = rawPathname.length > 1 ? rawPathname.replace(/\/+$/, '') : rawPathname;
  const searchParams = new URLSearchParams(searchStr);

  const renderPage = () => {
    if (pathname === '/' || pathname === '') {
      return (
        <HomePage
          lang={lang}
          settings={settings}
          services={services}
          doctors={doctors}
          cases={cases}
          onNavigate={navigate}
        />
      );
    }
    if (pathname === '/about') {
      return <AboutPage lang={lang} settings={settings} onNavigate={navigate} />;
    }
    if (pathname === '/services') {
      return <ServicesPage lang={lang} services={services} onNavigate={navigate} />;
    }
    if (pathname.startsWith('/services/')) {
      const slug = pathname.replace('/services/', '').trim();
      const matched = services.find((s) => s.slug === slug);
      const others = services.filter((s) => s.slug !== slug);
      return (
        <ServiceDetailPage lang={lang} service={matched} otherServices={others} onNavigate={navigate} />
      );
    }
    if (pathname === '/doctors') {
      return <DoctorsPage lang={lang} doctors={doctors} onNavigate={navigate} />;
    }
    if (pathname === '/prices') {
      return <PricesPage lang={lang} services={services} onNavigate={navigate} />;
    }
    if (pathname === '/works') {
      return <WorksPage lang={lang} cases={cases} onNavigate={navigate} />;
    }
    if (pathname === '/models') {
      return <Models3DPage lang={lang} onNavigate={navigate} />;
    }
    if (pathname === '/reviews') {
      return <ReviewsPage lang={lang} reviews={reviews} settings={settings} />;
    }
    if (pathname === '/booking') {
      const initialServiceSlug = searchParams.get('service') || undefined;
      const docParam = searchParams.get('doctor');
      const initialDoctorId = docParam ? Number(docParam) : null;
      return (
        <BookingPage
          lang={lang}
          settings={settings}
          services={services}
          doctors={doctors}
          initialServiceSlug={initialServiceSlug}
          initialDoctorId={initialDoctorId}
        />
      );
    }
    if (pathname === '/pay') {
      return (
        <PayPage
          lang={lang}
          bookingCode={searchParams.get('booking') || undefined}
          sessionId={searchParams.get('session_id') || undefined}
          canceled={searchParams.has('canceled')}
        />
      );
    }
    if (pathname === '/contacts') {
      return <ContactsPage lang={lang} settings={settings} />;
    }
    if (pathname === '/admin') {
      return <AdminPage onClinicUpdated={loadClinicData} />;
    }
    return (
      <HomePage
        lang={lang}
        settings={settings}
        services={services}
        doctors={doctors}
        cases={cases}
        onNavigate={navigate}
      />
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#111827]">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Header
        currentPath={pathname}
        onNavigate={navigate}
        lang={lang}
        onChangeLang={setLang}
        settings={settings}
      />

      <main className="flex-1">{renderPage()}</main>

      <Footer onNavigate={navigate} lang={lang} settings={settings} services={services} />

      {/* Mobile quick-call action (bottom-left, compact to stay under 15% sticky height cap) */}
      <a
        href={`tel:${settings.phone.replace(/\s+/g, '')}`}
        aria-label="Позвонить в клинику"
        className="md:hidden fixed bottom-4 left-4 z-40 w-11 h-11 rounded-full bg-white border border-[#E5E0D5] shadow-lg flex items-center justify-center text-[#0F1D2E]"
      >
        <Phone className="w-4 h-4 text-[#B5945B]" />
      </a>

      <ChatbotWidget settings={settings} lang={lang} onNavigate={navigate} />
    </div>
  );
}
