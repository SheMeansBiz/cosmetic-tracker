import { db, STORES } from './db.js';
import { T, tr, trProfile, fromEn, isEn, getLang, setLang, deviceLang } from './i18n.js?v=14';

// ---------- справочники ----------
const AREAS = { face: 'Лицо', hair: 'Волосы' };
const AREA_CATS = {
  face: ['Очищение', 'Гаджеты', 'Пилинги', 'Тонер / эссенция', 'Актив / сыворотка', 'Маски', 'Глаза', 'Увлажнение', 'SPF', 'Точечные', 'Губы'],
  hair: ['Шампунь', 'Кондиционер', 'Маска', 'Кожа головы', 'Несмываемое', 'Термозащита', 'Укладка', 'Сухой шампунь', 'Гаджеты'],
};
// Волосы делятся на уход и укладку (вместо утра/вечера)
const STYLE_CATS = ['Термозащита', 'Укладка', 'Сухой шампунь', 'Гаджеты'];
const hairSection = p => STYLE_CATS.includes(p.category) ? 'style' : 'care';
const HAIR_SECTIONS = { care: '🧴 Уход', style: '💨 Укладка' };
const hairSecName = k => k === 'care' ? T('🧴 Уход', '🧴 Care') : T('💨 Укладка', '💨 Styling');
// Порядок нанесения: гаджеты для лица идут сразу после очищения.
// Слова для быстрого ввода одной строкой: по ним угадываем категорию.
const CAT_WORDS = {
  face: [['Очищение', /очищ|умыв|пенк|гель для ум|cleans|foam|wash|гидрофил|бальзам для сн|micellar|мицел|cleansing (oil|balm)/i], ['SPF', /spf|солнц|sun/i],
    ['Пилинги', /пилинг|peel|эксфол|скраб|exfol|scrub/i], ['Тонер / эссенция', /тонер|тоник|toner|tonic|эссенц|essence|mist/i],
    ['Актив / сыворотка', /сыворот|serum|ампул|ampoule|ретин|retin|ниацин|niacin|витамин c|vitamin c|booster|treatment/i],
    ['Маски', /маск|mask/i], ['Глаза', /глаз|eye/i], ['Губы', /губ|lip/i], ['Точечные', /точеч|spot|патч|patch|pimple|blemish/i],
    ['Увлажнение', /крем|cream|увлаж|moist|эмульс|lotion|гель|gel|emulsion/i], ['Гаджеты', /foreo|led|массаж|роллер|гуаша|прибор|device|gua sha|roller|massager/i]],
  hair: [['Сухой шампунь', /сух\S* шампун|dry shampoo/i], ['Шампунь', /шампун|shampoo/i], ['Кондиционер', /кондиц|бальзам|conditioner/i], ['Маска', /маск|mask/i],
    ['Термозащита', /термо|heat/i], ['Укладка', /уклад|лак|мусс|воск|паст|спрей для объ|styling|mousse|wax|hairspray|gel|cream|pomade/i],
    ['Кожа головы', /кожи головы|scalp|лосьон для кож|пилинг для кож/i], ['Несмываемое', /несмыв|масло|oil|сыворот|serum|leave/i],
    ['Гаджеты', /фен|утюж|плойк|dyson|расчёс|щётк|dryer|straightener|curler|brush|comb|iron/i]],
};
const BRANDS = ['The Ordinary', 'COSRX', 'Beauty of Joseon', 'La Roche-Posay', 'CeraVe', 'Bioderma', 'Avène', 'Vichy', 'Klairs', 'Some By Mi',
  'Anua', 'Round Lab', 'Isntree', 'Skin1004', 'Torriden', 'Purito', 'Dr. Jart+', 'Laneige', 'Innisfree', 'Missha', 'Etude', 'Paula\'s Choice',
  'The Inkey List', 'Drunk Elephant', 'Clinique', 'Kiehl\'s', 'Estée Lauder', 'Lancôme', 'Shiseido', 'Sulwhasoo', 'Glow Recipe', 'Medik8',
  'Olaplex', 'Kérastase', 'L\'Oréal', 'Moroccanoil', 'Davines', 'Redken', 'Estel', 'Matrix', 'Aveda', 'Garnier', 'Nivea', 'Cetaphil', 'Eucerin',
  'Mizon', 'Holika Holika', 'Pyunkang Yul', 'Mixsoon', 'Haruharu', 'Axis-Y', 'FOREO', 'Dyson', 'Neutrogena', 'Smith\'s', 'Snail White', 'Mistine',
  // уход: Корея / Япония
  'Abib', 'Aestura', 'Banila Co', 'Benton', 'Beplain', 'Biodance', 'By Wishtrend', 'Celimax', 'Dr. Ceuracle', 'Dr.G', 'Elizavecca', 'Goodal',
  'Heimish', 'I\'m From', 'Illiyoon', 'iUNIK', 'Jumiso', 'Ma:nyo', 'Medicube', 'Numbuzin', 'Nacific', 'Neogen', 'One Thing', 'Rovectin',
  'Skinfood', 'Sioris', 'SNP', 'Tirtir', 'Tocobo', 'VT Cosmetics', 'Wellage', 'Hada Labo', 'Biore', 'Anessa', 'Senka', 'Curél', 'Melano CC',
  'Kose', 'DHC', 'Tatcha', 'SK-II', 'Shu Uemura', 'Kanebo', 'Muji',
  // уход: Европа / США
  'Avène', 'Uriage', 'A-Derma', 'Ducray', 'Klorane', 'SVR', 'Noreva', 'Filorga', 'Caudalie', 'Nuxe', 'Embryolisse', 'Esthederm', 'Sisley',
  'Clarins', 'Dior', 'Chanel', 'Guerlain', 'La Mer', 'Erborian', 'Bioré', 'First Aid Beauty', 'Glossier', 'Tatcha', 'Sunday Riley',
  'Summer Fridays', 'Supergoop!', 'Dermalogica', 'Murad', 'SkinCeuticals', 'Obagi', 'Zo Skin Health', 'Peter Thomas Roth', 'Origins',
  'Mario Badescu', 'Fresh', 'Youth To The People', 'Krave Beauty', 'Byoma', 'Naturium', 'Good Molecules', 'Versed', 'Bubble', 'The Body Shop',
  'Bioderma', 'Aveeno', 'Vanicream', 'Weleda', 'Dr. Hauschka', 'Payot', 'Darphin', 'Ren', 'Pixi', 'Elemis', 'Medik8', 'Allies of Skin',
  'Typology', 'Revolution Skincare', 'Garnier', 'Mixa', 'Biotherm',
  // Россия / СНГ
  'Natura Siberica', 'Librederm', 'Art&Fact', 'Geltek', 'Teana', 'Levrana', 'Mi&Ko', 'Organic Shop', 'Чистая линия', 'Чёрный жемчуг',
  'Бархатные ручки', 'Planeta Organica', 'Botavikos', 'Kosmoteros', 'Holy Land', 'Christina', 'Janssen', 'Medical Collagene 3D', 'Icon Skin',
  'Likato', 'Mixit', 'Belita', 'Витэкс', 'Ollin', 'Concept', 'Kapous',
  // волосы
  'Wella', 'Schwarzkopf', 'Pantene', 'Head & Shoulders', 'Elseve', 'Tresemmé', 'Dove', 'Garnier Fructis', 'Joico', 'Paul Mitchell',
  'Kevin Murphy', 'Oribe', 'Bumble and bumble', 'K18', 'Living Proof', 'Ouai', 'Briogeo', 'Amika', 'Philip Kingsley', 'Christophe Robin',
  'Alterna', 'Pureology', 'L\'Oréal Professionnel', 'Lebel', 'Milbon', 'Shiseido Professional', 'Tsubaki', 'Ichikami', 'Lador', 'Masil',
  'Mise en Scène', 'Ryo', 'Daeng Gi Meo Ri', 'GHD', 'Babyliss', 'Tangle Teezer', 'Mason Pearson', 'Nioxin', 'Vichy Dercos', 'Alerana',
  'Selencin', 'Nizoral', 'Sebozol', 'Batiste', 'Got2b', 'Taft', 'Syoss', 'Gliss',
  // гаджеты
  'NuFace', 'CurrentBody', 'Omnilux', 'Ziip', 'Dermaflash', 'Gezatone', 'Xiaomi', 'Philips', 'Panasonic'];
const AREA_DEFAULT_CAT = { face: 'Актив / сыворотка', hair: 'Маска' };
const AREA_ACTIVES = {
  face: ['Ретинол', 'Ниацинамид', 'BHA', 'AHA', 'Витамин С', 'Пептиды', 'Керамиды', 'Гиалуроновая', 'Азелаиновая', 'Бензоил пероксид'],
  hair: ['Кератин', 'Протеины', 'Масла', 'Кофеин', 'Пептиды', 'Салициловая', 'Кетоконазол'],
};
const ACTIVES_MORE = {
  face: ['Центелла', 'Скволан', 'Пантенол', 'Аллантоин', 'Мадекассосид', 'Муцин улитки', 'Ферменты', 'PHA', 'Глюконолактон', 'Мочевина',
    'Транексамовая', 'Арбутин', 'Койевая', 'Бакучиол', 'Ретинальдегид', 'Адапален', 'Третиноин', 'Гранактив ретиноид', 'Цинк', 'Сера',
    'Чайное дерево', 'Прополис', 'Пробиотики', 'Коллаген', 'Экзосомы', 'PDRN', 'Медь-пептиды', 'Витамин E', 'Феруловая', 'Глутатион',
    'Бета-глюкан', 'Глицерин', 'Ацетил-гексапептид', 'Минеральные фильтры', 'Химические фильтры', 'Рис', 'Зелёный чай', 'Солодка'],
  hair: ['Аргановое масло', 'Силиконы', 'Пантенол', 'Аминокислоты', 'Коллаген', 'Биотин', 'Гиалуроновая', 'Церамиды', 'Бондинг (K18 / Olaplex)',
    'Миноксидил', 'Цинк пиритион', 'Климбазол', 'Сульфаты', 'Бессульфатный', 'Термозащита', 'Розмарин', 'Перец', 'Никотиновая кислота', 'Уксус'],
};
const activesAll = area => [...new Set([...AREA_ACTIVES[area], ...ACTIVES_MORE[area]])];
const activeChip = (a, on = true) => `<label><input type="checkbox" name="actives" value="${esc(a)}" ${on ? 'checked' : ''}><span>${esc(tr(a))}</span></label>`;
const activesPicker = (area, picked) => `<fieldset><legend>${T('Активы', 'Actives')}</legend>
    <div class="cbchips" data-picked>${picked.map(a => activeChip(a)).join('')}</div>
    <input class="pick" data-chg="addActive" list="activesList" placeholder="${T('＋ выбери из списка или впиши свой', '＋ pick from the list or type your own')}" autocomplete="off">
    <datalist id="activesList">${activesAll(area).map(a => `<option value="${esc(tr(a))}">`).join('')}</datalist></fieldset>`;
const ACTIVE_WORDS = [['Ретинол', /retin|ретин/i], ['Ниацинамид', /niacin|ниацин/i], ['AHA', /\baha\b|glycol|гликол|lactic|молочн|mandel|миндальн/i],
  ['BHA', /\bbha\b|salicyl|салицил/i], ['Салициловая', /salicyl|салицил/i], ['Витамин С', /vitamin\s*c\b|vit\.?\s*c\b|витамин\s*[сc]\b|ascorb|аскорб/i],
  ['Бензоил пероксид', /benzoyl|бензоил/i], ['Азелаиновая', /azelai|азелаин/i], ['Керамиды', /ceramid|керамид/i], ['Пептиды', /peptid|пептид/i],
  ['Гиалуроновая', /hyalur|гиалур/i], ['Кератин', /kerat|кератин/i], ['Протеины', /protein|протеин/i], ['Кофеин', /caffein|кофеин/i],
  ['Кетоконазол', /ketocon|кетокон/i], ['Масла', /\boils?\b|масл/i],
  ['Центелла', /centell|cica|центел/i], ['Скволан', /squal|сквал/i], ['Пантенол', /panthen|пантен/i], ['Аллантоин', /allanto|аллантоин/i],
  ['Мадекассосид', /madecass|мадекасс/i], ['Муцин улитки', /snail|mucin|улит|муцин/i], ['Ферменты', /enzym|фермент/i], ['PHA', /\bpha\b/i],
  ['Глюконолактон', /gluconolact|глюконолакт/i], ['Мочевина', /\burea\b|мочевин/i], ['Транексамовая', /tranexam|транексам/i],
  ['Арбутин', /arbutin|арбутин/i], ['Койевая', /kojic|койев/i], ['Бакучиол', /bakuchi|бакучи/i], ['Ретинальдегид', /retinal\b|retinaldehyde|ретинальдег/i],
  ['Адапален', /adapal|адапал/i], ['Третиноин', /tretinoin|третиноин/i], ['Гранактив ретиноид', /granactive|гранактив/i],
  ['Цинк', /\bzinc\b|цинк/i], ['Сера', /sulfur|sulphur|(^|[\s,])сер[аы]($|[\s,])/i], ['Чайное дерево', /tea tree|чайн\S* дерев/i], ['Прополис', /propolis|прополис/i],
  ['Пробиотики', /probiot|пробиот/i], ['Коллаген', /collagen|коллаген/i], ['Экзосомы', /exosom|экзосом/i], ['PDRN', /pdrn|salmon/i],
  ['Медь-пептиды', /copper|медь|медн/i], ['Витамин E', /vitamin\s*e\b|tocopher|витамин\s*е\b|токофер/i], ['Феруловая', /ferulic|ферулов/i],
  ['Глутатион', /glutathion|глутатион/i], ['Бета-глюкан', /beta.?glucan|бета.?глюкан/i], ['Глицерин', /glycerin|глицерин/i],
  ['Ацетил-гексапептид', /hexapeptide|argireline|гексапептид/i], ['Рис', /\brice\b|(^|[\s,])рис/i], ['Зелёный чай', /green tea|зел\S* ча/i],
  ['Солодка', /licorice|liquorice|солодк/i], ['Аргановое масло', /argan|арган/i], ['Силиконы', /silicon|dimethicon|силикон/i],
  ['Аминокислоты', /amino|аминокисл/i], ['Биотин', /biotin|биотин/i], ['Бондинг (K18 / Olaplex)', /\bbond|k18|olaplex|бондинг/i],
  ['Миноксидил', /minoxid|миноксид/i], ['Цинк пиритион', /pyrithion|пиритион/i], ['Климбазол', /climbaz|климбаз/i],
  ['Бессульфатный', /sulfate.?free|без\s*сульфат|бессульфат/i], ['Розмарин', /rosemary|розмарин/i], ['Перец', /pepper|перц|перец/i],
  ['Никотиновая кислота', /nicotinic|никотинов/i], ['Уксус', /vinegar|уксус/i]];
const detectActives = (text, area) => ACTIVE_WORDS.filter(([a, re]) => activesAll(area).includes(a) && re.test(text)).map(([a]) => a);
const GADGET = 'Гаджеты';
const FREQ = { daily: 'Каждый день', cycle: 'По дням недели', sos: 'Когда нужно' };
// Еженедельная оценка: что могло беспокоить на этой неделе
const WEEK_ISSUES = {
  face: ['Высыпания', 'Сухость', 'Жирность', 'Покраснения', 'Раздражение', 'Тусклость'],
  hair: ['Выпадение', 'Жирные корни', 'Пушение', 'Ломкость', 'Перхоть / зуд'],
};
const PSTATUS = { testing: 'В тесте', approved: 'Одобрено', rejected: 'Отсеяно', wishlist: 'Вишлист' };
const DEST = { active: 'Открыла, пользуюсь', stock: 'В запас (не открыто)', wish: 'В вишлист', empty: 'Закончилось (в архив)' };
const DEST_EN = { active: 'Opened, using it', stock: 'Stock (unopened)', wish: 'Wishlist', empty: 'Finished (to archive)' };
const FREQ_EN = { daily: 'Every day', cycle: 'On set weekdays', sos: 'As needed' };
const dests = () => isEn() ? DEST_EN : DEST;
const freqs = () => isEn() ? FREQ_EN : FREQ;
const REJECT_TAGS = ['комедогенно', 'сушит', 'раздражение', 'скатывается', 'утяжеляет волосы', 'нет эффекта'];
const CONTEXT_TAGS = ['жара/влажность', 'недосып', 'стресс', 'месячные', 'перелёт', 'сцена/грим'];
const CUR = { USD: '$', THB: '฿', RUB: '₽' };
const UNIT = { ml: 'мл', g: 'г' };
const unitName = u => isEn() ? (u === 'g' ? 'g' : 'ml') : UNIT[u] || '';
const unitOpts = () => [['ml', unitName('ml')], ['g', unitName('g')]];
const WEEK_RU = [[1, 'Пн'], [2, 'Вт'], [3, 'Ср'], [4, 'Чт'], [5, 'Пт'], [6, 'Сб'], [0, 'Вс']];
const WEEK_EN = [[1, 'Mo'], [2, 'Tu'], [3, 'We'], [4, 'Th'], [5, 'Fr'], [6, 'Sa'], [0, 'Su']];
const week = () => isEn() ? WEEK_EN : WEEK_RU;
const MONTHS_RU = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthName = i => (isEn() ? MONTHS_EN : MONTHS_RU)[i];
const PDEF = {
  name: '', brand: '', area: 'face', category: 'Актив / сыворотка', actives: [], frequency: 'daily',
  scheduleDays: [], timeOfDay: ['morning', 'evening'], status: 'testing', testDurationDays: 28,
  verdictNote: '', rejectionTags: [], keepInFridge: false,
};
// старые названия категорий из SkinLog
const CAT_MAP = { 'Тонизирование': 'Тонер / эссенция', 'Активы/Сыворотки': 'Актив / сыворотка', 'Длина волос': 'Маска' };

// Сочетания активов: общая информация, не медицинский совет.
const CONFLICTS = [
  [['Ретинол'], ['AHA', 'BHA'], ['Ретинол + кислоты: разнеси по разным вечерам', 'Retinol + acids: use on different evenings']],
  [['Ретинол'], ['Витамин С'], ['Витамин C утром, ретинол вечером', 'Vitamin C in the morning, retinol at night']],
  [['Ретинол'], ['Бензоил пероксид'], ['Бензоил ослабляет ретинол: в разное время', 'Benzoyl peroxide weakens retinol: use at different times']],
  [['Витамин С'], ['AHA', 'BHA'], ['Витамин C + кислоты: риск раздражения', 'Vitamin C + acids: may irritate']],
  [['AHA'], ['BHA'], ['Две кислоты сразу: если щиплет — разнеси', 'Two acids at once: if it stings, split them']],
];
const PHOTOSENSITIVE = ['Ретинол', 'AHA', 'BHA', 'Витамин С'];

// Анкета: [ключ, вопрос, один/несколько, варианты]
const PROFILE = {
  face: [
    ['skinType', 'Тип кожи', 'one', ['Сухая', 'Нормальная', 'Комбинированная', 'Жирная', 'Чувствительная']],
    ['concerns', 'Что беспокоит', 'many', ['Акне', 'Постакне', 'Пигментация', 'Морщины', 'Обезвоженность', 'Покраснения', 'Расширенные поры', 'Чёрные точки', 'Тусклость', 'Круги под глазами']],
  ],
  hair: [
    ['hairType', 'Тип волос', 'one', ['Прямые', 'Волнистые', 'Кудрявые', 'Мелкие кудри']],
    ['length', 'Длина', 'one', ['Короткие', 'До плеч', 'Ниже лопаток', 'Очень длинные']],
    ['thickness', 'Толщина волоса', 'one', ['Тонкие', 'Средние', 'Плотные']],
    ['density', 'Густота', 'one', ['Редкие', 'Средние', 'Густые']],
    ['porosity', 'Пористость', 'one', ['Низкая', 'Средняя', 'Высокая', 'Не знаю']],
    ['scalp', 'Кожа головы', 'one', ['Сухая', 'Нормальная', 'Жирная', 'Смешанная']],
    ['scalpIssues', 'Кожа головы беспокоит', 'many', ['Перхоть', 'Зуд', 'Быстро жирнеет', 'Шелушение', 'Раздражение', 'Ничего']],
    ['concerns', 'Что беспокоит в волосах', 'many', ['Выпадение', 'Ломкость', 'Секутся', 'Пушатся', 'Тусклые', 'Нет объёма', 'Медленно растут', 'Путаются', 'Сухие кончики']],
    ['goals', 'Чего хочу', 'many', ['Отрастить', 'Укрепить', 'Объём', 'Гладкость', 'Блеск', 'Сохранить цвет', 'Здоровая кожа головы', 'Подчеркнуть кудри']],
    ['color', 'Окрашивание', 'one', ['Нет', 'Краска', 'Осветление', 'Тонирование', 'Хна / басма']],
    ['chem', 'Химия и процедуры', 'many', ['Кератин / ботокс', 'Химическая завивка', 'Ламинирование', 'Наращивание', 'Нет']],
    ['wash', 'Как часто мою', 'one', ['Каждый день', 'Через день', '2 раза в неделю', 'Раз в неделю']],
    ['heat', 'Фен / утюжок / плойка', 'one', ['Редко', '1–3 раза в неделю', 'Каждый день']],
    ['styling', 'Как обычно укладываю', 'many', ['Сохнут сами', 'Фен', 'Брашинг', 'Утюжок', 'Плойка', 'Хвост / пучок', 'Косы']],
  ],
  common: [
    ['climate', 'Климат', 'one', ['Жарко и влажно', 'Жарко и сухо', 'Умеренный', 'Холодный']],
    ['season', 'Сезон сейчас', 'one', ['Жаркий', 'Дождливый', 'Прохладный']],
    ['life', 'Условия жизни', 'many', ['Кондиционер', 'Много солнца', 'Сценический макияж', 'Перелёты', 'Недосып', 'Стресс', 'Бассейн / море']],
    ['conditions', 'Болезни и состояния', 'many', ['Розацеа', 'Дерматит', 'Псориаз', 'СПКЯ', 'Щитовидка', 'Анемия', 'Беременность / ГВ']],
  ],
  commonHair: [
    ['climate', 'Климат', 'one', ['Жарко и влажно', 'Жарко и сухо', 'Умеренный', 'Холодный']],
    ['life', 'Что влияет', 'many', ['Много солнца', 'Бассейн / море', 'Жёсткая вода', 'Кондиционер', 'Головной убор / шлем', 'Тугие причёски', 'Стресс', 'Недосып', 'Диеты']],
    ['conditions', 'Болезни и состояния', 'many', ['Себорейный дерматит', 'Псориаз', 'СПКЯ', 'Щитовидка', 'Анемия / низкий ферритин', 'После болезни', 'Беременность / ГВ']],
  ],
};
const commonOf = area => area === 'hair' ? PROFILE.commonHair : PROFILE.common;
const PHASES = [
  [5, ['менструальная', 'period'], ['Мягкий уход, без кислот', 'Gentle care, no acids']],
  [13, ['фолликулярная', 'follicular phase'], ['Лучшее время для активов и пилингов', 'Best time for actives and peels']],
  [16, ['овуляция', 'ovulation'], ['Кожа может быть жирнее', 'Skin may be oilier']],
  [99, ['лютеиновая', 'luteal phase'], ['Больше очищения, BHA от высыпаний', 'Cleanse well, BHA for breakouts']],
];

const ICON = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  bottle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2.5h5M10.5 2.5v3.5L8 8.5V20a1.5 1.5 0 0 0 1.5 1.5h5A1.5 1.5 0 0 0 16 20V8.5L13.5 6V2.5"/><path d="M8 13h8"/></svg>',
};

// ---------- состояние ----------
const savedArea = (() => { try { return localStorage.getItem('area'); } catch { return null; } })();
const S = {
  tab: 'shelf', area: savedArea === 'hair' ? 'hair' : 'face', period: new Date().getHours() < 15 ? 'morning' : 'evening',
  hairSec: 'care', archCat: 'all', openList: false, modal: null, cmp: { a: null, b: null },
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
const loc = () => isEn() ? 'en-US' : 'ru-RU';
const fmtDate = s => s ? parseD(s).toLocaleDateString(loc(), { day: 'numeric', month: 'short' }) : '—';
const fmtNum = (v, d = 2) => v.toLocaleString(loc(), { maximumFractionDigits: d });
const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };
const dn = n => isEn() ? `${n} ${n === 1 ? 'day' : 'days'}` : `${n} ${plural(n, 'день', 'дня', 'дней')}`;
const times = n => isEn() ? `${n} ${n === 1 ? 'use' : 'uses'}` : `${n} ${plural(n, 'раз', 'раза', 'раз')}`;
const pcs = n => T(`${n} шт`, `${n} ${n === 1 ? 'item' : 'items'}`);
const stars = n => n ? `<span class="stars">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>` : `<span class="muted small">${T('нет оценки', 'not rated')}</span>`;
const prod = id => D.products.find(p => p.id === id);
const bottle = id => D.bottles.find(b => b.id === id);
const productOfBottle = id => prod(bottle(id)?.productId);
const areaOf = p => p.area;
const isGadget = p => p.category === GADGET;
// в логах волосы всегда пишутся в «вечер» — раздел (уход/укладка) берётся из категории
const slot = () => S.area === 'hair' ? 'evening' : S.period;
const areaBottles = () => D.bottles.filter(b => { const p = prod(b.productId); return p && areaOf(p) === S.area; });

const base = () => D.settings.baseCurrency;
const rateOf = cur => D.settings.rates[cur] || D.settings.rates[base()] || 1;
const toBase = (v, cur) => (Number(v) || 0) / rateOf(cur) * rateOf(base());
const money = (v, cur) => (v == null || !isFinite(v)) ? '—' : `${fmtNum(v, v < 100 ? 2 : 0)} ${CUR[cur]}`;

// Уход по расписанию считается сделанным сам; в логе хранятся только пропуски.
const scheduledOn = (p, wd) => p.frequency === 'daily' || (p.frequency === 'cycle' && p.scheduleDays.includes(wd));
function usesOf(b) {
  const p = prod(b.productId);
  if (!p || p.frequency === 'sos' || !b.openedDate) return b.usesCount || 0;
  const end = b.closedDate || today(); let n = 0;
  for (let d = parseD(b.openedDate); dstr(d) <= end; d.setDate(d.getDate() + 1)) {
    const l = D.logs[dstr(d)];
    if (!scheduledOn(p, d.getDay())) { if (l?.extra?.includes(b.id)) n++; continue; }
    for (const t of p.timeOfDay) if (!l?.[t + 'Skip']?.includes(b.id)) n++;
  }
  return n;
}
// пользовалась ли в этот день (для календаря в карточке)
function usedOn(b, date) {
  const p = prod(b.productId), l = D.logs[date];
  if (p.frequency === 'sos') return !!(l?.morningBottleIds?.includes(b.id) || l?.eveningBottleIds?.includes(b.id));
  if (!scheduledOn(p, parseD(date).getDay())) return !!l?.extra?.includes(b.id);
  return p.timeOfDay.some(t => !l?.[t + 'Skip']?.includes(b.id));
}
async function toggleDay(b, date) {
  const p = prod(b.productId), l = getLog(date), on = usedOn(b, date);
  const flip = (arr, add) => { const i = arr.indexOf(b.id); if (add && i < 0) arr.push(b.id); if (!add && i >= 0) arr.splice(i, 1); };
  if (p.frequency === 'sos') {
    if (on) { for (const t of ['morning', 'evening']) if (l[t + 'BottleIds'].includes(b.id)) { flip(l[t + 'BottleIds'], false); b.usesCount = Math.max(0, (b.usesCount || 0) - 1); } }
    else { flip(l[(p.timeOfDay[0] || 'evening') + 'BottleIds'], true); b.usesCount = (b.usesCount || 0) + 1; }
    await db.put('bottles', b);
  } else if (!scheduledOn(p, parseD(date).getDay())) { l.extra ??= []; flip(l.extra, !on); }
  else for (const t of p.timeOfDay) flip(l[t + 'Skip'], on);
  await saveLog(l);
}

// сколько раз в день в среднем по расписанию
function usesPerDay(b) {
  const p = prod(b.productId);
  if (p.frequency === 'daily') return Math.max(1, p.timeOfDay.length);
  if (p.frequency === 'cycle') return p.scheduleDays.length * Math.max(1, p.timeOfDay.length) / 7;
  const days = b.openedDate ? Math.max(1, daysBetween(b.openedDate, b.closedDate || today())) : 0;
  return days ? (b.usesCount || 0) / days : 0;
}

// Прогноз от расписания: сколько применений обычно в баночке этой категории и когда закончится
function forecast(b) {
  const p = prod(b.productId);
  if (!p || isGadget(p) || !b.openedDate) return null;
  const done = D.bottles.filter(x => x.status === 'empty' && x.openedDate && x.closedDate && prod(x.productId)?.category === p.category && usesOf(x) > 0);
  if (!done.length) return null;
  const vol = done.filter(x => x.volume);
  const total = b.volume && vol.length ? b.volume / (vol.reduce((a, x) => a + x.volume / usesOf(x), 0) / vol.length)
    : done.reduce((a, x) => a + usesOf(x), 0) / done.length;
  const used = usesOf(b), per = usesPerDay(b);
  return { total, used, frac: Math.min(1, used / total), end: per ? shiftDays(Math.round(Math.max(0, total - used) / per)) : null };
}

function bottleStats(b) {
  const s = {}, uses = usesOf(b);
  s.uses = uses;
  s.cpu = uses && b.price ? b.price / uses : null;
  s.cpuBase = s.cpu != null ? toBase(s.cpu, b.currency) : null;
  s.days = b.openedDate ? daysBetween(b.openedDate, b.closedDate || today()) : null;
  const ends = [];
  if (b.openedDate && b.paoMonths && b.status !== 'stock') ends.push(addMonths(b.openedDate, b.paoMonths));
  if (b.expiryDate) ends.push(b.expiryDate);
  if (ends.length) { s.expires = ends.sort()[0]; s.left = daysBetween(today(), s.expires); }
  if (uses && b.volume) s.perUse = b.volume / uses;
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
  if (p.area === 'hair') p.timeOfDay = ['evening'];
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
  l.morningBottleIds ??= []; l.eveningBottleIds ??= []; l.morningSkip ??= []; l.eveningSkip ??= []; l.contextTags ??= [];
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
    { key: 'mask', name: T('Маска с кератином', 'Keratin Hair Mask'), brand: 'Estel', area: 'hair', category: 'Маска', actives: ['Кератин'], frequency: 'cycle', scheduleDays: [3, 6], timeOfDay: ['evening'], status: 'approved',
      bottle: { price: 650, currency: 'RUB', volume: 300, unit: 'ml', openedDate: shiftDays(-40), paoMonths: 12, usesCount: 11 } },
    { key: 'stock', name: 'Relief Sun SPF50+', brand: 'Beauty of Joseon', category: 'SPF', timeOfDay: ['morning'], status: 'approved',
      bottle: { price: 490, currency: 'THB', volume: 50, unit: 'ml', status: 'stock', openedDate: null, expiryDate: shiftDays(25) } },
    { key: 'toner', name: 'AHA/BHA Clarifying Toner', brand: 'COSRX', category: 'Тонер / эссенция', actives: ['AHA', 'BHA'], status: 'rejected', rejectionTags: ['сушит'],
      bottle: { price: 690, currency: 'THB', volume: 150, unit: 'ml', openedDate: shiftDays(-110), paoMonths: 12, usesCount: 30, status: 'empty', closedDate: shiftDays(-48), rating: { effect: 2, value: 2, rebuy: false, note: T('Сушит', 'Too drying') } } },
    { key: 'cleanser', name: 'Low pH Good Morning Gel', brand: 'COSRX', category: 'Очищение', status: 'approved',
      bottle: { price: 390, currency: 'THB', volume: 150, unit: 'ml', openedDate: shiftDays(-120), paoMonths: 12, usesCount: 150, status: 'empty', closedDate: shiftDays(-30), rating: { effect: 5, value: 5, rebuy: true, note: '' } } },
    { key: 'wish', name: 'Advanced Snail 96 Mucin Essence', brand: 'COSRX', category: 'Тонер / эссенция', status: 'wishlist', wishPrice: 590, wishCurrency: 'THB', wishNote: T('Для увлажнения в сезон кондиционеров', 'For hydration in AC season') },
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
    { name: T('LED-маска', 'LED mask'), brand: '', frequency: 'cycle', scheduleDays: [1, 3, 5], timeOfDay: ['evening'] },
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
      ...(i % 7 === 0 ? { week: { face: { score: clamp(2 + Math.floor(k / 7)), metrics: { 'Акне': clamp(2 + Math.floor(k / 9)), 'Обезвоженность': clamp(3 + Math.floor(k / 14)) } }, hair: { score: 4 } } } : {}),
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
  return { day, name: T(...name), tip: T(...tip) };
}

// ---------- подсказки по сочетаемости ----------
function hints(ids) {
  const ps = ids.map(productOfBottle).filter(Boolean);
  const acts = new Set(ps.flatMap(p => p.actives));
  const out = CONFLICTS.filter(([a, b]) => a.some(x => acts.has(x)) && b.some(x => acts.has(x))).map(c => T(...c[2]));
  if (S.area !== 'face') return out;
  const pr = profile('face') || {}, conds = pr.conditions || [];
  const photo = [...acts].some(x => PHOTOSENSITIVE.includes(x));
  if (S.period === 'morning' && photo && !ps.some(p => p.category === 'SPF')) out.push(T('Ретинол или кислоты → нужен SPF', 'Retinol or acids → SPF needed'));
  if (S.period === 'evening' && photo && D.bottles.every(b => b.status !== 'active' || productOfBottle(b.id)?.category !== 'SPF')) out.push(T('Нет SPF на полке, а утром он нужен', 'No SPF on the shelf, you need it in the morning'));
  if (conds.includes('Беременность / ГВ') && acts.has('Ретинол')) out.push(T('Ретинол при беременности и ГВ — спроси врача', 'Retinol while pregnant or nursing — ask your doctor'));
  if ((conds.includes('Розацеа') || pr.skinType === 'Чувствительная') && ['Ретинол', 'AHA', 'BHA'].some(x => acts.has(x))) out.push(T('Чувствительная кожа: ретинол и кислоты 2–3 раза в неделю', 'Sensitive skin: retinol and acids 2–3 times a week'));
  return out;
}

// ---------- общие куски разметки ----------
const CAT_ICON = {
  'Очищение': ['🫧', '#D6E8FB'], 'Гаджеты': ['🔆', '#E4DEF9'], 'Пилинги': ['🍋', '#FFEDB8'], 'Тонер / эссенция': ['💦', '#D3F0E2'],
  'Актив / сыворотка': ['🧪', '#FAD7DE'], 'Маски': ['🎭', '#ECD9F8'], 'Глаза': ['👁️', '#DCE6F2'], 'Увлажнение': ['💧', '#D1ECF7'],
  'SPF': ['☀️', '#FFE6A3'], 'Точечные': ['🎯', '#F9D6CF'], 'Губы': ['💋', '#FBD3DC'],
  'Шампунь': ['🧴', '#D6E8FB'], 'Кондиционер': ['🌸', '#FAD7DE'], 'Маска': ['🎭', '#ECD9F8'], 'Кожа головы': ['🌿', '#D3F0E2'],
  'Несмываемое': ['💧', '#D1ECF7'], 'Термозащита': ['🔥', '#FFDDBF'], 'Укладка': ['💨', '#E4DEF9'],
};
const ico = cat => { const [e, c] = CAT_ICON[cat] || ['🧴', '#EEE']; return `<span class="ico" style="background:${c}">${e}</span>`; };
const fullName = p => `${p.brand ? esc(p.brand) + ' ' : ''}${esc(p.name)}`;
// крупно — категория, мелко — что это за средство; у гаджетов наоборот
const item = (p, right = '') => `${ico(p.category)}<span class="it"><b>${isGadget(p) ? fullName(p) : esc(tr(p.category))}</b><small>${isGadget(p) ? T('гаджет', 'device') : fullName(p)}</small></span>${right}`;
const meta = parts => `<div class="meta">${parts.filter(Boolean).map(x => `<span>${x}</span>`).join('')}</div>`;
const areaSwitch = () => `<div class="seg area">${Object.entries(AREAS).map(([v, t]) =>
  `<button data-act="area" data-v="${v}" class="${S.area === v ? 'on' : ''}">${v === 'face' ? '🙂' : '💇‍♀️'} ${tr(t)}</button>`).join('')}</div>`;
const gear = () => `<button class="gear" data-act="settings" aria-label="${T('Настройки', 'Settings')}">⚙️</button>`;
const header = (title, subtitle, right = gear()) => `<header class="top"><div><h1>${title}</h1>${subtitle ? `<p class="sub">${subtitle}</p>` : ''}</div>${right}</header>`;
const left = s => s.left == null ? '' : s.left < 0 ? `<b class="bad">⏳ ${T('истёк', 'expired')}</b>` : `<span class="${s.left <= 30 ? 'warn' : ''}">⏳ ${s.left <= 60 ? dn(s.left) : Math.round(s.left / 30) + T(' мес', ' mo')}</span>`;
const starPick = (act, val, key = '') => `<div class="starpick">${[1, 2, 3, 4, 5].map(n => `<button class="${val >= n ? 'on' : ''}" data-act="${act}" data-v="${n}" data-k="${esc(key)}" aria-label="${n}/5">★</button>`).join('')}</div>`;
// проблемы из анкеты → что оцениваем раз в неделю (5 звёзд = отлично)
const METRIC = {
  'Акне': 'Без высыпаний', 'Постакне': 'Следы постакне', 'Пигментация': 'Ровный тон', 'Морщины': 'Гладкость',
  'Обезвоженность': 'Увлажнённость', 'Покраснения': 'Без покраснений', 'Расширенные поры': 'Поры', 'Чёрные точки': 'Без чёрных точек',
  'Тусклость': 'Сияние', 'Круги под глазами': 'Зона глаз',
  'Выпадение': 'Мало выпадают', 'Ломкость': 'Прочность', 'Секутся': 'Кончики', 'Пушатся': 'Гладкость', 'Тусклые': 'Блеск',
  'Нет объёма': 'Объём', 'Медленно растут': 'Рост',
};
const metricsOf = area => (profile(area)?.concerns || []).filter(c => METRIC[c]);
const iconBtn = (act, id, emoji, label, cls = '') => `<button class="btn sm ${cls}" data-act="${act}" data-id="${id}" aria-label="${label}">${emoji}${label ? ' ' + label : ''}</button>`;

function useRow(b, on, act = 'toggle') {
  const p = prod(b.productId);
  return `<div class="use ${on ? 'on' : 'off'}"><button class="use-open" data-act="card" data-id="${b.id}">${item(p)}</button><button class="use-tick" data-act="${act}" data-id="${b.id}" aria-label="${on ? T('Пропустила', 'Skipped') : T('Сделала', 'Done')}"><span class="check">${on ? ICON.check : ''}</span></button></div>`;
}

// ---------- 1. Полка ----------
function shelfLists(wd) {
  const res = { main: [], sos: [], open: [] };
  for (const b of areaBottles()) {
    if (b.status !== 'active') continue;
    const p = prod(b.productId);
    if (['rejected', 'wishlist'].includes(p.status)) continue;
    res.open.push(b);
    if (p.frequency === 'sos') { if (S.area !== 'hair' || hairSection(p) === S.hairSec) res.sos.push(b); }
    else if ((S.area === 'hair' ? hairSection(p) === S.hairSec : p.timeOfDay.includes(S.period)) && (p.frequency === 'daily' || p.scheduleDays.includes(wd))) res.main.push(b);
  }
  const order = AREA_CATS[S.area];
  const byCat = (a, b) => order.indexOf(prod(a.productId).category) - order.indexOf(prod(b.productId).category);
  Object.values(res).forEach(l => l.sort(byCat));
  return res;
}

function bottleCard(b) {
  const p = prod(b.productId), s = bottleStats(b), r = b.rating;
  return `<article class="card">
    <div class="row">${item(p)}</div>
    ${meta([b.price ? '💰 ' + money(b.price, b.currency) : '', s.days != null ? '📅 ' + dn(s.days) : '', left(s), r ? '✨ ' + stars(r.effect) : ''])}
    <div class="actions">
      ${isGadget(p) ? '' : iconBtn('empty', b.id, '✓', T('Закончилось', 'Finished'), 'primary')}
      ${isGadget(p) ? '' : iconBtn('rate', b.id, '⭐', '')}
      ${iconBtn('edit', b.id, '✏️', '')}
      ${iconBtn('declutter', b.id, '🗄', '')}
      ${iconBtn('delBottle', b.id, '🗑', '')}
    </div>
  </article>`;
}

// Этапы ухода за лицом: порядок, категории, обязательность (m — утро, e — вечер)
const STAGES = [
  { t: ['🫧 Очищение', '🫧 Cleanse'], cats: ['Очищение'], need: 'me' },
  { t: ['⚡ Гаджеты', '⚡ Devices'], cats: ['Гаджеты'] },
  { t: ['💧 Тонер и пилинги', '💧 Toner & exfoliants'], cats: ['Пилинги', 'Тонер / эссенция'] },
  { t: ['🧪 Активы и маски', '🧪 Actives & masks'], cats: ['Актив / сыворотка', 'Маски', 'Точечные'] },
  { t: ['🧴 Увлажнение', '🧴 Moisturize'], cats: ['Глаза', 'Увлажнение', 'Губы'], need: 'me' },
  { t: ['☀️ SPF', '☀️ SPF'], cats: ['SPF'], need: 'm' },
];
// гидрофильное масло / бальзам — первым в очищении
const firstCleanse = p => /гидрофил|масл|oil|бальзам|balm/i.test(p.name) ? 0 : 1;
function stageBlocks(main, skip) {
  const per = S.period === 'morning' ? 'm' : 'e';
  return STAGES.map(st => {
    const list = main.filter(b => st.cats.includes(prod(b.productId).category))
      .sort((a, b) => firstCleanse(prod(a.productId)) - firstCleanse(prod(b.productId)));
    if (list.length) return `<div class="stage"><b>${T(...st.t)}</b>${list.map(b => useRow(b, !skip.includes(b.id), 'skip')).join('')}</div>`;
    if (st.need?.includes(per)) return `<div class="stage missing"><b>${T(...st.t)}</b><button class="miss" data-act="add" data-dest="active" data-cat="${esc(st.cats[st.cats.length > 1 ? 1 : 0])}">${T('Пропущен этап · ＋ добавить', 'Missing step · ＋ add')}</button></div>`;
    return '';
  }).join('');
}

function viewShelf() {
  const now = new Date(), wd = now.getDay(), face = S.area === 'face';
  const log = getLog(today());
  const marked = log[slot() + 'BottleIds'], skip = log[slot() + 'Skip'];
  const { main, sos, open } = shelfLists(wd);
  const warn = hints([...new Set([...main.map(b => b.id), ...marked.filter(id => productOfBottle(id)?.area === S.area)])]);
  const done = main.filter(b => !skip.includes(b.id)).length;
  const cyc = face ? cycleInfo() : null;
  const hasDemo = D.products.some(p => p.isDemo);
  return `
  ${areaSwitch()}
  ${header(T('Полка', 'Shelf'), isEn() ? now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : `${now.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}, ${now.toLocaleDateString('ru-RU', { weekday: 'long' })}`)}
  ${!profile(S.area) ? `<div class="card banner row"><span class="grow"><b>📝 ${T('Анкета', 'About you')}</b></span><button class="btn sm primary" data-act="profile">${T('Заполнить', 'Fill in')}</button></div>` : ''}
  <div class="seg">${face ? `
    <button data-act="period" data-v="morning" class="${S.period === 'morning' ? 'on' : ''}">☀️ ${T('Утро', 'Morning')}</button>
    <button data-act="period" data-v="evening" class="${S.period === 'evening' ? 'on' : ''}">🌙 ${T('Вечер', 'Evening')}</button>`
    : Object.keys(HAIR_SECTIONS).map(v => `<button data-act="hairSec" data-v="${v}" class="${S.hairSec === v ? 'on' : ''}">${hairSecName(v)}</button>`).join('')}
  </div>
  ${main.length ? `<div class="progress-line"><span>${done}/${main.length}</span><div class="progress"><i style="width:${done / main.length * 100}%"></i></div>${done < main.length ? `<button class="btn sm alldone" data-act="allDone">✓ ${T('Всё', 'All')}</button>` : '<span class="alldone-ok">✓</span>'}</div>` : ''}
  ${face ? stageBlocks(main, skip) : main.map(b => useRow(b, !skip.includes(b.id), 'skip')).join('') || `<div class="empty">${T('Пусто', 'Empty')}</div>`}
  ${warn.map(w => `<div class="hint">💡 ${esc(w)}</div>`).join('')}
  ${open.filter(b => !b.first && !isGadget(prod(b.productId)) && b.openedDate && daysBetween(b.openedDate, today()) <= 1).map(b =>
    `<div class="card banner row"><span class="grow"><b>✨ ${T('Первое впечатление', 'First impression')}</b><span class="small">${esc(tr(prod(b.productId).category))}</span></span><button class="btn sm primary" data-act="first" data-id="${b.id}">${T('Оценить', 'Rate')}</button></div>`).join('')}
  ${backupDue() ? `<div class="card banner row"><span class="grow"><b>💾 ${T('Копия данных', 'Backup')}</b></span><button class="btn sm primary" data-act="export">${T('Сохранить', 'Save')}</button><button class="btn sm ghost" data-act="backupLater" aria-label="${T('Позже', 'Later')}">✕</button></div>` : ''}

  ${sos.length ? `<h3>${face ? T('Специальный уход', 'Special care') : T('Когда нужно', 'As needed')}</h3>${sos.map(b => useRow(b, marked.includes(b.id))).join('')}` : ''}
  ${cyc ? `<div class="hint">🌙 <b>${T('День', 'Day')} ${cyc.day}</b> · ${cyc.name}. ${cyc.tip}</div>` : ''}
  ${weekDue() ? `<div class="card banner row"><span class="grow"><b>⭐ ${face ? T('Как кожа за неделю', 'Skin this week') : T('Как волосы за неделю', 'Hair this week')}</b></span><button class="btn sm primary" data-act="tab" data-tab="stats">${T('Оценить', 'Rate')}</button></div>` : ''}
  ${hasDemo ? `<div class="card banner soft row"><span class="grow small">${T('Это примеры', 'These are examples')}</span><button class="btn sm" data-act="clearDemo">${T('Убрать', 'Remove')}</button></div>` : ''}
  <button class="btn primary fab" data-act="add" data-dest="active">＋</button>`;
}

// мягкое напоминание о копии раз в 2 недели
const backupDue = () => { const st = D.settings, last = [st.lastBackup, st.backupSnooze, st.installedAt].filter(Boolean).sort().pop(); return last && daysBetween(last, today()) >= 14; };

// Оценка раз в неделю: изменения кожи заметны за 2–4 недели, ежедневная оценка — шум и лишняя нагрузка.
const lastWeekLog = area => Object.values(D.logs).filter(l => l.week?.[area]?.score).sort((a, b) => b.date.localeCompare(a.date))[0];
const weekDue = () => { const l = lastWeekLog(S.area); return !l || daysBetween(l.date, today()) >= 7; };
function weeklyCard() {
  const area = S.area;
  const last = lastWeekLog(area), ago = last ? daysBetween(last.date, today()) : null;
  if (ago != null && ago < 7 && !S.weekOpen) {
    return `<div class="weekdone"><span>✓ ${T('Неделя', 'Week')} ${stars(last.week[area].score)}</span><button class="linkbtn" data-act="weekOpen">${T('изменить', 'edit')}</button></div>`;
  }
  const w = (ago != null && ago < 7 ? last : getLog(today())).week?.[area] || {};
  return `<h3>${area === 'face' ? T('Как кожа за неделю', 'Skin this week') : T('Как волосы за неделю', 'Hair this week')}</h3>
  <div class="card">
    ${metricsOf(area).map(c => `<b class="lbl">${esc(tr(METRIC[c]))}</b>${starPick('wmetric', w.metrics?.[c] || 0, c)}`).join('')}
    <b class="lbl">${metricsOf(area).length ? T('В целом', 'Overall') : T('Общее состояние', 'Overall')}</b>${starPick('wscore', w.score || 0)}
    ${metricsOf(area).length ? '' : `<p class="muted small" style="margin-bottom:10px">${T('Отметь проблемы в анкете — появятся отдельные оценки', 'Pick your concerns in ⚙ About you to rate each one')}</p>`}
    <input class="note" data-chg="wnote" placeholder="${T('Заметка', 'Note')}" value="${esc(w.note || '')}">
  </div>`;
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
  ${header(T('Запас', 'Stock'), list.length ? `${pcs(list.length)} · ${money(sum, base())}` : '')}
  ${(() => { const open = shelfLists(new Date().getDay()).open; return open.length ? `<button class="collapse" data-act="openList"><span>${T('Открыто сейчас', 'Open now')} · ${open.length}</span><span>${S.openList ? '▴' : '▾'}</span></button>
    ${S.openList ? open.map(bottleCard).join('') : ''}` : ''; })()}
  ${exp.length ? `<div class="card soon">${exp.map(({ b, s }) => `<div class="rank"><span>${fullName(productOfBottle(b.id))}${b.status === 'active' ? ` <span class="muted small">${T('открыто', 'open')}</span>` : ''}</span>${left(s)}</div>`).join('')}</div>` : ''}
  ${list.map(({ b, s }) => { const p = prod(b.productId); return `<article class="card">
    <div class="row">${item(p)}</div>
    ${meta([b.price ? '💰 ' + money(b.price, b.currency) : '', left(s)])}
    <div class="actions">${iconBtn('openStock', b.id, '✓', T('Открыла', 'Opened'), 'primary')}${iconBtn('prices', p.id, '🔎', '')}${iconBtn('edit', b.id, '✏️', '')}${iconBtn('delBottle', b.id, '🗑', '')}</div>
  </article>`; }).join('') || `<p class="empty">📦 ${T('Пусто', 'Empty')}</p>`}
  <button class="btn primary fab" data-act="add" data-dest="stock">＋</button>`;
}

// ---------- 3. Вишлист ----------
function viewWish() {
  const list = D.products.filter(p => p.area === S.area && p.status === 'wishlist');
  const wp = p => toBase(p.wishPrice, p.wishCurrency || base());
  const sum = list.reduce((a, p) => a + wp(p), 0);
  return `
  ${areaSwitch()}
  ${header(T('Вишлист', 'Wishlist'), sum ? `≈ ${money(sum, base())}` : '')}
  ${list.map(p => `<article class="card">
    <div class="row">${item(p, p.wishPrice ? `<b class="price">${money(wp(p), base())}</b>` : '')}</div>
    ${p.wishNote ? `<p class="muted small" style="margin-top:8px">${esc(p.wishNote)}</p>` : ''}
    <div class="actions">${iconBtn('bought', p.id, '🛍', T('Купила', 'Bought'), 'primary')}${iconBtn('prices', p.id, '🔎', T('Цены', 'Prices'))}${iconBtn('delProduct', p.id, '🗑', '')}</div>
  </article>`).join('') || `<p class="empty">🤍 ${T('Пусто', 'Empty')}</p>`}
  <button class="btn primary fab" data-act="add" data-dest="wish">＋</button>`;
}

// ---------- 4. Архив ----------
function pairBlock(b) {
  const a = bPhoto(b.id, 'before'), z = bPhoto(b.id, 'after');
  if (!a && !z) return '';
  const fig = (x, t) => x ? `<figure><img src="${x.imageWebpBase64}" alt="${t}"><span>${t}</span></figure>` : `<figure class="nophoto"><span>${t} —</span></figure>`;
  return `<div class="pair">${fig(a, T('До', 'Before'))}${fig(z, T('После', 'After'))}</div>`;
}

function viewArchive() {
  const all = areaBottles().filter(b => ['empty', 'decluttered'].includes(b.status))
    .sort((a, b) => (b.closedDate || '').localeCompare(a.closedDate || ''));
  const cats = AREA_CATS[S.area].filter(c => all.some(b => prod(b.productId).category === c));
  if (S.archCat !== 'all' && !cats.includes(S.archCat)) S.archCat = 'all';
  const list = all.filter(b => S.archCat === 'all' || prod(b.productId).category === S.archCat);
  return `
  ${areaSwitch()}
  ${header(T('Архив', 'Archive'), all.length ? pcs(all.length) : '')}
  ${cats.length > 1 ? `<div class="seg scroll">${[['all', T('Все', 'All')], ...cats.map(c => [c, (CAT_ICON[c]?.[0] || '') + ' ' + tr(c)])].map(([v, t]) => `<button data-act="archCat" data-v="${esc(v)}" class="${S.archCat === v ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>` : ''}
  ${list.map(b => {
    const p = prod(b.productId), s = bottleStats(b), r = b.rating;
    const perDay = s.days && b.price ? b.price / s.days : null;
    return `<article class="card">
      <div class="row tap" data-act="card" data-id="${b.id}">${item(p, r ? `<span class="pill ${r.rebuy ? 'approved' : 'rejected'}">${r.rebuy ? '↻' : '✕'}</span>` : '')}</div>
      ${r ? `<div class="ratings"><span>✨ ${stars(r.effect)}</span><span>💰 ${stars(r.value)}</span></div>` : ''}
      ${firstLine(b.first)}
      ${meta([s.days != null ? '⏱ ' + dn(s.days) : '', perDay ? money(perDay, b.currency) + T('/день', '/day') : '', b.status === 'decluttered' ? T('🗑 выброшено', '🗑 tossed') : ''])}
      ${r?.note ? `<p class="muted small" style="margin-top:6px">${esc(r.note)}</p>` : ''}
      ${pairBlock(b)}
      <div class="actions">${isGadget(p) ? '' : iconBtn('rate', b.id, '⭐', r ? '' : T('Оценить', 'Rate'), r ? '' : 'primary')}${!isGadget(p) && (!r || r.rebuy) ? iconBtn('rebuy', p.id, '↻', T('Купить', 'Rebuy')) : ''}${!isGadget(p) && (!r || r.rebuy) ? iconBtn('prices', p.id, '🔎', '') : ''}${iconBtn('restore', b.id, '↩', isGadget(p) ? T('На полку', 'To shelf') : '', isGadget(p) ? 'primary' : '')}${iconBtn('delBottle', b.id, '🗑', '')}</div>
    </article>`;
  }).join('') || `<p class="empty">🗄 ${T('Пусто', 'Empty')}</p>`}`;
}

// ---------- 5. Аналитика ----------
function areaScore(l, area) { return l.week?.[area]?.score ?? null; }

const barChart = (items, fmt, labels = false, fixedMax = 0) => {
  const max = fixedMax || Math.max(...items.map(x => x.v || 0), 0.0001);
  return `<div class="bars ${labels ? 'labeled' : ''}">${items.map(x => `<div title="${esc(x.t || '')}${x.v ? ': ' + fmt(x.v) : ''}">${labels ? `<em>${x.v ? fmt(x.v) : ''}</em>` : ''}<i class="${x.v ? 'has' : ''}" style="height:${x.v ? x.v / max * 100 : 2}%"></i><small>${x.l}</small></div>`).join('')}</div>`;
};

const bPhoto = (id, kind) => D.photos.find(x => x.bottleId === id && x.kind === kind);
function photosOf(z) { return D.photos.filter(p => p.zone === z).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id); }

function compareBlock(list) {
  let A = list.find(p => p.id === S.cmp.a) || list[0];
  let B = list.find(p => p.id === S.cmp.b) || list[list.length - 1];
  if (A === B) B = list.find(p => p !== A);
  S.cmp = { a: A.id, b: B.id };
  const opt = sel => options(list.map(p => [p.id, fmtDate(p.date) + (p.note ? ' · ' + p.note.slice(0, 20) : '')]), sel);
  return `<div class="card">
    <div class="row2"><label class="f">${T('До', 'Before')}<select data-chg="cmpA">${opt(A.id)}</select></label><label class="f">${T('После', 'After')}<select data-chg="cmpB">${opt(B.id)}</select></label></div>
    <div class="split">
      <img src="${B.imageWebpBase64}" alt="${T('После', 'After')}"><img class="before" src="${A.imageWebpBase64}" alt="${T('До', 'Before')}"><div class="divider"></div>
      <span class="lbl l">${T('До', 'Before')}</span><span class="lbl r">${T('После', 'After')}</span>
      <input type="range" min="0" max="100" value="50" data-inp="split" aria-label="${T('Шторка до / после', 'Before / after slider')}">
    </div>
  </div>`;
}

// 12 недель: среднее значение по логам каждой недели
function weekSeries(get) {
  return [...Array(12)].map((_, i) => {
    const to = shiftDays(-7 * (11 - i)), from = shiftDays(-7 * (11 - i) - 6);
    const sc = Object.values(D.logs).filter(l => l.date >= from && l.date <= to).map(get).filter(v => v != null);
    return { v: sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : null, l: i % 3 === 2 ? (isEn() ? `${parseD(to).getMonth() + 1}/${parseD(to).getDate()}` : `${parseD(to).getDate()}.${pad(parseD(to).getMonth() + 1)}`) : '', t: T('неделя до ', 'week to ') + fmtDate(to) };
  });
}

// Линия оценок 1–5 по неделям: смайлики слева, точки только там, где есть оценка
const FACES = ['😣', '😕', '😐', '🙂', '😍'];
function lineChart(ws, h = 120, axis = true) {
  const W = 300, padL = axis ? 26 : 4, padR = 6, padT = 8, padB = axis ? 18 : 6, n = ws.length;
  const x = i => padL + (W - padL - padR) * i / (n - 1), y = v => padT + (h - padT - padB) * (5 - v) / 4;
  const pts = ws.map((w, i) => w.v != null ? [x(i), y(w.v), w] : null).filter(Boolean);
  const grid = axis ? [1, 2, 3, 4, 5].map(v => `<line x1="${padL}" x2="${W - padR}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="2" y="${y(v) + 5}" class="fc">${FACES[v - 1]}</text>`).join('') : '';
  const lbl = axis ? ws.map((w, i) => w.l ? `<text x="${x(i)}" y="${h - 3}" class="xl" text-anchor="middle">${w.l}</text>` : '').join('') : '';
  const path = pts.length > 1 ? `<polyline points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" class="ln"/>` : '';
  const dots = (axis ? pts : pts.slice(-1)).map(([a, b, w]) => `<circle cx="${a}" cy="${b}" r="${axis ? 4 : 2.5}" class="dt"><title>${esc(w.t)}: ${fmtNum(w.v, 1)}</title></circle>`).join('');
  return `<svg class="line" viewBox="0 0 ${W} ${h}"${axis ? '' : ' preserveAspectRatio="none"'} role="img">${grid}${path}${dots}${lbl}</svg>`;
}
// «было → стало»: первая и последняя оценка за 12 недель
function trend(ws) {
  const v = ws.filter(w => w.v != null);
  if (!v.length) return `<span class="muted small">${T('нет оценок', 'no ratings')}</span>`;
  const a = v[0].v, z = v[v.length - 1].v, d = z - a;
  const arr = v.length < 2 || Math.abs(d) < 0.25 ? '<span class="muted">→</span>' : d > 0 ? '<span class="ok">↑</span>' : '<span class="bad">↓</span>';
  return `<b>${FACES[Math.round(z) - 1]} ${fmtNum(z, 1)}</b> ${arr}${v.length > 1 ? `<span class="muted small"> ${T('было', 'was')} ${fmtNum(a, 1)}</span>` : ''}`;
}

const SHORT = { 'Тонер / эссенция': 'Тонер', 'Актив / сыворотка': 'Сыворотка', 'Несмываемое': 'Несмыв.', 'Термозащита': 'Термо' };
const SHORT_EN = { 'Тонер / эссенция': 'Toner', 'Актив / сыворотка': 'Serum', 'Термозащита': 'Heat prot.', 'Сухой шампунь': 'Dry shamp.', 'Кондиционер': 'Condit.', 'Увлажнение': 'Moisturizer' };
const shortCat = c => isEn() ? SHORT_EN[c] || tr(c) : SHORT[c] || c;
// Шкала: одна полоска — одна баночка, под ней оценки кожи на той же оси времени
function timelineBlock(bs) {
  const rows = bs.filter(b => b.openedDate && ['active', 'empty', 'decluttered'].includes(b.status) && !isGadget(prod(b.productId)));
  if (!rows.length) return '';
  const end = today(), first = rows.map(b => b.openedDate).sort()[0];
  const from = first < shiftDays(-180) ? shiftDays(-180) : first, span = Math.max(30, daysBetween(from, end));
  const x = d => Math.max(0, Math.min(100, daysBetween(from, d) / span * 100));
  const order = AREA_CATS[S.area];
  rows.sort((a, b) => order.indexOf(prod(a.productId).category) - order.indexOf(prod(b.productId).category) || a.openedDate.localeCompare(b.openedDate));
  const months = [];
  for (let d = parseD(from); d <= parseD(end); d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    const m = new Date(d.getFullYear(), d.getMonth(), 1); if (dstr(m) >= from) months.push([x(dstr(m)), monthName(m.getMonth())]);
  }
  const color = b => b.status === 'active' ? 'open' : (b.status === 'decluttered' || b.rating?.rebuy === false || b.rating?.effect <= 2) ? 'bad' : b.rating ? 'good' : 'done';
  const bars = rows.map(b => {
    const p = prod(b.productId), s = bottleStats(b), l = x(b.openedDate), w = Math.max(3, x(b.closedDate || end) - l), c = color(b);
    const txt = `${esc(p.brand || p.name)} · ${s.days ?? 0} ${T('дн', 'd')}${c === 'good' ? ' 👍' : c === 'bad' ? ' 👎' : c === 'open' ? ' →' : ''}`;
    return `<div class="tl-row"><span class="tl-lb">${ico(p.category)}<span>${esc(shortCat(p.category))}</span></span><span class="tl-tr"><i class="tl-br ${c}" style="left:${l}%;width:${w}%">${w > 32 ? txt : ''}</i></span></div>`;
  }).join('');
  const weeks = [];
  for (let d = daysBetween(from, end); d >= 0; d -= 7) {
    const to = shiftDays(-(daysBetween(from, end) - d) ), wf = shiftDays(-(daysBetween(from, end) - d) - 6);
    const sc = Object.values(D.logs).filter(l => l.date >= wf && l.date <= to).map(l => areaScore(l, S.area)).filter(v => v != null);
    if (sc.length) weeks.push([x(to), sc.reduce((a, b) => a + b, 0) / sc.length]);
  }
  return `<h3>${T('Сколько пользовалась', 'How long I used it')}</h3>
  <div class="card tl">
    <div class="tl-ax">${months.filter(([l]) => l < 92).map(([l, t]) => `<span style="left:${l}%">${t}</span>`).join('')}</div>
    ${bars}
    ${weeks.length ? `<div class="tl-sep"></div><div class="tl-row"><span class="tl-lb"><span>${S.area === 'face' ? T('Кожа', 'Skin') : T('Волосы', 'Hair')}</span></span><span class="tl-tr tl-skin">${weeks.map(([l, v]) => `<i style="left:calc(${l}% - 4px);height:${v / 5 * 100}%"></i>`).join('')}</span></div>` : ''}
    <div class="tl-lg"><span><i class="open"></i>${T('открыто', 'open')}</span><span><i class="good"></i>${T('понравилось', 'liked')}</span><span><i class="bad"></i>${T('не подошло', 'didn’t work')}</span></div>
  </div>`;
}

// Сколько обычно хватает баночки в категории + где ты сейчас с открытой
function lastingBlock(bs, bc) {
  const by = {};
  for (const b of bs) {
    const p = prod(b.productId); if (isGadget(p)) continue;
    const c = p.category; by[c] ??= { done: [], open: [] };
    if (b.status === 'empty' && b.openedDate && b.closedDate) by[c].done.push(b);
    if (b.status === 'active' && b.openedDate) by[c].open.push(b);
  }
  const rows = Object.entries(by).filter(([, v]) => v.done.length).map(([c, v]) => {
    const days = v.done.map(b => Math.max(1, daysBetween(b.openedDate, b.closedDate)));
    const avg = Math.round(days.reduce((a, b) => a + b, 0) / days.length);
    const perMonth = v.done.reduce((a, b, i) => a + toBase(b.price, b.currency) / days[i] * 30, 0) / v.done.length;
    return { c, avg, n: v.done.length, perMonth, open: v.open[0] };
  });
  if (!rows.length) return '';
  const max = Math.max(...rows.map(r => r.avg));
  const len = d => d >= 45 ? `${fmtNum(d / 30, 1)} ${T('мес', 'mo')}` : dn(d);
  return `<h3>${T('Сколько хватает', 'How long it lasts')}</h3>
  <div class="card">${AREA_CATS[S.area].map(c => rows.find(r => r.c === c)).filter(Boolean).map(r => {
    let cur = '', note = pcs(r.n);
    if (r.open) {
      const used = daysBetween(r.open.openedDate, today()), f = forecast(r.open);
      const endD = f?.end || shiftDays(r.avg - used), frac = f ? f.frac : Math.min(1, used / r.avg);
      cur = `<i class="cur" style="left:${frac * 100 * r.avg / max}%"></i>`;
      note = daysBetween(today(), endD) <= 14 ? `<span class="warn">${T('закончится', 'runs out')} ~${fmtDate(endD)} · 🛍 ${T('пора купить', 'time to buy')}</span>` : `${T('закончится', 'runs out')} ~${fmtDate(endD)}`;
    }
    return `<div class="last">
      <div class="row">${ico(r.c)}<b class="grow">${esc(tr(r.c))}</b><b>${len(r.avg)}</b></div>
      <div class="last-tr"><i style="width:${r.avg / max * 100}%"></i>${cur}</div>
      <div class="last-sm"><span>${note}</span><span>${money(r.perMonth, bc)}${T('/мес', '/mo')}</span></div>
    </div>`;
  }).join('')}
  <div class="tl-lg"><span><i class="open"></i>${T('обычно хватает', 'usually lasts')}</span><span><i class="curk"></i>${T('где ты сейчас', 'where you are now')}</span></div></div>`;
}

function viewStats() {
  const bc = base(), bs = areaBottles();
  const active = bs.filter(b => b.status === 'active');
  let dayCost = 0;
  for (const b of active) {
    const p = prod(b.productId), s = bottleStats(b);
    if (!p || ['rejected', 'wishlist'].includes(p.status) || !b.price || !b.openedDate) continue;
    // без истории категории считаем, что баночки хватает минимум на 3 месяца
    const per = usesPerDay(b), f = forecast(b), total = f ? f.total : Math.max(s.uses, per * 90);
    if (total) dayCost += toBase(b.price, b.currency) / total * per;
  }
  const now = new Date(), months = [];
  for (let i = 5; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push({ k: `${d.getFullYear()}-${pad(d.getMonth() + 1)}`, l: monthName(d.getMonth()), v: 0 }); }
  for (const b of bs) { const d = b.boughtDate || b.openedDate; const m = d && months.find(x => d.startsWith(x.k)); if (m && b.price) m.v += toBase(b.price, b.currency); }
  const stockSum = bs.filter(b => b.status === 'stock').reduce((a, b) => a + toBase(b.price, b.currency), 0);
  const lost = bs.filter(b => b.status === 'decluttered' || prod(b.productId)?.status === 'rejected').reduce((a, b) => a + toBase(b.price, b.currency), 0);


  const weeks = weekSeries(l => areaScore(l, S.area));
  const map = bs.filter(b => ['active', 'empty', 'decluttered'].includes(b.status) && b.price && !isGadget(prod(b.productId))).map(b => {
    const s = bottleStats(b), d = Math.max(14, s.days || 0);
    return { b, p: prod(b.productId), r: b.rating, month: toBase(b.price, b.currency) / d * 30 };
  });
  const rated = map.filter(x => x.r).sort((a, b) => b.r.effect - a.r.effect || a.month - b.month);
  const unrated = map.filter(x => !x.r && x.b.status === 'active').length;
  const verdict = r => r.effect >= 4 && r.value >= 4 ? ['approved', '👍'] : r.effect <= 2 ? ['rejected', '👎'] : r.value <= 2 ? ['testing', '💸'] : ['archive', '🤷'];
  const photos = photosOf(S.area);

  return `
  ${areaSwitch()}
  ${header(T('Аналитика', 'Insights'))}
  ${weeklyCard()}
  <div class="seg">${Object.keys(CUR).map(c => `<button data-act="base" data-v="${c}" class="${bc === c ? 'on' : ''}">${CUR[c]}</button>`).join('')}</div>

  <div class="card money">
    <small class="muted">💸 ${T('Уход в месяц', 'Care per month')}</small><b>${money(dayCost * 30, bc)}</b><span class="muted small">${money(dayCost, bc)} ${T('в день', 'a day')}</span>
  </div>
  <div class="minis"><div class="card"><small class="muted">📦 ${T('В запасе', 'In stock')}</small><b>${money(stockSum, bc)}</b></div><div class="card"><small class="muted">🗑 ${T('Впустую', 'Wasted')}</small><b>${money(lost, bc)}</b></div></div>

  <h3>${T('Что работает', 'What works')}</h3>
  <div class="card">
    ${AREA_CATS[S.area].filter(c => rated.some(x => x.p.category === c)).map(c => `<div class="catgroup"><div class="cathead">${ico(c)}<b>${esc(tr(c))}</b></div>
      ${rated.filter(x => x.p.category === c).map(x => { const [k, t] = verdict(x.r); return `<div class="rank"><span class="grow">${fullName(x.p)}<br>${stars(x.r.effect)}</span><span class="muted small">${money(x.month, bc)}${T('/мес', '/mo')}</span><span class="pill ${k}">${t}</span></div>`; }).join('')}</div>`).join('') || `<p class="muted small">${T('Нет оценок', 'No ratings yet')}</p>`}
    ${unrated ? `<p class="muted small" style="margin-top:8px">⭐ ${T('Без оценки', 'Not rated')}: ${unrated}</p>` : ''}
  </div>

  <h3>${T('Покупки', 'Purchases')}</h3>
  <div class="card">${barChart(months, v => fmtNum(v, 0), true)}<p class="muted small" style="text-align:right">${CUR[bc]}</p></div>

  <h3>${S.area === 'face' ? T('Кожа по неделям', 'Skin by week') : T('Волосы по неделям', 'Hair by week')}</h3>
  <div class="card"><div class="row"><b class="lbl grow" style="margin:0">${T('В целом', 'Overall')}</b>${trend(weeks)}</div>${lineChart(weeks)}
    ${metricsOf(S.area).map(c => { const ws = weekSeries(l => l.week?.[S.area]?.metrics?.[c]);
      return `<div class="mini"><span class="mname">${esc(tr(METRIC[c]))}</span>${lineChart(ws, 34, false)}<span class="mtr">${trend(ws)}</span></div>`; }).join('')}
  </div>

  <h3>${T('До / после', 'Before / after')}</h3>
  ${photos.length >= 2 ? compareBlock(photos) : ''}
  ${photos.length ? `<div class="grid">${[...photos].reverse().map(p => `<figure class="ph"><img src="${p.imageWebpBase64}" alt="" loading="lazy"><span>${fmtDate(p.date)}</span><button data-act="delPhoto" data-id="${p.id}" aria-label="${T('Удалить фото', 'Delete photo')}">✕</button></figure>`).join('')}</div>` : ''}
  <button class="btn block" data-act="addPhoto" style="margin:10px 0 4px">📷 ${T('Фото', 'Photo')}</button>

  ${timelineBlock(bs)}
  ${lastingBlock(bs, bc)}

  <p class="disclaimer" style="margin-top:20px">${T('Подсказки — не медицинский совет', 'Tips are not medical advice')}</p>`;
}

// ---------- модальные окна ----------
const cb = (name, value, label, checked, type = 'checkbox') =>
  `<label><input type="${type}" name="${name}" value="${esc(value)}" ${checked ? 'checked' : ''}><span>${esc(label)}</span></label>`;
const options = (list, sel) => list.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(sel) ? 'selected' : ''}>${esc(t)}</option>`).join('');
const catOpts = area => AREA_CATS[area].map(c => [c, tr(c)]);
const sheetHead = title => `<div class="sheet-head"><h2>${title}</h2><button type="button" class="btn sm ghost" data-act="close">${T('Закрыть', 'Close')}</button></div>`;
const paoOpts = () => [...[3, 6, 9, 12, 18, 24].map(n => [String(n), `${n} ${T('мес', 'mo')}`]), ['', T('не указан', 'not set')]];
const curOpts = () => Object.keys(CUR).map(c => [c, `${c} ${CUR[c]}`]);

function viewAdd() {
  const m = S.modal, ex = m.mode === 'existing', dest = m.dest || 'active', pre = m.pre || {};
  const destRow = `<div class="cbchips">${Object.entries(dests()).filter(([v]) => !ex || v !== 'wish').map(([v, t]) => `<label><input type="radio" name="dest" value="${v}" ${v === dest ? 'checked' : ''} data-chg="dest"><span>${t}</span></label>`).join('')}</div>`;
  const productFields = `
    <label class="f">${T('Название', 'Name')} *<input name="name" required data-chg="nameDetect" placeholder="${T('Например, Niacinamide 10%', 'e.g. Niacinamide 10%')}" value="${esc(pre.name || '')}"></label>
    <div class="row2">
      <label class="f">${T('Бренд', 'Brand')}<input name="brand" list="brandList" placeholder="The Ordinary" value="${esc(pre.brand || '')}"></label>
      <label class="f">${T('Категория', 'Category')}<select name="category">${options(catOpts(S.area), pre.category || AREA_DEFAULT_CAT[S.area])}</select></label>
    </div>
    <datalist id="brandList">${[...new Set([...D.products.map(p => p.brand).filter(Boolean), ...BRANDS])].filter(b => !isEn() || !/[а-яё]/i.test(b)).map(b => `<option value="${esc(b)}">`).join('')}</datalist>
    ${dest === 'wish' ? `
    <label class="f">${T('Примерная цена', 'Approx. price')}, ${CUR[base()]}<input name="wishPrice" type="number" inputmode="decimal" min="0" placeholder="0"></label>
    <label class="f">${T('Зачем хочу', 'Why I want it')}<input name="wishNote" placeholder="${T('Для чего, кто посоветовал', 'What for, who recommended it')}"></label>` : `
    ${activesPicker(S.area, pre.actives || [])}
    <label class="f">${T('Как часто', 'How often')}<select name="frequency">${options(Object.entries(freqs()), pre.frequency || 'daily')}</select></label>
    <fieldset><legend>${T('Дни недели (для «по дням недели»)', 'Weekdays (for “on set weekdays”)')}</legend><div class="cbchips">${week().map(([v, t]) => cb('days', v, t)).join('')}</div></fieldset>
    ${S.area === 'hair' ? '' : `<fieldset><legend>${T('Время', 'Time')}</legend><div class="cbchips">${cb('tod', 'morning', T('☀︎ Утро', '☀︎ Morning'), (pre.timeOfDay || []).includes('morning'))}${cb('tod', 'evening', T('☾ Вечер', '☾ Evening'), (pre.timeOfDay || []).includes('evening'))}</div></fieldset>`}
    <label class="check-line"><input type="checkbox" name="fridge"> ${T('Хранить в холодильнике', 'Keep in the fridge')}</label>`}`;
  const own = D.products.filter(p => p.area === S.area && p.status !== 'rejected');
    return `${sheetHead(`${T('Добавить', 'Add')} · ${tr(AREAS[S.area]).toLowerCase()}`)}
  ${own.length ? `<div class="seg">
    <button type="button" data-act="addMode" data-v="new" class="${!ex ? 'on' : ''}">${T('Новое средство', 'New product')}</button>
    <button type="button" data-act="addMode" data-v="existing" class="${ex ? 'on' : ''}">${T('Уже было', 'Had it before')}</button></div>` : ''}
  <form data-form="add" class="form">
    <fieldset><legend>${T('Куда', 'Where')}</legend>${destRow}</fieldset>
    ${ex ? `<label class="f">${T('Средство', 'Product')}<select name="productId">${options(own.sort((a, b) => a.name.localeCompare(b.name)).map(p => [p.id, `${p.brand ? p.brand + ' — ' : ''}${p.name}`]), m.productId)}</select></label>` : productFields}
    ${dest !== 'wish' ? `<div class="section">
      <div class="row2">
        <label class="f">${T('Цена', 'Price')}<input name="price" type="number" inputmode="decimal" step="0.01" min="0" placeholder="0" value="${pre.price ?? ''}"></label>
        <label class="f">${T('Валюта', 'Currency')}<select name="currency">${options(curOpts(), pre.currency || base())}</select></label>
      </div>
      <div class="row2">
        <label class="f">${T('Объём', 'Size')}<input name="volume" type="number" inputmode="decimal" step="0.1" min="0" placeholder="30" value="${pre.volume ?? ''}"></label>
        <label class="f">${T('Ед.', 'Unit')}<select name="unit">${options(unitOpts(), pre.unit || 'ml')}</select></label>
      </div>
      <div class="row2">
        <label class="f">${T('Куплено', 'Bought')}<input name="boughtDate" type="date" value="${today()}"></label>
        ${dest !== 'stock' ? `<label class="f">${T('Открыто', 'Opened')}<input name="openedDate" type="date" value="${today()}"></label>` : '<span></span>'}
      </div>
      ${dest === 'empty' ? `<div class="row2"><label class="f">${T('Закончилось', 'Finished')}<input name="closedDate" type="date" value="${today()}"></label><span></span></div>` : ''}
      <div class="row2">
        <label class="f">${T('После вскрытия (12M)', 'After opening (12M)')}<select name="pao">${options(paoOpts(), '12')}</select></label>
        <label class="f">${T('Годен до', 'Expires')}<input name="expiryDate" type="date"></label>
      </div>
      <label class="f">${T('Фото баночки (необязательно)', 'Photo (optional)')}<input name="photo" type="file" accept="image/*"></label>
    </div>` : ''}
    <button class="btn primary block" type="submit">${T('Сохранить', 'Save')}</button>
  </form>`;
}

function viewEdit() {
  const p = prod(S.modal.productId), b = S.modal.bottleId && bottle(S.modal.bottleId), g = isGadget(p);
  const bf = !b ? '' : `<div class="section">
      <div class="row2">
        <label class="f">${T('Цена', 'Price')}<input name="price" type="number" inputmode="decimal" step="0.01" min="0" value="${b.price || ''}"></label>
        <label class="f">${T('Валюта', 'Currency')}<select name="currency">${options(curOpts(), b.currency || base())}</select></label>
      </div>
      ${g ? '' : `<div class="row2">
        <label class="f">${T('Объём', 'Size')}<input name="volume" type="number" inputmode="decimal" step="0.1" min="0" value="${b.volume || ''}"></label>
        <label class="f">${T('Ед.', 'Unit')}<select name="unit">${options(unitOpts(), b.unit || 'ml')}</select></label>
      </div>`}
      <div class="row2">
        <label class="f">${T('Куплено', 'Bought')}<input name="boughtDate" type="date" value="${esc(b.boughtDate || '')}"></label>
        ${b.status === 'stock' ? '<span></span>' : `<label class="f">${T('Открыто', 'Opened')}<input name="openedDate" type="date" value="${esc(b.openedDate || '')}"></label>`}
      </div>
      ${['empty', 'decluttered'].includes(b.status) ? `<div class="row2"><label class="f">${T('Закончилось', 'Finished')}<input name="closedDate" type="date" value="${esc(b.closedDate || '')}"></label><span></span></div>` : ''}
      ${g ? '' : `<div class="row2">
        <label class="f">${T('После вскрытия', 'After opening')}<select name="pao">${options(paoOpts(), b.paoMonths ?? '')}</select></label>
        <label class="f">${T('Годен до', 'Expires')}<input name="expiryDate" type="date" value="${esc(b.expiryDate || '')}"></label>
      </div>`}
    </div>`;
  return `${sheetHead(T('Изменить', 'Edit'))}
  <form data-form="edit" class="form">
    <label class="f">${T('Название', 'Name')}<input name="name" required value="${esc(p.name)}"></label>
    <div class="row2">
      <label class="f">${T('Бренд', 'Brand')}<input name="brand" value="${esc(p.brand)}"></label>
      <label class="f">${T('Категория', 'Category')}<select name="category">${options(catOpts(p.area), p.category)}</select></label>
    </div>
    <label class="f">${T('Как часто', 'How often')}<select name="frequency">${options(Object.entries(freqs()), p.frequency)}</select></label>
    <fieldset><legend>${T('Дни недели (для «по дням недели»)', 'Weekdays (for “on set weekdays”)')}</legend><div class="cbchips">${week().map(([v, t]) => cb('days', v, t, p.scheduleDays.includes(v))).join('')}</div></fieldset>
    ${p.area === 'hair' ? '' : `<fieldset><legend>${T('Время', 'Time')}</legend><div class="cbchips">${cb('tod', 'morning', T('☀︎ Утро', '☀︎ Morning'), p.timeOfDay.includes('morning'))}${cb('tod', 'evening', T('☾ Вечер', '☾ Evening'), p.timeOfDay.includes('evening'))}</div></fieldset>`}
    ${activesPicker(p.area, p.actives)}
    <label class="check-line"><input type="checkbox" name="fridge" ${p.keepInFridge ? 'checked' : ''}> ${T('Хранить в холодильнике', 'Keep in the fridge')}</label>
    ${bf}
    <button class="btn primary block" type="submit">${T('Сохранить', 'Save')}</button>
    <button class="btn ghost danger block" type="button" data-act="delProduct" data-id="${p.id}">🗑 ${T('Удалить совсем', 'Delete for good')}</button>
  </form>`;
}

function viewVerdict() {
  const p = prod(S.modal.productId);
  return `${sheetHead(T('Оставляем?', 'Keep it?'))}
  <p class="muted" style="margin-bottom:14px">${esc(p.brand)}${p.brand ? ' — ' : ''}${esc(p.name)}</p>
  <form data-form="verdict" class="form">
    <div class="cbchips">${cb('status', 'approved', T('✓ Да, работает', '✓ Yes, it works'), true, 'radio')}${cb('status', 'rejected', T('✕ Нет', '✕ No'), false, 'radio')}</div>
    <fieldset><legend>${T('Если нет, почему', 'If not, why')}</legend><div class="cbchips">${REJECT_TAGS.map(t => cb('tags', t, tr(t), p.rejectionTags.includes(t))).join('')}</div></fieldset>
    <label class="f">${T('Заметка', 'Note')}<textarea name="note" rows="3" placeholder="${T('Что заметила', 'What you noticed')}">${esc(p.verdictNote)}</textarea></label>
    <button class="btn primary block" type="submit">${T('Сохранить', 'Save')}</button>
  </form>`;
}

// Поиск цен: открываем магазины с готовым запросом «бренд + название»
const SHOPS_EN = [
  ['Google Shopping', q => `https://www.google.com/search?tbm=shop&q=${q}`],
  ['Amazon', q => `https://www.amazon.com/s?k=${q}`],
  ['iHerb', q => `https://www.iherb.com/search?kw=${q}`],
  ['YesStyle', q => `https://www.yesstyle.com/en/list.html?q=${q}`],
  ['Sephora', q => `https://www.sephora.com/search?keyword=${q}`],
  ['Ulta', q => `https://www.ulta.com/search?search=${q}`],
];
const SHOPS = [
  ['Google Покупки', q => `https://www.google.com/search?tbm=shop&q=${q}`],
  ['Shopee', q => `https://shopee.co.th/search?keyword=${q}`],
  ['Lazada', q => `https://www.lazada.co.th/catalog/?q=${q}`],
  ['iHerb', q => `https://www.iherb.com/search?kw=${q}`],
  ['Ozon', q => `https://www.ozon.ru/search/?text=${q}`],
  ['Золотое Яблоко', q => `https://goldapple.ru/catalogsearch/result?q=${q}`],
];
function viewPrices() {
  const p = prod(S.modal.productId), q = encodeURIComponent(`${p.brand} ${p.name}`.trim());
  const paid = D.bottles.filter(b => b.productId === p.id && b.price).map(b => money(b.price, b.currency));
  return `${sheetHead(T('Где купить', 'Where to buy'))}
  <p class="muted" style="margin-bottom:14px">${fullName(p)}${paid.length ? `<br><span class="small">${T('Ты платила', 'You paid')}: ${paid.join(', ')}</span>` : ''}</p>
  <div class="shops">${(isEn() ? SHOPS_EN : SHOPS).map(([t, u]) => `<a class="btn block" href="${u(q)}" target="_blank" rel="noopener">${t} ↗</a>`).join('')}</div>`;
}
const PACKS = ['Пипетка', 'Помпа-дозатор', 'Airless-флакон', 'Баночка', 'Туба', 'Спрей', 'Флакон с отверстием', 'Пенка-дозатор', 'Стик', 'Роллер', 'Ампулы / саше'];
const TEXTURES = ['Вода', 'Гель', 'Эмульсия', 'Сыворотка', 'Крем', 'Плотный крем', 'Масло', 'Бальзам', 'Пенка', 'Мусс'];

function viewRate() {
  const b = bottle(S.modal.bottleId), p = prod(b.productId), r = b.rating || {};
  const row = (name, val) => `<div class="cbchips">${[1, 2, 3, 4, 5].map(n => cb(name, n, '★'.repeat(n), val === n, 'radio')).join('')}</div>`;
  return `${sheetHead(T('Оценка баночки', 'Rate this product'))}
  <p class="muted" style="margin-bottom:14px">${esc(p.brand)}${p.brand ? ' — ' : ''}${esc(p.name)}</p>
  <form data-form="rate" class="form">
    <fieldset><legend>${T('Эффект', 'Results')}</legend>${row('effect', r.effect ?? 4)}</fieldset>
    <fieldset><legend>${T('Цена / качество', 'Value for money')}</legend>${row('value', r.value ?? 4)}</fieldset>
    <fieldset><legend>${T('Текстура (нравится?)', 'Texture (like it?)')}</legend>${row('texture', r.texture ?? b.first?.texture ?? 0)}</fieldset>
    <fieldset><legend>${T('Какая текстура', 'Texture type')}</legend><div class="cbchips">${TEXTURES.map(t => cb('textureType', t, tr(t), r.textureType === t, 'radio')).join('')}</div></fieldset>
    <fieldset><legend>${T('Удобство упаковки', 'Packaging (handy?)')}</legend>${row('pack', r.pack ?? b.first?.pack ?? 0)}</fieldset>
    <fieldset><legend>${T('Упаковка', 'Packaging')}</legend><div class="cbchips">${PACKS.map(t => cb('packType', t, tr(t), r.packType === t, 'radio')).join('')}</div></fieldset>
    <fieldset><legend>${T('Куплю снова?', 'Buy again?')}</legend><div class="cbchips">${cb('rebuy', 'yes', T('Да', 'Yes'), r.rebuy !== false, 'radio')}${cb('rebuy', 'no', T('Нет', 'No'), r.rebuy === false, 'radio')}</div></fieldset>
    ${b.status !== 'active' ? `<label class="f">${T('Закончилось', 'Finished')}<input name="closedDate" type="date" value="${esc(b.closedDate || today())}"></label>` : ''}
    <label class="f">${T('Заметка', 'Note')}<input name="note" value="${esc(r.note || '')}" placeholder="${T('Например: хватило на 4 месяца, поры меньше', 'e.g. lasted 4 months, smaller pores')}"></label>
    ${b.status !== 'active' && !isGadget(p) && !bPhoto(b.id, 'after') ? `<label class="f">${T('Фото «после»', '“After” photo')}${bPhoto(b.id, 'before') ? T(' — покажу рядом с «до»', ' — shown next to “before”') : ''}<input name="after" type="file" accept="image/*"></label>` : ''}
    <button class="btn primary block" type="submit">${T('Сохранить', 'Save')}</button>
  </form>`;
}

function viewProfile() {
  const area = S.area, pr = profile(area) || {}, c = D.settings.cycle || {};
  const q = ([key, title, mode, list]) => `<fieldset><legend>${tr(title)}</legend><div class="cbchips">${list.map(v =>
    cb(key, v, trProfile(v), mode === 'one' ? pr[key] === v : (pr[key] || []).includes(v), mode === 'one' ? 'radio' : 'checkbox')).join('')}</div></fieldset>`;
  return `${sheetHead(`${T('Анкета', 'About you')} · ${tr(AREAS[area]).toLowerCase()}`)}
  <form data-form="profile" class="form">
    ${PROFILE[area].map(q).join('')}
    <label class="f">${T('Возраст', 'Age')}<input name="age" type="number" inputmode="numeric" min="10" max="100" value="${esc(D.settings.age || '')}"></label>
    ${commonOf(area).map(q).join('')}
    <label class="f">${T('Аллергии', 'Allergies')}<input name="allergies" value="${esc(pr.allergies || '')}" placeholder="${T('Например: эфирные масла', 'e.g. essential oils')}"></label>
    <label class="f">${T('Лекарства и добавки', 'Medications & supplements')}<input name="meds" value="${esc(pr.meds || '')}" placeholder="${area === 'hair' ? T('Например: миноксидил, биотин, железо', 'e.g. minoxidil, biotin, iron') : T('Например: изотретиноин, железо', 'e.g. isotretinoin, iron')}"></label>
    ${area === 'hair' ? '' : `<div class="section"><b class="lbl">${T('Цикл', 'Cycle')}</b>
      <div class="row2">
        <label class="f">${T('Начало месячных', 'Period started')}<input name="cycleStart" type="date" value="${esc(c.start || '')}"></label>
        <label class="f">${T('Цикл, дней', 'Cycle, days')}<input name="cycleLen" type="number" inputmode="numeric" min="20" max="45" value="${esc(c.len || 28)}"></label>
      </div>
    </div>`}
    <button class="btn primary block" type="submit">${T('Сохранить', 'Save')}</button>
  </form>`;
}

const schedText = p => p.frequency === 'sos' ? T('когда нужно', 'as needed')
  : `${p.area === 'hair' ? HAIR_SECTIONS[hairSection(p)].split(' ')[0] : p.timeOfDay.map(t => t === 'morning' ? '☀️' : '🌙').join('')} ${p.frequency === 'daily' ? T('каждый день', 'every day') : week().filter(([v]) => p.scheduleDays.includes(v)).map(([, t]) => t).join(' ')}`;
const firstLine = f => f ? `<div class="ratings"><span>🧴 ${stars(f.texture)}</span><span>📦 ${stars(f.pack)}</span><span>${f.irritation ? `<b class="bad">⚠️ ${T('раздражение', 'irritation')}</b>` : T('🙂 без раздражения', '🙂 no irritation')}</span></div>` : '';

// последние 5 недель: нажатие на день — пользовалась / нет
function daysBlock(b) {
  if (!b.openedDate) return '';
  const end = b.closedDate || today(), monday = d => { const x = parseD(d); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };
  const start = monday(end); start.setDate(start.getDate() - 28);
  const cells = [];
  for (let d = new Date(start); cells.length < 35; d.setDate(d.getDate() + 1)) {
    const ds = dstr(d), off = ds < b.openedDate || ds > end;
    cells.push(off ? `<span class="day off">${d.getDate()}</span>`
      : `<button class="day ${usedOn(b, ds) ? 'on' : ''} ${ds === today() ? 'now' : ''}" data-act="day" data-id="${b.id}" data-v="${ds}">${d.getDate()}</button>`);
  }
  return `<h3>${T('Дни', 'Days')}</h3><div class="cal">${week().map(([, t]) => `<small>${t}</small>`).join('')}${cells.join('')}</div>`;
}

function viewCard() {
  const b = bottle(S.modal.bottleId), p = prod(b.productId), s = bottleStats(b), r = b.rating, f = forecast(b), g = isGadget(p);
  const active = b.status === 'active';
  return `${sheetHead('')}
  <div class="row card-head">${item(p)}</div>
  ${meta([schedText(p), b.price ? '💰 ' + money(b.price, b.currency) : '', b.volume ? `${fmtNum(b.volume, 1)} ${unitName(b.unit)}` : '',
    s.days != null ? '📅 ' + dn(s.days) : '', s.uses ? `🔁 ${times(s.uses)}` : '', s.cpu ? money(s.cpu, b.currency) + T('/раз', '/use') : '',
    active && f?.end ? '🛍 ~' + fmtDate(f.end) : '', ['active', 'stock'].includes(b.status) ? left(s) : ''])}
  ${p.actives.length ? `<div class="meta">${p.actives.map(a => `<span class="chip">${esc(tr(a))}</span>`).join('')}</div>` : ''}
  ${g ? '' : b.first ? `<h3>${T('Первое впечатление', 'First impression')}</h3>${firstLine(b.first)}` : active ? `<button class="btn block" data-act="first" data-id="${b.id}" style="margin-top:14px">✨ ${T('Первое впечатление', 'First impression')}</button>` : ''}
  ${r ? `<h3>${T('Итог', 'Verdict')}</h3><div class="ratings"><span>✨ ${stars(r.effect)}</span><span>💰 ${stars(r.value)}</span><span>${r.rebuy ? T('↻ куплю снова', '↻ would rebuy') : T('✕ не куплю', '✕ won’t rebuy')}</span></div>${r.texture || r.pack || r.textureType || r.packType ? `<div class="ratings">${r.texture ? `<span>🧴 ${stars(r.texture)}</span>` : ''}${r.pack ? `<span>📦 ${stars(r.pack)}</span>` : ''}${[r.textureType, r.packType].filter(Boolean).map(t => `<span>${esc(tr(t))}</span>`).join('')}</div>` : ''}${r.note ? `<p class="muted small">${esc(r.note)}</p>` : ''}` : ''}
  ${daysBlock(b)}
  ${pairBlock(b)}
  <div class="actions">
    ${active && !g ? iconBtn('empty', b.id, '✓', T('Закончилось', 'Finished'), 'primary') : ''}
    ${g ? '' : iconBtn('rate', b.id, '⭐', active || r ? '' : T('Оценить', 'Rate'))}
    ${['empty', 'decluttered'].includes(b.status) ? iconBtn('restore', b.id, '↩', T('На полку', 'To shelf')) : ''}
    ${iconBtn('editFromCard', b.id, '✏️', '')}
    ${g ? '' : iconBtn('prices', p.id, '🔎', '')}
    ${active ? iconBtn('declutter', b.id, '🗄', '') : ''}
    ${iconBtn('delBottle', b.id, '🗑', '')}
  </div>`;
}

function viewFirst() {
  const b = bottle(S.modal.bottleId), p = prod(b.productId), f = b.first || {};
  const row = (name, val) => `<div class="cbchips">${[1, 2, 3, 4, 5].map(n => cb(name, n, '★'.repeat(n), val === n, 'radio')).join('')}</div>`;
  return `${sheetHead(T('Первое впечатление', 'First impression'))}
  <div class="row" style="margin-bottom:14px">${item(p)}</div>
  <form data-form="first" class="form">
    <fieldset><legend>🧴 ${T('Текстура', 'Texture')}</legend>${row('texture', f.texture ?? 4)}</fieldset>
    <fieldset><legend>📦 ${T('Упаковка', 'Packaging')}</legend>${row('pack', f.pack ?? 4)}</fieldset>
    <fieldset><legend>${T('Раздражение', 'Irritation')}</legend><div class="cbchips">${cb('irr', 'no', T('🙂 Нет', '🙂 No'), !f.irritation, 'radio')}${cb('irr', 'yes', T('⚠️ Есть', '⚠️ Yes'), !!f.irritation, 'radio')}</div></fieldset>
    <label class="f">${T('Заметка', 'Note')}<input name="note" value="${esc(f.note || '')}"></label>
    <button class="btn primary block" type="submit">${T('Сохранить', 'Save')}</button>
  </form>`;
}

// Обратная связь: письмо с уже вписанной версией и устройством (сервера у приложения нет)
const APP_VERSION = '17';
const FEEDBACK_EMAIL = 'beautytd2022@gmail.com';
function feedbackHref() {
  const ua = navigator.userAgent, dev = /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'other';
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone ? T('с экрана «Домой»', 'home screen app') : T('в браузере', 'in browser');
  const subject = T('Cosmetic Tracker — отзыв', 'Cosmetic Tracker — feedback');
  const body = T('Что случилось или что хочется улучшить:\n\n\nЧто делала перед этим:\n\n\n', 'What went wrong or what could be better:\n\n\nWhat you did right before:\n\n\n')
    + `---\n${T('Версия', 'Version')}: ${APP_VERSION} · ${dev} · ${standalone} · ${getLang()} · ${today()}`;
  return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function viewSettings() {
  const r = D.settings.rates, last = D.settings.lastBackup;
  const prof = area => { const pr = profile(area); return `<div class="row set-row">${area === 'face' ? '🙂' : '💇‍♀️'}<span class="grow small">${pr ? esc([...PROFILE[area], ...commonOf(area)].map(([k]) => pr[k]).flat().filter(Boolean).slice(0, 5).map(trProfile).join(' · ')) : `<span class="muted">${T('Не заполнена', 'Not filled in')}</span>`}</span><button class="btn sm" data-act="profileOf" data-v="${area}">✏️</button></div>`; };
  return `${sheetHead(T('Настройки', 'Settings'))}
  <h3>Language · Язык</h3>
  <div class="seg">${[['ru', 'Русский'], ['en', 'English']].map(([v, t]) => `<button data-act="lang" data-v="${v}" class="${getLang() === v ? 'on' : ''}">${t}</button>`).join('')}</div>
  <h3>${T('Анкета', 'About you')}</h3>
  <div class="card">${prof('face')}${prof('hair')}</div>
  <h3>${T('Копия данных', 'Backup')}</h3>
  <div class="card">
    <div class="actions" style="margin-top:0"><button class="btn primary" data-act="export">💾 ${T('Сохранить', 'Save')}</button><button class="btn" data-act="import">${T('Восстановить', 'Restore')}</button></div>
    <p class="muted small" style="margin-top:8px">${last ? '✓ ' + fmtDate(last) : T('Ещё не было', 'Not yet')}</p>
  </div>
  <h3>${T('Обратная связь', 'Feedback')}</h3>
  <div class="card">
    <p class="muted small" style="margin-bottom:10px">${T('Что-то не работает, неудобно или чего-то не хватает? Напиши — читаю всё.', 'Something broken, awkward or missing? Tell me — I read everything.')}</p>
    <a class="btn primary block" href="${feedbackHref()}">✉️ ${T('Написать, что не так', 'Send feedback')}</a>
  </div>
  <h3>${T('Курс', 'Exchange rates')}</h3>
  <div class="card">
    <div class="rate">1 $ = <input type="number" inputmode="decimal" step="0.01" min="0.01" value="${r.THB}" data-chg="rate" data-cur="THB"> ฿</div>
    <div class="rate">1 $ = <input type="number" inputmode="decimal" step="0.01" min="0.01" value="${r.RUB}" data-chg="rate" data-cur="RUB"> ₽</div>
  </div>`;
}

function viewPhotoAdd() {
  const m = S.modal, b = m.bottleId && bottle(m.bottleId);
  if (b) return `${sheetHead(T('Фото «до»', '“Before” photo'))}
  <p class="muted" style="margin-bottom:6px">${esc(productOfBottle(b.id).name)}</p>
  <form data-form="photo" class="form">
    <label class="f">${T('Фото', 'Photo')}<input type="file" name="file" accept="image/*" required></label>
    <input type="hidden" name="date" value="${today()}">
    <button class="btn primary block" type="submit">${T('Сохранить', 'Save')}</button>
    <button class="btn ghost block" type="button" data-act="close" style="margin-top:8px">${T('Пропустить', 'Skip')}</button>
  </form>`;
  return `${sheetHead(`${T('Фото', 'Photo')} · ${tr(AREAS[S.area]).toLowerCase()}`)}
  <form data-form="photo" class="form">
    <label class="f">${T('Фото', 'Photo')} *<input type="file" name="file" accept="image/*" required></label>
    <label class="f">${T('Дата', 'Date')}<input type="date" name="date" value="${today()}" required></label>
    <label class="f">${T('Заметка', 'Note')}<input name="note" placeholder="${T('Например: 4 недели ретинола', 'e.g. 4 weeks of retinol')}"></label>
    <p class="muted small" style="margin-bottom:12px">${T('Фото хранится только в телефоне. Для честного сравнения снимай в одном месте, при том же свете и ракурсе.', 'Photos stay on your phone only. For a fair comparison, shoot in the same spot, light and angle.')}</p>
    <button class="btn primary block" type="submit">${T('Сохранить', 'Save')}</button>
  </form>`;
}

function viewModal() {
  const views = { add: viewAdd, edit: viewEdit, verdict: viewVerdict, rate: viewRate, profile: viewProfile, photo: viewPhotoAdd, settings: viewSettings, card: viewCard, first: viewFirst, prices: viewPrices };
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
  const oz = !v && take(new RegExp(NUM + '\\s*(fl\\.?\\s*oz|oz)' + END, 'i'));
  if (oz) { pre.volume = Math.round(parseFloat(oz[1].replace(',', '.')) * 29.57); pre.unit = 'ml'; }
  const brands = [...new Set([...D.products.map(p => p.brand).filter(Boolean), ...BRANDS])].sort((a, b) => b.length - a.length);
  const low = s.toLowerCase();
  const br = brands.find(b => low.includes(b.toLowerCase()));
  if (br) { pre.brand = br; const i = low.indexOf(br.toLowerCase()); s = s.slice(0, i) + ' ' + s.slice(i + br.length); }
  const cat = CAT_WORDS[S.area].find(([, re]) => re.test(text));
  if (cat) pre.category = cat[0];
  pre.actives = detectActives(text, S.area);
  const name = s.replace(/\s+/g, ' ').trim();
  pre.name = name ? name[0].toUpperCase() + name.slice(1) : (cat ? cat[0] : '');
  return pre;
}

// ---------- фото ----------
function loadImg(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(T('Не удалось открыть фото', 'Couldn’t open the photo'))); };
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

async function toggleSkip(id) {
  const l = getLog(today()), key = slot() + 'Skip', i = l[key].indexOf(id);
  i >= 0 ? l[key].splice(i, 1) : l[key].push(id);
  await saveLog(l); render();
}

async function toggleUse(id) {
  const l = getLog(today()), key = slot() + 'BottleIds', b = bottle(id);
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
  hairSec: el => { S.hairSec = el.dataset.v; render(); },
  toggle: (el, id) => toggleUse(id),
  skip: (el, id) => toggleSkip(id),
  allDone: async () => {
    const l = getLog(today()), ids = shelfLists(new Date().getDay()).main.map(b => b.id);
    l[slot() + 'Skip'] = l[slot() + 'Skip'].filter(id => !ids.includes(id));
    await saveLog(l); render(); toast(T('Весь уход сделан', 'All done'));
  },
  openList: () => { S.openList = !S.openList; render(); },
  reactive: async () => { await updateLog(l => { l.skinMetrics.reactive = !l.skinMetrics.reactive; }); render(); },
  ctx: async el => {
    const t = el.dataset.v;
    await updateLog(l => { const i = l.contextTags.indexOf(t); i >= 0 ? l.contextTags.splice(i, 1) : l.contextTags.push(t); });
    render();
  },
  archCat: el => { S.archCat = el.dataset.v; render(); },
  add: el => openModal({ type: 'add', mode: 'new', dest: el.dataset.dest || 'active', pre: el.dataset.cat ? { category: el.dataset.cat } : {} }),
  addMode: el => { S.modal.mode = el.dataset.v; if (S.modal.mode === 'existing' && S.modal.dest === 'wish') S.modal.dest = 'active'; render(); },
  rebuy: (el, id) => openModal({ type: 'add', mode: 'existing', productId: id, dest: 'stock' }),
  bought: (el, id) => openModal({ type: 'add', mode: 'existing', productId: id, dest: 'active' }),
  verdict: (el, id) => openModal({ type: 'verdict', productId: id }),
  rate: (el, id) => openModal({ type: 'rate', bottleId: id }),
  prices: (el, id) => openModal({ type: 'prices', productId: id }),
  edit: (el, id) => openModal({ type: 'edit', bottleId: id, productId: bottle(id).productId }),
  card: (el, id) => openModal({ type: 'card', bottleId: id }),
  day: async (el, id) => { await toggleDay(bottle(id), el.dataset.v); render(); },
  editFromCard: (el, id) => openModal({ type: 'edit', bottleId: id, productId: bottle(id).productId, back: 'card' }),
  first: (el, id) => openModal({ type: 'first', bottleId: id }),
  backupLater: async () => { await setSetting('backupSnooze', today()); render(); },
  parse: () => {
    const t = document.querySelector('[data-quick]').value.trim();
    if (!t) { toast(T('Напиши или надиктуй строку', 'Type or dictate a line')); return; }
    S.modal.pre = parseQuick(t); S.modal.quickText = t; render(); toast(T('Проверь поля', 'Check the fields'));
  },
  weekOpen: () => { S.weekOpen = true; render(); },
  wscore: async el => { await updateWeek(w => { w.score = Number(el.dataset.v); }); S.weekOpen = false; render(); toast(T('Неделя оценена', 'Week rated')); },
  wmetric: async el => { await updateWeek(w => { w.metrics ??= {}; w.metrics[el.dataset.k] = Number(el.dataset.v); }); S.weekOpen = true; render(); },
  wissue: async el => { const t = el.dataset.v; await updateWeek(w => { w.issues ??= []; const i = w.issues.indexOf(t); i >= 0 ? w.issues.splice(i, 1) : w.issues.push(t); }); S.weekOpen = true; render(); },
  profile: () => openModal({ type: 'profile' }),
  profileOf: el => { S.area = el.dataset.v; try { localStorage.setItem('area', S.area); } catch {} openModal({ type: 'profile', back: 'settings' }); },
  settings: () => openModal({ type: 'settings' }),
  close: () => { S.modal = null; render(); },
  empty: (el, id) => closeBottle(id, 'empty'),
  declutter: async (el, id) => {
    if (isGadget(productOfBottle(id))) { const b = bottle(id); b.status = 'decluttered'; b.closedDate = today(); await db.put('bottles', b); render(); toast(T('Убрано в архив', 'Moved to archive')); return; }
    closeBottle(id, 'decluttered');
  },
  restore: async (el, id) => {
    const b = bottle(id), p = prod(b.productId); b.status = 'active'; b.closedDate = null;
    if (p && ['rejected', 'wishlist'].includes(p.status)) { p.status = 'approved'; await save('products', D.products, p); }
    await db.put('bottles', b); S.modal = null; render(); toast(T('Снова на полке', 'Back on the shelf'));
  },
  openStock: async (el, id) => {
    const b = bottle(id); b.status = 'active'; b.openedDate = today();
    await db.put('bottles', b); toast(T('Перенесено на полку', 'Moved to shelf'));
    openModal({ type: 'photo', bottleId: id });
  },
  delBottle: async (el, id) => {
    if (!confirm(T('Удалить совсем? Вернуть будет нельзя.\n(Если просто закончилось — лучше «В архив».)', 'Delete for good? This can’t be undone.\n(If it just ran out, use “Archive” instead.)'))) return;
    const pid = bottle(id)?.productId;
    await db.del('bottles', id); D.bottles = D.bottles.filter(b => b.id !== id);
    for (const ph of D.photos.filter(x => x.bottleId === id)) await db.del('photoLogs', ph.id);
    D.photos = D.photos.filter(x => x.bottleId !== id);
    if (pid && !D.bottles.some(b => b.productId === pid)) { await db.del('products', pid); D.products = D.products.filter(p => p.id !== pid); }
    S.modal = null; render(); toast(T('Удалено', 'Deleted'));
  },
  delProduct: async (el, id) => {
    if (!confirm(T('Удалить средство?', 'Delete this product?'))) return;
    const bs = D.bottles.filter(b => b.productId === id);
    await Promise.all([db.del('products', id), ...bs.map(b => db.del('bottles', b.id))]);
    D.products = D.products.filter(p => p.id !== id); D.bottles = D.bottles.filter(b => b.productId !== id);
    S.modal = null; render(); toast(T('Удалено', 'Deleted'));
  },
  area: el => {
    S.area = el.dataset.v; S.cmp = { a: null, b: null }; S.archCat = 'all';
    try { localStorage.setItem('area', S.area); } catch {}
    render(); window.scrollTo(0, 0);
  },
  addPhoto: () => openModal({ type: 'photo' }),
  delPhoto: async (el, id) => {
    if (!confirm(T('Удалить фото?', 'Delete this photo?'))) return;
    await db.del('photoLogs', id); D.photos = D.photos.filter(p => p.id !== id); render();
  },
  base: async el => { await setSetting('baseCurrency', el.dataset.v); render(); },
  lang: el => { setLang(el.dataset.v); try { localStorage.setItem('lang', getLang()); } catch {} render(); },
  export: () => exportJson(),
  import: () => $('#importFile').click(),
  clearDemo: async () => {
    if (!confirm(T('Убрать примеры? Твои данные и гаджеты останутся.', 'Remove the examples? Your own data and devices stay.'))) return;
    const ps = D.products.filter(x => x.isDemo), bs = D.bottles.filter(x => x.isDemo), ls = Object.values(D.logs).filter(x => x.isDemo);
    await Promise.all([...ps.map(x => db.del('products', x.id)), ...bs.map(x => db.del('bottles', x.id)), ...ls.map(x => db.del('dailyLogs', x.date))]);
    await load(); render(); toast(T('Примеры убраны', 'Examples removed'));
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
        actives: [...new Set([...f.getAll('actives'), ...extra, ...detectActives(String(f.get('name')) + ' ' + String(f.get('brand') || ''), S.area)])],
        frequency: f.get('frequency') || 'daily', scheduleDays: f.getAll('days').map(Number),
        timeOfDay: tod,
        status: dest === 'wish' ? 'wishlist' : 'approved',
        keepInFridge: f.has('fridge'), createdAt: today(),
        wishPrice: Number(f.get('wishPrice')) || null, wishCurrency: base(), wishNote: String(f.get('wishNote') || '').trim(),
      };
      if (p.frequency === 'cycle' && !p.scheduleDays.length) throw new Error(T('Выбери дни недели', 'Pick the weekdays'));
      if (S.area === 'hair') p.timeOfDay = ['evening'];
      else if (dest !== 'wish' && !tod.length) throw new Error(T('Выбери утро или вечер', 'Pick morning or evening'));
      await save('products', D.products, p);
      if (dest === 'wish') { S.modal = null; S.tab = 'wish'; render(); toast(T('Добавлено в вишлист', 'Added to wishlist')); return; }
    }
    const file = f.get('photo');
    const nb = await save('bottles', D.bottles, {
      productId: p.id, price: Number(f.get('price')) || 0, currency: f.get('currency'),
      volume: Number(f.get('volume')) || 0, unit: f.get('unit'),
      boughtDate: f.get('boughtDate') || today(),
      openedDate: dest !== 'stock' ? (f.get('openedDate') || today()) : null,
      paoMonths: Number(f.get('pao')) || null, expiryDate: f.get('expiryDate') || null,
      usesCount: 0, status: dest, closedDate: dest === 'empty' ? (f.get('closedDate') || today()) : null,
      photoBase64: file && file.size ? await compress(file, 600, 0.75) : null,
    });
    if (p.status === 'wishlist') { p.status = 'testing'; await save('products', D.products, p); }
    if (dest === 'empty') { S.tab = 'archive'; S.modal = isGadget(p) ? null : { type: 'rate', bottleId: nb.id }; render(); toast(T('Добавлено в архив', 'Added to archive')); return; }
    S.modal = dest === 'active' && !isGadget(p) ? { type: 'photo', bottleId: nb.id } : null;
    S.tab = dest === 'stock' ? 'stock' : 'shelf'; render();
    toast(dest === 'stock' ? T('Добавлено в запас', 'Added to stock') : T('Добавлено на полку', 'Added to shelf'));
  },
  async edit(form) {
    const f = new FormData(form), p = prod(S.modal.productId), tod = f.getAll('tod');
    if (f.get('frequency') === 'cycle' && !f.getAll('days').length) throw new Error(T('Выбери дни недели', 'Pick the weekdays'));
    Object.assign(p, {
      name: String(f.get('name')).trim(), brand: String(f.get('brand') || '').trim(), category: f.get('category'),
      frequency: f.get('frequency'), scheduleDays: f.getAll('days').map(Number), timeOfDay: p.area === 'hair' || !tod.length ? ['evening'] : tod,
      actives: f.getAll('actives'), keepInFridge: f.has('fridge'),
    });
    const b = S.modal.bottleId && bottle(S.modal.bottleId);
    if (b) {
      const has = k => f.has(k);
      b.price = Number(f.get('price')) || 0; b.currency = f.get('currency');
      if (has('volume')) { b.volume = Number(f.get('volume')) || 0; b.unit = f.get('unit'); }
      b.boughtDate = f.get('boughtDate') || null;
      if (has('openedDate') && f.get('openedDate')) b.openedDate = f.get('openedDate');
      if (has('closedDate') && f.get('closedDate')) b.closedDate = f.get('closedDate');
      if (has('pao')) { b.paoMonths = Number(f.get('pao')) || null; b.expiryDate = f.get('expiryDate') || null; }
      await db.put('bottles', b);
    }
    await save('products', D.products, p);
    S.modal = S.modal.back ? { type: S.modal.back, bottleId: S.modal.bottleId } : null; render(); toast(T('Сохранено', 'Saved'));
  },
  async verdict(form) {
    const f = new FormData(form), p = prod(S.modal.productId);
    p.status = f.get('status');
    p.rejectionTags = p.status === 'rejected' ? f.getAll('tags') : [];
    p.verdictNote = String(f.get('note') || '').trim();
    p.verdictDate = today();
    await save('products', D.products, p);
    S.modal = null; render(); toast(p.status === 'approved' ? T('Оставляем', 'Keeping it') : T('Отсеяно', 'Dropped'));
  },
  async rate(form) {
    const f = new FormData(form), b = bottle(S.modal.bottleId), p = prod(b.productId);
    b.rating = { effect: Number(f.get('effect')), value: Number(f.get('value')), rebuy: f.get('rebuy') === 'yes', note: String(f.get('note') || '').trim(),
      texture: Number(f.get('texture')) || null, pack: Number(f.get('pack')) || null, textureType: f.get('textureType') || null, packType: f.get('packType') || null };
    if (f.get('closedDate')) b.closedDate = f.get('closedDate');
    await db.put('bottles', b);
    const after = f.get('after');
    if (after && after.size) { toast(T('Сжимаю фото…', 'Compressing photo…')); await save('photoLogs', D.photos, { date: today(), zone: p.area, imageWebpBase64: await compress(after, 1080, 0.8), note: p.name, bottleId: b.id, kind: 'after' }); }
    if (p.status === 'testing') { p.status = b.rating.rebuy ? 'approved' : 'rejected'; await save('products', D.products, p); }
    S.modal = null; render(); toast(T('Оценка в архиве', 'Rating saved'));
  },
  async first(form) {
    const f = new FormData(form), b = bottle(S.modal.bottleId);
    b.first = { texture: Number(f.get('texture')), pack: Number(f.get('pack')), irritation: f.get('irr') === 'yes', note: String(f.get('note') || '').trim(), date: today() };
    await db.put('bottles', b);
    S.modal = null; render(); toast(b.first.irritation ? T('Записала раздражение', 'Irritation noted') : T('Сохранено', 'Saved'));
  },
  async profile(form) {
    const f = new FormData(form), pr = { updated: today() };
    for (const [key, , mode] of [...PROFILE[S.area], ...commonOf(S.area)]) pr[key] = mode === 'one' ? f.get(key) : f.getAll(key);
    pr.allergies = String(f.get('allergies') || '').trim(); pr.meds = String(f.get('meds') || '').trim();
    await setSetting('profile_' + S.area, pr);
    await setSetting('age', Number(f.get('age')) || null);
    if (f.has('cycleStart')) await setSetting('cycle', { start: f.get('cycleStart') || null, len: Number(f.get('cycleLen')) || 28 });
    S.modal = S.modal.back ? { type: S.modal.back } : null; render(); toast(T('Анкета сохранена', 'Saved'));
  },
  async photo(form) {
    const f = new FormData(form), file = f.get('file');
    if (!file || !file.size) throw new Error(T('Выбери фото', 'Choose a photo'));
    toast(T('Сжимаю фото…', 'Compressing photo…'));
    await save('photoLogs', D.photos, { date: f.get('date') || today(), zone: S.area, imageWebpBase64: await compress(file, 1080, 0.8), note: String(f.get('note') || '').trim(),
      ...(S.modal.bottleId ? { bottleId: S.modal.bottleId, kind: 'before' } : {}) });
    S.modal = null; S.cmp = { a: null, b: null }; render(); toast(T('Фото сохранено', 'Photo saved'));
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
    try { await navigator.share({ files: [file], title: T('Копия Cosmetic Tracker', 'Cosmetic Tracker backup') }); await setSetting('lastBackup', today()); render(); toast(T('Копия сохранена', 'Backup saved')); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  await setSetting('lastBackup', today()); render(); toast(T('Копия сохранена', 'Backup saved'));
}

async function importJson(file) {
  let data;
  const notBackup = () => new Error(T('Это не копия Cosmetic Tracker', 'This isn’t a Cosmetic Tracker backup'));
  try { data = JSON.parse(await file.text()); } catch { throw notBackup(); }
  if (!['skinlog', 'cosmetic-tracker'].includes(data.app)) throw notBackup();
  const when = new Date(data.exportedAt).toLocaleDateString(loc());
  if (!confirm(T(`Заменить все текущие данные копией от ${when}?`, `Replace all current data with the backup from ${when}?`))) return;
  const map = { products: data.products, bottles: data.bottles, dailyLogs: data.dailyLogs, photoLogs: data.photoLogs, settings: data.settings };
  for (const s of STORES) { await db.clear(s); await db.bulkPut(s, map[s] || []); }
  await load(); render(); toast(T('Данные восстановлены', 'Data restored'));
}

// ---------- рендер и события ----------
const VIEWS = { shelf: viewShelf, stock: viewStock, wish: viewWish, archive: viewArchive, stats: viewStats };
function render() {
  document.body.classList.remove("fab-hidden");
  $('#main').innerHTML = VIEWS[S.tab]();
  const names = { shelf: T('Полка', 'Shelf'), stock: T('Запас', 'Stock'), wish: T('Вишлист', 'Wishlist'), archive: T('Архив', 'Archive'), stats: T('Аналитика', 'Insights') };
  document.querySelectorAll('.tab').forEach(t => { t.classList.toggle('on', t.dataset.tab === S.tab); t.querySelector('span').textContent = names[t.dataset.tab]; });
  const n = expiring().length, st = document.querySelector('.tab[data-tab=stock]');
  st.dataset.badge = n || ''; st.classList.toggle('badge', n > 0);
  $('#modal').innerHTML = S.modal ? viewModal() : '';
  document.body.classList.toggle('noscroll', !!S.modal);
}

const fail = e => { console.error(e); toast(e.message || T('Что-то пошло не так', 'Something went wrong')); };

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

document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches?.('.pick')) { e.preventDefault(); e.target.dispatchEvent(new Event('change', { bubbles: true })); }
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
    if (k === 'addActive' || k === 'nameDetect') {
      const box = el.form?.querySelector('[data-picked]'); if (!box) return;
      const have = [...box.querySelectorAll('input')].map(i => i.value.toLowerCase());
      const add = k === 'addActive' ? [fromEn(el.value.trim())].filter(Boolean) : detectActives(el.value, S.area);
      for (const a of add) if (!have.includes(a.toLowerCase())) box.insertAdjacentHTML('beforeend', activeChip(a));
      if (k === 'addActive') el.value = '';
      return;
    }
    if (k === 'wnote') { await updateWeek(w => { w.note = el.value; }); toast(T('Сохранено', 'Saved')); }
    if (k === 'metric') { await updateLog(l => { l[el.dataset.group === 'skin' ? 'skinMetrics' : 'hairMetrics'][el.dataset.key] = Number(el.value); }); toast(T('Сохранено', 'Saved')); }
    if (k === 'note') { await updateLog(l => { l[S.area === 'face' ? 'skinMetrics' : 'hairMetrics'].note = el.value; }); toast(T('Заметка сохранена', 'Note saved')); }
    if (k === 'rate') { const v = Number(el.value); if (v > 0) { await setSetting('rates', { ...D.settings.rates, [el.dataset.cur]: v }); render(); } }
    if (k === 'cmpA' || k === 'cmpB') { S.cmp[k === 'cmpA' ? 'a' : 'b'] = Number(el.value); render(); }
  })();
  job.catch(fail);
});

// ---------- запуск ----------
(async function init() {
  await load();
  // язык: выбор пользователя; иначе у тех, кто уже пользуется, — русский; у новых — по языку телефона
  let l = null; try { l = localStorage.getItem('lang'); } catch {}
  setLang(l || (D.settings.seeded ? 'ru' : deviceLang()));
  if (!D.settings.seeded && isEn()) await setSetting('baseCurrency', 'USD');
  if (!D.settings.seeded) await seed();
  if (!D.settings.installedAt) await setSetting('installedAt', today());
  render();
  navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
})().catch(fail);

// Плюс прячется при прокрутке вниз и возвращается при прокрутке вверх или у конца страницы
(() => {
  let lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    const atEnd = window.innerHeight + y >= document.documentElement.scrollHeight - 40;
    if (Math.abs(y - lastY) < 8 && !atEnd) return;
    document.body.classList.toggle('fab-hidden', y > lastY && y > 60 && !atEnd);
    lastY = y;
  }, { passive: true });
})();
