import { memo, useCallback, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Search, X, Loader2, Send, Heart, MessageCircle, Plus, Trash2, Crown,
  Trophy, Flame, Wind, Beef, Coins, ChevronLeft, Image as ImageIcon, Check,
} from 'lucide-react'
import { Button } from '@/components/ui'
import { useMessenger } from '@/store/useMessenger'
import { useAuth } from '@/store/useAuth'
import { compressPhoto, uploadMedia, fmtBytes } from '@/lib/media'
import * as api from '@/lib/socialApi'
import { cn, sfx, relTime } from '@/lib/utils'

const Av = memo(function Av({ src, name = '?', size = 44, online }) {
  return (
    <span className="msgr-av" style={{ width: size, height: size, borderRadius: size * 0.3, fontSize: size * 0.36 }}>
      {src ? <img src={src} alt="" loading="lazy" /> : (String(name).trim()[0] || '?').toUpperCase()}
      {online && <span className="dot" />}
    </span>
  )
})

/* ═════════ ЛЮДИ ═════════ */
export function UsersPanel({ uid }) {
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState('')
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['users', q],
    queryFn: () => api.listUsers({ q, limit: 60 }),
    staleTime: 20000,
    placeholderData: (p) => p,
  })
  const rows = useMemo(() => (data?.rows || []).filter((u) => u.id !== uid), [data, uid])

  const write = useCallback(async (u) => {
    setBusy(u.id)
    try {
      const id = await api.openDm(u.id)
      await qc.invalidateQueries({ queryKey: ['chats', uid] })
      useMessenger.getState().setActive(id)
      sfx('open')
    } catch (e) { toast.error(e.message) }
    finally { setBusy('') }
  }, [qc, uid])

  return (
    <div className="msgr-scroll">
      <div className="msgr-search !mx-0 !mb-4">
        <Search size={15} className="text-faint" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск по никнейму…" />
        {q && <button onClick={() => setQ('')} className="text-faint hover:text-text"><X size={13} /></button>}
      </div>
      {isLoading && <div className="msgr-empty"><Loader2 size={22} className="mx-auto animate-spin" /></div>}
      {!isLoading && !rows.length && <div className="msgr-empty">Никого не нашлось. Ты пока единственный житель Лэйкора.</div>}
      <div className="msgr-grid">
        {rows.map((u) => (
          <div key={u.id} className="msgr-tile">
            <button className="flex w-full items-center gap-3 text-left" onClick={() => useMessenger.getState().setProfile(u.id)}>
              <Av src={u.avatar_url} name={u.nickname} online={u.is_online} />
              <span className="min-w-0 flex-1">
                <span className="msgr-nm block">{u.nickname}</span>
                <span className="block truncate font-mono text-[.62rem] text-brass">{u.title}</span>
                <span className="msgr-pv block">{u.is_online ? 'в сети' : relTime(new Date(u.last_seen).getTime())}</span>
              </span>
            </button>
            <Button className="mt-3 w-full !py-2 !text-[.74rem]" disabled={busy === u.id} onClick={() => write(u)}>
              {busy === u.id ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />} Написать
            </Button>
          </div>
        ))}
      </div>
      <ProfileDrawer uid={uid} />
    </div>
  )
}

/* ═════════ ПРОФИЛЬ ═════════ */
function ProfileDrawer({ uid }) {
  const target = useMessenger((s) => s.profileFor)
  const qc = useQueryClient()
  const { data: p, isLoading } = useQuery({
    queryKey: ['profile', target],
    queryFn: async () => {
      const { rows } = await api.listUsers({ q: '', limit: 200 })
      return rows.find((r) => r.id === target) || null
    },
    enabled: Boolean(target),
    staleTime: 30000,
  })
  if (!target) return null
  const close = () => useMessenger.getState().setProfile(null)
  const s = p?.stats || {}
  const write = async () => {
    const id = await api.openDm(target)
    await qc.invalidateQueries({ queryKey: ['chats', uid] })
    close(); useMessenger.getState().setActive(id)
  }
  const STAT = [
    ['Аскеза / познание', s.defs, Trophy], ['Кухня изучена', s.menuRead, Beef],
    ['Хранилище', s.vaultRead, Flame], ['Словарь', s.dictSeen, Trophy],
    ['Кликер', s.clicker, Beef], ['Царевна', s.flappy, Wind], ['МГБ', s.mgb, Beef], ['Фишки', s.chips, Coins],
  ]
  return (
    <div className="msgr-menu-layer" style={{ background: 'rgb(5 3 10 / .8)', backdropFilter: 'blur(5px)', display: 'grid', placeItems: 'center', padding: 18 }} onClick={close}>
      <div className="msgr-tile w-full max-w-[420px]" onClick={(e) => e.stopPropagation()}>
        {isLoading || !p ? <div className="msgr-empty"><Loader2 size={20} className="mx-auto animate-spin" /></div> : (
          <>
            <div className="flex flex-col items-center text-center">
              <Av src={p.avatar_url} name={p.nickname} size={84} online={p.is_online} />
              <h3 className="mt-3 font-display text-lg font-extrabold">{p.nickname}</h3>
              <div className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-brass/45 bg-brass/12 px-3 py-1 font-mono text-[.66rem] text-brass-hi">
                <Crown size={11} />{p.title}
              </div>
              {p.bio && <p className="mt-3 text-[.82rem] leading-relaxed text-muted">{p.bio}</p>}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {STAT.map(([label, val, I]) => (
                <div key={label} className="rounded-lg border border-line-soft bg-ink/50 p-2.5">
                  <I size={13} className="text-plum-hi" />
                  <div className="mt-1 font-display text-[.95rem] font-extrabold">{Number(val || 0).toLocaleString('ru-RU')}</div>
                  <div className="font-mono text-[.55rem] uppercase tracking-wider text-faint">{label}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <Button variant="ghost" className="flex-1 !py-2 !text-[.74rem]" onClick={close}>Закрыть</Button>
              {p.id !== uid && <Button className="flex-1 !py-2 !text-[.74rem]" onClick={write}><Send size={13} /> Написать</Button>}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/* ═════════ КАНАЛЫ ═════════ */
export function ChannelsPanel({ uid }) {
  const qc = useQueryClient()
  const [q, setQ] = useState('')
  const [creating, setCreating] = useState(false)
  const { data, isLoading } = useQuery({ queryKey: ['channels'], queryFn: () => api.listChannels(), staleTime: 15000 })
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (data || []).filter((c) => !s || c.name.toLowerCase().includes(s) || (c.about || '').toLowerCase().includes(s))
  }, [data, q])

  const toggle = useCallback(async (c) => {
    const on = !c.subs.includes(uid)
    await api.setSub(c.id, uid, on)
    qc.invalidateQueries({ queryKey: ['channels'] })
    toast(on ? 'Подписка оформлена' : 'Ты отписался')
    sfx('tap')
  }, [qc, uid])

  return (
    <div className="msgr-scroll">
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="msgr-search !mx-0 !mb-0 min-w-[190px] flex-1">
          <Search size={15} className="text-faint" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск канала…" />
        </div>
        <Button className="!py-2 !text-[.74rem]" onClick={() => setCreating(true)}><Plus size={14} /> Создать канал</Button>
      </div>
      {isLoading && <div className="msgr-empty"><Loader2 size={22} className="mx-auto animate-spin" /></div>}
      {!isLoading && !rows.length && <div className="msgr-empty">Каналов пока нет. Создай первый — он появится в общей ленте.</div>}
      <div className="msgr-grid">
        {rows.map((c) => {
          const owner = c.owner_id === uid
          const sub = c.subs.includes(uid)
          return (
            <div key={c.id} className="msgr-tile">
              <div className="flex items-center gap-3">
                <Av src={c.avatar_url} name={c.name} />
                <div className="min-w-0 flex-1">
                  <div className="msgr-nm">{c.name}</div>
                  <div className="msgr-pv">{c.subCount} подписчиков</div>
                </div>
                {owner && <span className="rounded-full border border-brass/45 bg-brass/12 px-2 py-0.5 font-mono text-[.55rem] text-brass-hi">АДМИН</span>}
              </div>
              {c.about && <p className="mt-2.5 line-clamp-3 text-[.78rem] leading-relaxed text-muted">{c.about}</p>}
              <div className="mt-3 flex gap-2">
                <Button variant="ghost" className="flex-1 !py-2 !text-[.72rem]"
                  onClick={() => useMessenger.getState().openChannel(c.id)}>Открыть</Button>
                {!owner && (
                  <Button variant={sub ? 'ghost' : 'brass'} className="flex-1 !py-2 !text-[.72rem]" onClick={() => toggle(c)}>
                    {sub ? <><Check size={12} /> Подписан</> : 'Подписаться'}
                  </Button>
                )}
              </div>
            </div>
          )
        })}
      </div>
      {creating && <CreateChannel uid={uid} onClose={() => setCreating(false)} />}
      <ProfileDrawer uid={uid} />
    </div>
  )
}

function CreateChannel({ uid, onClose }) {
  const qc = useQueryClient()
  const [name, setName] = useState('')
  const [about, setAbout] = useState('')
  const [showMembers, setShowMembers] = useState(true)
  const [avatar, setAvatar] = useState('')
  const [busy, setBusy] = useState(false)

  const pick = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    try {
      const c = await compressPhoto(f, 400, 90 * 1024)
      const { url } = await uploadMedia(c.blob, uid, 'avatars')
      setAvatar(url); toast(`Аватар сжат до ${fmtBytes(c.after)}`)
    } catch (err) { toast.error(err.message) }
  }

  const create = async () => {
    if (!name.trim()) return
    setBusy(true)
    try {
      const ch = await api.createChannel(uid, { name: name.trim(), about: about.trim(), avatar_url: avatar, show_members: showMembers })
      await qc.invalidateQueries({ queryKey: ['channels'] })
      onClose(); useMessenger.getState().openChannel(ch.id)
      toast.success('Канал запущен')
      sfx('chime')
    } catch (e) { toast.error(e.message) }
    finally { setBusy(false) }
  }

  return (
    <div className="msgr-menu-layer" style={{ background: 'rgb(5 3 10 / .82)', backdropFilter: 'blur(5px)', display: 'grid', placeItems: 'center', padding: 18 }} onClick={onClose}>
      <div className="msgr-tile w-full max-w-[420px]" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-display text-[1rem] font-extrabold">Новый канал</h3>
        <div className="mt-4 flex items-center gap-3">
          <Av src={avatar} name={name || 'C'} size={64} />
          <label className="msgr-chip cursor-pointer">
            <ImageIcon size={13} /> Аватар
            <input type="file" accept="image/*" hidden onChange={pick} />
          </label>
        </div>
        <label className="mt-4 block font-mono text-[.6rem] uppercase tracking-wider text-faint">Название</label>
        <input className="msgr-input mt-1.5 !max-h-none" value={name} maxLength={48} onChange={(e) => setName(e.target.value)} placeholder="Дневник Архитектора" />
        <label className="mt-3 block font-mono text-[.6rem] uppercase tracking-wider text-faint">Описание</label>
        <textarea className="msgr-input mt-1.5" rows={3} value={about} maxLength={220} onChange={(e) => setAbout(e.target.value)} placeholder="О чём этот канал" />
        <label className="mt-3 flex cursor-pointer items-center gap-2 text-[.78rem] text-muted">
          <input type="checkbox" checked={showMembers} onChange={(e) => setShowMembers(e.target.checked)} style={{ accentColor: 'var(--color-brass)' }} />
          Показывать подписчиков всем
        </label>
        <div className="mt-4 flex gap-2">
          <Button variant="ghost" className="flex-1 !py-2 !text-[.74rem]" onClick={onClose}>Отмена</Button>
          <Button className="flex-1 !py-2 !text-[.74rem]" disabled={busy || !name.trim()} onClick={create}>
            {busy ? <Loader2 size={13} className="animate-spin" /> : null} Запустить
          </Button>
        </div>
      </div>
    </div>
  )
}

/* ═════════ ЛЕНТА / КАНАЛ ═════════ */
export function FeedPanel({ uid, channelId, onLightbox }) {
  const qc = useQueryClient()
  const [commentsFor, setCommentsFor] = useState(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  const chansQ = useQuery({ queryKey: ['channels'], queryFn: () => api.listChannels(), staleTime: 15000 })
  const channel = (chansQ.data || []).find((c) => c.id === channelId) || null

  const feedQ = useQuery({
    queryKey: ['feed', channelId || 'all'],
    queryFn: () => channelId ? api.listChannelPosts(channelId).then((rows) => ({ rows })) : api.listFeed(),
    staleTime: 8000,
  })
  const posts = feedQ.data?.rows || []
  const isOwner = channel?.owner_id === uid

  const refresh = useCallback(() => {
    qc.invalidateQueries({ queryKey: ['feed'] })
    qc.invalidateQueries({ queryKey: ['channels'] })
  }, [qc])

  const publish = useCallback(async () => {
    if (!text.trim() || !channel) return
    setBusy(true)
    try {
      await api.publishPost({ channel_id: channel.id, author_id: uid, body: text.trim(), kind: 'text' })
      setText(''); refresh(); sfx('tap')
    } catch (e) { toast.error(e.message) }
    finally { setBusy(false) }
  }, [text, channel, uid, refresh])

  const like = useCallback(async (p) => {
    const on = !p.likeIds.includes(uid)
    await api.setLike(p.id, uid, on); refresh(); sfx('tap')
  }, [uid, refresh])

  const attach = useCallback(async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f || !channel) return
    setBusy(true)
    try {
      const c = await compressPhoto(f)
      const { url } = await uploadMedia(c.blob, uid, 'posts')
      await api.publishPost({ channel_id: channel.id, author_id: uid, body: text.trim(), kind: 'image', media_url: url, meta: { w: c.width, h: c.height } })
      setText(''); refresh(); toast(`Фото сжато ${fmtBytes(c.before)} → ${fmtBytes(c.after)}`)
    } catch (err) { toast.error(err.message) }
    finally { setBusy(false) }
  }, [channel, uid, text, refresh])

  return (
    <div className="msgr-scroll">
      {channelId && (
        <div className="mb-4 flex items-center gap-3">
          <button className="msgr-ico" onClick={() => useMessenger.getState().closeChannel()}><ChevronLeft size={16} /></button>
          <Av src={channel?.avatar_url} name={channel?.name} size={44} />
          <div className="min-w-0 flex-1">
            <div className="msgr-nm">{channel?.name || 'Канал'}</div>
            <div className="msgr-pv">{channel?.subCount || 0} подписчиков · {isOwner ? 'ты админ' : 'чтение и комментарии'}</div>
          </div>
          {isOwner && (
            <button className="msgr-ico danger" onClick={async () => { await api.deleteChannel(channel.id); refresh(); useMessenger.getState().closeChannel(); toast('Канал удалён') }}>
              <Trash2 size={15} />
            </button>
          )}
        </div>
      )}

      {isOwner && (
        <div className="msgr-post">
          <textarea className="msgr-input" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Новый пост в канал…" />
          <div className="mt-2.5 flex gap-2">
            <label className="msgr-chip cursor-pointer"><ImageIcon size={13} /> Фото<input type="file" accept="image/*" hidden onChange={attach} /></label>
            <Button className="ml-auto !py-2 !text-[.74rem]" disabled={busy || !text.trim()} onClick={publish}>
              {busy ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />} Опубликовать
            </Button>
          </div>
        </div>
      )}

      {feedQ.isLoading && <div className="msgr-empty"><Loader2 size={22} className="mx-auto animate-spin" /></div>}
      {!feedQ.isLoading && !posts.length && <div className="msgr-empty">Постов пока нет.</div>}

      {posts.map((p) => (
        <div key={p.id} className="msgr-post">
          <div className="mb-2.5 flex items-center gap-2.5">
            <Av src={p.channel?.avatar_url} name={p.channel?.name} size={32} />
            <button className="min-w-0 flex-1 text-left" onClick={() => useMessenger.getState().openChannel(p.channel_id)}>
              <div className="msgr-nm">{p.channel?.name || 'Канал'}</div>
              <div className="msgr-pv">{relTime(new Date(p.created_at).getTime())}</div>
            </button>
            {(p.author_id === uid || p.channel?.owner_id === uid) && (
              <button className="msgr-ico danger" onClick={async () => { await api.deletePost(p.id); refresh(); toast('Пост удалён') }}><Trash2 size={14} /></button>
            )}
          </div>
          {p.kind === 'image' && p.media_url && (
            <img className="msgr-photo mb-2.5 !max-w-full" src={p.media_url} alt="" loading="lazy" onClick={() => onLightbox(p.media_url)} />
          )}
          {p.body && <div className="msgr-post-body">{p.body}</div>}
          <div className="msgr-post-bar">
            <button className={cn('msgr-react', p.likeIds.includes(uid) && 'on')} onClick={() => like(p)}>
              <Heart size={13} fill={p.likeIds.includes(uid) ? 'currentColor' : 'none'} />{p.likeIds.length}
            </button>
            <button className="msgr-react" onClick={() => setCommentsFor(p.id)}>
              <MessageCircle size={13} />{p.commentCount}
            </button>
          </div>
        </div>
      ))}

      {commentsFor && <Comments postId={commentsFor} uid={uid} onClose={() => { setCommentsFor(null); refresh() }} />}
      <ProfileDrawer uid={uid} />
    </div>
  )
}

function Comments({ postId, uid, onClose }) {
  const qc = useQueryClient()
  const [text, setText] = useState('')
  const { data, isLoading } = useQuery({ queryKey: ['comments', postId], queryFn: () => api.listComments(postId) })
  const send = async () => {
    if (!text.trim()) return
    await api.addComment(postId, uid, text.trim())
    setText('')
    qc.invalidateQueries({ queryKey: ['comments', postId] })
    sfx('tap')
  }
  return (
    <div className="msgr-menu-layer" style={{ background: 'rgb(5 3 10 / .82)', backdropFilter: 'blur(5px)', display: 'grid', placeItems: 'center', padding: 18 }} onClick={onClose}>
      <div className="msgr-tile flex max-h-[76vh] w-full max-w-[460px] flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-[.95rem] font-extrabold">Комментарии</h3>
          <button className="msgr-ico" onClick={onClose}><X size={14} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {isLoading && <div className="msgr-empty"><Loader2 size={18} className="mx-auto animate-spin" /></div>}
          {!isLoading && !(data || []).length && <div className="msgr-empty !py-6">Будь первым.</div>}
          {(data || []).map((c) => (
            <div key={c.id} className="mb-2 rounded-lg border border-line-soft bg-ink/50 p-2.5">
              <div className="flex items-center gap-2">
                <Av src={c.author?.avatar_url} name={c.author?.nickname} size={24} />
                <span className="min-w-0 flex-1 truncate font-display text-[.74rem] font-bold text-brass-hi">{c.author?.nickname}</span>
                <span className="font-mono text-[.58rem] text-faint">{relTime(new Date(c.created_at).getTime())}</span>
                {c.author_id === uid && (
                  <button className="text-faint hover:text-crimson-hi" onClick={async () => { await api.deleteComment(c.id); qc.invalidateQueries({ queryKey: ['comments', postId] }) }}>
                    <X size={12} />
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-[.82rem] leading-relaxed text-text/90">{c.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <input className="msgr-input !max-h-none" value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Комментарий…" />
          <button className="msgr-send" onClick={send} disabled={!text.trim()}><Send size={16} /></button>
        </div>
      </div>
    </div>
  )
}