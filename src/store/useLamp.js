import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { setLampOn } from '@/lib/appearance'

export const useLamp = create(
  persist(
    (set, get) => ({
      on: false,
      swing: 0,
      hintSeen: false,
      toggle: () => {
        const on = !get().on
        setLampOn(on)
        set({ on, swing: get().swing + 1, hintSeen: true })
        return on
      },
      dismissHint: () => { if (!get().hintSeen) set({ hintSeen: true }) },
    }),
    {
      name: 'leycore-lamp-v1',
      partialize: (s) => ({ on: s.on, hintSeen: s.hintSeen }),
      onRehydrateStorage: () => (s) => setLampOn(Boolean(s?.on)),
    }
  )
)
setLampOn(false)