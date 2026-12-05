import type { BeforeAfterCase, ClinicSettings, DoctorItem, Language, ServiceItem } from '../types.ts';

export function getServiceFields(service: ServiceItem, lang: Language) {
  const name = lang === 'ky' ? service.name_ky : lang === 'en' ? service.name_en : service.name_ru;
  const shortDesc =
    lang === 'ky' ? service.short_desc_ky : lang === 'en' ? service.short_desc_en : service.short_desc_ru;
  const fullDesc =
    lang === 'ky' ? service.full_desc_ky : lang === 'en' ? service.full_desc_en : service.full_desc_ru;
  const advantagesRaw =
    lang === 'ky' ? service.advantages_ky : lang === 'en' ? service.advantages_en : service.advantages_ru;
  const stagesRaw = lang === 'ky' ? service.stages_ky : lang === 'en' ? service.stages_en : service.stages_ru;

  let advantages: string[] = [];
  let stages: string[] = [];
  try {
    advantages = JSON.parse(advantagesRaw) as string[];
  } catch {
    advantages = [];
  }
  try {
    stages = JSON.parse(stagesRaw) as string[];
  } catch {
    stages = [];
  }

  return { name, shortDesc, fullDesc, advantages, stages };
}

export function getDoctorFields(doctor: DoctorItem, lang: Language) {
  return {
    specialty: lang === 'ky' ? doctor.specialty_ky : lang === 'en' ? doctor.specialty_en : doctor.specialty_ru,
    directions: lang === 'ky' ? doctor.directions_ky : lang === 'en' ? doctor.directions_en : doctor.directions_ru,
  };
}

export function getCaseFields(item: BeforeAfterCase, lang: Language) {
  return {
    title: lang === 'ky' ? item.title_ky : lang === 'en' ? item.title_en : item.title_ru,
    description: lang === 'ky' ? item.description_ky : lang === 'en' ? item.description_en : item.description_ru,
  };
}

export function getSettingsLocale(settings: ClinicSettings, lang: Language) {
  return {
    address: lang === 'ky' ? settings.address_ky : lang === 'en' ? settings.address_en : settings.address_ru,
    hours: lang === 'ky' ? settings.hours_ky : lang === 'en' ? settings.hours_en : settings.hours_ru,
    warrantyNote:
      lang === 'ky' ? settings.warranty_note_ky : lang === 'en' ? settings.warranty_note_en : settings.warranty_note_ru,
  };
}

export function formatKgs(amount: number): string {
  return new Intl.NumberFormat('ru-RU').format(amount);
}

export function buildWhatsAppUrl(whatsappDigits: string, text: string): string {
  const clean = whatsappDigits.replace(/[^\d]/g, '');
  return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
}
