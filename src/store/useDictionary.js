import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { TERMS } from '@/data/dictionary'

export const useDictionary = create(
  persist(
    (set, get) => ({
      seen: [],
      favorites: [],
      sort: 'category',
      favOnly: false,
      lexicCelebrated: false,

      markSeen: (word) => {
        const seen = get().seen
        if (seen.includes(word)) return false
        const next = [...seen, word]
        set({ seen: next })
        if (next.length === TERMS.length && !get().lexicCelebrated) {
          set({ lexicCelebrated: true })
          return true
        }
        return false
      },
      markSeenMany: (words) => {
        const next = [...new Set([...get().seen, ...words])]
        set({ seen: next })
        if (next.length === TERMS.length && !get().lexicCelebrated) {
          set({ lexicCelebrated: true })
          return true
        }
        return false
      },
      resetSeen: () => set({ seen: [], lexicCelebrated: false }),

      toggleFav: (word) => {
        const f = get().favorites
        const has = f.includes(word)
        set({ favorites: has ? f.filter((x) => x !== word) : [...f, word] })
        return !has
      },
      setSort: (sort) => set({ sort }),
      toggleFavOnly: () => set({ favOnly: !get().favOnly }),
    }),
    { name: 'leycore-dict-v1' }
  )
)