import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { cn, sfx } from '@/lib/utils'
import Portal from '@/components/Portal'

export function Button({ variant = 'primary', className, onClick, children, ...p }) {
  return (
    <button
      {...p}
      onClick={(e) => { sfx('tap'); onClick?.(e) }}
      className={cn('btn', `btn-${variant}`, className)}
    >
      {children}
    </button>
  )
}

export function Card({ className, children, ...p }) {
  return <div {...p} className={cn('surface rounded-lg', className)}>{children}</div>
}

export function Chip({ className, children }) {
  return <span className={cn('chip', className)}>{children}</span>
}

export function SectionHead({ eyebrow, title, sub, right }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <div className="chip mb-3 border-plum/45 text-plum-hi">{eyebrow}</div>}
        <h2 className="font-display text-2xl leading-tight font-extrabold sm:text-[1.75rem]">{title}</h2>
        {sub && <p className="mt-2 max-w-2xl text-sm text-muted">{sub}</p>}
      </div>
      {right}
    </div>
  )
}

export function Ring({ value = 0, size = 96, stroke = 8 }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#241B31" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" strokeLinecap="round" strokeWidth={stroke}
          stroke="url(#ringGrad)" strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (c * value) / 100 }}
          transition={{ type: 'spring', stiffness: 70, damping: 18 }}
        />
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8257BE" />
            <stop offset="55%" stopColor="#C8628A" />
            <stop offset="100%" stopColor="#D9A94F" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span className="font-display text-lg font-extrabold">{value}%</span>
      </div>
    </div>
  )
}

export function Drawer({ open, onClose, title, eyebrow, children }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [open, onClose])

  return (
    <Portal>
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[300]">
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-ink/80 backdrop-blur-[6px]"
          />
          <motion.aside
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            className="absolute right-0 top-0 flex h-full w-full max-w-[560px] flex-col border-l border-line bg-base"
          >
            <header className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
              <div className="min-w-0">
                {eyebrow && <div className="chip mb-2 border-rose/45 text-rose-hi">{eyebrow}</div>}
                <h3 className="font-display text-lg leading-snug font-extrabold">{title}</h3>
              </div>
              <button onClick={onClose} aria-label="Закрыть"
                className="grid size-9 shrink-0 place-items-center rounded-md border border-line bg-raised text-muted transition hover:border-crimson hover:text-text">
                <X size={16} />
              </button>
            </header>
            <div className="flex-1 overflow-y-auto px-6 py-6">
              <div className="whitespace-pre-wrap text-[.94rem] leading-relaxed text-text/90">{children}</div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
    </Portal>
  )
}