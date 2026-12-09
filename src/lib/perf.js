// Один общий rAF на всё приложение. Каждая петля гейтится по видимости вкладки,
// попаданию элемента во вьюпорт и лимиту FPS. Ничего не крутится в фоне.
const loops = new Set()
let rafId = null

const anyActive = () => {
  for (const l of loops) if (l.active && l.visible) return true
  return false
}
function ensure() {
  if (rafId === null && anyActive() && !document.hidden) rafId = requestAnimationFrame(frame)
}
function halt() {
  if (rafId !== null && !anyActive()) { cancelAnimationFrame(rafId); rafId = null }
}
function frame(now) {
  rafId = requestAnimationFrame(frame)
  for (const l of loops) {
    if (!l.active || !l.visible) continue
    const interval = 1000 / l.fps
    if (now - l.last < interval - 0.6) continue
    l.last = now
    try { l.fn(now) } catch { /* петля не должна ронять остальные */ }
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null } }
    else { for (const l of loops) l.last = 0; ensure() }
  })
}

export function createLoop(fn, { fps = 60, element = null } = {}) {
  const l = { fn, fps, last: 0, active: true, visible: !element, io: null }
  if (element && typeof IntersectionObserver !== 'undefined') {
    l.io = new IntersectionObserver((entries) => {
      l.visible = entries[0].isIntersecting
      l.last = 0
      if (l.visible) ensure(); else halt()
    }, { threshold: 0 })
    l.io.observe(element)
  }
  loops.add(l)
  ensure()
  return {
    start() { l.active = true; l.last = 0; ensure() },
    stop() { l.active = false; halt() },
    setFps(v) { l.fps = Math.max(1, v) },
    destroy() { l.io?.disconnect(); loops.delete(l); halt() },
  }
}

export const isMobile = () =>
  typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const capDPR = (max = 2) =>
  Math.min(isMobile() ? Math.min(max, 1.5) : max, window.devicePixelRatio || 1)

export const canvasFPS = (high = 60, low = 30) => (isMobile() ? low : high)

/* ——— режим «lite»: авто на слабом железе, при reduced-motion или принудительно (?perf=lite) ——— */
export function detectLite() {
  if (typeof window === 'undefined') return false
  if (reducedMotion()) return true
  const nav = navigator
  const conn = nav.connection || nav.mozConnection || nav.webkitConnection
  if (conn?.saveData) return true
  const cores = nav.hardwareConcurrency || 8
  const mem = nav.deviceMemory || 8
  return cores <= 4 || mem <= 4
}

export const liteMode = () =>
  typeof document !== 'undefined' && document.documentElement.dataset.perf === 'lite'

/* ставит data-perf на <html> — дальше всё решает CSS из styles/perf.css */
export function initPerfGuards() {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  let forced = null
  try { forced = new URLSearchParams(window.location.search).get('perf') } catch { forced = null }
  const apply = () => { root.dataset.perf = forced === 'full' ? 'full' : (forced === 'lite' || detectLite()) ? 'lite' : 'full' }
  apply()
  if (forced) return
  try {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    mq.addEventListener?.('change', apply)
  } catch { /* старые браузеры — просто без реакции на смену настройки */ }
}