// Снег на интерфейсе: одна цифра «глубины» 0…1, которую читает только CSS.
// Модуль намеренно живёт вне React: тик раз в секунду пишет CSS-переменную,
// поэтому ни один компонент не перерисовывается каждую секунду.
const MIN_VISIBLE = 0.03
const MAX_STEP_MS = 4000
const listeners = new Set()

let depth = 0
let lastAt = 0
let lastPercent = -1
let lastOn = null

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)

function paint() {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.style.setProperty('--snow-depth', depth.toFixed(3))

  const on = depth > MIN_VISIBLE
  if (on !== lastOn) {
    lastOn = on
    if (on) root.dataset.snowcap = 'on'
    else delete root.dataset.snowcap
  }

  const percent = Math.round(depth * 100)
  if (percent !== lastPercent) {
    lastPercent = percent
    for (const cb of listeners) {
      try { cb() } catch { /* подписчик не должен ронять тик */ }
    }
  }
}

/**
 * Один шаг накопления/таяния.
 * snowing — сейчас идёт снегопад и слой должен расти;
 * fullMs  — за сколько миллисекунд под снегом слой наберёт максимум (лимит);
 * meltMs  — за сколько миллисекунд слой полностью стаивает без снега;
 * hidden  — вкладка в фоне: время не идёт, слой замирает.
 */
export function tickSnow({ snowing, fullMs = 300000, meltMs = 45000, hidden = false } = {}) {
  const now = Date.now()
  if (!lastAt) lastAt = now
  // ограничиваем шаг: после долгой паузы слой не должен прыгнуть до максимума
  const dt = Math.min(MAX_STEP_MS, Math.max(0, now - lastAt))
  lastAt = now
  if (hidden) return depth

  const prev = depth
  if (snowing) depth = clamp01(depth + dt / Math.max(1000, fullMs))
  else if (depth > 0) depth = clamp01(depth - dt / Math.max(1000, meltMs))

  // лишний раз не трогаем стили: пишем только когда слой реально изменился
  if (depth !== prev || lastPercent < 0) paint()
  return depth
}

/* «Стряхнуть снег» из настроек */
export function clearSnow() {
  depth = 0
  lastAt = Date.now()
  paint()
  return depth
}

export const getSnowDepth = () => depth
export const getSnowPercent = () => Math.round(depth * 100)
export const snowCapVisible = () => depth > MIN_VISIBLE

export function subscribeSnow(cb) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}
