import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { debouncedStorage } from '@/lib/persistStorage'

export const usePlayer = create(
  persist(
    (set, get) => ({
      favorites: ['t06', 't11'],
      played: [],
      moodsHeard: [],
      volume: 0.8,
      muted: false,
      mood: 'all',
      sort: 'default',
      favOnly: false,
      repeat: 'off',
      shuffle: false,
      lastTrackId: 't01',

      markPlayed: (id, cat) => {
        const p = get().played
        const m = get().moodsHeard
        const played = p.includes(id) ? p : [...p, id]
        const moodsHeard = m.includes(cat) ? m : [...m, cat]
        if (played === p && moodsHeard === m && get().lastTrackId === id) return
        set({ played, moodsHeard, lastTrackId: id })
      },
      toggleFav: (id) => {
        const f = get().favorites
        const has = f.includes(id)
        set({ favorites: has ? f.filter((x) => x !== id) : [...f, id] })
        return !has
      },
      setVolume: (v) => {
        const volume = Math.min(1, Math.max(0, v))
        if (get().volume === volume) return
        set({ volume, muted: volume === 0 })
      },
      toggleMute: () => set({ muted: !get().muted }),
      setMood: (mood) => set({ mood }),
      setSort: (sort) => set({ sort }),
      toggleFavOnly: () => set({ favOnly: !get().favOnly }),
      cycleRepeat: () => {
        const order = ['off', 'all', 'one']
        const next = order[(order.indexOf(get().repeat) + 1) % 3]
        set({ repeat: next })
        return next
      },
      toggleShuffle: () => set({ shuffle: !get().shuffle }),
      setLast: (id) => { if (get().lastTrackId !== id) set({ lastTrackId: id }) },
    }),
    {
      name: 'leycore-player-v1',
      storage: createJSONStorage(() => debouncedStorage),
    }
  )
)