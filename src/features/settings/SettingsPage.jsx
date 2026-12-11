import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  Settings2, CloudRain, Snowflake, Sun, Leaf, Droplets, CloudOff, MapPin,
  RefreshCw, Shuffle, RotateCcw, Copy, Locate, Moon, Sunrise, Sunset,
  Volume2, VolumeX, Lightbulb, Gamepad2, Sparkles, Wind, Gauge, Eye,
} from 'lucide-react'
import { useWeatherStore, selectKind, selectPhase, selectActive, WEATHER_DEFAULTS } from '@/store/useWeather'
import { useWeather } from '@/hooks/useWeather'
import { useSnowPercent } from '@/hooks/useSnowCap'
import { clearSnow } from '@/lib/snow'
import { useLeycore } from '@/store/useLeycore'
import { useLamp } from '@/store/useLamp'
import { KIND_LABEL, PHASE_LABEL } from '@/lib/weatherApi'
import { MASCOT_LABEL, MASCOT_WINDOW, timeMascotKind, resolveMascotKind } from '@/data/weatherMascots'
import { WeatherCanvas } from '@/features/weather/WeatherOverlay'
import { Button, Card, Chip, SectionHead } from '@/components/ui'
import { cn, sfx, relTime } from '@/lib/utils'
import '@/features/weather/weather.css'

const KIND_ICON = { rain: CloudRain, snow: Snowflake, summer: Sun, autumn: Leaf, spring: Droplets, none: CloudOff }
const PHASE_ICON = { dawn: Sunrise, day: Sun, dusk: Sunset, night: Moon }
const KIND_SWATCH = {
  none: ['#2C2238', '#6C3FA3', '#A296B0'],
  rain: ['#12283E', '#3C6E9F', '#A8D0F0'],
  snow: ['#1E2C3E', '#96B4CE', '#FFFFFF'],
  summer: ['#3A2A0C', '#D9A94F', '#FFF6DC'],
  autumn: ['#3D2410', '#C1913F', '#B03A4C'],
  spring: ['#163A2C', '#3E8F6B', '#BFEEDC'],
}
const STATUS_TEXT = {
  idle: 'Ожидает разрешения',
  granted: 'Геолокация получена',
  denied: 'Доступ запрещён — дефолтная тема',
  unavailable: 'Браузер не поддерживает геолокацию',
  error: 'Ошибка сети — дефолтная тема',
}

function Row({ title, sub, children }) {
  return (
    <div className="wx-row">
      <div className="wx-row-label">
        <div className="wx-row-title">{title}</div>
        {sub && <div className="wx-row-sub">{sub}</div>}
      </div>
      {children}
    </div>
  )
}

function Switch({ on, onChange, label }) {
  return (
    <button
      type="button" role="switch" aria-checked={on} aria-label={label}
      className={cn('wx-switch', on && 'on')}
      onClick={() => { onChange(!on); sfx('tap') }}
    ><i /></button>
  )
}

function Slider({ value, min, max, step = 1, onChange, suffix = '' }) {
  return (
    <div className="flex items-center gap-3" style={{ minWidth: 190, flex: '0 0 auto' }}>
      <input
        type="range" className="wx-range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="wx-val">{value}{suffix}</span>
    </div>
  )
}

export default function SettingsPage() {
  const w = useWeather()
  const s = useWeatherStore()
  const kind = useWeatherStore(selectKind)
  const phase = useWeatherStore(selectPhase)
  const active = useWeatherStore(selectActive)
  const sound = useLeycore((x) => x.sound)
  const toggleSound = useLeycore((x) => x.toggleSound)
  const arcadeMode = useLeycore((x) => x.arcadeMode)
  const toggleArcade = useLeycore((x) => x.toggleArcadeMode)
  const lampOn = useLamp((x) => x.on)
  const toggleLamp = useLamp((x) => x.toggle)

  const snowPct = useSnowPercent()
  const shakeSnow = () => { clearSnow(); sfx('tap'); toast('Снег стряхнули') }

  const [clockTick, setClockTick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setClockTick((v) => v + 1), 30000)
    return () => clearInterval(t)
  }, [])
  const nowTimeKind = useMemo(() => timeMascotKind(), [clockTick])
  const mascotKind = resolveMascotKind(s.mascotMode, nowTimeKind, kind)
  const mascotWin = MASCOT_WINDOW[mascotKind]

  const KIcon = KIND_ICON[kind] || CloudOff
  const PIcon = PHASE_ICON[phase] || Sun
  const swatch = KIND_SWATCH[kind] || KIND_SWATCH.none

  const preset = useMemo(() => JSON.stringify({
    mode: s.mode, kind: s.manualKind, phase: s.manualPhase,
    intensity: s.intensity, density: s.density, wind: s.wind, speed: s.speed, glow: s.glow,
  }, null, 2), [s.mode, s.manualKind, s.manualPhase, s.intensity, s.density, s.wind, s.speed, s.glow])

  const copyPreset = async () => {
    try { await navigator.clipboard.writeText(preset); toast.success('Пресет скопирован') }
    catch { toast.error('Не удалось скопировать') }
    sfx('tap')
  }

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-24 sm:px-6">
      <section className="py-10">
        <SectionHead
          eyebrow="настройки"
          title="Погода, время суток и атмосфера"
          sub="Сайт может жить по реальной погоде за окном: осадки, сезон, рассвет и ночь меняют палитру, оверлей и роль лампочки. Всё ниже применяется мгновенно."
          right={
            <div className="flex flex-wrap gap-2">
              <Chip className={active ? 'border-brass/45 text-brass-hi' : 'border-line text-faint'}>
                <KIcon size={11} />{KIND_LABEL[kind]}
              </Chip>
              <Chip className="border-plum/45 text-plum-hi"><PIcon size={11} />{PHASE_LABEL[phase]}</Chip>
            </div>
          }
        />

        <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
          {/* ЖИВОЙ ПУЛЬТ — всегда виден */}
          <div className="wx-panel p-5">
            <div className="mb-2 flex items-center gap-2 font-display text-[.95rem] font-extrabold">
              <Settings2 size={16} className="text-brass-hi" /> Пульт атмосферы
            </div>

            <Row title="Привязка к реальной погоде" sub="Геолокация → Open-Meteo → сезон, осадки и время суток">
              <Switch on={s.enabled} onChange={s.setEnabled} label="Привязка к реальной погоде" />
            </Row>

            <Row title="Источник" sub={s.enabled ? 'Авто — по координатам. Ручной — крути сам.' : 'Включи привязку, чтобы управлять'}>
              <div className="wx-seg">
                {[['auto', 'АВТО'], ['manual', 'РУЧНОЙ']].map(([k, l]) => (
                  <button key={k} className={s.mode === k ? 'on' : ''} onClick={() => { s.setMode(k); sfx('tap') }}>{l}</button>
                ))}
              </div>
            </Row>

            <Row title="Эффект сезона" sub={s.mode === 'auto' ? 'В авто берётся из погоды' : 'Ручной выбор оверлея'}>
              <select
                className="wx-select" value={s.manualKind} disabled={s.mode === 'auto'}
                onChange={(e) => { s.patch({ manualKind: e.target.value }); sfx('tap') }}
              >
                {['none', 'rain', 'snow', 'summer', 'autumn', 'spring'].map((k) => (
                  <option key={k} value={k}>{KIND_LABEL[k]}</option>
                ))}
              </select>
            </Row>

            <Row title="Время суток" sub="Авто — по восходу/закату. Ночь делает лампу главным источником света">
              <select className="wx-select" value={s.manualPhase} onChange={(e) => { s.patch({ manualPhase: e.target.value }); sfx('tap') }}>
                <option value="auto">Авто</option>
                {['dawn', 'day', 'dusk', 'night'].map((p) => <option key={p} value={p}>{PHASE_LABEL[p]}</option>)}
              </select>
            </Row>

            <Row title="Интенсивность" sub="Сила градиента и прозрачность частиц">
              <Slider value={s.intensity} min={0} max={100} onChange={(v) => s.patch({ intensity: v })} suffix="%" />
            </Row>

            <Row title="Плотность частиц" sub="Капли, снежинки, листья, пылинки">
              <Slider value={s.density} min={0} max={100} onChange={(v) => s.patch({ density: v })} suffix="%" />
            </Row>

            <Row title="Ветер" sub="Наклон дождя и снос листьев">
              <Slider value={s.wind} min={-100} max={100} onChange={(v) => s.patch({ wind: v })} />
            </Row>

            <Row title="Скорость" sub="Темп всей анимации оверлея">
              <Slider value={s.speed} min={25} max={200} step={5} onChange={(v) => s.patch({ speed: v })} suffix="%" />
            </Row>

            <Row title="Свечение и дымка" sub="Солнечные лучи летом, мягкая дымка весной">
              <Switch on={s.glow} onChange={(v) => s.patch({ glow: v })} label="Свечение" />
            </Row>

            <Row title="Снег на интерфейсе" sub="Шапки снега ложатся на кнопки, вкладки и ссылки навигации">
              <Switch on={s.snowCap} onChange={(v) => s.patch({ snowCap: v })} label="Снег на интерфейсе" />
            </Row>

            <Row title="Скорость накопления" sub={`Полный слой за ${s.snowSettle} мин · сейчас ${snowPct}%`}>
              <Slider value={s.snowSettle} min={1} max={15} onChange={(v) => s.patch({ snowSettle: v })} suffix=" мин" />
            </Row>

            <Row title="Слой снега" sub="Идёт снегопад — слой растёт до лимита, без снега тает">
              <div className="flex items-center gap-2">
                <span className="wx-val">{snowPct}%</span>
                <Button variant="ghost" className="!py-2 !text-[.72rem]" disabled={!snowPct} onClick={shakeSnow}>
                  <Snowflake size={13} /> Стряхнуть
                </Button>
              </div>
            </Row>


            <Row title="Бобнит-прогнозист" sub="Выезжает с края, говорит 4 секунды и уезжает">
              <Switch on={s.bobnitEnabled} onChange={(v) => s.patch({ bobnitEnabled: v })} label="Бобнит" />
            </Row>

                        <Row title="Частота Бобнита" sub="Случайный интервал вокруг этого значения">
              <div className="wx-stepper">
                <button onClick={() => { s.patch({ bobnitEvery: Math.max(5, s.bobnitEvery - 1) }); sfx('tap') }}>−</button>
                <span>{s.bobnitEvery} мин</span>
                <button onClick={() => { s.patch({ bobnitEvery: Math.min(30, s.bobnitEvery + 1) }); sfx('tap') }}>+</button>
              </div>
            </Row>

            <Row
              title="Кто выезжает"
              sub={
                mascotWin
                  ? `Сейчас: ${mascotWin.title} · окно ${mascotWin.label}`
                  : nowTimeKind
                    ? `Часы подсказывают: ${MASCOT_WINDOW[nowTimeKind].title}`
                    : 'Вне утреннего и ночного окна — работает погода'
              }
            >
              <select
                className="wx-select" value={s.mascotMode}
                onChange={(e) => { s.patch({ mascotMode: e.target.value }); sfx('tap') }}
              >
                {['auto', 'weather', 'morning', 'night'].map((m) => (
                  <option key={m} value={m}>{MASCOT_LABEL[m]}</option>
                ))}
              </select>
            </Row>

            <Row title="Звук сайта" sub="Единый выключатель всех эффектов и музыки">
              <Switch on={sound} onChange={() => toggleSound()} label="Звук" />
            </Row>

            <Row title="Лампочка" sub={active && phase === 'night' ? 'Ночь: без лампы сайт почти чёрный' : 'Ручной свет поверх климата'}>
              <Switch on={lampOn} onChange={() => toggleLamp()} label="Лампа" />
            </Row>

            <Row title="Аркадный режим" sub="Профиль, аркада и магазин в сайдбаре">
              <Switch on={arcadeMode} onChange={() => toggleArcade()} label="Аркада" />
            </Row>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="ghost" className="!py-2 !text-[.72rem]" onClick={() => { s.reset(); toast('Настройки сброшены') }}>
                <RotateCcw size={13} /> Сброс
              </Button>
              <Button variant="ghost" className="!py-2 !text-[.72rem]" onClick={() => { s.randomize(); sfx('open'); toast('Случайная атмосфера') }}>
                <Shuffle size={13} /> Случайно
              </Button>
              <Button variant="ghost" className="!py-2 !text-[.72rem]" onClick={() => { s.refresh(); toast('Запрашиваем погоду…') }}>
                <RefreshCw size={13} /> Обновить
              </Button>
              <Button variant="ghost" className="!py-2 !text-[.72rem]" onClick={copyPreset}>
                <Copy size={13} /> Пресет
              </Button>
                            <Button variant="brass" className="!py-2 !text-[.72rem]" disabled={mascotKind === 'none'} onClick={() => s.pingBobnit()}>
                <Sparkles size={13} /> Позвать Бобнита
              </Button>
            </div>
          </div>

          {/* СТАТУС + ПРЕВЬЮ */}
          <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
            <Card className="p-4">
              <div className="mb-3 flex items-center gap-2 font-mono text-[.64rem] uppercase tracking-wider text-faint">
                <Eye size={12} /> живое превью
              </div>
              <div className="wx-preview">
                                <div className={`wx-scrim is-${kind}`} style={{ opacity: s.intensity / 100 }} />
                {kind === 'summer' && s.glow && (
                  <>
                    <div className="wx-suncore" style={{ '--wx-op': s.intensity / 100 }} />
                    <div className="wx-sunbeam" style={{ '--wx-op': s.intensity / 100 }} />
                  </>
                )}
                {kind === 'spring' && s.glow && <div className="wx-haze" style={{ '--wx-op': s.intensity / 100 }} />}
                {kind !== 'none' && (
                  <WeatherCanvas
                    kind={kind} density={s.density} wind={s.wind}
                    speed={s.speed} intensity={s.intensity} glow={s.glow}
                  />
                )}
                <span className="wx-preview-tag">{KIND_LABEL[kind]} · {PHASE_LABEL[phase]}</span>
              </div>
              <div className="wx-swatch-row mt-3">
                {swatch.map((c) => <span key={c} className="wx-swatch" style={{ background: c }} />)}
              </div>
            </Card>

            <Card className="p-4">
              <div className="mb-3 flex items-center gap-2 font-mono text-[.64rem] uppercase tracking-wider text-faint">
                <MapPin size={12} /> источник данных
              </div>
              <div className="wx-status-grid">
                <div className="wx-stat"><b>{w.temp !== null ? `${w.temp}°C` : '—'}</b><span>температура</span></div>
                <div className="wx-stat"><b>{w.wind !== null ? `${w.wind}` : '—'}</b><span>ветер км/ч</span></div>
                <div className="wx-stat"><b>{w.humidity !== null ? `${w.humidity}%` : '—'}</b><span>влажность</span></div>
                <div className="wx-stat"><b>{w.data?.label || '—'}</b><span>небо</span></div>
              </div>
              <div className="mt-3 flex flex-col gap-1.5 font-mono text-[.68rem] text-faint">
                <div className="flex justify-between gap-2"><span>Статус</span><b className="text-text text-right">{STATUS_TEXT[s.status]}</b></div>
                <div className="flex justify-between gap-2"><span>Координаты</span><b className="text-text">{s.coords ? `${s.coords.lat}, ${s.coords.lon}` : '—'}</b></div>
                <div className="flex justify-between gap-2"><span>Восход</span><b className="text-text">{w.sunrise ? new Date(w.sunrise).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : '—'}</b></div>
                <div className="flex justify-between gap-2"><span>Закат</span><b className="text-text">{w.sunset ? new Date(w.sunset).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : '—'}</b></div>
                <div className="flex justify-between gap-2"><span>Обновлено</span><b className="text-text">{s.updatedAt ? relTime(s.updatedAt) : '—'}</b></div>
              </div>
              {(s.status === 'denied' || s.status === 'unavailable' || s.status === 'error') && (
                <div className="wx-note mt-3">
                  {s.status === 'denied'
                    ? 'Ты запретил геолокацию — сайт живёт на дефолтной теме без оверлеев. Разреши доступ в адресной строке или включи ручной режим.'
                    : s.status === 'unavailable'
                      ? 'Браузер не отдаёт геолокацию. Ручной режим работает полностью.'
                      : `Погода не прилетела: ${s.error || 'сеть'}. Тема осталась дефолтной.`}
                </div>
              )}
              <div className="mt-3 flex gap-2">
                <Button variant="ghost" className="flex-1 !py-2 !text-[.72rem]" onClick={() => { s.locate(); toast('Запрашиваем доступ…') }}>
                  <Locate size={13} /> Геолокация
                </Button>
                <Button variant="ghost" className="flex-1 !py-2 !text-[.72rem]" onClick={() => { s.patch({ mode: 'manual' }); sfx('open') }}>
                  <Gauge size={13} /> Ручной
                </Button>
              </div>
            </Card>

            <Card className="p-4">
              <div className="mb-2 flex items-center gap-2 font-display text-[.82rem] font-extrabold">
                {sound ? <Volume2 size={14} className="text-ok" /> : <VolumeX size={14} className="text-faint" />}
                Как это работает
              </div>
              <ul className="flex flex-col gap-1.5 text-[.76rem] leading-relaxed text-muted">
                <li className="flex gap-2"><Wind size={12} className="mt-0.5 shrink-0 text-plum-hi" /> Осадки всегда важнее сезона: дождь и снег перекрывают лето.</li>
                <li className="flex gap-2"><Lightbulb size={12} className="mt-0.5 shrink-0 text-brass-hi" /> Ночью лампа гасит темноту и горит теплее; днём она почти не нужна.</li>
                <li className="flex gap-2"><Snowflake size={12} className="mt-0.5 shrink-0 text-info" /> Снег копит шапки на кнопках и вкладках: чем дольше сидишь, тем толще слой (лимит есть).</li>
                <li className="flex gap-2"><Gamepad2 size={12} className="mt-0.5 shrink-0 text-rose-hi" /> Выключил привязку — чистая тема, лампа как обычно.</li>
              </ul>
            </Card>
          </div>
        </div>
      </section>
    </div>
  )
}