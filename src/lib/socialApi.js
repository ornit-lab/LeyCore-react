import { supabase } from '@/lib/supabase'

const MSG_COLS = 'id,chat_id,author_id,body,kind,media_url,meta,reply_to,edited_at,created_at'
const PERSON = 'id,nickname,avatar_url,title'
const PERSON_FULL = 'id,nickname,avatar_url,title,is_online'
export const PAGE = 35

/* ───────── ПРОФИЛИ ───────── */
export async function getProfile(uid) {
  const { data } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle()
  return data || null
}
export async function nicknameTaken(nick) {
  const clean = String(nick || '').trim()
  if (!clean) return false
  const { data } = await supabase.from('profiles').select('id').ilike('nickname', clean).limit(1)
  return Boolean(data?.length)
}
export async function createProfile(uid, email, nickname) {
  const { data, error } = await supabase.from('profiles')
    .insert({ id: uid, email, nickname: String(nickname).trim() }).select('*').single()
  if (error) throw new Error(error.message)
  return data
}
export async function patchProfile(uid, patch) {
  const { data, error } = await supabase.from('profiles').update(patch).eq('id', uid).select('*').single()
  if (error) throw new Error(error.message)
  return data
}
export async function listUsers({ q = '', limit = 40, offset = 0 } = {}) {
  let req = supabase.from('profiles')
    .select(`${PERSON},bio,is_online,last_seen,stats`, { count: 'exact' })
    .order('is_online', { ascending: false })
    .order('nickname', { ascending: true })
    .range(offset, offset + limit - 1)
  const clean = String(q).trim().replace(/[%_,()]/g, '')
  if (clean) req = req.ilike('nickname', `%${clean}%`)
  const { data, error, count } = await req
  if (error) throw new Error(error.message)
  return { rows: data || [], total: count || 0 }
}
export async function setPresence(uid, online) {
  if (!uid) return
  try {
    await supabase.from('profiles')
      .update({ is_online: online, last_seen: new Date().toISOString() }).eq('id', uid)
  } catch { /* офлайн — не критично */ }
}

/* ───────── ЧАТЫ ───────── */
export async function listChats(uid) {
  const { data: mem, error } = await supabase.from('chat_members')
    .select(`last_read_at,hidden,chat:chats(id,kind,title,avatar_url,last_message_at,
      members:chat_members(user_id,person:profiles(${PERSON_FULL})))`)
    .eq('user_id', uid).eq('hidden', false)
  if (error) throw new Error(error.message)

  const rows = (mem || []).filter((m) => m.chat)
  if (!rows.length) return []
  const ids = rows.map((m) => m.chat.id)

  const [{ data: recent }, { data: unread }] = await Promise.all([
    supabase.from('messages').select('chat_id,author_id,body,kind,created_at,deleted_for')
      .in('chat_id', ids).order('created_at', { ascending: false })
      .limit(Math.max(60, ids.length * 8)),
    supabase.rpc('unread_counts'),
  ])

  const last = new Map()
  for (const m of recent || []) {
    if (Array.isArray(m.deleted_for) && m.deleted_for.includes(uid)) continue
    if (!last.has(m.chat_id)) last.set(m.chat_id, m)
  }
  const un = new Map((unread || []).map((u) => [u.chat_id, Number(u.n)]))

  return rows.map((m) => {
    const c = m.chat
    const others = (c.members || []).filter((x) => x.user_id !== uid).map((x) => x.person).filter(Boolean)
    const peer = c.kind === 'dm' ? others[0] : null
    return {
      id: c.id,
      kind: c.kind,
      title: c.kind === 'dm' ? (peer?.nickname || 'Диалог') : (c.title || 'Группа'),
      avatar: c.kind === 'dm' ? (peer?.avatar_url || '') : (c.avatar_url || ''),
      peer,
      members: others,
      lastReadAt: m.last_read_at,
      last: last.get(c.id) || null,
      unread: un.get(c.id) || 0,
      sortAt: c.last_message_at,
    }
  }).sort((a, b) => new Date(b.sortAt) - new Date(a.sortAt))
}

export async function openDm(otherId) {
  const { data, error } = await supabase.rpc('open_dm', { other: otherId })
  if (error) throw new Error(error.message)
  return data
}
export async function hideChat(chatId, uid) {
  const { error } = await supabase.from('chat_members')
    .update({ hidden: true }).eq('chat_id', chatId).eq('user_id', uid)
  if (error) throw new Error(error.message)
}
export async function destroyChat(chatId) {
  const { error } = await supabase.from('chats').delete().eq('id', chatId)
  if (error) throw new Error(error.message)
}
export async function markRead(chatId, uid) {
  try {
    await supabase.from('chat_members')
      .update({ last_read_at: new Date().toISOString() }).eq('chat_id', chatId).eq('user_id', uid)
  } catch { /* noop */ }
}

/* ───────── СООБЩЕНИЯ ───────── */
export async function listMessages(chatId, before = null) {
  let req = supabase.from('messages').select(MSG_COLS)
    .eq('chat_id', chatId).order('created_at', { ascending: false }).limit(PAGE)
  if (before) req = req.lt('created_at', before)
  const { data, error } = await req
  if (error) throw new Error(error.message)
  const rows = (data || []).reverse()
  return { rows, nextCursor: rows.length === PAGE ? rows[0]?.created_at : null }
}
export async function sendMessage(payload) {
  const { data, error } = await supabase.from('messages').insert(payload).select(MSG_COLS).single()
  if (error) throw new Error(error.message)
  return data
}
export async function editMessage(id, body) {
  const { error } = await supabase.from('messages')
    .update({ body, edited_at: new Date().toISOString() }).eq('id', id)
  if (error) throw new Error(error.message)
}
export async function deleteForMe(id, uid) {
  const { data } = await supabase.from('messages').select('deleted_for').eq('id', id).maybeSingle()
  const arr = Array.isArray(data?.deleted_for) ? [...data.deleted_for] : []
  if (!arr.includes(uid)) arr.push(uid)
  const { error } = await supabase.from('messages').update({ deleted_for: arr }).eq('id', id)
  if (error) throw new Error(error.message)
}
export async function deleteForAll(id) {
  const { error } = await supabase.from('messages').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/* ───────── КАНАЛЫ ───────── */
export async function listChannels(q = '') {
  let req = supabase.from('channels')
    .select(`id,name,about,avatar_url,owner_id,show_members,created_at,
      owner:profiles(${PERSON}),subs:channel_subs(user_id)`)
    .order('created_at', { ascending: false }).limit(60)
  const clean = String(q).trim().replace(/[%_,()]/g, '')
  if (clean) req = req.ilike('name', `%${clean}%`)
  const { data, error } = await req
  if (error) throw new Error(error.message)
  return (data || []).map((c) => ({
    ...c, subCount: (c.subs || []).length, subs: (c.subs || []).map((s) => s.user_id),
  }))
}
export async function createChannel(uid, { name, about, avatar_url, show_members }) {
  const { data, error } = await supabase.from('channels')
    .insert({ owner_id: uid, name, about, avatar_url, show_members }).select('*').single()
  if (error) throw new Error(error.message)
  await supabase.from('channel_subs').insert({ channel_id: data.id, user_id: uid })
  return data
}
export async function patchChannel(id, patch) {
  const { error } = await supabase.from('channels').update(patch).eq('id', id)
  if (error) throw new Error(error.message)
}
export async function deleteChannel(id) {
  const { error } = await supabase.from('channels').delete().eq('id', id)
  if (error) throw new Error(error.message)
}
export async function setSub(channelId, uid, on) {
  if (on) await supabase.from('channel_subs').upsert({ channel_id: channelId, user_id: uid })
  else await supabase.from('channel_subs').delete().eq('channel_id', channelId).eq('user_id', uid)
}

export async function listFeed(before = null, limit = 12) {
  let req = supabase.from('channel_posts')
    .select(`id,channel_id,author_id,body,kind,media_url,meta,created_at,
      channel:channels(id,name,avatar_url,owner_id),
      likes:post_likes(user_id),
      comments:channel_comments(id)`)
    .order('created_at', { ascending: false }).limit(limit)
  if (before) req = req.lt('created_at', before)
  const { data, error } = await req
  if (error) throw new Error(error.message)
  return {
    rows: (data || []).map((p) => ({
      ...p, likeIds: (p.likes || []).map((l) => l.user_id), commentCount: (p.comments || []).length,
    })),
    nextCursor: (data || []).length === limit ? data[data.length - 1].created_at : null,
  }
}
export async function listChannelPosts(channelId, before = null, limit = 20) {
  let req = supabase.from('channel_posts')
    .select(`id,channel_id,author_id,body,kind,media_url,meta,created_at,
      likes:post_likes(user_id),comments:channel_comments(id)`)
    .eq('channel_id', channelId).order('created_at', { ascending: false }).limit(limit)
  if (before) req = req.lt('created_at', before)
  const { data, error } = await req
  if (error) throw new Error(error.message)
  return (data || []).map((p) => ({
    ...p, likeIds: (p.likes || []).map((l) => l.user_id), commentCount: (p.comments || []).length,
  })).reverse()
}
export async function publishPost(payload) {
  const { data, error } = await supabase.from('channel_posts').insert(payload).select('id').single()
  if (error) throw new Error(error.message)
  return data
}
export async function deletePost(id) {
  const { error } = await supabase.from('channel_posts').delete().eq('id', id)
  if (error) throw new Error(error.message)
}
export async function setLike(postId, uid, on) {
  if (on) await supabase.from('post_likes').upsert({ post_id: postId, user_id: uid })
  else await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', uid)
}
export async function listComments(postId) {
  const { data, error } = await supabase.from('channel_comments')
    .select(`id,body,created_at,author_id,author:profiles(${PERSON})`)
    .eq('post_id', postId).order('created_at', { ascending: true }).limit(200)
  if (error) throw new Error(error.message)
  return data || []
}
export async function addComment(postId, uid, body) {
  const { error } = await supabase.from('channel_comments').insert({ post_id: postId, author_id: uid, body })
  if (error) throw new Error(error.message)
}
export async function deleteComment(id) {
  await supabase.from('channel_comments').delete().eq('id', id)
}

/* ───────── ЛИДЕРБОРД ───────── */
export async function syncLeaderboard(row) {
  const { error } = await supabase.from('game_leaderboard').upsert(row, { onConflict: 'user_id' })
  if (error) throw new Error(error.message)
}
export async function topBoard(game, limit = 12) {
  const { data, error } = await supabase.from('game_leaderboard')
    .select('user_id,nickname,title,avatar_url,clicker,flappy,mgb')
    .gt(game, 0).order(game, { ascending: false }).limit(limit)
  if (error) throw new Error(error.message)
  return data || []
}

/* ───────── REALTIME (одна подписка) ───────── */
export function subscribeSocial(uid, handlers) {
  if (!uid) return () => {}
  const ch = supabase.channel(`social:${uid}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (p) => handlers.onMessage?.(p))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'channel_posts' }, (p) => handlers.onPost?.(p))
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, (p) => handlers.onPresence?.(p))
    .subscribe()
  return () => { try { supabase.removeChannel(ch) } catch { /* noop */ } }
}