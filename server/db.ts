import Database from 'better-sqlite3';
import fs from 'fs';
import os from 'os';
import path from 'path';

// On Vercel only the temp directory is writable, and it is wiped between instances.
const storageRoot = process.env.VERCEL ? os.tmpdir() : process.cwd();

const dataDir = path.resolve(storageRoot, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

export const uploadsDir = path.resolve(storageRoot, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

export const db = new Database(path.join(dataDir, 'clinic.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS clinic_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    clinic_name TEXT NOT NULL,
    city TEXT NOT NULL,
    address_ru TEXT NOT NULL,
    address_ky TEXT NOT NULL,
    address_en TEXT NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    phone TEXT NOT NULL,
    whatsapp TEXT NOT NULL,
    instagram TEXT NOT NULL,
    email TEXT NOT NULL,
    hours_ru TEXT NOT NULL,
    hours_ky TEXT NOT NULL,
    hours_en TEXT NOT NULL,
    warranty_note_ru TEXT NOT NULL,
    warranty_note_ky TEXT NOT NULL,
    warranty_note_en TEXT NOT NULL,
    google_maps_url TEXT NOT NULL,
    twogis_url TEXT NOT NULL,
    ga_measurement_id TEXT NOT NULL DEFAULT '',
    gsc_verification TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS admin_auth (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    category TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    name_ru TEXT NOT NULL,
    name_ky TEXT NOT NULL,
    name_en TEXT NOT NULL,
    short_desc_ru TEXT NOT NULL,
    short_desc_ky TEXT NOT NULL,
    short_desc_en TEXT NOT NULL,
    full_desc_ru TEXT NOT NULL,
    full_desc_ky TEXT NOT NULL,
    full_desc_en TEXT NOT NULL,
    advantages_ru TEXT NOT NULL,
    advantages_ky TEXT NOT NULL,
    advantages_en TEXT NOT NULL,
    stages_ru TEXT NOT NULL,
    stages_ky TEXT NOT NULL,
    stages_en TEXT NOT NULL,
    price_from INTEGER NOT NULL,
    price_to INTEGER,
    duration_min INTEGER NOT NULL DEFAULT 60,
    image_url TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS doctors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    specialty_ru TEXT NOT NULL,
    specialty_ky TEXT NOT NULL,
    specialty_en TEXT NOT NULL,
    directions_ru TEXT NOT NULL,
    directions_ky TEXT NOT NULL,
    directions_en TEXT NOT NULL,
    experience TEXT NOT NULL DEFAULT '',
    education TEXT NOT NULL DEFAULT '',
    certificates TEXT NOT NULL DEFAULT '',
    achievements TEXT NOT NULL DEFAULT '',
    photo_url TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS time_slots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    slot_date TEXT NOT NULL,
    slot_time TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'booked', 'blocked')),
    UNIQUE(doctor_id, slot_date, slot_time)
  );

  CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_code TEXT UNIQUE NOT NULL,
    service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
    doctor_id INTEGER REFERENCES doctors(id) ON DELETE SET NULL,
    slot_id INTEGER REFERENCES time_slots(id) ON DELETE SET NULL,
    appointment_date TEXT NOT NULL,
    appointment_time TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    patient_phone TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    language TEXT NOT NULL DEFAULT 'ru',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rescheduled', 'cancelled', 'completed')),
    reminder_enabled INTEGER NOT NULL DEFAULT 1,
    consent_accepted INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS before_after_cases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL CHECK (category IN ('veneers', 'implants', 'orthodontics', 'restoration')),
    title_ru TEXT NOT NULL,
    title_ky TEXT NOT NULL,
    title_en TEXT NOT NULL,
    description_ru TEXT NOT NULL,
    description_ky TEXT NOT NULL,
    description_en TEXT NOT NULL,
    before_image TEXT NOT NULL,
    after_image TEXT NOT NULL,
    doctor_id INTEGER REFERENCES doctors(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_name TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL,
    service_name TEXT NOT NULL DEFAULT '',
    media_type TEXT NOT NULL DEFAULT 'text' CHECK (media_type IN ('text', 'photo', 'video')),
    media_url TEXT NOT NULL DEFAULT '',
    consent_given INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'hidden')),
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS feedback_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source TEXT NOT NULL DEFAULT 'contact',
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    message TEXT NOT NULL,
    language TEXT NOT NULL DEFAULT 'ru',
    resolved INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );
`);

function seedIfEmpty() {
  const settingsCount = db.prepare('SELECT COUNT(*) as c FROM clinic_settings').get() as { c: number };
  if (settingsCount.c === 0) {
    db.prepare(`
      INSERT INTO clinic_settings (
        id, clinic_name, city, address_ru, address_ky, address_en,
        lat, lng, phone, whatsapp, instagram, email,
        hours_ru, hours_ky, hours_en,
        warranty_note_ru, warranty_note_ky, warranty_note_en,
        google_maps_url, twogis_url
      ) VALUES (
        1, 'AURA DENTAL', 'Бишкек',
        'г. Бишкек, ул. Киевская, 95',
        'Бишкек ш., Киев көчөсү, 95',
        '95 Kievskaya St, Bishkek',
        42.875203, 74.595293,
        '+996 555 880 880', '996555880880', '@auradental.bishkek', 'concierge@auradental.kg',
        'Пн–Сб: 09:00–20:00 · Вс: 10:00–17:00',
        'Дш–Иш: 09:00–20:00 · Жк: 10:00–17:00',
        'Mon–Sat: 09:00–20:00 · Sun: 10:00–17:00',
        'Гарантийные обязательства предоставляются официально в соответствии с внутренними условиями клиники и планом профилактических осмотров.',
        'Кепилдик милдеттенмелери клиниканын ички шарттарына жана профилактикалык кароо планына ылайык расмий түрдө берилет.',
        'Clinical warranties are provided formally in accordance with clinic policy and scheduled preventive check-ups.',
        'https://www.google.com/maps/search/?api=1&query=42.875203,74.595293',
        'https://2gis.kg/bishkek/geo/74.595293,42.875203'
      )
    `).run();
  } else {
    db.prepare(`
      UPDATE clinic_settings
      SET address_ru = 'г. Бишкек, ул. Киевская, 95',
          address_ky = 'Бишкек ш., Киев көчөсү, 95',
          address_en = '95 Kievskaya St, Bishkek',
          lat = 42.875203,
          lng = 74.595293,
          google_maps_url = 'https://www.google.com/maps/search/?api=1&query=42.875203,74.595293',
          twogis_url = 'https://2gis.kg/bishkek/geo/74.595293,42.875203'
      WHERE id = 1 AND (
        address_ru = 'г. Бишкек · Точный адрес уточняется'
        OR address_ru = 'г. Бишкек, ул. Абдрахманова, 191'
      )
    `).run();
  }

  const servicesCount = db.prepare('SELECT COUNT(*) as c FROM services').get() as { c: number };
  if (servicesCount.c === 0) {
    const initialServices = [
      {
        slug: 'implantology',
        category: 'surgery',
        sort_order: 1,
        name_ru: 'Имплантация зубов',
        name_ky: 'Тиш имплантациясы',
        name_en: 'Dental Implantation',
        short_desc_ru: 'Восстановление утраченных зубов с цифровым 3D-планированием по хирургическим шаблонам.',
        short_desc_ky: 'Жоголгон тиштерди санариптик 3D-пландаштыруу жана хирургиялык калыптар аркылуу калыбына келтирүү.',
        short_desc_en: 'Guided 3D-planned restoration of missing teeth with biocompatible titanium implants.',
        full_desc_ru: 'Точное восстановление одного или нескольких зубов с предварительной компьютерной томографией и индивидуальным хирургическим шаблоном для минимальной травматичности.',
        full_desc_ky: 'Компьютердик томография жана жеке хирургиялык калыптын жардамы менен бир же бир нече тишти аз жаракат алуу менен так калыбына келтирүү.',
        full_desc_en: 'Precise replacement of single or multiple missing teeth using CBCT 3D planning and custom surgical guides for gentle healing.',
        advantages_ru: JSON.stringify(['Цифровое 3D-моделирование положения импланта', 'Щадящий протокол установки с контролем комфорта', 'Биосовместимые системы мирового класса', 'Прогноз эстетики будущей коронки до операции']),
        advantages_ky: JSON.stringify(['Импланттын абалын 3D-моделдөө', 'Жайлуулукту көзөмөлдөө менен кылдат орнотуу', 'Дүйнөлүк деңгээлдеги биошайкеш системалар', 'Операцияга чейин келечектеги коронканын эстетикасын көрүү']),
        advantages_en: JSON.stringify(['3D digital implant positioning', 'Minimally invasive placement protocol', 'Biocompatible certified implant systems', 'Pre-surgical crown aesthetic simulation']),
        stages_ru: JSON.stringify(['КЛКТ-диагностика и составление индивидуального плана', 'Цифровое планирование и изготовление шаблона', 'Установка импланта под бережной анестезией', 'Фиксация индивидуальной керамической коронки']),
        stages_ky: JSON.stringify(['КЛКТ-диагностика жана жеке план түзүү', 'Санариптик пландаштыруу жана калып даярдоо', 'Жумшак анестезия менен имплант коюу', 'Жеке керамикалык коронканы бекитүү']),
        stages_en: JSON.stringify(['CBCT diagnostics and treatment blueprint', 'Digital planning and surgical guide fabrication', 'Gentle implant placement under local anesthesia', 'Final custom ceramic crown placement']),
        price_from: 28000,
        price_to: 65000,
        duration_min: 90,
        image_url: '/src/assets/images/doctor_specialist_work_1796221590665.jpg',
      },
      {
        slug: 'aesthetic-dentistry',
        category: 'aesthetics',
        sort_order: 2,
        name_ru: 'Эстетическая стоматология',
        name_ky: 'Эстетикалык стоматология',
        name_en: 'Aesthetic Dentistry',
        short_desc_ru: 'Гармоничное восстановление формы, оттенка и естественной прозрачности зубов.',
        short_desc_ky: 'Тиштердин формасын, түсүн жана табигый тунуктугун шайкеш калыбына келтирүү.',
        short_desc_en: 'Harmonious restoration of tooth proportions, shade, and natural enamel translucency.',
        full_desc_ru: 'Комплексный дизайн улыбки с учётом черт лица, мимики и прикуса. Мы создаём естественную эстетику без эффекта искусственных зубов.',
        full_desc_ky: 'Бет түзүлүшүн, мимиканы жана тиштөөнү эске алуу менен жылмаюунун комплекстүү дизайны. Жасалма көрүнбөгөн табигый сулуулук түзөбүз.',
        full_desc_en: 'Comprehensive smile design tailored to facial proportions and bite dynamics for refined, natural-looking enamel.',
        advantages_ru: JSON.stringify(['Цифровой дизайн улыбки перед началом работы', 'Сохранение здоровых тканей зуба', 'Подбор оттенка под естественную эмаль', 'Работа под оптическим увеличением']),
        advantages_ky: JSON.stringify(['Иш башталганга чейин жылмаюунун санариптик дизайны', 'Тиштин дени сак ткандарын сактоо', 'Табигый эмалга жараша түс тандоо', 'Оптикалык чоңойтуу алдында иштөө']),
        advantages_en: JSON.stringify(['Digital smile preview prior to treatment', 'Conservative tooth tissue preservation', 'Natural shade and texture layering', 'Microscope-assisted precision']),
        stages_ru: JSON.stringify(['Фотопротокол и 3D-сканирование улыбки', 'Согласование формы и оттенка будущей реставрации', 'Художественная реставрация или микропротезирование', 'Финишная полировка и контроль прикуса']),
        stages_ky: JSON.stringify(['Фотопротокол жана жылмаюуну 3D-сканерлөө', 'Келечектеги реставрациянын формасын макулдашуу', 'Көркөм реставрация же микропротездөө', 'Акыркы жылмалоо жана тиштөөнү текшерүү']),
        stages_en: JSON.stringify(['Photo protocol and 3D intraoral scan', 'Digital mock-up and shade approval', 'Artistic layering or ceramic restoration', 'Micro-polishing and bite calibration']),
        price_from: 7500,
        price_to: 18000,
        duration_min: 60,
        image_url: '/src/assets/images/aesthetic_smile_portrait_1796221591407.jpg',
      },
      {
        slug: 'veneers',
        category: 'aesthetics',
        sort_order: 3,
        name_ru: 'Установка виниров',
        name_ky: 'Винирлерди орнотуу',
        name_en: 'Porcelain Veneers',
        short_desc_ru: 'Ультратонкие керамические накладки для безупречной линии улыбки и стойкого цвета.',
        short_desc_ky: 'Кемчиликсиз жылмаюу жана туруктуу түс үчүн өтө жука керамикалык винирлер.',
        short_desc_en: 'Ultra-thin handcrafted ceramic veneers for balanced symmetry and lasting brilliance.',
        full_desc_ru: 'Керамические виниры E.max и полевошпатная керамика с минимальной препаровкой, имитирующие природную микротекстуру эмали.',
        full_desc_ky: 'Эмалдын табигый микротекстурасын кайталаган, тишти минималдуу иштетүү менен коюлуучу E.max керамикалык винирлери.',
        full_desc_en: 'Minimal-prep E.max and feldspathic porcelain veneers crafted to replicate natural enamel light reflection.',
        advantages_ru: JSON.stringify(['Минимальная толщина от 0,3 мм', 'Стойкость цвета к кофе и красящим продуктам', 'Примерка макета будущей улыбки (Mock-up)', 'Индивидуальная работа мастера-керамиста']),
        advantages_ky: JSON.stringify(['0,3 мм башталган өтө жука калыңдык', 'Кофе жана боёочу азыктарга түс туруктуулугу', 'Келечектеги жылмаюуну алдын ала кийип көрүү', 'Керамист-устанын жеке иши']),
        advantages_en: JSON.stringify(['Ultra-thin profile from 0.3 mm', 'Stain-resistant glazed ceramic', 'Physical trial smile (mock-up) before prep', 'Master ceramist bespoke layering']),
        stages_ru: JSON.stringify(['3D-сканирование и моделирование Mock-up', 'Примерка будущей формы прямо на приёме', 'Бережная подготовка и снятие цифровых слепков', 'Фиксация керамических виниров под микроскопом']),
        stages_ky: JSON.stringify(['3D-сканерлөө жана Mock-up моделдөө', 'Кабыл алууда келечектеги форманы кийип көрүү', 'Кылдат даярдоо жана санариптик өлчөм алуу', 'Керамикалык винирлерди микроскоп алдында бекитүү']),
        stages_en: JSON.stringify(['3D scan and digital mock-up design', 'In-mouth smile preview', 'Minimal preparation and digital impression', 'Microscope-assisted adhesive bonding']),
        price_from: 24000,
        price_to: 35000,
        duration_min: 90,
        image_url: '/src/assets/images/aesthetic_smile_portrait_1796221591407.jpg',
      },
      {
        slug: 'prosthodontics',
        category: 'prosthodontics',
        sort_order: 4,
        name_ru: 'Протезирование',
        name_ky: 'Тиш протездөө',
        name_en: 'Prosthodontics',
        short_desc_ru: 'Циркониевые и цельнокерамические коронки, вкладки и полное восстановление жевательной функции.',
        short_desc_ky: 'Цирконий жана толук керамикалык коронкалар, чайноо функциясын толук калыбына келтирүү.',
        short_desc_en: 'Zirconia and full-ceramic crowns, inlays, and functional full-arch rehabilitations.',
        full_desc_ru: 'Безметалловые ортопедические конструкции, изготовленные по CAD/CAM-технологиям для идеального краевого прилегания и долгосрочного комфорта.',
        full_desc_ky: 'Кемчиликсиз отуруу жана узак мөөнөттүү жайлуулук үчүн CAD/CAM технологиясы менен жасалган металлсыз ортопедиялык конструкциялар.',
        full_desc_en: 'Metal-free CAD/CAM prosthetics engineered for precise marginal fit and balanced occlusal comfort.',
        advantages_ru: JSON.stringify(['Цифровое сканирование без традиционных слепков', 'Высокая прочность диоксида циркония', 'Естественная эстетика десневого края', 'Тщательная настройка окклюзии и ВНЧС']),
        advantages_ky: JSON.stringify(['Кадимки калыптарсыз санариптик сканерлөө', 'Цирконий диоксидинин жогорку бекемдиги', 'Бүйлө четинин табигый эстетикасы', 'Тиштөөнү кылдат тууралоо']),
        advantages_en: JSON.stringify(['Digital intraoral scanning instead of trays', 'High-strength monolithic & layered zirconia', 'Biocompatible gingival margin integration', 'Precision occlusal calibration']),
        stages_ru: JSON.stringify(['Диагностика состояния зубов и прикуса', 'Подготовка опорных зубов и 3D-сканирование', 'Изготовление коронки в цифровой лаборатории', 'Примерка и постоянная фиксация']),
        stages_ky: JSON.stringify(['Тиштердин жана тиштөөнүн диагностикасы', 'Таяныч тиштерди даярдоо жана 3D-сканерлөө', 'Санариптик лабораторияда коронка жасоо', 'Кийип көрүү жана туруктуу бекитүү']),
        stages_en: JSON.stringify(['Diagnostic and bite assessment', 'Preparation and 3D digital impression', 'CAD/CAM laboratory fabrication', 'Try-in and definitive cementation']),
        price_from: 18000,
        price_to: 32000,
        duration_min: 60,
        image_url: '/src/assets/images/hero_dental_suite_1796221588706.jpg',
      },
      {
        slug: 'orthodontics-braces',
        category: 'orthodontics',
        sort_order: 5,
        name_ru: 'Ортодонтия и брекеты',
        name_ky: 'Ортодонтия жана брекеттер',
        name_en: 'Orthodontics & Braces',
        short_desc_ru: 'Исправление прикуса и выравнивание зубного ряда эстетическими и самолигирующими системами.',
        short_desc_ky: 'Эстетикалык жана өзүн-өзү бекитүүчү системалар менен тиштөөнү оңдоо.',
        short_desc_en: 'Bite alignment and dental arch correction with ceramic and self-ligating bracket systems.',
        full_desc_ru: 'Ортодонтическое лечение для подростков и взрослых с учётом пропорций профиля лица и здоровья височно-нижнечелюстного сустава.',
        full_desc_ky: 'Өспүрүмдөр жана чоңдор үчүн бет түзүлүшүн жана жаак муунунун саламаттыгын эске алуу менен ортодонтиялык дарылоо.',
        full_desc_en: 'Personalized orthodontic care for teens and adults balancing facial harmony and TMJ health.',
        advantages_ru: JSON.stringify(['Керамические, сапфировые и металлические брекеты', 'Предварительный расчёт по ТРГ и 3D-модели', 'Комфортная активация без лишнего давления', 'Регулярное сопровождение на всех этапах']),
        advantages_ky: JSON.stringify(['Керамикалык, сапфир жана металл брекеттер', 'ТРГ жана 3D-модель боюнча алдын ала эсептөө', 'Ашыкча басымсыз жайлуу активдештирүү', 'Бардык этаптарда туруктуу көзөмөл']),
        advantages_en: JSON.stringify(['Ceramic, sapphire, and self-ligating options', 'Cephalometric and 3D diagnostic planning', 'Gentle low-friction biomechanics', 'Structured retention follow-up']),
        stages_ru: JSON.stringify(['Ортодонтическая диагностика и фотопротокол', 'Разработка детального плана перемещения зубов', 'Фиксация выбранной брекет-системы', 'Плановые коррекции и закрепление результата ретейнерами']),
        stages_ky: JSON.stringify(['Ортодонтиялык диагностика жана фотопротокол', 'Тиштерди жылдыруунун так планын түзүү', 'Тандалган брекет системасын орнотуу', 'Пландуу коррекциялар жана ретейнер менен бекитүү']),
        stages_en: JSON.stringify(['Full orthodontic diagnostics', 'Customized biomechanics treatment plan', 'Precision bracket bonding', 'Scheduled adjustments and retention']),
        price_from: 45000,
        price_to: 95000,
        duration_min: 60,
        image_url: '/src/assets/images/dental_doctor_team_1796221592597.jpg',
      },
      {
        slug: 'aligners',
        category: 'orthodontics',
        sort_order: 6,
        name_ru: 'Элайнеры',
        name_ky: 'Элайнерлер',
        name_en: 'Clear Aligners',
        short_desc_ru: 'Прозрачные съёмные каппы для незаметного и предсказуемого выравнивания зубов.',
        short_desc_ky: 'Тиштерди билинбей жана алдын ала болжолдонуучу түздөө үчүн тунук каппалар.',
        short_desc_en: 'Virtually invisible removable aligners engineered via 3D digital treatment simulation.',
        full_desc_ru: 'Комфортная альтернатива брекетам: прозрачные каппы позволяют видеть финальный результат на 3D-модели ещё до старта лечения и сохранять привычную гигиену.',
        full_desc_ky: 'Брекеттерге жайлуу альтернатива: тунук каппалар дарылоо башталганга чейин 3D-моделде акыркы жыйынтыкты көрүүгө мүмкүндүк берет.',
        full_desc_en: 'Discreet orthodontic aligners offering effortless hygiene and a digital preview of your projected alignment.',
        advantages_ru: JSON.stringify(['Незаметны при разговоре и на фото', 'Легко снимаются во время еды и чистки', 'Цифровая визуализация перемещения каждого зуба', 'Минимум визитов в клинику']),
        advantages_ky: JSON.stringify(['Сүйлөшкөндө жана сүрөттө билинбейт', 'Тамактанганда жана тазалаганда оңой чечилет', 'Ар бир тиштин жылышын санариптик көрүү', 'Клиникага азыраак баруу']),
        advantages_en: JSON.stringify(['Clear, discreet daily wear', 'Removable for meals and oral hygiene', 'Digital step-by-step movement preview', 'Fewer in-clinic adjustment visits']),
        stages_ru: JSON.stringify(['3D-сканирование полости рта без слепков', 'Просмотр виртуального плана движения зубов', 'Получение набора индивидуальных элайнеров', 'Контрольные осмотры каждые 6–8 недель']),
        stages_ky: JSON.stringify(['Ооз көңдөйүн калыпсыз 3D-сканерлөө', 'Тиштердин кыймылынын виртуалдык планын көрүү', 'Жеке элайнерлер топтомун алуу', 'Ар 6–8 жумада көзөмөл кароолору']),
        stages_en: JSON.stringify(['3D intraoral scanning', 'Virtual treatment simulation review', 'Custom aligner series delivery', 'Progress checks every 6–8 weeks']),
        price_from: 85000,
        price_to: 160000,
        duration_min: 45,
        image_url: '/src/assets/images/dental_diagnostics_tech_1796221593753.jpg',
      },
      {
        slug: 'therapeutic-dentistry',
        category: 'therapy',
        sort_order: 7,
        name_ru: 'Лечение зубов',
        name_ky: 'Тиштерди дарылоо',
        name_en: 'Restorative Dentistry',
        short_desc_ru: 'Бережное лечение кариеса и эстетическая реставрация под стоматологическим микроскопом.',
        short_desc_ky: 'Стоматологиялык микроскоп алдында кариести кылдат дарылоо жана эстетикалык реставрация.',
        short_desc_en: 'Microscope-assisted caries removal and biomimetic composite restorations.',
        full_desc_ru: 'Точное удаление поражённых тканей с изоляцией коффердамом и восстановлением анатомического рельефа зуба современными нанокомпозитами.',
        full_desc_ky: 'Коффердам изоляциясы менен жабыркаган ткандарды так тазалап, тиштин анатомиялык формасын заманбап нанокомпозиттер менен калыбына келтирүү.',
        full_desc_en: 'Rubber-dam isolated minimally invasive caries care restoring natural tooth anatomy and strength.',
        advantages_ru: JSON.stringify(['Изоляция рабочего поля коффердамом', 'Увеличение микроскопом для сохранения здоровых тканей', 'Наногибридные композиты с естественным блеском', 'Комфортная двухэтапная анестезия']),
        advantages_ky: JSON.stringify(['Коффердам менен изоляциялоо', 'Дени сак ткандарды сактоо үчүн микроскоп колдонуу', 'Табигый жылтырак наногибрид композиттер', 'Эки этаптуу жайлуу анестезия']),
        advantages_en: JSON.stringify(['Strict rubber-dam isolation', 'High-magnification tissue preservation', 'Seamless biomimetic composite layering', 'Gentle two-step local anesthesia']),
        stages_ru: JSON.stringify(['Осмотр и прицельный цифровой снимок', 'Комфортное обезболивание и изоляция коффердамом', 'Микроинвазивная обработка кариозной полости', 'Послойная реставрация и полировка']),
        stages_ky: JSON.stringify(['Кароо жана санариптик рентген сүрөтү', 'Жайлуу оорутпоо жана коффердам коюу', 'Кариести микроинвазивдүү тазалоо', 'Кабат-кабат реставрациялоо жана жылмалоо']),
        stages_en: JSON.stringify(['Clinical exam and digital radiograph', 'Topical and local anesthesia with isolation', 'Selective caries removal', 'Layered composite restoration and polish']),
        price_from: 3500,
        price_to: 7500,
        duration_min: 60,
        image_url: '/src/assets/images/hero_dental_suite_1796221588706.jpg',
      },
      {
        slug: 'endodontics',
        category: 'therapy',
        sort_order: 8,
        name_ru: 'Лечение каналов',
        name_ky: 'Тиш каналдарын дарылоо',
        name_en: 'Endodontics (Root Canal)',
        short_desc_ru: 'Эндодонтическое лечение и перелечивание корневых каналов под оптическим микроскопом.',
        short_desc_ky: 'Оптикалык микроскоп алдында тиш тамыр каналдарын дарылоо жана кайра дарылоо.',
        short_desc_en: 'Microscope-guided root canal therapy and complex retreatment to preserve natural teeth.',
        full_desc_ru: 'Работа с многократным увеличением позволяет обнаружить даже скрытые ответвления каналов, провести их 3D-обтурацию и спасти зуб в сложных случаях.',
        full_desc_ky: 'Көп эсе чоңойтуу каналдардын жашыруун тармактарын да таап, аларды 3D-пломбалоого жана татаал учурларда тишти сактап калууга мүмкүндүк берет.',
        full_desc_en: 'High-magnification endodontics locates intricate canal anatomy and achieves 3D sealing to save compromised teeth.',
        advantages_ru: JSON.stringify(['Дентальный микроскоп премиум-класса', 'Машинная обработка и ультразвуковая дезинфекция', 'Трёхмерное пломбирование горячей гуттаперчей', 'Контроль каждого этапа цифровым визиографом']),
        advantages_ky: JSON.stringify(['Премиум-класстагы дентальдык микроскоп', 'Машиналык иштетүү жана ультраүндүү дезинфекция', 'Ысык гуттаперча менен үч өлчөмдүү пломбалоо', 'Ар бир этапты санариптик визиограф менен текшерүү']),
        advantages_en: JSON.stringify(['Dental operating microscope magnification', 'Ultrasonic irrigation and rotary shaping', '3D warm vertical compaction sealing', 'Digital radiographic verification']),
        stages_ru: JSON.stringify(['КЛКТ-снимок для изучения анатомии корней', 'Изоляция зуба и доступ к каналам под микроскопом', 'Механическая и медикаментозная обработка', 'Герметичная обтурация и восстановление коронки']),
        stages_ky: JSON.stringify(['Тамыр анатомиясын изилдөө үчүн КЛКТ-сүрөт', 'Тишти изоляциялоо жана микроскоп алдында каналга кирүү', 'Механикалык жана дары-дармек менен тазалоо', 'Герметикалык пломбалоо жана тишти калыбына келтирүү']),
        stages_en: JSON.stringify(['CBCT evaluation of root anatomy', 'Rubber-dam isolation and microscope access', 'Chemo-mechanical disinfection', 'Hermetic 3D obturation and core build-up']),
        price_from: 6500,
        price_to: 16000,
        duration_min: 90,
        image_url: '/src/assets/images/hero_dental_suite_1796221588706.jpg',
      },
      {
        slug: 'professional-hygiene',
        category: 'hygiene',
        sort_order: 9,
        name_ru: 'Профессиональная чистка зубов',
        name_ky: 'Тишти кесипкөй тазалоо',
        name_en: 'Professional Oral Hygiene',
        short_desc_ru: 'Швейцарский протокол бережной гигиены AirFlow с мелкодисперсным порошком эритритол.',
        short_desc_ky: 'Эритритол майда порошогу менен AirFlow жумшак гигиенасынын швейцариялык протоколу.',
        short_desc_en: 'Gentle Swiss-protocol biofilm therapy with fine erythritol AirFlow and ultrasonic scaling.',
        full_desc_ru: 'Деликатное удаление биоплёнки, пигментированного налёта и зубного камня с последующей реминерализацией эмали без травмирования дёсен.',
        full_desc_ky: 'Бүйлөгө зыян келтирбестен биоплёнканы, пигменттик тактарды жана тиш ташын кылдат кетирип, эмалды реминерализациялоо.',
        full_desc_en: 'Comfortable removal of biofilm, surface stains, and calculus followed by enamel remineralization.',
        advantages_ru: JSON.stringify(['Бережный порошок эритритол без абразива', 'Подогретая вода для комфорта чувствительных зубов', 'Укрепление эмали реминерализующим гелем', 'Индивидуальный подбор домашнего ухода']),
        advantages_ky: JSON.stringify(['Абразивсиз жумшак эритритол порошогу', 'Сезимтал тиштер үчүн жылытылган суу', 'Эмалды реминерализациялоочу гель менен бекемдөө', 'Үйдө кам көрүүнү жеке тандоо']),
        advantages_en: JSON.stringify(['Non-abrasive erythritol powder', 'Warm water irrigation for sensitive teeth', 'Enamel remineralization treatment', 'Tailored home oral care guidance']),
        stages_ru: JSON.stringify(['Осмотр и индикация зубного налёта', 'Ультразвуковое удаление твёрдых отложений', 'Полировка аппаратом AirFlow', 'Аппликация защитного реминерализующего состава']),
        stages_ky: JSON.stringify(['Кароо жана тиш кагын индикациялоо', 'Катуу чөгүндүлөрдү ультраүн менен тазалоо', 'AirFlow аппараты менен жылмалоо', 'Коргоочу реминерализациялоочу каражат коюу']),
        stages_en: JSON.stringify(['Plaque disclosure and gum check', 'Gentle ultrasonic calculus removal', 'AirFlow biofilm polishing', 'Protective mineral application']),
        price_from: 3500,
        price_to: 5500,
        duration_min: 60,
        image_url: '/src/assets/images/clinic_reception_lobby_1796221589670.jpg',
      },
      {
        slug: 'whitening',
        category: 'aesthetics',
        sort_order: 10,
        name_ru: 'Отбеливание',
        name_ky: 'Тишти агартуу',
        name_en: 'Teeth Whitening',
        short_desc_ru: 'Бережное клиническое осветление эмали на несколько тонов с контролем чувствительности.',
        short_desc_ky: 'Сезимталдыкты көзөмөлдөө менен эмалды бир нече тонго кылдат агартуу.',
        short_desc_en: 'Enamel-safe clinical whitening brightening your smile by several shades with desensitizing care.',
        full_desc_ru: 'Безопасное осветление естественного цвета зубов с обязательной защитой дёсен и последующим укреплением минерального баланса эмали.',
        full_desc_ky: 'Бүйлөнү милдеттүү коргоо жана эмалдын минералдык балансын бекемдөө менен тиштин табигый түсүн коопсуз агартуу.',
        full_desc_en: 'Clinically supervised whitening featuring gingival barrier protection and post-treatment enamel conditioning.',
        advantages_ru: JSON.stringify(['Контроль исходного и итогового оттенка по шкале VITA', 'Безопасные гели с нейтральным pH', 'Снижение чувствительности реминерализующим комплексом', 'Результат заметен за один визит']),
        advantages_ky: JSON.stringify(['VITA шкаласы боюнча баштапкы жана акыркы түстү көзөмөлдөө', 'Нейтралдуу pH коопсуз гелдер', 'Реминерализациялоочу комплекс менен сезимталдыкты азайтуу', 'Бир кабыл алууда байкаларлык жыйынтык']),
        advantages_en: JSON.stringify(['VITA shade tracking before and after', 'pH-balanced clinical whitening gels', 'Integrated desensitizing mineral therapy', 'Visible results in a single appointment']),
        stages_ru: JSON.stringify(['Подготовка и определение оттенка эмали', 'Защита дёсен и губ изолирующим барьером', 'Активация отбеливающего геля по протоколу', 'Реминерализация и рекомендации по белой диете']),
        stages_ky: JSON.stringify(['Эмалды даярдоо жана түсүн аныктоо', 'Бүйлөнү жана эринди коргоочу тосмо коюу', 'Протокол боюнча агартуучу гелди активдештирүү', 'Реминерализация жана ак диета боюнча сунуштар']),
        stages_en: JSON.stringify(['Pre-check and baseline shade recording', 'Gingival and soft-tissue isolation', 'Controlled whitening gel cycles', 'Mineral sealing and aftercare guidance']),
        price_from: 14000,
        price_to: 22000,
        duration_min: 75,
        image_url: '/src/assets/images/aesthetic_smile_portrait_1796221591407.jpg',
      },
      {
        slug: 'pediatric-dentistry',
        category: 'pediatrics',
        sort_order: 11,
        name_ru: 'Детская стоматология',
        name_ky: 'Балдар стоматологиясы',
        name_en: 'Pediatric Dentistry',
        short_desc_ru: 'Адаптационный приём без страха: лечение молочных и постоянных зубов, герметизация фиссур, детские коронки и контроль прикуса.',
        short_desc_ky: 'Коркуусуз адаптациялык кабыл алуу: сүт жана туруктуу тиштерди дарылоо, фиссураларды герметизациялоо, балдар коронкалары.',
        short_desc_en: 'Fear-free adaptation visits: primary & permanent tooth care, fissure sealing, pediatric crowns, and bite monitoring.',
        full_desc_ru: 'Полный спектр детской стоматологии в спокойной атмосфере доверия: от первого знакомства и игровой адаптации до лечения кариеса и пульпита молочных зубов, герметизации фиссур, реминерализации, бережного удаления и ранней коррекции прикуса.',
        full_desc_ky: 'Ишенимдүү тынч чөйрөдө балдар стоматологиясынын толук спектри: биринчи таанышуудан тартып сүт тиштердин кариесин жана пульпитин дарылоого, фиссураларды герметизациялоого, реминерализацияга, кылдат жулууга жана тиштөөнү эрте оңдоого чейин.',
        full_desc_en: 'Comprehensive pediatric care built around calm trust: from playful first visits and hygiene coaching to primary cavity/pulpitis therapy, fissure sealants, pediatric crowns, gentle extractions, and early bite guidance.',
        advantages_ru: JSON.stringify([
          'Спокойная игровая адаптация перед лечением без слёз и удержания',
          'Лечение кариеса и пульпита молочных зубов биосовместимыми материалами',
          'Герметизация фиссур и реминерализация для защиты постоянных моляров',
          'Восстановление сильно разрушенных молочных зубов детскими коронками',
          'Контроль смены зубов и ранняя профилактика нарушений прикуса',
        ]),
        advantages_ky: JSON.stringify([
          'Дарылоодон мурун көз жашсыз тынч оюн түрүндө адаптация',
          'Сүт тиштердин кариесин жана пульпитин биошайкеш материалдар менен дарылоо',
          'Туруктуу тиштерди коргоо үчүн фиссураларды герметизациялоо жана реминерализация',
          'Бузулган сүт тиштерди атайын балдар коронкалары менен калыбына келтирүү',
          'Тиш алмашууну көзөмөлдөө жана тиштөөнү эрте алдын алуу',
        ]),
        advantages_en: JSON.stringify([
          'Gentle behavioral adaptation without fear or restraint',
          'Biocompatible cavity & pulp therapy for primary and young permanent teeth',
          'Preventive fissure sealants and enamel remineralization',
          'Durable pediatric crowns preserving space for adult teeth',
          'Monitoring eruption and early orthodontic habit guidance',
        ]),
        stages_ru: JSON.stringify([
          'Знакомство с детским врачом и адаптация в спокойной игровой форме',
          'Бережная диагностика, фотопротокол и обучение правильной чистке зубов',
          'Безболезненное лечение кариеса, герметизация фиссур или установка детской коронки',
          'Подбор детской щётки/пасты и график профилактических осмотров каждые 3–4 месяца',
        ]),
        stages_ky: JSON.stringify([
          'Балдар дарыгери менен тынч оюн форматында таанышуу жана адаптация',
          'Кылдат диагностика, фотопротокол жана тишти туура тазалоого үйрөтүү',
          'Оорутпай кариести дарылоо, фиссураларды жабуу же балдар коронкасын коюу',
          'Балдар щеткасын/пастасын тандоо жана 3–4 ай сайын профилактикалык көзөмөл',
        ]),
        stages_en: JSON.stringify([
          'Calm meet-and-greet visit and playful dental chair orientation',
          'Gentle exam, photo check, and age-tailored brushing coaching',
          'Comfortable cavity treatment, fissure sealing, or pediatric crown placement',
          'Home care kit selection and 3–4 month preventive check-up schedule',
        ]),
        price_from: 2500,
        price_to: 8500,
        duration_min: 45,
        image_url: '/src/assets/images/pediatric_dentist_portrait_1796449756287.jpg',
      },
      {
        slug: 'oral-surgery',
        category: 'surgery',
        sort_order: 12,
        name_ru: 'Хирургическая стоматология',
        name_ky: 'Хирургиялык стоматология',
        name_en: 'Oral Surgery',
        short_desc_ru: 'Костная пластика, синус-лифтинг и микрохирургическая пластика десны с быстрой реабилитацией.',
        short_desc_ky: 'Сөөк пластикасы, синус-лифтинг жана тез калыбына келүүчү бүйлөнүн микрохирургиясы.',
        short_desc_en: 'Bone grafting, sinus lift, and periodontal microsurgery with predictable healing.',
        full_desc_ru: 'Малотравматичные хирургические вмешательства с применением пьезохирургии и строгих протоколов стерильности для подготовки к имплантации и сохранения зубов.',
        full_desc_ky: 'Имплантацияга даярдоо жана тиштерди сактоо үчүн пьезохирургия жана катуу стерилдүүлүк протоколдору менен аз жаракаттуу хирургия.',
        full_desc_en: 'Piezosurgery-assisted minimally invasive procedures performed under strict sterile surgical protocols.',
        advantages_ru: JSON.stringify(['Ультразвуковая пьезохирургия вместо традиционного сверления', 'Применение PRF-мембран для ускоренного заживления', 'Детальное планирование по КЛКТ', 'Наблюдение врача в период восстановления']),
        advantages_ky: JSON.stringify(['Ультраүндүү пьезохирургия', 'Тез айыгуу үчүн PRF-мембраналарды колдонуу', 'КЛКТ боюнча так пландаштыруу', 'Калыбына келүү мезгилинде дарыгердин көзөмөлү']),
        advantages_en: JSON.stringify(['Ultrasonic piezosurgery precision', 'Autologous PRF membranes for faster recovery', 'CBCT-guided surgical planning', 'Structured post-operative monitoring']),
        stages_ru: JSON.stringify(['Консультация хирурга и анализ КЛКТ', 'Подготовка и комфортная анестезия', 'Микрохирургический этап в стерильных условиях', 'Контрольный осмотр и снятие швов']),
        stages_ky: JSON.stringify(['Хирургдун консультациясы жана КЛКТ талдоо', 'Даярдоо жана жайлуу анестезия', 'Стерилдүү шартта микрохирургиялык этап', 'Көзөмөл кароосу жана тигиштерди алуу']),
        stages_en: JSON.stringify(['Surgical consultation & CBCT review', 'Sterile preparation and anesthesia', 'Microsurgical procedure', 'Post-op follow-up & suture removal']),
        price_from: 12000,
        price_to: 42000,
        duration_min: 75,
        image_url: '/src/assets/images/doctor_specialist_work_1796221590665.jpg',
      },
      {
        slug: 'tooth-extraction',
        category: 'surgery',
        sort_order: 13,
        name_ru: 'Удаление зубов',
        name_ky: 'Тиш жулуу',
        name_en: 'Tooth Extraction',
        short_desc_ru: 'Атравматичное удаление зубов любой сложности, включая ретинированные зубы мудрости.',
        short_desc_ky: 'Кандай гана татаалдыктагы тиштерди, анын ичинде акыл тиштерди жаракатсыз жулуу.',
        short_desc_en: 'Atraumatic extractions including impacted wisdom teeth with gentle soft-tissue care.',
        full_desc_ru: 'Аккуратное удаление с сохранением стенок костной лунки, что особенно важно при планировании последующей имплантации.',
        full_desc_ky: 'Кийинки имплантацияны пландаштырууда өзгөчө маанилүү болгон сөөк оюгунун дубалдарын сактап калуу менен кылдат жулуу.',
        full_desc_en: 'Socket-preserving atraumatic removal designed to minimize swelling and keep bone intact for future implants.',
        advantages_ru: JSON.stringify(['Атравматичная методика с сохранением костной ткани', 'Эффективная анестезия без болевых ощущений', 'Аккуратное ушивание лунки при сложных удалениях', 'Чёткие рекомендации и связь с врачом после приёма']),
        advantages_ky: JSON.stringify(['Сөөк тканын сактоо менен жаракатсыз ыкма', 'Оорутуусуз натыйжалуу анестезия', 'Татаал учурларда оюкту тыкан тигүү', 'Кабыл алуудан кийин так сунуштар']),
        advantages_en: JSON.stringify(['Socket-preserving atraumatic technique', 'Complete pain-free local anesthesia', 'Delicate micro-suturing when required', 'Direct post-care follow-up']),
        stages_ru: JSON.stringify(['Диагностический снимок расположения корней', 'Надёжное обезболивание', 'Бережное сегментарное удаление', 'Обработка лунки и контрольные рекомендации']),
        stages_ky: JSON.stringify(['Тамырлардын жайгашуусун диагностикалык сүрөткө тартуу', 'Ишенимдүү оорутпоо', 'Кылдат сегменттик жулуу', 'Оюкту тазалоо жана сунуштар']),
        stages_en: JSON.stringify(['Digital radiograph of root anatomy', 'Comprehensive local anesthesia', 'Atraumatic segmented extraction', 'Socket care and recovery plan']),
        price_from: 3000,
        price_to: 9500,
        duration_min: 45,
        image_url: '/src/assets/images/doctor_specialist_work_1796221590665.jpg',
      },
      {
        slug: 'diagnostics-xray',
        category: 'diagnostics',
        sort_order: 14,
        name_ru: 'Диагностика и рентген',
        name_ky: 'Диагностика жана рентген',
        name_en: 'Diagnostics & 3D X-Ray',
        short_desc_ru: 'Цифровая 3D-томография (КЛКТ), панорамные снимки и интраоральное сканирование.',
        short_desc_ky: 'Санариптик 3D-томография (КЛКТ), панорамалык сүрөттөр жана интраоралдык сканерлөө.',
        short_desc_en: 'Low-dose 3D CBCT tomography, panoramic imaging, and optical intraoral scanning.',
        full_desc_ru: 'Высокоточная цифровая диагностика с минимальной лучевой нагрузкой для составления объективного и прозрачного плана лечения.',
        full_desc_ky: 'Объективдүү жана ачык-айкын дарылоо планын түзүү үчүн эң аз нурлануу менен жогорку тактыктагы санариптик диагностика.',
        full_desc_en: 'Ultra-low-dose digital imaging and optical 3D scanning providing total clarity before any treatment.',
        advantages_ru: JSON.stringify(['Низкая лучевая нагрузка современного КЛКТ-аппарата', '3D-визуализация скрытых очагов и анатомии каналов', 'Оптический сканер вместо дискомфортных слепков', 'Запись исследования и разбор снимков с врачом']),
        advantages_ky: JSON.stringify(['Заманбап КЛКТ аппаратынын төмөн нурлануусу', 'Жашыруун очокторду жана каналдарды 3D-көрүү', 'Ыңгайсыз калыптардын ордуна оптикалык сканер', 'Изилдөөнү жаздыруу жана дарыгер менен талдоо']),
        advantages_en: JSON.stringify(['Low-dose 3D CBCT radiation protocol', 'Clear visualization of roots, bone, and sinuses', 'Comfortable optical 3D intraoral scanning', 'Digital scan review together with your doctor']),
        stages_ru: JSON.stringify(['Оценка жалоб и задач обследования', 'Быстрое 3D-сканирование или снимок за 20 секунд', 'Расшифровка и демонстрация на экране', 'Формирование прозрачного плана лечения и сметы']),
        stages_ky: JSON.stringify(['Даттанууларды жана текшерүү максатын баалоо', '20 секундда тез 3D-сканерлөө же сүрөт тартуу', 'Экранда көрсөтүү жана түшүндүрүү', 'Дарылоо планын жана сметаны түзүү']),
        stages_en: JSON.stringify(['Consultation and clinical goal review', '20-second low-dose 3D scan or X-ray', 'On-screen doctor walkthrough', 'Transparent treatment roadmap & estimate']),
        price_from: 1200,
        price_to: 3500,
        duration_min: 30,
        image_url: '/src/assets/images/dental_diagnostics_tech_1796221593753.jpg',
      },
    ];

    const insertService = db.prepare(`
      INSERT INTO services (
        slug, category, sort_order,
        name_ru, name_ky, name_en,
        short_desc_ru, short_desc_ky, short_desc_en,
        full_desc_ru, full_desc_ky, full_desc_en,
        advantages_ru, advantages_ky, advantages_en,
        stages_ru, stages_ky, stages_en,
        price_from, price_to, duration_min, image_url
      ) VALUES (
        @slug, @category, @sort_order,
        @name_ru, @name_ky, @name_en,
        @short_desc_ru, @short_desc_ky, @short_desc_en,
        @full_desc_ru, @full_desc_ky, @full_desc_en,
        @advantages_ru, @advantages_ky, @advantages_en,
        @stages_ru, @stages_ky, @stages_en,
        @price_from, @price_to, @duration_min, @image_url
      )
    `);
    for (const s of initialServices) {
      insertService.run(s);
    }
  } else {
    // Idempotently enrich pediatric-dentistry row on existing DBs if it still holds the old image_url
    db.prepare(`
      UPDATE services
      SET short_desc_ru = 'Адаптационный приём без страха: лечение молочных и постоянных зубов, герметизация фиссур, детские коронки и контроль прикуса.',
          short_desc_ky = 'Коркуусуз адаптациялык кабыл алуу: сүт жана туруктуу тиштерди дарылоо, фиссураларды герметизациялоо, балдар коронкалары.',
          short_desc_en = 'Fear-free adaptation visits: primary & permanent tooth care, fissure sealing, pediatric crowns, and bite monitoring.',
          full_desc_ru = 'Полный спектр детской стоматологии в спокойной атмосфере доверия: от первого знакомства и игровой адаптации до лечения кариеса и пульпита молочных зубов, герметизации фиссур, реминерализации, бережного удаления и ранней коррекции прикуса.',
          full_desc_ky = 'Ишенимдүү тынч чөйрөдө балдар стоматологиясынын толук спектри: биринчи таанышуудан тартып сүт тиштердин кариесин жана пульпитин дарылоого, фиссураларды герметизациялоого, реминерализацияга, кылдат жулууга жана тиштөөнү эрте оңдоого чейин.',
          full_desc_en = 'Comprehensive pediatric care built around calm trust: from playful first visits and hygiene coaching to primary cavity/pulpitis therapy, fissure sealants, pediatric crowns, gentle extractions, and early bite guidance.',
          advantages_ru = ?,
          advantages_ky = ?,
          advantages_en = ?,
          stages_ru = ?,
          stages_ky = ?,
          stages_en = ?,
          price_to = 8500,
          image_url = '/src/assets/images/pediatric_dentist_portrait_1796449756287.jpg'
      WHERE slug = 'pediatric-dentistry' AND image_url = '/src/assets/images/clinic_reception_lobby_1796221589670.jpg'
    `).run(
      JSON.stringify([
        'Спокойная игровая адаптация перед лечением без слёз и удержания',
        'Лечение кариеса и пульпита молочных зубов биосовместимыми материалами',
        'Герметизация фиссур и реминерализация для защиты постоянных моляров',
        'Восстановление сильно разрушенных молочных зубов детскими коронками',
        'Контроль смены зубов и ранняя профилактика нарушений прикуса',
      ]),
      JSON.stringify([
        'Дарылоодон мурун көз жашсыз тынч оюн түрүндө адаптация',
        'Сүт тиштердин кариесин жана пульпитин биошайкеш материалдар менен дарылоо',
        'Туруктуу тиштерди коргоо үчүн фиссураларды герметизациялоо жана реминерализация',
        'Бузулган сүт тиштерди атайын балдар коронкалары менен калыбына келтирүү',
        'Тиш алмашууну көзөмөлдөө жана тиштөөнү эрте алдын алуу',
      ]),
      JSON.stringify([
        'Gentle behavioral adaptation without fear or restraint',
        'Biocompatible cavity & pulp therapy for primary and young permanent teeth',
        'Preventive fissure sealants and enamel remineralization',
        'Durable pediatric crowns preserving space for adult teeth',
        'Monitoring eruption and early orthodontic habit guidance',
      ]),
      JSON.stringify([
        'Знакомство с детским врачом и адаптация в спокойной игровой форме',
        'Бережная диагностика, фотопротокол и обучение правильной чистке зубов',
        'Безболезненное лечение кариеса, герметизация фиссур или установка детской коронки',
        'Подбор детской щётки/пасты и график профилактических осмотров каждые 3–4 месяца',
      ]),
      JSON.stringify([
        'Балдар дарыгери менен тынч оюн форматында таанышуу жана адаптация',
        'Кылдат диагностика, фотопротокол жана тишти туура тазалоого үйрөтүү',
        'Оорутпай кариести дарылоо, фиссураларды жабуу же балдар коронкасын коюу',
        'Балдар щеткасын/пастасын тандоо жана 3–4 ай сайын профилактикалык көзөмөл',
      ]),
      JSON.stringify([
        'Calm meet-and-greet visit and playful dental chair orientation',
        'Gentle exam, photo check, and age-tailored brushing coaching',
        'Comfortable cavity treatment, fissure sealing, or pediatric crown placement',
        'Home care kit selection and 3–4 month preventive check-up schedule',
      ])
    );
  }

  const doctorsCount = db.prepare('SELECT COUNT(*) as c FROM doctors').get() as { c: number };
  if (doctorsCount.c === 0) {
    // Note: Keep experience, education, certificates, and achievements empty until filled with real verified clinic data in Admin Panel.
    const initialDoctors = [
      {
        name: 'Д-р Руслан Асанов',
        specialty_ru: 'Стоматолог-хирург, имплантолог',
        specialty_ky: 'Стоматолог-хирург, имплантолог',
        specialty_en: 'Oral Surgeon & Implantologist',
        directions_ru: 'Имплантация зубов, костная пластика, синус-лифтинг, удаление зубов мудрости',
        directions_ky: 'Тиш имплантациясы, сөөк пластикасы, синус-лифтинг, акыл тиштерди жулуу',
        directions_en: 'Dental Implants, Bone Augmentation, Sinus Lift, Complex Extractions',
        experience: '',
        education: '',
        certificates: '',
        achievements: '',
        photo_url: '/src/assets/images/doctor_specialist_work_1796221590665.jpg',
      },
      {
        name: 'Д-р Айгерим Садыкова',
        specialty_ru: 'Стоматолог-ортодонт, эстетический специалист',
        specialty_ky: 'Стоматолог-ортодонт, эстетикалык адис',
        specialty_en: 'Orthodontist & Aesthetic Specialist',
        directions_ru: 'Элайнеры, эстетические брекет-системы, цифровое планирование улыбки',
        directions_ky: 'Элайнерлер, эстетикалык брекет-системалар, жылмаюуну санариптик пландаштыруу',
        directions_en: 'Clear Aligners, Ceramic Braces, Digital Smile Design',
        experience: '',
        education: '',
        certificates: '',
        achievements: '',
        photo_url: '/src/assets/images/dental_doctor_team_1796221592597.jpg',
      },
      {
        name: 'Д-р Тимур Токтогулов',
        specialty_ru: 'Стоматолог-ортопед, микроскопист',
        specialty_ky: 'Стоматолог-ортопед, микроскопист',
        specialty_en: 'Prosthodontist & Microscope Specialist',
        directions_ru: 'Керамические виниры, безметалловые коронки, протезирование на имплантах, эндодонтия под микроскопом',
        directions_ky: 'Керамикалык винирлер, металлсыз коронкалар, импланттарга протездөө, микроскоп алдында эндодонтия',
        directions_en: 'Porcelain Veneers, Zirconia Crowns, Implant Prosthetics, Microscopic Endodontics',
        experience: '',
        education: '',
        certificates: '',
        achievements: '',
        photo_url: '/src/assets/images/hero_dental_suite_1796221588706.jpg',
      },
      {
        name: 'Д-р Айдана Кыдырбаева',
        specialty_ru: 'Детский стоматолог, терапевт',
        specialty_ky: 'Балдар стоматологу, терапевт',
        specialty_en: 'Pediatric Dentist & Restorative Specialist',
        directions_ru:
          'Адаптационный приём детей без страха, лечение кариеса и пульпита молочных зубов, герметизация фиссур, фторирование, детские коронки, бережное удаление молочных зубов, профилактика прикуса',
        directions_ky:
          'Балдарды коркуусуз кабыл алуу, сүт тиштердин кариесин жана пульпитин дарылоо, фиссураларды герметизациялоо, фторлоо, балдар коронкалары, сүт тишти кылдат жулуу',
        directions_en:
          'Fear-free pediatric adaptation, primary tooth caries & pulpitis care, fissure sealants, fluoride remineralization, pediatric crowns, gentle baby tooth extractions, early bite checks',
        experience: '',
        education: '',
        certificates: '',
        achievements: '',
        photo_url: '/src/assets/images/pediatric_dentist_portrait_1796449756287.jpg',
      },
    ];
    const insertDoctor = db.prepare(`
      INSERT INTO doctors (
        name, specialty_ru, specialty_ky, specialty_en,
        directions_ru, directions_ky, directions_en,
        experience, education, certificates, achievements, photo_url
      ) VALUES (
        @name, @specialty_ru, @specialty_ky, @specialty_en,
        @directions_ru, @directions_ky, @directions_en,
        @experience, @education, @certificates, @achievements, @photo_url
      )
    `);
    for (const d of initialDoctors) {
      insertDoctor.run(d);
    }
  } else {
    // Idempotently ensure a Pediatric Dentist exists in already-created clinic.db files and seed slots for her
    const pediatricExists = db
      .prepare("SELECT id FROM doctors WHERE specialty_ru LIKE '%Детск%' LIMIT 1")
      .get() as { id: number } | undefined;
    if (!pediatricExists) {
      const insertPediatric = db.prepare(`
        INSERT INTO doctors (
          name, specialty_ru, specialty_ky, specialty_en,
          directions_ru, directions_ky, directions_en,
          experience, education, certificates, achievements, photo_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, '', '', '', '', ?)
      `);
      const res = insertPediatric.run(
        'Д-р Айдана Кыдырбаева',
        'Детский стоматолог, терапевт',
        'Балдар стоматологу, терапевт',
        'Pediatric Dentist & Restorative Specialist',
        'Адаптационный приём детей без страха, лечение кариеса и пульпита молочных зубов, герметизация фиссур, фторирование, детские коронки, бережное удаление молочных зубов, профилактика прикуса',
        'Балдарды коркуусуз кабыл алуу, сүт тиштердин кариесин жана пульпитин дарылоо, фиссураларды герметизациялоо, фторлоо, балдар коронкалары, сүт тишти кылдат жулуу',
        'Fear-free pediatric adaptation, primary tooth caries & pulpitis care, fissure sealants, fluoride remineralization, pediatric crowns, gentle baby tooth extractions, early bite checks',
        '/src/assets/images/pediatric_dentist_portrait_1796449756287.jpg'
      );
      const newDocId = Number(res.lastInsertRowid);
      const insertSlot = db.prepare(
        'INSERT OR IGNORE INTO time_slots (doctor_id, slot_date, slot_time, status) VALUES (?, ?, ?, ?)'
      );
      const baseTimes = ['09:30', '11:00', '12:30', '14:30', '16:00', '17:30'];
      const today = new Date();
      for (let dayOffset = 1; dayOffset <= 7; dayOffset++) {
        const d = new Date(today);
        d.setDate(today.getDate() + dayOffset);
        const dateStr = d.toISOString().slice(0, 10);
        for (const t of baseTimes) {
          insertSlot.run(newDocId, dateStr, t, 'available');
        }
      }
    }
  }

  // Seed real initial clinic schedule slots in the DB for the next 7 days so booking is live and DB-backed
  const slotsCount = db.prepare('SELECT COUNT(*) as c FROM time_slots').get() as { c: number };
  if (slotsCount.c === 0) {
    const doctors = db.prepare('SELECT id FROM doctors').all() as { id: number }[];
    const insertSlot = db.prepare(
      'INSERT OR IGNORE INTO time_slots (doctor_id, slot_date, slot_time, status) VALUES (?, ?, ?, ?)'
    );
    const baseTimes = ['09:30', '11:00', '12:30', '14:30', '16:00', '17:30'];
    const today = new Date();
    for (let dayOffset = 1; dayOffset <= 7; dayOffset++) {
      const d = new Date(today);
      d.setDate(today.getDate() + dayOffset);
      const dateStr = d.toISOString().slice(0, 10);
      for (const doc of doctors) {
        for (const t of baseTimes) {
          insertSlot.run(doc.id, dateStr, t, 'available');
        }
      }
    }
  }
}

seedIfEmpty();
