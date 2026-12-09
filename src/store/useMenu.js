import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DISHES } from '@/data/dishes'

export const useMenu = create(
  persist(
    (set, get) => ({
      favorites: [],
      votes: {},
      read: [],
      sort: 'default',
      favOnly: false,
      chefCelebrated: false,

      toggleFav: (id) => {
        const f = get().favorites
        const has = f.includes(id)
        set({ favorites: has ? f.filter((x) => x !== id) : [...f, id] })
        return !has
      },
      vote: (id, type) => {
        if (get().votes[id]) return false
        set({ votes: { ...get().votes, [id]: type } })
        return true
      },
      markRead: (id) => {
        const read = get().read
        const next = read.includes(id) ? read : [...read, id]
        set({ read: next })
        if (next.length === DISHES.length && !get().chefCelebrated) {
          set({ chefCelebrated: true })
          return true
        }
        return false
      },
      setSort: (sort) => set({ sort }),
      toggleFavOnly: () => set({ favOnly: !get().favOnly }),
    }),
    { name: 'leycore-menu-v1' }
  )
)