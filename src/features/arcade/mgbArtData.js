import { asset } from '@/lib/asset'

/* ТВОИ КАРТИНКИ. Клади png в public/mgb/ ровно с этими именами.
   Стиль: мультяшный, прозрачный фон, 256×256 или 512×512, предмет по центру (~85% кадра).
   Пока файла нет — рисуется процедурный SVG-резерв, игра не ломается. */
export const MGB_ITEM_SRC = {
  patty:    asset('/mgb/patty.png'),
  cabbage:  asset('/mgb/cabbage.png'),
  cucumber: asset('/mgb/cucumber.png'),
  sauce:    asset('/mgb/sauce.png'),
  trash:    asset('/mgb/trash.png'),
  sock:     asset('/mgb/sock.png'),
  boot:     asset('/mgb/boot.png'),
  hand:     asset('/mgb/hand.png'),
}

/* Бургер в центре арены (цель сборки) */
export const MGB_BURGER_SRC = asset('/mgb/burger.png')

const HEAD = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60" width="60" height="60"'

/* Резервные спрайты. ВАЖНО: xmlns обязателен, иначе браузер не рендерит SVG из data-URL. */
const FALLBACK = {
  patty:
    `<svg ${HEAD}><ellipse cx="30" cy="32" rx="26" ry="18" fill="#6B3A24"/>` +
    `<ellipse cx="30" cy="28" rx="26" ry="18" fill="#8A4A2C"/>` +
    `<g stroke="#4A2418" stroke-width="3" stroke-linecap="round"><path d="M12 24h36"/><path d="M14 32h32"/></g>` +
    `<ellipse cx="22" cy="22" rx="6" ry="3" fill="#A85E38" opacity=".7"/></svg>`,
  cabbage:
    `<svg ${HEAD}><circle cx="30" cy="30" r="25" fill="#3E8F6B"/>` +
    `<path d="M30 5a25 25 0 0 1 0 50" fill="#2F7355"/>` +
    `<g stroke="#8FD8B0" stroke-width="2" fill="none" opacity=".7"><path d="M30 8v44"/>` +
    `<path d="M12 18q18 12 36 0"/><path d="M12 42q18-12 36 0"/></g></svg>`,
  cucumber:
    `<svg ${HEAD}><ellipse cx="30" cy="30" rx="14" ry="26" fill="#2F7355" transform="rotate(22 30 30)"/>` +
    `<ellipse cx="30" cy="30" rx="10" ry="22" fill="#4FA870" transform="rotate(22 30 30)"/>` +
    `<g fill="#D8F0C0"><circle cx="27" cy="22" r="2"/><circle cx="32" cy="30" r="2"/><circle cx="28" cy="38" r="2"/></g></svg>`,
  sauce:
    `<svg ${HEAD}><rect x="20" y="16" width="20" height="34" rx="6" fill="#B03A4C"/>` +
    `<rect x="24" y="8" width="12" height="10" rx="3" fill="#8E2A38"/>` +
    `<rect x="22" y="26" width="16" height="12" rx="2" fill="#ECE6F2" opacity=".85"/>` +
    `<circle cx="30" cy="32" r="3" fill="#B03A4C"/></svg>`,
  trash:
    `<svg ${HEAD}><path d="M14 22l8-8h16l8 8-4 28H18z" fill="#4A4252"/>` +
    `<path d="M22 14h16l-4 8H26z" fill="#6E6480"/>` +
    `<g stroke="#2A2434" stroke-width="2"><path d="M24 28v16"/><path d="M30 26v18"/><path d="M36 28v16"/></g></svg>`,
  sock:
    `<svg ${HEAD}><path d="M22 8h14v26l10 10-8 8-16-16z" fill="#8A8296"/>` +
    `<path d="M22 8h14v8H22z" fill="#C8C2D4"/><path d="M30 40l10 8-4 4-10-8z" fill="#6E6480"/></svg>`,
  boot:
    `<svg ${HEAD}><path d="M18 10h12v26h18v14H18z" fill="#3A2C22"/>` +
    `<path d="M18 44h30v6H18z" fill="#241A14"/>` +
    `<g stroke="#6B5433" stroke-width="2"><path d="M20 18h8"/><path d="M20 24h8"/><path d="M20 30h8"/></g></svg>`,
  hand:
    `<svg ${HEAD}><path d="M18 34V16a4 4 0 0 1 8 0v12V12a4 4 0 0 1 8 0v16V16a4 4 0 0 1 8 0v18c0 12-6 18-14 18s-14-6-14-16z" fill="#D8A87A"/>` +
    `<path d="M18 34l-6-8a4 4 0 0 1 6-5l4 6" fill="#C89868"/></svg>`,
}

const BURGER_FALLBACK =
  `<svg ${HEAD}><path d="M6 24q24-18 48 0z" fill="#E8BE62"/>` +
  `<rect x="7" y="24" width="46" height="7" rx="3" fill="#8E2A38"/>` +
  `<rect x="6" y="31" width="48" height="6" rx="3" fill="#3E8F6B"/>` +
  `<rect x="7" y="37" width="46" height="5" rx="2" fill="#D9A94F"/>` +
  `<path d="M6 42q24 14 48 0z" fill="#C1913F"/>` +
  `<g fill="#FFF2CE" opacity=".9"><circle cx="20" cy="19" r="1.7"/><circle cx="31" cy="15" r="1.7"/>` +
  `<circle cx="41" cy="20" r="1.7"/></g></svg>`

const cache = new Map()

/* data-URL кэшируем: одна и та же строка на kind → <img> не мигает при ререндере */
const dataUrl = (key, svg) => {
  if (!cache.has(key)) cache.set(key, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg))
  return cache.get(key)
}

export function mgbItemArt(kind) {
  return FALLBACK[kind] ? dataUrl(kind, FALLBACK[kind]) : dataUrl('trash', FALLBACK.trash)
}

export function mgbBurgerArt() {
  return dataUrl('burger', BURGER_FALLBACK)
}

/* Пути, которых нет в public/: запоминаем, чтобы не долбить 404 на каждый спрайт */
export const failedMgbArt = new Set()

export function preloadMgbArt() {
  if (typeof Image === 'undefined') return
  for (const src of [...Object.values(MGB_ITEM_SRC), MGB_BURGER_SRC]) {
    if (failedMgbArt.has(src)) continue
    const img = new Image()
    img.onerror = () => failedMgbArt.add(src)
    img.src = src
  }
}
