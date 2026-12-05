import { db } from './db.ts';

// Keyword-based answers used when no GEMINI_API_KEY is set. All facts come from the clinic database.
type Lang = 'ru' | 'ky' | 'en';
type Row = Record<string, string | number | null>;

// Order matters: narrower topics come before broader ones.
const SERVICE_KEYWORDS: Array<[string, RegExp]> = [
  ['implantology', /имплант|implant/],
  ['veneers', /винир|veneer/],
  ['aligners', /элайнер|aligner/],
  ['orthodontics-braces', /брекет|прикус|ортодонт|braces|orthodont/],
  ['prosthodontics', /протез|коронк|prosth|crown|denture/],
  ['whitening', /отбел|агарт|whiten/],
  ['professional-hygiene', /чистк|гигиен|тазал|clean|hygiene/],
  ['pediatric-dentistry', /детск|ребен|ребенк|балдар|балам|child|kid|pediatric/],
  ['endodontics', /канал|пульпит|root canal|endodont/],
  ['tooth-extraction', /удал|вырвать|жулу|extract/],
  ['oral-surgery', /хирург|surgery|surgeon/],
  ['diagnostics-xray', /рентген|снимок|диагност|x-ray|xray/],
  ['aesthetic-dentistry', /эстет|aesthetic/],
  ['therapeutic-dentistry', /лечени|лечить|пломб|кариес|дарыло|filling|cavity/],
];

const URGENT = /болит|болят|больно|(^|\s)боль(\s|$|[.,!?])|ноет|опух|отек|шишк|кровоточ|кровь|травм|лекарств|таблет|антибиот|ооруп|ооруй|шишип|дары ич|pain|hurt|swell|bleed|medicine/;
const BOOKING = /запис|окошк|свободн|жазыл|бош убакыт|book|appointment/;
const HOURS = /график|режим|часы работ|до скольки|со скольки|работаете|открыт|выходн|воскрес|иш убакт|иштейсиз|саат канч|hours|open/;
const ADDRESS = /адрес|где вы|где наход|находитесь|как добрат|дарег|дарек|кайда|address|where/;
const DOCTORS = /врач|доктор|дарыгер|специалист|doctor|dentist/;
const PRICE = /услуг|кызмат|service|цен|стоим|стоит|стоят|сколько|прайс|баасы|баалар|канча|price|cost|how much/;
const CONTACTS = /телефон|номер|контакт|whatsapp|ватсап|инстаграм|instagram|байлан|phone|contact/;
const GREETING = /привет|здравств|добрый|салам|саламат|hello|(^|\s)hi(\s|$|[.,!?])/;

const T = {
  ru: {
    urgent: 'Я не ставлю диагнозы и не советую лекарства. При боли, отёке, кровотечении или травме нужен очный осмотр. Позвоните или напишите нам:',
    booking: 'Записаться можно на странице /booking: выберите услугу, врача и время.',
    slots: 'Ближайшие свободные окошки:',
    noSlots: 'В онлайн-расписании сейчас нет свободных окошек, напишите администратору.',
    hours: 'График работы',
    address: 'Наш адрес',
    doctors: 'Наши врачи:',
    prices: 'Цены на услуги (сом):',
    from: 'от',
    to: 'до',
    currency: 'сом',
    minutes: 'мин',
    exact: 'Точная стоимость определяется после очной консультации.',
    contacts: 'Связаться с нами:',
    greeting: 'Здравствуйте! Я автоматический помощник клиники. Спросите про услуги, цены, врачей, адрес, график или запись.',
    fallback: 'Я отвечаю автоматически и не понял вопрос. Спросите про услуги, цены, врачей, адрес, график или запись. Или напишите администратору:',
  },
  ky: {
    urgent: 'Мен диагноз койбойм жана дары сунуштабайм. Оору, шишик, кан агуу же жаракат болсо, дарыгердин кароосу керек. Бизге чалыңыз же жазыңыз:',
    booking: '/booking барагынан жазылсаңыз болот: кызматты, дарыгерди жана убакытты тандаңыз.',
    slots: 'Жакынкы бош убакыттар:',
    noSlots: 'Онлайн-расписаниеде азыр бош убакыт жок, администраторго жазыңыз.',
    hours: 'Иш убактысы',
    address: 'Биздин дарек',
    doctors: 'Биздин дарыгерлер:',
    prices: 'Кызматтардын баасы (сом):',
    from: 'баштапкы баасы',
    to: 'жогорку баасы',
    currency: 'сом',
    minutes: 'мүн',
    exact: 'Так баасы дарыгердин кароосунан кийин аныкталат.',
    contacts: 'Биз менен байланышуу:',
    greeting: 'Саламатсызбы! Мен клиниканын автоматтык жардамчысымын. Кызматтар, баалар, дарыгерлер, дарек, иш убактысы же жазылуу жөнүндө сураңыз.',
    fallback: 'Мен автоматтык түрдө жооп берем жана суроону түшүнгөн жокмун. Кызматтар, баалар, дарыгерлер, дарек, иш убактысы же жазылуу жөнүндө сураңыз. Же администраторго жазыңыз:',
  },
  en: {
    urgent: 'I do not diagnose or recommend medication. Pain, swelling, bleeding or injury need an in-person examination. Please call or message us:',
    booking: 'You can book on the /booking page: choose a service, a doctor and a time.',
    slots: 'Nearest available slots:',
    noSlots: 'There are no free slots online right now, please message the administrator.',
    hours: 'Opening hours',
    address: 'Our address',
    doctors: 'Our doctors:',
    prices: 'Service prices (KGS):',
    from: 'from',
    to: 'to',
    currency: 'KGS',
    minutes: 'min',
    exact: 'The exact price is set after an in-person consultation.',
    contacts: 'Contact us:',
    greeting: 'Hello! I am the clinic’s automatic assistant. Ask about services, prices, doctors, address, hours or booking.',
    fallback: 'I answer automatically and did not understand the question. Ask about services, prices, doctors, address, hours or booking. Or message the administrator:',
  },
};

export function buildAutoReply(message: string, lang: Lang, today: string): string {
  const t = T[lang];
  const text = message.toLowerCase().replace(/ё/g, 'е');
  const settings = db.prepare('SELECT * FROM clinic_settings WHERE id = 1').get() as Row;
  const contacts = `${settings.phone}\nWhatsApp: +${settings.whatsapp}\nInstagram: ${settings.instagram}`;

  if (URGENT.test(text)) return `${t.urgent}\n${contacts}`;

  const slug = SERVICE_KEYWORDS.find(([, pattern]) => pattern.test(text))?.[0];
  const service = slug
    ? (db.prepare('SELECT * FROM services WHERE slug = ?').get(slug) as Row | undefined)
    : undefined;
  const priceLine = (s: Row) =>
    `${s[`name_${lang}`]}: ${t.from} ${s.price_from}${s.price_to ? ` ${t.to} ${s.price_to}` : ''} ${t.currency}`;

  if (BOOKING.test(text)) {
    const slots = db
      .prepare(`
        SELECT ts.slot_date, ts.slot_time, d.name FROM time_slots ts
        JOIN doctors d ON d.id = ts.doctor_id
        WHERE ts.status = 'available' AND ts.slot_date >= ? AND d.active = 1
        ORDER BY ts.slot_date, ts.slot_time LIMIT 4
      `)
      .all(today) as Row[];
    const list = slots.length
      ? `${t.slots}\n${slots.map((s) => `• ${s.slot_date} ${s.slot_time}, ${s.name}`).join('\n')}`
      : t.noSlots;
    return `${t.booking}\n\n${list}\n\nWhatsApp: +${settings.whatsapp}`;
  }
  if (HOURS.test(text)) return `${t.hours}: ${settings[`hours_${lang}`]}`;
  if (ADDRESS.test(text)) return `${t.address}: ${settings[`address_${lang}`]}\n${settings.phone}`;

  if (service) {
    return `${priceLine(service)} (${service.duration_min} ${t.minutes})\n${service[`short_desc_${lang}`]}\n\n${t.exact}\n${t.booking}`;
  }
  if (DOCTORS.test(text)) {
    const doctors = db.prepare('SELECT * FROM doctors WHERE active = 1 ORDER BY id').all() as Row[];
    return `${t.doctors}\n${doctors.map((d) => `• ${d.name}: ${d[`specialty_${lang}`]}`).join('\n')}`;
  }
  if (PRICE.test(text)) {
    const services = db.prepare('SELECT * FROM services ORDER BY sort_order, id').all() as Row[];
    return `${t.prices}\n${services.map((s) => `• ${priceLine(s)}`).join('\n')}\n\n${t.exact}`;
  }
  if (CONTACTS.test(text)) return `${t.contacts}\n${contacts}`;
  if (GREETING.test(text)) return t.greeting;
  return `${t.fallback}\n${contacts}`;
}
