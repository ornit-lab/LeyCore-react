import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { ChefHat, Play, RotateCcw, Coins, Timer, Hand, AlertTriangle } from 'lucide-react'
import { useArcade, fmtMs } from '@/store/useArcade'
import { MGB_TYPES, MGB_SPAWN, MGB_BAD, DIFFICULTY } from '@/data/arcade'
import { sfxArcade } from '@/lib/arcadeAudio'
import { BobnitImg, MGB_SRC, MGB_FALLBACK_STAGE } from './bobnitArt'
import { MgbSprite, MgbBurger } from './mgbArt'
import { preloadMgbArt } from './mgbArtData'
import { Button, Chip } from '@/components/ui'
import { cn } from '@/lib/utils'
import './arcade.css'

/* сколько пикселей нужно реально провести внутри овоща, чтобы это считалось разрезом */
const CUT_MIN_STROKE = 20
/* допуск попадания по спрайту (палец крупнее курсора) */
const HIT_PAD = 10
/* длина «следа» свайпа в точках */
const TRAIL_POINTS = 10

const VEG = (e) => e.kind === 'cabbage' || e.kind === 'cucumber'
const DRAG_KIND = (e) => e.kind === 'patty' || (MGB_BAD.has(e.kind) && e.kind !== 'hand')

let uid = 0

export default function MgbGame() {
  const a = useArcade()
  const [status, setStatus] = useState('idle')
  const [, force] = useState(0)
  const [progress, setProgress] = useState(0)
  const [escaped, setEscaped] = useState(0)
  const [timeLeft, setTimeLeft] = useState(0)
  const [flash, setFlash] = useState(false)
  const [hot, setHot] = useState(false)
  const [cdLeft, setCdLeft] = useState(() => useArcade.getState().mgbLeft())

  const arenaRef = useRef(null)
  const ents = useRef([])
  const nodes = useRef(new Map())
  const raf = useRef(null)
  const spawnT = useRef(null)
  const clockT = useRef(null)
  const stRef = useRef({ status: 'idle', progress: 0, escaped: 0, time: 0 })
  const drag = useRef(null)
  /* активный штрих-свайп: { pointerId, targetId, travel, lx, ly, cutIds } */
  const swipe = useRef(null)
  const trailRef = useRef(null)
  const trailPts = useRef([])
  const tapRef = useRef({ id: null, at: 0 })
  const alive = useRef(true)
  const cfg = useRef(DIFFICULTY[a.difficulty] || DIFFICULTY.normal)

  useEffect(() => { cfg.current = DIFFICULTY[a.difficulty] || DIFFICULTY.normal }, [a.difficulty])

  const rerender = () => force((v) => v + 1)

  const stopLoops = () => {
    cancelAnimationFrame(raf.current); raf.current = null
    clearInterval(spawnT.current); spawnT.current = null
    clearInterval(clockT.current); clockT.current = null
  }

  const clearEnts = () => { ents.current = []; nodes.current.clear(); rerender() }

  useEffect(() => {
    alive.current = true
    preloadMgbArt()
    const t = setInterval(() => setCdLeft(useArcade.getState().mgbLeft()), 1000)
    return () => { alive.current = false; clearInterval(t); stopLoops() }
  }, [])

  const finish = (win) => {
    if (stRef.current.status !== 'play') return
    stRef.current.status = win ? 'won' : 'lost'
    stopLoops()
    releaseDrag()
    endStroke()
    setStatus(win ? 'won' : 'lost')
    if (win) {
      useArcade.getState().mgbWin()
      sfxArcade.win()
      toast.success('Бургер собран!', { description: '+5 фишек. Бобнит уснул на 10 минут.' })
      setCdLeft(useArcade.getState().mgbLeft())
    } else {
      useArcade.getState().mgbLose()
      sfxArcade.defeat()
      setFlash(true); setTimeout(() => alive.current && setFlash(false), 420)
      toast.error('Кухня разгромлена', { description: 'Бобнит забрал 3 фишки.' })
    }
    setTimeout(() => { if (alive.current) clearEnts() }, 500)
  }

  const catchEnt = (e) => {
    if (e.caught) return
    e.caught = true
    e.dying = true
    e.held = false
    sfxArcade.pop()
    rerender()
    setTimeout(() => {
      if (!alive.current) return
      ents.current = ents.current.filter((x) => x.id !== e.id)
      nodes.current.delete(e.id)
      rerender()
    }, 200)
    const p = Math.min(100, stRef.current.progress + 8)
    stRef.current.progress = p
    setProgress(p)
    setHot(true); setTimeout(() => alive.current && setHot(false), 160)
    if (p >= 100) finish(true)
  }

  const discardEnt = (e) => {
    if (e.caught) return
    e.caught = true
    e.dying = true
    e.held = false
    sfxArcade.thud()
    rerender()
    setTimeout(() => {
      if (!alive.current) return
      ents.current = ents.current.filter((x) => x.id !== e.id)
      nodes.current.delete(e.id)
      rerender()
    }, 180)
  }

  const spawn = () => {
    const arena = arenaRef.current
    if (!arena || stRef.current.status !== 'play') return
    const w = arena.clientWidth, h = arena.clientHeight
    const kind = MGB_SPAWN[Math.floor(Math.random() * MGB_SPAWN.length)]
    const def = MGB_TYPES[kind]
    const side = Math.floor(Math.random() * 4)
    let x, y
    if (side === 0) { x = Math.random() * (w - def.size); y = -def.size * .5 }
    else if (side === 1) { x = w - def.size * .5; y = Math.random() * (h - def.size) }
    else if (side === 2) { x = Math.random() * (w - def.size); y = h - def.size * .5 }
    else { x = -def.size * .5; y = Math.random() * (h - def.size) }
    const cx = w / 2 - def.size / 2, cy = h / 2 - def.size / 2
    const ang = Math.atan2(cy - y, cx - x) + (Math.random() - .5) * .5
    const sp = def.speed * cfg.current.mgbSpeed
    ents.current.push({
      id: ++uid, kind, size: def.size, x, y,
      vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
      cuts: 0, hp: 3, caught: false, held: false, dying: false,
    })
    rerender()
  }

  const loop = () => {
    raf.current = requestAnimationFrame(loop)
    const arena = arenaRef.current
    if (!arena || stRef.current.status !== 'play') return
    const w = arena.clientWidth, h = arena.clientHeight
    const cx = w / 2, cy = h / 2

    for (const e of ents.current) {
      if (e.caught) continue
      if (!e.held) { e.x += e.vx; e.y += e.vy }
      const node = nodes.current.get(e.id)
      if (node) node.style.transform = `translate(${e.x}px, ${e.y}px)`

      const ex = e.x + e.size / 2, ey = e.y + e.size / 2
      const dist = Math.hypot(ex - cx, ey - cy)

      if (MGB_BAD.has(e.kind) && !e.held && dist < 42) { finish(false); return }
      if (!MGB_BAD.has(e.kind) && !e.held &&
        (e.x < -e.size || e.x > w || e.y < -e.size || e.y > h)) {
        e.caught = true
        ents.current = ents.current.filter((x) => x.id !== e.id)
        nodes.current.delete(e.id)
        const esc = stRef.current.escaped + 1
        stRef.current.escaped = esc
        setEscaped(esc)
        sfxArcade.thud()
        rerender()
        if (esc >= 2) { finish(false); return }
      }
    }
  }

  const start = () => {
    const st = useArcade.getState()
    if (st.mgbLeft() > 0) { toast('Бобнит ещё спит', { description: `Осталось ${fmtMs(st.mgbLeft())}` }); return }
    if (!st.spend(1)) { toast.error('Нужна 1 фишка на вход'); sfxArcade.lose(); return }
    clearEnts()
    releaseDrag()
    endStroke()
    stRef.current = { status: 'play', progress: 0, escaped: 0, time: cfg.current.time }
    setProgress(0); setEscaped(0); setTimeLeft(cfg.current.time)
    setStatus('play')
    sfxArcade.lever()
    stopLoops()
    raf.current = requestAnimationFrame(loop)
    spawnT.current = setInterval(spawn, cfg.current.spawn)
    clockT.current = setInterval(() => {
      if (stRef.current.status !== 'play') return
      stRef.current.time -= 1
      setTimeLeft(stRef.current.time)
      if (stRef.current.time <= 5 && stRef.current.time > 0) sfxArcade.tick()
      if (stRef.current.time <= 0) finish(false)
    }, 1000)
  }

  const localPoint = (ev) => {
    const r = arenaRef.current.getBoundingClientRect()
    return { x: ev.clientX - r.left, y: ev.clientY - r.top, w: r.width, h: r.height }
  }

  const hitTest = (p, filter) => {
    for (let i = ents.current.length - 1; i >= 0; i--) {
      const e = ents.current[i]
      if (e.caught || !filter(e)) continue
      if (p.x >= e.x - HIT_PAD && p.x <= e.x + e.size + HIT_PAD &&
        p.y >= e.y - HIT_PAD && p.y <= e.y + e.size + HIT_PAD) return e
    }
    return null
  }

  /* ищем овощ не только в конечной точке, но и по пути — быстрый свайп не проскакивает мимо */
  const hitAlong = (from, to) => {
    const steps = Math.min(8, Math.max(1, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / 8)))
    for (let i = 1; i <= steps; i++) {
      const t = i / steps
      const e = hitTest({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }, VEG)
      if (e) return e
    }
    return null
  }

  /* ——— след свайпа: обновляем атрибут императивно, без ререндера React ——— */
  const clearTrail = () => {
    trailPts.current = []
    trailRef.current?.setAttribute('points', '')
  }

  const pushTrail = (p) => {
    const pts = trailPts.current
    pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    if (pts.length > TRAIL_POINTS) pts.shift()
    trailRef.current?.setAttribute('points', pts.join(' '))
  }

  /* максимум один разрез на предмет за один штрих → огурец требует ровно 2 свайпа */
  const sliceEnt = (e, stroke) => {
    const need = e.kind === 'cabbage' ? 1 : 2
    if (e.cuts >= need) return
    e.cuts += 1
    stroke.cutIds.add(e.id)
    sfxArcade.slice()
    if (e.cuts >= need) catchEnt(e)
    else rerender()
  }

  const swipeStep = (p) => {
    const stroke = swipe.current
    if (!stroke) return
    const from = { x: stroke.lx, y: stroke.ly }
    const seg = Math.hypot(p.x - from.x, p.y - from.y)
    stroke.lx = p.x; stroke.ly = p.y
    if (seg < 1) return
    const veg = hitAlong(from, p)
    if (!veg) { stroke.targetId = null; stroke.travel = 0; return }
    if (stroke.targetId !== veg.id) { stroke.targetId = veg.id; stroke.travel = 0 }
    /* считаем только путь внутри овоща: простой тап/тычок разрезом не считается */
    stroke.travel += seg
    if (stroke.travel >= CUT_MIN_STROKE && !stroke.cutIds.has(veg.id)) sliceEnt(veg, stroke)
  }

  const endStroke = () => {
    swipe.current = null
    clearTrail()
  }

  const releaseDrag = () => {
    if (!drag.current) return
    const e = ents.current.find((x) => x.id === drag.current.id)
    drag.current = null
    if (e && !e.caught) { e.held = false; rerender() }
  }

  const onDown = (ev) => {
    if (stRef.current.status !== 'play') return
    ev.preventDefault()
    try { arenaRef.current?.setPointerCapture?.(ev.pointerId) } catch { /* pointer уже отпущен */ }
    const p = localPoint(ev)
    const e = hitTest(p, () => true)

    clearTrail()
    pushTrail(p)
    swipe.current = { pointerId: ev.pointerId, targetId: null, travel: 0, lx: p.x, ly: p.y, cutIds: new Set() }
    if (!e) return

    if (DRAG_KIND(e)) {
      e.held = true
      drag.current = { id: e.id, dx: p.x - e.x, dy: p.y - e.y }
      rerender()
      return
    }
    if (e.kind === 'hand') {
      swipe.current = null
      e.hp -= 1
      sfxArcade.tick()
      if (e.hp <= 0) discardEnt(e)
      else rerender()
      return
    }
    if (e.kind === 'sauce') {
      swipe.current = null
      const now = Date.now()
      if (tapRef.current.id === e.id && now - tapRef.current.at < 420) { catchEnt(e); tapRef.current = { id: null, at: 0 } }
      else tapRef.current = { id: e.id, at: now }
    }
    /* капуста и огурец режутся только движением — в onMove */
  }

  const onMove = (ev) => {
    if (stRef.current.status !== 'play') return
    /* кнопку отпустили вне арены — сбрасываем залипший штрих/перетаскивание */
    if (ev.pointerType === 'mouse' && ev.buttons === 0) { endStroke(); releaseDrag(); return }
    const p = localPoint(ev)

    if (drag.current) {
      const e = ents.current.find((x) => x.id === drag.current.id)
      if (!e || e.caught) { drag.current = null; return }
      e.x = p.x - drag.current.dx
      e.y = p.y - drag.current.dy
      const node = nodes.current.get(e.id)
      if (node) node.style.transform = `translate(${e.x}px, ${e.y}px)`
      const ex = e.x + e.size / 2, ey = e.y + e.size / 2
      if (e.kind === 'patty') {
        if (Math.hypot(ex - p.w / 2, ey - p.h / 2) < 46) { drag.current = null; catchEnt(e) }
      } else if (e.x < -12 || e.x > p.w - e.size + 12 || e.y < -12 || e.y > p.h - e.size + 12) {
        drag.current = null; discardEnt(e)
      }
      return
    }

    if (!swipe.current) return
    pushTrail(p)
    swipeStep(p)
  }

  const onUp = () => {
    releaseDrag()
    endStroke()
  }

  const bobnitState =
    status === 'won' ? 'sleep'
      : status === 'lost' ? 'angry'
        : status === 'play' ? 'scheming'
          : cdLeft > 0 ? 'sleep' : 'hungry'
  const bobnitStage = MGB_FALLBACK_STAGE[bobnitState] ?? 0
  const bobnitLine =
    bobnitState === 'sleep' ? '«Z-zZzz… обожрался… не буди десять минут…»'
      : bobnitState === 'angry' ? '«ГДЕ ЕДА?! МИНУС ТРИ ФИШКИ!»'
        : bobnitState === 'scheming' ? '«Хе-хе… посмотрим, как ты справишься с хаосом…»'
          : '«Так.. где мой следующий бургер?»'

  return (
    <div className="arc-cabinet">
      <div className="arc-trim" />
      <div className="grid grid-cols-1 gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <Chip className="border-plum/50 text-plum-hi"><ChefHat size={11} />мой голодный бобнит</Chip>
              <h3 className="mt-2.5 font-display text-xl font-extrabold sm:text-2xl">Собери бургер, пока кухня не сгорела</h3>
            </div>
            <div className="arc-chip-hud">
              <Coins size={18} className="text-brass-hi" />
              <span className="font-display text-base font-extrabold text-brass-hi">{a.chips}</span>
            </div>
          </div>

          <div className="mb-3 grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-line bg-ink/50 p-2.5">
              <div className="font-mono text-[.58rem] tracking-wider text-faint uppercase">сборка</div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-raised">
                <div className="h-full rounded-full bg-gradient-to-r from-plum to-brass transition-[width] duration-200" style={{ width: `${progress}%` }} />
              </div>
              <div className="mt-1 font-display text-[.8rem] font-extrabold text-brass-hi">{progress}%</div>
            </div>
            <div className="rounded-lg border border-line bg-ink/50 p-2.5 text-center">
              <div className="font-mono text-[.58rem] tracking-wider text-faint uppercase">сбежало</div>
              <div className={cn('font-display text-lg font-extrabold', escaped >= 1 ? 'text-crimson-hi' : 'text-text')}>{escaped}/2</div>
            </div>
            <div className="rounded-lg border border-line bg-ink/50 p-2.5 text-center">
              <div className="font-mono text-[.58rem] tracking-wider text-faint uppercase">время</div>
              <div className={cn('font-display text-lg font-extrabold', timeLeft <= 10 && status === 'play' ? 'text-crimson-hi' : 'text-text')}>{timeLeft}</div>
            </div>
          </div>

          <div ref={arenaRef} className={cn('arc-arena', flash && 'is-flash')}
            style={{ aspectRatio: '4/3' }}
            onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
            <div className={cn('arc-burger-target', hot && 'is-hot')}>
              <MgbBurger size={64} className="arc-burger-img" />
            </div>
            <svg className="arc-swipe-trail" aria-hidden="true">
              <polyline ref={trailRef} className="arc-swipe-line" points="" />
            </svg>
            {ents.current.map((e) => (
              <div key={e.id} data-eid={e.id}
                ref={(n) => { if (n) { nodes.current.set(e.id, n); n.style.transform = `translate(${e.x}px, ${e.y}px)` } else nodes.current.delete(e.id) }}
                className={cn('arc-ent', e.dying && 'is-dying', e.cuts > 0 && 'is-cut1')} style={{ width: e.size, height: e.size }}>
                <MgbSprite kind={e.kind} size={e.size} alt={MGB_TYPES[e.kind].label}
                  className={cn('arc-ent-body', e.held && 'is-drag', e.dying && 'is-pop')}
                  style={{ opacity: e.kind === 'hand' ? .4 + Math.max(0, e.hp) * .2 : 1 }} />
              </div>
            ))}

            {status !== 'play' && (
              <div className="arc-canvas-overlay">
                <div className="max-w-[320px]">
                  <div className="mx-auto mb-3 grid size-12 place-items-center rounded-xl border border-plum/50 bg-plum/12 text-plum-hi">
                    {status === 'won' ? <ChefHat size={22} /> : status === 'lost' ? <AlertTriangle size={22} /> : <Hand size={22} />}
                  </div>
                  <h4 className="font-display text-lg font-extrabold">
                    {status === 'won' ? 'Бургер собран' : status === 'lost' ? 'Кухня разгромлена' : 'Кухня Василича'}
                  </h4>
                  <p className="mt-2 text-[.8rem] leading-relaxed text-muted">
                    {status === 'won' ? 'Бобнит обожрался и уснул на 10 минут. Ты по-тихому забрал +5 фишек.'
                      : status === 'lost' ? 'Мусор добрался до бургера или ингредиенты сбежали. Минус 3 фишки.'
                        : 'Вход — 1 фишка. Тащи котлеты в бургер, режь овощи свайпом, соус — двойной тап, мусор — за край, руку — три тапа.'}
                  </p>
                  <Button className="mt-4 w-full" onClick={start} disabled={cdLeft > 0}>
                    {cdLeft > 0 ? <>Бобнит спит · {fmtMs(cdLeft)}</> : status === 'idle' ? <><Play size={15} /> Вход · 1 фишка</> : <><RotateCcw size={15} /> Ещё раз</>}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4">
                    <div className="rounded-xl border border-line bg-ink/40 p-4 text-center">
            <div className="relative mx-auto w-fit">
              <BobnitImg src={MGB_SRC[bobnitState]} stage={bobnitStage}
                className="size-28 rounded-full border-2 border-brass/40 object-cover" />
              {bobnitState === 'sleep' && <span className="bobnit-sleep-cloud">Z-zZzz</span>}
            </div>
            <p className="mt-3 text-[.8rem] leading-relaxed text-muted italic">{bobnitLine}</p>
            {bobnitState === 'sleep' && cdLeft > 0 && (
              <div className="mt-2 font-mono text-[.68rem] text-brass-hi">проснётся через {fmtMs(cdLeft)}</div>
            )}
          </div>

          <div className="rounded-xl border border-line bg-ink/40 p-4">
            <div className="mb-2.5 font-mono text-[.66rem] tracking-wider text-faint uppercase">жесты</div>
            <div className="flex flex-col gap-2">
              {['patty', 'cabbage', 'cucumber', 'sauce', 'trash', 'hand'].map((k) => (
                <div key={k} className="flex items-center gap-2.5">
                  <MgbSprite kind={k} size={22} className="shrink-0" />
                  <span className="w-16 shrink-0 text-[.74rem] font-medium">{MGB_TYPES[k].label}</span>
                  <span className="min-w-0 flex-1 text-[.68rem] leading-snug text-faint">{MGB_TYPES[k].hint}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-line bg-ink/40 p-4">
            <div className="mb-2 flex items-center gap-2 font-mono text-[.66rem] tracking-wider text-faint uppercase">
              <Timer size={12} /> сложность
            </div>
            <div className="flex gap-2">
              {Object.values(DIFFICULTY).map((d) => (
                <button key={d.id} onClick={() => a.setDifficulty(d.id)} disabled={status === 'play'}
                  className={cn('flex-1 rounded-md border px-2 py-2 font-display text-[.7rem] font-bold transition disabled:opacity-50',
                    a.difficulty === d.id ? 'border-plum/60 bg-plum/14 text-plum-hi' : 'border-line bg-raised text-muted hover:text-text')}>
                  {d.label}
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between font-mono text-[.68rem] text-faint">
              <span>собрано бургеров</span>
              <b className="text-brass-hi">{a.mgbCooked}</b>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}