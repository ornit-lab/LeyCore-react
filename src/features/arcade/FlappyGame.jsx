import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Wind, Play, RotateCcw, Pause, Trophy, Gauge } from 'lucide-react'
import { useArcade } from '@/store/useArcade'
import { DIFFICULTY } from '@/data/arcade'
import { sfxArcade } from '@/lib/arcadeAudio'
import { Button, Chip } from '@/components/ui'
import { cn } from '@/lib/utils'
import { createLoop, capDPR, canvasFPS } from '@/lib/perf'
import './arcade.css'

const W = 400, H = 520
const GROUND = 58
const BIRD_X = 96
const R = 17

function drawTsarevna(c, x, y, rot, blink) {
  c.save(); c.translate(x, y); c.rotate(rot)
  const g = c.createLinearGradient(0, -R, 0, R * 1.3)
  g.addColorStop(0, '#D8768F'); g.addColorStop(.55, '#B24C74'); g.addColorStop(1, '#7A2340')
  c.fillStyle = g
  c.beginPath(); c.moveTo(-R * .95, R * 1.15); c.quadraticCurveTo(0, -R * .15, R * .95, R * 1.15); c.closePath(); c.fill()
  c.fillStyle = '#5E1A30'; c.fillRect(-R * .95, R * 1.02, R * 1.9, R * .2)
  c.fillStyle = 'rgba(255,255,255,.14)'
  c.beginPath(); c.moveTo(-R * .3, R * .1); c.lineTo(-R * .05, R * 1.0); c.lineTo(R * .12, R * 1.0); c.closePath(); c.fill()
  c.fillStyle = '#E8C9A8'
  c.beginPath(); c.arc(0, -R * .38, R * .6, 0, Math.PI * 2); c.fill()
  c.fillStyle = '#4A2A2A'
  c.beginPath(); c.arc(0, -R * .5, R * .63, Math.PI * 1.02, Math.PI * 1.98); c.fill()
  c.fillRect(-R * .62, -R * .55, R * .18, R * .5)
  c.fillRect(R * .44, -R * .55, R * .18, R * .5)
  c.fillStyle = '#D9A94F'
  c.beginPath()
  c.moveTo(-R * .52, -R * .92); c.lineTo(-R * .3, -R * 1.32); c.lineTo(-R * .1, -R * .98)
  c.lineTo(0, -R * 1.42); c.lineTo(R * .1, -R * .98); c.lineTo(R * .3, -R * 1.32)
  c.lineTo(R * .52, -R * .92); c.closePath(); c.fill()
  c.fillStyle = '#B03A4C'; c.beginPath(); c.arc(0, -R * 1.06, 2.1, 0, Math.PI * 2); c.fill()
  c.fillStyle = '#2A1A22'
  if (blink) { c.fillRect(-R * .3, -R * .42, R * .18, 1.6); c.fillRect(R * .12, -R * .42, R * .18, 1.6) }
  else {
    c.beginPath(); c.arc(-R * .22, -R * .42, 2.3, 0, Math.PI * 2); c.fill()
    c.beginPath(); c.arc(R * .22, -R * .42, 2.3, 0, Math.PI * 2); c.fill()
  }
  c.fillStyle = 'rgba(200,98,138,.45)'
  c.beginPath(); c.arc(-R * .42, -R * .2, 3, 0, Math.PI * 2); c.fill()
  c.beginPath(); c.arc(R * .42, -R * .2, 3, 0, Math.PI * 2); c.fill()
  c.strokeStyle = '#7A3A3A'; c.lineWidth = 1.4
  c.beginPath(); c.arc(0, -R * .16, 3.4, .15 * Math.PI, .85 * Math.PI); c.stroke()
  c.restore()
}

function drawPillar(c, x, y, w, h, capAt) {
  const g = c.createLinearGradient(x, 0, x + w, 0)
  g.addColorStop(0, '#33261A'); g.addColorStop(.3, '#6B5433'); g.addColorStop(.58, '#8A6C40'); g.addColorStop(1, '#3A2B1D')
  c.fillStyle = g; c.fillRect(x, y, w, h)
  c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 1
  for (let i = 1; i < 7; i++) {
    const gx = x + (w / 7) * i
    c.beginPath(); c.moveTo(gx, y); c.lineTo(gx, y + h); c.stroke()
  }
  c.fillStyle = 'rgba(217,169,79,.14)'
  for (let i = 0; i < Math.floor(h / 22); i++) {
    const sy = y + 10 + i * 22
    c.beginPath(); c.ellipse(x + 14 + (i % 3) * 14, sy, 4, 2.4, .4, 0, Math.PI * 2); c.fill()
    c.beginPath(); c.ellipse(x + w - 16 - (i % 2) * 12, sy + 9, 3.4, 2, -.3, 0, Math.PI * 2); c.fill()
  }
  const capY = capAt === 'bottom' ? y + h - 16 : y
  c.fillStyle = '#9A7A48'; c.fillRect(x - 5, capY, w + 10, 16)
  c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x - 5, capY, w + 10, 3)
  c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x - 5, capY + 13, w + 10, 3)
}

export default function FlappyGame() {
  const canvasRef = useRef(null)
  const wrapRef = useRef(null)
  const a = useArcade()
  const [status, setStatus] = useState('idle')
  const [score, setScore] = useState(0)
  const [shake, setShake] = useState(false)
  const g = useRef(null)
  const loopCtl = useRef(null)
  const statusRef = useRef('idle')
  const cfgRef = useRef(DIFFICULTY[a.difficulty] || DIFFICULTY.normal)

  useEffect(() => { cfgRef.current = DIFFICULTY[a.difficulty] || DIFFICULTY.normal }, [a.difficulty])
  useEffect(() => { statusRef.current = status }, [status])

  const reset = () => {
    const cfg = cfgRef.current
    g.current = {
      y: H * .45, v: 0, pipes: [], gas: [], pops: [], score: 0,
      bgX: 0, cityX: 0, groundX: 0, t: 0, dead: false, blink: 0,
      cfg, gap: cfg.gap, dist: cfg.dist, speed: cfg.speed,
    }
    setScore(0)
  }

  const draw = (c, st) => {
    const sky = c.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, '#1A1030'); sky.addColorStop(.45, '#3A1E3E'); sky.addColorStop(1, '#5E2436')
    c.fillStyle = sky; c.fillRect(0, 0, W, H)
    c.fillStyle = 'rgba(217,169,79,.22)'
    c.beginPath(); c.arc(310, 96, 42, 0, Math.PI * 2); c.fill()
    c.fillStyle = 'rgba(217,169,79,.5)'
    c.beginPath(); c.arc(310, 96, 24, 0, Math.PI * 2); c.fill()

    c.fillStyle = 'rgba(236,230,242,.1)'
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 110 - st.bgX * .18) % (W + 140)) - 70
      const cy = 60 + (i % 3) * 44
      c.beginPath(); c.ellipse(cx, cy, 40, 13, 0, 0, Math.PI * 2); c.fill()
      c.beginPath(); c.ellipse(cx + 24, cy - 6, 26, 11, 0, 0, Math.PI * 2); c.fill()
    }

    c.fillStyle = '#241833'
    for (let i = 0; i < 12; i++) {
      const bx = ((i * 46 - st.cityX * .3) % (W + 92)) - 46
      const bh = 60 + ((i * 37) % 70)
      c.fillRect(bx, H - GROUND - bh, 38, bh)
    }
    c.fillStyle = '#1A1226'
    for (let i = 0; i < 10; i++) {
      const bx = ((i * 56 - st.cityX * .55) % (W + 112)) - 56
      const bh = 40 + ((i * 53) % 54)
      c.fillRect(bx, H - GROUND - bh, 46, bh)
      c.fillStyle = 'rgba(217,169,79,.3)'
      for (let wy = 0; wy < Math.floor(bh / 18); wy++) {
        for (let wx = 0; wx < 3; wx++) {
          if ((i + wy + wx) % 3 === 0) c.fillRect(bx + 8 + wx * 13, H - GROUND - bh + 8 + wy * 18, 6, 8)
        }
      }
      c.fillStyle = '#1A1226'
    }

    st.pipes.forEach((p) => {
      drawPillar(c, p.x, 0, 62, p.top, 'bottom')
      drawPillar(c, p.x, H - GROUND - p.bottom, 62, p.bottom, 'top')
    })

    const gg = c.createLinearGradient(0, H - GROUND, 0, H)
    gg.addColorStop(0, '#3E8F6B'); gg.addColorStop(.16, '#2A5E48'); gg.addColorStop(1, '#1A1226')
    c.fillStyle = gg; c.fillRect(0, H - GROUND, W, GROUND)
    c.fillStyle = 'rgba(0,0,0,.25)'
    for (let i = 0; i < 22; i++) {
      const gx = ((i * 22 - st.groundX) % (W + 44)) - 22
      c.fillRect(gx, H - GROUND + 6, 12, 3)
    }

    st.gas.forEach((f) => {
      c.fillStyle = `rgba(62,143,107,${f.a * .55})`
      c.beginPath(); c.arc(f.x, f.y, f.s, 0, Math.PI * 2); c.fill()
    })

    drawTsarevna(c, BIRD_X, st.y, Math.max(-.5, Math.min(1.1, st.v * .055)), st.blink > 0)

    st.pops.forEach((p) => {
      c.globalAlpha = Math.max(0, p.a)
      c.fillStyle = '#D9A94F'
      c.font = '800 22px Unbounded, sans-serif'
      c.textAlign = 'center'
      c.fillText('+1', p.x, p.y)
      c.globalAlpha = 1
    })

    c.fillStyle = 'rgba(10,7,16,.55)'
    c.fillRect(12, 12, 150, 56)
    c.strokeStyle = 'rgba(193,145,63,.4)'; c.lineWidth = 1; c.strokeRect(12, 12, 150, 56)
    c.textAlign = 'left'
    c.fillStyle = '#ECE6F2'; c.font = '800 20px Unbounded, sans-serif'
    c.fillText(`${st.score}`, 24, 40)
    c.fillStyle = '#A296B0'; c.font = '400 10px JetBrains Mono, monospace'
    c.fillText('КОЛОНН', 24, 57)
    c.fillStyle = '#D9A94F'; c.font = '700 13px JetBrains Mono, monospace'
    c.fillText(`РЕКОРД ${useArcade.getState().flappyBest}`, 78, 40)
  }
  const loop = () => {
    const c = canvasRef.current?.getContext('2d')
    const st = g.current
    if (!c || !st) return

    if (statusRef.current === 'play') {
      st.t++
      st.bgX += st.speed; st.cityX += st.speed; st.groundX += st.speed * 1.4
      st.v += 0.42
      st.y += st.v
      if (st.blink > 0) st.blink--
      else if (Math.random() < .006) st.blink = 8

      if (!st.pipes.length || st.pipes[st.pipes.length - 1].x < W - st.dist) {
        const top = 52 + Math.random() * (H - GROUND - st.gap - 104)
        st.pipes.push({ x: W + 20, top, bottom: H - GROUND - top - st.gap, passed: false })
      }

      for (let i = st.pipes.length - 1; i >= 0; i--) {
        const p = st.pipes[i]
        p.x -= st.speed
        if (p.x < -80) { st.pipes.splice(i, 1); continue }
        if (!p.passed && p.x + 62 < BIRD_X - R) {
          p.passed = true; st.score++
          setScore(st.score)
          st.pops.push({ x: BIRD_X + 26, y: st.y - 24, a: 1 })
          sfxArcade.coin()
          if (useArcade.getState().setFlappyBest(st.score)) {
            if (st.score === 30) toast.success('Ачивка «Попукивания разблокированы»')
            if (st.score === 100) toast.success('Ачивка «Опытный пердежист»', { description: '+20 фишек на баланс' })
          }
        }
        const hitX = BIRD_X + R > p.x && BIRD_X - R < p.x + 62
        const hitY = st.y - R < p.top || st.y + R > H - GROUND - p.bottom
        if (hitX && hitY) { die(); break }
      }
      if (st.y + R > H - GROUND || st.y - R < 0) die()

      st.gas.forEach((f) => { f.x -= st.speed * .7; f.s += .34; f.a -= .026 })
      st.gas = st.gas.filter((f) => f.a > 0)
      st.pops.forEach((p) => { p.y -= 1.1; p.a -= .022 })
      st.pops = st.pops.filter((p) => p.a > 0)
    }

    draw(c, st)
  }

  const die = () => {
    const st = g.current
    if (!st || st.dead) return
    st.dead = true
    statusRef.current = 'dead'
    setStatus('dead')
    setShake(true)
    setTimeout(() => setShake(false), 380)
    sfxArcade.crash()
    useArcade.getState().setFlappyBest(st.score)
  }

  const flap = () => {
    if (statusRef.current !== 'play') return
    const st = g.current
    st.v = -7.1
    for (let i = 0; i < 4; i++) {
      st.gas.push({ x: BIRD_X - 12 - i * 4, y: st.y + 14 + Math.random() * 6, s: 5 + Math.random() * 4, a: 1 })
    }
    sfxArcade.flap()
    if (Math.random() < .3) sfxArcade.fart()
  }

  const start = () => {
    reset()
    statusRef.current = 'play'
    setStatus('play')
    sfxArcade.lever()
  }

  const togglePause = () => {
    if (statusRef.current === 'play') { statusRef.current = 'pause'; setStatus('pause') }
    else if (statusRef.current === 'pause') { statusRef.current = 'play'; setStatus('play') }
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = capDPR(2)
    canvas.width = W * dpr
    canvas.height = H * dpr
    const c = canvas.getContext('2d')
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    reset()
    loopCtl.current = createLoop(loop, { fps: canvasFPS(60, 50), element: canvas })
    loopCtl.current.stop()
    draw(c, g.current)

    const onKey = (e) => {
      if (e.code === 'Space') {
        e.preventDefault()
        if (statusRef.current === 'play') flap()
        else if (statusRef.current !== 'pause') start()
      }
      if (e.key.toLowerCase() === 'p') togglePause()
    }
    const onBlur = () => { if (statusRef.current === 'play') { statusRef.current = 'pause'; setStatus('pause') } }
    window.addEventListener('keydown', onKey)
    window.addEventListener('blur', onBlur)
    return () => {
      loopCtl.current?.destroy()
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('blur', onBlur)
    }
  }, []) // eslint-disable-line

  // Петля крутится ТОЛЬКО во время игры. В паузе и на финише — один статичный кадр.
  useEffect(() => {
    const ctl = loopCtl.current
    if (!ctl) return
    if (status === 'play') ctl.start()
    else {
      ctl.stop()
      const c = canvasRef.current?.getContext('2d')
      if (c && g.current) draw(c, g.current)
    }
  }, [status]) // eslint-disable-line

  return (
    <div className="arc-cabinet">
      <div className="arc-trim" />
      <div className="grid grid-cols-1 gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <div>
          <div className={cn('arc-canvas-frame', shake && 'is-flash')} ref={wrapRef}>
            <canvas ref={canvasRef} style={{ aspectRatio: `${W}/${H}` }}
              onPointerDown={(e) => { e.preventDefault(); if (statusRef.current === 'play') flap(); else if (statusRef.current !== 'pause') start() }} />
            {status !== 'play' && (
              <div className="arc-canvas-overlay">
                <div className="max-w-[300px]">
                  <div className="mx-auto mb-3 grid size-12 place-items-center rounded-xl border border-rose/50 bg-rose/12 text-rose-hi">
                    <Wind size={22} />
                  </div>
                  <h4 className="font-display text-lg font-extrabold">
                    {status === 'dead' ? 'Метаболический крах' : status === 'pause' ? 'Пауза' : 'Полёт Царевны'}
                  </h4>
                  {status === 'dead' ? (
                    <p className="mt-2 text-[.84rem] text-muted">
                      Колонн пройдено: <b className="text-brass-hi">{score}</b><br />
                      Рекорд: <b className="text-text">{a.flappyBest}</b>
                    </p>
                  ) : (
                    <p className="mt-2 text-[.82rem] leading-relaxed text-muted">
                      Пробел, клик или тап — Царевна даёт газу и набирает высоту. Не задень овсяные монолиты.
                    </p>
                  )}
                  <Button className="mt-4 w-full" onClick={status === 'pause' ? togglePause : start}>
                    {status === 'dead' ? <><RotateCcw size={15} /> Ещё раз</> : status === 'pause' ? <><Play size={15} /> Продолжить</> : <><Play size={15} /> Старт</>}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <Chip className="border-rose/50 text-rose-hi"><Wind size={11} />полёт царевны</Chip>
            <h3 className="mt-2.5 font-display text-xl font-extrabold sm:text-2xl">Реактивный пердёж и овсяные монолиты</h3>
            <p className="mt-2 text-[.86rem] leading-relaxed text-muted">
              Царевна съела триста грамм манки. Теперь она летает на чистой тяге и должна проскочить
              между колоннами из овсяного монолита, не задев ни одну.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[['Колонн', score], ['Рекорд', a.flappyBest], ['Цель', 100]].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-line bg-ink/50 p-3 text-center">
                <div className="font-display text-lg font-extrabold text-brass-hi">{v}</div>
                <div className="font-mono text-[.6rem] tracking-wider text-faint uppercase">{k}</div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-line bg-ink/40 p-4">
            <div className="mb-3 flex items-center gap-2 font-mono text-[.66rem] tracking-wider text-faint uppercase">
              <Gauge size={12} /> сложность
            </div>
            <div className="flex gap-2">
              {Object.values(DIFFICULTY).map((d) => (
                <button key={d.id} onClick={() => { a.setDifficulty(d.id); if (statusRef.current !== 'play') reset() }}
                  className={cn('flex-1 rounded-md border px-2 py-2 font-display text-[.72rem] font-bold transition',
                    a.difficulty === d.id ? 'border-rose/60 bg-rose/14 text-rose-hi' : 'border-line bg-raised text-muted hover:text-text')}>
                  {d.label}
                </button>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <Button variant="ghost" className="flex-1 !py-2 !text-[.72rem]" onClick={togglePause}
                disabled={status === 'idle' || status === 'dead'}>
                {status === 'pause' ? <><Play size={13} /> Продолжить</> : <><Pause size={13} /> Пауза</>}
              </Button>
              <Button variant="ghost" className="flex-1 !py-2 !text-[.72rem]" onClick={start}>
                <RotateCcw size={13} /> Заново
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-brass/30 bg-brass/5 p-4">
            <div className="mb-2 flex items-center gap-2 font-display text-[.78rem] font-extrabold text-brass-hi">
              <Trophy size={13} /> Награды за полёт
            </div>
            <div className="flex flex-col gap-1.5 text-[.78rem] text-muted">
              <span>30 колонн — ачивка «Попукивания разблокированы»</span>
              <span>100 колонн — «Опытный пердежист» и <b className="text-brass-hi">+20 фишек</b></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}