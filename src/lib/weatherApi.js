// Open-Meteo — бесплатный аналог OpenWeatherMap, без API-ключа и с открытым CORS.
const ENDPOINT = 'https://api.open-meteo.com/v1/forecast'

const SNOW = new Set([71, 73, 75, 77, 85, 86])
const RAIN = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99])
const FOG = new Set([45, 48])

export const WMO_LABEL = {
  0: 'Ясно', 1: 'Малооблачно', 2: 'Облачно', 3: 'Пасмурно',
  45: 'Туман', 48: 'Изморозь',
  51: 'Морось', 53: 'Морось', 55: 'Морось', 56: 'Ледяная морось', 57: 'Ледяная морось',
  61: 'Небольшой дождь', 63: 'Дождь', 65: 'Сильный дождь',
  66: 'Ледяной дождь', 67: 'Ледяной дождь',
  71: 'Небольшой снег', 73: 'Снег', 75: 'Сильный снег', 77: 'Снежные зёрна',
  80: 'Ливень', 81: 'Ливень', 82: 'Сильный ливень',
  85: 'Снегопад', 86: 'Сильный снегопад',
  95: 'Гроза', 96: 'Гроза с градом', 99: 'Гроза с градом',
}

export const KIND_LABEL = {
  none: 'Без эффектов',
  rain: 'Дождь',
  snow: 'Снег',
  summer: 'Лето',
  autumn: 'Осень',
  spring: 'Весна',
}

export const PHASE_LABEL = {
  dawn: 'Рассвет', day: 'День', dusk: 'Закат', night: 'Ночь',
}

export function classify(code, temp, month) {
  if (SNOW.has(code)) return 'snow'
  if (RAIN.has(code)) return temp <= -1 ? 'snow' : 'rain'
  if (FOG.has(code)) return 'spring'
  if (temp <= -1) return 'snow'
  if (month >= 5 && month <= 7) return 'summer'
  if (month >= 8 && month <= 10) return 'autumn'
  if (month >= 2 && month <= 4) return 'spring'
  return temp <= 2 ? 'snow' : 'spring'
}

export function computePhase(sunrise, sunset, isDay) {
  const now = Date.now()
  const sr = sunrise ? new Date(sunrise).getTime() : NaN
  const ss = sunset ? new Date(sunset).getTime() : NaN
  if (Number.isFinite(sr) && Number.isFinite(ss)) {
    const W = 42 * 60000
    if (Math.abs(now - sr) <= W) return 'dawn'
    if (Math.abs(now - ss) <= W) return 'dusk'
    if (now < sr || now > ss) return 'night'
    return 'day'
  }
  if (typeof isDay === 'number') return isDay ? 'day' : 'night'
  const h = new Date().getHours()
  if (h >= 5 && h < 8) return 'dawn'
  if (h >= 8 && h < 18) return 'day'
  if (h >= 18 && h < 21) return 'dusk'
  return 'night'
}

export function localPhase() {
  const h = new Date().getHours()
  if (h >= 5 && h < 8) return 'dawn'
  if (h >= 8 && h < 18) return 'day'
  if (h >= 18 && h < 21) return 'dusk'
  return 'night'
}

export function getPosition() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve({ ok: false, status: 'unavailable' })
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({
        ok: true,
        status: 'granted',
        lat: Number(pos.coords.latitude.toFixed(4)),
        lon: Number(pos.coords.longitude.toFixed(4)),
      }),
      (err) => resolve({
        ok: false,
        status: err && err.code === 1 ? 'denied' : 'error',
        message: err?.message || 'Геолокация недоступна',
      }),
      { enableHighAccuracy: false, timeout: 9000, maximumAge: 15 * 60000 }
    )
  })
}

export async function fetchWeather(lat, lon) {
  const url = `${ENDPOINT}?latitude=${lat}&longitude=${lon}`
    + '&current=temperature_2m,relative_humidity_2m,weather_code,is_day,wind_speed_10m'
    + '&daily=sunrise,sunset&timezone=auto&forecast_days=1'
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 11000)
  try {
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) throw new Error('HTTP ' + res.status)
    const j = await res.json()
    const c = j.current || {}
    const sunrise = j.daily?.sunrise?.[0] || null
    const sunset = j.daily?.sunset?.[0] || null
    const temp = Number(c.temperature_2m ?? 0)
    const code = Number(c.weather_code ?? 0)
    return {
      temp: Math.round(temp),
      code,
      label: WMO_LABEL[code] || 'Погода',
      humidity: Number(c.relative_humidity_2m ?? 0),
      wind: Math.round(Number(c.wind_speed_10m ?? 0)),
      isDay: Number(c.is_day ?? 1),
      sunrise, sunset,
      timezone: j.timezone || 'auto',
      kind: classify(code, temp, new Date().getMonth()),
      phase: computePhase(sunrise, sunset, Number(c.is_day ?? 1)),
      at: Date.now(),
    }
  } finally {
    clearTimeout(timer)
  }
}