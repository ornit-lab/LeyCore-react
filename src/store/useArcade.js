import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { ACHIEVEMENTS, CLICKER_MILESTONES } from '@/data/arcade'

const CLAIM_CD = 3 * 60 * 60 * 1000
const MGB_CD = 10 * 60 * 1000

// === РЕВОРК БОБНИТА: одна реализация математики клика для стора и UI ===
export const ENZYME_BONUS = [0, 0.2, 0.5, 1.0, 2.0]
export const CRIT_BONUS = [0, 10, 30, 100]
export const BASE_CLICK = 0.5
export const SECOND_DIM_BASE_CLICK = 1.4
export const STREAK_MID = 300
export const STREAK_MAX = 800

export const baseClickOf = (isSecondDim) => (isSecondDim ? SECOND_DIM_BASE_CLICK : BASE_CLICK)

/** Шкала обжорства: 0 серия = x0, 300 = x0.7 (x0.6 во втором измерении), 800 = x1.0 */
export const streakMultOf = (streak, isSecondDim = false) => {
  if (!streak || streak <= 0) return 0
  const midMult = isSecondDim ? 0.6 : 0.7
  if (streak < STREAK_MID) return (streak / STREAK_MID) * midMult
  if (streak < STREAK_MAX) return midMult + ((streak - STREAK_MID) / (STREAK_MAX - STREAK_MID)) * (1 - midMult)
  return 1
}

/** Сила клика без крита: (база + фермент) * (1 + серия) * временный бустер */
export const clickPowerOf = ({ isSecondDim = false, enzyme = 0, streak = 0, factor = 1 } = {}) => {
  const enzymeBonus = ENZYME_BONUS[enzyme] || 0
  return (baseClickOf(isSecondDim) + enzymeBonus) * (1 + streakMultOf(streak, isSecondDim)) * (factor || 1)
}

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
      clickerSpent: 0, // монотонно растёт при покупке бустеров — нужно для корректного слияния в progressSync
      boostKind: null,
      boostUntil: 0,
      // === РЕВОРК БОБНИТА: новые поля ===
secondDimensionUnlocked: false,
secondDimIntroSeen: false, // вступление (видео + комикс) проиграно — второй раз не показываем
boosterLevels: {
  membrane: 0,      // 0-2 (автокликер)
  enzyme: 0,        // 0-4 (базовый клик)
  crit: 0,          // 0-3 (криты)
  parasite: false,  // true/false
},
streak: 0,
lastClickTime: 0,
lastOnlineAt: Date.now(),
offlineProgress: 0,
// === КОНЕЦ РЕВОРКА ===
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
      claimMilestone: (at, balance = null) => {
        const state = get()
        if (state.clickerClaimed.includes(at)) return false
        const m = CLICKER_MILESTONES.find((x) => x.at === at)
        if (!m) return false
        // Порог обязан быть реально пройден: стор может отставать от локального счётчика UI на ~100 мс
        const bal = Math.max(state.clickerCount, Number(balance) || 0)
        if (bal < at) return false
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
      // === РЕВОРК БОБНИТА: новые методы ===

calculateClickValue: () => {
  const state = get()
  return clickPowerOf({
    isSecondDim: state.secondDimensionUnlocked,
    enzyme: state.boosterLevels.enzyme,
    streak: state.streak,
    factor: state.boostFactor(),
  })
},

updateStreak: () => {
  const now = Date.now()
  const lastClick = get().lastClickTime
  
  if (now - lastClick > 5000) {
    // Серия сброшена — начинаем заново
    set({ streak: 1, lastClickTime: now })
  } else {
    // Выше STREAK_MAX серия не растёт: шкала не выезжает за капсулу
    set({ streak: Math.min(STREAK_MAX, get().streak + 1), lastClickTime: now })
  }
},



// === РЕВОРК БОБНИТА: Покупка за КЛИКИ ===
buyBooster: (type, cost) => {
  const price = Math.round(Number(cost))
  if (!Number.isFinite(price) || price <= 0) return false

  const state = get()

  // Проверяем баланс КЛИКОВ (clickerCount), а не фишек!
  if (state.clickerCount < price) return false

  const newLevels = { ...state.boosterLevels }
  let upgraded = false

  if (type === 'membrane' && newLevels.membrane < 2) {
    newLevels.membrane++
    upgraded = true
  } else if (type === 'enzyme' && newLevels.enzyme < 4) {
    newLevels.enzyme++
    upgraded = true
  } else if (type === 'crit' && newLevels.crit < 3) {
    newLevels.crit++
    upgraded = true
  } else if (type === 'parasite' && !newLevels.parasite) {
    newLevels.parasite = true
    upgraded = true
  }

  if (upgraded) {
    // Списываем КЛИКИ с баланса и запоминаем сумму трат (для слияния в progressSync)
    set({
      clickerCount: Math.max(0, state.clickerCount - price),
      clickerSpent: Math.max(0, (state.clickerSpent || 0) + price),
      boosterLevels: newLevels,
    })
    return true
  }

  return false
},

unlockSecondDimension: () => {
  set({ 
    secondDimensionUnlocked: true,
    boosterLevels: { membrane: 0, enzyme: 0, crit: 0, parasite: false }
  })
},

// Вступление (видео + комикс) проиграно: повторно не показываем
markSecondDimIntroSeen: () => set({ secondDimIntroSeen: true }),

calculateOfflineProgress: () => {
  const state = get()
  const now = Date.now()
  const offlineSeconds = (now - state.lastOnlineAt) / 1000
  
  if (state.boosterLevels.membrane === 0 || offlineSeconds < 60) return 0
  
  const clicksPerSecond = state.boosterLevels.membrane === 1 ? 0.5 : 1
  const maxOfflineClicks = 100000
  const offlineClicks = Math.min(clicksPerSecond * offlineSeconds, maxOfflineClicks)
  
  return Math.floor(offlineClicks)
},

resetStreak: () => set({ streak: 0 }),
// === КОНЕЦ РЕВОРКА ===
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