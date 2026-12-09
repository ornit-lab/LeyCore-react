import { useEffect } from 'react'
import { useWeatherStore, selectKind, selectPhase, selectActive } from '@/store/useWeather'
import { setClimate } from '@/lib/appearance'
import { localPhase } from '@/lib/weatherApi'

const REFRESH_MS = 10 * 60000
const PHASE_MS = 60000

export function useWeather() {
  const enabled = useWeatherStore((s) => s.enabled)
  const mode = useWeatherStore((s) => s.mode)
  const status = useWeatherStore((s) => s.status)
  const kind = useWeatherStore(selectKind)
  const phase = useWeatherStore(selectPhase)
  const active = useWeatherStore(selectActive)
  const data = useWeatherStore((s) => s.data)
  const coords = useWeatherStore((s) => s.coords)
  const busy = useWeatherStore((s) => s.busy)
  const error = useWeatherStore((s) => s.error)

  useEffect(() => {
    const st = useWeatherStore.getState()
    if (!st.enabled || st.mode !== 'auto') return
    if (st.status === 'denied' || st.status === 'unavailable') return
    if (st.coords && st.data && Date.now() - st.updatedAt < REFRESH_MS) {
      st.tickPhase()
      return
    }
    if (st.coords) st.refresh()
    else st.locate()
  }, [enabled, mode])

  useEffect(() => {
    if (!enabled || mode !== 'auto') return
    const a = setInterval(() => {
      const st = useWeatherStore.getState()
      if (st.status === 'granted' && st.coords) st.refresh()
    }, REFRESH_MS)
    const b = setInterval(() => useWeatherStore.getState().tickPhase(), PHASE_MS)
    const onVis = () => {
      if (document.hidden) return
      const st = useWeatherStore.getState()
      st.tickPhase()
      if (st.mode === 'auto' && st.coords && Date.now() - st.updatedAt > REFRESH_MS) st.refresh()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(a); clearInterval(b)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [enabled, mode])

  useEffect(() => {
    setClimate({ enabled: active, kind, phase: active ? phase : 'day' })
  }, [active, kind, phase])

  useEffect(() => () => setClimate({ enabled: false, kind: 'none', phase: 'day' }), [])

  return {
    enabled, mode, status, kind, phase, active, data, coords, busy, error,
    temp: data?.temp ?? null,
    label: data?.label ?? null,
    wind: data?.wind ?? null,
    humidity: data?.humidity ?? null,
    sunrise: data?.sunrise ?? null,
    sunset: data?.sunset ?? null,
    updatedAt: useWeatherStore.getState().updatedAt,
    fallbackPhase: localPhase(),
    setEnabled: useWeatherStore.getState().setEnabled,
    refresh: useWeatherStore.getState().refresh,
    locate: useWeatherStore.getState().locate,
  }
}

export default useWeather