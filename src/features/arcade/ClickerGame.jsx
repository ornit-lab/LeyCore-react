import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { Beef, Zap, Flame, Trophy, Coins, Check, Lock } from 'lucide-react'
import { useArcade, fmtMs } from '@/store/useArcade'
import { CLICKER_STAGES, CLICKER_MILESTONES, PASS_RECIPES } from '@/data/arcade'
import { sfxArcade } from '@/lib/arcadeAudio'
import { BobnitImg, CLICKER_SRC } from './bobnitArt'
import { Button, Chip } from '@/components/ui'
import { cn } from '@/lib/utils'
import './arcade.css'

const stageOf = (n) => {
  let s = 0
  CLICKER_STAGES.forEach((st, i) => { if (n >= st.at) s = i })
  return s
}

export default function ClickerGame() {
  const a = useArcade()
  const [count, setCount] = useState(() => useArcade.getState().clickerCount)
  const [fx, setFx] = useState([])
  const [boostLeft, setBoostLeft] = useState(0)
  const [stageUp, setStageUp] = useState(null)
  const countRef = useRef(count)
  const stageRef = useRef(stageOf(count))
  const lastClick = useRef(0)
  const warns = useRef(0)
  const areaRef = useRef(null)
  const fxId = useRef(0)
  const alive = useRef(true)

  const stage = stageOf(count)
  const factor = boostLeft > 0 ? (a.boostKind === 3 ? 3 : 2) : 1

  useEffect(() => {
    alive.current = true
    const commit = setInterval(() => {
      useArcade.getState().setClickerCount(countRef.current)
      const left = Math.max(0, useArcade.getState().boostUntil - Date.now())
      setBoostLeft(left)
      if (left === 0 && useArcade.getState().boostKind) useArcade.getState().clearBoost()
    }, 400)
    return () => {
      alive.current = false
      clearInterval(commit)
      useArcade.getState().setClickerCount(countRef.current)
    }
  }, [])

  const checkRewards = (n) => {
    const st = useArcade.getState()
    CLICKER_MILESTONES.forEach((m) => {
      if (n >= m.at) {
        const got = st.claimMilestone(m.at)
        if (got) {
          sfxArcade.stageUp()
          toast.success(`Кликер-пасс: ${m.at.toLocaleString('ru-RU')}`, { description: got.label })
        }
      }
    })
    if (n >= 5000) {
      st.grantRecipe('dino-snot')
      if (st.unlock('click5000')) toast.success('Секретный рецепт', { description: 'Сопли динозавра открыты. +50 фишек.' })
    }
    if (n >= 10000 && st.unlock('click10k')) toast.success('Ачивка «10.000 кликов»')
    if (n >= 50000 && st.unlock('click50k')) toast.success('Ачивка «50.000 кликов»', { description: '+50 фишек' })
  }

  const onClick = (e) => {
    const now = Date.now()
    if (now - lastClick.current < 70) {
      warns.current++
      if (warns.current === 14) toast.error('Бобнит щёлкает перчаткой', { description: 'Слишком быстрые клики не считаются.' })
      if (warns.current > 14) return
    } else warns.current = 0
    lastClick.current = now

    const mult = useArcade.getState().boostFactor()
    const next = countRef.current + mult
    countRef.current = next
    setCount(next)
    sfxArcade.chomp()

    const rect = areaRef.current?.getBoundingClientRect()
    if (rect) {
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      const id = ++fxId.current
      const sparks = Array.from({ length: 6 }, (_, i) => ({
        id: `${id}s${i}`, x, y,
        dx: (Math.random() - .5) * 90, dy: -20 - Math.random() * 60,
        color: ['#D9A94F', '#C8628A', '#B03A4C'][i % 3],
      }))
      setFx((p) => [...p.slice(-24), { id, kind: 'num', x, y, val: `+${mult}` }, ...sparks.map(s => ({ ...s, kind: 'spark' }))])
      setTimeout(() => { if (alive.current) setFx((p) => p.filter((f) => f.id !== id && !String(f.id).startsWith(`${id}s`))) }, 900)
    }

    const ns = stageOf(next)
    if (ns !== stageRef.current) {
      stageRef.current = ns
      sfxArcade.stageUp()
      setStageUp(CLICKER_STAGES[ns])
      setTimeout(() => { if (alive.current) setStageUp(null) }, 2600)
    }
    checkRewards(next)
  }

  const buyBoost = (kind, cost, ms) => {
    if (useArcade.getState().buyBoost(kind, cost, ms)) {
      sfxArcade.coin()
      setBoostLeft(ms)
      toast.success(`Множитель x${kind} активен`, { description: `${ms / 1000} секунд удвоенной тяги.` })
    } else toast.error('Не хватает фишек', { description: `Нужно ${cost} фишек.` })
  }

  const seg = (() => {
    const idx = CLICKER_MILESTONES.findIndex((m) => count < m.at)
    if (idx === -1) return { pct: 100, label: 'МАКС', next: null }
    const prev = idx === 0 ? 0 : CLICKER_MILESTONES[idx - 1].at
    const m = CLICKER_MILESTONES[idx]
    return { pct: ((count - prev) / (m.at - prev)) * 100, label: m.at.toLocaleString('ru-RU'), next: m }
  })()

  return (
    <div className="arc-cabinet">
      <div className="arc-trim" />
      <div className="grid grid-cols-1 gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <Chip className="border-crimson/50 text-crimson-hi"><Beef size={11} />кликер бобнита</Chip>
              <h3 className="mt-2.5 font-display text-xl font-extrabold sm:text-2xl">Накачай Бобнита бургерами</h3>
            </div>
            <div className="arc-chip-hud">
              <Coins size={18} className="text-brass-hi" />
              <span className="font-display text-base font-extrabold text-brass-hi">{a.chips}</span>
            </div>
          </div>

          <div ref={areaRef} className="arc-clicker-stage" onPointerDown={onClick}>
                        <BobnitImg src={CLICKER_SRC[stage]} stage={stage} alt={CLICKER_STAGES[stage].name}
              className="block w-full select-none" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/70 to-transparent p-4 pt-10">
              <div className="font-mono text-[.62rem] tracking-wider text-brass uppercase">стадия {stage + 1} / 7</div>
              <div className="font-display text-base font-extrabold text-brass-hi">{CLICKER_STAGES[stage].name}</div>
              <div className="mt-1 font-display text-2xl font-extrabold">{count.toLocaleString('ru-RU')} <span className="text-sm text-muted">бургеров</span></div>
            </div>
            {fx.map((f) => f.kind === 'num' ? (
              <span key={f.id} className="arc-float-num text-lg" style={{ left: f.x, top: f.y }}>{f.val}</span>
            ) : (
              <i key={f.id} className="arc-spark" style={{
                left: f.x, top: f.y, width: 6, height: 6, background: f.color,
                '--dx': `${f.dx}px`, '--dy': `${f.dy}px`,
              }} />
            ))}
            <AnimatePresence>
              {stageUp && (
                <motion.div initial={{ opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                  className="pointer-events-none absolute inset-0 grid place-items-center bg-ink/70 backdrop-blur-sm">
                  <div className="text-center">
                    <div className="font-mono text-[.66rem] tracking-[.2em] text-brass uppercase">эволюция</div>
                    <div className="mt-2 font-display text-2xl font-extrabold text-brass-hi">{stageUp.name}</div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <p className="mt-3 text-[.85rem] leading-relaxed text-muted italic">{CLICKER_STAGES[stage].story}</p>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {[{ k: 2, cost: 5, sec: 120, icon: Zap, name: 'Множитель x2' }, { k: 3, cost: 7, sec: 60, icon: Flame, name: 'Множитель x3' }].map((b) => (
              <button key={b.k} onClick={() => buyBoost(b.k, b.cost, b.sec * 1000)}
                disabled={boostLeft > 0 || a.chips < b.cost}
                className={cn('flex items-center gap-3 rounded-lg border p-3 text-left transition',
                  boostLeft > 0 || a.chips < b.cost ? 'cursor-not-allowed border-line bg-raised opacity-50' : 'border-line bg-raised hover:border-brass/50')}>
                <b.icon size={18} className="shrink-0 text-brass-hi" />
                <div className="min-w-0">
                  <div className="font-display text-[.78rem] font-bold">{b.name}</div>
                  <div className="font-mono text-[.64rem] text-faint">{b.sec} сек · {b.cost} фишек</div>
                </div>
              </button>
            ))}
          </div>
          {boostLeft > 0 && (
            <div className="mt-2 flex items-center gap-2 rounded-md border border-brass/50 bg-brass/12 px-3 py-2 font-mono text-[.72rem] text-brass-hi">
              <Flame size={13} /> Активен x{factor} · осталось {fmtMs(boostLeft)}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-rose/30 bg-rose/5 p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-2 font-display text-[.8rem] font-extrabold text-rose-hi">
                <Trophy size={13} /> Кликер-пасс
              </span>
              <span className="font-mono text-[.66rem] text-faint">до {seg.label}</span>
            </div>
            <div className="arc-pass-rail"><div className="arc-pass-fill" style={{ width: `${seg.pct}%` }} /></div>
            <div className="mt-3 flex flex-col gap-1.5">
              {CLICKER_MILESTONES.map((m) => {
                const got = a.clickerClaimed.includes(m.at)
                return (
                  <div key={m.at} className={cn('flex items-center gap-2 rounded-md border px-2.5 py-1.5',
                    got ? 'border-ok/40 bg-ok/8' : 'border-line-soft bg-ink/40')}>
                    {got ? <Check size={12} className="shrink-0 text-ok" /> : <Lock size={12} className="shrink-0 text-faint" />}
                    <span className="w-14 shrink-0 font-mono text-[.64rem] text-faint">{m.at.toLocaleString('ru-RU')}</span>
                    <span className={cn('min-w-0 flex-1 truncate text-[.72rem]', got ? 'text-ok' : 'text-muted')}>{m.label}</span>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="rounded-xl border border-line bg-ink/40 p-4">
            <div className="mb-2 font-mono text-[.66rem] tracking-wider text-faint uppercase">все стадии</div>
            <div className="flex flex-col gap-1.5">
              {CLICKER_STAGES.map((s, i) => (
                <div key={s.name} className={cn('flex items-center gap-2 text-[.76rem]', i === stage ? 'text-brass-hi' : i < stage ? 'text-muted' : 'text-faint')}>
                  <span className="w-14 shrink-0 font-mono text-[.62rem]">{s.at.toLocaleString('ru-RU')}</span>
                  <span className="truncate">{s.name}</span>
                  {i === stage && <span className="ml-auto font-mono text-[.6rem]">сейчас</span>}
                </div>
              ))}
            </div>
          </div>

          {a.recipes.some((r) => PASS_RECIPES[r]) && (
            <div className="rounded-xl border border-brass/30 bg-brass/5 p-4">
              <div className="mb-2 font-mono text-[.66rem] tracking-wider text-brass uppercase">открытые рецепты</div>
              {a.recipes.filter((r) => PASS_RECIPES[r]).map((r) => (
                <div key={r} className="text-[.78rem] text-text/90">
                  {PASS_RECIPES[r].title} <span className="text-faint">· {PASS_RECIPES[r].kcal} ккал</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}