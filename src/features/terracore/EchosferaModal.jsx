import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { X, Leaf, Star, Skull, Rocket, MapPin, Plus, Minus, ExternalLink } from 'lucide-react'
import { ECHO_CATS, ECHO_POINTS } from '@/data/echosfera'
import { useTerraCore } from '@/store/useTerraCore'
import { sfx } from '@/lib/utils'
import { sfxArcade } from '@/lib/arcadeAudio'
import { createLoop, capDPR, isMobile } from '@/lib/perf'
import { asset } from '@/lib/asset'
import Portal from '@/components/Portal'

const CAT_ICON = { green: Leaf, purple: Star, black: Skull }

function Particles({ cat }) {
  const ref = useRef(null)
  const catRef = useRef(cat)
  catRef.current = cat
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')
    let w = 0, h = 0
    const resize = () => {
      const dpr = capDPR(1.5)
      const r = c.getBoundingClientRect()
      w = r.width; h = r.height
      c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(h * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(c)
    const P = Array.from({ length: isMobile() ? 14 : 24 }, () => ({
      x: Math.random(), y: Math.random(), s: 8 + Math.random() * 12,
      vy: 0.4 + Math.random() * 1.1, vx: (Math.random() - .5) * .7,
      a: Math.random() * 360, spin: (Math.random() - .5) * 2.4, o: .35 + Math.random() * .5,
    }))
    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      const k = catRef.current
      for (const p of P) {
        p.y += p.vy / Math.max(1, h); p.x += p.vx / Math.max(1, w); p.a += p.spin
        if (p.y > 1.05) { p.y = -0.05; p.x = Math.random() }
        ctx.save(); ctx.translate(p.x * w, p.y * h); ctx.rotate(p.a * Math.PI / 180); ctx.globalAlpha = p.o
        if (k === 'green') {
          ctx.fillStyle = '#5FBF92'
          ctx.beginPath(); ctx.ellipse(0, 0, p.s / 1.8, p.s / 3.6, Math.PI / 4, 0, Math.PI * 2); ctx.fill()
        } else if (k === 'purple') {
          if (p.s > 14) {
            ctx.fillStyle = '#B85FCC'; ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s / 1.5)
            ctx.fillStyle = '#FFF6DC'; ctx.fillRect(-p.s / 2 + 2, -p.s / 3 + 2, p.s - 4, 2)
          } else {
            ctx.fillStyle = '#EDE8F4'; ctx.beginPath(); ctx.arc(0, 0, p.s / 3.4, 0, Math.PI * 2); ctx.fill()
          }
        } else if (p.s > 13) {
          ctx.fillStyle = '#C8C2D4'
          ctx.beginPath(); ctx.arc(0, -2, p.s / 2.3, 0, Math.PI * 2); ctx.fill()
          ctx.fillRect(-p.s / 4.4, 0, p.s / 2.2, p.s / 3.4)
          ctx.fillStyle = '#0A0710'
          ctx.beginPath(); ctx.arc(-p.s / 5.4, -3, p.s / 7.5, 0, Math.PI * 2); ctx.arc(p.s / 5.4, -3, p.s / 7.5, 0, Math.PI * 2); ctx.fill()
        } else {
          ctx.strokeStyle = '#B03A4C'; ctx.lineWidth = 2.6
          ctx.beginPath(); ctx.moveTo(0, -p.s * 1.2); ctx.lineTo(0, p.s * 1.2); ctx.stroke()
        }
        ctx.restore()
      }
    }
    const ctl = createLoop(draw, { fps: isMobile() ? 24 : 40, element: c })
    return () => { ctl.destroy(); ro.disconnect() }
  }, [])
  return <canvas ref={ref} className="echo-particles" />
}

export default function EchosferaModal({ onClose }) {
  const tc = useTerraCore()
  const [cat, setCat] = useState('green')
  const [searching, setSearching] = useState(false)
  const [found, setFound] = useState(null)
  const mapRef = useRef(null)
  const mapObj = useRef(null)
  const markerRef = useRef(null)
  const timerRef = useRef(null)
  const catRef = useRef(cat)
  catRef.current = cat

  useEffect(() => {
    if (!mapRef.current || mapObj.current) return
    const bounds = L.latLngBounds(L.latLng(56.02, 47.05), L.latLng(56.25, 47.45))
    const m = L.map(mapRef.current, {
      center: [56.1435, 47.2488], zoom: 13, minZoom: 11, maxZoom: 17,
      maxBounds: bounds, maxBoundsViscosity: .85, zoomControl: true, attributionControl: true,
    })
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 17, maxNativeZoom: 16, attribution: 'LEYCORE · Эхосфера',
    }).addTo(m)
    mapObj.current = m
    setTimeout(() => m.invalidateSize(), 120)
    return () => { m.remove(); mapObj.current = null }
  }, [])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; clearTimeout(timerRef.current) }
  }, [onClose])

  const search = () => {
    if (searching) return
    setSearching(true); setFound(null)
    sfxArcade.lever()
    timerRef.current = setTimeout(() => {
      const pool = ECHO_POINTS.filter((p) => p.category === catRef.current)
      const pick = pool[Math.floor(Math.random() * pool.length)]
      setFound(pick); setSearching(false)
      sfxArcade.coin()
      const m = mapObj.current
      if (m && pick) {
        if (markerRef.current) m.removeLayer(markerRef.current)
        const hex = ECHO_CATS[pick.category].hi
        const icon = L.divIcon({
          className: '',
          html: `<div style="width:20px;height:20px;border-radius:50%;background:${hex};border:3px solid #FFF6DC;box-shadow:0 0 16px ${hex}"></div>`,
          iconSize: [20, 20], iconAnchor: [10, 10],
        })
        markerRef.current = L.marker([pick.lat, pick.lng], { icon }).addTo(m)
          .bindPopup(`<b>${pick.name}</b><br><span style="font-size:.78rem;color:#A296B0">${pick.desc}</span>`)
        m.flyTo([pick.lat, pick.lng], 16, { duration: 1.4 })
        setTimeout(() => markerRef.current?.openPopup(), 1500)
      }
    }, 4200)
  }

  const c = ECHO_CATS[cat]
  const pct = Math.min(1, tc.echo / 30)
  const liquidY = 190 - pct * 180

  return (
    <Portal>
    <div className="echo-overlay">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgb(6 4 12 / .9)', backdropFilter: 'blur(6px)' }} />
      <motion.div className="echo-win" initial={{ opacity: 0, scale: .95, y: 22 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: .96 }} transition={{ type: 'spring', stiffness: 240, damping: 26 }}
        style={{ borderColor: `color-mix(in oklab, ${c.hex} 55%, transparent)` }}>
        <div className="echo-head">
          <MapPin size={18} style={{ color: c.hi }} />
          <div style={{ flex: 1 }}>
            <div className="font-display text-[.95rem] font-extrabold">ЭХОСФЕРА</div>
            <div className="font-mono text-[.62rem] text-faint">что ты хочешь испытать сегодня?</div>
          </div>
          <button onClick={onClose} className="grid size-8 place-items-center rounded-md border border-line bg-raised text-muted hover:border-crimson hover:text-text" aria-label="Закрыть">
            <X size={15} />
          </button>
        </div>

        <div className="echo-tags">
          {Object.values(ECHO_CATS).map((k) => {
            const Icon = CAT_ICON[k.id]
            const on = cat === k.id
            return (
              <button key={k.id} className={`echo-tag${on ? ' on' : ''}`}
                onClick={() => { setCat(k.id); sfx('tap') }}
                style={on ? { background: `color-mix(in oklab, ${k.hex} 30%, transparent)`, borderColor: k.hi } : undefined}>
                <Icon size={14} style={{ color: on ? '#fff' : k.hi }} /> {k.label}
              </button>
            )
          })}
        </div>

        <div className="echo-main">
          <div className="echo-map-wrap">
            <div ref={mapRef} className="echo-map" />
            <Particles cat={cat} />
            {searching && (
              <div className="echo-search">
                <div>
                  <motion.div animate={{ rotate: 360 }} transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }}
                    className="mx-auto mb-4 grid size-16 place-items-center rounded-full border-2"
                    style={{ borderColor: c.hi, borderTopColor: 'transparent' }}>
                    <Rocket size={22} style={{ color: c.hi }} />
                  </motion.div>
                  <div className="font-display text-[.95rem] font-extrabold">Сканируем город…</div>
                  <div className="mt-1 font-mono text-[.68rem] text-faint">ищем точку в спектре «{c.label}»</div>
                </div>
              </div>
            )}
          </div>

          <aside className="echo-side">
            <img className="echo-walk" src={asset('/bobnit-progulka.webp')} alt="Бобнит на прогулке"
              onError={(e) => { e.currentTarget.style.display = 'none' }} />

            <button onClick={search} disabled={searching}
              className="btn btn-primary w-full !py-3 disabled:opacity-50">
              <Rocket size={16} /> {searching ? 'В ПУТИ…' : 'В ПУТЬ'}
            </button>

            {found && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border p-3" style={{ borderColor: `color-mix(in oklab, ${ECHO_CATS[found.category].hi} 55%, transparent)`, background: `color-mix(in oklab, ${ECHO_CATS[found.category].hex} 12%, transparent)` }}>
                <div className="font-display text-[.86rem] font-extrabold">{found.name}</div>
                <p className="mt-1.5 text-[.79rem] leading-relaxed text-muted">{found.desc}</p>
                <a className="btn btn-ghost mt-3 w-full !py-2 !text-[.72rem]"
                  href={`https://www.google.com/maps/dir/?api=1&destination=${found.lat},${found.lng}&travelmode=walking`}
                  target="_blank" rel="noopener noreferrer">
                  <ExternalLink size={13} /> Открыть маршрут
                </a>
              </motion.div>
            )}

            <div className="rounded-xl border border-line bg-panel p-3">
              <div className="echo-snake">
                <div className="echo-steam">
                  <i style={{ left: 0, animationDelay: '0s' }} />
                  <i style={{ left: 10, animationDelay: '.7s' }} />
                  <i style={{ left: 20, animationDelay: '1.4s' }} />
                </div>
                <svg viewBox="0 0 100 200">
                  <defs>
                    <linearGradient id="echoLiq" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#C8628A" /><stop offset="55%" stopColor="#8257BE" /><stop offset="100%" stopColor="#4A2A73" />
                    </linearGradient>
                    <mask id="echoMask">
                      <path d="M43 12C43 25 35 29 39 43C43 57 27 65 25 82C23 100 39 107 33 123C27 140 14 147 18 166C22 185 42 190 61 184C80 178 86 163 78 146C70 129 57 121 64 105C71 89 87 80 78 62C70 47 57 43 59 29L59 12Z" fill="#fff" />
                    </mask>
                  </defs>
                  <path d="M43 12C43 25 35 29 39 43C43 57 27 65 25 82C23 100 39 107 33 123C27 140 14 147 18 166C22 185 42 190 61 184C80 178 86 163 78 146C70 129 57 121 64 105C71 89 87 80 78 62C70 47 57 43 59 29L59 12Z"
                    fill="rgba(15,8,25,.85)" stroke="#8257BE" strokeWidth="3" />
                  <rect x="0" y={liquidY} width="100" height={pct * 180} fill="url(#echoLiq)" mask="url(#echoMask)"
                    style={{ transition: 'all .6s cubic-bezier(.16,1,.3,1)' }} />
                </svg>
              </div>
              <div className="mt-2 text-center font-display text-[.9rem] font-extrabold text-brass-hi">{tc.echo} / 30 точек</div>
              <div className="mt-3 flex gap-2">
                <button className="btn btn-ghost flex-1 !py-2 !text-[.72rem]" onClick={() => { tc.echoAdd(1); sfxArcade.coin() }}>
                  <Plus size={13} /> Пройдено
                </button>
                <button className="btn btn-ghost flex-1 !py-2 !text-[.72rem]" onClick={() => { tc.echoAdd(-1); sfx('tap') }}>
                  <Minus size={13} /> Убрать
                </button>
              </div>
            </div>
          </aside>
        </div>
      </motion.div>
    </div>
    </Portal>
  )
}