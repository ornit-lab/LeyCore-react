import { useEffect, useRef } from 'react'
import { engine } from '@/lib/player'
import { createLoop, capDPR, canvasFPS, reducedMotion } from '@/lib/perf'

export default function Visualizer({ hex = '#8257BE', hex2 = '#B24C74', height = 76 }) {
  const ref = useRef(null)
  const colors = useRef({ hex, hex2 })
  colors.current = { hex, hex2 }

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const BARS = 40
    const vals = new Array(BARS).fill(0)
    let w = 0, h = 0, t = 0

    const resize = () => {
      const dpr = capDPR(1.5)
      const r = canvas.getBoundingClientRect()
      w = Math.max(1, r.width); h = Math.max(1, r.height)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const still = reducedMotion()
    const draw = () => {
      t += 0.016
      const levels = engine.getLevels()
      ctl.setFps(levels ? canvasFPS(50, 30) : (still ? 1 : 12))
      ctx.clearRect(0, 0, w, h)
      const gap = 2
      const bw = Math.max(2, (w - gap * (BARS - 1)) / BARS)
      const base = h * 0.74

      for (let i = 0; i < BARS; i++) {
        let target
        if (levels) {
          const idx = Math.floor((i / BARS) * (levels.length * 0.72))
          target = Math.pow(levels[idx] / 255, 0.82)
        } else {
          target = still ? 0.08 : 0.05 + Math.sin(t * 1.1 + i * 0.32) * 0.035 + 0.035
        }
        vals[i] += (target - vals[i]) * (target > vals[i] ? 0.45 : 0.12)
        const bh = Math.max(2, vals[i] * base)
        const x = i * (bw + gap)
        const g = ctx.createLinearGradient(0, base - bh, 0, base)
        g.addColorStop(0, colors.current.hex2)
        g.addColorStop(1, colors.current.hex)
        ctx.fillStyle = g
        ctx.beginPath(); ctx.roundRect(x, base - bh, bw, bh, bw / 2); ctx.fill()
        ctx.globalAlpha = 0.16
        ctx.beginPath(); ctx.roundRect(x, base + 3, bw, Math.min(bh * 0.34, h - base - 3), bw / 2); ctx.fill()
        ctx.globalAlpha = 1
      }
      ctx.fillStyle = 'rgba(236,230,242,0.09)'
      ctx.fillRect(0, base + 1, w, 1)
    }

    const ctl = createLoop(draw, { fps: 12, element: canvas })
    return () => { ctl.destroy(); ro.disconnect() }
  }, [])

  return <canvas ref={ref} style={{ width: '100%', height }} className="block" />
}