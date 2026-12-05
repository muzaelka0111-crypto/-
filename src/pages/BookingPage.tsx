import { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, ChevronLeft, ChevronRight, Clock, MessageCircle, User } from 'lucide-react';
import type { ClinicSettings, DoctorItem, Language, ServiceItem, TimeSlotItem } from '../types.ts';
import { getTranslation } from '../i18n/translations.ts';
import { buildWhatsAppUrl, formatKgs, getDoctorFields, getServiceFields } from '../utils/locale.ts';
import { PageHero } from '../components/PageHero.tsx';
import { EditorialReveal } from '../components/EditorialMotion.tsx';

interface BookingPageProps {
  lang: Language;
  settings: ClinicSettings;
  services: ServiceItem[];
  doctors: DoctorItem[];
  initialServiceSlug?: string;
  initialDoctorId?: number | null;
}

interface ConfirmedTicket {
  bookingCode: string;
  serviceName: string;
  doctorName: string;
  date: string;
  time: string;
  patientName: string;
  patientPhone: string;
  reminderEnabled: boolean;
}

export function BookingPage({
  lang,
  settings,
  services,
  doctors,
  initialServiceSlug,
  initialDoctorId,
}: BookingPageProps) {
  const t = getTranslation(lang);

  const [selectedServiceId, setSelectedServiceId] = useState<number>(() => {
    if (initialServiceSlug) {
      const found = services.find((s) => s.slug === initialServiceSlug);
      if (found) return found.id;
    }
    return services[0]?.id || 0;
  });

  const [selectedDoctorId, setSelectedDoctorId] = useState<number | null>(initialDoctorId ?? null);
  const [availableDates, setAvailableDates] = useState<Record<string, number>>({});
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [slots, setSlots] = useState<TimeSlotItem[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<number | null>(null);
  const [loadingDates, setLoadingDates] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [ticket, setTicket] = useState<ConfirmedTicket | null>(null);

  useEffect(() => {
    if (initialServiceSlug) {
      const found = services.find((s) => s.slug === initialServiceSlug);
      if (found) setSelectedServiceId(found.id);
    } else if (services[0]) {
      setSelectedServiceId((prev) => prev || services[0].id);
    }
  }, [initialServiceSlug, services]);

  useEffect(() => {
    if (initialDoctorId) setSelectedDoctorId(initialDoctorId);
  }, [initialDoctorId]);

  // Load dates that have REAL available slots in DB
  useEffect(() => {
    let active = true;
    setLoadingDates(true);
    const params = selectedDoctorId ? `?doctorId=${selectedDoctorId}` : '';
    fetch(`/api/slots${params}`)
      .then((r) => r.json())
      .then((data: { dates?: Array<{ slot_date: string; available_count: number }> }) => {
        if (!active) return;
        const map: Record<string, number> = {};
        const list = data.dates || [];
        for (const item of list) {
          map[item.slot_date] = item.available_count;
        }
        setAvailableDates(map);
        setSelectedDate((prevDate) => {
          if (list.length === 0) return '';
          if (prevDate && map[prevDate]) return prevDate;
          const firstD = new Date(list[0].slot_date + 'T00:00:00');
          setMonthCursor(new Date(firstD.getFullYear(), firstD.getMonth(), 1));
          return list[0].slot_date;
        });
      })
      .catch(() => {
        if (active) setAvailableDates({});
      })
      .finally(() => {
        if (active) setLoadingDates(false);
      });
    return () => {
      active = false;
    };
  }, [selectedDoctorId, refreshKey]);

  // Load real slots for selected date
  useEffect(() => {
    if (!selectedDate) {
      setSlots([]);
      setSelectedSlotId(null);
      return;
    }
    let active = true;
    setLoadingSlots(true);
    setSelectedSlotId(null);
    const params = new URLSearchParams({ date: selectedDate });
    if (selectedDoctorId) params.set('doctorId', String(selectedDoctorId));

    fetch(`/api/slots?${params.toString()}`)
      .then((r) => r.json())
      .then((data: { slots?: TimeSlotItem[] }) => {
        if (!active) return;
        setSlots(data.slots || []);
      })
      .catch(() => {
        if (active) setSlots([]);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [selectedDate, selectedDoctorId, refreshKey]);

  const calendarDays = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ dateStr: string | null; day: number | null }> = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ dateStr: null, day: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ dateStr: `${year}-${mm}-${dd}`, day: d });
    }
    return cells;
  }, [monthCursor]);

  const monthLabel = monthCursor.toLocaleDateString(lang === 'en' ? 'en-US' : 'ru-RU', {
    month: 'long',
    year: 'numeric',
  });

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedServiceId || !selectedSlotId) {
      setError(lang === 'ky' ? 'Кызматты жана бош убакытты тандаңыз.' : 'Выберите услугу и свободное время.');
      return;
    }
    if (!consentAccepted) {
      setError(
        lang === 'ky'
          ? 'Жеке маалыматтарды иштетүүгө макулдук бериңиз.'
          : 'Подтвердите согласие на обработку персональных данных.'
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: selectedServiceId,
          slotId: selectedSlotId,
          patientName,
          patientPhone,
          notes,
          language: lang,
          reminderEnabled,
          consentAccepted,
        }),
      });
      const data = (await res.json()) as { appointment?: ConfirmedTicket; error?: string };
      if (!res.ok || !data.appointment) {
        setError(data.error || 'Не удалось оформить запись.');
      } else {
        setTicket(data.appointment);
        // Refresh slots after booking
        setSlots((prev) => prev.filter((s) => s.id !== selectedSlotId));
        setSelectedSlotId(null);
        setRefreshKey((k) => k + 1);
      }
    } catch {
      setError('Ошибка сети при подтверждении записи.');
    } finally {
      setSubmitting(false);
    }
  };

  if (ticket) {
    const waConfirmUrl = buildWhatsAppUrl(
      settings.whatsapp,
      `Здравствуйте! Подтверждаю онлайн-запись ${ticket.bookingCode} в ${settings.clinic_name}.\nИмя: ${ticket.patientName}\nУслуга: ${ticket.serviceName}\nВрач: ${ticket.doctorName}\nДата и время: ${ticket.date} в ${ticket.time}`
    );

    return (
      <div className="py-16 lg:py-24 bg-[#FAF9F6]">
        <div className="max-w-xl mx-auto px-4">
          <div className="rounded-xl border border-[#B5945B]/60 bg-white p-8 sm:p-10 space-y-6">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-8 h-8 text-[#8F713D] shrink-0" />
              <div>
                <h1 className="font-serif text-3xl text-[#0F1D2E]">{t.bookingPage.confirmedTitle}</h1>
                <p className="text-sm text-[#4B5563] mt-1">{t.bookingPage.confirmedSubtitle}</p>
              </div>
            </div>

            <div className="p-5 rounded-lg bg-[#FAF9F6] border border-[#E5E0D5] space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#6B7280]">{t.bookingPage.bookingCodeLabel}</span>
                <span className="font-semibold text-[#0F1D2E] tabular-nums">{ticket.bookingCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">{t.pricesPage.serviceCol}</span>
                <span className="font-medium text-[#0F1D2E] text-right">{ticket.serviceName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">{t.nav.doctors}</span>
                <span className="font-medium text-[#0F1D2E] text-right">{ticket.doctorName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">{t.pricesPage.durationCol} / Дата</span>
                <span className="font-semibold text-[#0F1D2E] tabular-nums">
                  {ticket.date} · {ticket.time}
                </span>
              </div>
            </div>

            <a
              href={`/pay?booking=${encodeURIComponent(ticket.bookingCode)}`}
              className="block text-center px-5 py-3 rounded-md bg-[#8F713D] text-white text-sm font-medium hover:bg-[#7A6033] transition-colors"
            >
              {lang === 'ky'
                ? 'Алдын ала төлөө (сыноо)'
                : lang === 'en'
                  ? 'Pay deposit (test)'
                  : 'Оплатить предоплату (тест)'}
            </a>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <a
                href={waConfirmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-[#0F1D2E] text-white text-sm font-medium hover:bg-[#1A2D44] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#DFCEAE]" />
                {t.bookingPage.whatsappConfirmBtn}
              </a>
              <button
                type="button"
                onClick={() => {
                  setTicket(null);
                  setPatientName('');
                  setPatientPhone('');
                  setNotes('');
                  setRefreshKey((k) => k + 1);
                }}
                className="px-5 py-3 rounded-md border border-[#E5E0D5] text-sm font-medium text-[#0F1D2E] hover:border-[#B5945B] cursor-pointer"
              >
                {t.bookingPage.bookAnotherBtn}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FAF9F6]">
      <PageHero
        eyebrow={settings.clinic_name}
        title={t.bookingPage.title}
        subtitle={t.bookingPage.subtitle}
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <EditorialReveal immediate y={12}>
          <form onSubmit={handleConfirm} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left 7 cols: Steps 1-3 */}
            <div className="lg:col-span-7 space-y-8">
              {/* Step 1: Service */}
              <section className="luxury-card rounded-2xl border border-[#E5E0D5] bg-white p-7 sm:p-9 space-y-5">
              <h2 className="font-serif text-2xl text-[#0F1D2E]">{t.bookingPage.step1}</h2>
              <select
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(Number(e.target.value))}
                className="w-full px-4 py-3 text-sm bg-[#FAF9F6] border border-[#E5E0D5] rounded-md text-[#0F1D2E] focus:outline-none focus:border-[#B5945B]"
              >
                {services.map((srv) => {
                  const sf = getServiceFields(srv, lang);
                  return (
                    <option key={srv.id} value={srv.id}>
                      {sf.name} — {t.sections.fromPrice} {formatKgs(srv.price_from)} {t.sections.currency}
                    </option>
                  );
                })}
              </select>
            </section>

            {/* Step 2: Doctor */}
            <section className="luxury-card rounded-2xl border border-[#E5E0D5] bg-white p-6 sm:p-8 space-y-4">
              <h2 className="font-serif text-2xl text-[#0F1D2E]">{t.bookingPage.step2}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedDoctorId(null)}
                  className={`p-4 rounded-lg border text-left transition-colors cursor-pointer ${
                    selectedDoctorId === null
                      ? 'border-[#0F1D2E] bg-[#0F1D2E] text-white'
                      : 'border-[#E5E0D5] bg-[#FAF9F6] text-[#0F1D2E] hover:border-[#B5945B]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <User className="w-4 h-4 text-[#B5945B]" />
                    {t.bookingPage.anyDoctor}
                  </div>
                </button>
                {doctors.map((doc) => {
                  const df = getDoctorFields(doc, lang);
                  const active = selectedDoctorId === doc.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => setSelectedDoctorId(doc.id)}
                      className={`p-4 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#0F1D2E] bg-[#0F1D2E] text-white'
                          : 'border-[#E5E0D5] bg-[#FAF9F6] text-[#0F1D2E] hover:border-[#B5945B]'
                      }`}
                    >
                      <div className="text-sm font-medium">{doc.name}</div>
                      <div className={`text-xs mt-0.5 ${active ? 'text-[#DFCEAE]' : 'text-[#6B7280]'}`}>
                        {df.specialty}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 3: Real Calendar & Real Free Slots */}
            <section className="luxury-card rounded-2xl border border-[#E5E0D5] bg-white p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-serif text-2xl text-[#0F1D2E] flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#B5945B]" />
                  {t.bookingPage.step3}
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setMonthCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
                    }
                    className="p-1.5 rounded border border-[#E5E0D5] hover:border-[#B5945B] cursor-pointer"
                    aria-label="Previous month"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-medium text-[#0F1D2E] capitalize min-w-[130px] text-center">
                    {monthLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setMonthCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
                    }
                    className="p-1.5 rounded border border-[#E5E0D5] hover:border-[#B5945B] cursor-pointer"
                    aria-label="Next month"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-xs text-[#6B7280]">{t.bookingPage.selectDateHint}</p>

              {/* Weekday grid */}
              <div className="grid grid-cols-7 gap-1.5 text-center text-xs text-[#6B7280] pb-1">
                {(lang === 'ky'
                  ? ['Дш', 'Шш', 'Шр', 'Бш', 'Жм', 'Иш', 'Жк']
                  : lang === 'en'
                    ? ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
                    : ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
                ).map((w) => (
                  <div key={w}>{w}</div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {calendarDays.map((cell, idx) => {
                  if (!cell.dateStr) {
                    return <div key={idx} className="h-11" />;
                  }
                  const openCount = availableDates[cell.dateStr] || 0;
                  const isAvailable = openCount > 0;
                  const isSelected = selectedDate === cell.dateStr;
                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => setSelectedDate(cell.dateStr!)}
                      className={`h-11 rounded-md text-sm font-medium tabular-nums transition-colors flex flex-col items-center justify-center ${
                        isSelected
                          ? 'bg-[#0F1D2E] text-white cursor-pointer'
                          : isAvailable
                            ? 'bg-[#FAF9F6] border border-[#B5945B]/50 text-[#0F1D2E] hover:bg-[#EFECE6] cursor-pointer'
                            : 'bg-[#F9FAFB] text-[#D1D5DB] cursor-not-allowed'
                      }`}
                    >
                      <span>{cell.day}</span>
                      {isAvailable && (
                        <span className={`text-[9px] leading-none ${isSelected ? 'text-[#DFCEAE]' : 'text-[#8F713D]'}`}>
                          {openCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {loadingDates ? (
                <div className="text-xs text-[#6B7280]">Загрузка расписания...</div>
              ) : Object.keys(availableDates).length === 0 ? (
                <div className="p-4 rounded-lg bg-[#FAF9F6] border border-[#E5E0D5] text-sm text-[#4B5563]">
                  {t.bookingPage.noDates}
                </div>
              ) : null}

              {/* Real Free Time Slots */}
              {selectedDate && (
                <div className="pt-4 border-t border-[#E5E0D5] space-y-3">
                  <div className="text-sm font-medium text-[#0F1D2E] flex items-center gap-2 tabular-nums">
                    <Clock className="w-4 h-4 text-[#B5945B]" />
                    {selectedDate}
                  </div>
                  {loadingSlots ? (
                    <div className="text-xs text-[#6B7280]">...</div>
                  ) : slots.length === 0 ? (
                    <div className="text-sm text-[#6B7280]">{t.bookingPage.noSlotsForDate}</div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {slots.map((slot) => {
                        const active = selectedSlotId === slot.id;
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() => setSelectedSlotId(slot.id)}
                            className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#0F1D2E] text-white border-[#0F1D2E]'
                                : 'bg-[#FAF9F6] border-[#E5E0D5] text-[#0F1D2E] hover:border-[#B5945B]'
                            }`}
                          >
                            <div className="text-sm font-semibold tabular-nums">{slot.slot_time}</div>
                            <div className={`text-[11px] truncate ${active ? 'text-[#DFCEAE]' : 'text-[#6B7280]'}`}>
                              {slot.doctor_name}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>

          {/* Right 5 cols: Step 4 Patient Details & Summary */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 luxury-card rounded-2xl border border-[#E5E0D5] bg-white p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl text-[#0F1D2E]">{t.bookingPage.step4}</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1.5">
                  {t.bookingPage.nameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="w-full px-4 py-3 text-sm bg-[#FAF9F6] border border-[#E5E0D5] rounded-md focus:outline-none focus:border-[#B5945B]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1.5">
                  {t.bookingPage.phoneLabel}
                </label>
                <input
                  type="tel"
                  required
                  placeholder="+996 555 000 000"
                  value={patientPhone}
                  onChange={(e) => setPatientPhone(e.target.value)}
                  className="w-full px-4 py-3 text-sm bg-[#FAF9F6] border border-[#E5E0D5] rounded-md focus:outline-none focus:border-[#B5945B]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4B5563] mb-1.5">
                  {t.bookingPage.notesLabel}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm bg-[#FAF9F6] border border-[#E5E0D5] rounded-md focus:outline-none focus:border-[#B5945B]"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#4B5563] cursor-pointer">
                <input
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={(e) => setReminderEnabled(e.target.checked)}
                  className="mt-0.5 accent-[#0F1D2E]"
                />
                <span>{t.bookingPage.reminderLabel}</span>
              </label>

              <label className="flex items-start gap-2.5 text-xs text-[#4B5563] cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-0.5 accent-[#0F1D2E]"
                />
                <span>{t.bookingPage.consentLabel}</span>
              </label>
            </div>

            {error && <p className="text-xs text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={submitting || !selectedSlotId}
              className="w-full py-4 px-6 rounded-md bg-[#0F1D2E] text-white text-sm font-medium hover:bg-[#1A2D44] transition-colors disabled:opacity-40 cursor-pointer"
            >
              {submitting ? t.bookingPage.submitting : t.bookingPage.confirmBtn}
            </button>
          </div>
          </form>
        </EditorialReveal>
      </div>
    </div>
  );
}
