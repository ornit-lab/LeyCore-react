import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { TC_DISTRICTS, TC_QUESTIONS } from '@/data/terracore'

export const useTerraCore = create(
  persist(
    (set, get) => ({
      unlocked: false,
      places: {},
      pp: [],
      quests: 0,
      memos: [],
      echo: 0,
      expanded: [],
      comfort: 5,

      unlock: () => set({ unlocked: true }),
      lock: () => set({ unlocked: false }),

      togglePlace: (d, i) => {
        const places = { ...get().places }
        const arr = Array.isArray(places[d]) ? [...places[d]] : []
        const at = arr.indexOf(i)
        if (at === -1) arr.push(i); else arr.splice(at, 1)
        places[d] = arr
        set({ places })
      },
      toggleDistrict: (id) => {
        const e = get().expanded
        set({ expanded: e.includes(id) ? e.filter((x) => x !== id) : [...e, id] })
      },
      togglePP: (i) => {
        const pp = get().pp
        set({ pp: pp.includes(i) ? pp.filter((x) => x !== i) : [...pp, i] })
      },
      resetPP: () => set({ pp: [] }),
      incQuest: () => set({ quests: Math.min(4, get().quests + 1) }),
      decQuest: () => set({ quests: Math.max(0, get().quests - 1) }),

      setComfort: (n) => set({ comfort: n }),
      addMemo: (m) => set({ memos: [m, ...get().memos].slice(0, 60) }),
      setMemos: (list) => set({ memos: list }),
      removeMemo: (id) => set({ memos: get().memos.filter((m) => m.id !== id) }),

      echoAdd: (delta) => set({ echo: Math.min(30, Math.max(0, get().echo + delta)) }),
    }),
    { name: 'leycore-terracore-v1' }
  )
)

export const districtProgress = (places, d) => {
  const total = d.spots.length
  const clicked = Array.isArray(places[d.id]) ? places[d.id] : []
  return { clicked, total, percent: total ? Math.round((clicked.length / total) * 100) : 0 }
}
export const cityPercent = (places) =>
  Math.round(TC_DISTRICTS.reduce((s, d) => s + districtProgress(places, d).percent, 0) / TC_DISTRICTS.length)
export const ppPercent = (pp) => Math.min(100, pp.length * (100 / TC_QUESTIONS.length))