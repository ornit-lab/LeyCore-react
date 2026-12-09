// Единая точка покраски: тема + лампа + климат (погода/время суток).
let tokens = null
let lampOn = false
let climate = { enabled: false, phase: 'day', kind: 'none' }

function hexToHsl(hex) {
  const m = /^#?([\da-f]{6})$/i.exec(String(hex).trim())
  if (!m) return null
  const n = parseInt(m[1], 16)
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  let h = 0, s = 0
  const l = (max + min) / 2
  const d = max - min
  if (d) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0))
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h /= 6
  }
  return [h, s, l]
}

function hslToHex(h, s, l) {
  const f = (p, q, t) => {
    if (t < 0) t += 1
    if (t > 1) t -= 1
    if (t < 1 / 6) return p + (q - p) * 6 * t
    if (t < 1 / 2) return q
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
    return p
  }
  let r, g, b
  if (!s) { r = g = b = l }
  else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s
    const p = 2 * l - q
    r = f(p, q, h + 1 / 3); g = f(p, q, h); b = f(p, q, h - 1 / 3)
  }
  const to = (v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`
}

function adj(hex, sMul = 1, lMul = 1) {
  const hsl = hexToHsl(hex)
  if (!hsl) return hex
  return hslToHex(hsl[0], Math.min(1, hsl[1] * sMul), Math.min(1, hsl[2] * lMul))
}

function blend(hex, target, amount) {
  const a = hexToHsl(hex), b = hexToHsl(target)
  if (!a || !b) return hex
  const rgb = (hsl) => {
    const h = hslToHex(hsl[0], hsl[1], hsl[2]).slice(1)
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
  }
  const A = rgb(a), B = rgb(b)
  const mix = A.map((v, i) => Math.round(v + (B[i] - v) * amount))
  return '#' + mix.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')
}

const PHASE = {
  dawn:  { l: 1.02, tint: '#5A3418', amount: 0.10 },
  day:   { l: 1.16, tint: '#3A3428', amount: 0.04 },
  dusk:  { l: 0.88, tint: '#5C2E1A', amount: 0.14 },
  night: { l: 0.60, tint: '#101A32', amount: 0.16 },
}

const KIND = {
  rain:   { tint: '#16324A', amount: 0.17, sat: 0.90 },
  snow:   { tint: '#2A3A4D', amount: 0.15, sat: 0.78 },
  summer: { tint: '#4A3410', amount: 0.15, sat: 1.06 },
  autumn: { tint: '#3D2410', amount: 0.17, sat: 1.02 },
  spring: { tint: '#163A2C', amount: 0.13, sat: 1.04 },
  none:   { tint: '#000000', amount: 0, sat: 1 },
}

const NIGHT_WARM = '#FFB347'

function paint() {
  if (!tokens) return
  const root = document.documentElement
  const clim = climate.enabled
  const phase = clim ? (PHASE[climate.phase] ? climate.phase : 'day') : 'day'
  const kind = clim ? (KIND[climate.kind] ? climate.kind : 'none') : 'none'
  const P = PHASE[phase], K = KIND[kind]
  const night = clim && phase === 'night'

  for (const [key, value] of Object.entries(tokens)) {
    const isLine = key.includes('line')
    const isFore = key.includes('text') || key.includes('muted') || key.includes('faint') || key.endsWith('-hi')
    let out = value

    if (clim) {
      if (isLine) {
        out = adj(value, K.sat, P.l * 0.98)
        out = blend(out, K.tint, K.amount * 0.6)
      } else if (isFore) {
        out = adj(value, 1, phase === 'night' ? 0.95 : 1)
        if (night && lampOn && key.endsWith('-hi')) out = blend(out, NIGHT_WARM, 0.20)
      } else {
        out = adj(value, K.sat, P.l)
        out = blend(out, K.tint, K.amount)
        if (night && lampOn) out = blend(adj(out, 1, 1.08), NIGHT_WARM, 0.07)
      }
    }

    if (!lampOn) {
      if (isLine) out = adj(out, 0.18, 0.95)
      else if (isFore) out = adj(out, 0.10, 0.86)
      else out = adj(out, night ? 0.10 : clim ? 0.16 : 0.13, night ? 0.34 : clim && phase === 'day' ? 0.66 : 0.58)
    }

    root.style.setProperty(key, out)
  }

  root.dataset.lamp = lampOn ? 'on' : 'off'
  root.dataset.phase = clim ? phase : 'day'
  root.dataset.weather = kind
  root.dataset.climate = clim ? 'on' : 'off'
  root.style.setProperty('--lamp-warmth', night ? '1' : clim && (phase === 'dawn' || phase === 'dusk') ? '0.5' : '0')
}

export function setThemeTokens(t) { tokens = t; paint() }
export function setLampOn(v) { lampOn = Boolean(v); paint() }
export function setClimate(c) {
  const next = { ...climate, ...c }
  if (next.enabled === climate.enabled && next.phase === climate.phase && next.kind === climate.kind) return
  climate = next
  paint()
}
export const lampIsOn = () => lampOn
export const climateState = () => ({ ...climate })