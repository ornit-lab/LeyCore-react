import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { X, Globe, RotateCcw } from 'lucide-react'
import { sfx } from '@/lib/utils'
import Portal from '@/components/Portal'

function fallbackPano(title) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2048 1024">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1A1030"/><stop offset="55%" stop-color="#3A1E3E"/><stop offset="100%" stop-color="#2B2018"/></linearGradient></defs>
<rect width="2048" height="1024" fill="url(#s)"/>
${Array.from({ length: 46 }, (_, i) => {
  const x = i * 45, h = 130 + ((i * 71) % 260)
  return `<rect x="${x}" y="${700 - h}" width="38" height="${h}" fill="#1A1226"/><rect x="${x + 8}" y="${700 - h + 14}" width="7" height="10" fill="#D9A94F" opacity=".5"/><rect x="${x + 22}" y="${700 - h + 34}" width="7" height="10" fill="#C8628A" opacity=".4"/>`
}).join('')}
<rect y="700" width="2048" height="324" fill="#241A2E"/>
${Array.from({ length: 60 }, (_, i) => `<circle cx="${i * 34 + 12}" cy="${120 + ((i * 53) % 300)}" r="${1 + (i % 3)}" fill="#ECE6F2" opacity=".35"/>`).join('')}
<text x="1024" y="880" text-anchor="middle" fill="#6E6480" font-family="monospace" font-size="34">${title.replace(/[<>&]/g, '')}</text>
</svg>`
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
}

export default function PanoramaModal({ src, title, onClose }) {
  const canvasRef = useRef(null)
  const stateRef = useRef({ yaw: 0, pitch: 0, fov: 92, vy: 0, dragging: false, lastX: 0, lastY: 0, idle: 0 })
  const imgRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => { imgRef.current = img; setReady(true) }
    img.onerror = () => {
      const f = new Image()
      f.onload = () => { imgRef.current = f; setReady(true); setFailed(true) }
      f.src = fallbackPano(title)
    }
    img.src = src
    return () => { img.onload = null; img.onerror = null }
  }, [src, title])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let raf = null

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const r = canvas.getBoundingClientRect()
      canvas.width = Math.max(1, Math.round(r.width * dpr))
      canvas.height = Math.max(1, Math.round(r.height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const draw = () => {
      raf = requestAnimationFrame(draw)
      const s = stateRef.current
      const img = imgRef.current
      const r = canvas.getBoundingClientRect()
      const W = r.width, H = r.height
      ctx.clearRect(0, 0, W, H)
      if (!img) {
        ctx.fillStyle = '#14101C'; ctx.fillRect(0, 0, W, H)
        return
      }
      if (!s.dragging) {
        s.yaw += s.vy
        s.vy *= 0.94
        s.idle += 1
        if (s.idle > 90) s.yaw += 0.045
      }
      s.yaw = ((s.yaw % 360) + 360) % 360
      s.pitch = Math.max(-38, Math.min(38, s.pitch))

      const srcW = img.width * (s.fov / 360)
      const vfov = s.fov * (H / Math.max(1, W))
      const srcH = Math.min(img.height, img.height * (vfov / 90))
      let sx = (s.yaw / 360) * img.width
      let sy = ((s.pitch + 45) / 90) * (img.height - srcH)
      sy = Math.max(0, Math.min(img.height - srcH, sy))

      const first = Math.min(srcW, img.width - sx)
      const scale = W / srcW
      ctx.drawImage(img, sx, sy, first, srcH, 0, 0, first * scale, H)
      if (first < srcW) {
        ctx.drawImage(img, 0, sy, srcW - first, srcH, first * scale, 0, (srcW - first) * scale, H)
      }

      const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.72)
      vg.addColorStop(0, 'rgba(0,0,0,0)')
      vg.addColorStop(1, 'rgba(6,4,12,0.62)')
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H)
    }
    draw()

    const down = (e) => {
      const s = stateRef.current
      s.dragging = true; s.lastX = e.clientX; s.lastY = e.clientY; s.vy = 0; s.idle = 0
      canvas.setPointerCapture?.(e.pointerId)
    }
    const move = (e) => {
      const s = stateRef.current
      if (!s.dragging) return
      const r = canvas.getBoundingClientRect()
      const dx = e.clientX - s.lastX, dy = e.clientY - s.lastY
      s.lastX = e.clientX; s.lastY = e.clientY
      const dYaw = -(dx / Math.max(1, r.width)) * s.fov
      s.yaw += dYaw
      s.vy = dYaw * 0.55
      s.pitch += (dy / Math.max(1, r.height)) * 46
    }
    const up = () => { stateRef.current.dragging = false }
    const wheel = (e) => {
      e.preventDefault()
      const s = stateRef.current
      s.fov = Math.max(38, Math.min(115, s.fov + Math.sign(e.deltaY) * 6))
      s.idle = 0
    }
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)
    canvas.addEventListener('wheel', wheel, { passive: false })

    return () => {
      cancelAnimationFrame(raf); ro.disconnect()
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('wheel', wheel)
    }
  }, [ready])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [onClose])

  return (
<Portal>
    <div className="tc-pano-overlay">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgb(6 4 12 / .9)', backdropFilter: 'blur(6px)' }} />
      <motion.div className="tc-pano-box" initial={{ opacity: 0, scale: .94, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: .96 }} transition={{ type: 'spring', stiffness: 250, damping: 27 }}>
        <div className="tc-pano-head">
          <Globe size={17} className="text-plum-hi" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="font-display text-[.86rem] font-extrabold truncate">{title}</div>
            <div className="font-mono text-[.62rem] text-faint">{failed ? 'процедурная панорама · файл не найден' : '360° панорама локации'}</div>
          </div>
          <button onClick={() => { const s = stateRef.current; s.yaw = 0; s.pitch = 0; s.fov = 92; s.vy = 0; sfx('tap') }}
            className="grid size-8 place-items-center rounded-md border border-line bg-raised text-muted hover:text-text" title="Сбросить вид">
            <RotateCcw size={14} />
          </button>
          <button onClick={onClose} className="grid size-8 place-items-center rounded-md border border-line bg-raised text-muted hover:border-crimson hover:text-text" aria-label="Закрыть">
            <X size={15} />
          </button>
        </div>
        <canvas ref={canvasRef} className="tc-pano-canvas" />
        <div className="tc-pano-hint">тяни — обзор · колесо — зум</div>
      </motion.div>
    </div>
</Portal>
  )
}
