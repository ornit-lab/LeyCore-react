import { useNavigate } from 'react-router-dom'
import { CloudRain, Snowflake, Sun, Leaf, Droplets, CloudOff, Moon, Sunrise, Sunset } from 'lucide-react'
import { useWeatherStore, selectKind, selectPhase, selectActive } from '@/store/useWeather'
import { sfx } from '@/lib/utils'
import './weather.css'

const ICON = { rain: CloudRain, snow: Snowflake, summer: Sun, autumn: Leaf, spring: Droplets, none: CloudOff }
const PHASE_ICON = { dawn: Sunrise, day: Sun, dusk: Sunset, night: Moon }

export default function WeatherChip() {
  const navigate = useNavigate()
  const kind = useWeatherStore(selectKind)
  const phase = useWeatherStore(selectPhase)
  const active = useWeatherStore(selectActive)
  const data = useWeatherStore((s) => s.data)
  const mode = useWeatherStore((s) => s.mode)
  const Icon = ICON[kind] || CloudOff
  const PIcon = PHASE_ICON[phase] || Sun

  return (
    <button
      type="button"
      className={`wx-chip${active ? ' is-live' : ''}`}
      onClick={() => { sfx('tap'); navigate('/settings') }}
      title="Погода и время суток · настройки"
    >
      <Icon size={15} />
      <span className="wx-chip-temp hidden sm:inline">
        {active ? (mode === 'manual' ? 'РУЧНОЙ' : data ? `${data.temp}°` : '—') : 'ВЫКЛ'}
      </span>
      <PIcon size={13} className="hidden md:block" />
    </button>
  )
}