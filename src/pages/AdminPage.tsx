import { useEffect, useState } from 'react';
import {
  Bell,
  CalendarPlus,
  Check,
  Lock,
  LogOut,
  MessageCircle,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AdminNotification,
  AppointmentRecord,
  BeforeAfterCase,
  ClinicSettings,
  DoctorItem,
  FeedbackRecord,
  ReviewItem,
  ServiceItem,
  TimeSlotItem,
} from '../types.ts';
import { buildWhatsAppUrl, formatKgs } from '../utils/locale.ts';
import { buildGoogleEmbedUrl } from '../components/ClinicMap.tsx';

interface AdminPageProps {
  onClinicUpdated: () => void;
}

type AdminTab = 'appointments' | 'schedule' | 'prices' | 'doctors' | 'cases' | 'reviews' | 'settings';

export function AdminPage({ onClinicUpdated }: AdminPageProps) {
  const [token, setToken] = useState<string | null>(null);
  const [needsSetup, setNeedsSetup] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<AdminTab>('appointments');
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [slots, setSlots] = useState<TimeSlotItem[]>([]);
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [cases, setCases] = useState<BeforeAfterCase[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [feedback, setFeedback] = useState<FeedbackRecord[]>([]);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [settings, setSettings] = useState<ClinicSettings | null>(null);
  const [toast, setToast] = useState('');

  // Schedule form state
  const [slotDoctorId, setSlotDoctorId] = useState<number>(1);
  const [slotDate, setSlotDate] = useState<string>(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [slotTime, setSlotTime] = useState('10:00');

  // Reschedule modal state
  const [rescheduleApptId, setRescheduleApptId] = useState<number | null>(null);
  const [rescheduleSlotId, setRescheduleSlotId] = useState<number>(0);

  // Case upload form
  const [caseCategory, setCaseCategory] = useState<'veneers' | 'implants' | 'orthodontics' | 'restoration'>('veneers');
  const [caseTitle, setCaseTitle] = useState('');
  const [caseDesc, setCaseDesc] = useState('');
  const [caseBeforeUrl, setCaseBeforeUrl] = useState('');
  const [caseAfterUrl, setCaseAfterUrl] = useState('');

  // New Doctor form
  const [newDocName, setNewDocName] = useState('');
  const [newDocSpec, setNewDocSpec] = useState('');
  const [newDocDirs, setNewDocDirs] = useState('');
  const [newDocExp, setNewDocExp] = useState('');
  const [newDocEdu, setNewDocEdu] = useState('');
  const [newDocCert, setNewDocCert] = useState('');

  // Verified Review form
  const [revName, setRevName] = useState('');
  const [revService, setRevService] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revMediaType, setRevMediaType] = useState<'text' | 'photo' | 'video'>('text');
  const [revMediaUrl, setRevMediaUrl] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((d: { needsFirstRunSetup?: boolean }) => {
        setNeedsSetup(Boolean(d.needsFirstRunSetup));
      })
      .finally(() => setAuthLoading(false));
  }, []);

  const loadDashboard = async (authToken: string) => {
    const res = await fetch('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.status === 401) {
      setToken(null);
      return;
    }
    const data = await res.json();
    setAppointments(data.appointments || []);
    setSlots(data.slots || []);
    setDoctors(data.doctors || []);
    setServices(data.services || []);
    setCases(data.cases || []);
    setReviews(data.reviews || []);
    setFeedback(data.feedback || []);
    setNotifications(data.notifications || []);
    setSettings(data.settings || null);
    setSlotDoctorId((prev) =>
      data.doctors?.some((d: DoctorItem) => d.id === prev) ? prev : data.doctors?.[0]?.id || 1
    );
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = needsSetup ? '/api/admin/bootstrap' : '/api/admin/login';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const data = (await res.json()) as { token?: string; error?: string };
    if (!res.ok || !data.token) {
      setAuthError(data.error || 'Неверный пароль.');
      return;
    }
    setPassword('');
    setNeedsSetup(false);
    setToken(data.token);
    await loadDashboard(data.token);
  };

  const adminFetch = async (url: string, options: RequestInit = {}) => {
    if (!token) return null;
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });
    if (res.status === 401) {
      setToken(null);
      return null;
    }
    return res;
  };

  const handleFileUpload = async (file: File, onUploaded: (url: string) => void) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const res = await adminFetch('/api/admin/upload', {
        method: 'POST',
        body: JSON.stringify({ filename: file.name, dataUrl }),
      });
      if (res && res.ok) {
        const data = (await res.json()) as { url: string };
        onUploaded(data.url);
        showToast('Фото загружено');
      } else {
        showToast('Ошибка загрузки (допустимы JPG, PNG, WebP до 5 МБ)');
      }
    };
    reader.readAsDataURL(file);
  };

  if (authLoading) {
    return <div className="py-24 text-center text-sm text-[#6B7280]">Загрузка...</div>;
  }

  if (!token) {
    return (
      <div className="py-20 bg-[#FAF9F6]">
        <div className="max-w-md mx-auto px-4">
          <div className="rounded-xl border border-[#E5E0D5] bg-white p-8 space-y-6">
            <div className="flex items-center gap-3">
              <Lock className="w-6 h-6 text-[#B5945B]" />
              <div>
                <h1 className="font-serif text-3xl text-[#0F1D2E]">
                  {needsSetup ? 'Первичная настройка админа' : 'Административная панель'}
                </h1>
                <p className="text-xs text-[#6B7280] mt-1">
                  {needsSetup
                    ? 'Задайте пароль администратора клиники (минимум 6 символов).'
                    : 'Введите пароль администратора для управления записями, расписанием и ценами.'}
                </p>
              </div>
            </div>

            <form onSubmit={handleAuth} className="space-y-4">
              <input
                type="password"
                required
                minLength={needsSetup ? 6 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Пароль"
                className="w-full px-4 py-3 text-sm bg-[#FAF9F6] border border-[#E5E0D5] rounded-md focus:outline-none focus:border-[#B5945B]"
              />
              {authError && <p className="text-xs text-red-600">{authError}</p>}
              <button
                type="submit"
                className="w-full py-3 rounded-md bg-[#0F1D2E] text-white text-sm font-medium hover:bg-[#1A2D44] cursor-pointer"
              >
                {needsSetup ? 'Сохранить пароль и войти' : 'Войти'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const availableSlotsForReschedule = slots.filter((s) => s.status === 'available');

  return (
    <div className="py-10 lg:py-14 bg-[#FAF9F6] min-h-[80vh]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E0D5]">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl text-[#0F1D2E]">Управление клиникой</h1>
            <p className="text-xs text-[#6B7280] mt-1">
              Все изменения сохраняются в базе данных и сразу отражаются на сайте.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {toast && (
              <span className="text-xs font-medium px-3 py-1.5 rounded bg-[#0F1D2E] text-[#DFCEAE]">
                {toast}
              </span>
            )}
            <button
              type="button"
              onClick={() => setToken(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#E5E0D5] bg-white text-xs font-medium text-[#0F1D2E] hover:border-[#B5945B] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Выйти
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['appointments', `Записи (${appointments.length})`],
              ['schedule', 'Календарь и окошки'],
              ['prices', 'Услуги и цены'],
              ['doctors', 'Врачи'],
              ['cases', 'До и После'],
              ['reviews', `Отзывы и заявки (${reviews.length + feedback.length})`],
              ['settings', 'Настройки клиники'],
            ] as Array<[AdminTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-4 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === id
                  ? 'bg-[#0F1D2E] text-white'
                  : 'bg-white border border-[#E5E0D5] text-[#4B5563] hover:text-[#0F1D2E]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* 1. APPOINTMENTS & NOTIFICATIONS */}
        {tab === 'appointments' && (
          <div className="space-y-8">
            {notifications.length > 0 && (
              <div className="rounded-xl border border-[#E5E0D5] bg-white p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl text-[#0F1D2E] flex items-center gap-2">
                    <Bell className="w-5 h-5 text-[#B5945B]" />
                    Уведомления ({unreadCount} новых)
                  </h2>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        await adminFetch('/api/admin/notifications/read', { method: 'POST' });
                        await loadDashboard(token);
                      }}
                      className="text-xs text-[#8F713D] underline cursor-pointer"
                    >
                      Отметить прочитанными
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-60 overflow-y-auto">
                  {notifications.slice(0, 8).map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 rounded-lg border text-xs ${
                        n.is_read ? 'border-[#E5E0D5] bg-[#FAF9F6]' : 'border-[#B5945B] bg-[#FAF9F6]'
                      }`}
                    >
                      <div className="font-semibold text-[#0F1D2E]">{n.title}</div>
                      <div className="text-[#4B5563] mt-0.5">{n.body}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-xl border border-[#E5E0D5] bg-white overflow-hidden">
              <div className="p-6 border-b border-[#E5E0D5]">
                <h2 className="font-serif text-2xl text-[#0F1D2E]">Журнал онлайн-записей</h2>
              </div>
              {appointments.length === 0 ? (
                <div className="p-8 text-sm text-[#6B7280]">Записей пока нет.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#FAF9F6] border-b border-[#E5E0D5] text-xs text-[#6B7280]">
                        <th className="py-3 px-4">Код / Дата</th>
                        <th className="py-3 px-4">Пациент</th>
                        <th className="py-3 px-4">Услуга и врач</th>
                        <th className="py-3 px-4">Статус</th>
                        <th className="py-3 px-4 text-right">Действия</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E0D5]">
                      {appointments.map((appt) => {
                        const waPatient = buildWhatsAppUrl(
                          appt.patient_phone,
                          `Здравствуйте, ${appt.patient_name}! Напоминаем о записи ${appt.booking_code} в ${settings?.clinic_name || 'клинику'} на ${appt.appointment_date} в ${appt.appointment_time}.`
                        );
                        return (
                          <tr key={appt.id}>
                            <td className="py-3.5 px-4 tabular-nums">
                              <div className="font-semibold text-[#0F1D2E]">{appt.booking_code}</div>
                              <div className="text-xs text-[#4B5563]">
                                {appt.appointment_date} · {appt.appointment_time}
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-medium text-[#0F1D2E]">{appt.patient_name}</div>
                              <div className="text-xs text-[#4B5563] tabular-nums">{appt.patient_phone}</div>
                              {appt.notes && <div className="text-xs text-[#6B7280] mt-0.5">{appt.notes}</div>}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="text-[#0F1D2E]">{appt.service_name}</div>
                              <div className="text-xs text-[#6B7280]">{appt.doctor_name}</div>
                            </td>
                            <td className="py-3.5 px-4 text-xs font-medium text-[#0F1D2E]">
                              {appt.status}
                            </td>
                            <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                              <a
                                href={waPatient}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#E5E0D5] text-xs hover:border-[#B5945B]"
                              >
                                <MessageCircle className="w-3.5 h-3.5 text-[#B5945B]" />
                                WhatsApp
                              </a>
                              {appt.status !== 'confirmed' && appt.status !== 'cancelled' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await adminFetch(`/api/admin/appointments/${appt.id}`, {
                                      method: 'PATCH',
                                      body: JSON.stringify({ status: 'confirmed' }),
                                    });
                                    await loadDashboard(token);
                                    showToast('Запись подтверждена');
                                  }}
                                  className="px-2.5 py-1.5 rounded bg-[#0F1D2E] text-white text-xs cursor-pointer"
                                >
                                  Подтвердить
                                </button>
                              )}
                              {appt.status !== 'cancelled' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRescheduleApptId(appt.id);
                                    setRescheduleSlotId(availableSlotsForReschedule[0]?.id || 0);
                                  }}
                                  className="px-2.5 py-1.5 rounded border border-[#E5E0D5] text-xs cursor-pointer"
                                >
                                  Перенести
                                </button>
                              )}
                              {appt.status !== 'cancelled' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await adminFetch(`/api/admin/appointments/${appt.id}`, {
                                      method: 'PATCH',
                                      body: JSON.stringify({ status: 'cancelled' }),
                                    });
                                    await loadDashboard(token);
                                    showToast('Запись отменена, окошко освобождено');
                                  }}
                                  className="px-2.5 py-1.5 rounded border border-red-200 text-red-700 text-xs cursor-pointer"
                                >
                                  Отменить
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {rescheduleApptId && (
                <div className="p-6 border-t border-[#E5E0D5] bg-[#FAF9F6] flex flex-wrap items-center gap-3">
                  <span className="text-xs font-semibold text-[#0F1D2E]">Выберите новое свободное окошко:</span>
                  <select
                    value={rescheduleSlotId}
                    onChange={(e) => setRescheduleSlotId(Number(e.target.value))}
                    className="px-3 py-2 text-xs bg-white border border-[#E5E0D5] rounded"
                  >
                    {availableSlotsForReschedule.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.slot_date} {s.slot_time} — {s.doctor_name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!rescheduleSlotId}
                    onClick={async () => {
                      await adminFetch(`/api/admin/appointments/${rescheduleApptId}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ newSlotId: rescheduleSlotId }),
                      });
                      setRescheduleApptId(null);
                      await loadDashboard(token);
                      showToast('Запись перенесена');
                    }}
                    className="px-4 py-2 rounded bg-[#0F1D2E] text-white text-xs cursor-pointer"
                  >
                    Сохранить перенос
                  </button>
                  <button
                    type="button"
                    onClick={() => setRescheduleApptId(null)}
                    className="px-3 py-2 text-xs text-[#6B7280] cursor-pointer"
                  >
                    Закрыть
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. SCHEDULE & SLOTS */}
        {tab === 'schedule' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-[#E5E0D5] bg-white p-6 space-y-4">
              <h2 className="font-serif text-2xl text-[#0F1D2E]">Добавить свободные окошки</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="block text-xs text-[#6B7280] mb-1">Врач</label>
                  <select
                    value={slotDoctorId}
                    onChange={(e) => setSlotDoctorId(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#E5E0D5] rounded-md"
                  >
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#6B7280] mb-1">Дата</label>
                  <input
                    type="date"
                    value={slotDate}
                    onChange={(e) => setSlotDate(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#E5E0D5] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#6B7280] mb-1">Время</label>
                  <input
                    type="time"
                    value={slotTime}
                    onChange={(e) => setSlotTime(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#E5E0D5] rounded-md"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await adminFetch('/api/admin/slots', {
                        method: 'POST',
                        body: JSON.stringify({ doctorId: slotDoctorId, slotDate, slotTime }),
                      });
                      if (res?.ok) {
                        await loadDashboard(token);
                        showToast('Окошко добавлено');
                      } else {
                        showToast('Окошко уже существует');
                      }
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md bg-[#0F1D2E] text-white text-xs font-medium cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Добавить
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminFetch('/api/admin/slots/bulk', {
                        method: 'POST',
                        body: JSON.stringify({
                          doctorId: slotDoctorId,
                          slotDate,
                          times: ['09:30', '11:00', '12:30', '14:30', '16:00', '17:30'],
                        }),
                      });
                      await loadDashboard(token);
                      showToast('Открыты слоты на весь день');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-md border border-[#E5E0D5] bg-[#FAF9F6] text-xs font-medium text-[#0F1D2E] cursor-pointer"
                  >
                    <CalendarPlus className="w-3.5 h-3.5 text-[#B5945B]" />
                    Весь день
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E0D5] bg-white p-6 space-y-4">
              <h3 className="font-serif text-xl text-[#0F1D2E]">Текущие интервалы расписания</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[460px] overflow-y-auto">
                {slots.map((s) => (
                  <div
                    key={s.id}
                    className="p-3.5 rounded-lg border border-[#E5E0D5] bg-[#FAF9F6] flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[#0F1D2E] tabular-nums">
                        {s.slot_date} · {s.slot_time}
                      </div>
                      <div className="text-[#4B5563]">{s.doctor_name}</div>
                      <div className="text-[11px] text-[#8F713D] mt-0.5">{s.status}</div>
                    </div>
                    {s.status !== 'booked' && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminFetch(`/api/admin/slots/${s.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: s.status === 'available' ? 'blocked' : 'available' }),
                            });
                            await loadDashboard(token);
                          }}
                          className="px-2 py-1 rounded border border-[#E5E0D5] bg-white cursor-pointer"
                        >
                          {s.status === 'available' ? 'Блок' : 'Открыть'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminFetch(`/api/admin/slots/${s.id}`, { method: 'DELETE' });
                            await loadDashboard(token);
                          }}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                          aria-label="Delete slot"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 3. PRICES & SERVICES */}
        {tab === 'prices' && (
          <div className="rounded-xl border border-[#E5E0D5] bg-white p-6 space-y-4">
            <h2 className="font-serif text-2xl text-[#0F1D2E]">Редактирование прайс-листа</h2>
            <div className="space-y-4">
              {services.map((srv) => (
                <ServiceRowEditor
                  key={srv.id}
                  service={srv}
                  onSave={async (payload) => {
                    await adminFetch(`/api/admin/services/${srv.id}`, {
                      method: 'PUT',
                      body: JSON.stringify(payload),
                    });
                    await loadDashboard(token);
                    onClinicUpdated();
                    showToast(`Цена для «${srv.name_ru}» обновлена`);
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {/* 4. DOCTORS */}
        {tab === 'doctors' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-[#E5E0D5] bg-white p-6 space-y-4">
              <h2 className="font-serif text-2xl text-[#0F1D2E]">Добавить врача</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  value={newDocName}
                  onChange={(e) => setNewDocName(e.target.value)}
                  placeholder="Имя и фамилия"
                  className="px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
                />
                <input
                  value={newDocSpec}
                  onChange={(e) => setNewDocSpec(e.target.value)}
                  placeholder="Специализация"
                  className="px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
                />
                <input
                  value={newDocDirs}
                  onChange={(e) => setNewDocDirs(e.target.value)}
                  placeholder="Направления работы"
                  className="px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
                />
                <input
                  value={newDocExp}
                  onChange={(e) => setNewDocExp(e.target.value)}
                  placeholder="Реальный стаж (необязательно)"
                  className="px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
                />
                <input
                  value={newDocEdu}
                  onChange={(e) => setNewDocEdu(e.target.value)}
                  placeholder="Образование"
                  className="px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
                />
                <input
                  value={newDocCert}
                  onChange={(e) => setNewDocCert(e.target.value)}
                  placeholder="Сертификаты"
                  className="px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
                />
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminFetch('/api/admin/doctors', {
                    method: 'POST',
                    body: JSON.stringify({
                      name: newDocName,
                      specialty_ru: newDocSpec,
                      directions_ru: newDocDirs,
                      experience: newDocExp,
                      education: newDocEdu,
                      certificates: newDocCert,
                    }),
                  });
                  setNewDocName('');
                  setNewDocSpec('');
                  setNewDocDirs('');
                  setNewDocExp('');
                  setNewDocEdu('');
                  setNewDocCert('');
                  await loadDashboard(token);
                  onClinicUpdated();
                  showToast('Врач добавлен');
                }}
                className="px-5 py-2.5 rounded-md bg-[#0F1D2E] text-white text-xs font-medium cursor-pointer"
              >
                Добавить врача
              </button>
            </div>

            <div className="space-y-4">
              {doctors.map((doc) => (
                <DoctorRowEditor
                  key={doc.id}
                  doctor={doc}
                  onUploadPhoto={(file, cb) => handleFileUpload(file, cb)}
                  onSave={async (payload) => {
                    await adminFetch(`/api/admin/doctors/${doc.id}`, {
                      method: 'PUT',
                      body: JSON.stringify(payload),
                    });
                    await loadDashboard(token);
                    onClinicUpdated();
                    showToast(`Профиль ${doc.name} сохранён`);
                  }}
                  onDelete={async () => {
                    await adminFetch(`/api/admin/doctors/${doc.id}`, { method: 'DELETE' });
                    await loadDashboard(token);
                    onClinicUpdated();
                    showToast(`Профиль ${doc.name} удалён`);
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {/* 5. BEFORE & AFTER CASES */}
        {tab === 'cases' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-[#E5E0D5] bg-white p-6 space-y-4">
              <h2 className="font-serif text-2xl text-[#0F1D2E]">Загрузить кейс До / После</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <select
                  value={caseCategory}
                  onChange={(e) => setCaseCategory(e.target.value as typeof caseCategory)}
                  className="px-3 py-2.5 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
                >
                  <option value="veneers">Виниры</option>
                  <option value="implants">Имплантация</option>
                  <option value="orthodontics">Ортодонтия</option>
                  <option value="restoration">Эстетическая реставрация</option>
                </select>
                <input
                  value={caseTitle}
                  onChange={(e) => setCaseTitle(e.target.value)}
                  placeholder="Название работы"
                  className="px-3 py-2.5 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
                />
              </div>
              <textarea
                rows={2}
                value={caseDesc}
                onChange={(e) => setCaseDesc(e.target.value)}
                placeholder="Описание выполненной работы"
                className="w-full px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="p-4 border border-dashed border-[#B5945B] rounded-lg bg-[#FAF9F6] cursor-pointer text-xs text-[#0F1D2E] flex items-center gap-2">
                  <Upload className="w-4 h-4 text-[#B5945B]" />
                  <span>{caseBeforeUrl ? 'Фото «До» загружено' : 'Загрузить фото «До»'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f, setCaseBeforeUrl);
                    }}
                  />
                </label>
                <label className="p-4 border border-dashed border-[#B5945B] rounded-lg bg-[#FAF9F6] cursor-pointer text-xs text-[#0F1D2E] flex items-center gap-2">
                  <Upload className="w-4 h-4 text-[#B5945B]" />
                  <span>{caseAfterUrl ? 'Фото «После» загружено' : 'Загрузить фото «После»'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f, setCaseAfterUrl);
                    }}
                  />
                </label>
              </div>
              <button
                type="button"
                disabled={!caseTitle || !caseBeforeUrl || !caseAfterUrl}
                onClick={async () => {
                  await adminFetch('/api/admin/cases', {
                    method: 'POST',
                    body: JSON.stringify({
                      category: caseCategory,
                      title_ru: caseTitle,
                      description_ru: caseDesc,
                      before_image: caseBeforeUrl,
                      after_image: caseAfterUrl,
                    }),
                  });
                  setCaseTitle('');
                  setCaseDesc('');
                  setCaseBeforeUrl('');
                  setCaseAfterUrl('');
                  await loadDashboard(token);
                  onClinicUpdated();
                  showToast('Кейс До/После добавлен в галерею');
                }}
                className="px-5 py-2.5 rounded-md bg-[#0F1D2E] text-white text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                Опубликовать кейс
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {cases.map((c) => (
                <div key={c.id} className="p-4 rounded-xl border border-[#E5E0D5] bg-white flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#8F713D]">{c.category}</div>
                    <div className="font-medium text-[#0F1D2E]">{c.title_ru}</div>
                    <div className="text-xs text-[#4B5563]">{c.description_ru}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminFetch(`/api/admin/cases/${c.id}`, { method: 'DELETE' });
                      await loadDashboard(token);
                      onClinicUpdated();
                    }}
                    className="p-2 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6. REVIEWS & FEEDBACK */}
        {tab === 'reviews' && (
          <div className="space-y-8">
            <div className="rounded-xl border border-[#E5E0D5] bg-white p-6 space-y-4">
              <h2 className="font-serif text-2xl text-[#0F1D2E]">Добавить отзыв с согласия пациента</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                  placeholder="Имя пациента"
                  className="px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
                />
                <input
                  value={revService}
                  onChange={(e) => setRevService(e.target.value)}
                  placeholder="Услуга"
                  className="px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
                />
                <select
                  value={revRating}
                  onChange={(e) => setRevRating(Number(e.target.value))}
                  className="px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      Оценка: {r}
                    </option>
                  ))}
                </select>
                <select
                  value={revMediaType}
                  onChange={(e) => setRevMediaType(e.target.value as typeof revMediaType)}
                  className="px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
                >
                  <option value="text">Текстовый отзыв</option>
                  <option value="photo">Фото-отзыв</option>
                  <option value="video">Видео-отзыв (ссылка)</option>
                </select>
                {revMediaType !== 'text' && (
                  <div className="sm:col-span-2 flex gap-2">
                    <input
                      value={revMediaUrl}
                      onChange={(e) => setRevMediaUrl(e.target.value)}
                      placeholder="URL фото или видео"
                      className="flex-1 px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
                    />
                    {revMediaType === 'photo' && (
                      <label className="px-3 py-2 text-xs border border-dashed border-[#B5945B] rounded bg-[#FAF9F6] cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap">
                        <Upload className="w-3.5 h-3.5 text-[#B5945B]" />
                        <span>Загрузить</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleFileUpload(f, setRevMediaUrl);
                          }}
                        />
                      </label>
                    )}
                  </div>
                )}
              </div>
              <textarea
                rows={2}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Текст отзыва"
                className="w-full px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
              />
              <button
                type="button"
                disabled={!revName || !revComment}
                onClick={async () => {
                  await adminFetch('/api/admin/reviews', {
                    method: 'POST',
                    body: JSON.stringify({
                      patient_name: revName,
                      service_name: revService,
                      rating: revRating,
                      comment: revComment,
                      media_type: revMediaType,
                      media_url: revMediaUrl,
                      consent_given: true,
                    }),
                  });
                  setRevName('');
                  setRevService('');
                  setRevComment('');
                  setRevMediaUrl('');
                  await loadDashboard(token);
                  onClinicUpdated();
                  showToast('Отзыв опубликован');
                }}
                className="px-5 py-2.5 rounded-md bg-[#0F1D2E] text-white text-xs font-medium cursor-pointer"
              >
                Опубликовать отзыв
              </button>
            </div>

            <div className="rounded-xl border border-[#E5E0D5] bg-white p-6 space-y-4">
              <h3 className="font-serif text-xl text-[#0F1D2E]">Модерация отзывов</h3>
              {reviews.length === 0 ? (
                <p className="text-sm text-[#6B7280]">Отзывов пока нет.</p>
              ) : (
                <div className="space-y-3">
                  {reviews.map((r) => (
                    <div key={r.id} className="p-4 rounded-lg border border-[#E5E0D5] bg-[#FAF9F6] flex flex-wrap justify-between gap-4">
                      <div className="max-w-xl space-y-1">
                        <div className="text-sm font-medium text-[#0F1D2E]">
                          {r.patient_name} · {r.rating}/5 · <span className="text-[#8F713D]">{r.status}</span>
                        </div>
                        <p className="text-xs text-[#374151]">{r.comment}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {r.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await adminFetch(`/api/admin/reviews/${r.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ status: 'approved' }),
                              });
                              await loadDashboard(token);
                              onClinicUpdated();
                            }}
                            className="px-3 py-1.5 rounded bg-[#0F1D2E] text-white text-xs cursor-pointer"
                          >
                            Одобрить
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await adminFetch(`/api/admin/reviews/${r.id}`, { method: 'DELETE' });
                            await loadDashboard(token);
                            onClinicUpdated();
                          }}
                          className="px-3 py-1.5 rounded border border-red-200 text-red-700 text-xs cursor-pointer"
                        >
                          Удалить
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#E5E0D5] bg-white p-6 space-y-4">
              <h3 className="font-serif text-xl text-[#0F1D2E]">Обращения и переводы из чат-бота</h3>
              {feedback.length === 0 ? (
                <p className="text-sm text-[#6B7280]">Обращений пока нет.</p>
              ) : (
                <div className="space-y-3">
                  {feedback.map((f) => (
                    <div key={f.id} className="p-4 rounded-lg border border-[#E5E0D5] bg-[#FAF9F6] flex justify-between items-center gap-4">
                      <div>
                        <div className="text-sm font-medium text-[#0F1D2E]">
                          {f.name} ({f.phone}) · <span className="text-xs text-[#8F713D]">{f.source}</span>
                        </div>
                        <p className="text-xs text-[#4B5563] mt-0.5">{f.message}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminFetch(`/api/admin/feedback/${f.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ resolved: !f.resolved }),
                          });
                          await loadDashboard(token);
                        }}
                        className={`px-3 py-1.5 rounded text-xs cursor-pointer ${
                          f.resolved ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-[#0F1D2E] text-white'
                        }`}
                      >
                        {f.resolved ? 'Обработано' : 'Отметить выполненным'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 7. CLINIC SETTINGS */}
        {tab === 'settings' && settings && (
          <SettingsEditor
            settings={settings}
            onSave={async (updated) => {
              await adminFetch('/api/admin/settings', {
                method: 'PUT',
                body: JSON.stringify(updated),
              });
              await loadDashboard(token);
              onClinicUpdated();
              showToast('Настройки клиники сохранены');
            }}
          />
        )}
      </div>
    </div>
  );
}

function ServiceRowEditor({
  service,
  onSave,
}: {
  service: ServiceItem;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [priceFrom, setPriceFrom] = useState(service.price_from);
  const [priceTo, setPriceTo] = useState(service.price_to || '');
  const [duration, setDuration] = useState(service.duration_min);
  const [shortDesc, setShortDesc] = useState(service.short_desc_ru);

  return (
    <div className="p-4 rounded-lg border border-[#E5E0D5] bg-[#FAF9F6] grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
      <div className="lg:col-span-4">
        <div className="font-medium text-sm text-[#0F1D2E]">{service.name_ru}</div>
        <input
          value={shortDesc}
          onChange={(e) => setShortDesc(e.target.value)}
          className="mt-1 w-full px-2.5 py-1.5 text-xs bg-white border border-[#E5E0D5] rounded"
        />
      </div>
      <div className="lg:col-span-2">
        <label className="block text-[10px] text-[#6B7280]">Цена от (сом)</label>
        <input
          type="number"
          value={priceFrom}
          onChange={(e) => setPriceFrom(Number(e.target.value))}
          className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E5E0D5] rounded tabular-nums"
        />
      </div>
      <div className="lg:col-span-2">
        <label className="block text-[10px] text-[#6B7280]">Цена до (сом)</label>
        <input
          type="number"
          value={priceTo}
          onChange={(e) => setPriceTo(e.target.value)}
          className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E5E0D5] rounded tabular-nums"
        />
      </div>
      <div className="lg:col-span-2">
        <label className="block text-[10px] text-[#6B7280]">Длит. (мин)</label>
        <input
          type="number"
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E5E0D5] rounded tabular-nums"
        />
      </div>
      <div className="lg:col-span-2 text-right">
        <button
          type="button"
          onClick={() =>
            onSave({
              price_from: priceFrom,
              price_to: priceTo ? Number(priceTo) : null,
              duration_min: duration,
              short_desc_ru: shortDesc,
            })
          }
          className="inline-flex items-center gap-1 px-4 py-2 rounded bg-[#0F1D2E] text-white text-xs font-medium cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          {formatKgs(priceFrom)} с
        </button>
      </div>
    </div>
  );
}

function DoctorRowEditor({
  doctor,
  onUploadPhoto,
  onSave,
  onDelete,
}: {
  doctor: DoctorItem;
  onUploadPhoto: (file: File, cb: (url: string) => void) => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [name, setName] = useState(doctor.name);
  const [spec, setSpec] = useState(doctor.specialty_ru);
  const [dirs, setDirs] = useState(doctor.directions_ru);
  const [exp, setExp] = useState(doctor.experience);
  const [edu, setEdu] = useState(doctor.education);
  const [cert, setCert] = useState(doctor.certificates);
  const [ach, setAch] = useState(doctor.achievements);
  const [photo, setPhoto] = useState(doctor.photo_url);

  return (
    <div className="p-6 rounded-xl border border-[#E5E0D5] bg-white space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Имя" className="px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]" />
        <input value={spec} onChange={(e) => setSpec(e.target.value)} placeholder="Специализация" className="px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]" />
        <input value={dirs} onChange={(e) => setDirs(e.target.value)} placeholder="Направления" className="px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]" />
        <input value={exp} onChange={(e) => setExp(e.target.value)} placeholder="Стаж работы" className="px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]" />
        <input value={edu} onChange={(e) => setEdu(e.target.value)} placeholder="Образование" className="px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]" />
        <input value={cert} onChange={(e) => setCert(e.target.value)} placeholder="Сертификаты" className="px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]" />
        <input value={ach} onChange={(e) => setAch(e.target.value)} placeholder="Достижения" className="sm:col-span-2 px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]" />
        <label className="px-3 py-2 text-xs border border-dashed border-[#B5945B] rounded bg-[#FAF9F6] cursor-pointer flex items-center gap-2">
          <Upload className="w-3.5 h-3.5 text-[#B5945B]" />
          <span>Загрузить портрет</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUploadPhoto(f, setPhoto);
            }}
          />
        </label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() =>
            onSave({
              name,
              specialty_ru: spec,
              directions_ru: dirs,
              experience: exp,
              education: edu,
              certificates: cert,
              achievements: ach,
              photo_url: photo,
            })
          }
          className="px-5 py-2 rounded-md bg-[#0F1D2E] text-white text-xs font-medium cursor-pointer"
        >
          Сохранить врача
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-red-200 text-red-700 text-xs font-medium hover:bg-red-50 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Удалить
        </button>
      </div>
    </div>
  );
}

function SettingsEditor({
  settings,
  onSave,
}: {
  settings: ClinicSettings;
  onSave: (updated: ClinicSettings) => Promise<void>;
}) {
  const [form, setForm] = useState<ClinicSettings>(settings);
  const [geocoding, setGeocoding] = useState(false);
  const [geoMessage, setGeoMessage] = useState('');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const syncMapLinksFromCoords = () => {
    const lat = Number(form.lat);
    const lng = Number(form.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    setForm((prev) => ({
      ...prev,
      google_maps_url: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
      twogis_url: `https://2gis.kg/bishkek/geo/${lng},${lat}`,
    }));
  };

  const findAddressOnMap = async () => {
    const query = form.address_ru.trim();
    if (!query) return;
    setGeocoding(true);
    setGeoMessage('');
    try {
      const searchQ = /бишкек|bishkek/i.test(query) ? query : `Бишкек, ${query}`;
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(searchQ)}`
      );
      const data = (await res.json()) as Array<{ lat?: string; lon?: string }>;
      if (Array.isArray(data) && data[0]?.lat && data[0]?.lon) {
        const nextLat = Number(Number(data[0].lat).toFixed(6));
        const nextLng = Number(Number(data[0].lon).toFixed(6));
        setForm((prev) => ({
          ...prev,
          lat: nextLat,
          lng: nextLng,
          google_maps_url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
          twogis_url: `https://2gis.kg/bishkek/geo/${nextLng},${nextLat}`,
        }));
        setGeoMessage(`Координаты найдены: ${nextLat}, ${nextLng}`);
      } else {
        setForm((prev) => ({
          ...prev,
          google_maps_url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
        }));
        setGeoMessage('Адрес обновлён на Google-карте (для 2GIS при необходимости уточните координаты).');
      }
    } catch {
      setGeoMessage('Не удалось автоматически определить координаты, но предпросмотр карты обновлён по адресу.');
    } finally {
      setGeocoding(false);
    }
  };

  const previewQuery = form.address_ru.trim() || `${form.lat},${form.lng}`;

  return (
    <div className="rounded-xl border border-[#E5E0D5] bg-white p-6 space-y-5">
      <h2 className="font-serif text-2xl text-[#0F1D2E]">Настройки клиники, карта и SEO</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-[#6B7280] mb-1">Название клиники</label>
          <input
            value={form.clinic_name}
            onChange={(e) => setForm({ ...form, clinic_name: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#6B7280] mb-1">Телефон</label>
          <input
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#6B7280] mb-1">WhatsApp (только цифры, напр. 996555880880)</label>
          <input
            value={form.whatsapp}
            onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#6B7280] mb-1">Instagram</label>
          <input
            value={form.instagram}
            onChange={(e) => setForm({ ...form, instagram: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#6B7280] mb-1">Email</label>
          <input
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#6B7280] mb-1">Адрес (RU)</label>
          <div className="flex gap-2">
            <input
              value={form.address_ru}
              onChange={(e) => setForm({ ...form, address_ru: e.target.value })}
              className="flex-1 px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
            />
            <button
              type="button"
              onClick={findAddressOnMap}
              disabled={geocoding}
              className="px-3 py-2 text-xs rounded border border-[#E5E0D5] bg-[#FAF9F6] hover:border-[#B5945B] cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              {geocoding ? 'Поиск...' : 'Найти на карте'}
            </button>
          </div>
          {geoMessage && <div className="text-[11px] text-[#8F713D] mt-1">{geoMessage}</div>}
        </div>
        <div>
          <label className="block text-xs text-[#6B7280] mb-1">Адрес (KY)</label>
          <input
            value={form.address_ky}
            onChange={(e) => setForm({ ...form, address_ky: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#6B7280] mb-1">Адрес (EN)</label>
          <input
            value={form.address_en}
            onChange={(e) => setForm({ ...form, address_en: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#6B7280] mb-1">Широта карты (Latitude)</label>
          <input
            type="number"
            step="any"
            value={form.lat}
            onChange={(e) => setForm({ ...form, lat: Number(e.target.value) })}
            className="w-full px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6] tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs text-[#6B7280] mb-1">Долгота карты (Longitude)</label>
          <div className="flex gap-2">
            <input
              type="number"
              step="any"
              value={form.lng}
              onChange={(e) => setForm({ ...form, lng: Number(e.target.value) })}
              className="flex-1 px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6] tabular-nums"
            />
            <button
              type="button"
              onClick={syncMapLinksFromCoords}
              className="px-3 py-2 text-xs rounded border border-[#E5E0D5] bg-[#FAF9F6] hover:border-[#B5945B] cursor-pointer whitespace-nowrap"
            >
              Обновить ссылки
            </button>
          </div>
        </div>
        <div>
          <label className="block text-xs text-[#6B7280] mb-1">Ссылка Google Maps</label>
          <input
            value={form.google_maps_url}
            onChange={(e) => setForm({ ...form, google_maps_url: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#6B7280] mb-1">Ссылка 2GIS</label>
          <input
            value={form.twogis_url}
            onChange={(e) => setForm({ ...form, twogis_url: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#6B7280] mb-1">График работы (RU)</label>
          <input
            value={form.hours_ru}
            onChange={(e) => setForm({ ...form, hours_ru: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#6B7280] mb-1">График работы (KY)</label>
          <input
            value={form.hours_ky}
            onChange={(e) => setForm({ ...form, hours_ky: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#6B7280] mb-1">График работы (EN)</label>
          <input
            value={form.hours_en}
            onChange={(e) => setForm({ ...form, hours_en: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#6B7280] mb-1">Google Analytics Measurement ID (G-XXXXXXXXXX)</label>
          <input
            value={form.ga_measurement_id}
            onChange={(e) => setForm({ ...form, ga_measurement_id: e.target.value })}
            placeholder="G-..."
            className="w-full px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#6B7280] mb-1">Google Search Console Verification Code</label>
          <input
            value={form.gsc_verification}
            onChange={(e) => setForm({ ...form, gsc_verification: e.target.value })}
            placeholder="google-site-verification token"
            className="w-full px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs text-[#6B7280] mb-1">Условия гарантии клиники (RU)</label>
          <textarea
            rows={2}
            value={form.warranty_note_ru}
            onChange={(e) => setForm({ ...form, warranty_note_ru: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#E5E0D5] rounded bg-[#FAF9F6]"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs text-[#6B7280] mb-1.5">Предпросмотр карты по введённому адресу</label>
          <div className="w-full h-64 rounded-xl overflow-hidden border border-[#E5E0D5] bg-[#EFECE6]">
            <iframe
              key={previewQuery}
              title="Предпросмотр карты клиники"
              src={buildGoogleEmbedUrl(previewQuery, 'ru')}
              className="w-full h-full border-0"
              loading="lazy"
            />
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onSave(form)}
        className="px-6 py-3 rounded-md bg-[#0F1D2E] text-white text-sm font-medium cursor-pointer"
      >
        Сохранить настройки
      </button>
    </div>
  );
}
