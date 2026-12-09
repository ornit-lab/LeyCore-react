import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export const cn = (...a) => twMerge(clsx(a))

export const pad = (n) => String(n).padStart(2, '0')

export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function hashStr(s) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

export function relTime(ts) {
  const diff = Date.now() - ts
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'только что'
  if (m < 60) return `${m} мин назад`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} ч назад`
  const d = Math.floor(h / 24)
  if (d === 1) return 'вчера'
  if (d < 7) return `${d} дн назад`
  return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
}

/* ——— звук: один WebAudio-контекст, синтез, без внешних файлов ——— */
let ctx = null
let enabled = true
export const setSoundEnabled = (v) => { enabled = v }

function ac() {
  if (!enabled) return null
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  if (!ctx) ctx = new AC()
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

const PRESETS = {
  tap:   [{ f: 420, t: 'triangle', d: .07, g: .05 }],
  open:  [{ f: 330, t: 'sine', d: .12, g: .07 }, { f: 520, t: 'sine', d: .16, g: .05, at: .05 }],
  close: [{ f: 480, t: 'sine', d: .11, g: .05 }, { f: 280, t: 'sine', d: .14, g: .04, at: .04 }],
  chime: [{ f: 523, t: 'sine', d: .3, g: .07 }, { f: 784, t: 'sine', d: .42, g: .06, at: .09 }, { f: 1046, t: 'sine', d: .5, g: .04, at: .18 }],
}

export function sfx(name = 'tap') {
  const c = ac()
  if (!c) return
  const now = c.currentTime
  for (const p of PRESETS[name] || PRESETS.tap) {
    const osc = c.createOscillator()
    const gain = c.createGain()
    const start = now + (p.at || 0)
    osc.type = p.t
    osc.frequency.setValueAtTime(p.f, start)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.linearRampToValueAtTime(p.g, start + .012)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + p.d)
    osc.connect(gain).connect(c.destination)
    osc.start(start)
    osc.stop(start + p.d + .02)
  }
}