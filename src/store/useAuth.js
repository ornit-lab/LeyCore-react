import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import { getProfile, createProfile, patchProfile, nicknameTaken, setPresence } from '@/lib/socialApi'
import { flushSync } from '@/lib/progressSync'

let booted = false
let presenceTimer = null

export const useAuth = create((set, get) => ({
  status: 'loading',          // loading | anon | nickname | ready
  session: null,
  user: null,
  profile: null,
  gateOpen: false,
  gateMode: 'login',
  error: '',

  openGate: (mode = 'login') => set({ gateOpen: true, gateMode: mode, error: '' }),
  closeGate: () => { if (get().status === 'ready') set({ gateOpen: false, error: '' }) },

  boot: async () => {
    if (booted) return
    booted = true
    const apply = async (session) => {
      if (!session?.user) {
        set({ status: 'anon', session: null, user: null, profile: null, gateOpen: true, gateMode: 'login' })
        return
      }
      const prof = await getProfile(session.user.id)
      if (!prof?.nickname) {
        set({ status: 'nickname', session, user: session.user, profile: prof, gateOpen: true })
        return
      }
      set({ status: 'ready', session, user: session.user, profile: prof, gateOpen: false, error: '' })
      get().startPresence()
    }
    const { data } = await supabase.auth.getSession()
    await apply(data.session)
    supabase.auth.onAuthStateChange((_e, session) => { void apply(session) })
  },

  startPresence: () => {
    const uid = get().user?.id
    if (!uid) return
    setPresence(uid, true)
    clearInterval(presenceTimer)
    presenceTimer = setInterval(() => { if (!document.hidden) setPresence(uid, true) }, 90000)
    const onVis = () => setPresence(uid, !document.hidden)
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('pagehide', () => setPresence(uid, false))
  },

  signUp: async (email, password) => {
    set({ error: '' })
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) { set({ error: error.message }); return false }
    if (!data.session) { set({ error: 'Письмо отправлено — подтверди почту и войди.', gateMode: 'login' }); return false }
    return true
  },
  signIn: async (email, password) => {
    set({ error: '' })
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { set({ error: error.message }); return false }
    return true
  },
  magic: async (email) => {
    set({ error: '' })
    const { error } = await supabase.auth.signInWithOtp({
      email, options: { emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}` },
    })
    if (error) { set({ error: error.message }); return false }
    set({ error: 'Ссылка для входа улетела на почту.' })
    return true
  },

  claimNickname: async (nick) => {
    const clean = nick.trim()
    if (clean.length < 3) { set({ error: 'Минимум 3 символа' }); return false }
    if (!/^[a-zA-Zа-яА-ЯёЁ0-9_ .-]+$/.test(clean)) { set({ error: 'Только буквы, цифры, _ . - и пробел' }); return false }
    set({ error: '' })
    if (await nicknameTaken(clean)) { set({ error: 'Этот никнейм уже занят' }); return false }
    const u = get().user
    try {
      const prof = get().profile
        ? await patchProfile(u.id, { nickname: clean })
        : await createProfile(u.id, u.email, clean)
      set({ profile: prof, status: 'ready', gateOpen: false })
      get().startPresence()
      return true
    } catch (e) { set({ error: e.message }); return false }
  },

  checkNick: nicknameTaken,
  updateProfile: async (patch) => {
    const u = get().user
    if (!u) return null
    const prof = await patchProfile(u.id, patch)
    set({ profile: prof })
    return prof
  },
  refreshProfile: async () => {
    const u = get().user
    if (u) set({ profile: await getProfile(u.id) })
  },

  signOut: async () => {
    const uid = get().user?.id
    if (uid) await setPresence(uid, false)
    clearInterval(presenceTimer)
    try { await flushSync(() => get().profile) } catch { /* офлайн — не блокируем выход */ }
    await supabase.auth.signOut()
    set({ status: 'anon', session: null, user: null, profile: null, gateOpen: true, gateMode: 'login' })
  },
  switchAccount: async () => {
    await get().signOut()
    set({ gateMode: 'login', error: 'Войди под другим аккаунтом.' })
  },
}))

export const useUid = () => useAuth((s) => s.user?.id || '')
export const useMe = () => useAuth((s) => s.profile)