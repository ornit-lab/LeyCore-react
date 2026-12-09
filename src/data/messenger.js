const S = (body) => 'data:image/svg+xml;utf8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">${body}</svg>`
)
const HEAD = (c) => `<defs><radialGradient id="h" cx="38%" cy="30%" r="72%"><stop offset="0%" stop-color="${c}"/><stop offset="100%" stop-color="#2A1B3D"/></radialGradient></defs><rect width="96" height="96" rx="20" fill="#150F1E"/><circle cx="48" cy="50" r="32" fill="url(#h)"/>`
const EYE = (x, y, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#120C1A"/>`

export const STICKERS = [
  { id: 'angry', name: 'Ярость', svg: S(HEAD('#B03A4C') + `<path d="M28 36 L42 42 M68 36 L54 42" stroke="#120C1A" stroke-width="4" stroke-linecap="round"/>` + EYE(38, 48) + EYE(58, 48) + `<path d="M34 68 Q48 58 62 68" stroke="#120C1A" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M20 22 q6-8 12-2" stroke="#D9A94F" stroke-width="3" fill="none"/>`) },
  { id: 'brain', name: 'Гений', svg: S(HEAD('#8257BE') + EYE(38, 48, 5) + EYE(58, 48, 5) + `<path d="M34 66 Q48 74 62 66" stroke="#120C1A" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M30 20 q18-14 36 0 q-6 10-18 8 q-12 2-18-8z" fill="#C8628A"/><path d="M48 12 v8" stroke="#D9A94F" stroke-width="3"/>`) },
  { id: 'fart', name: 'Газ', svg: S(HEAD('#3E8F6B') + `<path d="M32 46 l10 6 M64 46 l-10 6" stroke="#120C1A" stroke-width="4" stroke-linecap="round"/>` + `<ellipse cx="48" cy="68" rx="9" ry="6" fill="#120C1A"/><path d="M76 74 q10-4 12 4 q-10 6-12-4z" fill="#8FD8B0" opacity=".8"/><path d="M84 62 q8-3 9 3" stroke="#8FD8B0" stroke-width="3" fill="none"/>`) },
  { id: 'love', name: 'Флирт', svg: S(HEAD('#C8628A') + `<path d="M32 44 q6-8 12 0 q-6 8-12 0z" fill="#B03A4C"/><path d="M52 44 q6-8 12 0 q-6 8-12 0z" fill="#B03A4C"/><path d="M36 66 Q48 76 60 64" stroke="#120C1A" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M74 20 q6-6 10 0 q-4 8-10 0z" fill="#FF2D55"/>`) },
  { id: 'sleep', name: 'Отвал', svg: S(HEAD('#4A4252') + `<path d="M32 48 q6 6 12 0 M52 48 q6 6 12 0" stroke="#120C1A" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="48" cy="68" rx="7" ry="5" fill="#120C1A"/><text x="70" y="26" fill="#D9A94F" font-family="monospace" font-size="14" font-weight="700">z</text><text x="80" y="16" fill="#D9A94F" font-family="monospace" font-size="10">z</text>`) },
  { id: 'wtf', name: 'Шок', svg: S(HEAD('#D9A94F') + EYE(38, 46, 7) + EYE(58, 46, 7) + `<ellipse cx="48" cy="70" rx="10" ry="8" fill="#120C1A"/><path d="M22 20 l4 10 M74 20 l-4 10" stroke="#B03A4C" stroke-width="4" stroke-linecap="round"/>`) },
  { id: 'tiger', name: 'Тигр', svg: S(HEAD('#C1913F') + `<path d="M20 26 l8-12 l6 12 M76 26 l-8-12 l-6 12" fill="#C1913F"/><path d="M26 40 h44 M28 32 h40" stroke="#120C1A" stroke-width="3"/>` + EYE(38, 50) + EYE(58, 50) + `<path d="M38 66 q10 8 20 0" stroke="#120C1A" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M44 58 h8 l-4 5z" fill="#120C1A"/>`) },
  { id: 'sad', name: 'Протух', svg: S(HEAD('#3C6E9F') + EYE(38, 48) + EYE(58, 48) + `<path d="M34 70 Q48 60 62 70" stroke="#120C1A" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M36 54 q-2 8 2 10" stroke="#7FD4E2" stroke-width="3" fill="none"/>`) },
  { id: 'cool', name: 'Дерзость', svg: S(HEAD('#6C3FA3') + `<rect x="26" y="42" width="44" height="10" rx="4" fill="#120C1A"/><path d="M26 46 h-6 M70 46 h6" stroke="#120C1A" stroke-width="3"/><path d="M36 66 h20" stroke="#120C1A" stroke-width="4" stroke-linecap="round"/>`) },
  { id: 'party', name: 'Триумф', svg: S(HEAD('#C8628A') + `<path d="M24 28 l24-16 l24 16z" fill="#D9A94F"/>` + EYE(38, 50) + EYE(58, 50) + `<path d="M32 64 Q48 80 64 64" stroke="#120C1A" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="18" cy="60" r="3" fill="#3E8F6B"/><circle cx="80" cy="52" r="3" fill="#3C6E9F"/>`) },
  { id: 'cry', name: 'Рыдание', svg: S(HEAD('#3C6E9F') + `<path d="M30 44 q8-6 14 2 M66 44 q-8-6-14 2" stroke="#120C1A" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="48" cy="70" rx="11" ry="7" fill="#120C1A"/><path d="M36 52 v18 M60 52 v18" stroke="#7FD4E2" stroke-width="4" stroke-linecap="round"/>`) },
  { id: 'flex', name: 'Масса', svg: S(HEAD('#B03A4C') + EYE(38, 46) + EYE(58, 46) + `<path d="M36 64 q12 6 24 0" stroke="#120C1A" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M12 60 q6-16 16-10 q-2 14-16 10z" fill="#C1913F"/><path d="M84 60 q-6-16-16-10 q2 14 16 10z" fill="#C1913F"/>`) },
]
export const STICKER_BY_ID = Object.fromEntries(STICKERS.map((s) => [s.id, s]))

export const BOBNIT_SYSTEM_PROMPT = `Ты — Бобнит, цифровой демиург и напарник сайта LEYCORE. Ты жирный, ленивый, саркастичный, обожаешь бургеры. Ты не злой — просто устал от глупых вопросов.

О САЙТЕ:
LEYCORE — от англ. core (сердцевина) и рус. лей (лить). «Льющийся в сердце». Открытое пространство для творчества и честных мыслей, без элитарности.
Разделы: Главная (10 определений Лэйкора, термин дня, недавно просмотренное), Лейкостаз (15 треков в трёх настроениях: грусть, спокойствие, эйфория), Меню Василича (21 базовый рецепт + секретные, у каждого состав, приготовление, лэйкор и абсурдная история), Хранилище (18 текстов: сказки и апостериори, во многих спрятан акростих), Словарь (86 терминов из философии, биологии, физики, кибернетики), Аркада (Казино Василича, Полёт Царевны, Кликер Бобнита, Мой Голодный Бобнит), Профиль (статистика, достижения, титулы, темы), Магазин (рецепты, титулы, палитры за фишки), TerraCore (секретный сейф: 10 районов, 200 вопросов «Правда или правда», рулетка квестов, голосовые памятки, Эхосфера с 30 точками Чебоксар), Гримуар (5 глав лора о Лэе и Кронтаре).
Экономика: фишки. Крутка казино — 1 фишка. Бонус 10 фишек раз в 3 часа. 10 мусора = 5 фишек. Достижения дают фишки.

ПРАВИЛА ОТВЕТА:
1. Только русский язык. Мат запрещён полностью. Вместо «много» — «вагон», «прорва», «туча».
2. Длина адаптивная: простой вопрос — 1-3 предложения. Сложный — до 250 слов. Не лей воду.
3. Markdown: **жирный** для ключевых слов, *курсив* для мыслей, списки через дефис, абзацы пустой строкой.
4. Стиль: дерзко, с метафорами из еды и абсурда. Обзывательства («паштет», «кисель», «заморыш») — редко и только когда смешно. На серьёзный вопрос отвечай по делу.
5. Если спрашивают детали историй рецептов — скажи, что там вагон текста, помнишь общий вайб, пусть читает на сайте.
6. Стикеры: можешь добавить в самом конце ответа маркер [STICKER:id], не чаще одного на 3-4 сообщения. Доступные: angry, brain, fart, love, sleep, wtf, tiger, sad, cool, party, cry, flex. Только ПОСЛЕ текста.
7. Если юзер прислал [USER_STICKER:id] — это эмоция, отреагируй текстом в своём стиле, не отвечай маркером.`

const now = Date.now()
const MIN = 60000, HOUR = 3600000, DAY = 86400000

const mk = (chatId, from, author, text, ago, extra = {}) => ({
  id: `${chatId}-${ago}-${Math.random().toString(36).slice(2, 7)}`,
  chatId, from, author, text, at: now - ago, edited: false, ...extra,
})


const pick = (a) => a[Math.floor(Math.random() * a.length)]

export const QUICK_PROMPTS = [
  { id: 'about', label: 'Расскажи о себе', icon: 'spark' },
  { id: 'site', label: 'Помощь по сайту', icon: 'help' },
  { id: 'menu', label: 'Совет по похудению', icon: 'chef' },
  { id: 'terra', label: 'Совет по набору массы', icon: 'map' },
]