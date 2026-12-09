import { useEffect, useRef } from 'react'
import { useAuth } from '@/store/useAuth'
import { useArcade } from '@/store/useArcade'
import { useLeycore } from '@/store/useLeycore'
import { useMenu } from '@/store/useMenu'
import { useVault } from '@/store/useVault'
import { useDictionary } from '@/store/useDictionary'
import { syncLeaderboard } from '@/lib/socialApi'

/** Единая точка синхронизации прогресса сайта → profiles.stats + leaderboard. */
export function useSocialSync() {
  const uid = useAuth((s) => s.user?.id || '')
  const profile = useAuth((s) => s.profile)
  const timer = useRef(null)
  const last = useRef('')

  useEffect(() => {
    if (!uid || !profile?.nickname) return
    const push = async () => {
      const a = useArcade.getState()
      const stats = {
        defs: useLeycore.getState().opened.length,
        menuRead: useMenu.getState().read.length,
        vaultRead: useVault.getState().read.length,
        dictSeen: useDictionary.getState().seen.length,
        clicker: a.clickerCount,
        flappy: a.flappyBest,
        mgb: a.mgbCooked,
        chips: a.chips,
        achievements: a.achievements.length + a.crossClaimed.length,
        titles: a.titles,
        themes: a.themes,
        recipes: a.recipes,
      }
      const sig = JSON.stringify([stats, profile.title, profile.avatar_url, profile.nickname])
      if (sig === last.current) return
      last.current = sig
      try {
        await syncLeaderboard({
          user_id: uid, nickname: profile.nickname, title: profile.title, avatar_url: profile.avatar_url,
          clicker: stats.clicker, flappy: stats.flappy, mgb: stats.mgb, chips: stats.chips,
          updated_at: new Date().toISOString(),
        })
        const { patchProfile } = await import('@/lib/socialApi')
        await patchProfile(uid, { stats })
      } catch { /* офлайн — повторим позже */ }
    }
    const schedule = () => { clearTimeout(timer.current); timer.current = setTimeout(push, 1400) }
    schedule()
    const offs = [useArcade.subscribe(schedule), useLeycore.subscribe(schedule),
      useMenu.subscribe(schedule), useVault.subscribe(schedule), useDictionary.subscribe(schedule)]
    return () => { offs.forEach((f) => f()); clearTimeout(timer.current) }
  }, [uid, profile?.nickname, profile?.title, profile?.avatar_url])
}