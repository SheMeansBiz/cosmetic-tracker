// Язык интерфейса. Данные хранятся по-русски (как раньше), перевод — только при показе.
let lang = 'ru';
export const getLang = () => lang;
export const setLang = l => { lang = l === 'en' ? 'en' : 'ru'; document.documentElement.lang = lang; };
export const isEn = () => lang === 'en';
// T('по-русски', 'in English') — для строк интерфейса
export const T = (ru, en) => lang === 'en' ? en : ru;
// tr(значение из данных) — категории, активы, ответы анкеты, теги
export const tr = s => lang === 'en' ? (EN[s] ?? s) : s;
// английское название → русский ключ (для ввода актива руками)
export const fromEn = s => { const k = String(s).trim().toLowerCase(); return Object.keys(EN).find(r => EN[r].toLowerCase() === k) || s; };
// язык по умолчанию: по языку телефона
export const deviceLang = () => (navigator.languages || [navigator.language || '']).some(l => /^(ru|uk|be|kk)\b/i.test(l)) ? 'ru' : 'en';

export const EN = {
  // зоны
  'Лицо': 'Face', 'Волосы': 'Hair',
  // категории лица
  'Очищение': 'Cleanser', 'Гаджеты': 'Devices', 'Пилинги': 'Exfoliant', 'Тонер / эссенция': 'Toner / essence',
  'Актив / сыворотка': 'Serum / active', 'Маски': 'Masks', 'Глаза': 'Eyes', 'Увлажнение': 'Moisturizer', 'SPF': 'SPF',
  'Точечные': 'Spot care', 'Губы': 'Lips',
  // категории волос
  'Шампунь': 'Shampoo', 'Кондиционер': 'Conditioner', 'Маска': 'Hair mask', 'Кожа головы': 'Scalp', 'Несмываемое': 'Leave-in',
  'Термозащита': 'Heat protectant', 'Укладка': 'Styling', 'Сухой шампунь': 'Dry shampoo',
  // активы
  'Ретинол': 'Retinol', 'Ниацинамид': 'Niacinamide', 'Витамин С': 'Vitamin C', 'Пептиды': 'Peptides', 'Керамиды': 'Ceramides',
  'Гиалуроновая': 'Hyaluronic acid', 'Азелаиновая': 'Azelaic acid', 'Бензоил пероксид': 'Benzoyl peroxide', 'Кератин': 'Keratin',
  'Протеины': 'Proteins', 'Масла': 'Oils', 'Кофеин': 'Caffeine', 'Салициловая': 'Salicylic acid', 'Кетоконазол': 'Ketoconazole',
  'Центелла': 'Centella', 'Скволан': 'Squalane', 'Пантенол': 'Panthenol', 'Аллантоин': 'Allantoin', 'Мадекассосид': 'Madecassoside',
  'Муцин улитки': 'Snail mucin', 'Ферменты': 'Enzymes', 'Глюконолактон': 'Gluconolactone', 'Мочевина': 'Urea',
  'Транексамовая': 'Tranexamic acid', 'Арбутин': 'Arbutin', 'Койевая': 'Kojic acid', 'Бакучиол': 'Bakuchiol',
  'Ретинальдегид': 'Retinal', 'Адапален': 'Adapalene', 'Третиноин': 'Tretinoin', 'Гранактив ретиноид': 'Granactive retinoid',
  'Цинк': 'Zinc', 'Сера': 'Sulfur', 'Чайное дерево': 'Tea tree', 'Прополис': 'Propolis', 'Пробиотики': 'Probiotics',
  'Коллаген': 'Collagen', 'Экзосомы': 'Exosomes', 'Медь-пептиды': 'Copper peptides', 'Витамин E': 'Vitamin E',
  'Феруловая': 'Ferulic acid', 'Глутатион': 'Glutathione', 'Бета-глюкан': 'Beta-glucan', 'Глицерин': 'Glycerin',
  'Ацетил-гексапептид': 'Acetyl hexapeptide', 'Минеральные фильтры': 'Mineral filters', 'Химические фильтры': 'Chemical filters',
  'Рис': 'Rice', 'Зелёный чай': 'Green tea', 'Солодка': 'Licorice',
  'Аргановое масло': 'Argan oil', 'Силиконы': 'Silicones', 'Аминокислоты': 'Amino acids', 'Биотин': 'Biotin', 'Церамиды': 'Ceramides',
  'Бондинг (K18 / Olaplex)': 'Bond repair (K18 / Olaplex)', 'Миноксидил': 'Minoxidil', 'Цинк пиритион': 'Zinc pyrithione',
  'Климбазол': 'Climbazole', 'Сульфаты': 'Sulfates', 'Бессульфатный': 'Sulfate-free', 'Розмарин': 'Rosemary', 'Перец': 'Pepper',
  'Никотиновая кислота': 'Nicotinic acid', 'Уксус': 'Vinegar',
  // причины «не подошло»
  'комедогенно': 'clogs pores', 'сушит': 'drying', 'раздражение': 'irritation', 'скатывается': 'pills', 'утяжеляет волосы': 'weighs hair down', 'нет эффекта': 'no effect',
  // анкета: вопросы
  'Тип кожи': 'Skin type', 'Что беспокоит': 'Concerns', 'Тип волос': 'Hair type', 'Длина': 'Length', 'Толщина волоса': 'Strand thickness',
  'Густота': 'Density', 'Пористость': 'Porosity', 'Кожа головы беспокоит': 'Scalp concerns', 'Что беспокоит в волосах': 'Hair concerns',
  'Чего хочу': 'Goals', 'Окрашивание': 'Color', 'Химия и процедуры': 'Treatments', 'Как часто мою': 'How often I wash',
  'Фен / утюжок / плойка': 'Hair dryer / iron', 'Как обычно укладываю': 'How I usually style', 'Климат': 'Climate',
  'Сезон сейчас': 'Season now', 'Условия жизни': 'Lifestyle', 'Болезни и состояния': 'Health conditions', 'Что влияет': 'What affects it',
  // анкета: ответы
  'Сухая': 'Dry', 'Нормальная': 'Normal', 'Комбинированная': 'Combination', 'Жирная': 'Oily', 'Чувствительная': 'Sensitive',
  'Акне': 'Acne', 'Постакне': 'Acne marks', 'Пигментация': 'Pigmentation', 'Морщины': 'Wrinkles', 'Обезвоженность': 'Dehydration',
  'Покраснения': 'Redness', 'Расширенные поры': 'Enlarged pores', 'Чёрные точки': 'Blackheads', 'Тусклость': 'Dullness', 'Круги под глазами': 'Dark circles',
  'Прямые': 'Straight', 'Волнистые': 'Wavy', 'Кудрявые': 'Curly', 'Мелкие кудри': 'Coily',
  'Короткие': 'Short', 'До плеч': 'Shoulder-length', 'Ниже лопаток': 'Mid-back', 'Очень длинные': 'Very long',
  'Тонкие': 'Fine', 'Средние': 'Medium', 'Плотные': 'Coarse', 'Редкие': 'Low', 'Густые': 'High',
  'Низкая': 'Low', 'Средняя': 'Medium', 'Высокая': 'High', 'Не знаю': 'Not sure', 'Смешанная': 'Combination',
  'Перхоть': 'Dandruff', 'Зуд': 'Itching', 'Быстро жирнеет': 'Gets oily fast', 'Шелушение': 'Flaking', 'Раздражение': 'Irritation', 'Ничего': 'None',
  'Выпадение': 'Hair loss', 'Ломкость': 'Breakage', 'Секутся': 'Split ends', 'Пушатся': 'Frizz', 'Тусклые': 'Dull', 'Нет объёма': 'Flat',
  'Медленно растут': 'Slow growth', 'Путаются': 'Tangles', 'Сухие кончики': 'Dry ends',
  'Отрастить': 'Grow longer', 'Укрепить': 'Strengthen', 'Объём': 'Volume', 'Гладкость': 'Smoothness', 'Блеск': 'Shine',
  'Сохранить цвет': 'Keep color', 'Здоровая кожа головы': 'Healthy scalp', 'Подчеркнуть кудри': 'Define curls',
  'Нет': 'None', 'Краска': 'Dye', 'Осветление': 'Bleach', 'Тонирование': 'Toning', 'Хна / басма': 'Henna',
  'Кератин / ботокс': 'Keratin / hair botox', 'Химическая завивка': 'Perm', 'Ламинирование': 'Lamination', 'Наращивание': 'Extensions',
  'Каждый день': 'Every day', 'Через день': 'Every other day', '2 раза в неделю': 'Twice a week', 'Раз в неделю': 'Once a week',
  'Редко': 'Rarely', '1–3 раза в неделю': '1–3 times a week',
  'Сохнут сами': 'Air-dry', 'Фен': 'Blow-dry', 'Брашинг': 'Round brush', 'Утюжок': 'Flat iron', 'Плойка': 'Curling iron',
  'Хвост / пучок': 'Ponytail / bun', 'Косы': 'Braids',
  'Жарко и влажно': 'Hot & humid', 'Жарко и сухо': 'Hot & dry', 'Умеренный': 'Mild', 'Холодный': 'Cold',
  'Жаркий': 'Hot', 'Дождливый': 'Rainy', 'Прохладный': 'Cool',
  'Много солнца': 'Lots of sun', 'Сценический макияж': 'Stage makeup', 'Перелёты': 'Flights', 'Недосып': 'Poor sleep',
  'Стресс': 'Stress', 'Бассейн / море': 'Pool / sea', 'Жёсткая вода': 'Hard water', 'Головной убор / шлем': 'Hats / helmet',
  'Тугие причёски': 'Tight hairstyles', 'Диеты': 'Diets',
  'Розацеа': 'Rosacea', 'Дерматит': 'Dermatitis', 'Псориаз': 'Psoriasis', 'СПКЯ': 'PCOS', 'Щитовидка': 'Thyroid', 'Анемия': 'Anemia',
  'Беременность / ГВ': 'Pregnancy / nursing', 'Себорейный дерматит': 'Seborrheic dermatitis', 'Анемия / низкий ферритин': 'Anemia / low ferritin',
  'После болезни': 'After illness',
  // оценки недели
  'Без высыпаний': 'Clear skin', 'Следы постакне': 'Acne marks', 'Ровный тон': 'Even tone', 'Увлажнённость': 'Hydration',
  'Без покраснений': 'No redness', 'Поры': 'Pores', 'Без чёрных точек': 'No blackheads', 'Сияние': 'Glow', 'Зона глаз': 'Eye area',
  'Мало выпадают': 'Less shedding', 'Прочность': 'Strength', 'Кончики': 'Ends', 'Рост': 'Growth',
  // упаковка и текстура
  'Пипетка': 'Dropper', 'Помпа-дозатор': 'Pump', 'Airless-флакон': 'Airless bottle', 'Баночка': 'Jar', 'Туба': 'Tube', 'Спрей': 'Spray',
  'Флакон с отверстием': 'Squeeze bottle', 'Пенка-дозатор': 'Foam pump', 'Стик': 'Stick', 'Роллер': 'Roller', 'Ампулы / саше': 'Ampoules / sachets',
  'Вода': 'Watery', 'Гель': 'Gel', 'Эмульсия': 'Emulsion', 'Сыворотка': 'Serum', 'Крем': 'Cream', 'Плотный крем': 'Rich cream',
  'Масло': 'Oil', 'Бальзам': 'Balm', 'Пенка': 'Foam', 'Мусс': 'Mousse',
};
// «Кондиционер» в анкете — это кондиционер воздуха
export const trProfile = s => lang === 'en' && s === 'Кондиционер' ? 'Air conditioning' : tr(s);
