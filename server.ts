import express from 'express';
import type { Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { db, uploadsDir } from './server/db.ts';
import {
  getAuthConfigurationStatus,
  hashPassword,
  requireAdmin,
  signSessionToken,
  timingSafeCompareString,
  verifyPassword,
} from './server/auth.ts';
import { buildAutoReply } from './server/autoReply.ts';
import { registerPaymentRoutes } from './server/payments.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.use(express.json({ limit: '8mb' }));
app.use('/uploads', express.static(uploadsDir));

function sanitizeString(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function validatePhone(phone: string): boolean {
  const digits = phone.replace(/[^\d+]/g, '');
  return digits.length >= 9 && digits.length <= 18;
}

function getBishkekDateStr(): string {
  const bishkekMs = Date.now() + 6 * 60 * 60 * 1000;
  return new Date(bishkekMs).toISOString().slice(0, 10);
}

function getPublicClinicData() {
  const settings = db.prepare('SELECT * FROM clinic_settings WHERE id = 1').get();
  const services = db.prepare('SELECT * FROM services ORDER BY sort_order ASC, id ASC').all();
  const doctors = db.prepare('SELECT * FROM doctors WHERE active = 1 ORDER BY id ASC').all();
  const cases = db.prepare('SELECT * FROM before_after_cases ORDER BY id DESC').all();
  const reviews = db
    .prepare("SELECT * FROM reviews WHERE status = 'approved' AND consent_given = 1 ORDER BY id DESC")
    .all();

  return { settings, services, doctors, cases, reviews };
}

// SEO endpoints
app.get('/robots.txt', (_req: Request, res: Response) => {
  const baseUrl = (process.env.APP_URL || '').replace(/\/$/, '');
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\n${baseUrl ? `Sitemap: ${baseUrl}/sitemap.xml\n` : ''}`
  );
});

app.get('/sitemap.xml', (_req: Request, res: Response) => {
  const baseUrl = (process.env.APP_URL || 'https://auradental.kg').replace(/\/$/, '');
  const services = db.prepare('SELECT slug FROM services').all() as { slug: string }[];
  const staticPaths = ['', '/about', '/services', '/doctors', '/prices', '/works', '/reviews', '/booking', '/contacts'];
  const urls = [
    ...staticPaths.map((p) => `${baseUrl}${p}`),
    ...services.map((s) => `${baseUrl}/services/${s.slug}`),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u}</loc><changefreq>weekly</changefreq></url>`)
    .join('\n')}\n</urlset>`;
  res.type('application/xml').send(xml);
});

// Public clinic catalog
app.get('/api/clinic', (_req: Request, res: Response) => {
  res.json(getPublicClinicData());
});

// Real database-backed available slots
app.get('/api/slots', (req: Request, res: Response) => {
  const doctorId = req.query.doctorId ? Number(req.query.doctorId) : null;
  const date = typeof req.query.date === 'string' ? req.query.date.trim() : '';
  const todayStr = getBishkekDateStr();

  if (date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ error: 'Invalid date format' });
      return;
    }
    const query = doctorId
      ? db.prepare(`
          SELECT ts.id, ts.doctor_id, ts.slot_date, ts.slot_time, d.name as doctor_name
          FROM time_slots ts
          JOIN doctors d ON d.id = ts.doctor_id
          WHERE ts.status = 'available' AND ts.slot_date = ? AND ts.doctor_id = ? AND d.active = 1
          ORDER BY ts.slot_time ASC
        `)
      : db.prepare(`
          SELECT ts.id, ts.doctor_id, ts.slot_date, ts.slot_time, d.name as doctor_name
          FROM time_slots ts
          JOIN doctors d ON d.id = ts.doctor_id
          WHERE ts.status = 'available' AND ts.slot_date = ? AND d.active = 1
          ORDER BY ts.slot_time ASC, ts.doctor_id ASC
        `);

    const slots = doctorId ? query.all(date, doctorId) : query.all(date);
    res.json({ slots });
    return;
  }

  // Return summary of dates that have actual available slots from today forward
  const dateQuery = doctorId
    ? db.prepare(`
        SELECT ts.slot_date, COUNT(*) as available_count
        FROM time_slots ts
        JOIN doctors d ON d.id = ts.doctor_id
        WHERE ts.status = 'available' AND ts.slot_date >= ? AND ts.doctor_id = ? AND d.active = 1
        GROUP BY ts.slot_date
        ORDER BY ts.slot_date ASC
      `)
    : db.prepare(`
        SELECT ts.slot_date, COUNT(*) as available_count
        FROM time_slots ts
        JOIN doctors d ON d.id = ts.doctor_id
        WHERE ts.status = 'available' AND ts.slot_date >= ? AND d.active = 1
        GROUP BY ts.slot_date
        ORDER BY ts.slot_date ASC
      `);

  const dates = doctorId ? dateQuery.all(todayStr, doctorId) : dateQuery.all(todayStr);
  res.json({ dates });
});

// Create appointment atomically
app.post('/api/appointments', (req: Request, res: Response) => {
  const serviceId = Number(req.body?.serviceId);
  const slotId = Number(req.body?.slotId);
  const patientName = sanitizeString(req.body?.patientName, 120);
  const patientPhone = sanitizeString(req.body?.patientPhone, 40);
  const notes = sanitizeString(req.body?.notes, 500);
  const language = ['ru', 'ky', 'en'].includes(req.body?.language) ? req.body.language : 'ru';
  const reminderEnabled = req.body?.reminderEnabled !== false ? 1 : 0;
  const consentAccepted = req.body?.consentAccepted === true ? 1 : 0;

  if (!serviceId || !slotId || patientName.length < 2 || !validatePhone(patientPhone) || !consentAccepted) {
    res.status(400).json({ error: 'Please complete all required booking fields and privacy consent.' });
    return;
  }

  const service = db.prepare('SELECT id, name_ru, name_ky, name_en FROM services WHERE id = ?').get(serviceId) as
    | { id: number; name_ru: string; name_ky: string; name_en: string }
    | undefined;
  if (!service) {
    res.status(404).json({ error: 'Selected service was not found.' });
    return;
  }

  const bookTx = db.transaction(() => {
    const slot = db
      .prepare(`
        SELECT ts.*, d.name as doctor_name
        FROM time_slots ts
        JOIN doctors d ON d.id = ts.doctor_id
        WHERE ts.id = ?
      `)
      .get(slotId) as
      | { id: number; doctor_id: number; slot_date: string; slot_time: string; status: string; doctor_name: string }
      | undefined;

    if (!slot || slot.status !== 'available') {
      return null;
    }

    const updated = db
      .prepare("UPDATE time_slots SET status = 'booked' WHERE id = ? AND status = 'available'")
      .run(slotId);
    if (updated.changes === 0) {
      return null;
    }

    const bookingCode = `AD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const now = new Date().toISOString();

    const insertRes = db
      .prepare(`
        INSERT INTO appointments (
          booking_code, service_id, doctor_id, slot_id,
          appointment_date, appointment_time, patient_name, patient_phone,
          notes, language, status, reminder_enabled, consent_accepted, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)
      `)
      .run(
        bookingCode,
        service.id,
        slot.doctor_id,
        slot.id,
        slot.slot_date,
        slot.slot_time,
        patientName,
        patientPhone,
        notes,
        language,
        reminderEnabled,
        consentAccepted,
        now
      );

    db.prepare(`
      INSERT INTO admin_notifications (type, title, body, is_read, created_at)
      VALUES ('appointment', ?, ?, 0, ?)
    `).run(
      `Новая запись ${bookingCode}`,
      `${patientName} (${patientPhone}) — ${service.name_ru}, ${slot.doctor_name}, ${slot.slot_date} в ${slot.slot_time}`,
      now
    );

    return {
      id: insertRes.lastInsertRowid,
      bookingCode,
      serviceName: service.name_ru,
      doctorName: slot.doctor_name,
      date: slot.slot_date,
      time: slot.slot_time,
      patientName,
      patientPhone,
      reminderEnabled: Boolean(reminderEnabled),
    };
  });

  const result = bookTx();
  if (!result) {
    res.status(409).json({ error: 'This time slot is no longer available. Please choose another time.' });
    return;
  }

  res.status(201).json({ appointment: result });
});

// Patient reviews submission (requires consent and enters moderation queue)
app.post('/api/reviews', (req: Request, res: Response) => {
  const patientName = sanitizeString(req.body?.patientName, 80);
  const rating = Number(req.body?.rating);
  const comment = sanitizeString(req.body?.comment, 1000);
  const serviceName = sanitizeString(req.body?.serviceName, 120);
  const consentGiven = req.body?.consentGiven === true ? 1 : 0;

  if (patientName.length < 2 || comment.length < 8 || !Number.isInteger(rating) || rating < 1 || rating > 5 || !consentGiven) {
    res.status(400).json({ error: 'Please provide your name, rating, review text, and consent to publish.' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO reviews (patient_name, rating, comment, service_name, media_type, media_url, consent_given, status, created_at)
    VALUES (?, ?, ?, ?, 'text', '', ?, 'pending', ?)
  `).run(patientName, rating, comment, serviceName, consentGiven, now);

  db.prepare(`
    INSERT INTO admin_notifications (type, title, body, is_read, created_at)
    VALUES ('review', ?, ?, 0, ?)
  `).run(`Новый отзыв на модерации`, `${patientName} (${rating}/5): ${comment.slice(0, 100)}`, now);

  res.status(201).json({ ok: true });
});

// Callback / contact / chatbot escalation
app.post('/api/feedback', (req: Request, res: Response) => {
  const source = ['contact', 'chatbot', 'callback'].includes(req.body?.source) ? req.body.source : 'contact';
  const name = sanitizeString(req.body?.name, 100);
  const phone = sanitizeString(req.body?.phone, 40);
  const message = sanitizeString(req.body?.message, 1000);
  const language = ['ru', 'ky', 'en'].includes(req.body?.language) ? req.body.language : 'ru';

  if (name.length < 2 || !validatePhone(phone)) {
    res.status(400).json({ error: 'Please enter your name and valid phone number.' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO feedback_messages (source, name, phone, message, language, resolved, created_at)
    VALUES (?, ?, ?, ?, ?, 0, ?)
  `).run(source, name, phone, message, language, now);

  db.prepare(`
    INSERT INTO admin_notifications (type, title, body, is_read, created_at)
    VALUES ('escalation', ?, ?, 0, ?)
  `).run(
    source === 'chatbot' ? 'Обращение из чат-бота к администратору' : 'Заявка на обратный звонок',
    `${name} (${phone}): ${message || 'Просит связаться'}`,
    now
  );

  res.status(201).json({ ok: true });
});

// Smart Bilingual (RU / KY) Clinic Chatbot powered by Gemini API
app.post('/api/chat', async (req: Request, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const message = sanitizeString(req.body?.message, 1200);
  const lang = req.body?.language === 'ky' ? 'ky' : req.body?.language === 'en' ? 'en' : 'ru';
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];

  if (!message) {
    res.status(400).json({ error: 'Message cannot be empty.' });
    return;
  }

  // Without a Gemini key the chat still works with keyword answers from the database.
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.json({ reply: buildAutoReply(message, lang, getBishkekDateStr()) });
    return;
  }

  const settings = db.prepare('SELECT * FROM clinic_settings WHERE id = 1').get() as Record<string, string>;
  const services = db
    .prepare('SELECT slug, name_ru, name_ky, name_en, price_from, price_to, duration_min, short_desc_ru, short_desc_ky FROM services ORDER BY sort_order ASC')
    .all() as Array<Record<string, unknown>>;
  const doctors = db
    .prepare('SELECT id, name, specialty_ru, specialty_ky, directions_ru, directions_ky FROM doctors WHERE active = 1')
    .all() as Array<Record<string, unknown>>;
  const todayStr = getBishkekDateStr();
  const freeSlots = db
    .prepare(`
      SELECT ts.slot_date, ts.slot_time, d.name as doctor_name
      FROM time_slots ts
      JOIN doctors d ON d.id = ts.doctor_id
      WHERE ts.status = 'available' AND ts.slot_date >= ? AND d.active = 1
      ORDER BY ts.slot_date ASC, ts.slot_time ASC
      LIMIT 24
    `)
    .all(todayStr) as Array<{ slot_date: string; slot_time: string; doctor_name: string }>;

  const clinicContext = `
Клиника: ${settings.clinic_name}
Адрес (RU): ${settings.address_ru}
Дареги (KY): ${settings.address_ky}
График (RU): ${settings.hours_ru}
Иш убактысы (KY): ${settings.hours_ky}
Телефон: ${settings.phone} | WhatsApp: +${settings.whatsapp} | Instagram: ${settings.instagram}

Услуги и ориентировочные цены в сомах (KGS):
${services
  .map(
    (s) =>
      `- ${s.name_ru} / ${s.name_ky} (slug: ${s.slug}): от ${s.price_from}${s.price_to ? ` до ${s.price_to}` : ''} сом (${s.duration_min} мин)`
  )
  .join('\n')}

Врачи клиники:
${doctors
  .map((d) => `- ${d.name}: ${d.specialty_ru} / ${d.specialty_ky}. Направления: ${d.directions_ru}`)
  .join('\n')}

Реальные ближайшие свободные окошки в расписании:
${
  freeSlots.length > 0
    ? freeSlots.map((sl) => `- ${sl.slot_date} в ${sl.slot_time} (${sl.doctor_name})`).join('\n')
    : 'На ближайшие дни свободных окошек в онлайн-расписании сейчас нет — предложите связаться с администратором.'
}
`.trim();

  const systemInstruction = `
Ты — вежливый, премиальный цифровой консьерж стоматологической клиники "${settings.clinic_name}" в городе Бишкек, Кыргызстан.
Язык интерфейса пользователя: ${lang === 'ky' ? 'кыргызский (KY)' : lang === 'en' ? 'English' : 'русский (RU)'}. Отвечай на том языке, на котором пишет пациент (русский или кыргызский; если вопрос на английском — на английском).

Твои задачи:
1. Приветствовать и консультировать по услугам, врачам, графику работы, адресу и ориентировочным ценам строго на основе актуальной базы клиники ниже.
2. Помогать подобрать профильного врача или услугу и подсказывать реальные ближайшие свободные даты и время из расписания.
3. Всегда напоминай, что точная стоимость лечения определяется после очной консультации и диагностики.
4. КРИТИЧЕСКОЕ ПРАВИЛО БЕЗОПАСНОСТИ: Никогда самостоятельно не ставь медицинские диагнозы, не расшифровывай симптомы как диагноз и не назначай лекарства или схемы лечения. При боли, отёке, травме или сложных клинических вопросах мягко рекомендуй очный осмотр у врача или перевод вопроса администратору клиники.
5. Не придумывай несуществующие цены, стаж, сертификаты или свободные слоты.
6. Отвечай лаконично, структурированно, доброжелательно и без канцеляризмов (до 120–150 слов, если не спрашивают подробный список цен). Не используй звёздочки для жирного шрифта (**) или символы # — пиши чистым текстом с аккуратными переносами строк и маркерами «•» или «—».

Данные клиники из базы данных:
${clinicContext}
`.trim();

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const rawHistory = (history as unknown[])
      .filter((h: unknown): h is { role: 'user' | 'model'; text: string } => {
        if (!h || typeof h !== 'object') return false;
        const obj = h as Record<string, unknown>;
        return (obj.role === 'user' || obj.role === 'model') && typeof obj.text === 'string' && obj.text.trim().length > 0;
      })
      .map((h: { role: 'user' | 'model'; text: string }) => ({
        role: h.role,
        parts: [{ text: h.text.trim().slice(0, 800) }],
      }));

    // Ensure conversation history starts with a user turn before appending the new user message
    const firstUserIdx = rawHistory.findIndex((item) => item.role === 'user');
    const validHistory = firstUserIdx >= 0 ? rawHistory.slice(firstUserIdx) : [];

    const generateWithRetry = async () => {
      let lastError: unknown;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          return await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: [...validHistory, { role: 'user', parts: [{ text: message }] }],
            config: {
              systemInstruction,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });
        } catch (attemptErr) {
          lastError = attemptErr;
          const errStatus = typeof (attemptErr as { status?: number })?.status === 'number'
            ? (attemptErr as { status: number }).status
            : 500;
          if ((errStatus === 503 || errStatus === 500) && attempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 900));
            continue;
          }
          throw attemptErr;
        }
      }
      throw lastError;
    };

    const response = await generateWithRetry();

    const replyText = response.text?.trim();
    if (!replyText) {
      res.status(502).json({ error: 'Пустой ответ от ИИ-сервиса. Попробуйте ещё раз.' });
      return;
    }

    res.json({ reply: replyText });
  } catch (err) {
    console.error('Gemini chat error:', err);
    const errObj = err as { status?: number; message?: string };
    const status = typeof errObj?.status === 'number' ? errObj.status : 500;
    const rawMsg = typeof errObj?.message === 'string' ? errObj.message : '';

    let userMessage =
      lang === 'ky'
        ? 'Азыр ЖИ-кеңешчиден жооп алуу мүмкүн болбой жатат. Администраторго кайрылыңыз.'
        : lang === 'en'
          ? 'Unable to reach the AI assistant right now. Please contact the clinic administrator.'
          : 'Не удалось получить ответ от ИИ-консультанта прямо сейчас. Вы можете передать вопрос администратору.';

    if (status === 403 || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('API_KEY_INVALID') || status === 400) {
      userMessage =
        lang === 'ky'
          ? 'ЖИ-кеңешчи иштебей жатат: Settings > Secrets бөлүмүнөн GEMINI_API_KEY ачкычын текшериңиз.'
          : lang === 'en'
            ? 'AI assistant unavailable: please verify GEMINI_API_KEY in Settings > Secrets.'
            : 'ИИ-консультант временно не может ответить: проверьте GEMINI_API_KEY в разделе Settings > Secrets (или свяжитесь с администратором).';
    } else if (status === 429 || rawMsg.includes('RESOURCE_EXHAUSTED')) {
      userMessage =
        lang === 'ky'
          ? 'ЖИ-сервисинин лимити убактылуу толду. Бир аздан кийин кайталап көрүңүз же администраторго жазыңыз.'
          : lang === 'en'
            ? 'AI service quota temporarily reached. Please try again shortly or message the administrator.'
            : 'Превышен временный лимит запросов к ИИ-сервису. Попробуйте через минуту или напишите администратору.';
    } else if (status === 503) {
      userMessage =
        lang === 'ky'
          ? 'ЖИ-сервери азыр өтө жүктөлгөн (503). Бир нече секунддан кийин кайра аракет кылыңыз же администраторго кайрылыңыз.'
          : lang === 'en'
            ? 'AI service is temporarily overloaded (503). Please try again in a few seconds or contact the administrator.'
            : 'ИИ-сервис временно перегружен (503). Попробуйте повторить вопрос через несколько секунд или передайте его администратору.';
    }

    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: userMessage,
      code: status,
      detail: rawMsg.slice(0, 220),
    });
  }
});

registerPaymentRoutes(app);

// ================= ADMIN ROUTES =================

app.get('/api/admin/status', (_req: Request, res: Response) => {
  res.json(getAuthConfigurationStatus());
});

app.post('/api/admin/bootstrap', (req: Request, res: Response) => {
  // A public deployment must not let the first visitor claim the admin panel.
  if (process.env.VERCEL) {
    res.status(403).json({ error: 'Set the ADMIN_PASSCODE environment variable to enable the admin panel.' });
    return;
  }
  const status = getAuthConfigurationStatus();
  if (!status.needsFirstRunSetup) {
    res.status(403).json({ error: 'Admin password is already configured.' });
    return;
  }
  const password = sanitizeString(req.body?.password, 128);
  if (password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  const hash = hashPassword(password);
  const now = new Date().toISOString();
  db.prepare('INSERT OR REPLACE INTO admin_auth (id, password_hash, created_at) VALUES (1, ?, ?)').run(hash, now);

  const token = signSessionToken();
  res.status(201).json({ token });
});

app.post('/api/admin/login', (req: Request, res: Response) => {
  const password = sanitizeString(req.body?.password, 128);
  if (!password) {
    res.status(400).json({ error: 'Password is required.' });
    return;
  }

  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode.length > 0) {
    if (!timingSafeCompareString(password, envPasscode)) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }
    res.json({ token: signSessionToken() });
    return;
  }

  const row = db.prepare('SELECT password_hash FROM admin_auth WHERE id = 1').get() as
    | { password_hash: string }
    | undefined;
  if (!row || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid admin password.' });
    return;
  }

  res.json({ token: signSessionToken() });
});

app.get('/api/admin/dashboard', requireAdmin, (_req: Request, res: Response) => {
  const appointments = db
    .prepare(`
      SELECT a.*, s.name_ru as service_name, d.name as doctor_name
      FROM appointments a
      LEFT JOIN services s ON s.id = a.service_id
      LEFT JOIN doctors d ON d.id = a.doctor_id
      ORDER BY a.appointment_date DESC, a.appointment_time ASC, a.id DESC
    `)
    .all();

  const slots = db
    .prepare(`
      SELECT ts.*, d.name as doctor_name
      FROM time_slots ts
      JOIN doctors d ON d.id = ts.doctor_id
      ORDER BY ts.slot_date ASC, ts.slot_time ASC
    `)
    .all();

  const doctors = db.prepare('SELECT * FROM doctors ORDER BY id ASC').all();
  const services = db.prepare('SELECT * FROM services ORDER BY sort_order ASC, id ASC').all();
  const cases = db.prepare('SELECT * FROM before_after_cases ORDER BY id DESC').all();
  const reviews = db.prepare('SELECT * FROM reviews ORDER BY id DESC').all();
  const feedback = db.prepare('SELECT * FROM feedback_messages ORDER BY id DESC').all();
  const notifications = db.prepare('SELECT * FROM admin_notifications ORDER BY id DESC LIMIT 40').all();
  const settings = db.prepare('SELECT * FROM clinic_settings WHERE id = 1').get();

  res.json({
    appointments,
    slots,
    doctors,
    services,
    cases,
    reviews,
    feedback,
    notifications,
    settings,
  });
});

app.post('/api/admin/notifications/read', requireAdmin, (_req: Request, res: Response) => {
  db.prepare('UPDATE admin_notifications SET is_read = 1').run();
  res.json({ ok: true });
});

app.patch('/api/admin/appointments/:id', requireAdmin, (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const status = sanitizeString(req.body?.status, 30);
  const newSlotId = req.body?.newSlotId ? Number(req.body.newSlotId) : null;

  if (!id) {
    res.status(400).json({ error: 'Invalid appointment ID.' });
    return;
  }

  const tx = db.transaction(() => {
    const appt = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id) as
      | { id: number; slot_id: number | null; status: string }
      | undefined;
    if (!appt) return { error: 'Not found', code: 404 };

    if (newSlotId) {
      const targetSlot = db
        .prepare("SELECT * FROM time_slots WHERE id = ? AND status = 'available'")
        .get(newSlotId) as { id: number; doctor_id: number; slot_date: string; slot_time: string } | undefined;
      if (!targetSlot) return { error: 'Target time slot is not available.', code: 409 };

      if (appt.slot_id) {
        db.prepare("UPDATE time_slots SET status = 'available' WHERE id = ?").run(appt.slot_id);
      }
      db.prepare("UPDATE time_slots SET status = 'booked' WHERE id = ?").run(targetSlot.id);
      db.prepare(`
        UPDATE appointments
        SET slot_id = ?, doctor_id = ?, appointment_date = ?, appointment_time = ?, status = 'rescheduled'
        WHERE id = ?
      `).run(targetSlot.id, targetSlot.doctor_id, targetSlot.slot_date, targetSlot.slot_time, id);
      return { ok: true };
    }

    if (!['pending', 'confirmed', 'rescheduled', 'cancelled', 'completed'].includes(status)) {
      return { error: 'Invalid status', code: 400 };
    }

    if (status === 'cancelled' && appt.slot_id) {
      db.prepare("UPDATE time_slots SET status = 'available' WHERE id = ?").run(appt.slot_id);
    }

    db.prepare('UPDATE appointments SET status = ? WHERE id = ?').run(status, id);
    return { ok: true };
  });

  const result = tx();
  if ('error' in result && result.error) {
    res.status(result.code || 400).json({ error: result.error });
    return;
  }
  res.json({ ok: true });
});

app.post('/api/admin/slots', requireAdmin, (req: Request, res: Response) => {
  const doctorId = Number(req.body?.doctorId);
  const slotDate = sanitizeString(req.body?.slotDate, 20);
  const slotTime = sanitizeString(req.body?.slotTime, 10);

  if (!doctorId || !/^\d{4}-\d{2}-\d{2}$/.test(slotDate) || !/^\d{2}:\d{2}$/.test(slotTime)) {
    res.status(400).json({ error: 'Invalid doctor, date, or time format.' });
    return;
  }

  try {
    db.prepare("INSERT INTO time_slots (doctor_id, slot_date, slot_time, status) VALUES (?, ?, ?, 'available')").run(
      doctorId,
      slotDate,
      slotTime
    );
    res.status(201).json({ ok: true });
  } catch {
    res.status(409).json({ error: 'This slot already exists for the selected doctor.' });
  }
});

app.post('/api/admin/slots/bulk', requireAdmin, (req: Request, res: Response) => {
  const doctorId = Number(req.body?.doctorId);
  const slotDate = sanitizeString(req.body?.slotDate, 20);
  const times = Array.isArray(req.body?.times) ? req.body.times : [];

  if (!doctorId || !/^\d{4}-\d{2}-\d{2}$/.test(slotDate) || times.length === 0) {
    res.status(400).json({ error: 'Invalid bulk slot parameters.' });
    return;
  }

  const insert = db.prepare(
    "INSERT OR IGNORE INTO time_slots (doctor_id, slot_date, slot_time, status) VALUES (?, ?, ?, 'available')"
  );
  const tx = db.transaction(() => {
    for (const t of times) {
      if (typeof t === 'string' && /^\d{2}:\d{2}$/.test(t.trim())) {
        insert.run(doctorId, slotDate, t.trim());
      }
    }
  });
  tx();
  res.status(201).json({ ok: true });
});

app.patch('/api/admin/slots/:id', requireAdmin, (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const status = sanitizeString(req.body?.status, 20);
  if (!id || !['available', 'blocked'].includes(status)) {
    res.status(400).json({ error: 'Only available or blocked status can be toggled directly.' });
    return;
  }
  const current = db.prepare('SELECT status FROM time_slots WHERE id = ?').get(id) as { status: string } | undefined;
  if (!current) {
    res.status(404).json({ error: 'Slot not found' });
    return;
  }
  if (current.status === 'booked') {
    res.status(409).json({ error: 'Slot is currently booked by an appointment.' });
    return;
  }
  db.prepare('UPDATE time_slots SET status = ? WHERE id = ?').run(status, id);
  res.json({ ok: true });
});

app.delete('/api/admin/slots/:id', requireAdmin, (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const current = db.prepare('SELECT status FROM time_slots WHERE id = ?').get(id) as { status: string } | undefined;
  if (!current) {
    res.status(404).json({ error: 'Slot not found' });
    return;
  }
  if (current.status === 'booked') {
    res.status(409).json({ error: 'Cannot delete a booked slot. Cancel the appointment first.' });
    return;
  }
  db.prepare('DELETE FROM time_slots WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.put('/api/admin/services/:id', requireAdmin, (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const priceFrom = Number(req.body?.price_from);
  const priceTo = req.body?.price_to ? Number(req.body.price_to) : null;
  const durationMin = Number(req.body?.duration_min) || 60;
  const shortDescRu = sanitizeString(req.body?.short_desc_ru, 400);
  const shortDescKy = sanitizeString(req.body?.short_desc_ky, 400);
  const shortDescEn = sanitizeString(req.body?.short_desc_en, 400);

  if (!id || !Number.isFinite(priceFrom) || priceFrom < 0) {
    res.status(400).json({ error: 'Invalid service price.' });
    return;
  }

  db.prepare(`
    UPDATE services
    SET price_from = ?, price_to = ?, duration_min = ?,
        short_desc_ru = COALESCE(NULLIF(?, ''), short_desc_ru),
        short_desc_ky = COALESCE(NULLIF(?, ''), short_desc_ky),
        short_desc_en = COALESCE(NULLIF(?, ''), short_desc_en)
    WHERE id = ?
  `).run(priceFrom, priceTo, durationMin, shortDescRu, shortDescKy, shortDescEn, id);

  res.json({ ok: true });
});

app.post('/api/admin/doctors', requireAdmin, (req: Request, res: Response) => {
  const name = sanitizeString(req.body?.name, 120);
  const specialtyRu = sanitizeString(req.body?.specialty_ru, 160);
  const specialtyKy = sanitizeString(req.body?.specialty_ky, 160) || specialtyRu;
  const specialtyEn = sanitizeString(req.body?.specialty_en, 160) || specialtyRu;
  const directionsRu = sanitizeString(req.body?.directions_ru, 300);
  const directionsKy = sanitizeString(req.body?.directions_ky, 300) || directionsRu;
  const directionsEn = sanitizeString(req.body?.directions_en, 300) || directionsRu;
  const experience = sanitizeString(req.body?.experience, 120);
  const education = sanitizeString(req.body?.education, 300);
  const certificates = sanitizeString(req.body?.certificates, 300);
  const achievements = sanitizeString(req.body?.achievements, 300);
  const photoUrl = sanitizeString(req.body?.photo_url, 300) || '/src/assets/images/doctor_specialist_work_1796221590665.jpg';

  if (name.length < 2 || specialtyRu.length < 2) {
    res.status(400).json({ error: 'Doctor name and specialization are required.' });
    return;
  }

  const info = db
    .prepare(`
      INSERT INTO doctors (
        name, specialty_ru, specialty_ky, specialty_en,
        directions_ru, directions_ky, directions_en,
        experience, education, certificates, achievements, photo_url, active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `)
    .run(
      name,
      specialtyRu,
      specialtyKy,
      specialtyEn,
      directionsRu,
      directionsKy,
      directionsEn,
      experience,
      education,
      certificates,
      achievements,
      photoUrl
    );
  res.status(201).json({ id: info.lastInsertRowid });
});

app.put('/api/admin/doctors/:id', requireAdmin, (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const name = sanitizeString(req.body?.name, 120);
  const specialtyRu = sanitizeString(req.body?.specialty_ru, 160);
  const specialtyKy = sanitizeString(req.body?.specialty_ky, 160);
  const specialtyEn = sanitizeString(req.body?.specialty_en, 160);
  const directionsRu = sanitizeString(req.body?.directions_ru, 300);
  const directionsKy = sanitizeString(req.body?.directions_ky, 300);
  const directionsEn = sanitizeString(req.body?.directions_en, 300);
  const experience = sanitizeString(req.body?.experience, 120);
  const education = sanitizeString(req.body?.education, 300);
  const certificates = sanitizeString(req.body?.certificates, 300);
  const achievements = sanitizeString(req.body?.achievements, 300);
  const photoUrl = sanitizeString(req.body?.photo_url, 300);
  const active = req.body?.active === false || req.body?.active === 0 ? 0 : 1;

  if (!id || name.length < 2) {
    res.status(400).json({ error: 'Valid doctor details are required.' });
    return;
  }

  db.prepare(`
    UPDATE doctors
    SET name = ?, specialty_ru = ?, specialty_ky = ?, specialty_en = ?,
        directions_ru = ?, directions_ky = ?, directions_en = ?,
        experience = ?, education = ?, certificates = ?, achievements = ?,
        photo_url = COALESCE(NULLIF(?, ''), photo_url), active = ?
    WHERE id = ?
  `).run(
    name,
    specialtyRu,
    specialtyKy || specialtyRu,
    specialtyEn || specialtyRu,
    directionsRu,
    directionsKy || directionsRu,
    directionsEn || directionsRu,
    experience,
    education,
    certificates,
    achievements,
    photoUrl,
    active,
    id
  );
  res.json({ ok: true });
});

app.delete('/api/admin/doctors/:id', requireAdmin, (req: Request, res: Response) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM doctors WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.post('/api/admin/cases', requireAdmin, (req: Request, res: Response) => {
  const category = sanitizeString(req.body?.category, 40);
  const titleRu = sanitizeString(req.body?.title_ru, 180);
  const titleKy = sanitizeString(req.body?.title_ky, 180) || titleRu;
  const titleEn = sanitizeString(req.body?.title_en, 180) || titleRu;
  const descriptionRu = sanitizeString(req.body?.description_ru, 600);
  const descriptionKy = sanitizeString(req.body?.description_ky, 600) || descriptionRu;
  const descriptionEn = sanitizeString(req.body?.description_en, 600) || descriptionRu;
  const beforeImage = sanitizeString(req.body?.before_image, 300);
  const afterImage = sanitizeString(req.body?.after_image, 300);
  const doctorId = req.body?.doctor_id ? Number(req.body.doctor_id) : null;

  if (!['veneers', 'implants', 'orthodontics', 'restoration'].includes(category) || !titleRu || !beforeImage || !afterImage) {
    res.status(400).json({ error: 'Category, title, before photo, and after photo are required.' });
    return;
  }

  const now = new Date().toISOString();
  const info = db
    .prepare(`
      INSERT INTO before_after_cases (
        category, title_ru, title_ky, title_en,
        description_ru, description_ky, description_en,
        before_image, after_image, doctor_id, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(category, titleRu, titleKy, titleEn, descriptionRu, descriptionKy, descriptionEn, beforeImage, afterImage, doctorId, now);

  res.status(201).json({ id: info.lastInsertRowid });
});

app.delete('/api/admin/cases/:id', requireAdmin, (req: Request, res: Response) => {
  db.prepare('DELETE FROM before_after_cases WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

app.patch('/api/admin/reviews/:id', requireAdmin, (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const status = sanitizeString(req.body?.status, 20);
  if (!['pending', 'approved', 'hidden'].includes(status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }
  db.prepare('UPDATE reviews SET status = ? WHERE id = ?').run(status, id);
  res.json({ ok: true });
});

app.post('/api/admin/reviews', requireAdmin, (req: Request, res: Response) => {
  const patientName = sanitizeString(req.body?.patient_name, 80);
  const rating = Number(req.body?.rating) || 5;
  const comment = sanitizeString(req.body?.comment, 1000);
  const serviceName = sanitizeString(req.body?.service_name, 120);
  const mediaType = ['text', 'photo', 'video'].includes(req.body?.media_type) ? req.body.media_type : 'text';
  const mediaUrl = sanitizeString(req.body?.media_url, 300);
  const consentGiven = req.body?.consent_given === true ? 1 : 0;

  if (!patientName || !comment || !consentGiven) {
    res.status(400).json({ error: 'Patient name, text, and patient consent are required.' });
    return;
  }

  const now = new Date().toISOString();
  const info = db
    .prepare(`
      INSERT INTO reviews (patient_name, rating, comment, service_name, media_type, media_url, consent_given, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'approved', ?)
    `)
    .run(patientName, Math.min(5, Math.max(1, rating)), comment, serviceName, mediaType, mediaUrl, consentGiven, now);
  res.status(201).json({ id: info.lastInsertRowid });
});

app.delete('/api/admin/reviews/:id', requireAdmin, (req: Request, res: Response) => {
  db.prepare('DELETE FROM reviews WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

app.patch('/api/admin/feedback/:id', requireAdmin, (req: Request, res: Response) => {
  const resolved = req.body?.resolved ? 1 : 0;
  db.prepare('UPDATE feedback_messages SET resolved = ? WHERE id = ?').run(resolved, Number(req.params.id));
  res.json({ ok: true });
});

app.put('/api/admin/settings', requireAdmin, (req: Request, res: Response) => {
  const body = req.body || {};
  const parsedLat = Number(body.lat);
  const parsedLng = Number(body.lng);
  const validLat = Number.isFinite(parsedLat) && parsedLat >= -90 && parsedLat <= 90 ? parsedLat : null;
  const validLng = Number.isFinite(parsedLng) && parsedLng >= -180 && parsedLng <= 180 ? parsedLng : null;

  db.prepare(`
    UPDATE clinic_settings SET
      clinic_name = COALESCE(NULLIF(?, ''), clinic_name),
      address_ru = COALESCE(NULLIF(?, ''), address_ru),
      address_ky = COALESCE(NULLIF(?, ''), address_ky),
      address_en = COALESCE(NULLIF(?, ''), address_en),
      lat = COALESCE(?, lat),
      lng = COALESCE(?, lng),
      phone = COALESCE(NULLIF(?, ''), phone),
      whatsapp = COALESCE(NULLIF(?, ''), whatsapp),
      instagram = COALESCE(NULLIF(?, ''), instagram),
      email = COALESCE(NULLIF(?, ''), email),
      hours_ru = COALESCE(NULLIF(?, ''), hours_ru),
      hours_ky = COALESCE(NULLIF(?, ''), hours_ky),
      hours_en = COALESCE(NULLIF(?, ''), hours_en),
      warranty_note_ru = COALESCE(NULLIF(?, ''), warranty_note_ru),
      warranty_note_ky = COALESCE(NULLIF(?, ''), warranty_note_ky),
      warranty_note_en = COALESCE(NULLIF(?, ''), warranty_note_en),
      google_maps_url = COALESCE(NULLIF(?, ''), google_maps_url),
      twogis_url = COALESCE(NULLIF(?, ''), twogis_url),
      ga_measurement_id = ?,
      gsc_verification = ?
    WHERE id = 1
  `).run(
    sanitizeString(body.clinic_name, 100),
    sanitizeString(body.address_ru, 200),
    sanitizeString(body.address_ky, 200),
    sanitizeString(body.address_en, 200),
    validLat,
    validLng,
    sanitizeString(body.phone, 40),
    sanitizeString(body.whatsapp, 30).replace(/[^\d]/g, ''),
    sanitizeString(body.instagram, 80),
    sanitizeString(body.email, 120),
    sanitizeString(body.hours_ru, 160),
    sanitizeString(body.hours_ky, 160),
    sanitizeString(body.hours_en, 160),
    sanitizeString(body.warranty_note_ru, 500),
    sanitizeString(body.warranty_note_ky, 500),
    sanitizeString(body.warranty_note_en, 500),
    sanitizeString(body.google_maps_url, 300),
    sanitizeString(body.twogis_url, 300),
    sanitizeString(body.ga_measurement_id, 60),
    sanitizeString(body.gsc_verification, 120)
  );
  res.json({ ok: true });
});

app.post('/api/admin/upload', requireAdmin, (req: Request, res: Response) => {
  const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
  const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    res.status(400).json({ error: 'Only JPEG, PNG, or WebP images are supported.' });
    return;
  }

  const ext = match[1] === 'jpg' ? 'jpeg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.byteLength > 5 * 1024 * 1024) {
    res.status(413).json({ error: 'Image must be 5 MB or smaller.' });
    return;
  }

  const filename = `${crypto.randomUUID()}.${ext}`;
  const resolvedPath = path.resolve(uploadsDir, filename);
  if (!resolvedPath.startsWith(uploadsDir + path.sep)) {
    res.status(400).json({ error: 'Invalid upload path.' });
    return;
  }

  fs.writeFileSync(resolvedPath, buffer);
  res.status(201).json({ url: `/uploads/${filename}` });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const httpServer = http.createServer(app);

  if (!isProd) {
    const { createServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
        hmr: !hmrDisabled,
        watch: hmrDisabled ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Clinic server listening on http://localhost:${PORT}`);
  });
}

// On Vercel the app runs as a serverless function, so it must not listen itself.
if (!process.env.VERCEL) {
  startServer();
}

export default app;
