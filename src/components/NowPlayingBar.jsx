import { useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, Pause, SkipForward, X } from 'lucide-react'
import { TRACKS, MOODS, fmtTime } from '@/data/tracks'
import { coverArt } from '@/lib/coverArt'
import { engine, usePlayerState } from '@/lib/player'
import { useState, useEffect } from 'react'

function Thumb({ track }) {
  const [src, setSrc] = useState(track.cover)
  useEffect(() => setSrc(track.cover), [track.id, track.cover])
  return <img src={src} onError={() => setSrc(coverArt(track))} alt="" className="size-10 shrink-0 rounded-md border border-line object-cover" />
}

export default function NowPlayingBar() {
  const st = usePlayerState()
  const { pathname } = useLocation()
  const track = TRACKS.find((t) => t.id === st.trackId)
  const show = Boolean(track) && pathname !== '/leykostaz'
  const m = track ? MOODS[track.cat] : MOODS.all
  const pct = st.duration ? (st.current / st.duration) * 100 : 0

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 90 }} animate={{ y: 0 }} exit={{ y: 90 }}
          transition={{ type: 'spring', stiffness: 300, damping: 32 }}
          className="np-bar glass fixed inset-x-0 bottom-0 z-[60] border-t border-line lg:pl-[264px]"
        >
          <div className="h-0.5 w-full bg-raised">
            <div className="h-full transition-[width] duration-100 ease-linear"
              style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${m.hex}, ${m.hex2})` }} />
          </div>
          <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-2.5 sm:px-6">
            <Thumb track={track} />
            <div className="min-w-0 flex-1">
              <div className="truncate font-display text-[.82rem] font-extrabold">{track.title}</div>
              <div className="font-mono text-[.62rem] text-faint">
                {m.label} · {fmtTime(st.current)} / {fmtTime(st.duration || track.seconds)}
              </div>
            </div>
            <button onClick={() => engine.toggle()} aria-label={st.playing ? 'Пауза' : 'Играть'}
              className="btn btn-primary !size-10 !rounded-full !p-0">
              {st.playing ? <Pause size={17} /> : <Play size={17} className="ml-0.5" />}
            </button>
            <button onClick={() => engine.next()} aria-label="Следующий"
              className="grid size-9 place-items-center rounded-md border border-line bg-raised text-muted transition hover:text-text">
              <SkipForward size={15} />
            </button>
            <button onClick={() => engine.stop()} aria-label="Закрыть плеер"
              className="grid size-9 place-items-center rounded-md border border-line bg-raised text-faint transition hover:border-crimson hover:text-crimson-hi">
              <X size={15} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}