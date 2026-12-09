import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import {
  Beef, Gem, Palette, Zap, CakeSlice, Trash2, Cookie, Coins, Gift, Recycle,
  Dices, X, Sparkles, Crown, History,
} from 'lucide-react'
import {
  SYMBOLS, SYMBOL_POOL, JUNK_POOL, PAYTABLE, CASINO_RECIPES, CASINO_TITLES,
  CASINO_THEMES, BOBNIT_LOSE, BOBNIT_WIN,
} from '@/data/arcade'
import { useArcade, fmtMs } from '@/store/useArcade'
import { sfxArcade } from '@/lib/arcadeAudio'
import { isMobile } from '@/lib/perf'
import { BobnitImg, MGB_SRC, MGB_FALLBACK_STAGE } from './bobnitArt'
import { Button, Chip } from '@/components/ui'
import { cn } from '@/lib/utils'
import './arcade.css'

const ICONS = { Beef, Gem, Palette, Zap, CakeSlice, Trash2, Cookie }
const CELL = 84
const STRIP_LEN = 40
const LAND = 36

function SymIcon({ id, size = 40 }) {
  const s = SYMBOLS[id] || SYMBOLS.junk
  const Icon = ICONS[s.icon] || Trash2
  return <Icon size={size} style={{ color: s.hex }} strokeWidth={1.9} />
}

function Reel({ strip, offset, ms, spinning, hit, cell = CELL }) {
  return (
    <div className={cn('arc-reel-well flex-1', hit && 'is-hit')} style={{ height: cell * 3 }}>
      <div
        className={cn('arc-reel-strip', spinning && 'is-spin')}
        style={{
          transform: `translateY(${-offset * cell}px)`,
          transition: ms ? `transform ${ms}ms cubic-bezier(.13,.72,.16,1)` : 'none',
        }}
      >
        {strip.map((id, i) => (
          <div key={i} className="arc-cell" style={{ height: cell }}>
            <SymIcon id={id} size={Math.round(cell * 0.5)} />
          </div>
        ))}
      </div>
      <div className="arc-payline" />
    </div>
  )
}

const buildStrip = (target) => {
  const arr = Array.from({ length: STRIP_LEN }, () => SYMBOL_POOL[Math.floor(Math.random() * SYMBOL_POOL.length)])
  arr[LAND] = target
  arr[LAND - 1] = SYMBOL_POOL[Math.floor(Math.random() * SYMBOL_POOL.length)]
  arr[LAND + 1] = SYMBOL_POOL[Math.floor(Math.random() * SYMBOL_POOL.length)]
  return arr
}

function rollOutcome() {
  const r = Math.random() * 100
  if (r < 2) return { kind: 'artefact', syms: ['meat', 'meat', 'meat'] }
  if (r < 5) return { kind: 'relic', syms: ['gem', 'gem', 'gem'] }
  if (r < 10) return { kind: 'theme', syms: ['palette', 'palette', 'palette'] }
  if (r < 17) return { kind: 'emenit', syms: ['bolt', 'bolt', 'bolt'] }
  let a = JUNK_POOL[Math.floor(Math.random() * JUNK_POOL.length)]
  let b = JUNK_POOL[Math.floor(Math.random() * JUNK_POOL.length)]
  let c = JUNK_POOL[Math.floor(Math.random() * JUNK_POOL.length)]
  if (a === b && b === c) c = JUNK_POOL[(JUNK_POOL.indexOf(c) + 1) % JUNK_POOL.length]
  return { kind: 'junk', syms: [a, b, c] }
}

export default function CasinoGame() {
  const a = useArcade()
  const [reels, setReels] = useState(() =>
    [0, 1, 2].map(() => ({ strip: buildStrip(SYMBOL_POOL[Math.floor(Math.random() * 7)]), offset: LAND - 1, ms: 0 }))
  )
  const [spinning, setSpinning] = useState(false)
  const [hit, setHit] = useState(false)
  const [bobnit, setBobnit] = useState(null)
  const [confetti, setConfetti] = useState([])
  const [claimLeft, setClaimLeft] = useState(() => useArcade.getState().claimLeft())
  const timers = useRef([])
  const tickRef = useRef(null)
  const alive = useRef(true)
  const cell = isMobile() ? 70 : CELL   // на телефоне барабан ниже, иначе кабинет не влезает

  useEffect(() => {
    alive.current = true
    const t = setInterval(() => setClaimLeft(useArcade.getState().claimLeft()), 1000)
    return () => {
      alive.current = false
      clearInterval(t)
      clearInterval(tickRef.current)
      timers.current.forEach(clearTimeout)
      timers.current = []
    }
  }, [])

  const later = (fn, ms) => { const id = setTimeout(() => { if (alive.current) fn() }, ms); timers.current.push(id) }

  const celebrate = () => {
    const colors = ['#D9A94F', '#C8628A', '#8257BE', '#B03A4C', '#3E8F6B']
    const bits = Array.from({ length: 42 }, (_, i) => ({
      id: i, left: Math.random() * 100, delay: Math.random() * 0.35,
      dur: 1.1 + Math.random() * 0.9, color: colors[i % colors.length],
    }))
    setConfetti(bits)
    later(() => setConfetti([]), 2300)
  }

  const resolve = (kind) => {
    const st = useArcade.getState()
    let text
    let win = true

    if (kind === 'artefact') {
      const pool = CASINO_RECIPES.filter((r) => !st.recipes.includes(r.id))
      if (pool.length) {
        const r = pool[Math.floor(Math.random() * pool.length)]
        st.grantRecipe(r.id)
        text = `Три котлеты! Выбит секретный рецепт «${r.title}». Он уже в твоём инвентаре.`
      } else { st.add(5); text = 'Все рецепты уже собраны. Начислено +5 фишек вместо них.' }
      sfxArcade.jackpot(); celebrate()
    } else if (kind === 'relic') {
      const pool = CASINO_TITLES.filter((t) => !st.titles.includes(t))
      if (pool.length) {
        const t = pool[Math.floor(Math.random() * pool.length)]
        st.grantTitle(t)
        text = `Три реликта! Титул «${t}» твой. Активируй его в инвентаре ниже.`
      } else { st.add(3); text = 'Все титулы собраны. Начислено +3 фишки.' }
      sfxArcade.jackpot(); celebrate()
    } else if (kind === 'theme') {
      const pool = CASINO_THEMES.filter((t) => !st.themes.includes(t.id))
      if (pool.length) {
        const t = pool[Math.floor(Math.random() * pool.length)]
        st.grantTheme(t.id)
        text = `Три палитры! Тема «${t.name}» разблокирована.`
      } else { st.add(2); text = 'Все темы открыты. Начислено +2 фишки.' }
      sfxArcade.jackpot(); celebrate()
    } else if (kind === 'emenit') {
      st.add(5)
      text = 'Три молнии! +5 фишек на баланс. Барабан сегодня добрый.'
      sfxArcade.win(); celebrate()
    } else {
      win = false
      st.addJunk()
      text = BOBNIT_LOSE[Math.floor(Math.random() * BOBNIT_LOSE.length)]
      sfxArcade.lose()
    }

    if (win) {
      st.unlock('jackpot')
      st.pushHistory({ kind, win: true, at: Date.now() })
      setBobnit({ win: true, text: Math.random() < 0.5 ? text : BOBNIT_WIN[Math.floor(Math.random() * BOBNIT_WIN.length)], prize: text })
      toast.success('Джекпот!', { description: text })
    } else {
      st.pushHistory({ kind, win: false, at: Date.now() })
      setBobnit({ win: false, text })
    }
    setHit(win)
    later(() => setHit(false), 1600)
  }

  const spin = () => {
    if (spinning) return
    const st = useArcade.getState()
    if (!st.spend(1)) {
      toast.error('Фишек не хватает', { description: 'Забери бонус или переработай мусор в фишки.' })
      sfxArcade.lose()
      return
    }
    st.bumpSpins()
    setSpinning(true)
    setBobnit(null)
    setHit(false)
    sfxArcade.lever()

    const { kind, syms } = rollOutcome()
    const strips = syms.map(buildStrip)
    setReels(strips.map((strip) => ({ strip, offset: 0, ms: 0 })))

    const durations = [1150, 1600, 2100]
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!alive.current) return
      setReels(strips.map((strip, i) => ({ strip, offset: LAND - 1, ms: durations[i] })))
    }))

    clearInterval(tickRef.current)
    tickRef.current = setInterval(() => sfxArcade.reelTick(), 110)
    durations.forEach((d) => later(() => sfxArcade.reelStop(), d))
    later(() => clearInterval(tickRef.current), durations[2])
    later(() => { setSpinning(false); resolve(kind) }, durations[2] + 320)
  }

  const claim = () => {
    const res = useArcade.getState().claimFree()
    if (res.ok) { sfxArcade.coin(); toast.success('+10 фишек', { description: 'Следующий бонус через 3 часа.' }) }
    else toast('Бонус ещё не готов', { description: `Осталось ${fmtMs(res.left)}` })
    setClaimLeft(useArcade.getState().claimLeft())
  }

  const recycle = () => {
    if (useArcade.getState().recycle()) { sfxArcade.coin(); toast.success('10 мусора → 5 фишек') }
    else toast.error('Нужно минимум 10 единиц мусора')
  }

  const confettiNodes = useMemo(() => confetti.map((c) => (
    <i key={c.id} style={{ left: `${c.left}%`, background: c.color, animationDelay: `${c.delay}s`, animationDuration: `${c.dur}s` }} />
  )), [confetti])

  return (
    <div className="arc-cabinet">
      <div className="arc-trim" />
      <div className="relative grid gap-5 p-4 sm:gap-6 sm:p-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="arc-confetti">{confettiNodes}</div>

        {/* ЛЕВО: БАРАБАНЫ */}
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <Chip className="border-brass/50 text-brass-hi"><Dices size={11} />казино василича</Chip>
              <h3 className="mt-2.5 font-display text-xl font-extrabold sm:text-2xl">Слот-машина продуктов</h3>
            </div>
            <div className="arc-chip-hud">
              <Coins size={20} className="text-brass-hi" />
              <div>
                <div className="font-display text-lg leading-none font-extrabold text-brass-hi">{a.chips}</div>
                <div className="font-mono text-[.6rem] tracking-wider text-faint uppercase">фишек</div>
              </div>
            </div>
          </div>

          <div className="relative flex gap-2 rounded-2xl border border-line bg-ink/60 p-2 sm:gap-2.5 sm:p-3">
            {reels.map((r, i) => (
              <Reel key={i} strip={r.strip} offset={r.offset} ms={r.ms} spinning={spinning} hit={hit} cell={cell} />
            ))}
          </div>

          <button className="arc-lever mt-4" onClick={spin} disabled={spinning}>
            {spinning ? 'БАРАБАНЫ КРУТЯТСЯ…' : 'ВРАЩАТЬ · 1 ФИШКА'}
          </button>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Button variant="ghost" className="!py-2.5 !text-[.74rem]" onClick={claim} disabled={claimLeft > 0}>
              <Gift size={14} />
              {claimLeft > 0 ? `Бонус через ${fmtMs(claimLeft)}` : 'Забрать 10 фишек'}
            </Button>
            <Button variant="ghost" className="!py-2.5 !text-[.74rem]" onClick={recycle} disabled={a.junk < 10}>
              <Recycle size={14} /> Мусор {a.junk}/10 → 5 фишек
            </Button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 font-mono text-[.66rem] text-faint">
            <span>круток: <b className="text-text">{a.spins}</b></span>
            <span>мусор: <b className="text-text">{a.junk}</b></span>
            <span>джекпотов: <b className="text-brass-hi">{a.history.filter(h => h.win).length}</b></span>
          </div>

          {a.history.length > 0 && (
            <div className="mt-3">
              <div className="mb-2 flex items-center gap-1.5 font-mono text-[.62rem] tracking-wider text-faint uppercase">
                <History size={11} /> последние крутки
              </div>
              <div className="flex flex-wrap gap-1.5">
                {a.history.map((h, i) => (
                  <span key={i} title={PAYTABLE.find(p => p.key === h.kind)?.name}
                    className={cn('grid size-7 place-items-center rounded-md border',
                      h.win ? 'border-brass/50 bg-brass/12' : 'border-line bg-raised')}>
                    <SymIcon id={PAYTABLE.find(p => p.key === h.kind)?.sym || 'junk'} size={13} />
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ПРАВО: БОБНИТ + ТАБЛИЦА */}
        <div className="flex flex-col gap-4">
          <div className="min-h-[168px]">
            <AnimatePresence mode="wait">
              {bobnit ? (
                <motion.div
                  key={bobnit.text}
                  initial={{ opacity: 0, x: 70, rotate: 2.5 }}
                  animate={{ opacity: 1, x: 0, rotate: 0 }}
                  exit={{ opacity: 0, x: 50, scale: .96 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                  className={cn('arc-bobnit relative p-4', bobnit.win ? 'is-win' : 'is-loss')}
                >
                  <button onClick={() => setBobnit(null)} aria-label="Закрыть"
                    className="absolute top-2.5 right-2.5 grid size-7 place-items-center rounded-md border border-line bg-ink/60 text-faint transition hover:text-text">
                    <X size={13} />
                  </button>
                  <div className="flex items-start gap-3">
                                       <BobnitImg src={MGB_SRC.thanos} stage={MGB_FALLBACK_STAGE.thanos}
                      className={cn('size-14 shrink-0 rounded-full border-2 object-cover', bobnit.win ? 'border-ok/60' : 'border-crimson/60')} />
                    <div className="min-w-0 pr-6">
                      <div className={cn('font-mono text-[.62rem] font-bold tracking-wider uppercase',
                        bobnit.win ? 'text-ok' : 'text-crimson-hi')}>
                        {bobnit.win ? 'бобнит в ярости' : 'бобнит говорит'}
                      </div>
                      <p className="mt-1.5 text-[.84rem] leading-relaxed text-text/90">{bobnit.text}</p>
                    </div>
                  </div>
                  {bobnit.prize && bobnit.prize !== bobnit.text && (
                    <div className="mt-3 flex items-start gap-2 rounded-md border border-brass/35 bg-brass/8 p-2.5">
                      <Sparkles size={13} className="mt-0.5 shrink-0 text-brass-hi" />
                      <span className="text-[.78rem] leading-snug text-brass-hi">{bobnit.prize}</span>
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="arc-bobnit flex h-full items-center gap-3 p-4">
                  <p className="text-[.82rem] leading-relaxed text-muted">
                    «Крути, царь. Казино не обманывает — казино проверяет твою карму на прочность.»
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="rounded-xl border border-brass/30 bg-brass/5 p-4">
            <div className="mb-3 flex items-center gap-2 font-display text-[.8rem] font-extrabold text-brass-hi">
              <Crown size={14} /> Таблица выплат
            </div>
            <div className="flex flex-col gap-2">
              {PAYTABLE.map((p) => (
                <div key={p.key} className="flex items-center gap-2.5">
                  <div className="flex shrink-0 gap-0.5">
                    {[0, 1, 2].map((i) => <SymIcon key={i} id={p.sym} size={14} />)}
                  </div>
                  <span className="w-16 shrink-0 font-display text-[.7rem] font-bold">{p.name}</span>
                  <span className="w-9 shrink-0 font-mono text-[.66rem] text-brass">{p.chance}</span>
                  <span className="min-w-0 flex-1 truncate text-[.7rem] text-faint">{p.reward}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}