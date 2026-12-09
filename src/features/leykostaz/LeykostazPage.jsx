import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Repeat1, Volume2, VolumeX,
  Heart, Search, Timer, X, CloudRain, Leaf, Zap, Sparkles, ArrowUpDown,
  AlertTriangle, Loader2, ListMusic, Clock3,
} from 'lucide-react'
import { TRACKS, MOODS, BOBNIT_PLAYER_LINES, totalSeconds, fmtTime } from '@/data/tracks'
import { coverArt } from '@/lib/coverArt'
import { engine, usePlayerState } from '@/lib/player'
import { usePlayer } from '@/store/usePlayer'
import { useLeycore } from '@/store/useLeycore'
import { Button, Card, Chip, SectionHead } from '@/components/ui'
import { cn, sfx, dayKey, hashStr } from '@/lib/utils'
import { isMobile } from '@/lib/perf'
import Visualizer from './Visualizer'

const MOOD_ICON = { all: Sparkles, sad: CloudRain, calm: Leaf, cheerful: Zap }
const ACCENT = {
  plum: ['text-plum-hi', 'border-plum/50', 'bg-plum/12'],
  info: ['text-info', 'border-info/50', 'bg-info/12'],
  ok: ['text-ok', 'border-ok/50', 'bg-ok/12'],
  brass: ['text-brass-hi', 'border-brass/50', 'bg-brass/12'],
}

function Cover({ track, className }) {
  const [src, setSrc] = useState(track.cover)
  useEffect(() => setSrc(track.cover), [track.id, track.cover])
  return (
    <img
      src={src}
      onError={() => setSrc(coverArt(track))}
      alt={track.title}
      className={cn('object-cover', className)}
      loading="lazy"
    />
  )
}

function Scrub({ value, max, onChange, hex = '#8257BE', tall = false, label }) {
  const ref = useRef(null)
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  const pick = (e) => {
    const r = ref.current.getBoundingClientRect()
    onChange(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * max)
  }
  return (
    <div
      ref={ref} role="slider" tabIndex={0} aria-label={label}
      aria-valuenow={Math.round(value)} aria-valuemax={Math.round(max)} aria-valuemin={0}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pick(e) }}
      onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) pick(e) }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); onChange(Math.min(max, value + max * 0.05)) }
        if (e.key === 'ArrowLeft') { e.preventDefault(); onChange(Math.max(0, value - max * 0.05)) }
      }}
      className="lyr-scrub group relative w-full cursor-pointer touch-none py-2"
    >
      {/* сам трек тонкий, но зона нажатия — вся обёртка с вертикальными отступами (палец попадает) */}
      <div className={cn('relative w-full overflow-hidden rounded-full bg-raised', tall ? 'h-2.5' : 'h-1.5')}>
        <div className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-100 ease-linear"
          style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${hex}, #C8628A)` }} />
      </div>
      <div className="pointer-events-none absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
        style={{ left: `${pct}%`, background: hex }} />
    </div>
  )
}

function EqIcon({ hex }) {
  return (
    <span className="flex h-4 shrink-0 items-end gap-[2px]">
      {[0, 1, 2].map((i) => (
        <span key={i} className="eq-bar w-[3px] rounded-full"
          style={{ background: hex, height: `${[10, 16, 7][i]}px`, animation: `eqBar .9s ${i * 0.15}s infinite ease-in-out alternate` }} />
      ))}
    </span>
  )
}

export default function LeykostazPage() {
  const st = usePlayerState()
  const p = usePlayer()
  const pushRecent = useLeycore((s) => s.pushRecent)
  const [query, setQuery] = useState('')
  const [bobnitIdx, setBobnitIdx] = useState(() => hashStr(dayKey()) % BOBNIT_PLAYER_LINES.length)

  const current = TRACKS.find((t) => t.id === st.trackId) || null
  const mood = MOODS[p.mood] || MOODS.all
  const activeMood = current ? MOODS[current.cat] : mood
  const [cTxt, cBrd] = ACCENT[activeMood.accent] || ACCENT.plum

  const visible = useMemo(() => {
    let list = TRACKS.filter((t) => p.mood === 'all' || t.cat === p.mood)
    if (p.favOnly) list = list.filter((t) => p.favorites.includes(t.id))
    const q = query.trim().toLowerCase()
    if (q) list = list.filter((t) => t.title.toLowerCase().includes(q) || t.note.toLowerCase().includes(q))
    if (p.sort === 'title') list = [...list].sort((a, b) => a.title.localeCompare(b.title))
    if (p.sort === 'long') list = [...list].sort((a, b) => b.seconds - a.seconds)
    if (p.sort === 'short') list = [...list].sort((a, b) => a.seconds - b.seconds)
    return list
  }, [p.mood, p.favOnly, p.favorites, p.sort, query])

  const ids = visible.map((t) => t.id).join(',')
  useEffect(() => { engine.setQueue(ids.split(',').filter(Boolean)) }, [ids])

  useEffect(() => {
    if (!st.trackId) {
      const last = TRACKS.find((t) => t.id === p.lastTrackId) || TRACKS[0]
      engine.load(last, false)
    }
  }, []) // eslint-disable-line

  const playTrack = (t) => {
    engine.setQueue(visible.map((x) => x.id))
    if (st.trackId === t.id) { engine.toggle(); return }
    engine.load(t, true)
    sfx('tap')
    pushRecent({
      id: `track-${t.id}`, kind: 'track', title: t.title,
      meta: `${MOODS[t.cat].label} · ${t.duration}`,
      excerpt: t.note,
      body: `${t.note}\n\nНастроение: ${MOODS[t.cat].label}\nДлительность: ${t.duration}\nФайл: ${t.file.split('/').pop()}`,
      at: Date.now(),
    })
  }

  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (e.code === 'Space') { e.preventDefault(); engine.toggle() }
      else if (e.key === 'ArrowRight') { e.preventDefault(); engine.seekBy(5) }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); engine.seekBy(-5) }
      else if (e.key === 'ArrowUp') { e.preventDefault(); p.setVolume(p.volume + 0.05) }
      else if (e.key === 'ArrowDown') { e.preventDefault(); p.setVolume(p.volume - 0.05) }
      else if (k === 'n') engine.next()
      else if (k === 'p') engine.prev()
      else if (k === 'm') p.toggleMute()
      else if (k === 's') p.toggleShuffle()
      else if (k === 'r') p.cycleRepeat()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [p])

  const totalLabel = `${Math.floor(totalSeconds / 60)} мин`
  const sleepLabel = st.sleepLeft > 0 ? fmtTime(st.sleepLeft) : null

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-28 sm:px-6">
      <style>{`@keyframes eqBar{from{transform:scaleY(.4)}to{transform:scaleY(1)}}`}</style>

      <section className="py-10">
        <SectionHead
          eyebrow="лей + стаз"
          title="Остановка времени"
          sub="Лэйкор замирает — начинается нейронное восстановление. Пятнадцать треков в трёх настроениях: выбери частоту и дай голове перезагрузиться."
          right={
            <div className="flex flex-wrap gap-2">
              <Chip className="border-plum/45 text-plum-hi"><ListMusic size={11} />{TRACKS.length} треков</Chip>
              <Chip className="border-brass/45 text-brass-hi"><Clock3 size={11} />{totalLabel}</Chip>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
          {/* ——— ПЛЕЕР ——— */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <Card className="mx-auto w-full max-w-[400px] overflow-hidden lg:max-w-none">
              <div className="relative aspect-square w-full">
                {current
                  ? <Cover track={current} className="absolute inset-0 size-full" />
                  : <div className="absolute inset-0 bg-raised" />}
                <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/25 to-transparent" />
                {st.playing && (
                  <div className="absolute top-3 left-3">
                    <Chip className={cn(cBrd, cTxt, 'backdrop-blur-md')}>
                      <EqIcon hex={activeMood.hex} /> играет
                    </Chip>
                  </div>
                )}
                {current && (
                  <button
                    onClick={() => { const added = p.toggleFav(current.id); sfx('tap'); toast(added ? 'Добавлено в избранное' : 'Убрано из избранного') }}
                    aria-label="В избранное"
                    className={cn('absolute top-3 right-3 grid size-9 place-items-center rounded-md border backdrop-blur-md transition',
                      p.favorites.includes(current.id) ? 'border-rose/60 bg-rose/20 text-rose-hi' : 'border-line bg-ink/50 text-muted hover:text-text')}
                  >
                    <Heart size={16} fill={p.favorites.includes(current.id) ? 'currentColor' : 'none'} />
                  </button>
                )}
              </div>

              <div className="p-5">
                <div className={cn('chip mb-3', cBrd, cTxt)}>{activeMood.label} · {activeMood.sub}</div>
                <h3 className="font-display text-xl leading-tight font-extrabold">{current?.title || 'Выбери трек'}</h3>
                <p className="mt-2 min-h-[3.6rem] text-[.85rem] leading-relaxed text-muted">
                  {current?.note || 'Пятнадцать треков ждут справа. Нажми на любой — плеер подхватит очередь.'}
                </p>

                {st.error && (
                  <div className="mt-3 flex items-start gap-2 rounded-md border border-crimson/50 bg-crimson/12 p-3 text-[.76rem] leading-snug text-crimson-hi">
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                    <span>
                      {st.error}. Положи <b className="font-mono">{current?.file.split('/').pop()}</b> в папку <b className="font-mono">public/</b> — имя файла менять нельзя.
                    </span>
                  </div>
                )}

                <div className="mt-4 rounded-md border border-line bg-ink/40 px-3 pt-3">
                  <Visualizer hex={activeMood.hex} hex2={activeMood.hex2} height={isMobile() ? 56 : 76} />
                </div>

                <div className="mt-4">
                  <Scrub tall label="Позиция трека" value={st.current} max={st.duration || current?.seconds || 1}
                    hex={activeMood.hex} onChange={(v) => engine.seek(v)} />
                  <div className="mt-2 flex justify-between font-mono text-[.68rem] text-faint">
                    <span>{fmtTime(st.current)}</span>
                    <span>{fmtTime(st.duration || current?.seconds || 0)}</span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                  <button onClick={() => { p.toggleShuffle(); sfx('tap') }} aria-label="Перемешать"
                    className={cn('grid size-9 place-items-center rounded-md border transition sm:size-10',
                      p.shuffle ? 'border-plum/60 bg-plum/16 text-plum-hi' : 'border-line bg-raised text-muted hover:text-text')}>
                    <Shuffle size={16} />
                  </button>
                  <button onClick={() => engine.prev()} aria-label="Предыдущий"
                    className="grid size-10 place-items-center rounded-md border border-line bg-raised text-text transition hover:border-plum sm:size-11">
                    <SkipBack size={18} />
                  </button>
                  <button onClick={() => engine.toggle()} aria-label={st.playing ? 'Пауза' : 'Играть'}
                    className="btn btn-primary !size-14 !rounded-full !p-0 sm:!size-16">
                    {st.loading ? <Loader2 size={22} className="animate-spin" />
                      : st.playing ? <Pause size={24} /> : <Play size={24} className="ml-0.5" />}
                  </button>
                  <button onClick={() => engine.next()} aria-label="Следующий"
                    className="grid size-10 place-items-center rounded-md border border-line bg-raised text-text transition hover:border-plum sm:size-11">
                    <SkipForward size={18} />
                  </button>
                  <button onClick={() => { const r = p.cycleRepeat(); sfx('tap'); toast(r === 'off' ? 'Повтор выключен' : r === 'all' ? 'Повтор очереди' : 'Повтор трека') }}
                    aria-label="Повтор"
                    className={cn('grid size-9 place-items-center rounded-md border transition sm:size-10',
                      p.repeat !== 'off' ? 'border-brass/60 bg-brass/16 text-brass-hi' : 'border-line bg-raised text-muted hover:text-text')}>
                    {p.repeat === 'one' ? <Repeat1 size={16} /> : <Repeat size={16} />}
                  </button>
                </div>

                <div className="mt-5 flex items-center gap-3">
                  <button onClick={() => { p.toggleMute(); sfx('tap') }} aria-label="Звук"
                    className={cn('grid size-9 shrink-0 place-items-center rounded-md border transition',
                      p.muted ? 'border-crimson/50 bg-crimson/12 text-crimson-hi' : 'border-ok/50 bg-ok/12 text-ok')}>
                    {p.muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                  </button>
                  <div className="flex-1">
                    <Scrub label="Громкость" value={p.muted ? 0 : p.volume} max={1} hex="#3E8F6B"
                      onChange={(v) => p.setVolume(v)} />
                  </div>
                  <span className="w-9 shrink-0 text-right font-mono text-[.68rem] text-faint">
                    {Math.round((p.muted ? 0 : p.volume) * 100)}
                  </span>
                </div>

                <div className="hair my-5" />

                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-mono text-[.68rem] tracking-wider text-faint uppercase">
                    <Timer size={13} /> таймер сна
                  </span>
                  {sleepLabel ? (
                    <button onClick={() => engine.setSleep(0)}
                      className="flex items-center gap-1.5 rounded-md border border-brass/50 bg-brass/12 px-2.5 py-1 font-mono text-[.68rem] text-brass-hi">
                      {sleepLabel} <X size={11} />
                    </button>
                  ) : (
                    <div className="flex gap-1.5">
                      {[15, 30, 60].map((m) => (
                        <button key={m} onClick={() => { engine.setSleep(m); toast(`Плеер уснёт через ${m} мин`) }}
                          className="rounded-md border border-line bg-raised px-2 py-1 font-mono text-[.66rem] text-muted transition hover:border-plum hover:text-text">
                          {m}м
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 rounded-md border border-line-soft bg-ink/40 p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="font-mono text-[.62rem] tracking-wider text-brass uppercase">бобнит шепчет</span>
                    <button onClick={() => setBobnitIdx((i) => (i + 1) % BOBNIT_PLAYER_LINES.length)}
                      className="font-mono text-[.62rem] text-faint transition hover:text-text">ещё →</button>
                  </div>
                  <p className="text-[.79rem] leading-relaxed text-muted italic">«{BOBNIT_PLAYER_LINES[bobnitIdx]}»</p>
                </div>

                <div className="mt-4 hidden flex-wrap gap-x-3 gap-y-1 font-mono text-[.6rem] text-faint/80 sm:flex">
                  <span>Space — пуск</span><span>← → — ±5с</span><span>↑ ↓ — звук</span>
                  <span>N / P — трек</span><span>M — mute</span><span>S — shuffle</span><span>R — repeat</span>
                </div>
              </div>
            </Card>
          </div>

          {/* ——— ПЛЕЙЛИСТ ——— */}
          <div>
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Object.values(MOODS).map((m) => {
                const Icon = MOOD_ICON[m.id]
                const [t, b, g] = ACCENT[m.accent]
                const on = p.mood === m.id
                const count = m.id === 'all' ? TRACKS.length : TRACKS.filter((x) => x.cat === m.id).length
                return (
                  <button key={m.id} onClick={() => { p.setMood(m.id); sfx('open') }}
                    className={cn('surface rounded-lg p-3.5 text-left transition', on ? cn(b, g) : 'hover:border-plum/40')}>
                    <Icon size={18} className={on ? t : 'text-faint'} />
                    <div className={cn('mt-2.5 font-display text-[.82rem] font-extrabold', on ? t : 'text-text')}>{m.label}</div>
                    <div className="mt-0.5 font-mono text-[.6rem] text-faint">{count} · {m.sub}</div>
                  </button>
                )
              })}
            </div>

            <Card className="mb-4 flex flex-wrap items-center gap-3 p-3">
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-md border border-line bg-ink/50 px-3">
                <Search size={15} className="shrink-0 text-faint" />
                <input value={query} onChange={(e) => setQuery(e.target.value)}
                  placeholder="Поиск по трекам и описаниям..."
                  className="w-full bg-transparent py-2.5 text-[.85rem] outline-none placeholder:text-faint" />
                {query && (
                  <button onClick={() => setQuery('')} aria-label="Очистить" className="text-faint hover:text-text"><X size={14} /></button>
                )}
              </div>

              <div className="flex items-center gap-2 rounded-md border border-line bg-ink/50 px-2.5">
                <ArrowUpDown size={14} className="text-faint" />
                <select value={p.sort} onChange={(e) => p.setSort(e.target.value)}
                  className="bg-transparent py-2.5 text-[.8rem] outline-none [&>option]:bg-panel">
                  <option value="default">По подборке</option>
                  <option value="title">По названию</option>
                  <option value="long">Сначала длинные</option>
                  <option value="short">Сначала короткие</option>
                </select>
              </div>

              <button onClick={() => { p.toggleFavOnly(); sfx('tap') }}
                className={cn('flex items-center gap-2 rounded-md border px-3 py-2.5 text-[.78rem] transition',
                  p.favOnly ? 'border-rose/60 bg-rose/14 text-rose-hi' : 'border-line bg-raised text-muted hover:text-text')}>
                <Heart size={14} fill={p.favOnly ? 'currentColor' : 'none'} />
                Избранное · {p.favorites.length}
              </button>
            </Card>

            <div className="mb-3 flex items-center justify-between font-mono text-[.66rem] tracking-wider text-faint uppercase">
              <span>{visible.length} в очереди</span>
              {p.shuffle && <span className="text-plum-hi">перемешано</span>}
            </div>

            {visible.length === 0 ? (
              <Card className="p-10 text-center">
                <p className="text-[.9rem] text-muted">Ничего не нашлось.</p>
                <Button variant="ghost" className="mt-4" onClick={() => { setQuery(''); p.setMood('all'); if (p.favOnly) p.toggleFavOnly() }}>
                  Сбросить фильтры
                </Button>
              </Card>
            ) : (
              <Card className="divide-y divide-line-soft overflow-hidden">
                {visible.map((t, i) => {
                  const m = MOODS[t.cat]
                  const [mt] = ACCENT[m.accent]
                  const active = st.trackId === t.id
                  const fav = p.favorites.includes(t.id)
                  return (
                    <motion.div key={t.id}
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(i, 8) * 0.03, duration: .35 }}
                      className={cn('group flex items-center gap-2 px-2.5 py-3 transition sm:gap-3 sm:px-4',
                        active ? 'bg-plum/10' : 'hover:bg-raised')}>
                      <button onClick={() => playTrack(t)} aria-label={`Играть ${t.title}`}
                        className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-md border border-line sm:size-11">
                        <Cover track={t} className="absolute inset-0 size-full" />
                        <span className={cn('absolute inset-0 grid place-items-center bg-ink/65 transition',
                          active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100')}>
                          {active && st.playing ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
                        </span>
                      </button>

                      <button onClick={() => playTrack(t)} className="min-w-0 flex-1 text-left">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className={cn('min-w-0 truncate font-display text-[.88rem] font-extrabold', active ? 'text-plum-hi' : 'text-text')}>
                            {t.title}
                          </span>
                          {active && st.playing && <EqIcon hex={m.hex} />}
                        </div>
                        <div className="mt-0.5 truncate text-[.75rem] text-faint">{t.note}</div>
                      </button>

                      <span className={cn('hidden shrink-0 font-mono text-[.62rem] sm:block', mt)}>{m.label}</span>
                      <span className="shrink-0 font-mono text-[.66rem] text-faint sm:text-[.7rem]">{t.duration}</span>
                      <button onClick={() => { p.toggleFav(t.id); sfx('tap') }} aria-label="В избранное"
                        className={cn('grid size-8 shrink-0 place-items-center rounded-md transition',
                          fav ? 'text-rose-hi' : 'text-faint hover:text-rose-hi')}>
                        <Heart size={15} fill={fav ? 'currentColor' : 'none'} />
                      </button>
                    </motion.div>
                  )
                })}
              </Card>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}