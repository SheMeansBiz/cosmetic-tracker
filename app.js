import { db, STORES } from './db.js';

// ---------- справочники ----------
const CATEGORIES = ['Очищение', 'Тонизирование', 'Активы/Сыворотки', 'Увлажнение', 'SPF', 'Кожа головы', 'Длина волос'];
// Два отдельных дашборда: лицо и волосы. Область средства определяется по зоне.
const AREAS = { face: 'Лицо', hair: 'Волосы' };
const AREA_ZONES = { face: ['Лицо', 'Глаза'], hair: ['Кожа головы', 'Длина волос'] };
const AREA_CATS = { face: ['Очищение', 'Тонизирование', 'Активы/Сыворотки', 'Увлажнение', 'SPF'], hair: ['Очищение', 'Кожа головы', 'Длина волос'] };
const AREA_DEFAULT_CAT = { face: 'Активы/Сыворотки', hair: 'Длина волос' };
const areaOf = p => AREA_ZONES.hair.includes(p.zone) ? 'hair' : 'face';
const ACTIVES = ['Ретинол', 'Ниацинамид', 'BHA', 'AHA', 'Пептиды', 'Витамин С', 'Керамиды', 'Кофеин', 'Кератин'];
const FREQ = { daily: 'Ежедневно', cycle: 'По дням недели', sos: 'Точечно / по необходимости' };
const PSTATUS = { testing: 'В тесте', approved: 'Одобрено', rejected: 'Отсеяно', wishlist: 'Вишлист' };
const BSTATUS = { active: 'В использовании', empty: 'Закончился', decluttered: 'Выброшен / отдан' };
const REJECT_TAGS = ['комедогенно', 'сушит', 'раздражение', 'скатывается', 'утяжеляет волосы', 'нет эффекта'];
const CONTEXT_TAGS = ['жара/влажность', 'недосып', 'стресс', 'цикл', 'перелет'];
const CUR = { USD: '$', THB: '฿', RUB: '₽' };
const UNIT = { ml: 'мл', g: 'г' };
const WEEK = [[1, 'Пн'], [2, 'Вт'], [3, 'Ср'], [4, 'Чт'], [5, 'Пт'], [6, 'Сб'], [0, 'Вс']];
const WEEK_FULL = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
const STATUS_ORDER = { testing: 0, approved: 1, wishlist: 2, rejected: 3 };
const CAT_ORDER = Object.fromEntries(CATEGORIES.map((c, i) => [c, i]));
const PDEF = {
  name: '', brand: '', category: 'Активы/Сыворотки', zone: 'Лицо', actives: [], frequency: 'daily',
  scheduleDays: [], timeOfDay: ['morning', 'evening'], status: 'testing', testDurationDays: 28,
  verdictNote: '', rejectionTags: [], keepInFridge: false,
};

// Сочетания активов: общая информация, не медицинский совет.
const CONFLICTS = [
  [['Ретинол'], ['AHA', 'BHA'], 'Ретинол + кислоты (AHA/BHA) в один сеанс могут раздражать кожу. Обычно их разводят по разным вечерам.'],
  [['Ретинол'], ['Витамин С'], 'Ретинол + витамин C в один сеанс: часто советуют C утром, ретинол вечером.'],
  [['Витамин С'], ['AHA', 'BHA'], 'Витамин C + кислоты: вместе возможна повышенная чувствительность кожи.'],
];
const PHOTOSENSITIVE = ['Ретинол', 'AHA', 'BHA', 'Витамин С'];

const ICON = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  bottle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2.5h5M10.5 2.5v3.5L8 8.5V20a1.5 1.5 0 0 0 1.5 1.5h5A1.5 1.5 0 0 0 16 20V8.5L13.5 6V2.5"/><path d="M8 13h8"/></svg>',
};

// ---------- состояние ----------
const savedArea = (() => { try { return localStorage.getItem('area'); } catch { return null; } })();
const S = {
  tab: 'today', area: savedArea === 'hair' ? 'hair' : 'face', period: new Date().getHours() < 15 ? 'morning' : 'evening',
  shelfFilter: 'all', q: '', sosOpen: false, modal: null, cmp: { a: null, b: null },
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
const prod = id => D.products.find(p => p.id === id);
const bottle = id => D.bottles.find(b => b.id === id);
const productOfBottle = id => prod(bottle(id)?.productId);

const toBase = (v, cur) => v / D.settings.rates[cur] * D.settings.rates[D.settings.baseCurrency];
const money = (v, cur) => (v == null || !isFinite(v)) ? '—' : `${fmtNum(v, v < 100 ? 2 : 0)} ${CUR[cur]}`;

function bottleStats(b) {
  const s = {};
  s.cpu = b.usesCount ? b.price / b.usesCount : null;
  s.cpuBase = s.cpu != null ? toBase(s.cpu, b.currency) : null;
  s.days = b.openedDate ? daysBetween(b.openedDate, b.closedDate || today()) : null;
  if (b.openedDate && b.paoMonths) { s.expires = addMonths(b.openedDate, b.paoMonths); s.paoLeft = daysBetween(today(), s.expires); }
  if (b.usesCount && b.volume) s.perUse = b.volume / b.usesCount;
  return s;
}

let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

// ---------- данные ----------
async function load() {
  const [products, bottles, logs, photos, settings] = await Promise.all(STORES.map(s => db.all(s)));
  D.products = products.map(p => ({ ...PDEF, ...p }));
  D.bottles = bottles;
  D.logs = Object.fromEntries(logs.map(l => [l.date, l]));
  D.photos = photos;
  D.settings = { baseCurrency: 'USD', rates: { USD: 1, THB: 33, RUB: 80 }, ...Object.fromEntries(settings.map(s => [s.key, s.value])) };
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

// ---------- демо-данные ----------
async function seed() {
  const demo = [
    { key: 'nia', name: 'Niacinamide 10% + Zinc 1%', brand: 'The Ordinary', category: 'Активы/Сыворотки', zone: 'Лицо', actives: ['Ниацинамид'], status: 'approved', verdictNote: 'Поры заметно меньше, жирность ниже',
      bottle: { price: 6.5, currency: 'USD', volume: 30, unit: 'ml', openedDate: shiftDays(-50), paoMonths: 12, usesCount: 84 } },
    { key: 'spf', name: 'Relief Sun SPF50+', brand: 'Beauty of Joseon', category: 'SPF', zone: 'Лицо', timeOfDay: ['morning'],
      bottle: { price: 490, currency: 'THB', volume: 50, unit: 'ml', openedDate: shiftDays(-12), paoMonths: 12, usesCount: 11 } },
    { key: 'ret', name: 'Retinol Serum', brand: 'The Inkey List', category: 'Активы/Сыворотки', zone: 'Лицо', actives: ['Ретинол', 'Пептиды'], frequency: 'cycle', scheduleDays: [1, 3, 5], timeOfDay: ['evening'],
      bottle: { price: 12, currency: 'USD', volume: 30, unit: 'ml', openedDate: shiftDays(-20), paoMonths: 6, usesCount: 8 } },
    { key: 'vitc', name: 'Freshly Juiced Vitamin Drop', brand: 'Klairs', category: 'Активы/Сыворотки', zone: 'Лицо', actives: ['Витамин С'], frequency: 'sos', keepInFridge: true,
      bottle: { price: 18, currency: 'USD', volume: 35, unit: 'ml', openedDate: shiftDays(-25), paoMonths: 6, usesCount: 5 } },
    { key: 'mask', name: 'Маска с кератином', brand: 'Estel', category: 'Длина волос', zone: 'Длина волос', actives: ['Кератин'], frequency: 'cycle', scheduleDays: [3, 6], timeOfDay: ['evening'], status: 'approved',
      bottle: { price: 650, currency: 'RUB', volume: 300, unit: 'ml', openedDate: shiftDays(-40), paoMonths: 12, usesCount: 11 } },
    { key: 'toner', name: 'AHA/BHA Clarifying Toner', brand: 'COSRX', category: 'Тонизирование', zone: 'Лицо', actives: ['AHA', 'BHA'], timeOfDay: ['evening'], status: 'rejected', rejectionTags: ['сушит', 'раздражение'], verdictNote: 'Через 2 недели стянутость и покраснения',
      bottle: { price: 690, currency: 'THB', volume: 150, unit: 'ml', openedDate: shiftDays(-70), paoMonths: 12, usesCount: 14, status: 'decluttered', closedDate: shiftDays(-48) } },
  ];
  const ids = {};
  for (const { key, bottle: bd, ...pd } of demo) {
    const p = await save('products', D.products, { ...PDEF, ...pd, isDemo: true });
    const b = await save('bottles', D.bottles, { status: 'active', closedDate: null, photoBase64: null, ...bd, productId: p.id, isDemo: true });
    ids[key] = b.id;
  }
  const clamp = v => Math.max(1, Math.min(5, v));
  for (let i = 10; i >= 1; i--) {
    const date = shiftDays(-i), wd = parseD(date).getDay(), k = 10 - i;
    const evening = [ids.nia];
    if ([1, 3, 5].includes(wd)) evening.push(ids.ret);
    if ([3, 6].includes(wd)) evening.push(ids.mask);
    await saveLog({
      date, isDemo: true, checkin: true,
      morningBottleIds: [ids.nia, ids.spf], eveningBottleIds: evening,
      skinMetrics: { moisture: clamp(3 + (k > 5 ? 1 : 0) + (k % 3 === 0 ? 1 : 0)), pores: clamp(3 + (k > 3 ? 1 : 0)), reactive: k === 2, note: '' },
      hairMetrics: { volume: clamp(3 + (k % 2)), smooth: [3, 6].includes(wd) ? 5 : 3, scalp: 4 },
      contextTags: k % 4 === 1 ? ['жара/влажность'] : k % 5 === 2 ? ['недосып'] : [],
    });
  }
  await setSetting('seeded', true);
}

// ---------- экран «Сегодня» ----------
function todayBottles(wd) {
  const res = { main: [], sos: [] };
  for (const b of D.bottles) {
    if (b.status !== 'active') continue;
    const p = prod(b.productId);
    if (!p || areaOf(p) !== S.area || p.status === 'rejected' || p.status === 'wishlist' || !p.timeOfDay.includes(S.period)) continue;
    if (p.frequency === 'sos') res.sos.push(b);
    else if (p.frequency === 'daily' || p.scheduleDays.includes(wd)) res.main.push(b);
  }
  const byCat = (a, b) => (CAT_ORDER[prod(a.productId).category] ?? 9) - (CAT_ORDER[prod(b.productId).category] ?? 9);
  res.main.sort(byCat); res.sos.sort(byCat);
  return res;
}

function conflicts(ids) {
  const acts = new Set(ids.flatMap(id => productOfBottle(id)?.actives || []));
  const out = CONFLICTS.filter(([a, b]) => a.some(x => acts.has(x)) && b.some(x => acts.has(x))).map(c => c[2]);
  const hasSpf = ids.some(id => productOfBottle(id)?.category === 'SPF');
  if (S.area === 'face' && S.period === 'morning' && !hasSpf && PHOTOSENSITIVE.some(x => acts.has(x))) out.push('В уходе есть активы, повышающие чувствительность к солнцу. Не забудь SPF.');
  return out;
}

const chips = p => `<span class="chips">${p.actives.map(a => `<i class="chip">${esc(a)}</i>`).join('')}${p.keepInFridge ? '<i class="chip cold">❄ в холодильнике</i>' : ''}</span>`;

function useRow(b, on) {
  const p = prod(b.productId), s = bottleStats(b);
  return `<button class="use ${on ? 'on' : ''}" data-act="toggle" data-id="${b.id}">
    <span class="check">${on ? ICON.check : ''}</span>
    <span class="use-main"><b>${esc(p.name)}</b><small>${esc(p.brand)} · ${esc(p.category)}</small>${p.actives.length || p.keepInFridge ? chips(p) : ''}</span>
    <span class="cpu">${money(s.cpu, b.currency)}<small>1 применение</small></span>
  </button>`;
}

const slider = (group, key, label, val) => `<label class="slider"><span>${label}<b data-out="${group}.${key}">${val}</b></span>
  <input type="range" min="1" max="5" step="1" value="${val}" data-chg="metric" data-group="${group}" data-key="${key}"></label>`;

const areaSwitch = () => `<div class="seg area">${Object.entries(AREAS).map(([v, t]) =>
  `<button data-act="area" data-v="${v}" class="${S.area === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;
const hasCheckin = (l, area) => !!(l[area + 'Checkin'] || l.checkin);

function viewToday() {
  const now = new Date(), wd = now.getDay();
  const log = getLog(today());
  const ids = log[S.period + 'BottleIds'].filter(id => { const p = productOfBottle(id); return p && areaOf(p) === S.area; });
  const { main, sos } = todayBottles(wd);
  const warn = conflicts(ids);
  const done = main.filter(b => ids.includes(b.id)).length;
  const s = log.skinMetrics, h = log.hairMetrics, face = S.area === 'face';
  return `
  ${areaSwitch()}
  <header class="top"><div><p class="sub">${now.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })} · ${WEEK_FULL[wd]}</p><h1>Сегодня</h1></div></header>
  <div class="seg">
    <button data-act="period" data-v="morning" class="${S.period === 'morning' ? 'on' : ''}">☀︎ Утро</button>
    <button data-act="period" data-v="evening" class="${S.period === 'evening' ? 'on' : ''}">☾ Вечер</button>
  </div>
  ${main.length ? `<div class="progress-line"><span>${done} из ${main.length}</span><div class="progress"><i style="width:${done / main.length * 100}%"></i></div></div>` : ''}
  ${warn.map(w => `<div class="alert"><span>⚠︎</span><span>${esc(w)}</span></div>`).join('')}
  ${warn.length ? '<p class="disclaimer">Общая информация, не является медицинским советом.</p>' : ''}
  ${main.map(b => useRow(b, ids.includes(b.id))).join('') || `<div class="empty">На ${S.period === 'morning' ? 'утро' : 'вечер'} по расписанию ничего нет.<br>Добавь средства на вкладке «Полка».</div>`}
  ${sos.length ? `<button class="collapse" data-act="sos"><span>SOS / по необходимости · ${sos.length}</span><span>${S.sosOpen ? '▴' : '▾'}</span></button>
    ${S.sosOpen ? sos.map(b => useRow(b, ids.includes(b.id))).join('') : ''}` : ''}

  <h3>Чек-ин: ${face ? 'кожа' : 'волосы'}</h3>
  <div class="card">
    <p class="muted small">1 — плохо, 5 — отлично</p>
    ${face ? `
    ${slider('skin', 'moisture', 'Увлажнённость', s.moisture)}
    ${slider('skin', 'pores', 'Поры / жирность', s.pores)}
    <div class="chips-row"><button class="chipbtn ${s.reactive ? 'on' : ''}" data-act="reactive">${s.reactive ? '✓ ' : ''}Воспаления / реактивность</button></div>` : `
    ${slider('hair', 'volume', 'Объём у корней', h.volume)}
    ${slider('hair', 'smooth', 'Гладкость, без пушения', h.smooth)}
    ${slider('hair', 'scalp', 'Кожа головы', h.scalp)}`}
    <b class="lbl">Контекст дня</b>
    <div class="chips-row">${CONTEXT_TAGS.map(t => `<button class="chipbtn ${log.contextTags.includes(t) ? 'on' : ''}" data-act="ctx" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <textarea class="note" rows="2" placeholder="Заметка" data-chg="note">${esc(face ? s.note : h.note)}</textarea>
    ${hasCheckin(log, S.area) ? '<p class="small ok" style="margin-top:8px">✓ Чек-ин сохранён</p>' : ''}
  </div>`;
}

// ---------- экран «Полка» ----------
const SHELF_FILTERS = [['all', 'Все'], ['testing', 'В тесте'], ['approved', 'Одобрено'], ['rejected', 'Отсеяно'], ['wishlist', 'Вишлист'], ['archive', 'Архив пустых']];

function matches(p) {
  if (areaOf(p) !== S.area) return false;
  const q = S.q.trim().toLowerCase();
  return !q || [p.name, p.brand, p.category, p.zone, ...p.actives].join(' ').toLowerCase().includes(q);
}
const thumb = src => src ? `<img class="thumb" src="${src}" alt="">` : `<span class="thumb">${ICON.bottle}</span>`;
const stat = (label, val, hl) => `<div class="stat ${hl ? 'hl' : ''}"><small>${label}</small><b>${val}</b></div>`;

function verdictBox(p) {
  if (!p.verdictNote && !p.rejectionTags.length) return '';
  return `<div class="verdict">${p.rejectionTags.length && p.status === 'rejected' ? `<span class="chips" style="margin:0 0 4px">${p.rejectionTags.map(t => `<i class="chip neg">${esc(t)}</i>`).join('')}</span>` : ''}${p.verdictNote ? esc(p.verdictNote) : ''}</div>`;
}

function cardHead(p, src, pillCls, pillText) {
  return `<div class="pcard-head">${thumb(src)}<div class="grow">
    <div class="title-row"><b>${esc(p.name)}</b><span class="pill ${pillCls}">${pillText}</span></div>
    <small class="muted">${esc(p.brand)}${p.brand ? ' · ' : ''}${esc(p.category)} · ${esc(p.zone)}</small>
    ${p.actives.length || p.keepInFridge ? chips(p) : ''}</div></div>`;
}

function bottleCard(b) {
  const p = prod(b.productId), s = bottleStats(b), base = D.settings.baseCurrency, active = b.status === 'active';
  const rows = [
    stat('Цена · объём', `${money(b.price, b.currency)} · ${b.volume} ${UNIT[b.unit]}`),
    stat('Применений', b.usesCount),
    stat('Цена 1 применения', s.cpu != null ? money(s.cpu, b.currency) + (b.currency !== base ? ` <span class="muted small">≈ ${money(s.cpuBase, base)}</span>` : '') : '—', true),
  ];
  if (active) {
    rows.push(stat('В использовании', s.days != null ? `${s.days} дн.` : '—'));
    if (s.paoLeft != null) rows.push(stat(`Срок после вскрытия (${b.paoMonths}M)`, s.paoLeft < 0 ? `<span class="bad">истёк ${fmtDate(s.expires)}</span>` : `<span class="${s.paoLeft < 30 ? 'warn' : ''}">ещё ${s.paoLeft} дн.</span>`));
  } else {
    rows.push(stat('Расход за 1 раз', s.perUse != null ? `${fmtNum(s.perUse)} ${UNIT[b.unit]}` : '—'));
    rows.push(stat(b.status === 'empty' ? 'Объёма хватило на' : 'Использовалось', s.days != null ? `${s.days} дн.` : '—'));
    rows.push(stat('Завершён', fmtDate(b.closedDate)));
  }
  let test = '';
  if (active && p.status === 'testing' && s.days != null) {
    const pct = Math.min(100, s.days / p.testDurationDays * 100);
    test = `<div class="test">Тест: день ${s.days} из ${p.testDurationDays}${s.days >= p.testDurationDays ? ' — пора вынести вердикт' : ''}<div class="progress"><i style="width:${pct}%"></i></div></div>`;
  }
  return `<article class="card">
    ${cardHead(p, b.photoBase64, active ? p.status : 'archive', active ? PSTATUS[p.status] : BSTATUS[b.status])}
    ${test}
    <div class="stats">${rows.join('')}</div>
    ${verdictBox(p)}
    <div class="actions">
      ${active ? `${p.status === 'testing' ? `<button class="btn sm primary" data-act="verdict" data-id="${p.id}">Вынести вердикт</button>` : ''}
        <button class="btn sm" data-act="empty" data-id="${b.id}">Закончился</button>
        <button class="btn sm" data-act="declutter" data-id="${b.id}">Выбросить / отдать</button>`
      : p.status !== 'rejected' ? `<button class="btn sm" data-act="rebuy" data-id="${p.id}">Купить ещё</button>` : ''}
      <button class="btn sm ghost danger" data-act="delBottle" data-id="${b.id}">Удалить</button>
    </div>
  </article>`;
}

function productCard(p) {
  const last = D.bottles.filter(b => b.productId === p.id).sort((a, b) => (b.closedDate || '').localeCompare(a.closedDate || ''))[0];
  return `<article class="card">
    ${cardHead(p, last?.photoBase64, p.status, PSTATUS[p.status])}
    <p class="muted small" style="margin-top:10px">${last ? `Последний флакон: ${BSTATUS[last.status].toLowerCase()}${last.closedDate ? ', ' + fmtDate(last.closedDate) : ''}` : 'Флакона пока нет'}</p>
    ${verdictBox(p)}
    <div class="actions">
      ${p.status !== 'rejected' ? `<button class="btn sm primary" data-act="rebuy" data-id="${p.id}">${last ? 'Купить ещё' : 'Добавить флакон'}</button>` : ''}
      ${p.status === 'testing' ? `<button class="btn sm" data-act="verdict" data-id="${p.id}">Вынести вердикт</button>` : ''}
      <button class="btn sm ghost danger" data-act="delProduct" data-id="${p.id}">Удалить средство</button>
    </div>
  </article>`;
}

function shelfList() {
  let html = '';
  if (S.shelfFilter === 'archive') {
    html = D.bottles.filter(b => b.status !== 'active' && prod(b.productId) && matches(prod(b.productId)))
      .sort((a, b) => (b.closedDate || '').localeCompare(a.closedDate || '')).map(bottleCard).join('');
  } else {
    const ps = D.products.filter(p => (S.shelfFilter === 'all' || p.status === S.shelfFilter) && matches(p))
      .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.name.localeCompare(b.name));
    for (const p of ps) {
      const act = D.bottles.filter(b => b.productId === p.id && b.status === 'active');
      html += act.length ? act.map(bottleCard).join('') : productCard(p);
    }
  }
  return html || `<p class="empty">${S.q ? 'Ничего не найдено' : 'Пусто. Нажми «+ Добавить».'}</p>`;
}

function viewShelf() {
  const active = areaBottles().filter(b => b.status === 'active');
  const value = active.reduce((s, b) => s + toBase(b.price, b.currency), 0);
  return `
  ${areaSwitch()}
  <header class="top"><div><h1>Полка</h1><p class="sub">${active.length} в использовании · на ${money(value, D.settings.baseCurrency)}</p></div></header>
  <input class="search" type="search" placeholder="Поиск по названию, бренду, активу" value="${esc(S.q)}" data-inp="search">
  <div class="seg scroll">${SHELF_FILTERS.map(([v, t]) => `<button data-act="filter" data-v="${v}" class="${S.shelfFilter === v ? 'on' : ''}">${t}</button>`).join('')}</div>
  <div id="shelfList">${shelfList()}</div>
  <button class="btn primary fab" data-act="add">+ Добавить</button>`;
}

// ---------- модальные окна ----------
const cb = (name, value, label, checked, type = 'checkbox') =>
  `<label><input type="${type}" name="${name}" value="${esc(value)}" ${checked ? 'checked' : ''}><span>${esc(label)}</span></label>`;
const options = (list, sel) => list.map(([v, t]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(t)}</option>`).join('');
const pairs = arr => arr.map(x => [x, x]);
const sheetHead = title => `<div class="sheet-head"><h2>${title}</h2><button type="button" class="btn sm ghost" data-act="close">Закрыть</button></div>`;

function viewAdd() {
  const m = S.modal, ex = m.mode === 'existing', base = D.settings.baseCurrency;
  const productFields = `
    <label class="f">Название *<input name="name" required placeholder="Например, Niacinamide 10%"></label>
    <label class="f">Бренд<input name="brand" placeholder="The Ordinary"></label>
    <div class="row2">
      <label class="f">Категория<select name="category">${options(pairs(AREA_CATS[S.area]), AREA_DEFAULT_CAT[S.area])}</select></label>
      <label class="f">Зона<select name="zone">${options(pairs(AREA_ZONES[S.area]), AREA_ZONES[S.area][0])}</select></label>
    </div>
    <fieldset><legend>Ключевые активы</legend><div class="cbchips">${ACTIVES.map(a => cb('actives', a, a)).join('')}</div></fieldset>
    <label class="f">Другие активы (через запятую)<input name="activesExtra" placeholder="Азелаиновая кислота, Центелла"></label>
    <label class="f">Как часто<select name="frequency">${options(Object.entries(FREQ), 'daily')}</select></label>
    <fieldset><legend>Дни недели (если «по дням недели»)</legend><div class="cbchips">${WEEK.map(([v, t]) => cb('days', v, t)).join('')}</div></fieldset>
    <fieldset><legend>Время</legend><div class="cbchips">${cb('tod', 'morning', '☀︎ Утро', true)}${cb('tod', 'evening', '☾ Вечер', true)}</div></fieldset>
    <div class="row2">
      <label class="f">Статус<select name="status">${options([['testing', 'В тесте'], ['approved', 'Одобрено (проверено)']], 'testing')}</select></label>
      <label class="f">Длительность теста, дн.<input name="testDays" type="number" inputmode="numeric" min="1" value="28"></label>
    </div>
    <label class="check-line"><input type="checkbox" name="fridge"> Хранить в холодильнике</label>
    <label class="check-line"><input type="checkbox" name="noBottle"> Пока без флакона — в вишлист</label>`;
  const own = D.products.filter(p => areaOf(p) === S.area && p.status !== 'rejected');
  return `${sheetHead(`Новый флакон · ${AREAS[S.area].toLowerCase()}`)}
  ${own.length ? `<div class="seg">
    <button type="button" data-act="addMode" data-v="new" class="${!ex ? 'on' : ''}">Новое средство</button>
    <button type="button" data-act="addMode" data-v="existing" class="${ex ? 'on' : ''}">Повторная покупка</button></div>` : ''}
  <form data-form="add" class="form">
    ${ex ? `<label class="f">Средство из базы<select name="productId">${options(own.sort((a, b) => a.name.localeCompare(b.name)).map(p => [p.id, `${p.brand ? p.brand + ' — ' : ''}${p.name}`]), m.productId)}</select></label>
      <p class="muted small" style="margin-bottom:12px">История эффективности средства сохранится, создаётся только новый флакон.</p>` : productFields}
    <div class="section">
      <div class="row2">
        <label class="f">Цена<input name="price" type="number" inputmode="decimal" step="0.01" min="0" placeholder="0"></label>
        <label class="f">Валюта<select name="currency">${options(Object.keys(CUR).map(c => [c, `${c} ${CUR[c]}`]), base)}</select></label>
      </div>
      <div class="row2">
        <label class="f">Объём<input name="volume" type="number" inputmode="decimal" step="0.1" min="0" placeholder="30"></label>
        <label class="f">Ед.<select name="unit">${options([['ml', 'мл'], ['g', 'г']], 'ml')}</select></label>
      </div>
      <div class="row2">
        <label class="f">Дата вскрытия<input name="openedDate" type="date" value="${today()}"></label>
        <label class="f">Срок после вскрытия<select name="pao">${options([['3', '3M'], ['6', '6M'], ['9', '9M'], ['12', '12M'], ['18', '18M'], ['24', '24M'], ['', 'не указан']], '12')}</select></label>
      </div>
      <label class="f">Фото флакона (необязательно)<input name="photo" type="file" accept="image/*"></label>
    </div>
    <button class="btn primary block" type="submit">Сохранить</button>
  </form>`;
}

function viewVerdict() {
  const p = prod(S.modal.productId);
  return `${sheetHead('Вердикт')}
  <p class="muted" style="margin-bottom:14px">${esc(p.brand)}${p.brand ? ' — ' : ''}${esc(p.name)}</p>
  <form data-form="verdict" class="form">
    <div class="cbchips">${cb('status', 'approved', '✓ Одобрено — в базу', true, 'radio')}${cb('status', 'rejected', '✕ Отсеять', false, 'radio')}</div>
    <fieldset><legend>Причины отсева</legend><div class="cbchips">${REJECT_TAGS.map(t => cb('tags', t, t, p.rejectionTags.includes(t))).join('')}</div></fieldset>
    <label class="f">Заметка<textarea name="note" rows="3" placeholder="Что заметила за время теста">${esc(p.verdictNote)}</textarea></label>
    <button class="btn primary block" type="submit">Сохранить вердикт</button>
  </form>`;
}

function viewPhotoAdd() {
  return `${sheetHead(`Новое фото · ${AREAS[S.area].toLowerCase()}`)}
  <form data-form="photo" class="form">
    <label class="f">Фото *<input type="file" name="file" accept="image/*" required></label>
    <label class="f">Дата<input type="date" name="date" value="${today()}" required></label>
    <label class="f">Заметка<input name="note" placeholder="Например: 4 недели ретинола"></label>
    <p class="muted small" style="margin-bottom:12px">Фото сжимается до 1080 px и хранится только на этом устройстве. Для честного сравнения снимай в одном месте, при том же свете и ракурсе.</p>
    <button class="btn primary block" type="submit">Сохранить</button>
  </form>`;
}

function viewModal() {
  const m = S.modal;
  const body = m.type === 'add' ? viewAdd() : m.type === 'verdict' ? viewVerdict() : viewPhotoAdd();
  return `<div class="backdrop" data-act="close"><div class="sheet" data-act="noop" role="dialog" aria-modal="true">${body}</div></div>`;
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

const photosOf = z => D.photos.filter(p => p.zone === z).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);

function productsInPeriod(from, to) {
  const count = {};
  for (const l of Object.values(D.logs)) {
    if (l.date < from || l.date > to) continue;
    const ps = new Set([...(l.morningBottleIds || []), ...(l.eveningBottleIds || [])].map(id => productOfBottle(id)).filter(p => p && areaOf(p) === S.area));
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
    <div class="row2">
      <label class="f">До<select data-chg="cmpA">${opt(A.id)}</select></label>
      <label class="f">После<select data-chg="cmpB">${opt(B.id)}</select></label>
    </div>
    <div class="split">
      <img src="${B.imageWebpBase64}" alt="После">
      <img class="before" src="${A.imageWebpBase64}" alt="До">
      <div class="divider"></div>
      <span class="lbl l">До · ${fmtDate(A.date)}</span><span class="lbl r">После · ${fmtDate(B.date)}</span>
      <input type="range" min="0" max="100" value="50" data-inp="split" aria-label="Шторка до / после">
    </div>
    <p class="muted small" style="margin-top:8px">${daysBetween(from, to)} дн. между снимками · двигай шторку пальцем</p>
    <h3>Что применялось в этот период</h3>
    ${used.length ? used.map(u => `<div class="rank"><span>${esc(u.p.name)} <span class="muted small">${esc(u.p.brand)}</span></span><span class="muted">${u.n} дн.</span></div>`).join('')
      : '<p class="muted small">В эти даты нет отметок в чек-листе.</p>'}
  </div>`;
}

function viewPhotos() {
  const list = photosOf(S.area);
  return `
  ${areaSwitch()}
  <header class="top"><div><h1>Фото-лог</h1><p class="sub">${list.length} фото</p></div><button class="btn sm primary" data-act="addPhoto">+ Фото</button></header>
  <h3>Сравнить до / после</h3>
  ${list.length >= 2 ? compareBlock(list) : '<div class="card muted small">Добавь минимум 2 фото, чтобы сравнить «до / после».</div>'}
  <h3>Все фото</h3>
  ${list.length ? `<div class="grid">${[...list].reverse().map(p => `<figure class="ph"><img src="${p.imageWebpBase64}" alt="" loading="lazy"><span>${fmtDate(p.date)}</span><button data-act="delPhoto" data-id="${p.id}" aria-label="Удалить фото">✕</button></figure>`).join('')}</div>`
    : '<p class="empty">Пока нет фото</p>'}`;
}

// ---------- аналитика ----------
function areaScore(l, area) {
  if (!hasCheckin(l, area)) return null;
  if (area === 'face') {
    const s = l.skinMetrics; if (!s) return null;
    return Math.max(1, (s.moisture + s.pores) / 2 - (s.reactive ? 1 : 0));
  }
  const h = l.hairMetrics; if (!h) return null;
  return (h.volume + h.smooth + h.scalp) / 3;
}

const areaBottles = () => D.bottles.filter(b => { const p = prod(b.productId); return p && areaOf(p) === S.area; });

function activeRatings() {
  const acc = {};
  for (const l of Object.values(D.logs)) {
    const sc = areaScore(l, S.area); if (sc == null) continue;
    const acts = new Set([...(l.morningBottleIds || []), ...(l.eveningBottleIds || [])]
      .map(productOfBottle).filter(p => p && areaOf(p) === S.area).flatMap(p => p.actives));
    for (const a of acts) { acc[a] ??= { sum: 0, n: 0 }; acc[a].sum += sc; acc[a].n++; }
  }
  return Object.entries(acc).map(([a, v]) => ({ a, avg: v.sum / v.n, n: v.n })).sort((x, y) => y.avg - x.avg);
}

function antiRating() {
  const c = {};
  for (const p of D.products) if (p.status === 'rejected' && areaOf(p) === S.area) for (const a of p.actives) c[a] = (c[a] || 0) + 1;
  return Object.entries(c).sort((a, b) => b[1] - a[1]);
}

function viewStats() {
  const base = D.settings.baseCurrency, r = D.settings.rates;
  const active = areaBottles().filter(b => b.status === 'active');
  const shelfValue = active.reduce((s, b) => s + toBase(b.price, b.currency), 0);
  let dayCost = 0;
  for (const b of active) {
    const p = prod(b.productId), s = bottleStats(b);
    if (!p || ['rejected', 'wishlist'].includes(p.status) || p.frequency === 'sos' || s.cpuBase == null) continue;
    const perWeek = p.frequency === 'daily' ? 7 : p.scheduleDays.length;
    dayCost += s.cpuBase * perWeek / 7 * Math.max(1, p.timeOfDay.length);
  }
  const rejected = new Set(D.products.filter(p => p.status === 'rejected').map(p => p.id));
  const lost = areaBottles().filter(b => b.status === 'decluttered' || rejected.has(b.productId)).reduce((s, b) => s + toBase(b.price, b.currency), 0);

  const days = [...Array(14)].map((_, i) => shiftDays(i - 13));
  const bars = days.map(d => {
    const sc = D.logs[d] ? areaScore(D.logs[d], S.area) : null;
    return `<div title="${fmtDate(d)}${sc ? ': ' + fmtNum(sc, 1) : ''}"><i class="${sc ? 'has' : ''}" style="height:${sc ? sc / 5 * 100 : 3}%"></i><small>${parseD(d).getDate()}</small></div>`;
  }).join('');
  const top = activeRatings(), anti = antiRating();
  const hasDemo = D.products.some(p => p.isDemo) || Object.values(D.logs).some(l => l.isDemo);

  return `
  ${areaSwitch()}
  <header class="top"><div><h1>Аналитика</h1><p class="sub">${S.area === 'face' ? 'кожа лица' : 'волосы и кожа головы'}</p></div></header>
  <div class="seg">${Object.keys(CUR).map(c => `<button data-act="base" data-v="${c}" class="${base === c ? 'on' : ''}">${CUR[c]} ${c}</button>`).join('')}</div>

  <div class="kpis">
    <div class="card kpi"><small>Активная полка</small><b>${money(shelfValue, base)}</b><p>${active.length} флаконов в использовании</p></div>
    <div class="card kpi"><small>1 день ухода</small><b>${money(dayCost, base)}</b><p>ежедневные + по дням недели, в среднем</p></div>
    <div class="card kpi wide"><small>Замороженный / потерянный бюджет</small><b>${money(lost, base)}</b><p>флаконы отсеянных средств и выброшенные раньше времени</p></div>
  </div>

  <h3>Состояние за 14 дней</h3>
  <div class="card"><p class="muted small">Средний балл ${S.area === 'face' ? 'кожи' : 'волос'} по чек-инам (1–5)</p><div class="bars">${bars}</div></div>

  <h3>Топ рабочих активов</h3>
  <div class="card">${top.length ? top.slice(0, 6).map(t => `<div class="rank"><span>${esc(t.a)}</span><span><b>${fmtNum(t.avg, 1)}</b> <span class="muted small">· ${t.n} дн.</span></span></div>`).join('') : '<p class="muted small">Появится после нескольких чек-инов.</p>'}</div>

  <h3>Антирейтинг активов</h3>
  <div class="card">${anti.length ? anti.map(([a, n]) => `<div class="rank"><span>${esc(a)}</span><span class="bad">${n} ${n === 1 ? 'средство' : n < 5 ? 'средства' : 'средств'} отсеяно</span></div>`).join('') : '<p class="muted small">Пока нет отсеянных средств.</p>'}</div>

  <h3>Курсы валют</h3>
  <div class="card">
    <div class="rate">1 $ = <input type="number" inputmode="decimal" step="0.01" min="0.01" value="${r.THB}" data-chg="rate" data-cur="THB"> ฿</div>
    <div class="rate">1 $ = <input type="number" inputmode="decimal" step="0.01" min="0.01" value="${r.RUB}" data-chg="rate" data-cur="RUB"> ₽</div>
    <p class="muted small">Курс задаётся вручную, приложение работает без интернета.</p>
  </div>

  <h3>Бэкап</h3>
  <div class="card">
    <div class="actions" style="margin-top:0">
      <button class="btn primary" data-act="export">Экспортировать базу (JSON)</button>
      <button class="btn" data-act="import">Импортировать базу</button>
    </div>
    <p class="muted small" style="margin-top:10px">Данные хранятся только на этом устройстве. Раз в неделю сохраняй файл бэкапа на Google Диск или в «Файлы».</p>
  </div>

  ${hasDemo ? `<h3>Демо</h3><div class="card"><p class="muted small" style="margin-bottom:10px">Сейчас в приложении примеры, чтобы было видно, как работают расчёты.</p><button class="btn danger" data-act="clearDemo">Очистить демо-данные</button></div>` : ''}

  <p class="disclaimer" style="margin-top:20px">Предупреждения о сочетаниях активов — общая информация, не медицинский совет.</p>`;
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
  render();
  toast(status === 'empty' ? 'Флакон в архиве пустых банок' : 'Отмечено: выброшен / отдан');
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
  sos: () => { S.sosOpen = !S.sosOpen; render(); },
  reactive: async () => { await updateLog(l => { l.skinMetrics.reactive = !l.skinMetrics.reactive; }); render(); },
  ctx: async el => {
    const t = el.dataset.v;
    await updateLog(l => { const i = l.contextTags.indexOf(t); i >= 0 ? l.contextTags.splice(i, 1) : l.contextTags.push(t); });
    render();
  },
  filter: el => { S.shelfFilter = el.dataset.v; render(); },
  add: () => openModal({ type: 'add', mode: 'new' }),
  addMode: el => { S.modal.mode = el.dataset.v; render(); },
  rebuy: (el, id) => openModal({ type: 'add', mode: 'existing', productId: id }),
  verdict: (el, id) => openModal({ type: 'verdict', productId: id }),
  close: () => { S.modal = null; render(); },
  empty: (el, id) => closeBottle(id, 'empty'),
  declutter: (el, id) => closeBottle(id, 'decluttered'),
  delBottle: async (el, id) => {
    if (!confirm('Удалить этот флакон? Само средство и его история останутся.')) return;
    await db.del('bottles', id); D.bottles = D.bottles.filter(b => b.id !== id); render();
  },
  delProduct: async (el, id) => {
    if (!confirm('Удалить средство и все его флаконы?')) return;
    const bs = D.bottles.filter(b => b.productId === id);
    await Promise.all([db.del('products', id), ...bs.map(b => db.del('bottles', b.id))]);
    D.products = D.products.filter(p => p.id !== id); D.bottles = D.bottles.filter(b => b.productId !== id); render();
  },
  area: el => {
    S.area = el.dataset.v; S.cmp = { a: null, b: null }; S.sosOpen = false;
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
    if (!confirm('Удалить демо-средства и демо-записи? Твои данные останутся.')) return;
    const ps = D.products.filter(x => x.isDemo), bs = D.bottles.filter(x => x.isDemo), ls = Object.values(D.logs).filter(x => x.isDemo);
    await Promise.all([...ps.map(x => db.del('products', x.id)), ...bs.map(x => db.del('bottles', x.id)), ...ls.map(x => db.del('dailyLogs', x.date))]);
    await load(); render(); toast('Демо-данные удалены');
  },
};

const FORMS = {
  async add(form) {
    const f = new FormData(form);
    let p;
    if (S.modal.mode === 'existing') {
      p = prod(Number(f.get('productId')));
    } else {
      const extra = String(f.get('activesExtra') || '').split(',').map(s => s.trim()).filter(Boolean);
      const tod = f.getAll('tod');
      p = {
        ...PDEF,
        name: String(f.get('name')).trim(), brand: String(f.get('brand') || '').trim(),
        category: f.get('category'), zone: f.get('zone'),
        actives: [...new Set([...f.getAll('actives'), ...extra])],
        frequency: f.get('frequency'), scheduleDays: f.getAll('days').map(Number),
        timeOfDay: tod.length ? tod : ['morning', 'evening'],
        status: f.has('noBottle') ? 'wishlist' : f.get('status'),
        testDurationDays: Number(f.get('testDays')) || 28,
        keepInFridge: f.has('fridge'), createdAt: today(),
      };
      if (p.frequency === 'cycle' && !p.scheduleDays.length) throw new Error('Выбери дни недели для расписания');
      await save('products', D.products, p);
      if (f.has('noBottle')) { S.modal = null; S.tab = 'shelf'; render(); toast('Добавлено в вишлист'); return; }
    }
    const file = f.get('photo');
    await save('bottles', D.bottles, {
      productId: p.id, price: Number(f.get('price')) || 0, currency: f.get('currency'),
      volume: Number(f.get('volume')) || 0, unit: f.get('unit'),
      openedDate: f.get('openedDate') || today(), paoMonths: Number(f.get('pao')) || null,
      usesCount: 0, status: 'active', closedDate: null,
      photoBase64: file && file.size ? await compress(file, 600, 0.75) : null,
    });
    if (p.status === 'wishlist') { p.status = 'testing'; await save('products', D.products, p); }
    S.modal = null; S.tab = 'shelf'; render(); toast('Флакон добавлен');
  },
  async verdict(form) {
    const f = new FormData(form), p = prod(S.modal.productId);
    p.status = f.get('status');
    p.rejectionTags = p.status === 'rejected' ? f.getAll('tags') : [];
    p.verdictNote = String(f.get('note') || '').trim();
    p.verdictDate = today();
    await save('products', D.products, p);
    S.modal = null; render(); toast(p.status === 'approved' ? 'Средство в базе' : 'Средство отсеяно');
  },
  async photo(form) {
    const f = new FormData(form), file = f.get('file');
    if (!file || !file.size) throw new Error('Выбери фото');
    toast('Сжимаю фото…');
    await save('photoLogs', D.photos, {
      date: f.get('date') || today(), zone: S.area,
      imageWebpBase64: await compress(file, 1080, 0.8), note: String(f.get('note') || '').trim(),
    });
    S.modal = null; S.cmp = { a: null, b: null }; render(); toast('Фото сохранено');
  },
};

// ---------- бэкап ----------
async function exportJson() {
  const data = {
    app: 'skinlog', version: 1, exportedAt: new Date().toISOString(),
    products: D.products, bottles: D.bottles, dailyLogs: Object.values(D.logs), photoLogs: D.photos,
    settings: Object.entries(D.settings).map(([key, value]) => ({ key, value })),
  };
  const name = `skinlog-backup-${today()}.json`;
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Бэкап SkinLog' }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

async function importJson(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { throw new Error('Файл не похож на бэкап SkinLog'); }
  if (data.app !== 'skinlog') throw new Error('Файл не похож на бэкап SkinLog');
  if (!confirm(`Заменить все текущие данные бэкапом от ${new Date(data.exportedAt).toLocaleDateString('ru-RU')}?`)) return;
  const map = { products: data.products, bottles: data.bottles, dailyLogs: data.dailyLogs, photoLogs: data.photoLogs, settings: data.settings };
  for (const s of STORES) { await db.clear(s); await db.bulkPut(s, map[s] || []); }
  await load(); render(); toast('База импортирована');
}

// ---------- рендер и события ----------
function render() {
  $('#main').innerHTML = { today: viewToday, shelf: viewShelf, photos: viewPhotos, stats: viewStats }[S.tab]();
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === S.tab));
  $('#modal').innerHTML = S.modal ? viewModal() : '';
  document.body.classList.toggle('noscroll', !!S.modal);
}

const fail = e => { console.error(e); toast(e.message || 'Что-то пошло не так'); };

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  // клик по фону закрывает окно, клик внутри окна — нет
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
  if (el.dataset.inp === 'search') { S.q = el.value; $('#shelfList').innerHTML = shelfList(); }
  if (el.dataset.inp === 'split') el.closest('.split').style.setProperty('--pos', el.value + '%');
  if (el.dataset.chg === 'metric') { const o = document.querySelector(`[data-out="${el.dataset.group}.${el.dataset.key}"]`); if (o) o.textContent = el.value; }
});

document.addEventListener('change', e => {
  const el = e.target, k = el.dataset.chg;
  const job = (async () => {
    if (el.id === 'importFile') { const f = el.files[0]; el.value = ''; if (f) await importJson(f); return; }
    if (k === 'metric') { await updateLog(l => { l[el.dataset.group === 'skin' ? 'skinMetrics' : 'hairMetrics'][el.dataset.key] = Number(el.value); }); toast('Чек-ин сохранён'); }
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
