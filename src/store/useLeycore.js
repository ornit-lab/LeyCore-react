import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFINITIONS, RECENT_SEED } from '@/data/leycore'
import { setSoundEnabled } from '@/lib/utils'

export const useLeycore = create(
  persist(
    (set, get) => ({
      opened: [],
      recent: RECENT_SEED,
      sound: true,
      termSalt: 0,
      celebrated: false,
      arcadeMode: true,

      toggleDef: (id) => {
        const opened = get().opened
        const next = opened.includes(id) ? opened.filter((x) => x !== id) : [...opened, id]
        set({ opened: next })
        return next.length === DEFINITIONS.length && !get().celebrated
      },
      openAll: () => set({ opened: DEFINITIONS.map((d) => d.id) }),
      resetDefs: () => set({ opened: [], celebrated: false }),
      markCelebrated: () => set({ celebrated: true }),

      touchRecent: (id) =>
        set({ recent: get().recent.map((r) => (r.id === id ? { ...r, at: Date.now() } : r)) }),

      pushRecent: (item) => {
        const rest = get().recent.filter(
          (r) => !(r.id === item.id || (r.kind === item.kind && r.title === item.title))
        )
        set({ recent: [{ ...item, at: Date.now() }, ...rest].slice(0, 12) })
      },

      toggleSound: () => {
        const sound = !get().sound
        setSoundEnabled(sound)
        set({ sound })
        return sound
      },
      toggleArcadeMode: () => {
        const arcadeMode = !get().arcadeMode
        set({ arcadeMode })
        return arcadeMode
      },
      rerollTerm: () => set({ termSalt: get().termSalt + 1 }),
    }),
    {
      name: 'leycore-v2',
      onRehydrateStorage: () => (state) => { if (state) setSoundEnabled(state.sound) },
    }
  )
)

export const selectProgress = (s) => Math.round((s.opened.length / DEFINITIONS.length) * 100)