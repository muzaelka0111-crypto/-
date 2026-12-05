import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Loader2, MapPin, Navigation } from 'lucide-react';
import type { ClinicSettings, Language } from '../types.ts';
import { getSettingsLocale } from '../utils/locale.ts';
import { getTranslation } from '../i18n/translations.ts';

interface ClinicMapProps {
  settings: ClinicSettings;
  lang: Language;
}

export function buildGoogleEmbedUrl(query: string, lang: Language = 'ru'): string {
  const hl = lang === 'en' ? 'en' : 'ru';
  const safeQuery = encodeURIComponent(query.trim()).replace(/!/g, '%21');
  return `https://www.google.com/maps/embed?origin=mfe&pb=!1m3!2m1!1s${safeQuery}!6i17!3m1!1s${hl}!5m1!1s${hl}`;
}

type MapProviderMode = 'google' | '2gis' | 'yandex';

interface DGMapInstance {
  remove: () => void;
  invalidateSize?: () => void;
}

interface DGApi {
  then: (callback: () => void, errorCallback?: () => void) => void;
  map: (
    element: HTMLElement,
    options: {
      center: [number, number];
      zoom: number;
      fullscreenControl?: boolean;
      zoomControl?: boolean;
    }
  ) => DGMapInstance & { addControl?: (ctrl: unknown) => void };
  control?: {
    zoom?: (options: { position: string }) => unknown;
  };
  divIcon?: (options: {
    className?: string;
    html?: string;
    iconSize?: [number, number];
    iconAnchor?: [number, number];
    popupAnchor?: [number, number];
  }) => unknown;
  marker: (
    coords: [number, number],
    options?: { icon?: unknown; title?: string }
  ) => {
    addTo: (map: DGMapInstance) => {
      bindPopup: (content: HTMLElement | string, options?: { maxWidth?: number }) => {
        openPopup: () => void;
      };
    };
  };
}

declare global {
  interface Window {
    DG?: DGApi;
  }
}

let twoGisLoaderPromise: Promise<DGApi> | null = null;

function loadTwoGisApi(): Promise<DGApi> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }
  if (twoGisLoaderPromise) return twoGisLoaderPromise;

  twoGisLoaderPromise = new Promise<DGApi>((resolve, reject) => {
    const waitForReady = () => {
      if (!window.DG || typeof window.DG.then !== 'function') {
        reject(new Error('2GIS DG API unavailable'));
        return;
      }
      window.DG.then(
        () => {
          if (window.DG) {
            resolve(window.DG);
          } else {
            reject(new Error('2GIS DG not initialized'));
          }
        },
        () => reject(new Error('2GIS script failed'))
      );
    };

    const existing = document.querySelector<HTMLScriptElement>('script[data-twogis-loader="true"]');
    if (existing) {
      if (window.DG) {
        waitForReady();
      } else {
        existing.addEventListener('load', waitForReady, { once: true });
        existing.addEventListener('error', () => reject(new Error('2GIS script load error')), { once: true });
      }
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://maps.api.2gis.ru/2.0/loader.js?pkg=full';
    script.async = true;
    script.dataset.twogisLoader = 'true';
    script.onload = waitForReady;
    script.onerror = () => {
      twoGisLoaderPromise = null;
      reject(new Error('2GIS loader failed'));
    };
    document.head.appendChild(script);
  });

  return twoGisLoaderPromise;
}

function buildPopupNode(clinicName: string, address: string, hours: string): HTMLElement {
  const wrap = document.createElement('div');
  wrap.style.cssText = 'padding:4px 2px;font-family:inherit;color:#0F1D2E;min-width:170px;max-width:230px;';

  const titleEl = document.createElement('div');
  titleEl.textContent = clinicName;
  titleEl.style.cssText = 'font-weight:600;font-size:13px;line-height:1.3;color:#0F1D2E;';
  wrap.appendChild(titleEl);

  if (address) {
    const addrEl = document.createElement('div');
    addrEl.textContent = address;
    addrEl.style.cssText = 'font-size:11.5px;line-height:1.35;color:#4B5563;margin-top:4px;';
    wrap.appendChild(addrEl);
  }

  if (hours) {
    const hoursEl = document.createElement('div');
    hoursEl.textContent = hours;
    hoursEl.style.cssText = 'font-size:11px;line-height:1.3;color:#8F713D;margin-top:3px;';
    wrap.appendChild(hoursEl);
  }

  return wrap;
}

function TwoGisInteractiveMap({
  clinicName,
  address,
  hours,
  lat,
  lng,
  lang,
  onSwitchProvider,
}: {
  clinicName: string;
  address: string;
  hours: string;
  lat: number;
  lng: number;
  lang: Language;
  onSwitchProvider: (provider: MapProviderMode) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    let mapInstance: DGMapInstance | null = null;
    setStatus('loading');

    loadTwoGisApi()
      .then((DG) => {
        if (!active || !containerRef.current) return;

        const map = DG.map(containerRef.current, {
          center: [lat, lng],
          zoom: 16,
          fullscreenControl: false,
          zoomControl: false,
        });
        mapInstance = map;

        if (DG.control?.zoom && map.addControl) {
          map.addControl(DG.control.zoom({ position: 'bottomright' }));
        }

        const customIcon = DG.divIcon
          ? DG.divIcon({
              className: 'aura-2gis-pin',
              html:
                '<div style="width:30px;height:30px;border-radius:9999px;background:#0F1D2E;border:2.5px solid #DFCEAE;box-shadow:0 6px 16px rgba(15,29,46,0.38);display:flex;align-items:center;justify-content:center;"><div style="width:9px;height:9px;border-radius:9999px;background:#DFCEAE;"></div></div>',
              iconSize: [30, 30],
              iconAnchor: [15, 15],
              popupAnchor: [0, -14],
            })
          : undefined;

        const marker = DG.marker([lat, lng], customIcon ? { icon: customIcon, title: clinicName } : { title: clinicName });
        const added = marker.addTo(map);
        const popupNode = buildPopupNode(clinicName, address, hours);
        added.bindPopup(popupNode, { maxWidth: 250 }).openPopup();

        window.setTimeout(() => {
          map.invalidateSize?.();
        }, 120);

        if (active) setStatus('ready');
      })
      .catch(() => {
        if (active) setStatus('error');
      });

    return () => {
      active = false;
      if (mapInstance) {
        try {
          mapInstance.remove();
        } catch {
          // ignore cleanup failure
        }
      }
    };
  }, [clinicName, address, hours, lat, lng]);

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full" />

      {status === 'loading' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#EFECE6]/90 text-[#0F1D2E] text-xs pointer-events-none z-10">
          <Loader2 className="w-5 h-5 animate-spin text-[#B5945B]" />
          <span>{lang === 'ky' ? '2GIS картасы жүктөлүүдө...' : lang === 'en' ? 'Loading 2GIS map...' : 'Загрузка карты 2GIS...'}</span>
        </div>
      )}

      {status === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#EFECE6] p-6 text-center z-10">
          <p className="text-sm text-[#0F1D2E] font-medium">
            {lang === 'ky'
              ? '2GIS картасын жүктөө мүмкүн болгон жок.'
              : lang === 'en'
                ? 'Unable to load 2GIS map widget right now.'
                : 'Не удалось загрузить интерактивную карту 2GIS.'}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onSwitchProvider('google')}
              className="px-3.5 py-2 rounded-md bg-[#0F1D2E] text-white text-xs font-medium cursor-pointer"
            >
              Google
            </button>
            <button
              type="button"
              onClick={() => onSwitchProvider('yandex')}
              className="px-3.5 py-2 rounded-md border border-[#E5E0D5] bg-white text-[#0F1D2E] text-xs font-medium cursor-pointer"
            >
              {lang === 'en' ? 'Open Yandex Map' : 'Яндекс'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function ClinicMap({ settings, lang }: ClinicMapProps) {
  const [provider, setProvider] = useState<MapProviderMode>('google');
  const t = getTranslation(lang);
  const loc = getSettingsLocale(settings, lang);

  const lat = Number.isFinite(settings.lat) ? settings.lat : 42.875203;
  const lng = Number.isFinite(settings.lng) ? settings.lng : 74.595293;

  const hasStreetAddress = Boolean(loc.address && !/уточняется|такталууда|pending/i.test(loc.address));
  const mapQuery = hasStreetAddress ? loc.address : `${lat},${lng}`;

  const directionsGoogleUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQuery)}`;
  const openGoogleUrl = settings.google_maps_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
  const directions2gisUrl = `https://2gis.kg/bishkek/directions/points/%7C${lng}%2C${lat}`;
  const open2gisUrl = settings.twogis_url || `https://2gis.kg/bishkek/geo/${lng},${lat}`;

  const googleEmbedUrl = buildGoogleEmbedUrl(mapQuery, lang);
  const yandexEmbedUrl = `https://yandex.ru/map-widget/v1/?ll=${lng}%2C${lat}&z=17&pt=${lng},${lat},pm2rdm&l=map`;

  return (
    <div className="space-y-4">
      <div className="relative w-full h-[320px] sm:h-[390px] lg:h-[440px] rounded-2xl overflow-hidden border border-[#E5E0D5] bg-[#EFECE6] shadow-[0_14px_40px_-20px_rgba(15,29,46,0.16)]">
        {provider === 'google' && (
          <iframe
            key={`google-${mapQuery}-${lat}-${lng}-${lang}`}
            title={`${settings.clinic_name} — Google Maps`}
            src={googleEmbedUrl}
            loading="eager"
            referrerPolicy="no-referrer-when-downgrade"
            className="w-full h-full border-0"
            allowFullScreen
          />
        )}

        {provider === '2gis' && (
          <TwoGisInteractiveMap
            clinicName={settings.clinic_name}
            address={loc.address}
            hours={loc.hours}
            lat={lat}
            lng={lng}
            lang={lang}
            onSwitchProvider={setProvider}
          />
        )}

        {provider === 'yandex' && (
          <iframe
            key={`yandex-${lat}-${lng}`}
            title={`${settings.clinic_name} — Yandex Maps`}
            src={yandexEmbedUrl}
            loading="eager"
            referrerPolicy="no-referrer-when-downgrade"
            className="w-full h-full border-0"
            allowFullScreen
          />
        )}

        {/* Clinic address badge */}
        <div className="absolute top-3 left-3 z-[400] max-w-[calc(100%-13.5rem)] bg-white/95 backdrop-blur-sm border border-[#E5E0D5] rounded-lg px-3 py-2 shadow-sm pointer-events-none">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F1D2E]">
            <MapPin className="w-3.5 h-3.5 text-[#B5945B] shrink-0" />
            <span className="truncate">{settings.clinic_name}</span>
          </div>
          <div className="text-[11px] text-[#4B5563] truncate mt-0.5">{loc.address}</div>
        </div>

        {/* Map provider switcher */}
        <div className="absolute top-3 right-3 z-[400] flex gap-1 bg-white/95 backdrop-blur-sm border border-[#E5E0D5] rounded-md p-0.5 text-[11px] shadow-sm">
          <button
            type="button"
            onClick={() => setProvider('google')}
            className={`px-2.5 py-1 rounded font-medium cursor-pointer transition-colors ${
              provider === 'google' ? 'bg-[#0F1D2E] text-white' : 'text-[#4B5563] hover:text-[#0F1D2E]'
            }`}
          >
            Google
          </button>
          <button
            type="button"
            onClick={() => setProvider('2gis')}
            className={`px-2.5 py-1 rounded font-medium cursor-pointer transition-colors ${
              provider === '2gis' ? 'bg-[#0F1D2E] text-white' : 'text-[#4B5563] hover:text-[#0F1D2E]'
            }`}
          >
            2GIS
          </button>
          <button
            type="button"
            onClick={() => setProvider('yandex')}
            className={`px-2.5 py-1 rounded font-medium cursor-pointer transition-colors ${
              provider === 'yandex' ? 'bg-[#0F1D2E] text-white' : 'text-[#4B5563] hover:text-[#0F1D2E]'
            }`}
          >
            Яндекс
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <a
          href={directionsGoogleUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#0F1D2E] text-white text-xs sm:text-sm font-medium hover:bg-[#192D46] transition-colors"
        >
          <Navigation className="w-4 h-4 text-[#DFCEAE]" />
          {t.contactsPage.routeGoogle}
        </a>
        <a
          href={openGoogleUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#E5E0D5] bg-white text-[#0F1D2E] text-xs sm:text-sm font-medium hover:border-[#B5945B] transition-colors"
        >
          <ExternalLink className="w-4 h-4 text-[#B5945B]" />
          {t.reviewsPage.openGoogleMaps}
        </a>
        <a
          href={directions2gisUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#E5E0D5] bg-white text-[#0F1D2E] text-xs sm:text-sm font-medium hover:border-[#B5945B] transition-colors"
        >
          <Navigation className="w-4 h-4 text-[#B5945B]" />
          {t.contactsPage.directions2gis}
        </a>
        <a
          href={open2gisUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#E5E0D5] bg-white text-[#0F1D2E] text-xs sm:text-sm font-medium hover:border-[#B5945B] transition-colors"
        >
          <ExternalLink className="w-4 h-4 text-[#B5945B]" />
          {t.contactsPage.route2gis}
        </a>
      </div>
    </div>
  );
}
