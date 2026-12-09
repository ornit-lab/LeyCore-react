import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { ACHIEVEMENTS, CLICKER_MILESTONES } from '@/data/arcade'

const CLAIM_CD = 3 * 60 * 60 * 1000
const MGB_CD = 10 * 60 * 1000

export const useArcade = create(
  persist(
    (set, get) => ({
      chips: 25,
      junk: 0,
      spins: 0,
      lastClaimAt: 0,
      achievements: [],
      crossClaimed: [],
      titles: ['Гость Царства'],
      activeTitle: 'Гость Царства',
      themes: [],
      recipes: [],
      history: [],
      clickerCount: 0,
      clickerClaimed: [],
      boostKind: null,
      boostUntil: 0,
      flappyBest: 0,
      mgbCooked: 0,
      mgbCooldownUntil: 0,
      difficulty: 'normal',
      quality: 'high',

      setDifficulty: (d) => set({ difficulty: d }),
      setQuality: (q) => set({ quality: q }),

      add: (n) => {
        const chips = Math.max(0, get().chips + Math.round(n))
        set({ chips })
        if (chips >= 100) get().unlock('rich100')
        return chips
      },
      spend: (n) => {
        const cur = get().chips
        if (cur < n) return false
        set({ chips: cur - n })
        return true
      },

      claimFree: () => {
        const now = Date.now()
        const left = CLAIM_CD - (now - get().lastClaimAt)
        if (get().lastClaimAt && left > 0) return { ok: false, left }
        set({ lastClaimAt: now })
        get().add(10)
        return { ok: true, left: 0 }
      },
      claimLeft: () => {
        const last = get().lastClaimAt
        if (!last) return 0
        return Math.max(0, CLAIM_CD - (Date.now() - last))
      },

      recycle: () => {
        if (get().junk < 10) return false
        set({ junk: get().junk - 10 })
        get().add(5)
        return true
      },

      unlock: (id) => {
        const list = get().achievements
        if (list.includes(id)) return false
        const def = ACHIEVEMENTS.find((a) => a.id === id)
        set({ achievements: [...list, id] })
        if (def?.reward) {
          set({ chips: get().chips + def.reward })
          if (get().chips >= 100) get().unlock('rich100')
        }
        return true
      },

      claimCross: (id, reward = 0) => {
        const list = get().crossClaimed
        if (list.includes(id)) return false
        set({ crossClaimed: [...list, id] })
        if (reward > 0) set({ chips: get().chips + reward })
        return true
      },

      grantTitle: (t) => {
        if (get().titles.includes(t)) return false
        set({ titles: [...get().titles, t] })
        return true
      },
      setActiveTitle: (t) => set({ activeTitle: t }),
      grantTheme: (id) => {
        if (get().themes.includes(id)) return false
        set({ themes: [...get().themes, id] })
        return true
      },
      grantRecipe: (id) => {
        if (get().recipes.includes(id)) return false
        set({ recipes: [...get().recipes, id] })
        return true
      },

      bumpSpins: () => {
        const spins = get().spins + 1
        set({ spins })
        if (spins >= 30) get().unlock('casino30')
        return spins
      },
      pushHistory: (entry) => set({ history: [entry, ...get().history].slice(0, 10) }),
      addJunk: () => set({ junk: get().junk + 1 }),

      setClickerCount: (n) => set({ clickerCount: Math.max(0, Math.round(n)) }),
      claimMilestone: (at) => {
        if (get().clickerClaimed.includes(at)) return false
        const m = CLICKER_MILESTONES.find((x) => x.at === at)
        if (!m) return false
        set({ clickerClaimed: [...get().clickerClaimed, at] })
        if (m.kind === 'chips') get().add(m.val)
        if (m.kind === 'mega') { get().add(m.val); get().grantRecipe('fat-wizard') }
        if (m.kind === 'theme') get().grantTheme(m.val)
        if (m.kind === 'recipe') get().grantRecipe(m.val)
        if (m.kind === 'title') get().grantTitle(m.val)
        return m
      },
      buyBoost: (kind, cost, ms) => {
        if (!get().spend(cost)) return false
        set({ boostKind: kind, boostUntil: Date.now() + ms })
        return true
      },
      boostFactor: () => (get().boostUntil > Date.now() ? (get().boostKind === 3 ? 3 : 2) : 1),
      clearBoost: () => set({ boostKind: null, boostUntil: 0 }),

      setFlappyBest: (n) => {
        if (n <= get().flappyBest) return false
        set({ flappyBest: n })
        if (n >= 30) get().unlock('flappy30')
        if (n >= 100) get().unlock('flappy100')
        return true
      },

      mgbWin: () => {
        const cooked = get().mgbCooked + 1
        set({ mgbCooked: cooked, mgbCooldownUntil: Date.now() + MGB_CD })
        get().add(5)
        get().unlock('mgb1')
        if (cooked >= 10) get().unlock('mgb10')
        return cooked
      },
      mgbLose: () => set({ chips: Math.max(0, get().chips - 3) }),
      mgbLeft: () => Math.max(0, get().mgbCooldownUntil - Date.now()),
    }),
    { name: 'leycore-arcade-v1' }
  )
)

export const fmtMs = (ms) => {
  const s = Math.ceil(ms / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const p = (n) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`
}