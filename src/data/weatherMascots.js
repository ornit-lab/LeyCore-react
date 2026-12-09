import { asset } from '@/lib/asset'

export const MASCOT_SRC = {
  morning: asset('/bobnit_weather_morning.webp'),
  night: asset('/bobnit_weather_night.webp'),
}

export const MASCOT_LABEL = {
  auto: 'Авто по часам',
  weather: 'Только погода',
  morning: 'Утренний',
  night: 'Ночной',
}

export const MASCOT_WINDOW = {
  morning: { from: 6, to: 11, label: '06:00 — 11:00', title: 'Бобнит проснулся' },
  night: { from: 21, to: 5, label: '21:00 — 05:00', title: 'Бобнит в кровати' },
}

export const MASCOT_LINES = {
  morning: [
    'Доброе утро. Кофе горячий, я сонный, а ты уже в интернете. Серьёзно?',
    'Зеваю так, что чуть не съел собственную подушку. Привет, ранняя пташка',
    'Солнце встало, я встал, а ты опять кликаешь. Тяжёлый старт у всех',
    'Утренняя кружка в руке — единственный аргумент против того, чтобы послать всех',
    'Рассвет красивый. Но мой бургер на завтрак был бы красивее',
    'Проснулся раньше будильника. Это не сила воли, это голод',
    'Утро начинается не с кофе, а с мысли о том, как бы ты не сломал мой сайт',
    'Потянулся, хрустнул, захотел есть. Стандартный набор карлика-демиурга.',
    'Пока ты спал, я придумал три рецепта. Два забыл, один съел. Не благодари',
    'Ранняя птаха ловит червя. Я ловлю котлету. А ты ловишь фишки в кликере. Разные весовые категории',
    'Ты знаешь, что в 8 утра нормальные люди едят овсянку? А ты сидишь на сайте',
    'Опять не выспался? Ложись раньше, а не в тик-токе сиди до трёх ночи',
  ],
  night: [
    'Я в кровати. Ты не в кровати. Подумай об этом, полуночник',
    'Z-zZzz… мне снился бургер размером с район. Не буди, у меня там сделка',
    'Поздно. Даже мой жир уже спит, а ты всё сидишь',
    'Одеяло тёплое, подушка мягкая, а ты в экране. Странные у тебя приоритеты',
    'Ночью еда вкуснее, но совесть громче. Ложись, а то завтра не выжмешь свой рабочий',
    'Я не сплю - я перевариваю. Это, между прочим, тяжёлая работа',
    'Луна на небе, котлета в холодильнике, я под одеялом. А ты? Гармонии ноль',
    'Если ищешь смысл жизни в два ночи в моём кликере - иди спать. Утром он будет с белком',
    'Ночной дозор закрыт, кухня на замке, я в пижаме. Всем отбой, особенно тебе',
    'Подушка знает обо мне больше, чем ты. И не задаёт глупых вопросов',
    'Ты опять не спишь? Я так и знал. Завтра будешь как зомби, а бургеры сгорят',
    'Мой совет: закрывай вкладку и иди спать. Или я приду и съем твоё одеяло',
    'Ты не спишь, потому что хочешь стать Титаном? Титаны тоже спят, между прочим',
  ],
}

export function timeMascotKind(date = new Date()) {
  const h = date.getHours()
  if (h >= 21 || h < 5) return 'night'
  if (h >= 6 && h < 11) return 'morning'
  return null
}

export function resolveMascotKind(mode, timeKind, weatherKind) {
  if (mode === 'morning' || mode === 'night') return mode
  if (mode === 'weather') return weatherKind || 'none'
  return timeKind || weatherKind || 'none'
}

export const isTimeMascot = (kind) => kind === 'morning' || kind === 'night'

const cache = new Map()

/* Процедурный резерв, пока нет bobnit_weather_morning.webp / _night.webp */
export function mascotArt(kind, size = 208) {
  const key = `${kind}:${size}`
  if (cache.has(key)) return cache.get(key)

  const morning = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="${size}" height="${size}">
<defs>
<radialGradient id="mb" cx="50%" cy="26%" r="82%"><stop offset="0%" stop-color="#4A3410"/><stop offset="100%" stop-color="#140D06"/></radialGradient>
<radialGradient id="ms" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#FFE9A8"/><stop offset="100%" stop-color="#D9A94F"/></radialGradient>
<linearGradient id="mk" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#E8B98A"/><stop offset="100%" stop-color="#A8763F"/></linearGradient>
</defs>
<rect width="200" height="200" rx="18" fill="url(#mb)"/>
<g stroke="#D9A94F" stroke-opacity=".4" stroke-width="3" stroke-linecap="round">
<path d="M100 14v12M100 108v12M52 66h12M136 66h12M66 32l9 9M125 99l9 9M134 32l-9 9M75 99l-9 9"/>
</g>
<circle cx="100" cy="66" r="26" fill="url(#ms)" opacity=".9"/>
<ellipse cx="100" cy="162" rx="56" ry="32" fill="url(#mk)"/>
<circle cx="100" cy="106" r="29" fill="url(#mk)"/>
<path d="M86 100q6-4 12 0M104 100q6-4 12 0" stroke="#3A2418" stroke-width="2.6" fill="none" stroke-linecap="round"/>
<circle cx="92" cy="106" r="2.4" fill="#3A2418"/><circle cx="110" cy="106" r="2.4" fill="#3A2418"/>
<ellipse cx="101" cy="121" rx="8" ry="6" fill="#7A3A3A"/>
<rect x="136" y="140" width="28" height="25" rx="6" fill="#C8628A"/>
<path d="M164 146h7a7 7 0 0 1 0 14h-7" stroke="#C8628A" stroke-width="4" fill="none"/>
<rect x="139" y="143" width="22" height="5" rx="2.5" fill="#F2E4C4" opacity=".85"/>
<g stroke="#EDE8F4" stroke-opacity=".5" stroke-width="2.4" fill="none" stroke-linecap="round">
<path d="M144 134c-5-6 5-9 0-16"/><path d="M154 132c-5-6 5-9 0-16"/>
</g>
<rect x="0.5" y="0.5" width="199" height="199" rx="18" fill="none" stroke="#ffffff" stroke-opacity=".07"/>
</svg>`

  const night = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="${size}" height="${size}">
<defs>
<radialGradient id="nb" cx="70%" cy="16%" r="88%"><stop offset="0%" stop-color="#2B2350"/><stop offset="100%" stop-color="#0B0814"/></radialGradient>
<linearGradient id="nbk" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#B24C74"/><stop offset="100%" stop-color="#5E1A30"/></linearGradient>
<linearGradient id="nk" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#E8B98A"/><stop offset="100%" stop-color="#A8763F"/></linearGradient>
</defs>
<rect width="200" height="200" rx="18" fill="url(#nb)"/>
<circle cx="164" cy="32" r="14" fill="#EFE6C6" opacity=".9"/>
<circle cx="159" cy="28" r="3.2" fill="#CFC49E" opacity=".7"/>
<circle cx="169" cy="38" r="2.2" fill="#CFC49E" opacity=".6"/>
<g fill="#EDE8F4" opacity=".55"><circle cx="32" cy="28" r="1.6"/><circle cx="60" cy="50" r="1.2"/><circle cx="112" cy="24" r="1.4"/><circle cx="24" cy="68" r="1.1"/><circle cx="140" cy="62" r="1.3"/></g>
<rect x="14" y="90" width="172" height="30" rx="9" fill="#3A2A44"/>
<rect x="18" y="95" width="164" height="6" rx="3" fill="#4C3856"/>
<rect x="10" y="118" width="180" height="54" rx="12" fill="#241A30"/>
<ellipse cx="70" cy="122" rx="34" ry="15" fill="#E6DEEE" opacity=".92"/>
<circle cx="74" cy="112" r="26" fill="url(#nk)"/>
<path d="M48 102c4-16 14-24 26-24s22 8 26 24z" fill="#6C3FA3"/>
<path d="M46 102h56v7H46z" fill="#8257BE"/>
<circle cx="74" cy="74" r="6" fill="#EDE8F4"/>
<path d="M62 112q6 5 12 0M84 112q6 5 12 0" stroke="#3A2418" stroke-width="2.6" fill="none" stroke-linecap="round"/>
<ellipse cx="78" cy="124" rx="5" ry="3.4" fill="#7A3A3A"/>
<path d="M34 136c26-8 52-6 78 2s56 6 76-2v36H34z" fill="url(#nbk)"/>
<path d="M38 148c30-6 60-2 88 4s54 2 64-4" stroke="#EDE8F4" stroke-opacity=".18" stroke-width="2.4" fill="none"/>
<g fill="#D9A94F" font-family="monospace" font-weight="700"><text x="120" y="102" font-size="17">z</text><text x="136" y="86" font-size="13">z</text><text x="148" y="74" font-size="10">z</text></g>
<rect x="0.5" y="0.5" width="199" height="199" rx="18" fill="none" stroke="#ffffff" stroke-opacity=".07"/>
</svg>`

  const url = 'data:image/svg+xml;utf8,' + encodeURIComponent(kind === 'night' ? night : morning)
  cache.set(key, url)
  return url
}