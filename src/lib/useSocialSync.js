import { useEffect } from 'react'
import { useAuth } from '@/store/useAuth'
import { startSync } from '@/lib/progressSync'

/**
 * Единая точка синхронизации прогресса аккаунта между устройствами.
 * При входе подтягивает серверный снимок, дальше — авто-push изменений и realtime.
 */
export function useSocialSync() {
  const uid = useAuth((s) => s.user?.id || '')
  const ready = useAuth((s) => s.status === 'ready')

  useEffect(() => {
    if (!uid || !ready) return undefined
    return startSync(uid, () => useAuth.getState().profile)
  }, [uid, ready])
}
