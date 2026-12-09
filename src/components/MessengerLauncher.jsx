import { motion, AnimatePresence } from 'framer-motion'
import { MessageSquare } from 'lucide-react'
import { useMessenger } from '@/store/useMessenger'
import { useAuth } from '@/store/useAuth'
import { usePlayerTrackId } from '@/lib/player'

export default function MessengerLauncher() {
  const open = useMessenger((s) => s.open)
  const unread = useMessenger((s) => s.unreadTotal)
  const status = useAuth((s) => s.status)
  const trackId = usePlayerTrackId()
  if (status !== 'ready') return null
  return (
    <AnimatePresence>
      {!open && (
        <motion.button
          className="msgr-fab" style={{ bottom: `calc(${trackId ? 92 : 24}px + env(safe-area-inset-bottom, 0px))` }}
          initial={{ opacity: 0, scale: .85, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: .88, y: 12 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          onClick={() => useMessenger.getState().openPanel()}
          title="Мессенджер Лэйкора"
        >
          {unread > 0 && <span className="msgr-fab-ring" />}
          <MessageSquare size={20} strokeWidth={2.4} />
          <span className="msgr-fab-label">Мессенджер</span>
          {unread > 0 && (
            <motion.span key={unread} className="msgr-fab-badge" initial={{ scale: .6 }} animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 520, damping: 20 }}>
              {unread > 99 ? '99+' : unread}
            </motion.span>
          )}
        </motion.button>
      )}
    </AnimatePresence>
  )
}