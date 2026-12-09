import { useEffect, useRef } from 'react'
import Portal from '@/components/Portal'
import { useWeatherStore, selectKind, selectActive } from '@/store/useWeather'
import { createLoop, capDPR, isMobile, reducedMotion } from '@/lib/perf'
import './weather.css'

const LEAF_COLORS = ['#C1913F', '#B03A4C', '#8A5A2B', '#C8628A', '#D9A94F']

function build(kind, count, w, h) {
  const out = []
  for (let i = 0; i < count; i++) {
    if (kind === 'rain') {
      out.push({ x: Math.random() * w, y: Math.random() * h, len: 9 + Math.random() * 20, vy: 7 + Math.random() * 9, a: 0.18 + Math.random() * 0.4, wd: 0.7 + Math.random() * 0.9 })
    } else if (kind === 'snow') {
      out.push({ x: Math.random() * w, y: Math.random() * h, r: 1.1 + Math.random() * 2.9, vy: 0.5 + Math.random() * 1.3, ph: Math.random() * 6.28, sw: 0.4 + Math.random() * 1.5, a: 0.35 + Math.random() * 0.55 })
    } else if (kind === 'summer') {
      out.push({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 4.4, vy: -(0.14 + Math.random() * 0.5), vx: (Math.random() - 0.5) * 0.4, a: 0.14 + Math.random() * 0.4, ph: Math.random() * 6.28 })
    } else if (kind === 'autumn') {
      out.push({ x: Math.random() * w, y: Math.random() * h, s: 5 + Math.random() * 9, vy: 0.8 + Math.random() * 1.5, vx: (Math.random() - 0.5) * 1.1, rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 0.07, c: LEAF_COLORS[i % LEAF_COLORS.length], a: 0.55 + Math.random() * 0.4, ph: Math.random() * 6.28 })
    } else if (kind === 'spring') {
      out.push({ x: Math.random() * w, y: Math.random() * h, r: 8 + Math.random() * 26, vy: -(0.1 + Math.random() * 0.32), vx: (Math.random() - 0.5) * 0.3, a: 0.05 + Math.random() * 0.12 })
    }
  }
  return out
}

function counts(kind, density) {
  const base = { rain: 200, snow: 150, summer: 70, autumn: 46, spring: 26, none: 0 }[kind] || 0
  const scale = (density / 100) * (isMobile() ? 0.45 : 1)
  return Math.max(0, Math.round(base * scale))
}

export function WeatherCanvas({ kind, density, wind, speed, intensity, glow, className }) {
  const ref = useRef(null)
  const params = useRef({ kind, density, wind, speed, intensity, glow })
  params.current = { kind, density, wind, speed, intensity, glow }
  const state = useRef({ parts: [], w: 0, h: 0, kind: 'none', n: -1, t: 0 })

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const still = reducedMotion()

    const resize = () => {
      const dpr = capDPR(1.5)
      const r = canvas.getBoundingClientRect()
      const w = Math.max(1, r.width), h = Math.max(1, r.height)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      state.current.w = w; state.current.h = h
      state.current.n = -1
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const draw = () => {
      const p = params.current
      const S = state.current
      const w = S.w, h = S.h
      if (!w || !h) return
      const n = still ? Math.round(counts(p.kind, p.density) * 0.25) : counts(p.kind, p.density)
      if (S.kind !== p.kind || S.n !== n) {
        S.kind = p.kind; S.n = n
        S.parts = build(p.kind, n, w, h)
      }
      ctx.clearRect(0, 0, w, h)
      if (!n) return

      const sp = (p.speed / 100) * (still ? 0.25 : 1)
      const wx = (p.wind / 100) * 3.2
      const alpha = 0.35 + (p.intensity / 100) * 0.65
      S.t += 0.016 * sp

      for (const q of S.parts) {
        if (p.kind === 'rain') {
          q.y += q.vy * sp
          q.x += wx * q.wd * sp
          if (q.y > h + 24) { q.y = -24; q.x = Math.random() * w }
          if (q.x > w + 30) q.x = -20
          if (q.x < -30) q.x = w + 20
          ctx.strokeStyle = `rgba(168,208,240,${q.a * alpha})`
          ctx.lineWidth = q.wd
          ctx.beginPath()
          ctx.moveTo(q.x, q.y)
          ctx.lineTo(q.x - wx * 1.6, q.y + q.len)
          ctx.stroke()
        } else if (p.kind === 'snow') {
          q.ph += 0.02 * sp
          q.y += q.vy * sp
          q.x += (Math.sin(q.ph) * q.sw + wx * 0.5) * sp
          if (q.y > h + 8) { q.y = -8; q.x = Math.random() * w }
          if (q.x > w + 10) q.x = -8
          if (q.x < -10) q.x = w + 8
          ctx.fillStyle = `rgba(255,255,255,${q.a * alpha})`
          ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.2832); ctx.fill()
        } else if (p.kind === 'summer') {
          q.ph += 0.03 * sp
          q.y += q.vy * sp
          q.x += (q.vx + Math.sin(q.ph) * 0.35 + wx * 0.22) * sp
          if (q.y < -12) { q.y = h + 12; q.x = Math.random() * w }
          if (q.x > w + 12) q.x = -10
          if (q.x < -12) q.x = w + 10
          const pulse = 0.65 + Math.sin(q.ph * 1.6) * 0.35
          const a = q.a * alpha * pulse
          if (p.glow) {
            const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r * 3.4)
            g.addColorStop(0, `rgba(255,232,168,${a})`)
            g.addColorStop(1, 'rgba(255,214,120,0)')
            ctx.fillStyle = g
            ctx.beginPath(); ctx.arc(q.x, q.y, q.r * 3.4, 0, 6.2832); ctx.fill()
          }
          ctx.fillStyle = `rgba(255,246,220,${Math.min(1, a * 1.5)})`
          ctx.beginPath(); ctx.arc(q.x, q.y, q.r * 0.5, 0, 6.2832); ctx.fill()
        } else if (p.kind === 'autumn') {
          q.ph += 0.024 * sp
          q.rot += q.spin * sp
          q.y += q.vy * sp
          q.x += (q.vx + Math.sin(q.ph) * 1.3 + wx) * sp
          if (q.y > h + 18) { q.y = -18; q.x = Math.random() * w }
          if (q.x > w + 22) q.x = -20
          if (q.x < -22) q.x = w + 20
          ctx.save()
          ctx.translate(q.x, q.y)
          ctx.rotate(q.rot)
          ctx.globalAlpha = q.a * alpha
          ctx.fillStyle = q.c
          ctx.beginPath()
          ctx.moveTo(0, -q.s)
          ctx.quadraticCurveTo(q.s * 0.85, -q.s * 0.2, 0, q.s)
          ctx.quadraticCurveTo(-q.s * 0.85, -q.s * 0.2, 0, -q.s)
          ctx.fill()
          ctx.strokeStyle = 'rgba(30,16,8,.45)'
          ctx.lineWidth = 0.8
          ctx.beginPath(); ctx.moveTo(0, -q.s); ctx.lineTo(0, q.s); ctx.stroke()
          ctx.restore()
        } else if (p.kind === 'spring') {
          q.y += q.vy * sp
          q.x += (q.vx + wx * 0.16) * sp
          if (q.y < -q.r * 2) { q.y = h + q.r * 2; q.x = Math.random() * w }
          if (q.x > w + q.r * 2) q.x = -q.r
          if (q.x < -q.r * 2) q.x = w + q.r
          const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r)
          g.addColorStop(0, `rgba(226,255,244,${q.a * alpha})`)
          g.addColorStop(1, 'rgba(180,240,220,0)')
          ctx.fillStyle = g
          ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.2832); ctx.fill()
        }
      }
      ctx.globalAlpha = 1
    }

    const fps = { rain: 60, snow: 42, summer: 32, autumn: 42, spring: 26, none: 4 }[kind] || 30
    const ctl = createLoop(draw, { fps: isMobile() ? Math.min(fps, 32) : fps, element: canvas })
    return () => { ctl.destroy(); ro.disconnect() }
  }, [kind])

  return <canvas ref={ref} className={className || 'wx-canvas'} />
}

export default function WeatherOverlay() {
  const kind = useWeatherStore(selectKind)
  const active = useWeatherStore(selectActive)
  const intensity = useWeatherStore((s) => s.intensity)
  const density = useWeatherStore((s) => s.density)
  const wind = useWeatherStore((s) => s.wind)
  const speed = useWeatherStore((s) => s.speed)
  const glow = useWeatherStore((s) => s.glow)

  if (!active || kind === 'none' || intensity <= 0) return null
  const op = Math.min(1, intensity / 100)

  return (
    <Portal>
      <div className="wx-layer" aria-hidden="true">
        <div className={`wx-scrim is-${kind}`} style={{ opacity: op * 0.9 }} />
               {kind === 'summer' && glow && (
          <>
            <div className="wx-suncore" style={{ '--wx-op': op }} />
            <div className="wx-sunbeam" style={{ '--wx-op': op }} />
          </>
        )}
        {kind === 'spring' && glow && <div className="wx-haze" style={{ '--wx-op': op }} />}
        <WeatherCanvas kind={kind} density={density} wind={wind} speed={speed} intensity={intensity} glow={glow} />
      </div>
    </Portal>
  )
}