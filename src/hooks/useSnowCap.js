import { useEffect, useSyncExternalStore } from 'react'
import { useWeatherStore, selectKind, selectActive } from '@/store/useWeather'
import { tickSnow, subscribeSnow, getSnowPercent, clearSnow } from '@/lib/snow'

const MELT_MS = 45000

/* Тик накопления снега на интерфейсе. Вызывается рядом с useWeather() в Shell */
export function useSnowCap() {
  const active = useWeatherStore(selectActive)
  const kind = useWeatherStore(selectKind)
  const snowCap = useWeatherStore((s) => s.snowCap)
  const snowSettle = useWeatherStore((s) => s.snowSettle)
  const density = useWeatherStore((s) => s.density)

  useEffect(() => {
    if (!snowCap) clearSnow()
    const tick = () => tickSnow({
      snowing: active && snowCap && kind === 'snow',
      // плотность частиц ускоряет набор: при 58% получается ровно snowSettle минут
      fullMs: (snowSettle * 60000) / (0.55 + density / 140),
      meltMs: MELT_MS,
      hidden: document.hidden,
    })
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [active, kind, snowCap, snowSettle, density])
}

/* Текущий слой в процентах — для живого пульта в настройках */
export function useSnowPercent() {
  return useSyncExternalStore(subscribeSnow, getSnowPercent, getSnowPercent)
}
