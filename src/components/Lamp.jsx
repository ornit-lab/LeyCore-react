import { useEffect, useState } from 'react'
import { useLamp } from '@/store/useLamp'
import { useWeatherStore, selectPhase, selectActive } from '@/store/useWeather'
import { sfx } from '@/lib/utils'

export function LampScrim() {
  return (
    <>
      <div className="lamp-room-glow" />
      <div className="lamp-scrim-dark" />
    </>
  )
}

export default function Lamp() {
  const on = useLamp((s) => s.on)
  const hintSeen = useLamp((s) => s.hintSeen)
  const toggle = useLamp((s) => s.toggle)
  const swing = useLamp((s) => s.swing)
  const phase = useWeatherStore(selectPhase)
  const climate = useWeatherStore(selectActive)
  const [anim, setAnim] = useState(false)

  const nightNeed = climate && phase === 'night' && !on
  const hint = !on && (!hintSeen || nightNeed)

  useEffect(() => {
    if (!swing) return
    setAnim(true)
    const t = setTimeout(() => setAnim(false), 1150)
    return () => clearTimeout(t)
  }, [swing])

  return (
    <button
      type="button"
      className={`lamp-btn${anim ? ' is-swing' : ''}${hint ? ' is-hint' : ''}`}
      onClick={() => { const next = toggle(); sfx(next ? 'open' : 'close') }}
      aria-pressed={on}
      title={on ? 'Выключить свет на сайте' : nightNeed ? 'Ночь — включи свет' : 'Включить свет на сайте'}
    >
      <span className="lamp-cord" />
      <span className="lamp-cap" />
      <span className="lamp-halo" />
      <span className="lamp-bulb">
        <span className="lamp-filament">
          <svg viewBox="0 0 24 24" fill="none" strokeWidth="2.2" strokeLinecap="round">
            <path d="M9 17c0-3-3-4-3-7a6 6 0 0 1 12 0c0 3-3 4-3 7" />
            <path d="M10 20h4" />
          </svg>
        </span>
      </span>
      {hint && <span className="lamp-hint-chip">{nightNeed ? 'ночь · включи' : 'нажми · свет'}</span>}
    </button>
  )
}