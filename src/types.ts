export type Language = 'ru' | 'ky' | 'en';

export interface ClinicSettings {
  id: number;
  clinic_name: string;
  city: string;
  address_ru: string;
  address_ky: string;
  address_en: string;
  lat: number;
  lng: number;
  phone: string;
  whatsapp: string;
  instagram: string;
  email: string;
  hours_ru: string;
  hours_ky: string;
  hours_en: string;
  warranty_note_ru: string;
  warranty_note_ky: string;
  warranty_note_en: string;
  google_maps_url: string;
  twogis_url: string;
  ga_measurement_id: string;
  gsc_verification: string;
}

export interface ServiceItem {
  id: number;
  slug: string;
  category: string;
  sort_order: number;
  name_ru: string;
  name_ky: string;
  name_en: string;
  short_desc_ru: string;
  short_desc_ky: string;
  short_desc_en: string;
  full_desc_ru: string;
  full_desc_ky: string;
  full_desc_en: string;
  advantages_ru: string;
  advantages_ky: string;
  advantages_en: string;
  stages_ru: string;
  stages_ky: string;
  stages_en: string;
  price_from: number;
  price_to: number | null;
  duration_min: number;
  image_url: string;
}

export interface DoctorItem {
  id: number;
  name: string;
  specialty_ru: string;
  specialty_ky: string;
  specialty_en: string;
  directions_ru: string;
  directions_ky: string;
  directions_en: string;
  experience: string;
  education: string;
  certificates: string;
  achievements: string;
  photo_url: string;
  active: number;
}

export interface TimeSlotItem {
  id: number;
  doctor_id: number;
  slot_date: string;
  slot_time: string;
  status: 'available' | 'booked' | 'blocked';
  doctor_name?: string;
}

export interface BeforeAfterCase {
  id: number;
  category: 'veneers' | 'implants' | 'orthodontics' | 'restoration';
  title_ru: string;
  title_ky: string;
  title_en: string;
  description_ru: string;
  description_ky: string;
  description_en: string;
  before_image: string;
  after_image: string;
  doctor_id: number | null;
  created_at: string;
}

export interface ReviewItem {
  id: number;
  patient_name: string;
  rating: number;
  comment: string;
  service_name: string;
  media_type: 'text' | 'photo' | 'video';
  media_url: string;
  consent_given: number;
  status: 'pending' | 'approved' | 'hidden';
  created_at: string;
}

export interface AppointmentRecord {
  id: number;
  booking_code: string;
  service_id: number | null;
  doctor_id: number | null;
  slot_id: number | null;
  appointment_date: string;
  appointment_time: string;
  patient_name: string;
  patient_phone: string;
  notes: string;
  language: string;
  status: 'pending' | 'confirmed' | 'rescheduled' | 'cancelled' | 'completed';
  reminder_enabled: number;
  consent_accepted: number;
  created_at: string;
  service_name?: string;
  doctor_name?: string;
}

export interface FeedbackRecord {
  id: number;
  source: string;
  name: string;
  phone: string;
  message: string;
  language: string;
  resolved: number;
  created_at: string;
}

export interface AdminNotification {
  id: number;
  type: string;
  title: string;
  body: string;
  is_read: number;
  created_at: string;
}
