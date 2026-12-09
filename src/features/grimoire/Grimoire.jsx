import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, X, BookOpen } from 'lucide-react'
import { GRIMOIRE_CHAPTERS } from '@/data/grimoire'
import { sfx } from '@/lib/utils'
import Portal from '@/components/Portal'

function ChapterArt({ chapter }) {
  const [src, setSrc] = useState(chapter.image)
  useEffect(() => setSrc(chapter.image), [chapter.id, chapter.image])
  const fallback = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300"><defs><radialGradient id="g" cx="40%" cy="30%" r="70%"><stop offset="0%" stop-color="${chapter.accent}" stop-opacity=".7"/><stop offset="100%" stop-color="${chapter.accent}" stop-opacity="0"/></radialGradient></defs><rect width="640" height="300" fill="#1A1226"/><rect width="640" height="300" fill="url(#g)"/><g stroke="#ECE6F2" stroke-opacity=".2" fill="none" stroke-width="2"><circle cx="320" cy="150" r="78"/><circle cx="320" cy="150" r="52"/><path d="M242 150h156M320 72v156"/></g><circle cx="320" cy="150" r="12" fill="${chapter.accent}"/></svg>`
  )
  return <img className="grim-art" src={src} alt={chapter.title} onError={() => setSrc(fallback)} />
}

export default function Grimoire({ inline = false }) {
  const [open, setOpen] = useState(false)
  const [idx, setIdx] = useState(0)
  const ch = GRIMOIRE_CHAPTERS[idx]

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
      if (e.key === 'ArrowRight') setIdx((i) => Math.min(GRIMOIRE_CHAPTERS.length - 1, i + 1))
      if (e.key === 'ArrowLeft') setIdx((i) => Math.max(0, i - 1))
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [open])

  const go = (n) => { setIdx(n); sfx('tap') }

  return (
    <>
      <button
        className={inline ? 'grim-fab grim-inline' : 'grim-fab'}
        onClick={() => { setOpen(true); sfx('chime') }}
        title="Открыть Гримуар Лэйкора"
      >
        <span className="grim-stage">
          <span className="grim-ring r1" />
          <span className="grim-ring r2" />
          <span className="grim-ring r3" />
          <span className="grim-book">
            <svg viewBox="0 0 64 64" fill="none">
              <defs>
                <linearGradient id="gCover" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FF2D55" /><stop offset="52%" stopColor="#FF4500" /><stop offset="100%" stopColor="#FF8C00" />
                </linearGradient>
                <linearGradient id="gSide" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B0000" /><stop offset="100%" stopColor="#3A0000" />
                </linearGradient>
                <linearGradient id="gSide2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#CC3300" /><stop offset="100%" stopColor="#4A1000" />
                </linearGradient>
              </defs>
              <path d="M8 24 32 14l24 10-24 10L8 24Z" fill="url(#gCover)" stroke="#D9A94F" strokeWidth="1.5" />
              <path d="M8 24v16l24 10V34L8 24Z" fill="url(#gSide)" stroke="#8A6524" strokeWidth="1" />
              <path d="M56 24v16L32 50V34l24-10Z" fill="url(#gSide2)" stroke="#8A6524" strokeWidth="1" />
              <path d="M12 28.5 32 20l20 8.5" stroke="#FFF6DC" strokeWidth="1" strokeDasharray="2 2" opacity=".8" />
              <circle cx="32" cy="24" r="3" fill="#D9A94F" />
            </svg>
          </span>
        </span>
        <span className="grim-label">Гримуар<br />Лэйкора</span>
      </button>

           <Portal>
      <AnimatePresence>
        {open && (
          <div className="grim-overlay">
            <motion.div className="grim-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => { setOpen(false); sfx('close') }} />
            <motion.div className="grim-tome"
              initial={{ opacity: 0, rotateX: -12, y: 26, scale: .96 }}
              animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: .97 }}
              transition={{ type: 'spring', stiffness: 230, damping: 27 }}>
              <div className="grim-head">
                <BookOpen size={18} color="#8C1D00" />
                <h3>{ch.title}</h3>
                <button className="grim-nav" style={{ width: 32, height: 32 }} onClick={() => { setOpen(false); sfx('close') }} aria-label="Закрыть">
                  <X size={15} />
                </button>
              </div>
              <div className="grim-body" key={ch.id}>
                {ch.text.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}
                <ChapterArt chapter={ch} />
              </div>
              <div className="grim-foot">
                <button className="grim-nav" disabled={idx === 0} onClick={() => go(idx - 1)} aria-label="Предыдущая глава">
                  <ChevronLeft size={18} />
                </button>
                <div className="grim-dots">
                  {GRIMOIRE_CHAPTERS.map((c, i) => (
                    <button key={c.id} className={`grim-dot${i === idx ? ' on' : ''}`} onClick={() => go(i)} aria-label={c.title} />
                  ))}
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '.7rem', color: '#4A2709' }}>
                  {idx + 1} / {GRIMOIRE_CHAPTERS.length}
                </span>
                <button className="grim-nav" disabled={idx === GRIMOIRE_CHAPTERS.length - 1} onClick={() => go(idx + 1)} aria-label="Следующая глава">
                  <ChevronRight size={18} />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      </Portal>
    </>
  )
}