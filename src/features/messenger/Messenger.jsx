import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient, useInfiniteQuery } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import {
  Search, X, Send, Smile, Reply, Copy, Pencil, Trash2, ChevronLeft, ChevronDown,
  Users, Megaphone, Rss, MessageSquare, Paperclip, Mic, Check, CheckCheck,
  Sparkles, HelpCircle, ChefHat, Map as MapIcon, Loader2, AlertTriangle, EyeOff, Bot,
} from 'lucide-react'
import Portal from '@/components/Portal'
import { Button } from '@/components/ui'
import { useAuth } from '@/store/useAuth'
import { useMessenger } from '@/store/useMessenger'
import { STICKERS, STICKER_BY_ID, QUICK_PROMPTS } from '@/data/messenger'
import { askBobnit } from '@/lib/bobnit'
import { compressPhoto, uploadMedia, startVoiceCapture, fmtDur, fmtBytes, BARS } from '@/lib/media'
import * as api from '@/lib/socialApi'
import { cn, sfx } from '@/lib/utils'
import './messenger.css'

const LazySocial = {
  Users: lazyNamed(() => import('./SocialTabs'), 'UsersPanel'),
  Channels: lazyNamed(() => import('./SocialTabs'), 'ChannelsPanel'),
  Feed: lazyNamed(() => import('./SocialTabs'), 'FeedPanel'),
}
function lazyNamed(loader, name) {
  return React.lazy(() => loader().then((m) => ({ default: m[name] })))
}
import React, { Suspense } from 'react'

const QP = { spark: Sparkles, help: HelpCircle, chef: ChefHat, map: MapIcon }
const TABS = [['chats', 'Чаты', MessageSquare], ['users', 'Люди', Users], ['channels', 'Каналы', Megaphone], ['feed', 'Лента', Rss]]
const EMPTY = []

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
function md(t, find) {
  let h = esc(t)
  h = h.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  h = h.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
  h = h.replace(/^- (.+)$/gm, '• $1').replace(/\n/g, '<br/>')
  const q = String(find || '').trim()
  if (q) h = h.replace(new RegExp('(' + escRe(q) + ')', 'gi'), '<mark>$1</mark>')
  return h
}
const hhmm = (ts) => new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
const dayKey = (ts) => new Date(ts).toDateString()
const dayLabel = (ts) => {
  const d = new Date(ts), n = new Date()
  if (d.toDateString() === n.toDateString()) return 'Сегодня'
  if (d.toDateString() === new Date(n - 864e5).toDateString()) return 'Вчера'
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })
}

const Avatar = memo(function Avatar({ src, name = '?', size = 42, online, radius = 12 }) {
  const letter = (String(name).trim()[0] || '?').toUpperCase()
  return (
    <span className="msgr-av" style={{ width: size, height: size, borderRadius: radius, fontSize: size * 0.36 }}>
      {src ? <img src={src} alt="" loading="lazy" decoding="async" /> : letter}
      {online && <span className="dot" />}
    </span>
  )
})

const BOBNIT_AVATAR = `${import.meta.env.BASE_URL}bobnit-msgr.webp`

/* Только Бобнит: прозрачный webp вылезает за плашку — эффект 3D */
const BobnitAvatar = memo(function BobnitAvatar({ size = 42 }) {
  const [failed, setFailed] = useState(false)
  return (
    <span className="msgr-bobnit-av" style={{ width: size, height: size }}>
      <span className="msgr-bobnit-plate" />
      <span className="msgr-bobnit-glow" />
      {failed ? (
        <span className="msgr-bobnit-fb"><Bot size={Math.round(size * 0.44)} /></span>
      ) : (
        <img
          src={BOBNIT_AVATAR}
          alt="Бобнит"
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  )
})

/* ─────────── голосовое сообщение ─────────── */
const VoiceBubble = memo(function VoiceBubble({ url, peaks, duration }) {
  const [playing, setPlaying] = useState(false)
  const [pos, setPos] = useState(0)
  const ref = useRef(null)
  const bars = useMemo(() => (Array.isArray(peaks) && peaks.length ? peaks : Array.from({ length: BARS }, () => 16)), [peaks])

  useEffect(() => () => { ref.current?.pause(); ref.current = null }, [])

  const toggle = useCallback(() => {
    if (!ref.current) {
      const a = new Audio(url)
      ref.current = a
      a.ontimeupdate = () => setPos(a.duration ? a.currentTime / a.duration : 0)
      a.onended = () => { setPlaying(false); setPos(0) }
      a.onerror = () => { setPlaying(false); toast.error('Аудио не загрузилось') }
    }
    const a = ref.current
    if (a.paused) { a.play().then(() => setPlaying(true)).catch(() => toast.error('Браузер заблокировал звук')) }
    else { a.pause(); setPlaying(false) }
  }, [url])

  const seek = useCallback((e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
    if (!ref.current) toggle()
    const a = ref.current
    if (a && Number.isFinite(a.duration)) { a.currentTime = a.duration * ratio; setPos(ratio) }
  }, [toggle])

  return (
    <div className="msgr-voice">
      <button className="msgr-vplay" onClick={toggle} aria-label={playing ? 'Пауза' : 'Играть'}>
        {playing ? <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg>
          : <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="7,4 20,12 7,20" /></svg>}
      </button>
      <div className="min-w-0 flex-1">
        <div className="msgr-wave" onClick={seek} role="slider" aria-label="Перемотка" aria-valuenow={Math.round(pos * 100)} tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'ArrowRight' && ref.current) ref.current.currentTime += 2; if (e.key === 'ArrowLeft' && ref.current) ref.current.currentTime -= 2 }}>
          {bars.map((p, i) => (
            <i key={i} className={cn(p >= 72 && 'hi', i / bars.length <= pos && 'played')} style={{ height: `${Math.max(4, (p / 100) * 28)}px` }} />
          ))}
        </div>
        <div className="msgr-vtime">{fmtDur(pos * duration)} / {fmtDur(duration)}</div>
      </div>
    </div>
  )
})

/* ─────────── строка сообщения ─────────── */
const Row = memo(function Row({ m, mine, author, showAuthor, find, fresh, onMenu, onLightbox, onMediaLoad }) {
  const st = m.kind === 'sticker' ? STICKER_BY_ID[m.sticker || m.meta?.sticker] : null
  const bare = (m.kind === 'voice' || m.kind === 'image' || st) && !m.body
  const html = useMemo(() => (m.body ? md(m.body, find) : ''), [m.body, find])
  return (
    <div className={cn('msgr-row', mine ? 'me' : 'them', fresh && 'fresh')}>
      <div className={cn('msgr-bub', bare && 'bare')}>
        {showAuthor && !bare && <div className="msgr-author">{author}</div>}
        {m.meta?.reply && <div className="msgr-quote">↩ {m.meta.reply}</div>}
        {st && <img className="msgr-sticker" src={st.src} alt={st.name} title={st.name} loading="lazy" decoding="async" />}
        {m.kind === 'sticker' && !st && <div className="msgr-sticker-gone">Стикер из старого пака</div>}
        {m.kind === 'image' && m.media_url && (
                   <img className="msgr-photo" src={m.media_url} alt="" loading="lazy" decoding="async"
            onLoad={onMediaLoad}
            onClick={() => onLightbox(m.media_url)} />
        )}
        {m.kind === 'voice' && m.media_url && <VoiceBubble url={m.media_url} peaks={m.meta?.peaks} duration={m.meta?.duration || 0} />}
        {html && <div dangerouslySetInnerHTML={{ __html: html }} />}
        <div className="msgr-meta">
          {m.edited_at && <span>ред.</span>}
          <span>{hhmm(m.created_at || m.at)}</span>
          {mine && (m.read ? <CheckCheck size={11} /> : <Check size={11} />)}
        </div>
        <button className="msgr-dots" aria-label="Действия" onClick={(e) => { e.stopPropagation(); onMenu(m, e) }}>⋯</button>
      </div>
    </div>
  )
})

/* ─────────── контекстное меню ─────────── */
function ContextMenu({ x, y, items, onClose }) {
  const ref = useRef(null)
  const [pos, setPos] = useState({ left: x, top: y })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    setPos({
      left: Math.max(10, Math.min(x, window.innerWidth - r.width - 12)),
      top: Math.max(10, Math.min(y, window.innerHeight - r.height - 12)),
    })
  }, [x, y])
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <Portal>
      <div className="msgr-menu-layer" onPointerDown={onClose} onContextMenu={(e) => { e.preventDefault(); onClose() }}>
        <div ref={ref} className="msgr-menu" style={pos} onPointerDown={(e) => e.stopPropagation()}>
          {items.map((it, i) => it.sep
            ? <div key={i} className="sep" />
            : <button key={i} className={it.danger ? 'danger' : ''} onClick={() => { onClose(); it.run() }}>
                {it.icon}{it.label}
              </button>)}
        </div>
      </div>
    </Portal>
  )
}

/* ─────────── композер ─────────── */
const Composer = memo(function Composer({ chatId, isBot, onSend, onPhoto, replyTo, editing, onCancel }) {
  const [text, setText] = useState('')
  const [stickers, setStickers] = useState(false)
  const [rec, setRec] = useState(null)
  const [sec, setSec] = useState(0)
  const [levels, setLevels] = useState(() => Array.from({ length: BARS }, () => 10))
  const [busy, setBusy] = useState(false)
  const ta = useRef(null)
  const cap = useRef(null)
  const file = useRef(null)

  useEffect(() => { if (editing) { setText(editing.body || ''); ta.current?.focus() } }, [editing])
  useEffect(() => { setText(''); setStickers(false) }, [chatId])
  useEffect(() => () => { cap.current?.cancel() }, [])

  const replyLabel = useMemo(() => {
    if (!replyTo) return ''
    if (replyTo.kind === 'sticker') return STICKER_BY_ID[replyTo.meta?.sticker || replyTo.sticker]?.name || 'Стикер'
    if (replyTo.kind === 'image') return 'Фото'
    if (replyTo.kind === 'voice') return 'Голосовое'
    return replyTo.body || ''
  }, [replyTo])

  const submit = useCallback(() => {
    const v = text.trim()
    if (!v && !editing) return
    onSend(v)
    setText('')
    if (ta.current) ta.current.style.height = 'auto'
  }, [text, editing, onSend])

  const pickPhoto = useCallback(async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setBusy(true)
    try {
      const c = await compressPhoto(f)
      toast(`Сжато ${fmtBytes(c.before)} → ${fmtBytes(c.after)}`)
      await onPhoto(c)
    } catch (err) { toast.error(err.message) }
    finally { setBusy(false) }
  }, [onPhoto])

  const startRec = useCallback(async () => {
    try {
      setLevels(Array.from({ length: BARS }, () => 10))
      setSec(0)
      cap.current = await startVoiceCapture({
        onLevel: (p) => setLevels((old) => [...old.slice(1), p]),
        onTick: (s) => { setSec(s); if (s >= 120) finishRec(false) },
      })
      setRec(true)
      sfx('open')
    } catch (e) { toast.error(e.message) }
  }, [])

  const finishRec = useCallback(async (cancel) => {
    const c = cap.current
    cap.current = null
    setRec(false)
    if (!c) return
    const out = cancel ? await c.cancel() : await c.stop()
    if (!cancel && out) { setBusy(true); await onSend('', out); setBusy(false) }
    if (cancel) toast('Запись отменена')
  }, [onSend])

  return (
    <>
      <AnimatePresence initial={false}>
        {(replyTo || editing) && (
          <motion.div className="msgr-ctx" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: .16 }}>
            {editing ? <Pencil size={13} className="text-brass-hi" /> : <Reply size={13} className="text-brass-hi" />}
            <span>{editing ? `Правка: ${editing.body}` : `Ответ: ${replyLabel}`}</span>
            <button className="msgr-ico" onClick={onCancel}><X size={13} /></button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {stickers && (
          <motion.div className="msgr-stickers" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: .18 }}>
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[.6rem] uppercase tracking-wider text-brass-hi">Стикерпак «Бобнит»</span>
              <button className="msgr-ico" onClick={() => setStickers(false)}><X size={13} /></button>
            </div>
            <div className="msgr-sticker-grid">
              {STICKERS.map((s) => (
                <button key={s.id} className="msgr-sticker-btn" title={s.name}
                  onClick={() => { onSend('', null, s.id); setStickers(false) }}>
                  <img src={s.src} alt={s.name} loading="lazy" decoding="async" /><span>{s.name}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {rec ? (
        <div className="msgr-rec">
          <span className="msgr-rec-dot" />
          <span className="font-mono text-[.76rem] text-brass-hi">{fmtDur(sec)}</span>
          <div className="msgr-rec-wave">
            {levels.map((p, i) => <i key={i} className={p >= 72 ? 'loud' : ''} style={{ height: `${Math.max(4, (p / 100) * 32)}px` }} />)}
          </div>
          <button className="msgr-ico danger" onClick={() => finishRec(true)} aria-label="Отменить"><X size={15} /></button>
          <button className="msgr-send" onClick={() => finishRec(false)} aria-label="Отправить"><Send size={16} /></button>
        </div>
      ) : (
        <div className="msgr-comp">
          <input ref={file} type="file" accept="image/*" hidden onChange={pickPhoto} />
          {!isBot && (
            <button className="msgr-ico" style={{ width: 42, height: 42 }} disabled={busy}
              onClick={() => file.current?.click()} aria-label="Фото">
              {busy ? <Loader2 size={17} className="animate-spin" /> : <Paperclip size={17} />}
            </button>
          )}
          <button className={cn('msgr-ico', stickers && 'on')} style={{ width: 42, height: 42 }}
            onClick={() => setStickers((v) => !v)} aria-label="Стикеры"><Smile size={17} /></button>
          <textarea
            ref={ta} rows={1} className="msgr-input" value={text}
            placeholder={editing ? 'Измени сообщение…' : 'Напиши сообщение…'}
            onChange={(e) => { setText(e.target.value); e.target.style.height = 'auto'; e.target.style.height = Math.min(130, e.target.scrollHeight) + 'px' }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() } }}
          />
          {!isBot && text.trim() === '' && (
            <button className="msgr-ico" style={{ width: 42, height: 42 }} onClick={startRec} aria-label="Голосовое"><Mic size={17} /></button>
          )}
          <button className="msgr-send" disabled={!text.trim() && !editing} onClick={submit} aria-label="Отправить"><Send size={17} /></button>
        </div>
      )}
    </>
  )
})

/* ─────────── чат с Бобнитом (только API) ─────────── */
function BobnitThread({ onMenu, find }) {
  const bobnit = useMessenger((s) => s.bobnit)
  const busy = useMessenger((s) => s.bobnitBusy)
  const error = useMessenger((s) => s.bobnitError)
  const me = useAuth((s) => s.profile)
  const box = useRef(null)
  const openedAt = useRef(Date.now())

  useEffect(() => { const el = box.current; if (el) el.scrollTop = el.scrollHeight }, [bobnit.length, busy])

  const send = useCallback(async (text, _voice, sticker) => {
    const st = useMessenger.getState()
    if (st.bobnitBusy) return
    const payload = sticker ? `[USER_STICKER:${sticker}]` : text
    st.pushBobnit(sticker ? '' : text, 'me', sticker || null)
    st.setBobnitError(''); st.setBobnitBusy(true)
    sfx('tap')
    const persona = me ? `ник ${me.nickname}, титул «${me.title}»` : ''
    const res = await askBobnit(payload, useMessenger.getState().bobnit.slice(0, -1), persona)
    const cur = useMessenger.getState()
    cur.setBobnitBusy(false)
    if (!res.ok) { cur.setBobnitError(res.error); return }
    if (res.clean) cur.pushBobnit(res.clean, 'them')
    if (res.sticker && STICKER_BY_ID[res.sticker]) cur.pushBobnit('', 'them', res.sticker)
    sfx('chime')
  }, [me])

  const rows = useMemo(() => {
    const out = []; let prev = null
    for (const m of bobnit) {
      if (m.sticker && !STICKER_BY_ID[m.sticker]) continue
      const k = dayKey(m.at)
      if (k !== prev) { out.push({ sep: true, key: 'd' + k, label: dayLabel(m.at) }); prev = k }
      out.push({ sep: false, key: m.id, m })
    }
    return out
  }, [bobnit])

  return (
    <>
      <div className="msgr-thread" ref={box}>
        {!bobnit.length && (
                 <div className="msgr-empty">
            <div className="mx-auto mb-5 w-fit"><BobnitAvatar size={78} /></div>
            Бобнит на связи. Спроси про сайт, рецепты, аркаду или Терракор —<br />он отвечает через живую модель, без заготовок.
          </div>
        )}
        {rows.map((r) => r.sep
          ? <div key={r.key} className="msgr-day">{r.label}</div>
          : <Row key={r.key} m={{ ...r.m, created_at: r.m.at, kind: r.m.sticker ? 'sticker' : 'text', body: r.m.text, meta: { sticker: r.m.sticker } }}
              mine={r.m.from === 'me'} author="Бобнит" showAuthor={r.m.from !== 'me'} find={find}
              fresh={r.m.at > openedAt.current} onMenu={onMenu} onLightbox={() => {}} />)}
        {busy && <div className="msgr-row them"><div className="msgr-bub"><span className="msgr-typing"><i /><i /><i /></span></div></div>}
        {error && (
          <div className="msgr-row them">
            <div className="msgr-bub" style={{ borderColor: 'var(--color-crimson)' }}>
              <div className="flex items-start gap-2 text-[.8rem] text-crimson-hi">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                <span>Бобнит не ответил: {error}.<br />Заготовка не подставляется — попробуй ещё раз.</span>
              </div>
              <Button variant="ghost" className="mt-2 !py-1.5 !text-[.7rem]"
                onClick={() => { const last = [...useMessenger.getState().bobnit].reverse().find((m) => m.from === 'me'); useMessenger.getState().dropLastBobnit(); if (last) send(last.text, null, last.sticker) }}>
                Повторить запрос
              </Button>
            </div>
          </div>
        )}
      </div>
      <div className="msgr-quick">
        {QUICK_PROMPTS.map((p) => {
          const I = QP[p.icon] || Sparkles
          return <button key={p.id} className="msgr-chip" onClick={() => send(p.label)}><I size={12} />{p.label}</button>
        })}
      </div>
      <Composer chatId="bobnit" isBot onSend={send} replyTo={null} editing={null} onCancel={() => {}} />
    </>
  )
}

/* ─────────── реальный чат ─────────── */
function RealThread({ chat, uid, onMenu, find, onLightbox }) {
  const qc = useQueryClient()
  const replyTo = useMessenger((s) => s.replyTo)
  const editing = useMessenger((s) => s.editing)
  const box = useRef(null)
  const openedAt = useRef(Date.now())
  const stick = useRef(true)
  const prevScroll = useRef({ h: 0, firstId: '', lastId: '' })

  const q = useInfiniteQuery({
    queryKey: ['msgs', chat.id],
    queryFn: ({ pageParam }) => api.listMessages(chat.id, pageParam),
    initialPageParam: null,
    getNextPageParam: (last) => last.nextCursor,
    staleTime: 15000,
  })

  // Страницы идут от новых к старым, внутри страницы — от старых к новым.
  // Разворачиваем каждую и склеиваем: сверху старое, снизу свежее.
  const ordered = useMemo(
    () => (q.data?.pages || []).flatMap((p) => [...p.rows].reverse()).reverse(),
    [q.data]
  )

  useEffect(() => {
    openedAt.current = Date.now()
    stick.current = true
    prevScroll.current = { h: 0, firstId: '', lastId: '' }
  }, [chat.id])
  useEffect(() => {
    const el = box.current
    if (!el) return
    const firstId = ordered[0]?.id || ''
    const lastId = ordered[ordered.length - 1]?.id || ''
    const p = prevScroll.current
    // Подгрузили ранние — держим место чтения, а не прыгаем вниз
    const prepended = p.firstId && firstId !== p.firstId && lastId === p.lastId
    if (prepended) el.scrollTop = el.scrollHeight - p.h
    else if (stick.current) el.scrollTop = el.scrollHeight
    prevScroll.current = { h: el.scrollHeight, firstId, lastId }
  }, [ordered.length])

  const pinToBottom = useCallback(() => {
    const el = box.current
    if (el && stick.current) el.scrollTop = el.scrollHeight
  }, [])
  useEffect(() => { api.markRead(chat.id, uid).then(() => qc.invalidateQueries({ queryKey: ['chats', uid] })) }, [chat.id, uid, ordered.length, qc])

  const send = useCallback(async (text, voice, sticker) => {
    const st = useMessenger.getState()
    if (st.editing) {
      await api.editMessage(st.editing.id, text)
      st.clearContext()
      qc.invalidateQueries({ queryKey: ['msgs', chat.id] })
      toast('Сообщение изменено')
      return
    }
    stick.current = true
    try {
      if (voice) {
        const { url } = await uploadMedia(voice.blob, uid, 'voice')
        await api.sendMessage({
          chat_id: chat.id, author_id: uid, kind: 'voice', media_url: url, body: '',
          meta: { peaks: voice.peaks, duration: voice.seconds },
        })
      } else if (sticker) {
        await api.sendMessage({ chat_id: chat.id, author_id: uid, kind: 'sticker', body: '', meta: { sticker } })
      } else {
        const quote = st.replyTo
          ? (st.replyTo.kind === 'sticker'
              ? (STICKER_BY_ID[st.replyTo.meta?.sticker]?.name || 'Стикер')
              : (st.replyTo.body || st.replyTo.kind || ''))
          : ''
        await api.sendMessage({
          chat_id: chat.id, author_id: uid, kind: 'text', body: text,
          meta: st.replyTo ? { reply: `${st.replyTo.authorName || ''}: ${String(quote).slice(0, 90)}` } : {},
        })
      }
      st.clearContext()
      qc.invalidateQueries({ queryKey: ['msgs', chat.id] })
      qc.invalidateQueries({ queryKey: ['chats', uid] })
      sfx('tap')
    } catch (e) { toast.error(e.message) }
  }, [chat.id, uid, qc])

  const sendPhoto = useCallback(async (c) => {
    try {
      const { url } = await uploadMedia(c.blob, uid, 'photos')
      await api.sendMessage({ chat_id: chat.id, author_id: uid, kind: 'image', media_url: url, body: '', meta: { w: c.width, h: c.height } })
      qc.invalidateQueries({ queryKey: ['msgs', chat.id] })
      qc.invalidateQueries({ queryKey: ['chats', uid] })
    } catch (e) { toast.error(e.message) }
  }, [chat.id, uid, qc])

  const rows = useMemo(() => {
    const out = []; let prev = null
    for (const m of ordered) {
      const k = dayKey(m.created_at)
      if (k !== prev) { out.push({ sep: true, key: 'd' + k, label: dayLabel(m.created_at) }); prev = k }
      out.push({ sep: false, key: m.id, m })
    }
    return out
  }, [ordered])

  return (
    <>
      <div className="msgr-thread" ref={box}
        onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 90 }}>
        {q.hasNextPage && (
          <button className="msgr-chip mx-auto mb-2" disabled={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>
            {q.isFetchingNextPage ? <Loader2 size={12} className="animate-spin" /> : <ChevronDown size={12} />} Ранние сообщения
          </button>
        )}
        {q.isLoading && <div className="msgr-empty"><Loader2 size={22} className="mx-auto animate-spin" /></div>}
        {!q.isLoading && !ordered.length && <div className="msgr-empty">Переписка пуста. Напиши первым.</div>}
        {rows.map((r) => r.sep
          ? <div key={r.key} className="msgr-day">{r.label}</div>
          : <Row key={r.key} m={r.m} mine={r.m.author_id === uid}
              author={chat.kind === 'dm' ? chat.title : (chat.members.find((x) => x.id === r.m.author_id)?.nickname || 'Участник')}
              showAuthor={chat.kind !== 'dm' && r.m.author_id !== uid} find={find}
              fresh={new Date(r.m.created_at).getTime() > openedAt.current}
              onMenu={onMenu} onLightbox={onLightbox} onMediaLoad={pinToBottom} />)}
      </div>
      <Composer chatId={chat.id} onSend={send} onPhoto={sendPhoto}
        replyTo={replyTo} editing={editing} onCancel={() => useMessenger.getState().clearContext()} />
    </>
  )
}

/* ─────────── панель ─────────── */
function Panel() {
  const uid = useAuth((s) => s.user?.id || '')
  const me = useAuth((s) => s.profile)
  const tab = useMessenger((s) => s.tab)
  const activeId = useMessenger((s) => s.activeId)
  const findOpen = useMessenger((s) => s.findOpen)
  const findQuery = useMessenger((s) => s.findQuery)
  const channelOpen = useMessenger((s) => s.channelOpen)
  const qc = useQueryClient()
  const [showSide, setShowSide] = useState(false)
  const [menu, setMenu] = useState(null)
  const [lightbox, setLightbox] = useState(null)
  const [q, setQ] = useState('')
  const deferredFind = useDeferredValue(findQuery)

  const chatsQ = useQuery({
    queryKey: ['chats', uid],
    queryFn: () => api.listChats(uid),
    enabled: Boolean(uid),
    staleTime: 8000,
  })
  const chats = chatsQ.data || EMPTY
  const chat = chats.find((c) => c.id === activeId) || null
  const isBot = activeId === 'bobnit'

  useEffect(() => {
    const total = chats.reduce((s, c) => s + c.unread, 0)
    useMessenger.getState().setUnreadTotal(total)
  }, [chats])

  useEffect(() => {
    const off = api.subscribeSocial(uid, {
      onMessage: (p) => {
        const row = p.new || p.old
        if (!row?.chat_id) return
        qc.invalidateQueries({ queryKey: ['msgs', row.chat_id] })
        qc.invalidateQueries({ queryKey: ['chats', uid] })
        if (p.eventType === 'INSERT' && row.author_id !== uid) sfx('chime')
      },
      onPost: () => { qc.invalidateQueries({ queryKey: ['feed'] }); qc.invalidateQueries({ queryKey: ['channelPosts'] }) },
    })
    return off
  }, [uid, qc])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') { if (menu) setMenu(null); else if (lightbox) setLightbox(null); else useMessenger.getState().closePanel() }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); useMessenger.getState().toggleFind() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menu, lightbox])

  const openMenu = useCallback((m, e) => {
    const mine = m.author_id === uid || m.from === 'me'
    const local = isBot
    const r = e.currentTarget.getBoundingClientRect()
    const items = []
    if (m.body) items.push({ icon: <Copy size={14} />, label: 'Копировать', run: () => { navigator.clipboard?.writeText(m.body); toast('Скопировано') } })
    if (!local) items.push({ icon: <Reply size={14} />, label: 'Ответить', run: () => useMessenger.getState().setReply({ ...m, authorName: mine ? me?.nickname : chat?.title }) })
    if (mine && m.body && !local) items.push({ icon: <Pencil size={14} />, label: 'Редактировать', run: () => useMessenger.getState().setEditing(m) })
    if (items.length) items.push({ sep: true })
    if (local) {
      items.push({ icon: <Trash2 size={14} />, label: 'Удалить у себя', danger: true, run: () => {
        useMessenger.setState({ bobnit: useMessenger.getState().bobnit.filter((x) => x.id !== m.id) })
      } })
    } else {
      items.push({ icon: <EyeOff size={14} />, label: 'Удалить у себя', danger: true, run: async () => {
        await api.deleteForMe(m.id, uid); qc.invalidateQueries({ queryKey: ['msgs', m.chat_id] }); toast('Скрыто у тебя')
      } })
      if (mine) items.push({ icon: <Trash2 size={14} />, label: 'Удалить у обоих', danger: true, run: async () => {
        await api.deleteForAll(m.id); qc.invalidateQueries({ queryKey: ['msgs', m.chat_id] }); qc.invalidateQueries({ queryKey: ['chats', uid] }); toast('Удалено у обоих')
      } })
    }
    setMenu({ x: r.left, y: e.clientY || r.bottom, items })
  }, [uid, isBot, chat, me, qc])

  const chatMenu = useCallback((c, e) => {
    e.preventDefault(); e.stopPropagation()
    setMenu({
      x: e.clientX, y: e.clientY,
      items: [
        { icon: <EyeOff size={14} />, label: 'Скрыть у себя', danger: true, run: async () => {
          await api.hideChat(c.id, uid); qc.invalidateQueries({ queryKey: ['chats', uid] })
          if (activeId === c.id) useMessenger.getState().setActive('bobnit')
          toast('Чат скрыт. Напиши снова — вернётся.')
        } },
        { icon: <Trash2 size={14} />, label: 'Удалить у обоих', danger: true, run: async () => {
          await api.destroyChat(c.id); qc.invalidateQueries({ queryKey: ['chats', uid] })
          if (activeId === c.id) useMessenger.getState().setActive('bobnit')
          toast('Чат удалён для всех')
        } },
      ],
    })
  }, [uid, activeId, qc])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return chats
    return chats.filter((c) => c.title.toLowerCase().includes(s) || (c.last?.body || '').toLowerCase().includes(s))
  }, [chats, q])

  const wide = tab !== 'chats' && !channelOpen

  return (
    <>
      <motion.div className="msgr-scrim" style={{ zIndex: 305 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: .16 }} onClick={() => useMessenger.getState().closePanel()} />
      <motion.div className={cn('msgr-shell', wide && 'wide')}
        initial={{ opacity: 0, y: 22, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 14, scale: .985 }}
        transition={{ type: 'spring', stiffness: 280, damping: 30 }}>

        {!wide && (
          <aside className={cn('msgr-side', showSide && 'show')}>
            <div className="msgr-me">
              <Avatar src={me?.avatar_url} name={me?.nickname} size={38} online />
              <div className="min-w-0 flex-1">
                <div className="msgr-nm">{me?.nickname || 'Гость'}</div>
                <div className="msgr-pv">{me?.title}</div>
              </div>
              <button className="msgr-ico lg:hidden" onClick={() => setShowSide(false)}><X size={15} /></button>
            </div>
            <div className="msgr-tabs">
              {TABS.map(([k, l, I]) => (
                <button key={k} className={cn('msgr-tab', tab === k && 'on')}
                  onClick={() => { useMessenger.getState().setTab(k); sfx('tap') }}>
                  <I size={15} />{l}
                </button>
              ))}
            </div>
            <div className="msgr-search">
              <Search size={14} className="text-faint" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск чатов…" />
              {q && <button onClick={() => setQ('')} className="text-faint hover:text-text"><X size={13} /></button>}
            </div>
            <div className="msgr-list">
                         <button className={cn('msgr-item is-bobnit', isBot && 'on')} onClick={() => { useMessenger.getState().setActive('bobnit'); setShowSide(false) }}>
                <BobnitAvatar size={42} />
                <span className="min-w-0 flex-1">
                  <span className="msgr-nm block">Бобнит</span>
                  <span className="msgr-pv block">AI-надзиратель · всегда на связи</span>
                </span>
              </button>
              {chatsQ.isLoading && <div className="msgr-empty !py-6"><Loader2 size={18} className="mx-auto animate-spin" /></div>}
              {filtered.map((c) => (
                <button key={c.id} className={cn('msgr-item', c.id === activeId && 'on')}
                  onClick={() => { useMessenger.getState().setActive(c.id); setShowSide(false) }}
                  onContextMenu={(e) => chatMenu(c, e)}>
                  <Avatar src={c.avatar} name={c.title} online={c.peer?.is_online} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="msgr-nm flex-1">{c.title}</span>
                      <span className="msgr-tm">{c.last ? hhmm(c.last.created_at) : ''}</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="msgr-pv flex-1">
                        {c.last ? (c.last.kind === 'image' ? '📷 Фото' : c.last.kind === 'voice' ? '🎤 Голосовое' : c.last.kind === 'sticker' ? 'Стикер' : c.last.body) : 'Нет сообщений'}
                      </span>
                      {c.unread > 0 && <span className="msgr-badge">{c.unread > 99 ? '99+' : c.unread}</span>}
                    </span>
                  </span>
                </button>
              ))}
              {!chatsQ.isLoading && !filtered.length && (
                <div className="msgr-empty !py-8">
                  Других чатов пока нет.<br />
                  <button className="msgr-chip mx-auto mt-3" onClick={() => useMessenger.getState().setTab('users')}>
                    <Users size={12} /> Найти людей
                  </button>
                </div>
              )}
            </div>
          </aside>
        )}

        <section className="msgr-main">
          <header className="msgr-head">
            {!wide && <button className="msgr-ico lg:hidden" onClick={() => setShowSide(true)}><ChevronLeft size={16} /></button>}
            {tab === 'chats' ? (
              <>
                <button className="msgr-head-id" onClick={() => !isBot && chat?.peer && useMessenger.getState().setProfile(chat.peer.id)}>
                                {isBot
                    ? <BobnitAvatar size={38} />
                    : <Avatar src={chat?.avatar} name={chat?.title} size={38} online={chat?.peer?.is_online} />}
                  <span className="min-w-0">
                    <span className="block truncate font-display text-[.88rem] font-extrabold text-text">{isBot ? 'Бобнит' : chat?.title || 'Диалог'}</span>
                    <span className={cn('block truncate font-mono text-[.6rem]', isBot || chat?.peer?.is_online ? 'text-ok' : 'text-faint')}>
                      {isBot ? 'AI · отвечает через модель' : chat?.peer?.is_online ? 'в сети' : chat?.kind === 'group' ? `${chat.members.length + 1} участника` : 'не в сети'}
                    </span>
                  </span>
                </button>
                <button className={cn('msgr-ico', findOpen && 'on')} onClick={() => useMessenger.getState().toggleFind()} aria-label="Поиск"><Search size={15} /></button>
                {!isBot && chat && (
                  <button className="msgr-ico danger" onClick={(e) => chatMenu(chat, e)} aria-label="Действия с чатом"><Trash2 size={15} /></button>
                )}
              </>
            ) : (
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <button 
                  className="msgr-ico" 
                  onClick={() => useMessenger.getState().setTab('chats')} 
                  aria-label="Назад"
                >
                  <ChevronLeft size={18} />
                </button>
                <div className="min-w-0">
                  <div className="font-display text-[.92rem] font-extrabold">
                    {tab === 'users' ? 'Люди Лэйкора' : tab === 'channels' ? 'Каналы' : 'Лента каналов'}
                  </div>
                  <div className="font-mono text-[.6rem] text-faint">
                    {tab === 'users' ? 'нажми «Написать» — создастся личный чат' : tab === 'channels' ? 'создавай свой или подписывайся' : 'свежие посты всех каналов'}
                  </div>
                </div>
              </div>
            )}
            <button className="msgr-ico" onClick={() => useMessenger.getState().closePanel()} aria-label="Закрыть"><X size={16} /></button>
          </header>

          {findOpen && tab === 'chats' && (
            <div className="msgr-find">
              <Search size={14} className="text-faint" />
              <input autoFocus value={findQuery} onChange={(e) => useMessenger.getState().setFindQuery(e.target.value)} placeholder="Найти в переписке…" />
              <button className="msgr-ico" onClick={() => useMessenger.getState().toggleFind()}><X size={13} /></button>
            </div>
          )}

          {tab === 'chats'
            ? (isBot
                ? <BobnitThread onMenu={openMenu} find={deferredFind} />
                : chat
                  ? <RealThread chat={chat} uid={uid} onMenu={openMenu} find={deferredFind} onLightbox={setLightbox} />
                  : <div className="msgr-empty">Чат недоступен — возможно, он был удалён.</div>)
            : (
              <Suspense fallback={<div className="msgr-empty"><Loader2 size={22} className="mx-auto animate-spin" /></div>}>
                {tab === 'users' && <LazySocial.Users uid={uid} />}
                {tab === 'channels' && <LazySocial.Channels uid={uid} />}
                {tab === 'feed' && <LazySocial.Feed uid={uid} channelId={channelOpen} onLightbox={setLightbox} />}
              </Suspense>
            )}
        </section>
      </motion.div>

      {menu && <ContextMenu {...menu} onClose={() => setMenu(null)} />}
      <AnimatePresence>
        {lightbox && (
          <motion.div className="msgr-lightbox" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setLightbox(null)}>
            <img src={lightbox} alt="" />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

export default function Messenger() {
  const open = useMessenger((s) => s.open)
  const status = useAuth((s) => s.status)
  return (
    <Portal>
      <AnimatePresence>{open && status === 'ready' && <Panel key="panel" />}</AnimatePresence>
    </Portal>
  )
}