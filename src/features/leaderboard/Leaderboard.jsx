import { memo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Crown, Loader2, Beef, Wind, ChefHat } from 'lucide-react'
import { topBoard } from '@/lib/socialApi'
import { useAuth } from '@/store/useAuth'
import { cn } from '@/lib/utils'

const META = {
  clicker: { title: 'Зал славы кликера', unit: 'бургеров', icon: Beef, tint: 'text-crimson-hi' },
  flappy: { title: 'Зал славы Царевны', unit: 'колонн', icon: Wind, tint: 'text-rose-hi' },
  mgb: { title: 'Зал славы шеф-повара', unit: 'бургеров собрано', icon: ChefHat, tint: 'text-plum-hi' },
}

const Row = memo(function Row({ r, i, game, mine, unit }) {
  return (
    <div className={cn('flex items-center gap-3 rounded-lg border px-3 py-2.5',
      mine ? 'border-brass/55 bg-brass/10' : 'border-line-soft bg-ink/40')}>
      <span className={cn('w-6 shrink-0 text-center font-display text-[.82rem] font-extrabold',
        i === 0 ? 'text-brass-hi' : i === 1 ? 'text-text' : i === 2 ? 'text-rose-hi' : 'text-faint')}>{i + 1}</span>
      <span className="msgr-av" style={{ width: 30, height: 30, borderRadius: 9, fontSize: 12 }}>
        {r.avatar_url ? <img src={r.avatar_url} alt="" loading="lazy" /> : (r.nickname?.[0] || '?').toUpperCase()}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-display text-[.8rem] font-bold">{r.nickname}{mine && ' · ты'}</span>
        {r.title && <span className="flex items-center gap-1 truncate font-mono text-[.58rem] text-brass"><Crown size={9} />{r.title}</span>}
      </span>
      <span className="shrink-0 text-right">
        <span className="block font-display text-[.9rem] font-extrabold text-brass-hi">{Number(r[game]).toLocaleString('ru-RU')}</span>
        <span className="block font-mono text-[.52rem] uppercase text-faint">{unit}</span>
      </span>
    </div>
  )
})

export default function Leaderboard({ game }) {
  const uid = useAuth((s) => s.user?.id)
  const m = META[game]
  const { data, isLoading, error } = useQuery({
    queryKey: ['board', game],
    queryFn: () => topBoard(game, 12),
    staleTime: 30000,
  })
  if (!m) return null
  const Icon = m.icon
  return (
    <div className="surface rounded-lg p-5">
      <div className="mb-4 flex items-center gap-2">
        <Icon size={16} className={m.tint} />
        <h4 className="font-display text-[.92rem] font-extrabold">{m.title}</h4>
        <span className="ml-auto font-mono text-[.62rem] text-faint">топ-12</span>
      </div>
      {isLoading && <div className="py-8 text-center"><Loader2 size={20} className="mx-auto animate-spin text-faint" /></div>}
      {error && <div className="py-6 text-center text-[.8rem] text-crimson-hi">Лидерборд недоступен</div>}
      {!isLoading && !error && !(data || []).length && (
        <div className="py-6 text-center text-[.82rem] text-faint">Пока пусто. Сыграй — и займи первую строчку.</div>
      )}
      <div className="flex flex-col gap-2">
        {(data || []).map((r, i) => <Row key={r.user_id} r={r} i={i} game={game} mine={r.user_id === uid} unit={m.unit} />)}
      </div>
    </div>
  )
}