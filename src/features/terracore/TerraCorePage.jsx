import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import {
  Map, MessagesSquare, Dices, Mic, LogOut, ChevronDown, Globe, Check,
  Search, X, RotateCcw, Bus, MapPin, Trash2, Sparkles, ArrowUp,
} from 'lucide-react'
import {
  TC_DISTRICTS, TC_TRANSPORT, TC_STOPS, TC_COMFORT, TC_QUESTIONS,
} from '@/data/terracore'
import { useTerraCore, districtProgress, cityPercent, ppPercent } from '@/store/useTerraCore'
import { db } from '@/lib/supabase'
import { idbPut, idbGet, idbDel } from '@/lib/idb'
import { sfx } from '@/lib/utils'
import { sfxArcade } from '@/lib/arcadeAudio'
import PanoramaModal from './PanoramaModal'
import EchosferaModal from './EchosferaModal'
import './terracore.css'
import { createLoop, capDPR, isMobile } from '@/lib/perf'
import Portal from '@/components/Portal'
import { asset } from '@/lib/asset'
function Leaves() {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')
    const mobile = isMobile()
    const colors = ['#C1913F', '#3E8F6B', '#B03A4C', '#C8628A', '#8257BE']
    let w = 0, h = 0
    const N = mobile ? 8 : 20
    const L = Array.from({ length: N }, () => ({
      x: Math.random(), y: Math.random(), s: 5 + Math.random() * 5,
      vy: .5 + Math.random(), vx: (Math.random() - .5) * .6,
      a: Math.random() * 6.28, sp: (Math.random() - .5) * .05,
      c: colors[Math.floor(Math.random() * colors.length)],
    }))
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
    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      for (const p of L) {
        p.y += p.vy / Math.max(1, h)
        p.x += (Math.sin(p.y * 9) * .6 + p.vx) / Math.max(1, w)
        p.a += p.sp
        if (p.y > 1.05) { p.y = -0.05; p.x = Math.random() }
        ctx.save(); ctx.translate(p.x * w, p.y * h); ctx.rotate(p.a)
        ctx.fillStyle = p.c; ctx.globalAlpha = .75
        ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s / 2, 0, 0, Math.PI * 2); ctx.fill()
        ctx.restore()
      }
    }
    const ctl = createLoop(draw, { fps: mobile ? 24 : 45, element: c })
    return () => { ctl.destroy(); ro.disconnect() }
  }, [])
  return <canvas ref={ref} className="tc-leaves" />
}

function Flask({ percent, size = '', tone = '', label, value, children }) {
  return (
    <div className="tc-flask-card">
      <div className="tc-flask-stage">
        <span className="tc-flask-support l" /><span className="tc-flask-support r" />
        <div className={`tc-flask ${size}`}>
          <div className={`tc-flask-liquid ${tone}`} style={{ height: `${percent}%` }}>
            {percent > 12 && [0, 1, 2].map((i) => (
              <span key={i} className="tc-flask-bub" style={{ left: `${18 + i * 22}%`, animationDelay: `${i * 1.1}s` }} />
            ))}
          </div>
          <span className="tc-flask-shine" />
        </div>
        {children}
      </div>
      <div className="tc-flask-pct">{value ?? `${Math.round(percent)}%`}</div>
      {label && <div className="tc-flask-label">{label}</div>}
    </div>
  )
}

function CharImg({ happy }) {
  const [src, setSrc] = useState(happy ? asset('/colbi2.webp') : asset('/colbi1.webp'))
  useEffect(() => setSrc(happy ? asset('/colbi2.webp') : asset('/colbi1.webp')), [happy])
  const fb = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="20" fill="#1F1729"/><circle cx="64" cy="52" r="30" fill="${happy ? '#C1913F' : '#4A4252'}"/><circle cx="53" cy="47" r="4" fill="#0A0710"/><circle cx="75" cy="47" r="4" fill="#0A0710"/><path d="${happy ? 'M50 62q14 12 28 0' : 'M50 66q14 -10 28 0'}" stroke="#0A0710" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="40" y="90" width="48" height="22" rx="8" fill="${happy ? '#8257BE' : '#2C2238'}"/></svg>`
  )
  return <img className="tc-char" src={src} alt="Хранитель Терракора" onError={() => setSrc(fb)} />
}

/* ——— РАЙОНЫ ——— */
function DistrictsTab({ onPano }) {
  const tc = useTerraCore()
  const [openId, setOpenId] = useState(null)
  const district = useMemo(() => TC_DISTRICTS.find((d) => d.id === openId) || null, [openId])
  const dp = district ? districtProgress(tc.places, district) : null

  useEffect(() => {
    if (!district) return
    const onKey = (e) => e.key === 'Escape' && setOpenId(null)
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [district])

  return (
    <div>
      <img className="tc-banner" src={asset('/gorod.webp')} alt="Карта районов"
        onError={(e) => { e.currentTarget.style.display = 'none' }} />
      <div className="tc-dist-grid">
        {TC_DISTRICTS.map((d) => {
          const p = districtProgress(tc.places, d)
          return (
            <div className="tc-dist" key={d.id}>
              <Flask percent={p.percent} size="sm" value={`${p.percent}%`} />
              <div className="tc-dist-body">
                <div className="tc-dist-head">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h4>{d.name}</h4>
                    <div className="font-mono text-[.62rem] text-faint">{p.clicked.length}/{p.total} мест</div>
                  </div>
                  <button className="btn btn-ghost !px-2.5 !py-1.5 !text-[.66rem]"
                    onClick={() => { setOpenId(d.id); sfx('open') }}>
                    Описание <ChevronDown size={12} />
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Карточки больше не растягиваются: описание района открывается плашкой поверх экрана */}
      <Portal>
        <AnimatePresence>
          {district && (
            <motion.div className="tc-dist-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="absolute inset-0 bg-ink/92" onClick={() => { setOpenId(null); sfx('close') }} />
              <motion.div className="tc-dist-modal"
                initial={{ opacity: 0, y: 26, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 18, scale: .98 }}
                transition={{ type: 'spring', stiffness: 250, damping: 27 }}>
                <div className="tc-dist-modal-head">
                  <MapPin size={16} className="text-brass-hi" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="font-display text-[.95rem] font-extrabold">{district.name}</div>
                    <div className="font-mono text-[.62rem] text-faint">{dp.clicked.length}/{dp.total} мест отмечено</div>
                  </div>
                  <button onClick={() => { setOpenId(null); sfx('close') }} aria-label="Закрыть"
                    className="grid size-8 shrink-0 place-items-center rounded-md border border-line bg-raised text-muted hover:border-crimson hover:text-text">
                    <X size={15} />
                  </button>
                </div>
                <div className="tc-dist-modal-body">
                  <div className="mb-3 flex items-center gap-2">
                    <div className="tc-dist-bar"><span style={{ width: `${dp.percent}%` }} /></div>
                    <span className="font-mono text-[.66rem] text-brass-hi">{dp.percent}%</span>
                  </div>
                  <p className="tc-vibe" style={{ padding: 0 }}>{district.vibe}</p>
                  <div className="tc-spots" style={{ padding: 0, marginTop: 14 }}>
                    {district.spots.map((s, i) => {
                      const done = dp.clicked.includes(i)
                      return (
                        <div className={`tc-spot${done ? ' done' : ''}`} key={s}>
                          <button className="tc-spot-main" onClick={() => { tc.togglePlace(district.id, i); sfx(done ? 'tap' : 'open') }}>
                            <span className="tc-spot-check">{done ? '✓' : '+'}</span>{s}
                          </button>
                          <button className="tc-spot-pano" title="360° панорама"
                            onClick={() => onPano(asset(`/pano-${district.id}-${i + 1}.webp`), `${district.name} — ${s}`)}>
                            <Globe size={14} />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>
    </div>
  )
}

/* ——— ПРАВДА ИЛИ ПРАВДА ——— */
function TruthTab() {
  const tc = useTerraCore()
  const [q, setQ] = useState('')
  const [mode, setMode] = useState('all')
  const list = useMemo(() => {
    const qq = q.trim().toLowerCase()
    return TC_QUESTIONS.map((text, i) => ({ text, i }))
      .filter((x) => {
        if (mode === 'done' && !tc.pp.includes(x.i)) return false
        if (mode === 'todo' && tc.pp.includes(x.i)) return false
        if (qq && !x.text.toLowerCase().includes(qq)) return false
        return true
      })
  }, [q, mode, tc.pp])

  return (
    <div>
      <img className="tc-banner" src={asset('/pp.webp')} alt="Правда или правда" onError={(e) => { e.currentTarget.style.display = 'none' }} />
      <div className="surface mb-4 flex flex-wrap items-center gap-3 rounded-lg p-3">
        <div className="flex min-w-[180px] flex-1 items-center gap-2 rounded-md border border-line bg-ink/50 px-3">
          <Search size={15} className="shrink-0 text-faint" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск по 200 вопросам…"
            className="w-full bg-transparent py-2.5 text-[.85rem] outline-none placeholder:text-faint" />
          {q && <button onClick={() => setQ('')} className="text-faint hover:text-text"><X size={14} /></button>}
        </div>
        {[['all', 'Все'], ['todo', 'Не отвечены'], ['done', 'Отвечены']].map(([k, l]) => (
          <button key={k} onClick={() => { setMode(k); sfx('tap') }}
            className={`rounded-md border px-3 py-2 font-display text-[.7rem] font-bold transition ${mode === k ? 'border-brass/60 bg-brass/14 text-brass-hi' : 'border-line bg-raised text-muted hover:text-text'}`}>
            {l}
          </button>
        ))}
        <button className="btn btn-ghost !px-3 !py-2 !text-[.7rem]" onClick={() => { tc.resetPP(); toast('Отметки вопросов сброшены') }}>
          <RotateCcw size={13} /> Сброс
        </button>
      </div>
      <div className="mb-3 font-mono text-[.66rem] uppercase tracking-wider text-faint">
        {list.length} вопросов · отвечено {tc.pp.length}/{TC_QUESTIONS.length}
      </div>
      <div className="tc-pp-grid">
        {list.map(({ text, i }) => {
          const done = tc.pp.includes(i)
          return (
            <button key={i} className={`tc-pp${done ? ' done' : ''}`} onClick={() => { tc.togglePP(i); sfx(done ? 'tap' : 'open') }}>
              <span className="tc-pp-num">#{i + 1}</span>
              {text}
              <Check size={15} className="tc-pp-check" />
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ——— РУЛЕТКА ——— */
function Wheel({ items, discId, rotation, spinning }) {
  const step = 360 / Math.max(1, items.length)
  const bg = `conic-gradient(${items.map((_, i) => `${i % 2 ? '#6C3FA3' : '#93273A'} ${i * step}deg ${(i + 1) * step}deg`).join(',')})`
  return (
    <div className="tc-wheel-stage">
      <div className="tc-wheel-pointer" />
      <div className="tc-wheel-disc" id={discId} style={{ background: bg, transform: `rotate(${rotation}deg)` }}>
        <div className="tc-wheel-lab">
          {items.map((it, i) => {
            const short = it.replace(/Троллейбус №|Автобус №|Маршрутка №| остановки| остановок/g, '')
            const ang = i * step + step / 2
            return (
              <span key={i} style={{
                transform: `rotate(${ang}deg) translate(0, -96px) rotate(90deg)`,
                fontSize: items.length > 12 ? '.56rem' : '.68rem',
              }}>{short}</span>
            )
          })}
        </div>
      </div>
      <div className="tc-wheel-hub" />
      {spinning && <div className="absolute inset-0 grid place-items-center"><span className="font-mono text-[.7rem] text-brass-hi">крутится…</span></div>}
    </div>
  )
}

function RouletteTab() {
  const tc = useTerraCore()
  const [stage, setStage] = useState('start')
  const [district, setDistrict] = useState(null)
  const [rot1, setRot1] = useState(0)
  const [rot2, setRot2] = useState(0)
  const [spin1, setSpin1] = useState(false)
  const [spin2, setSpin2] = useState(false)
  const [win1, setWin1] = useState(null)
  const [win2, setWin2] = useState(null)
  const timers = useRef([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))

  const routes = district ? TC_TRANSPORT[district] : []

  const spinOne = () => {
    if (spin1 || !routes.length) return
    setSpin1(true); sfxArcade.lever()
    const idx = Math.floor(Math.random() * routes.length)
    const step = 360 / routes.length
    setRot1((r) => r + 360 * 5 + (360 - (idx * step + step / 2)) - (r % 360))
    const t = setInterval(() => sfxArcade.reelTick(), 120)
    later(() => { clearInterval(t); sfxArcade.reelStop(); setWin1(routes[idx]); setSpin1(false) }, 5400)
  }
  const spinTwo = () => {
    if (spin2 || !win1) return
    setSpin2(true); sfxArcade.lever()
    const idx = Math.floor(Math.random() * TC_STOPS.length)
    const step = 360 / TC_STOPS.length
    setRot2((r) => r + 360 * 5 + (360 - (idx * step + step / 2)) - (r % 360))
    const t = setInterval(() => sfxArcade.reelTick(), 120)
    later(() => { clearInterval(t); sfxArcade.reelStop(); setWin2(TC_STOPS[idx]); setSpin2(false); later(() => setStage('done'), 900) }, 5400)
  }

  if (stage === 'start') {
    return (
      <div className="text-center">
        <img className="tc-banner" src={asset('/transport.webp')} alt="Рандомайзер" onError={(e) => { e.currentTarget.style.display = 'none' }} />
        <p className="mx-auto mb-5 max-w-lg text-[.88rem] leading-relaxed text-muted">
          Город сам выбирает маршрут. Крути два барабана, садись на выпавший транспорт,
          выходи через выпавшее число остановок — и возвращайся домой пешком, без навигатора.
        </p>
        <button className="arc-lever mx-auto max-w-[320px]" onClick={() => { setStage('pick'); sfx('open') }}>
          НАЧАТЬ КВЕСТ
        </button>
      </div>
    )
  }
  if (stage === 'pick') {
    return (
      <div>
        <h4 className="mb-4 font-display text-[1rem] font-extrabold text-brass-hi">В каком районе ты сейчас?</h4>
        <div className="tc-dist-pick">
          {Object.keys(TC_TRANSPORT).map((d) => (
            <button key={d} className="btn btn-ghost !justify-start !py-3 !text-[.76rem]"
              onClick={() => { setDistrict(d); setWin1(null); setWin2(null); setStage('spin'); sfx('tap') }}>
              <MapPin size={14} className="text-plum-hi" /> {d}
            </button>
          ))}
        </div>
      </div>
    )
  }
  if (stage === 'spin') {
    return (
      <div>
        <div className="mb-4 flex items-center gap-2">
          <MapPin size={16} className="text-brass-hi" />
          <span className="font-display text-[.95rem] font-extrabold">{district}</span>
          <button className="btn btn-ghost ml-auto !px-3 !py-1.5 !text-[.68rem]" onClick={() => setStage('pick')}>Сменить район</button>
        </div>
        <div className="tc-wheels">
          <div className="tc-wheel-box">
            <div className="flex items-center justify-center gap-2 font-display text-[.8rem] font-extrabold text-plum-hi"><Bus size={15} /> Маршрут</div>
            <Wheel items={routes} discId="w1" rotation={rot1} spinning={spin1} />
            <button className="arc-lever" onClick={spinOne} disabled={spin1}>
              {win1 ? `ВЫПАЛО: ${win1}` : spin1 ? 'КРУТИТСЯ…' : 'КРУТИТЬ МАРШРУТ'}
            </button>
          </div>
          <div className="tc-wheel-box">
            <div className="flex items-center justify-center gap-2 font-display text-[.8rem] font-extrabold text-rose-hi"><MapPin size={15} /> Остановки</div>
            <Wheel items={TC_STOPS} discId="w2" rotation={rot2} spinning={spin2} />
            <button className="arc-lever" onClick={spinTwo} disabled={!win1 || spin2}>
              {win2 ? `ВЫПАЛО: ${win2}` : !win1 ? 'СНАЧАЛА МАРШРУТ' : spin2 ? 'КРУТИТСЯ…' : 'КРУТИТЬ ОСТАНОВКИ'}
            </button>
          </div>
        </div>
      </div>
    )
  }
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      className="surface mx-auto max-w-[560px] rounded-xl p-6 text-center">
      <div className="mx-auto grid size-14 place-items-center rounded-xl border border-brass/50 bg-brass/12 text-brass-hi"><Sparkles size={24} /></div>
      <h4 className="mt-4 font-display text-lg font-extrabold text-brass-hi">КВЕСТ АКТИВИРОВАН</h4>
      <p className="mt-3 text-[.9rem] leading-relaxed text-muted">
        Садись на <b className="text-text">{win1}</b> и выходи через <b className="text-text">{win2}</b>.
        Навигаторы запрещены. Возвращение домой — только пешком по следам интуиции.
      </p>
      <button className="arc-lever mt-5" onClick={() => {
        tc.incQuest(); sfxArcade.win(); toast.success('Квест завершён', { description: '+25% в колбу квестов.' })
        setStage('start'); setDistrict(null); setWin1(null); setWin2(null)
      }}>
        ЗАВЕРШИТЬ КВЕСТ · +25%
      </button>
    </motion.div>
  )
}

/* ——— ПАМЯТКИ ——— */
function VoiceTab() {
  const tc = useTerraCore()
  const [rec, setRec] = useState(false)
  const [openRec, setOpenRec] = useState(false)
  const [sec, setSec] = useState(0)
  const [urls, setUrls] = useState({})
  const [busy, setBusy] = useState(false)
  const mr = useRef(null), stream = useRef(null), chunks = useRef([]), tick = useRef(null), cancel = useRef(false)
  const comfort = TC_COMFORT.find((c) => c.lvl === tc.comfort) || TC_COMFORT[4]

  useEffect(() => {
    let live = true
    ;(async () => {
      const map = {}
      for (const m of tc.memos) {
        const b = await idbGet('memo-' + m.id)
        if (b) map[m.id] = URL.createObjectURL(b)
      }
      if (live) setUrls((old) => { Object.values(old).forEach(URL.revokeObjectURL); return map })
    })()
    return () => { live = false }
  }, [tc.memos.length])

  useEffect(() => () => {
    clearInterval(tick.current)
    try { mr.current?.state === 'recording' && mr.current.stop() } catch { /* noop */ }
    stream.current?.getTracks().forEach((t) => t.stop())
  }, [])

  const stop = (isCancel) => {
    cancel.current = isCancel
    clearInterval(tick.current)
    try { if (mr.current && mr.current.state !== 'inactive') mr.current.stop(); else cleanup() } catch { cleanup() }
  }
  const cleanup = () => {
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null; mr.current = null
    setRec(false); setSec(0)
  }

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia) { toast.error('Микрофон недоступен — нужен HTTPS или localhost'); return }
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      let mime = ''
      if (window.MediaRecorder?.isTypeSupported) {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) mime = 'audio/webm;codecs=opus'
        else if (MediaRecorder.isTypeSupported('audio/webm')) mime = 'audio/webm'
        else if (MediaRecorder.isTypeSupported('audio/mp4')) mime = 'audio/mp4'
      }
      chunks.current = []; cancel.current = false
      mr.current = mime ? new MediaRecorder(stream.current, { mimeType: mime, audioBitsPerSecond: 32000 }) : new MediaRecorder(stream.current)
      const finalMime = (mr.current.mimeType || 'audio/webm').split(';')[0]
      mr.current.ondataavailable = (e) => { if (e.data?.size) chunks.current.push(e.data) }
      mr.current.onstop = async () => {
        const seconds = sec
        const wasCancel = cancel.current
        const blob = new Blob(chunks.current, { type: finalMime })
        cleanup()
        if (wasCancel || blob.size < 400) { if (!wasCancel) toast('Запись слишком короткая'); return }
        setBusy(true)
        const id = Date.now()
        const d = new Date()
        const months = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря']
        const date = `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}, ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
        await idbPut('memo-' + id, blob)
        const memo = { id, date, lvl: tc.comfort, sec: Math.max(1, seconds), cloud: false }
        tc.addMemo(memo)
        setUrls((u) => ({ ...u, [id]: URL.createObjectURL(blob) }))
        setOpenRec(false); setBusy(false)
        sfxArcade.coin()
        toast.success('Памятка сохранена', { description: `${comfort.label} · ${memo.sec} сек` })
        const client = db()
        if (client && blob.size < 900000) {
          try {
            const b64 = await new Promise((res) => { const r = new FileReader(); r.onloadend = () => res(r.result); r.readAsDataURL(blob) })
            await client.from('terracore_voice_memos').insert([{ id, created_at: date, comfort_lvl: memo.lvl, audio_base64: b64 }])
          } catch { /* локальная копия уже сохранена */ }
        }
      }
      mr.current.start(200)
      setRec(true); setSec(0)
      tick.current = setInterval(() => setSec((s) => { if (s >= 179) stop(false); return s + 1 }), 1000)
      sfx('open')
    } catch (e) {
      cleanup()
      toast.error('Нет доступа к микрофону', { description: e?.message || '' })
    }
  }

  const del = async (id) => {
    tc.removeMemo(id); await idbDel('memo-' + id)
    setUrls((u) => { if (u[id]) URL.revokeObjectURL(u[id]); const n = { ...u }; delete n[id]; return n })
    const client = db()
    if (client) { try { await client.from('terracore_voice_memos').delete().eq('id', id) } catch { /* noop */ } }
    sfx('close'); toast('Памятка удалена')
  }

  const [prevSrc, setPrevSrc] = useState(comfort.image)
  useEffect(() => setPrevSrc(comfort.image), [comfort.image])
  const prevFb = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 260"><rect width="640" height="260" fill="#140E1E"/><circle cx="320" cy="120" r="72" fill="${comfort.hex}" opacity=".55"/><text x="320" y="220" text-anchor="middle" fill="#A296B0" font-family="monospace" font-size="22">${comfort.label}</text></svg>`
  )

  return (
    <div>
      {!openRec ? (
        <button className="arc-lever mx-auto mb-5 block max-w-[320px]" onClick={() => { setOpenRec(true); sfx('open') }}>
          <span className="inline-flex items-center gap-2"><Mic size={16} /> СДЕЛАТЬ ПАМЯТКУ</span>
        </button>
      ) : (
        <div className="surface mb-5 rounded-xl p-4">
          <div className="tc-memo-preview">
            <img src={prevSrc} alt={comfort.label} onError={() => setPrevSrc(prevFb)} />
            <span className="tc-memo-badge chip" style={{ borderColor: comfort.hex, color: '#fff', background: `color-mix(in oklab, ${comfort.hex} 40%, transparent)` }}>
              {comfort.label}
            </span>
          </div>
          <div className="mb-2 font-mono text-[.68rem] uppercase tracking-wider text-faint">Как прошёл вечер?</div>
          <div className="tc-comfort-row">
            {TC_COMFORT.map((c) => (
              <button key={c.lvl} className={`tc-comfort${tc.comfort === c.lvl ? ' on' : ''}`}
                style={tc.comfort === c.lvl ? { background: c.hex } : undefined}
                onClick={() => { tc.setComfort(c.lvl); sfx('tap') }}>
                {c.lvl}. {c.label}
              </button>
            ))}
          </div>
          <div className="tc-mic-wrap">
            <div className={`tc-mic${rec ? ' rec' : ''}`} onClick={() => (rec ? stop(false) : start())} role="button" tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter') rec ? stop(false) : start() }}>
              <div className="tc-mic-rays">
                <svg viewBox="0 0 100 100"><path d="M50 2l6 20 18-12-8 20 22-2-18 12 18 12-22-2 8 20-18-12-6 20-6-20-18 12 8-20-22 2 18-12-18-12 22 2-8-20 18 12z" /></svg>
              </div>
              <div className="tc-mic-bars">
                {[...Array(8)].map((_, i) => (
                  <i key={i} style={{
                    height: 22 + (i % 3) * 10,
                    transform: `translate(-50%,-100%) rotate(${i * 45}deg) translateY(-42px)`,
                    animationDelay: `${i * .1}s`,
                  }} />
                ))}
              </div>
              <div className="tc-mic-core">
                <Mic size={26} color={rec ? '#fff' : '#1A1206'} />
              </div>
            </div>
            <div className="text-center">
              <div className="tc-timer">{String(Math.floor(sec / 60)).padStart(2, '0')}:{String(sec % 60).padStart(2, '0')}</div>
              <div className="mt-1 font-mono text-[.64rem] text-faint">{rec ? 'идёт запись · нажми чтобы отправить' : 'нажми на микрофон'}</div>
              <div className="mt-3 flex gap-2">
                {rec && <button className="btn btn-ghost !py-2 !text-[.72rem]" onClick={() => stop(true)}><X size={13} /> Отмена</button>}
                {!rec && <button className="btn btn-ghost !py-2 !text-[.72rem]" onClick={() => { setOpenRec(false); sfx('close') }}>Закрыть</button>}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="mb-3 flex items-center gap-2 font-display text-[.86rem] font-extrabold">
        <Mic size={15} className="text-brass-hi" /> Сохранённые памятки · {tc.memos.length}
      </div>
      {busy && <div className="mb-3 font-mono text-[.7rem] text-brass-hi">сохраняем запись…</div>}
      {tc.memos.length === 0 ? (
        <div className="surface rounded-xl p-8 text-center text-[.85rem] text-muted">
          Пока пусто. Запиши первую памятку прогулки — она останется на этом устройстве.
        </div>
      ) : (
        <div className="grid gap-2.5">
          {tc.memos.map((m) => {
            const c = TC_COMFORT.find((x) => x.lvl === m.lvl) || TC_COMFORT[4]
            return (
              <div className="tc-memo-card" key={m.id} style={{ borderColor: `color-mix(in oklab, ${c.hex} 45%, transparent)` }}>
                <img src={c.image} alt="" className="size-11 shrink-0 rounded-lg border border-line object-cover"
                  onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />
                <div className="min-w-0" style={{ flex: '0 0 auto', maxWidth: 150 }}>
                  <div className="truncate font-display text-[.76rem] font-bold" style={{ color: c.hex }}>{c.label}</div>
                  <div className="font-mono text-[.62rem] text-faint">{m.date}</div>
                </div>
                {urls[m.id]
                  ? <audio src={urls[m.id]} controls preload="metadata" />
                  : <div className="flex-1 font-mono text-[.68rem] text-faint">аудио недоступно на этом устройстве</div>}
                <button onClick={() => del(m.id)} className="grid size-8 shrink-0 place-items-center rounded-md border border-line bg-raised text-faint hover:border-crimson hover:text-crimson-hi" title="Удалить">
                  <Trash2 size={14} />
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/* ——— ГЛАВНАЯ СТРАНИЦА СЕЙФА ——— */
export default function TerraCorePage() {
  const tc = useTerraCore()
  const navigate = useNavigate()
  const [tab, setTab] = useState('map')
  const [pano, setPano] = useState(null)
  const [echo, setEcho] = useState(false)
  const [showTop, setShowTop] = useState(false)
  const underRef = useRef(null)

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const city = cityPercent(tc.places)
  const pp = ppPercent(tc.pp)
  const quest = Math.min(100, tc.quests * 25)
  const happy = city + pp + quest > 0

  const TABS = [
    { id: 'map', label: 'КАРТА РАЙОНОВ', icon: Map },
    { id: 'pp', label: 'ПРАВДА ИЛИ ПРАВДА', icon: MessagesSquare },
    { id: 'roulette', label: 'РУЛЕТКА КВЕСТОВ', icon: Dices },
    { id: 'voice', label: 'ПАМЯТКИ', icon: Mic },
  ]

  return (
    <div className="tc-root">
      <section className="tc-hero">
        <Leaves />
        <div className="tc-hero-bar">
          <span className="chip border-ok/50 text-ok">сейф: активен</span>
          <button className="btn btn-ghost !py-2 !text-[.72rem]" onClick={() => { navigate('/'); sfx('close') }}>
            <LogOut size={13} /> Выйти
          </button>
        </div>
        <h1 className="tc-hero-title">TERRACORE</h1>
        <p className="tc-hero-sub">Исследование городских районов и лаборатория воспоминаний</p>
        <button className="tc-arrow" onClick={() => underRef.current?.scrollIntoView({ behavior: 'smooth' })} title="Спуститься к районам">
          <i /><i /><b />
        </button>
      </section>

      <div className="mx-auto max-w-[1180px] px-4 pb-24 sm:px-6">
        <div ref={underRef} className="tc-under scroll-mt-24">
          <div className="tc-flask-row">
            <button className="echo-fab" onClick={() => { setEcho(true); sfx('chime') }} title="Открыть Эхосферу">
              <span className="echo-stage">
                <span className="echo-ring g" /><span className="echo-ring p" /><span className="echo-ring b" />
                <span className="echo-sphere g" /><span className="echo-sphere p" /><span className="echo-sphere b" />
                <span className="echo-map-ico">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#8257BE" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="1 6 1 22 8 18 15 22 23 18 23 2 15 6 8 2 1 6" />
                    <line x1="8" y1="2" x2="8" y2="18" /><line x1="15" y1="6" x2="15" y2="22" />
                    <circle cx="11.5" cy="10.5" r="2.5" fill="#C8628A" stroke="#FFF6DC" strokeWidth="1" />
                  </svg>
                </span>
              </span>
              <span className="echo-label">ЭХОСФЕРА</span>
            </button>

            <CharImg happy={happy} />
            <Flask percent={city} size="big" label="ГОРОД" />
            <Flask percent={pp} size="big" tone="green" label="ПРАВДА" value={`${pp.toFixed(1)}%`} />
            <Flask percent={quest} size="big" tone="gold" label="КВЕСТЫ">
              <span className="tc-quest-btns">
                <button onClick={() => { tc.incQuest(); sfxArcade.coin() }} title="+25%">+</button>
                <button onClick={() => { tc.decQuest(); sfx('tap') }} title="−25%">−</button>
              </span>
            </Flask>
          </div>

          <div className="tc-tabs">
            {TABS.map((t) => (
              <button key={t.id} className={`tc-tab${tab === t.id ? ' on' : ''}`} onClick={() => { setTab(t.id); sfx('tap') }}>
                <t.icon size={15} /> <span className="hidden sm:inline">{t.label}</span>
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: .26 }}>
              {tab === 'map' && <DistrictsTab onPano={(src, title) => { setPano({ src, title }); sfxArcade.lever() }} />}
              {tab === 'pp' && <TruthTab />}
              {tab === 'roulette' && <RouletteTab />}
              {tab === 'voice' && <VoiceTab />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <button className={`tc-top-btn${showTop ? ' on' : ''}`} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} title="Наверх">
        <ArrowUp size={17} className="mx-auto" />
      </button>

      <AnimatePresence>
        {pano && <PanoramaModal src={pano.src} title={pano.title} onClose={() => { setPano(null); sfx('close') }} />}
        {echo && <EchosferaModal onClose={() => { setEcho(false); sfx('close') }} />}
      </AnimatePresence>
    </div>
  )
}