import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { X, MapPin, Camera, Mic, Star, Skull, Leaf, ExternalLink, Plus, Trash2 } from 'lucide-react'
import { ECHO_CATS, ECHO_POINTS } from '@/data/echosfera'
import { useTerraCore } from '@/store/useTerraCore'
import { sfx } from '@/lib/utils'
import { sfxArcade } from '@/lib/arcadeAudio'
import { createLoop, capDPR, isMobile } from '@/lib/perf'
import { asset } from '@/lib/asset'
import { compressPhoto, uploadMedia, startVoiceCapture } from '@/lib/media'
import { supabase } from '@/lib/supabase'
import Portal from '@/components/Portal'

const CAT_ICON = { mystic: Skull, calm: Leaf }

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
        if (k === 'calm') {
          ctx.fillStyle = '#5FBF92'
          ctx.beginPath(); ctx.ellipse(0, 0, p.s / 1.8, p.s / 3.6, Math.PI / 4, 0, Math.PI * 2); ctx.fill()
        } else {
          ctx.fillStyle = '#B03A4C'
          ctx.beginPath(); ctx.arc(0, 0, p.s / 2.5, 0, Math.PI * 2); ctx.fill()
        }
        ctx.restore()
      }
    }
    const ctl = createLoop(draw, { fps: isMobile() ? 24 : 40, element: c })
    return () => { ctl.destroy(); ro.disconnect() }
  }, [])
  
  return <canvas ref={ref} className="echo-particles" />
}

function FlaskAnimation({ mysticCount, calmCount, lastCategory }) {
  const total = mysticCount + calmCount
  const maxCount = 30
  const pct = Math.min(100, (total / maxCount) * 100)
  const mysticPct = total > 0 ? (mysticCount / total) * 100 : 50
  
  return (
    <div className="echo-flask-new">
      <svg viewBox="0 0 100 200" className="echo-flask-svg">
        <defs>
          <clipPath id="flaskClip">
            <path d="M43 12C43 25 35 29 39 43C43 57 27 65 25 82C23 100 39 107 33 123C27 140 14 147 18 166C22 185 42 190 61 184C80 178 86 163 78 146C70 129 57 121 64 105C71 89 87 80 78 62C70 47 57 43 59 29L59 12Z" />
          </clipPath>
          <linearGradient id="mysticGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1a1a2e" />
            <stop offset="100%" stopColor="#0a0a15" />
          </linearGradient>
          <linearGradient id="calmGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2d5a3d" />
            <stop offset="100%" stopColor="#1a3a25" />
          </linearGradient>
        </defs>
        
        {/* Фон колбы */}
        <path d="M43 12C43 25 35 29 39 43C43 57 27 65 25 82C23 100 39 107 33 123C27 140 14 147 18 166C22 185 42 190 61 184C80 178 86 163 78 146C70 129 57 121 64 105C71 89 87 80 78 62C70 47 57 43 59 29L59 12Z"
          fill="rgba(15,8,25,.85)" stroke="#8257BE" strokeWidth="3" />
        
        {/* Вода */}
        <g clipPath="url(#flaskClip)">
          {/* Чёрная вода (мистика) */}
          <rect x="0" y={200 - (pct * 1.8)} width="100" height={pct * 1.8} fill="url(#mysticGrad)"
            style={{ transition: 'all 0.8s cubic-bezier(.16,1,.3,1)' }} />
          
          {/* Зелёная вода (спокойствие) - смешивается сверху */}
          <rect x="0" y={200 - (pct * 1.8)} width={mysticPct} height={pct * 1.8} fill="url(#calmGrad)"
            style={{ transition: 'all 0.8s cubic-bezier(.16,1,.3,1)' }} />
          
          {/* Анимация волн */}
          <path d={`M0 ${200 - pct * 1.8} Q25 ${195 - pct * 1.8} 50 ${200 - pct * 1.8} T100 ${200 - pct * 1.8}`}
            fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2"
            className="echo-wave" />
        </g>
        
        {/* Блеск */}
        <path d="M45 15C45 25 38 28 41 40" stroke="rgba(255,255,255,0.4)" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
      
      {/* Пузырьки */}
      {pct > 10 && [0, 1, 2].map((i) => (
        <span key={i} className="echo-bubble" style={{ 
          left: `${20 + i * 25}%`, 
          animationDelay: `${i * 0.8}s`,
          bottom: `${pct * 0.5}%`
        }} />
      ))}
      
      <div className="echo-flask-count">{total} / {maxCount}</div>
    </div>
  )
}

export default function EchosferaModal({ onClose }) {
  const tc = useTerraCore()
  const [cat, setCat] = useState('mystic')
  const [searching, setSearching] = useState(false)
  const [found, setFound] = useState(null)
  const [activeVisit, setActiveVisit] = useState(null)
  const [noteText, setNoteText] = useState('')
  const [rating, setRating] = useState(0)
  const [photos, setPhotos] = useState([])
  const [recording, setRecording] = useState(false)
  const [voiceBlob, setVoiceBlob] = useState(null)
  const [voiceDuration, setVoiceDuration] = useState(0)
  const [uploading, setUploading] = useState(false)
  
  const mapRef = useRef(null)
  const mapObj = useRef(null)
  const markerRef = useRef(null)
  const timerRef = useRef(null)
  const catRef = useRef(cat)
  const voiceRecorder = useRef(null)
  
  catRef.current = cat

  // Инициализация карты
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

  // Закрытие по Escape
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { 
      document.removeEventListener('keydown', onKey); 
      document.body.style.overflow = prev; 
      clearTimeout(timerRef.current) 
    }
  }, [onClose])

  // Поиск точки
  const search = () => {
    if (searching) return
    setSearching(true); setFound(null)
    sfxArcade.lever()
    
    timerRef.current = setTimeout(() => {
      const point = tc.getRandomEchoPoint(catRef.current)
      if (!point) {
        setSearching(false)
        sfx('tap')
        alert('Все точки этой категории уже посещены!')
        return
      }
      setFound(point); setSearching(false)
      sfxArcade.coin()
      
      const m = mapObj.current
      if (m && point) {
        if (markerRef.current) m.removeLayer(markerRef.current)
        const hex = ECHO_CATS[point.category].hi
        const icon = L.divIcon({
          className: '',
          html: `<div style="width:20px;height:20px;border-radius:50%;background:${hex};border:3px solid #FFF6DC;box-shadow:0 0 16px ${hex}"></div>`,
          iconSize: [20, 20], iconAnchor: [10, 10],
        })
        markerRef.current = L.marker([point.lat, point.lng], { icon }).addTo(m)
          .bindPopup(`<b>${point.name}</b>`)
        m.flyTo([point.lat, point.lng], 16, { duration: 1.4 })
        setTimeout(() => markerRef.current?.openPopup(), 1500)
      }
    }, 3000)
  }

  // Начать путь
  const startPath = () => {
    if (!found) return
    const visit = tc.startEchoVisit(found)
    setActiveVisit(visit)
    setFound(null)
    sfx('open')
    
    // Открываем Яндекс.Карты
    const url = `https://yandex.ru/maps/?rtext=${found.lat},${found.lng}&rtt=auto`
    window.open(url, '_blank')
  }

  // Завершить посещение
  const completeVisit = async () => {
    if (!activeVisit || rating === 0) {
      alert('Поставь оценку месту!')
      return
    }
    
    setUploading(true)
    
    try {
      // Загружаем фото
      const mediaItems = []
      const { data: { user } } = await supabase.auth.getUser()
      
      for (const photo of photos) {
        const { blob } = await compressPhoto(photo, 1280, 220 * 1024)
        const { url } = await uploadMedia(blob, user.id, 'echo-photos')
        mediaItems.push({ type: 'photo', url })
      }
      
      // Загружаем голос
      if (voiceBlob) {
        const { url } = await uploadMedia(voiceBlob, user.id, 'echo-voice')
        mediaItems.push({ type: 'voice', url })
      }
      
      // Сохраняем посещение
      tc.completeEchoVisit(rating, noteText)
      if (mediaItems.length > 0) {
        tc.addEchoMedia(activeVisit.id, mediaItems)
      }
      
      // Сброс
      setActiveVisit(null)
      setNoteText('')
      setRating(0)
      setPhotos([])
      setVoiceBlob(null)
      setVoiceDuration(0)
      setUploading(false)
      
      sfxArcade.coin()
      alert('Посещение сохранено!')
    } catch (e) {
      console.error('Error saving visit:', e)
      setUploading(false)
      alert('Ошибка сохранения: ' + e.message)
    }
  }

  // Загрузка фото
  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files)
    if (photos.length + files.length > 2) {
      alert('Максимум 2 фото!')
      return
    }
    setPhotos([...photos, ...files])
  }

  // Запись голоса
  const startRecording = async () => {
    try {
      const recorder = await startVoiceCapture({
        onLevel: (pct) => {},
        onTick: (sec) => setVoiceDuration(sec),
      })
      voiceRecorder.current = recorder
      setRecording(true)
      sfx('open')
    } catch (e) {
      alert('Нет доступа к микрофону')
    }
  }

  const stopRecording = async () => {
    if (!voiceRecorder.current) return
    const result = await voiceRecorder.current.stop()
    if (result) {
      setVoiceBlob(result.blob)
      setVoiceDuration(result.seconds)
    }
    setRecording(false)
    sfx('close')
  }

  const c = ECHO_CATS[cat]
  const Icon = CAT_ICON[cat]

  return (
    <Portal>
      <div className="echo-overlay">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgb(6 4 12 / .9)', backdropFilter: 'blur(6px)' }} />
        
        <motion.div className="echo-win" initial={{ opacity: 0, scale: .95, y: 22 }} animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: .96 }} transition={{ type: 'spring', stiffness: 240, damping: 26 }}
          style={{ borderColor: `color-mix(in oklab, ${c.hex} 55%, transparent)` }}>
          
          {/* Шапка */}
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

          {/* Категории */}
          <div className="echo-tags">
            {Object.values(ECHO_CATS).map((k) => {
              const CatIcon = CAT_ICON[k.id]
              const on = cat === k.id
              return (
                <button key={k.id} className={`echo-tag${on ? ' on' : ''}`}
                  onClick={() => { setCat(k.id); sfx('tap') }}
                  style={on ? { background: `color-mix(in oklab, ${k.hex} 30%, transparent)`, borderColor: k.hi } : undefined}>
                  <CatIcon size={14} style={{ color: on ? '#fff' : k.hi }} /> {k.label}
                </button>
              )
            })}
          </div>

          {/* Основной контент */}
          <div className="echo-main">
            {/* Карта */}
            <div className="echo-map-wrap">
              <div ref={mapRef} className="echo-map" />
              <Particles cat={cat} />
              
              {searching && (
                <div className="echo-search">
                  <div>
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }}
                      className="mx-auto mb-4 grid size-16 place-items-center rounded-full border-2"
                      style={{ borderColor: c.hi, borderTopColor: 'transparent' }}>
                      <Icon size={22} style={{ color: c.hi }} />
                    </motion.div>
                    <div className="font-display text-[.95rem] font-extrabold">Сканируем город…</div>
                    <div className="mt-1 font-mono text-[.68rem] text-faint">ищем точку в спектре «{c.label}»</div>
                  </div>
                </div>
              )}
            </div>

            {/* Сайдбар */}
            <aside className="echo-side">
              {/* Колба */}
              <FlaskAnimation 
                mysticCount={tc.echoCollected.mystic}
                calmCount={tc.echoCollected.calm}
                lastCategory={tc.echoLastCategory}
              />

              {/* Кнопка поиска */}
              {!activeVisit && !found && (
                <button onClick={search} disabled={searching}
                  className="btn btn-primary w-full !py-3 disabled:opacity-50">
                  <Icon size={16} /> {searching ? 'ПОИСК…' : 'НАЙТИ ТОЧКУ'}
                </button>
              )}

              {/* Найденная точка */}
              {found && !activeVisit && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border p-3" style={{ borderColor: `color-mix(in oklab, ${c.hi} 55%, transparent)`, background: `color-mix(in oklab, ${c.hex} 12%, transparent)` }}>
                  <div className="font-display text-[.86rem] font-extrabold">{found.name}</div>
                  <button onClick={startPath} className="btn btn-primary mt-3 w-full !py-2 !text-[.72rem]">
                    <ExternalLink size={13} /> НАЧАТЬ ПУТЬ
                  </button>
                </motion.div>
              )}

              {/* Активное посещение */}
              {activeVisit && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border p-3 space-y-3" style={{ borderColor: `color-mix(in oklab, ${c.hi} 55%, transparent)`, background: `color-mix(in oklab, ${c.hex} 12%, transparent)` }}>
                  <div className="font-display text-[.86rem] font-extrabold">{activeVisit.pointName}</div>
                  
                  {/* Оценка */}
                  <div>
                    <div className="font-mono text-[.68rem] text-faint mb-1">
                      {activeVisit.category === 'mystic' ? 'Уровень страха (1-10):' : 'Уровень комфорта (1-10):'}
                    </div>
                    <div className="flex gap-1 flex-wrap">
                      {[1,2,3,4,5,6,7,8,9,10].map((n) => (
                        <button key={n} onClick={() => setRating(n)}
                          className={`w-8 h-8 rounded-md border text-xs font-bold transition ${
                            rating >= n 
                              ? 'border-brass bg-brass/20 text-brass-hi' 
                              : 'border-line bg-raised text-muted hover:border-brass/50'
                          }`}>
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Заметка */}
                  <div>
                    <div className="font-mono text-[.68rem] text-faint mb-1">Заметка:</div>
                    <textarea value={noteText} onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Как прошло? Что почувствовал?"
                      className="w-full rounded-md border border-line bg-raised p-2 text-sm text-text outline-none focus:border-brass/50 resize-none"
                      rows={3} />
                  </div>

                  {/* Фото */}
                  <div>
                    <div className="font-mono text-[.68rem] text-faint mb-1">Фото (макс 2):</div>
                    <div className="flex gap-2">
                      {photos.map((p, i) => (
                        <div key={i} className="relative w-16 h-16 rounded-md overflow-hidden border border-line">
                          <img src={URL.createObjectURL(p)} alt="" className="w-full h-full object-cover" />
                          <button onClick={() => setPhotos(photos.filter((_, idx) => idx !== i))}
                            className="absolute top-0 right-0 bg-crimson/80 text-white p-0.5 rounded-bl-md">
                            <Trash2 size={10} />
                          </button>
                        </div>
                      ))}
                      {photos.length < 2 && (
                        <label className="w-16 h-16 rounded-md border border-dashed border-line bg-raised flex items-center justify-center cursor-pointer hover:border-brass/50">
                          <Camera size={16} className="text-faint" />
                          <input type="file" accept="image/*" multiple onChange={handlePhotoUpload} className="hidden" />
                        </label>
                      )}
                    </div>
                  </div>

                  {/* Голос */}
                  <div>
                    <div className="font-mono text-[.68rem] text-faint mb-1">Голосовая заметка:</div>
                    {recording ? (
                      <button onClick={stopRecording} className="btn btn-crimson w-full !py-2 !text-[.72rem]">
                        <Mic size={13} /> ОСТАНОВИТЬ ({Math.floor(voiceDuration / 60)}:{String(voiceDuration % 60).padStart(2, '0')})
                      </button>
                    ) : voiceBlob ? (
                      <div className="flex items-center gap-2">
                        <audio src={URL.createObjectURL(voiceBlob)} controls className="flex-1 h-8" />
                        <button onClick={() => { setVoiceBlob(null); setVoiceDuration(0) }}
                          className="grid size-8 place-items-center rounded-md border border-line bg-raised text-faint hover:border-crimson hover:text-crimson-hi">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ) : (
                      <button onClick={startRecording} className="btn btn-ghost w-full !py-2 !text-[.72rem]">
                        <Mic size={13} /> ЗАПИСАТЬ
                      </button>
                    )}
                  </div>

                  {/* Кнопка сохранения */}
                  <button onClick={completeVisit} disabled={uploading || rating === 0}
                    className="btn btn-primary w-full !py-3 disabled:opacity-50">
                    {uploading ? 'СОХРАНЕНИЕ…' : 'ЗАВЕРШИТЬ ПОСЕЩЕНИЕ'}
                  </button>
                </motion.div>
              )}

              {/* Лог посещений */}
              {tc.echoVisits.length > 0 && (
                <div className="rounded-xl border border-line bg-panel p-3">
                  <div className="font-mono text-[.66rem] tracking-wider text-faint uppercase mb-2">Последние посещения</div>
                  <div className="space-y-2 max-h-[200px] overflow-y-auto">
                    {tc.echoVisits.slice(0, 5).map((v) => {
                      const vCat = ECHO_CATS[v.category]
                      return (
                        <div key={v.id} className="rounded-md border border-line-soft bg-ink/40 p-2">
                          <div className="flex items-center gap-2">
                            <span className="font-display text-[.76rem] font-bold" style={{ color: vCat.hi }}>{v.pointName}</span>
                            {v.rating && <span className="ml-auto font-mono text-[.64rem] text-brass-hi">{v.rating}/10</span>}
                          </div>
                          {v.noteText && <div className="mt-1 text-[.68rem] text-muted line-clamp-2">{v.noteText}</div>}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </motion.div>
      </div>
    </Portal>
  )
}