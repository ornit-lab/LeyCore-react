import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { THEMES, THEME_BY_ID, THEME_ALIAS, DEFAULT_THEME } from '@/data/themes'
import { useArcade } from '@/store/useArcade'
import { setThemeTokens } from '@/lib/appearance'

export function ownedThemeIds() {
  const raw = useArcade.getState().themes || []
  const set = new Set(['default'])
  raw.forEach((t) => set.add(THEME_ALIAS[t] || t))
  return set
}

export function applyTheme(id) {
  const t = THEME_BY_ID[id] || DEFAULT_THEME
  document.documentElement.setAttribute('data-theme', t.id)
  setThemeTokens(t.tokens)
}

export const useTheme = create(
  persist(
    (set, get) => ({
      active: 'default',
      setActive: (id) => {
        if (!ownedThemeIds().has(id)) return false
        set({ active: id })
        applyTheme(id)
        return true
      },
      sync: () => {
        const owned = ownedThemeIds()
        const next = owned.has(get().active) ? get().active : 'default'
        const changed = next !== get().active
        if (changed) set({ active: next })
        if (changed || document.documentElement.getAttribute('data-theme') !== next) applyTheme(next)
      },
      ownedList: () => THEMES.filter((t) => ownedThemeIds().has(t.id)),
    }),
    {
      name: 'leycore-theme-v1',
      onRehydrateStorage: () => (state) => { applyTheme(state?.active || 'default') },
    }
  )
)