import { db, STORES } from './db.js';

// ---------- справочники ----------
const AREAS = { face: 'Лицо', hair: 'Волосы' };
const AREA_CATS = {
  face: ['Очищение', 'Гаджеты', 'Пилинги', 'Тонер / эссенция', 'Актив / сыворотка', 'Маски', 'Глаза', 'Увлажнение', 'SPF', 'Точечные', 'Губы'],
  hair: ['Шампунь', 'Кондиционер', 'Маска', 'Кожа головы', 'Несмываемое', 'Термозащита', 'Укладка', 'Гаджеты'],
};
// Порядок нанесения: гаджеты для лица идут сразу после очищения.
// Слова для быстрого ввода одной строкой: по ним угадываем категорию.
const CAT_WORDS = {
  face: [['Очищение', /очищ|умыв|пенк|гель для ум|cleans|foam|wash|гидрофил|бальзам для сн|micellar|мицел/i], ['SPF', /spf|солнц|sun/i],
    ['Пилинги', /пилинг|peel|эксфол|скраб|exfol/i], ['Тонер / эссенция', /тонер|тоник|toner|эссенц|essence/i],
    ['Актив / сыворотка', /сыворот|serum|ампул|ampoule|ретин|retin|ниацин|niacin|витамин c|vitamin c/i],
    ['Маски', /маск|mask/i], ['Глаза', /глаз|eye/i], ['Губы', /губ|lip/i], ['Точечные', /точеч|spot|патч|patch/i],
    ['Увлажнение', /крем|cream|увлаж|moist|эмульс|lotion|гель/i], ['Гаджеты', /foreo|led|массаж|роллер|гуаша|прибор/i]],
  hair: [['Шампунь', /шампун|shampoo/i], ['Кондиционер', /кондиц|бальзам|conditioner/i], ['Маска', /маск|mask/i],
    ['Термозащита', /термо|heat/i], ['Укладка', /уклад|лак|мусс|воск|паст|спрей для объ|styling|mousse|wax|hairspray/i],
    ['Кожа головы', /кожи головы|scalp|лосьон для кож|пилинг для кож/i], ['Несмываемое', /несмыв|масло|oil|сыворот|serum|leave/i],
    ['Гаджеты', /фен|утюж|плойк|dyson|расчёс|щётк/i]],
};
const BRANDS = ['The Ordinary', 'COSRX', 'Beauty of Joseon', 'La Roche-Posay', 'CeraVe', 'Bioderma', 'Avène', 'Vichy', 'Klairs', 'Some By Mi',
  'Anua', 'Round Lab', 'Isntree', 'Skin1004', 'Torriden', 'Purito', 'Dr. Jart+', 'Laneige', 'Innisfree', 'Missha', 'Etude', 'Paula\'s Choice',
  'The Inkey List', 'Drunk Elephant', 'Clinique', 'Kiehl\'s', 'Estée Lauder', 'Lancôme', 'Shiseido', 'Sulwhasoo', 'Glow Recipe', 'Medik8',
  'Olaplex', 'Kérastase', 'L\'Oréal', 'Moroccanoil', 'Davines', 'Redken', 'Estel', 'Matrix', 'Aveda', 'Garnier', 'Nivea', 'Cetaphil', 'Eucerin',
  'Mizon', 'Holika Holika', 'Pyunkang Yul', 'Mixsoon', 'Haruharu', 'Axis-Y', 'FOREO', 'Dyson', 'Neutrogena', 'Smith\'s', 'Snail White', 'Mistine'];
const AREA_DEFAULT_CAT = { face: 'Актив / сыворотка', hair: 'Маска' };
const AREA_ACTIVES = {
  face: ['Ретинол', 'Ниацинамид', 'BHA', 'AHA', 'Витамин С', 'Пептиды', 'Керамиды', 'Гиалуроновая', 'Азелаиновая', 'Бензоил пероксид'],
  hair: ['Кератин', 'Протеины', 'Масла', 'Кофеин', 'Пептиды', 'Салициловая', 'Кетоконазол'],
};
const GADGET = 'Гаджеты';
const FREQ = { daily: 'Каждый день', cycle: 'По дням недели', sos: 'Когда нужно' };
// Еженедельная оценка: что могло беспокоить на этой неделе
const WEEK_ISSUES = {
  face: ['Высыпания', 'Сухость', 'Жирность', 'Покраснения', 'Раздражение', 'Тусклость'],
  hair: ['Выпадение', 'Жирные корни', 'Пушение', 'Ломкость', 'Перхоть / зуд'],
};
const PSTATUS = { testing: 'В тесте', approved: 'Одобрено', rejected: 'Отсеяно', wishlist: 'Вишлист' };
const DEST = { active: 'Открыла, пользуюсь', stock: 'В запас (не открыто)', wish: 'В вишлист' };
const REJECT_TAGS = ['комедогенно', 'сушит', 'раздражение', 'скатывается', 'утяжеляет волосы', 'нет эффекта'];
const CONTEXT_TAGS = ['жара/влажность', 'недосып', 'стресс', 'месячные', 'перелёт', 'сцена/грим'];
const CUR = { USD: '$', THB: '฿', RUB: '₽' };
const UNIT = { ml: 'мл', g: 'г' };
const WEEK = [[1, 'Пн'], [2, 'Вт'], [3, 'Ср'], [4, 'Чт'], [5, 'Пт'], [6, 'Сб'], [0, 'Вс']];
const WEEK_FULL = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
const MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const PDEF = {
  name: '', brand: '', area: 'face', category: 'Актив / сыворотка', actives: [], frequency: 'daily',
  scheduleDays: [], timeOfDay: ['morning', 'evening'], status: 'testing', testDurationDays: 28,
  verdictNote: '', rejectionTags: [], keepInFridge: false,
};
// старые названия категорий из SkinLog
const CAT_MAP = { 'Тонизирование': 'Тонер / эссенция', 'Активы/Сыворотки': 'Актив / сыворотка', 'Длина волос': 'Маска' };

// Сочетания активов: общая информация, не медицинский совет.
const CONFLICTS = [
  [['Ретинол'], ['AHA', 'BHA'], 'Ретинол и кислоты в один раз могут раздражать кожу. Обычно их ставят на разные вечера.'],
  [['Ретинол'], ['Витамин С'], 'Ретинол и витамин C: обычно C утром, ретинол вечером.'],
  [['Ретинол'], ['Бензоил пероксид'], 'Бензоил пероксид ослабляет ретинол. Лучше в разное время суток.'],
  [['Витамин С'], ['AHA', 'BHA'], 'Витамин C и кислоты вместе могут сделать кожу чувствительнее.'],
  [['AHA'], ['BHA'], 'Две кислоты в один раз — сильная нагрузка. Если щиплет, разнеси по дням.'],
];
const PHOTOSENSITIVE = ['Ретинол', 'AHA', 'BHA', 'Витамин С'];

// Анкета: [ключ, вопрос, один/несколько, варианты]
const PROFILE = {
  face: [
    ['skinType', 'Тип кожи', 'one', ['Сухая', 'Нормальная', 'Комбинированная', 'Жирная', 'Чувствительная']],
    ['concerns', 'Что беспокоит', 'many', ['Акне', 'Постакне', 'Пигментация', 'Морщины', 'Обезвоженность', 'Покраснения', 'Расширенные поры', 'Чёрные точки', 'Тусклость', 'Круги под глазами']],
  ],
  hair: [
    ['hairType', 'Тип волос', 'one', ['Прямые', 'Волнистые', 'Кудрявые']],
    ['thickness', 'Толщина', 'one', ['Тонкие', 'Средние', 'Плотные']],
    ['porosity', 'Пористость', 'one', ['Низкая', 'Средняя', 'Высокая', 'Не знаю']],
    ['scalp', 'Кожа головы', 'one', ['Сухая', 'Нормальная', 'Жирная', 'Перхоть', 'Чувствительная']],
    ['concerns', 'Что беспокоит', 'many', ['Выпадение', 'Ломкость', 'Секутся', 'Пушатся', 'Тусклые', 'Нет объёма', 'Медленно растут']],
    ['color', 'Окрашивание', 'one', ['Нет', 'Краска', 'Осветление', 'Хна / басма']],
    ['heat', 'Фен / утюжок', 'one', ['Редко', '1–3 раза в неделю', 'Каждый день']],
  ],
  common: [
    ['climate', 'Климат', 'one', ['Жарко и влажно', 'Жарко и сухо', 'Умеренный', 'Холодный']],
    ['season', 'Сезон сейчас', 'one', ['Жаркий', 'Дождливый', 'Прохладный']],
    ['life', 'Условия жизни', 'many', ['Кондиционер', 'Много солнца', 'Сценический макияж', 'Перелёты', 'Недосып', 'Стресс', 'Бассейн / море']],
    ['conditions', 'Болезни и состояния', 'many', ['Розацеа', 'Дерматит', 'Псориаз', 'СПКЯ', 'Щитовидка', 'Анемия', 'Беременность / ГВ']],
  ],
};
const PHASES = [
  [5, 'менструальная', 'Кожа может быть суше и чувствительнее: мягкое очищение, меньше кислот.'],
  [13, 'фолликулярная', 'Кожа в лучшей форме: хорошее время для активов и пилингов.'],
  [16, 'овуляция', 'Кожа сияет, но может быть жирнее.'],
  [99, 'лютеиновая', 'Больше жирности и высыпаний: внимательнее к очищению, помогает BHA.'],
];

const ICON = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  bottle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2.5h5M10.5 2.5v3.5L8 8.5V20a1.5 1.5 0 0 0 1.5 1.5h5A1.5 1.5 0 0 0 16 20V8.5L13.5 6V2.5"/><path d="M8 13h8"/></svg>',
};

// ---------- состояние ----------
const savedArea = (() => { try { return localStorage.getItem('area'); } catch { return null; } })();
const S = {
  tab: 'shelf', area: savedArea === 'hair' ? 'hair' : 'face', period: new Date().getHours() < 15 ? 'morning' : 'evening',
  archCat: 'all', openList: false, modal: null, cmp: { a: null, b: null },
};
const D = { products: [], bottles: [], logs: {}, photos: [], settings: {} };

// ---------- утилиты ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAY = 86400000;
const pad = n => String(n).padStart(2, '0');
const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => dstr(new Date());
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / DAY);
const shiftDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return dstr(d); };
const addMonths = (s, m) => { const d = parseD(s); d.setMonth(d.getMonth() + m); return dstr(d); };
const fmtDate = s => s ? parseD(s).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }) : '—';
const fmtDateLong = s => parseD(s).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
const fmtNum = (v, d = 2) => v.toLocaleString('ru-RU', { maximumFractionDigits: d });
const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };
const dn = n => `${n} ${plural(n, 'день', 'дня', 'дней')}`;
const stars = n => n ? `<span class="stars">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>` : '<span class="muted small">нет оценки</span>';
const prod = id => D.products.find(p => p.id === id);
const bottle = id => D.bottles.find(b => b.id === id);
const productOfBottle = id => prod(bottle(id)?.productId);
const areaOf = p => p.area;
const isGadget = p => p.category === GADGET;
const areaBottles = () => D.bottles.filter(b => { const p = prod(b.productId); return p && areaOf(p) === S.area; });

const base = () => D.settings.baseCurrency;
const toBase = (v, cur) => v / D.settings.rates[cur] * D.settings.rates[base()];
const money = (v, cur) => (v == null || !isFinite(v)) ? '—' : `${fmtNum(v, v < 100 ? 2 : 0)} ${CUR[cur]}`;

function bottleStats(b) {
  const s = {};
  s.cpu = b.usesCount && b.price ? b.price / b.usesCount : null;
  s.cpuBase = s.cpu != null ? toBase(s.cpu, b.currency) : null;
  s.days = b.openedDate ? daysBetween(b.openedDate, b.closedDate || today()) : null;
  const ends = [];
  if (b.openedDate && b.paoMonths && b.status !== 'stock') ends.push(addMonths(b.openedDate, b.paoMonths));
  if (b.expiryDate) ends.push(b.expiryDate);
  if (ends.length) { s.expires = ends.sort()[0]; s.left = daysBetween(today(), s.expires); }
  if (b.usesCount && b.volume) s.perUse = b.volume / b.usesCount;
  return s;
}

let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

// ---------- данные ----------
function migrate(p) {
  p = { ...PDEF, ...p };
  if (!p.area || !AREAS[p.area]) p.area = ['Кожа головы', 'Длина волос'].includes(p.zone) ? 'hair' : 'face';
  p.category = CAT_MAP[p.category] || p.category;
  if (p.area === 'hair' && p.category === 'Очищение') p.category = 'Шампунь';
  return p;
}
async function load() {
  const [products, bottles, logs, photos, settings] = await Promise.all(STORES.map(s => db.all(s)));
  D.products = products.map(migrate);
  D.bottles = bottles;
  D.logs = Object.fromEntries(logs.map(l => [l.date, l]));
  D.photos = photos;
  D.settings = { baseCurrency: 'THB', rates: { USD: 1, THB: 33, RUB: 80 }, ...Object.fromEntries(settings.map(s => [s.key, s.value])) };
}
async function save(store, list, obj) {
  if (obj.id == null) delete obj.id;
  obj.id = await db.put(store, obj);
  const i = list.findIndex(x => x.id === obj.id);
  if (i < 0) list.push(obj); else list[i] = obj;
  return obj;
}
async function setSetting(key, value) { D.settings[key] = value; await db.put('settings', { key, value }); }

function getLog(date) {
  const l = D.logs[date] || { date };
  l.morningBottleIds ??= []; l.eveningBottleIds ??= []; l.contextTags ??= [];
  l.skinMetrics = { moisture: 3, pores: 3, reactive: false, note: '', ...l.skinMetrics };
  l.hairMetrics = { volume: 3, smooth: 3, scalp: 3, note: '', ...l.hairMetrics };
  return l;
}
async function saveLog(l) { D.logs[l.date] = l; await db.put('dailyLogs', l); }

// ---------- стартовые данные ----------
async function seed() {
  const demo = [
    { key: 'nia', name: 'Niacinamide 10% + Zinc 1%', brand: 'The Ordinary', category: 'Актив / сыворотка', actives: ['Ниацинамид'], status: 'approved',
      bottle: { price: 6.5, currency: 'USD', volume: 30, unit: 'ml', openedDate: shiftDays(-50), paoMonths: 12, usesCount: 84 } },
    { key: 'spf', name: 'Relief Sun SPF50+', brand: 'Beauty of Joseon', category: 'SPF', timeOfDay: ['morning'],
      bottle: { price: 490, currency: 'THB', volume: 50, unit: 'ml', openedDate: shiftDays(-12), paoMonths: 12, usesCount: 11 } },
    { key: 'ret', name: 'Retinol Serum', brand: 'The Inkey List', category: 'Актив / сыворотка', actives: ['Ретинол', 'Пептиды'], frequency: 'cycle', scheduleDays: [1, 3, 5], timeOfDay: ['evening'],
      bottle: { price: 12, currency: 'USD', volume: 30, unit: 'ml', openedDate: shiftDays(-160), paoMonths: 6, usesCount: 40 } },
    { key: 'peel', name: 'AHA 30% + BHA 2% Peeling', brand: 'The Ordinary', category: 'Пилинги', actives: ['AHA', 'BHA'], frequency: 'sos', timeOfDay: ['evening'],
      bottle: { price: 9, currency: 'USD', volume: 30, unit: 'ml', openedDate: shiftDays(-30), paoMonths: 12, usesCount: 3 } },
    { key: 'mask', name: 'Маска с кератином', brand: 'Estel', area: 'hair', category: 'Маска', actives: ['Кератин'], frequency: 'cycle', scheduleDays: [3, 6], timeOfDay: ['evening'], status: 'approved',
      bottle: { price: 650, currency: 'RUB', volume: 300, unit: 'ml', openedDate: shiftDays(-40), paoMonths: 12, usesCount: 11 } },
    { key: 'stock', name: 'Relief Sun SPF50+', brand: 'Beauty of Joseon', category: 'SPF', timeOfDay: ['morning'], status: 'approved',
      bottle: { price: 490, currency: 'THB', volume: 50, unit: 'ml', status: 'stock', openedDate: null, expiryDate: shiftDays(25) } },
    { key: 'toner', name: 'AHA/BHA Clarifying Toner', brand: 'COSRX', category: 'Тонер / эссенция', actives: ['AHA', 'BHA'], status: 'rejected', rejectionTags: ['сушит'],
      bottle: { price: 690, currency: 'THB', volume: 150, unit: 'ml', openedDate: shiftDays(-110), paoMonths: 12, usesCount: 30, status: 'empty', closedDate: shiftDays(-48), rating: { effect: 2, value: 2, rebuy: false, note: 'Сушит' } } },
    { key: 'cleanser', name: 'Low pH Good Morning Gel', brand: 'COSRX', category: 'Очищение', status: 'approved',
      bottle: { price: 390, currency: 'THB', volume: 150, unit: 'ml', openedDate: shiftDays(-120), paoMonths: 12, usesCount: 150, status: 'empty', closedDate: shiftDays(-30), rating: { effect: 5, value: 5, rebuy: true, note: '' } } },
    { key: 'wish', name: 'Advanced Snail 96 Mucin Essence', brand: 'COSRX', category: 'Тонер / эссенция', status: 'wishlist', wishPrice: 590, wishNote: 'Для увлажнения в сезон кондиционеров' },
  ];
  const ids = {};
  for (const { key, bottle: bd, ...pd } of demo) {
    const p = await save('products', D.products, { ...PDEF, ...pd, isDemo: true });
    if (!bd) continue;
    const b = await save('bottles', D.bottles, { status: 'active', closedDate: null, photoBase64: null, boughtDate: bd.openedDate || shiftDays(-5), usesCount: 0, ...bd, productId: p.id, isDemo: true });
    ids[key] = b.id;
  }
  // Гаджеты Лили — настоящие, не демо
  for (const g of [
    { name: 'LUNA', brand: 'FOREO', frequency: 'daily', timeOfDay: ['evening'] },
    // LED: вечером на чистую сухую кожу, до сывороток; обычно 3–5 раз в неделю по 10–20 минут
    { name: 'LED-маска', brand: '', frequency: 'cycle', scheduleDays: [1, 3, 5], timeOfDay: ['evening'] },
  ]) {
    const p = await save('products', D.products, { ...PDEF, ...g, area: 'face', category: GADGET, status: 'approved' });
    await save('bottles', D.bottles, { productId: p.id, price: 0, currency: 'THB', volume: 0, unit: 'ml', openedDate: today(), boughtDate: null, paoMonths: null, usesCount: 0, status: 'active', closedDate: null, photoBase64: null });
  }
  const clamp = v => Math.max(1, Math.min(5, v));
  for (let i = 28; i >= 1; i--) {
    const date = shiftDays(-i), wd = parseD(date).getDay(), k = 28 - i;
    const evening = [ids.nia];
    if ([1, 3, 5].includes(wd)) evening.push(ids.ret);
    if ([3, 6].includes(wd)) evening.push(ids.mask);
    await saveLog({
      date, isDemo: true,
      ...(i % 7 === 0 ? { week: { face: { score: clamp(2 + Math.floor(k / 7)), issues: k < 10 ? ['Высыпания'] : [] }, hair: { score: 4, issues: [] } } } : {}),
      morningBottleIds: [ids.nia, ids.spf], eveningBottleIds: evening,
      skinMetrics: { moisture: clamp(2 + Math.floor(k / 6) + (k % 3 === 0 ? 1 : 0)), pores: clamp(3 + (k > 8 ? 1 : 0)), reactive: k === 4, note: '' },
      hairMetrics: { volume: clamp(3 + (k % 2)), smooth: [3, 6].includes(wd) ? 5 : 3, scalp: 4 },
      contextTags: k % 4 === 1 ? ['жара/влажность'] : k % 5 === 2 ? ['недосып'] : [],
    });
  }
  await setSetting('seeded', true);
}

// ---------- анкета и цикл ----------
const profile = area => D.settings['profile_' + area];
function cycleInfo() {
  const c = D.settings.cycle;
  if (!c?.start) return null;
  const len = Number(c.len) || 28;
  const passed = daysBetween(c.start, today());
  if (passed < 0) return null;
  const day = passed % len + 1;
  const [, name, tip] = PHASES.find(([to]) => day <= to);
  return { day, name, tip };
}

// ---------- подсказки по сочетаемости ----------
function hints(ids) {
  const ps = ids.map(productOfBottle).filter(Boolean);
  const acts = new Set(ps.flatMap(p => p.actives));
  const out = CONFLICTS.filter(([a, b]) => a.some(x => acts.has(x)) && b.some(x => acts.has(x))).map(c => c[2]);
  if (S.area !== 'face') return out;
  const pr = profile('face') || {}, conds = pr.conditions || [];
  if (S.period === 'morning' && !ps.some(p => p.category === 'SPF') && PHOTOSENSITIVE.some(x => acts.has(x))) out.push('В уходе есть активы, после которых кожа чувствительнее к солнцу. Нужен SPF.');
  if (S.period === 'evening' && [...acts].some(x => PHOTOSENSITIVE.includes(x)) && D.bottles.every(b => b.status !== 'active' || productOfBottle(b.id)?.category !== 'SPF'))
    out.push('На полке нет SPF, а в уходе есть ретинол или кислоты. Утром без SPF будет риск пигментации.');
  if (conds.includes('Беременность / ГВ') && acts.has('Ретинол')) out.push('Ретинол при беременности и ГВ обычно не используют. Обсуди с врачом.');
  if ((conds.includes('Розацеа') || pr.skinType === 'Чувствительная') && ['Ретинол', 'AHA', 'BHA'].some(x => acts.has(x)))
    out.push('При чувствительной коже ретинол и кислоты вводят осторожно: 2–3 раза в неделю.');
  return out;
}

// ---------- общие куски разметки ----------
const chips = p => `<span class="chips">${p.actives.map(a => `<i class="chip">${esc(a)}</i>`).join('')}${p.keepInFridge ? '<i class="chip cold">❄ в холодильнике</i>' : ''}</span>`;
const thumb = src => src ? `<img class="thumb" src="${src}" alt="">` : `<span class="thumb">${ICON.bottle}</span>`;
const stat = (label, val, hl) => `<div class="stat ${hl ? 'hl' : ''}"><small>${label}</small><b>${val}</b></div>`;
const areaSwitch = () => `<div class="seg area">${Object.entries(AREAS).map(([v, t]) =>
  `<button data-act="area" data-v="${v}" class="${S.area === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;
const hasCheckin = (l, area) => !!(l[area + 'Checkin'] || l.checkin);
const slider = (group, key, label, val) => `<label class="slider"><span>${label}<b data-out="${group}.${key}">${val}</b></span>
  <input type="range" min="1" max="5" step="1" value="${val}" data-chg="metric" data-group="${group}" data-key="${key}"></label>`;
const leftText = s => s.left == null ? '' : s.left < 0 ? `<span class="bad">срок истёк ${fmtDate(s.expires)}</span>` : `<span class="${s.left <= 30 ? 'warn' : ''}">годен ещё ${dn(s.left)}</span>`;
const schedText = p => p.frequency === 'sos' ? 'когда нужно' : (p.frequency === 'daily' ? 'каждый день' : WEEK.filter(([v]) => p.scheduleDays.includes(v)).map(x => x[1]).join(', ')) + ' · ' + p.timeOfDay.map(t => t === 'morning' ? 'утро' : 'вечер').join(' и ');
const sub = p => `${esc(p.brand)}${p.brand ? ' · ' : ''}${esc(p.category)}`;
const header = (title, subtitle, right = '') => `<header class="top"><div><h1>${title}</h1>${subtitle ? `<p class="sub">${subtitle}</p>` : ''}</div>${right}</header>`;

function useRow(b, on) {
  const p = prod(b.productId), s = bottleStats(b);
  const right = isGadget(p) ? `${b.usesCount}<small>раз</small>` : `${money(s.cpu, b.currency)}<small>1 раз</small>`;
  return `<button class="use ${on ? 'on' : ''}" data-act="toggle" data-id="${b.id}">
    <span class="check">${on ? ICON.check : ''}</span>
    <span class="use-main"><b>${esc(p.name)}</b><small>${sub(p)}</small>${p.actives.length || p.keepInFridge ? chips(p) : ''}</span>
    <span class="cpu">${right}</span>
  </button>`;
}

// ---------- 1. Полка ----------
function shelfLists(wd) {
  const res = { main: [], sos: [], open: [] };
  for (const b of areaBottles()) {
    if (b.status !== 'active') continue;
    const p = prod(b.productId);
    if (['rejected', 'wishlist'].includes(p.status)) continue;
    res.open.push(b);
    if (p.frequency === 'sos') res.sos.push(b);
    else if (p.timeOfDay.includes(S.period) && (p.frequency === 'daily' || p.scheduleDays.includes(wd))) res.main.push(b);
  }
  const order = AREA_CATS[S.area];
  const byCat = (a, b) => order.indexOf(prod(a.productId).category) - order.indexOf(prod(b.productId).category);
  Object.values(res).forEach(l => l.sort(byCat));
  return res;
}

function bottleCard(b) {
  const p = prod(b.productId), s = bottleStats(b), bc = base();
  const rows = [
    stat('Цена · объём', `${money(b.price, b.currency)}${b.volume ? ` · ${b.volume} ${UNIT[b.unit]}` : ''}`),
    stat('Применений', b.usesCount),
    stat('Цена 1 раза', s.cpu != null ? money(s.cpu, b.currency) + (b.currency !== bc ? ` <span class="muted small">≈ ${money(s.cpuBase, bc)}</span>` : '') : '—', true),
    stat('Открыто', s.days != null ? dn(s.days) : '—'),
  ];
  if (s.left != null) rows.push(stat('Срок', leftText(s)));
  const r = b.rating;
  return `<article class="card">
    <div class="pcard-head">${thumb(b.photoBase64)}<div class="grow">
      <div class="title-row"><b>${esc(p.name)}</b></div>
      <small class="muted">${sub(p)} · ${esc(schedText(p))}</small>${p.actives.length || p.keepInFridge ? chips(p) : ''}</div></div>
    ${r ? `<div class="ratings"><span>Эффект ${stars(r.effect)}</span><span>Цена/качество ${stars(r.value)}</span></div>` : ''}
    <div class="stats">${rows.join('')}</div>
    <div class="actions">
      <button class="btn sm" data-act="edit" data-id="${p.id}">Изменить</button>
      <button class="btn sm" data-act="rate" data-id="${b.id}">${r ? 'Оценка' : 'Оценить'}</button>
      <button class="btn sm" data-act="empty" data-id="${b.id}">Закончилось</button>
      <button class="btn sm" data-act="declutter" data-id="${b.id}">Выбросить / отдать</button>
      <button class="btn sm ghost danger" data-act="delBottle" data-id="${b.id}">Удалить</button>
    </div>
  </article>`;
}

function viewShelf() {
  const now = new Date(), wd = now.getDay(), face = S.area === 'face';
  const log = getLog(today());
  const marked = log[S.period + 'BottleIds'];
  const { main, sos, open } = shelfLists(wd);
  const warn = hints([...new Set([...main.map(b => b.id), ...marked.filter(id => productOfBottle(id)?.area === S.area)])]);
  const done = main.filter(b => marked.includes(b.id)).length;
  const cyc = face ? cycleInfo() : null;
  const hasDemo = D.products.some(p => p.isDemo);
  return `
  ${areaSwitch()}
  ${header('Полка', `${now.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })} · ${WEEK_FULL[wd]}`)}
  ${!profile(S.area) ? `<div class="card banner"><b>Начни с анкеты</b><p class="muted small">${face ? 'Тип кожи, проблемы, климат, цикл' : 'Тип волос, кожа головы, окрашивание'}. Заполняется один раз, по ней приложение даёт подсказки.</p><button class="btn sm primary" data-act="profile">Заполнить, 2 минуты</button></div>` : ''}
  <div class="seg">
    <button data-act="period" data-v="morning" class="${S.period === 'morning' ? 'on' : ''}">☀︎ Утро</button>
    <button data-act="period" data-v="evening" class="${S.period === 'evening' ? 'on' : ''}">☾ Вечер</button>
  </div>
  ${main.length ? `<div class="progress-line"><span>${done} из ${main.length}</span><div class="progress"><i style="width:${done / main.length * 100}%"></i></div></div>` : ''}
  ${main.map(b => useRow(b, marked.includes(b.id))).join('') || `<div class="empty">На ${S.period === 'morning' ? 'утро' : 'вечер'} сегодня ничего нет.<br>Нажми «+ Добавить».</div>`}
  ${warn.map(w => `<div class="hint"><span>💡</span><span>${esc(w)}</span></div>`).join('')}

  ${sos.length ? `<h3>Специальный уход</h3><p class="muted small" style="margin:-4px 0 8px">Когда нужно: маски, пилинги, точечные</p>${sos.map(b => useRow(b, marked.includes(b.id))).join('')}` : ''}
  ${cyc ? `<div class="card cycle"><small class="muted">День цикла ${cyc.day} · ${cyc.name} фаза</small><p class="small">${cyc.tip}</p></div>` : ''}
  ${weeklyCard()}

  ${open.length ? `<button class="collapse" data-act="openList"><span>Всё, что открыто · ${open.length}</span><span>${S.openList ? '▴' : '▾'}</span></button>
    ${S.openList ? open.map(bottleCard).join('') : ''}` : ''}
  ${hasDemo ? `<div class="card banner soft"><p class="small">Сейчас здесь примеры, чтобы было видно, как всё работает. FOREO и LED-маска — твои, они останутся.</p><button class="btn sm" data-act="clearDemo">Убрать примеры</button></div>` : ''}
  <button class="btn primary fab" data-act="add" data-dest="active">+ Добавить</button>`;
}

// Оценка раз в неделю: изменения кожи заметны за 2–4 недели, ежедневная оценка — шум и лишняя нагрузка.
const lastWeekLog = area => Object.values(D.logs).filter(l => l.week?.[area]?.score).sort((a, b) => b.date.localeCompare(a.date))[0];
function weeklyCard() {
  const area = S.area, face = area === 'face';
  const last = lastWeekLog(area), ago = last ? daysBetween(last.date, today()) : null;
  const photoLine = '';
  if (ago != null && ago < 7 && !S.weekOpen) {
    return `<div class="weekdone"><span>✓ ${face ? 'Кожа' : 'Волосы'}: неделя оценена, ${stars(last.week[area].score)}</span><button class="linkbtn" data-act="weekOpen">изменить</button></div>${photoLine}`;
  }
  const w = (ago != null && ago < 7 ? last : getLog(today())).week?.[area] || {};
  return `<h3>Как ${face ? 'кожа' : 'волосы'} за неделю</h3>
  <div class="card">
    <p class="muted small">Раз в неделю, 10 секунд. 1 — плохо, 5 — отлично</p>
    <div class="scores">${[1, 2, 3, 4, 5].map(n => `<button class="chipbtn ${w.score === n ? 'on' : ''}" data-act="wscore" data-v="${n}">${n}</button>`).join('')}</div>
    <b class="lbl">Что беспокоило</b>
    <div class="chips-row">${WEEK_ISSUES[area].map(t => `<button class="chipbtn ${(w.issues || []).includes(t) ? 'on' : ''}" data-act="wissue" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <input class="note" data-chg="wnote" placeholder="Заметка, если хочется" value="${esc(w.note || '')}">
  </div>${photoLine}`;
}

// ---------- 2. Запас ----------
function expiring() {
  return areaBottles().filter(b => ['active', 'stock'].includes(b.status))
    .map(b => ({ b, s: bottleStats(b) })).filter(x => x.s.left != null && x.s.left <= 30).sort((a, b) => a.s.left - b.s.left);
}
function viewStock() {
  const list = areaBottles().filter(b => b.status === 'stock').map(b => ({ b, s: bottleStats(b) }))
    .sort((x, y) => (x.s.left ?? 1e9) - (y.s.left ?? 1e9));
  const sum = list.reduce((a, { b }) => a + toBase(b.price, b.currency), 0);
  const exp = expiring();
  return `
  ${areaSwitch()}
  ${header('Запас', `${list.length} не открыто · на ${money(sum, base())}`)}
  ${exp.length ? `<div class="card soon"><b class="lbl">Скоро заканчивается срок</b>${exp.map(({ b, s }) => `<div class="rank"><span>${esc(productOfBottle(b.id).name)} <span class="muted small">${b.status === 'stock' ? 'в запасе' : 'открыто'}</span></span><span class="${s.left < 0 ? 'bad' : 'muted'}">${s.left < 0 ? 'истёк' : s.left === 0 ? 'сегодня' : 'через ' + dn(s.left)}</span></div>`).join('')}</div>` : ''}
  ${list.map(({ b, s }) => { const p = prod(b.productId); return `<article class="card">
    <div class="pcard-head">${thumb(b.photoBase64)}<div class="grow">
      <div class="title-row"><b>${esc(p.name)}</b></div><small class="muted">${sub(p)}</small></div></div>
    <div class="stats">${stat('Цена', money(b.price, b.currency))}${stat('Куплено', fmtDate(b.boughtDate))}${stat('Срок годности', s.left != null ? leftText(s) : 'не указан')}</div>
    <div class="actions"><button class="btn sm primary" data-act="openStock" data-id="${b.id}">Открыла</button>
      <button class="btn sm" data-act="edit" data-id="${p.id}">Изменить</button>
      <button class="btn sm ghost danger" data-act="delBottle" data-id="${b.id}">Удалить</button></div>
  </article>`; }).join('') || '<p class="empty">Запаса нет.<br>Купила впрок — добавь сюда, и я напомню о сроке.</p>'}
  <button class="btn primary fab" data-act="add" data-dest="stock">+ В запас</button>`;
}

// ---------- 3. Вишлист ----------
function viewWish() {
  const list = D.products.filter(p => p.area === S.area && p.status === 'wishlist');
  const sum = list.reduce((a, p) => a + (Number(p.wishPrice) || 0), 0);
  return `
  ${areaSwitch()}
  ${header('Вишлист', `${list.length} ${plural(list.length, 'средство', 'средства', 'средств')}${sum ? ` · около ${money(sum, base())}` : ''}`)}
  ${list.map(p => `<article class="card">
    <div class="title-row"><b>${esc(p.name)}</b>${p.wishPrice ? `<span class="pill wishlist">${money(Number(p.wishPrice), base())}</span>` : ''}</div>
    <small class="muted">${sub(p)}</small>
    ${p.wishNote ? `<div class="verdict">${esc(p.wishNote)}</div>` : ''}
    <div class="actions"><button class="btn sm primary" data-act="bought" data-id="${p.id}">Купила</button>
      <button class="btn sm ghost danger" data-act="delProduct" data-id="${p.id}">Удалить</button></div>
  </article>`).join('') || '<p class="empty">Пока пусто. Добавляй то, что хочешь попробовать.</p>'}
  <button class="btn primary fab" data-act="add" data-dest="wish">+ Хочу</button>`;
}

// ---------- 4. Архив ----------
function pairBlock(b) {
  const a = bPhoto(b.id, 'before'), z = bPhoto(b.id, 'after');
  if (!a && !z) return '';
  const fig = (x, t) => x ? `<figure><img src="${x.imageWebpBase64}" alt="${t}"><span>${t} · ${fmtDate(x.date)}</span></figure>` : `<figure class="nophoto"><span>${t}: нет фото</span></figure>`;
  return `<div class="pair">${fig(a, 'До')}${fig(z, 'После')}</div>`;
}
function viewArchive() {
  const all = areaBottles().filter(b => ['empty', 'decluttered'].includes(b.status))
    .sort((a, b) => (b.closedDate || '').localeCompare(a.closedDate || ''));
  const cats = AREA_CATS[S.area].filter(c => all.some(b => prod(b.productId).category === c));
  if (S.archCat !== 'all' && !cats.includes(S.archCat)) S.archCat = 'all';
  const list = all.filter(b => S.archCat === 'all' || prod(b.productId).category === S.archCat);
  return `
  ${areaSwitch()}
  ${header('Архив', `${all.length} ${plural(all.length, 'баночка', 'баночки', 'баночек')} закончилось`)}
  ${cats.length > 1 ? `<div class="seg scroll">${[['all', 'Все'], ...cats.map(c => [c, c])].map(([v, t]) => `<button data-act="archCat" data-v="${esc(v)}" class="${S.archCat === v ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>` : ''}
  ${list.map(b => {
    const p = prod(b.productId), s = bottleStats(b), r = b.rating;
    const perDay = s.days && b.price ? b.price / s.days : null;
    return `<article class="card">
      <div class="title-row"><b>${esc(p.name)}</b>${r ? `<span class="pill ${r.rebuy ? 'approved' : 'rejected'}">${r.rebuy ? 'куплю снова' : 'не куплю'}</span>` : ''}</div>
      <small class="muted">${sub(p)}${b.status === 'decluttered' ? ' · выброшено / отдано' : ''}</small>
      <div class="ratings"><span>Эффект ${stars(r?.effect)}</span><span>Цена/качество ${stars(r?.value)}</span></div>
      <div class="stats">${stat('Хватило на', s.days != null ? dn(s.days) : '—', true)}${stat('Цена', money(b.price, b.currency))}${stat('В день', money(perDay, b.currency))}${stat('Закончилось', fmtDate(b.closedDate))}</div>
      ${r?.note ? `<div class="verdict">${esc(r.note)}</div>` : ''}
      ${pairBlock(b)}
      <div class="actions"><button class="btn sm ${r ? '' : 'primary'}" data-act="rate" data-id="${b.id}">${r ? 'Изменить оценку' : 'Оценить'}</button>
        ${!r || r.rebuy ? `<button class="btn sm" data-act="rebuy" data-id="${p.id}">Купить снова</button>` : ''}</div>
    </article>`;
  }).join('') || '<p class="empty">Здесь будут закончившиеся баночки с оценками.<br>На «Полке» нажми «Закончилось» у баночки.</p>'}`;
}

// ---------- 5. Аналитика ----------
function areaScore(l, area) {
  return l.week?.[area]?.score ?? null;
}

const barChart = (items, fmt, has = true) => {
  const max = Math.max(...items.map(x => x.v || 0), 0.0001);
  return `<div class="bars">${items.map(x => `<div title="${esc(x.t || '')}${x.v ? ': ' + fmt(x.v) : ''}"><i class="${x.v && has ? 'has' : ''}" style="height:${x.v ? x.v / max * 100 : 2}%"></i><small>${x.l}</small></div>`).join('')}</div>`;
};

const bPhoto = (id, kind) => D.photos.find(x => x.bottleId === id && x.kind === kind);
function photosOf(z) { return D.photos.filter(p => p.zone === z).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id); }

function productsInPeriod(from, to) {
  const count = {};
  for (const l of Object.values(D.logs)) {
    if (l.date < from || l.date > to) continue;
    const ps = new Set([...(l.morningBottleIds || []), ...(l.eveningBottleIds || [])].map(productOfBottle).filter(p => p && p.area === S.area));
    for (const p of ps) count[p.id] = (count[p.id] || 0) + 1;
  }
  return Object.entries(count).map(([id, n]) => ({ p: prod(Number(id)), n })).sort((a, b) => b.n - a.n);
}

function compareBlock(list) {
  let A = list.find(p => p.id === S.cmp.a) || list[0];
  let B = list.find(p => p.id === S.cmp.b) || list[list.length - 1];
  if (A === B) B = list.find(p => p !== A);
  S.cmp = { a: A.id, b: B.id };
  const [from, to] = A.date <= B.date ? [A.date, B.date] : [B.date, A.date];
  const used = productsInPeriod(from, to);
  const opt = sel => options(list.map(p => [p.id, fmtDateLong(p.date) + (p.note ? ' · ' + p.note.slice(0, 24) : '')]), sel);
  return `<div class="card">
    <div class="row2"><label class="f">До<select data-chg="cmpA">${opt(A.id)}</select></label><label class="f">После<select data-chg="cmpB">${opt(B.id)}</select></label></div>
    <div class="split">
      <img src="${B.imageWebpBase64}" alt="После"><img class="before" src="${A.imageWebpBase64}" alt="До"><div class="divider"></div>
      <span class="lbl l">До · ${fmtDate(A.date)}</span><span class="lbl r">После · ${fmtDate(B.date)}</span>
      <input type="range" min="0" max="100" value="50" data-inp="split" aria-label="Шторка до / после">
    </div>
    <p class="muted small" style="margin-top:8px">${dn(daysBetween(from, to))} между снимками · двигай шторку пальцем</p>
    <b class="lbl" style="margin-top:12px">Чем пользовалась в эти дни</b>
    ${used.length ? used.slice(0, 8).map(u => `<div class="rank"><span>${esc(u.p.name)} <span class="muted small">${esc(u.p.brand)}</span></span><span class="muted">${dn(u.n)}</span></div>`).join('') : '<p class="muted small">В эти даты нет отметок.</p>'}
  </div>`;
}

function viewStats() {
  const bc = base(), r = D.settings.rates, bs = areaBottles();
  const active = bs.filter(b => b.status === 'active');
  let dayCost = 0;
  for (const b of active) {
    const p = prod(b.productId), s = bottleStats(b);
    if (!p || ['rejected', 'wishlist'].includes(p.status) || s.cpuBase == null) continue;
    const perWeek = p.frequency === 'daily' ? 7 * Math.max(1, p.timeOfDay.length) : p.frequency === 'cycle' ? p.scheduleDays.length * Math.max(1, p.timeOfDay.length)
      : s.days ? b.usesCount / Math.max(1, s.days) * 7 : 0;
    dayCost += s.cpuBase * perWeek / 7;
  }
  // расходы по месяцам: по дате покупки
  const now = new Date(), months = [];
  for (let i = 5; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push({ k: `${d.getFullYear()}-${pad(d.getMonth() + 1)}`, l: MONTHS[d.getMonth()], v: 0 }); }
  for (const b of bs) { const d = b.boughtDate || b.openedDate; const m = d && months.find(x => d.startsWith(x.k)); if (m && b.price) m.v += toBase(b.price, b.currency); }
  const thisMonth = months[5].v, avgMonth = months.reduce((a, m) => a + m.v, 0) / 6;
  const stockSum = bs.filter(b => b.status === 'stock').reduce((a, b) => a + toBase(b.price, b.currency), 0);
  const lost = bs.filter(b => b.status === 'decluttered' || prod(b.productId)?.status === 'rejected').reduce((a, b) => a + toBase(b.price, b.currency), 0);

  // сколько хватает по категориям
  const last = {};
  for (const b of bs) {
    if (b.status !== 'empty' || !b.openedDate || !b.closedDate) continue;
    const c = prod(b.productId).category; last[c] ??= []; last[c].push(daysBetween(b.openedDate, b.closedDate));
  }
  const lasting = Object.entries(last).map(([c, a]) => [c, Math.round(a.reduce((x, y) => x + y, 0) / a.length), a.length]).sort((a, b) => b[1] - a[1]);

  const weeks = [...Array(12)].map((_, i) => {
    const to = shiftDays(-7 * (11 - i)), from = shiftDays(-7 * (11 - i) - 6);
    const sc = Object.values(D.logs).filter(l => l.date >= from && l.date <= to).map(l => areaScore(l, S.area)).filter(v => v != null);
    return { v: sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : null, l: i % 3 === 2 ? fmtDate(to).replace('.', '') : '', t: 'неделя до ' + fmtDate(to) };
  });
  // карта эффективности: эффект против стоимости в месяц
  const map = bs.filter(b => ['active', 'empty', 'decluttered'].includes(b.status) && b.price && !isGadget(prod(b.productId))).map(b => {
    const s = bottleStats(b), d = Math.max(14, s.days || 0);
    return { b, p: prod(b.productId), r: b.rating, month: toBase(b.price, b.currency) / d * 30 };
  });
  const rated = map.filter(x => x.r).sort((a, b) => b.r.effect - a.r.effect || a.month - b.month);
  const unrated = map.filter(x => !x.r && x.b.status === 'active');
  const verdict = r => r.effect >= 4 && r.value >= 4 ? ['approved', 'держим'] : r.effect <= 2 ? ['rejected', 'не работает'] : r.value <= 2 ? ['testing', 'дорого'] : ['archive', 'так себе'];
  const photos = photosOf(S.area);
  const pr = profile(S.area);

  return `
  ${areaSwitch()}
  ${header('Аналитика', S.area === 'face' ? 'кожа лица' : 'волосы и кожа головы')}
  <div class="seg">${Object.keys(CUR).map(c => `<button data-act="base" data-v="${c}" class="${bc === c ? 'on' : ''}">${CUR[c]} ${c}</button>`).join('')}</div>

  <div class="kpis">
    <div class="card kpi"><small>Уход в день</small><b>${money(dayCost, bc)}</b><p>в среднем, по тому, как часто пользуешься</p></div>
    <div class="card kpi"><small>Уход в месяц</small><b>${money(dayCost * 30, bc)}</b><p>столько «съедаешь» средств за 30 дней</p></div>
    <div class="card kpi"><small>Купила в этом месяце</small><b>${money(thisMonth, bc)}</b><p>в среднем ${money(avgMonth, bc)} в месяц за полгода</p></div>
    <div class="card kpi"><small>Лежит в запасе</small><b>${money(stockSum, bc)}</b><p>деньги в неоткрытых баночках</p></div>
    <div class="card kpi wide"><small>Потрачено впустую</small><b>${money(lost, bc)}</b><p>отсеянные и выброшенные раньше времени. Чем меньше, тем лучше</p></div>
  </div>

  <h3>Карта эффективности</h3>
  <div class="card"><p class="muted small">Что работает и сколько стоит в месяц. Оценку ставь кнопкой «Оценить» у баночки</p>
    ${rated.map(x => { const [c, t] = verdict(x.r); return `<div class="rank"><span>${esc(x.p.name)}<br>${stars(x.r.effect)} <span class="muted small">≈ ${money(x.month, bc)}/мес</span></span><span class="pill ${c}">${t}</span></div>`; }).join('') || '<p class="muted small">Пока нет оценок.</p>'}
    ${unrated.length ? `<p class="muted small" style="margin-top:8px">Ещё не оценены: ${unrated.map(x => esc(x.p.name)).join(', ')}</p>` : ''}
  </div>

  <h3>Покупки по месяцам</h3>
  <div class="card">${barChart(months, v => money(v, bc))}</div>

  <h3>Состояние по неделям</h3>
  <div class="card"><p class="muted small">Твоя оценка «как ${S.area === 'face' ? 'кожа' : 'волосы'} за неделю», 1–5. Выше — лучше</p>${barChart(weeks, v => fmtNum(v, 1))}</div>

  <h3>До / после</h3>
  ${photos.length >= 2 ? compareBlock(photos) : `<div class="card muted small">Нужно минимум 2 фото. Сейчас: ${photos.length}.</div>`}
  ${photos.length ? `<div class="grid">${[...photos].reverse().map(p => `<figure class="ph"><img src="${p.imageWebpBase64}" alt="" loading="lazy"><span>${fmtDate(p.date)}</span><button data-act="delPhoto" data-id="${p.id}" aria-label="Удалить фото">✕</button></figure>`).join('')}</div>` : ''}
  <button class="btn block" data-act="addPhoto" style="margin:10px 0 4px">+ Фото</button>

  <h3>Сколько хватает</h3>
  <div class="card">${lasting.length ? lasting.map(([c, d, n]) => `<div class="rank"><span>${esc(c)} <span class="muted small">· ${n} шт.</span></span><b>${dn(d)}</b></div>`).join('') : '<p class="muted small">Появится, когда закончится первая баночка.</p>'}</div>

  <h3>Анкета</h3>
  <div class="card">${pr ? `<p class="small">${esc([...PROFILE[S.area], ...PROFILE.common].map(([k]) => pr[k]).flat().filter(Boolean).join(' · '))}</p><p class="muted small" style="margin-top:6px">Обновлена ${fmtDate(pr.updated)}. Обновляй раз в сезон.</p>` : '<p class="muted small">Не заполнена.</p>'}
    <button class="btn sm" data-act="profile" style="margin-top:10px">${pr ? 'Изменить' : 'Заполнить'}</button></div>

  <h3>Курсы валют</h3>
  <div class="card">
    <div class="rate">1 $ = <input type="number" inputmode="decimal" step="0.01" min="0.01" value="${r.THB}" data-chg="rate" data-cur="THB"> ฿</div>
    <div class="rate">1 $ = <input type="number" inputmode="decimal" step="0.01" min="0.01" value="${r.RUB}" data-chg="rate" data-cur="RUB"> ₽</div>
  </div>

  <h3>Резервная копия</h3>
  <div class="card">
    <div class="actions" style="margin-top:0"><button class="btn primary" data-act="export">Сохранить копию</button><button class="btn" data-act="import">Восстановить</button></div>
    <p class="muted small" style="margin-top:10px">Всё хранится только в этом телефоне. Раз в неделю сохраняй копию в «Файлы» → iCloud: если удалить иконку, данные пропадут.</p>
  </div>
  <p class="disclaimer" style="margin-top:20px">Подсказки — общая информация, не медицинский совет.</p>`;
}

// ---------- модальные окна ----------
const cb = (name, value, label, checked, type = 'checkbox') =>
  `<label><input type="${type}" name="${name}" value="${esc(value)}" ${checked ? 'checked' : ''}><span>${esc(label)}</span></label>`;
const options = (list, sel) => list.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(sel) ? 'selected' : ''}>${esc(t)}</option>`).join('');
const pairs = arr => arr.map(x => [x, x]);
const sheetHead = title => `<div class="sheet-head"><h2>${title}</h2><button type="button" class="btn sm ghost" data-act="close">Закрыть</button></div>`;

function viewAdd() {
  const m = S.modal, ex = m.mode === 'existing', dest = m.dest || 'active', pre = m.pre || {};
  const destRow = `<div class="cbchips">${Object.entries(DEST).filter(([v]) => !ex || v !== 'wish').map(([v, t]) => `<label><input type="radio" name="dest" value="${v}" ${v === dest ? 'checked' : ''} data-chg="dest"><span>${t}</span></label>`).join('')}</div>`;
  const productFields = `
    <label class="f">Название *<input name="name" required placeholder="Например, Niacinamide 10%" value="${esc(pre.name || '')}"></label>
    <div class="row2">
      <label class="f">Бренд<input name="brand" list="brandList" placeholder="The Ordinary" value="${esc(pre.brand || '')}"></label>
      <label class="f">Категория<select name="category">${options(pairs(AREA_CATS[S.area]), pre.category || AREA_DEFAULT_CAT[S.area])}</select></label>
    </div>
    <datalist id="brandList">${[...new Set([...D.products.map(p => p.brand).filter(Boolean), ...BRANDS])].map(b => `<option value="${esc(b)}">`).join('')}</datalist>
    ${dest === 'wish' ? `
    <label class="f">Примерная цена, ${CUR[base()]}<input name="wishPrice" type="number" inputmode="decimal" min="0" placeholder="0"></label>
    <label class="f">Зачем хочу<input name="wishNote" placeholder="Для чего, кто посоветовал"></label>` : `
    <fieldset><legend>Активы</legend><div class="cbchips">${AREA_ACTIVES[S.area].map(a => cb('actives', a, a)).join('')}</div></fieldset>
    <label class="f">Другие активы (через запятую)<input name="activesExtra" placeholder="Центелла, скволан"></label>
    <label class="f">Как часто<select name="frequency">${options(Object.entries(FREQ), pre.frequency || 'daily')}</select></label>
    <fieldset><legend>Дни недели (для «по дням недели»)</legend><div class="cbchips">${WEEK.map(([v, t]) => cb('days', v, t)).join('')}</div></fieldset>
    <fieldset><legend>Время</legend><div class="cbchips">${cb('tod', 'morning', '☀︎ Утро', true)}${cb('tod', 'evening', '☾ Вечер', true)}</div></fieldset>
    <label class="check-line"><input type="checkbox" name="fridge"> Хранить в холодильнике</label>`}`;
  const own = D.products.filter(p => p.area === S.area && p.status !== 'rejected');
  const quick = ex ? '' : `<div class="quick"><input data-quick placeholder="Одной строкой: COSRX пенка 390 бат 150 мл" value="${esc(m.quickText || '')}"><button type="button" class="btn sm primary" data-act="parse">Заполнить</button></div>
    <p class="muted small" style="margin:-6px 0 12px">Можно надиктовать: нажми 🎤 на клавиатуре. Потом проверь поля ниже.</p>`;
  return `${sheetHead(`Добавить · ${AREAS[S.area].toLowerCase()}`)}
  ${own.length ? `<div class="seg">
    <button type="button" data-act="addMode" data-v="new" class="${!ex ? 'on' : ''}">Новое средство</button>
    <button type="button" data-act="addMode" data-v="existing" class="${ex ? 'on' : ''}">Уже было</button></div>` : ''}
  ${quick}
  <form data-form="add" class="form">
    <fieldset><legend>Куда</legend>${destRow}</fieldset>
    ${ex ? `<label class="f">Средство<select name="productId">${options(own.sort((a, b) => a.name.localeCompare(b.name)).map(p => [p.id, `${p.brand ? p.brand + ' — ' : ''}${p.name}`]), m.productId)}</select></label>` : productFields}
    ${dest !== 'wish' ? `<div class="section">
      <div class="row2">
        <label class="f">Цена<input name="price" type="number" inputmode="decimal" step="0.01" min="0" placeholder="0" value="${pre.price ?? ''}"></label>
        <label class="f">Валюта<select name="currency">${options(Object.keys(CUR).map(c => [c, `${c} ${CUR[c]}`]), pre.currency || base())}</select></label>
      </div>
      <div class="row2">
        <label class="f">Объём<input name="volume" type="number" inputmode="decimal" step="0.1" min="0" placeholder="30" value="${pre.volume ?? ''}"></label>
        <label class="f">Ед.<select name="unit">${options([['ml', 'мл'], ['g', 'г']], pre.unit || 'ml')}</select></label>
      </div>
      <div class="row2">
        <label class="f">Куплено<input name="boughtDate" type="date" value="${today()}"></label>
        ${dest === 'active' ? `<label class="f">Открыто<input name="openedDate" type="date" value="${today()}"></label>` : '<span></span>'}
      </div>
      <div class="row2">
        <label class="f">Годен после вскрытия<select name="pao">${options([['3', '3 мес'], ['6', '6 мес'], ['9', '9 мес'], ['12', '12 мес'], ['18', '18 мес'], ['24', '24 мес'], ['', 'не указан']], '12')}</select></label>
        <label class="f">Годен до (на упаковке)<input name="expiryDate" type="date"></label>
      </div>
      <p class="muted small" style="margin-bottom:10px">«Годен после вскрытия» — значок открытой баночки с цифрой, например 12M.</p>
      <label class="f">Фото баночки (необязательно)<input name="photo" type="file" accept="image/*"></label>
    </div>` : ''}
    <button class="btn primary block" type="submit">Сохранить</button>
  </form>`;
}

function viewEdit() {
  const p = prod(S.modal.productId);
  return `${sheetHead('Изменить')}
  <form data-form="edit" class="form">
    <label class="f">Название<input name="name" required value="${esc(p.name)}"></label>
    <div class="row2">
      <label class="f">Бренд<input name="brand" value="${esc(p.brand)}"></label>
      <label class="f">Категория<select name="category">${options(pairs(AREA_CATS[p.area]), p.category)}</select></label>
    </div>
    <label class="f">Как часто<select name="frequency">${options(Object.entries(FREQ), p.frequency)}</select></label>
    <fieldset><legend>Дни недели (для «по дням недели»)</legend><div class="cbchips">${WEEK.map(([v, t]) => cb('days', v, t, p.scheduleDays.includes(v))).join('')}</div></fieldset>
    <fieldset><legend>Время</legend><div class="cbchips">${cb('tod', 'morning', '☀︎ Утро', p.timeOfDay.includes('morning'))}${cb('tod', 'evening', '☾ Вечер', p.timeOfDay.includes('evening'))}</div></fieldset>
    <fieldset><legend>Активы</legend><div class="cbchips">${[...new Set([...AREA_ACTIVES[p.area], ...p.actives])].map(a => cb('actives', a, a, p.actives.includes(a))).join('')}</div></fieldset>
    <label class="check-line"><input type="checkbox" name="fridge" ${p.keepInFridge ? 'checked' : ''}> Хранить в холодильнике</label>
    <button class="btn primary block" type="submit">Сохранить</button>
  </form>`;
}

function viewVerdict() {
  const p = prod(S.modal.productId);
  return `${sheetHead('Оставляем?')}
  <p class="muted" style="margin-bottom:14px">${esc(p.brand)}${p.brand ? ' — ' : ''}${esc(p.name)}</p>
  <form data-form="verdict" class="form">
    <div class="cbchips">${cb('status', 'approved', '✓ Да, работает', true, 'radio')}${cb('status', 'rejected', '✕ Нет', false, 'radio')}</div>
    <fieldset><legend>Если нет, почему</legend><div class="cbchips">${REJECT_TAGS.map(t => cb('tags', t, t, p.rejectionTags.includes(t))).join('')}</div></fieldset>
    <label class="f">Заметка<textarea name="note" rows="3" placeholder="Что заметила">${esc(p.verdictNote)}</textarea></label>
    <button class="btn primary block" type="submit">Сохранить</button>
  </form>`;
}

function viewRate() {
  const b = bottle(S.modal.bottleId), p = prod(b.productId), r = b.rating || {};
  const row = (name, val) => `<div class="cbchips">${[1, 2, 3, 4, 5].map(n => cb(name, n, '★'.repeat(n), val === n, 'radio')).join('')}</div>`;
  return `${sheetHead('Оценка баночки')}
  <p class="muted" style="margin-bottom:14px">${esc(p.brand)}${p.brand ? ' — ' : ''}${esc(p.name)}</p>
  <form data-form="rate" class="form">
    <fieldset><legend>Эффект</legend>${row('effect', r.effect ?? 4)}</fieldset>
    <fieldset><legend>Цена / качество</legend>${row('value', r.value ?? 4)}</fieldset>
    <fieldset><legend>Куплю снова?</legend><div class="cbchips">${cb('rebuy', 'yes', 'Да', r.rebuy !== false, 'radio')}${cb('rebuy', 'no', 'Нет', r.rebuy === false, 'radio')}</div></fieldset>
    <label class="f">Заметка<input name="note" value="${esc(r.note || '')}" placeholder="Например: хватило на 4 месяца, поры меньше"></label>
    ${b.status !== 'active' && !isGadget(p) && !bPhoto(b.id, 'after') ? `<label class="f">Фото «после»${bPhoto(b.id, 'before') ? ' — покажу рядом с «до»' : ''}<input name="after" type="file" accept="image/*"></label>` : ''}
    <button class="btn primary block" type="submit">Сохранить</button>
  </form>`;
}

function viewProfile() {
  const area = S.area, pr = profile(area) || {}, c = D.settings.cycle || {};
  const q = ([key, title, mode, list]) => `<fieldset><legend>${title}</legend><div class="cbchips">${list.map(v =>
    cb(key, v, v, mode === 'one' ? pr[key] === v : (pr[key] || []).includes(v), mode === 'one' ? 'radio' : 'checkbox')).join('')}</div></fieldset>`;
  return `${sheetHead(`Анкета · ${AREAS[area].toLowerCase()}`)}
  <p class="muted small" style="margin-bottom:12px">Лицо и волосы заполняются отдельно. Возраст и цикл общие.</p>
  <form data-form="profile" class="form">
    ${PROFILE[area].map(q).join('')}
    <label class="f">Возраст<input name="age" type="number" inputmode="numeric" min="10" max="100" value="${esc(D.settings.age || '')}"></label>
    ${PROFILE.common.map(q).join('')}
    <label class="f">Аллергии<input name="allergies" value="${esc(pr.allergies || '')}" placeholder="Например: эфирные масла"></label>
    <label class="f">Лекарства и добавки<input name="meds" value="${esc(pr.meds || '')}" placeholder="Например: изотретиноин, железо"></label>
    <div class="section"><b class="lbl">Цикл</b>
      <div class="row2">
        <label class="f">Первый день последних месячных<input name="cycleStart" type="date" value="${esc(c.start || '')}"></label>
        <label class="f">Длина цикла, дней<input name="cycleLen" type="number" inputmode="numeric" min="20" max="45" value="${esc(c.len || 28)}"></label>
      </div>
      <p class="muted small">По этим датам приложение покажет фазу и подскажет уход.</p>
    </div>
    <button class="btn primary block" type="submit">Сохранить</button>
  </form>`;
}

function viewPhotoAdd() {
  const m = S.modal, b = m.bottleId && bottle(m.bottleId);
  if (b) return `${sheetHead('Фото «до»')}
  <p class="muted" style="margin-bottom:6px">${esc(productOfBottle(b.id).name)}</p>
  <p class="muted small" style="margin-bottom:12px">Сфоткай ${S.area === 'face' ? 'лицо' : 'волосы'} сейчас, в начале. Когда баночка закончится, я попрошу фото «после» и покажу их рядом.</p>
  <form data-form="photo" class="form">
    <label class="f">Фото<input type="file" name="file" accept="image/*" required></label>
    <input type="hidden" name="date" value="${today()}">
    <button class="btn primary block" type="submit">Сохранить</button>
    <button class="btn ghost block" type="button" data-act="close" style="margin-top:8px">Пропустить</button>
  </form>`;
  return `${sheetHead(`Фото · ${AREAS[S.area].toLowerCase()}`)}
  <form data-form="photo" class="form">
    <label class="f">Фото *<input type="file" name="file" accept="image/*" required></label>
    <label class="f">Дата<input type="date" name="date" value="${today()}" required></label>
    <label class="f">Заметка<input name="note" placeholder="Например: 4 недели ретинола"></label>
    <p class="muted small" style="margin-bottom:12px">Фото хранится только в телефоне. Для честного сравнения снимай в одном месте, при том же свете и ракурсе.</p>
    <button class="btn primary block" type="submit">Сохранить</button>
  </form>`;
}

function viewModal() {
  const views = { add: viewAdd, edit: viewEdit, verdict: viewVerdict, rate: viewRate, profile: viewProfile, photo: viewPhotoAdd };
  return `<div class="backdrop" data-act="close"><div class="sheet" data-act="noop" role="dialog" aria-modal="true">${views[S.modal.type]()}</div></div>`;
}

// ---------- быстрый ввод одной строкой ----------
const NUM = '(\\d+(?:[.,]\\d+)?)', END = '(?![a-zа-яё])';
function parseQuick(text) {
  const pre = {}; let s = ` ${text} `;
  const take = re => { const m = s.match(re); if (m) s = s.replace(m[0], ' '); return m; };
  for (const [re, c] of [[new RegExp(NUM + '\\s*(бат|baht|thb|฿|б)' + END, 'i'), 'THB'], [new RegExp(NUM + '\\s*(\\$|долл\\S*|usd|dollar\\S*)', 'i'), 'USD'],
    [new RegExp('\\$\\s*' + NUM), 'USD'], [new RegExp(NUM + '\\s*(руб\\S*|₽|rub|р)' + END, 'i'), 'RUB']]) {
    const m = take(re); if (m) { pre.price = parseFloat(m[1].replace(',', '.')); pre.currency = c; break; }
  }
  const v = take(new RegExp(NUM + '\\s*(мл|ml|гр|г|g)' + END, 'i'));
  if (v) { pre.volume = parseFloat(v[1].replace(',', '.')); pre.unit = /^(гр|г|g)$/i.test(v[2]) ? 'g' : 'ml'; }
  const brands = [...new Set([...D.products.map(p => p.brand).filter(Boolean), ...BRANDS])].sort((a, b) => b.length - a.length);
  const low = s.toLowerCase();
  const br = brands.find(b => low.includes(b.toLowerCase()));
  if (br) { pre.brand = br; const i = low.indexOf(br.toLowerCase()); s = s.slice(0, i) + ' ' + s.slice(i + br.length); }
  const cat = CAT_WORDS[S.area].find(([, re]) => re.test(text));
  if (cat) pre.category = cat[0];
  const name = s.replace(/\s+/g, ' ').trim();
  pre.name = name ? name[0].toUpperCase() + name.slice(1) : (cat ? cat[0] : '');
  return pre;
}

// ---------- фото ----------
function loadImg(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Не удалось открыть фото')); };
    img.src = url;
  });
}
async function compress(file, maxW, quality) {
  const img = await loadImg(file);
  const k = Math.min(1, maxW / img.naturalWidth);
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const webp = c.toDataURL('image/webp', quality);
  return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/jpeg', quality); // Safari не кодирует WebP
}

// ---------- действия ----------
function openModal(m) { S.modal = m; render(); }

async function toggleUse(id) {
  const l = getLog(today()), key = S.period + 'BottleIds', b = bottle(id);
  const i = l[key].indexOf(id);
  if (i >= 0) { l[key].splice(i, 1); b.usesCount = Math.max(0, b.usesCount - 1); }
  else { l[key].push(id); b.usesCount++; }
  await Promise.all([saveLog(l), db.put('bottles', b)]);
  render();
}

async function closeBottle(id, status) {
  const b = bottle(id);
  b.status = status; b.closedDate = today();
  await db.put('bottles', b);
  openModal({ type: 'rate', bottleId: id });
}

// неделя пишется в лог того дня, когда была первая отметка за последние 7 дней
async function updateWeek(fn) {
  const last = lastWeekLog(S.area);
  const l = last && daysBetween(last.date, today()) < 7 ? last : getLog(today());
  l.week ??= {}; l.week[S.area] ??= {};
  fn(l.week[S.area]);
  await saveLog(l);
}

async function updateLog(fn) {
  const l = getLog(today());
  fn(l); l[S.area + 'Checkin'] = true;
  await saveLog(l);
}

const ACTIONS = {
  tab: el => { S.tab = el.dataset.tab; S.modal = null; render(); window.scrollTo(0, 0); },
  period: el => { S.period = el.dataset.v; render(); },
  toggle: (el, id) => toggleUse(id),
  openList: () => { S.openList = !S.openList; render(); },
  reactive: async () => { await updateLog(l => { l.skinMetrics.reactive = !l.skinMetrics.reactive; }); render(); },
  ctx: async el => {
    const t = el.dataset.v;
    await updateLog(l => { const i = l.contextTags.indexOf(t); i >= 0 ? l.contextTags.splice(i, 1) : l.contextTags.push(t); });
    render();
  },
  archCat: el => { S.archCat = el.dataset.v; render(); },
  add: el => openModal({ type: 'add', mode: 'new', dest: el.dataset.dest || 'active' }),
  addMode: el => { S.modal.mode = el.dataset.v; if (S.modal.mode === 'existing' && S.modal.dest === 'wish') S.modal.dest = 'active'; render(); },
  rebuy: (el, id) => openModal({ type: 'add', mode: 'existing', productId: id, dest: 'stock' }),
  bought: (el, id) => openModal({ type: 'add', mode: 'existing', productId: id, dest: 'active' }),
  verdict: (el, id) => openModal({ type: 'verdict', productId: id }),
  rate: (el, id) => openModal({ type: 'rate', bottleId: id }),
  edit: (el, id) => openModal({ type: 'edit', productId: id }),
  parse: () => {
    const t = document.querySelector('[data-quick]').value.trim();
    if (!t) { toast('Напиши или надиктуй строку'); return; }
    S.modal.pre = parseQuick(t); S.modal.quickText = t; render(); toast('Проверь поля');
  },
  weekOpen: () => { S.weekOpen = true; render(); },
  wscore: async el => { await updateWeek(w => { w.score = Number(el.dataset.v); }); S.weekOpen = false; render(); toast('Неделя оценена'); },
  wissue: async el => { const t = el.dataset.v; await updateWeek(w => { w.issues ??= []; const i = w.issues.indexOf(t); i >= 0 ? w.issues.splice(i, 1) : w.issues.push(t); }); S.weekOpen = true; render(); },
  profile: () => openModal({ type: 'profile' }),
  close: () => { S.modal = null; render(); },
  empty: (el, id) => closeBottle(id, 'empty'),
  declutter: (el, id) => closeBottle(id, 'decluttered'),
  openStock: async (el, id) => {
    const b = bottle(id); b.status = 'active'; b.openedDate = today();
    await db.put('bottles', b); toast('Перенесено на полку');
    openModal({ type: 'photo', bottleId: id });
  },
  delBottle: async (el, id) => {
    if (!confirm('Удалить эту баночку? Само средство останется.')) return;
    await db.del('bottles', id); D.bottles = D.bottles.filter(b => b.id !== id); render();
  },
  delProduct: async (el, id) => {
    if (!confirm('Удалить средство?')) return;
    const bs = D.bottles.filter(b => b.productId === id);
    await Promise.all([db.del('products', id), ...bs.map(b => db.del('bottles', b.id))]);
    D.products = D.products.filter(p => p.id !== id); D.bottles = D.bottles.filter(b => b.productId !== id); render();
  },
  area: el => {
    S.area = el.dataset.v; S.cmp = { a: null, b: null }; S.archCat = 'all';
    try { localStorage.setItem('area', S.area); } catch {}
    render(); window.scrollTo(0, 0);
  },
  addPhoto: () => openModal({ type: 'photo' }),
  delPhoto: async (el, id) => {
    if (!confirm('Удалить фото?')) return;
    await db.del('photoLogs', id); D.photos = D.photos.filter(p => p.id !== id); render();
  },
  base: async el => { await setSetting('baseCurrency', el.dataset.v); render(); },
  export: () => exportJson(),
  import: () => $('#importFile').click(),
  clearDemo: async () => {
    if (!confirm('Убрать примеры? Твои данные и гаджеты останутся.')) return;
    const ps = D.products.filter(x => x.isDemo), bs = D.bottles.filter(x => x.isDemo), ls = Object.values(D.logs).filter(x => x.isDemo);
    await Promise.all([...ps.map(x => db.del('products', x.id)), ...bs.map(x => db.del('bottles', x.id)), ...ls.map(x => db.del('dailyLogs', x.date))]);
    await load(); render(); toast('Примеры убраны');
  },
};

const FORMS = {
  async add(form) {
    const f = new FormData(form), dest = f.get('dest') || 'active';
    let p;
    if (S.modal.mode === 'existing') {
      p = prod(Number(f.get('productId')));
    } else {
      const extra = String(f.get('activesExtra') || '').split(',').map(s => s.trim()).filter(Boolean);
      const tod = f.getAll('tod');
      p = {
        ...PDEF, area: S.area,
        name: String(f.get('name')).trim(), brand: String(f.get('brand') || '').trim(), category: f.get('category'),
        actives: [...new Set([...f.getAll('actives'), ...extra])],
        frequency: f.get('frequency') || 'daily', scheduleDays: f.getAll('days').map(Number),
        timeOfDay: tod.length ? tod : ['morning', 'evening'],
        status: dest === 'wish' ? 'wishlist' : 'approved',
        keepInFridge: f.has('fridge'), createdAt: today(),
        wishPrice: Number(f.get('wishPrice')) || null, wishNote: String(f.get('wishNote') || '').trim(),
      };
      if (p.frequency === 'cycle' && !p.scheduleDays.length) throw new Error('Выбери дни недели');
      await save('products', D.products, p);
      if (dest === 'wish') { S.modal = null; S.tab = 'wish'; render(); toast('Добавлено в вишлист'); return; }
    }
    const file = f.get('photo');
    const nb = await save('bottles', D.bottles, {
      productId: p.id, price: Number(f.get('price')) || 0, currency: f.get('currency'),
      volume: Number(f.get('volume')) || 0, unit: f.get('unit'),
      boughtDate: f.get('boughtDate') || today(),
      openedDate: dest === 'active' ? (f.get('openedDate') || today()) : null,
      paoMonths: Number(f.get('pao')) || null, expiryDate: f.get('expiryDate') || null,
      usesCount: 0, status: dest, closedDate: null,
      photoBase64: file && file.size ? await compress(file, 600, 0.75) : null,
    });
    if (p.status === 'wishlist') { p.status = 'testing'; await save('products', D.products, p); }
    S.modal = dest === 'active' && !isGadget(p) ? { type: 'photo', bottleId: nb.id } : null;
    S.tab = dest === 'stock' ? 'stock' : 'shelf'; render();
    toast(dest === 'stock' ? 'Добавлено в запас' : 'Добавлено на полку');
  },
  async edit(form) {
    const f = new FormData(form), p = prod(S.modal.productId), tod = f.getAll('tod');
    Object.assign(p, {
      name: String(f.get('name')).trim(), brand: String(f.get('brand') || '').trim(), category: f.get('category'),
      frequency: f.get('frequency'), scheduleDays: f.getAll('days').map(Number), timeOfDay: tod.length ? tod : ['evening'],
      actives: f.getAll('actives'), keepInFridge: f.has('fridge'),
    });
    if (p.frequency === 'cycle' && !p.scheduleDays.length) throw new Error('Выбери дни недели');
    await save('products', D.products, p);
    S.modal = null; render(); toast('Сохранено');
  },
  async verdict(form) {
    const f = new FormData(form), p = prod(S.modal.productId);
    p.status = f.get('status');
    p.rejectionTags = p.status === 'rejected' ? f.getAll('tags') : [];
    p.verdictNote = String(f.get('note') || '').trim();
    p.verdictDate = today();
    await save('products', D.products, p);
    S.modal = null; render(); toast(p.status === 'approved' ? 'Оставляем' : 'Отсеяно');
  },
  async rate(form) {
    const f = new FormData(form), b = bottle(S.modal.bottleId), p = prod(b.productId);
    b.rating = { effect: Number(f.get('effect')), value: Number(f.get('value')), rebuy: f.get('rebuy') === 'yes', note: String(f.get('note') || '').trim() };
    await db.put('bottles', b);
    const after = f.get('after');
    if (after && after.size) { toast('Сжимаю фото…'); await save('photoLogs', D.photos, { date: today(), zone: p.area, imageWebpBase64: await compress(after, 1080, 0.8), note: p.name, bottleId: b.id, kind: 'after' }); }
    if (p.status === 'testing') { p.status = b.rating.rebuy ? 'approved' : 'rejected'; await save('products', D.products, p); }
    S.modal = null; render(); toast('Оценка в архиве');
  },
  async profile(form) {
    const f = new FormData(form), pr = { updated: today() };
    for (const [key, , mode] of [...PROFILE[S.area], ...PROFILE.common]) pr[key] = mode === 'one' ? f.get(key) : f.getAll(key);
    pr.allergies = String(f.get('allergies') || '').trim(); pr.meds = String(f.get('meds') || '').trim();
    await setSetting('profile_' + S.area, pr);
    await setSetting('age', Number(f.get('age')) || null);
    await setSetting('cycle', { start: f.get('cycleStart') || null, len: Number(f.get('cycleLen')) || 28 });
    S.modal = null; render(); toast('Анкета сохранена');
  },
  async photo(form) {
    const f = new FormData(form), file = f.get('file');
    if (!file || !file.size) throw new Error('Выбери фото');
    toast('Сжимаю фото…');
    await save('photoLogs', D.photos, { date: f.get('date') || today(), zone: S.area, imageWebpBase64: await compress(file, 1080, 0.8), note: String(f.get('note') || '').trim(),
      ...(S.modal.bottleId ? { bottleId: S.modal.bottleId, kind: 'before' } : {}) });
    S.modal = null; S.cmp = { a: null, b: null }; render(); toast('Фото сохранено');
  },
};

// ---------- резервная копия ----------
async function exportJson() {
  const data = {
    app: 'cosmetic-tracker', version: 2, exportedAt: new Date().toISOString(),
    products: D.products, bottles: D.bottles, dailyLogs: Object.values(D.logs), photoLogs: D.photos,
    settings: Object.entries(D.settings).map(([key, value]) => ({ key, value })),
  };
  const name = `cosmetic-tracker-${today()}.json`;
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Копия Cosmetic Tracker' }); await setSetting('lastBackup', today()); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  await setSetting('lastBackup', today());
}

async function importJson(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { throw new Error('Это не копия Cosmetic Tracker'); }
  if (!['skinlog', 'cosmetic-tracker'].includes(data.app)) throw new Error('Это не копия Cosmetic Tracker');
  if (!confirm(`Заменить все текущие данные копией от ${new Date(data.exportedAt).toLocaleDateString('ru-RU')}?`)) return;
  const map = { products: data.products, bottles: data.bottles, dailyLogs: data.dailyLogs, photoLogs: data.photoLogs, settings: data.settings };
  for (const s of STORES) { await db.clear(s); await db.bulkPut(s, map[s] || []); }
  await load(); render(); toast('Данные восстановлены');
}

// ---------- рендер и события ----------
const VIEWS = { shelf: viewShelf, stock: viewStock, wish: viewWish, archive: viewArchive, stats: viewStats };
function render() {
  $('#main').innerHTML = VIEWS[S.tab]();
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === S.tab));
  const n = expiring().length, st = document.querySelector('.tab[data-tab=stock]');
  st.dataset.badge = n || ''; st.classList.toggle('badge', n > 0);
  $('#modal').innerHTML = S.modal ? viewModal() : '';
  document.body.classList.toggle('noscroll', !!S.modal);
}

const fail = e => { console.error(e); toast(e.message || 'Что-то пошло не так'); };

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  if (el.dataset.act === 'close' && el.classList.contains('backdrop') && e.target !== el) return;
  Promise.resolve(ACTIONS[el.dataset.act]?.(el, Number(el.dataset.id))).catch(fail);
});

document.addEventListener('submit', e => {
  e.preventDefault();
  const form = e.target, btn = form.querySelector('[type=submit]');
  if (btn) btn.disabled = true;
  FORMS[form.dataset.form](form).catch(err => { if (btn) btn.disabled = false; fail(err); });
});

document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.inp === 'split') el.closest('.split').style.setProperty('--pos', el.value + '%');
  if (el.dataset.chg === 'metric') { const o = document.querySelector(`[data-out="${el.dataset.group}.${el.dataset.key}"]`); if (o) o.textContent = el.value; }
});

document.addEventListener('change', e => {
  const el = e.target, k = el.dataset.chg;
  const job = (async () => {
    if (el.id === 'importFile') { const f = el.files[0]; el.value = ''; if (f) await importJson(f); return; }
    if (k === 'dest') { const q = document.querySelector('[data-quick]'); if (q) S.modal.quickText = q.value; S.modal.dest = el.value; render(); }
    if (k === 'wnote') { await updateWeek(w => { w.note = el.value; }); toast('Сохранено'); }
    if (k === 'metric') { await updateLog(l => { l[el.dataset.group === 'skin' ? 'skinMetrics' : 'hairMetrics'][el.dataset.key] = Number(el.value); }); toast('Сохранено'); }
    if (k === 'note') { await updateLog(l => { l[S.area === 'face' ? 'skinMetrics' : 'hairMetrics'].note = el.value; }); toast('Заметка сохранена'); }
    if (k === 'rate') { const v = Number(el.value); if (v > 0) { await setSetting('rates', { ...D.settings.rates, [el.dataset.cur]: v }); render(); } }
    if (k === 'cmpA' || k === 'cmpB') { S.cmp[k === 'cmpA' ? 'a' : 'b'] = Number(el.value); render(); }
  })();
  job.catch(fail);
});

// ---------- запуск ----------
(async function init() {
  await load();
  if (!D.settings.seeded) await seed();
  render();
  navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
})().catch(fail);
