import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { TALES } from '@/data/tales'

export const useVault = create(
  persist(
    (set, get) => ({
      unlocked: false,
      read: [],
      favorites: [],
      kind: 'tales',
      sort: 'default',
      favOnly: false,
      keeperCelebrated: false,

      unlock: () => set({ unlocked: true }),
      setKind: (kind) => set({ kind }),
      setSort: (sort) => set({ sort }),
      toggleFavOnly: () => set({ favOnly: !get().favOnly }),

      toggleFav: (id) => {
        const f = get().favorites
        const has = f.includes(id)
        set({ favorites: has ? f.filter((x) => x !== id) : [...f, id] })
        return !has
      },
      markRead: (id) => {
        const read = get().read
        const next = read.includes(id) ? read : [...read, id]
        set({ read: next })
        if (next.length === TALES.length && !get().keeperCelebrated) {
          set({ keeperCelebrated: true })
          return true
        }
        return false
      },
    }),
    { name: 'leycore-vault-v1' }
  )
)