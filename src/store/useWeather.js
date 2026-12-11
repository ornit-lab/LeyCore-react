import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { debouncedStorage } from '@/lib/persistStorage'
import { getPosition, fetchWeather, computePhase, localPhase } from '@/lib/weatherApi'

export const WEATHER_DEFAULTS = {
  enabled: true,
  mode: 'auto',
  manualKind: 'summer',
  manualPhase: 'auto',
  intensity: 72,
  density: 58,
  wind: 22,
  speed: 100,
  glow: true,
  snowCap: true,
  snowSettle: 5,
  bobnitEnabled: true,
  bobnitEvery: 14,
  mascotMode: 'auto',
}

export const useWeatherStore = create(
  persist(
    (set, get) => ({
      ...WEATHER_DEFAULTS,
      status: 'idle',
      coords: null,
      data: null,
      kind: 'none',
      phase: 'day',
      error: null,
      updatedAt: 0,
      lastBobnitAt: 0,
      bobnitPing: 0,
      busy: false,

      patch: (p) => set(p),
      setEnabled: (v) => {
        set({ enabled: Boolean(v) })
        if (v && get().mode === 'auto' && get().status === 'idle') get().locate()
      },
      setMode: (mode) => {
        set({ mode })
        if (mode === 'auto' && get().enabled && get().status === 'idle') get().locate()
      },

      locate: async () => {
        if (get().busy) return
        set({ busy: true, error: null })
        const pos = await getPosition()
        if (!pos.ok) {
          set({ status: pos.status, error: pos.message || null, kind: 'none', phase: 'day', busy: false, coords: null })
          return
        }
        set({ coords: { lat: pos.lat, lon: pos.lon }, status: 'granted' })
        await get().refresh()
        set({ busy: false })
      },

      refresh: async () => {
        const c = get().coords
        if (!c) { await get().locate(); return }
        set({ busy: true })
        try {
          const data = await fetchWeather(c.lat, c.lon)
          set({ data, kind: data.kind, phase: data.phase, status: 'granted', updatedAt: data.at, error: null, busy: false })
        } catch (e) {
          set({ status: 'error', error: e?.message || 'Сеть недоступна', busy: false })
        }
      },

      tickPhase: () => {
        const { data, mode, enabled } = get()
        if (!enabled || mode === 'manual') return
        const next = data ? computePhase(data.sunrise, data.sunset, data.isDay) : localPhase()
        if (next !== get().phase) set({ phase: next })
      },

      markBobnit: () => set({ lastBobnitAt: Date.now() }),
      pingBobnit: () => set({ bobnitPing: get().bobnitPing + 1 }),

      reset: () => set({ ...WEATHER_DEFAULTS }),
      randomize: () => {
        const kinds = ['rain', 'snow', 'summer', 'autumn', 'spring']
        const phases = ['dawn', 'day', 'dusk', 'night']
        const pick = (a) => a[Math.floor(Math.random() * a.length)]
        set({
          mode: 'manual',
          manualKind: pick(kinds),
          manualPhase: pick(phases),
          intensity: 45 + Math.floor(Math.random() * 55),
          density: 30 + Math.floor(Math.random() * 65),
          wind: Math.floor(Math.random() * 160) - 80,
          speed: 60 + Math.floor(Math.random() * 110),
          glow: Math.random() > 0.3,
        })
      },
    }),
    {
      name: 'leycore-weather-v1',
      storage: createJSONStorage(() => debouncedStorage),
      partialize: (s) => ({
        enabled: s.enabled, mode: s.mode, manualKind: s.manualKind, manualPhase: s.manualPhase,
        intensity: s.intensity, density: s.density, wind: s.wind, speed: s.speed, glow: s.glow,
        snowCap: s.snowCap, snowSettle: s.snowSettle,
                bobnitEnabled: s.bobnitEnabled, bobnitEvery: s.bobnitEvery, mascotMode: s.mascotMode,
        coords: s.coords, data: s.data, kind: s.kind, phase: s.phase,
        status: s.status === 'granted' ? 'granted' : 'idle',
        updatedAt: s.updatedAt, lastBobnitAt: s.lastBobnitAt,
      }),
    }
  )
)

export const selectKind = (s) => {
  if (!s.enabled) return 'none'
  if (s.mode === 'manual') return s.manualKind
  if (s.status !== 'granted') return 'none'
  return s.kind || 'none'
}

export const selectPhase = (s) => {
  if (!s.enabled) return 'day'
  if (s.manualPhase && s.manualPhase !== 'auto') return s.manualPhase
  if (s.mode === 'manual') return localPhase()
  if (s.status !== 'granted') return 'day'
  return s.phase || 'day'
}

export const selectActive = (s) => s.enabled && (s.mode === 'manual' || s.status === 'granted')