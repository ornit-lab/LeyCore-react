import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { debouncedStorage } from '@/lib/persistStorage'

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

/** Только UI-состояние + локальный чат с Бобнитом. Реальные чаты живут в React Query. */
export const useMessenger = create(
  persist(
    (set, get) => ({
      open: false,
      tab: 'chats',            // chats | users | channels | feed
      activeId: 'bobnit',
      channelOpen: null,
      profileFor: null,
      replyTo: null,
      editing: null,
      findOpen: false,
      findQuery: '',
      bobnit: [],
      bobnitBusy: false,
      bobnitError: '',
      unreadTotal: 0,

      openPanel: (id) => { set({ open: true, ...(id ? { activeId: id, tab: 'chats' } : {}) }); },
      closePanel: () => set({ open: false, findOpen: false, findQuery: '', profileFor: null }),
      setTab: (tab) => set({ tab, channelOpen: null }),
      setActive: (id) => set({ activeId: id, tab: 'chats', replyTo: null, editing: null, findOpen: false, findQuery: '' }),
      openChannel: (id) => set({ channelOpen: id, tab: 'feed' }),
      closeChannel: () => set({ channelOpen: null }),
      setProfile: (id) => set({ profileFor: id }),
      setReply: (m) => set({ replyTo: m, editing: null }),
      setEditing: (m) => set({ editing: m, replyTo: null }),
      clearContext: () => set({ replyTo: null, editing: null }),
      toggleFind: () => set({ findOpen: !get().findOpen, findQuery: '' }),
      setFindQuery: (findQuery) => set({ findQuery }),
      setUnreadTotal: (n) => set({ unreadTotal: n }),

      pushBobnit: (text, from = 'me', sticker = null) =>
        set({ bobnit: [...get().bobnit, { id: uid(), from, text, sticker, at: Date.now() }].slice(-80) }),
      setBobnitBusy: (v) => set({ bobnitBusy: v }),
      setBobnitError: (e) => set({ bobnitError: e }),
      dropLastBobnit: () => set({ bobnit: get().bobnit.slice(0, -1) }),
      clearBobnit: () => set({ bobnit: [], bobnitError: '' }),
      resetAll: () => set({ bobnit: [], activeId: 'bobnit', unreadTotal: 0, channelOpen: null, profileFor: null }),
    }),
    {
      name: 'leycore-msgr-v2',
      storage: createJSONStorage(() => debouncedStorage),
      partialize: (s) => ({ bobnit: s.bobnit, activeId: s.activeId, tab: s.tab }),
    }
  )
)