import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import {
  Dices, Wind, Beef, ChefHat, Coins, Trophy, Recycle, Gift, UserRound, ShoppingBag, ArrowRight, Trash2,
} from 'lucide-react'
import { useArcade, fmtMs } from '@/store/useArcade'
import { ACHIEVEMENTS } from '@/data/arcade'
import { sfxArcade } from '@/lib/arcadeAudio'
import { Button, Card, Chip, SectionHead } from '@/components/ui'
import { cn } from '@/lib/utils'
import CasinoGame from './CasinoGame'
import FlappyGame from './FlappyGame'
import ClickerGame from './ClickerGame'
import MgbGame from './MgbGame'
import './arcade.css'
import Leaderboard from '@/features/leaderboard/Leaderboard'

const GAMES = [
  { id: 'casino', label: 'Казино Василича', sub: 'Слоты, титулы, темы', icon: Dices, accent: 'brass' },
  { id: 'flappy', label: 'Полёт Царевны', sub: 'Аркада на реакцию', icon: Wind, accent: 'rose' },
  { id: 'clicker', label: 'Кликер Бобнита', sub: '7 стадий эволюции', icon: Beef, accent: 'crimson' },
  { id: 'mgb', label: 'Мой голодный Бобнит', sub: 'Жесты и сборка', icon: ChefHat, accent: 'plum' },
]
const ACC = {
  brass: ['text-brass-hi', 'border-brass/55', 'bg-brass/12'],
  rose: ['text-rose-hi', 'border-rose/55', 'bg-rose/12'],
  crimson: ['text-crimson-hi', 'border-crimson/55', 'bg-crimson/12'],
  plum: ['text-plum-hi', 'border-plum/55', 'bg-plum/12'],
}

export default function ArcadePage() {
  const a = useArcade()
  const navigate = useNavigate()
  const [game, setGame] = useState('casino')
  const [claimLeft, setClaimLeft] = useState(() => useArcade.getState().claimLeft())

  useEffect(() => {
    const t = setInterval(() => setClaimLeft(useArcade.getState().claimLeft()), 1000)
    return () => clearInterval(t)
  }, [])

  const gotArcade = a.achievements.filter((id) => ACHIEVEMENTS.some((x) => x.id === id)).length

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-24 sm:px-6">
      <section className="py-10">
        <SectionHead
          eyebrow="аркадный зал"
          title="Четыре игры, одна экономика"
          sub="Фишки крутятся здесь, а тратятся в Магазине. Все награды, титулы и темы теперь живут в Профиле."
          right={
            <div className="flex flex-wrap items-center gap-2">
              <div className="arc-chip-hud">
                <Coins size={22} className="text-brass-hi" />
                <div>
                  <div className="font-display text-xl leading-none font-extrabold text-brass-hi">{a.chips}</div>
                  <div className="font-mono text-[.6rem] tracking-wider text-faint uppercase">фишек</div>
                </div>
              </div>
              <Chip className="border-line text-muted"><Trash2 size={11} />мусор {a.junk}</Chip>
              <Chip className="border-brass/45 text-brass-hi"><Trophy size={11} />{gotArcade}/{ACHIEVEMENTS.length}</Chip>
            </div>
          }
        />

        <Card className="mb-5 flex flex-wrap items-center gap-3 p-3">
          <Button variant="ghost" className="!py-2 !text-[.74rem]" disabled={claimLeft > 0}
            onClick={() => {
              const r = useArcade.getState().claimFree()
              if (r.ok) { sfxArcade.coin(); toast.success('+10 фишек', { description: 'Следующий бонус через 3 часа.' }) }
              setClaimLeft(useArcade.getState().claimLeft())
            }}>
            <Gift size={14} /> {claimLeft > 0 ? `Бонус через ${fmtMs(claimLeft)}` : 'Забрать 10 фишек'}
          </Button>
          <Button variant="ghost" className="!py-2 !text-[.74rem]" disabled={a.junk < 10}
            onClick={() => { if (useArcade.getState().recycle()) { sfxArcade.coin(); toast.success('10 мусора → 5 фишек') } }}>
            <Recycle size={14} /> Переработать мусор ({a.junk}/10)
          </Button>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button variant="brass" className="!py-2 !text-[.74rem]" onClick={() => navigate('/shop')}>
              <ShoppingBag size={14} /> В магазин
            </Button>
            <Button variant="ghost" className="!py-2 !text-[.74rem]" onClick={() => navigate('/profile')}>
              <UserRound size={14} /> Профиль <ArrowRight size={13} />
            </Button>
          </div>
        </Card>

        <div className="mb-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {GAMES.map((g) => {
            const [t, b, bg] = ACC[g.accent]
            const on = game === g.id
            return (
              <button key={g.id} onClick={() => { setGame(g.id); sfxArcade.tick() }} className={cn('arc-tab', on && 'is-on')}>
                <span className={cn('grid size-10 shrink-0 place-items-center rounded-md border', on ? cn(b, bg, t) : 'border-line bg-raised text-faint')}>
                  <g.icon size={18} />
                </span>
                <span className="min-w-0">
                  <span className={cn('block truncate font-display text-[.8rem] font-extrabold', on ? t : 'text-text')}>{g.label}</span>
                  <span className="mt-0.5 block truncate font-mono text-[.6rem] text-faint">{g.sub}</span>
                </span>
              </button>
            )
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={game} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            transition={{ duration: .28 }}>
            {game === 'casino' && <CasinoGame />}
            {game === 'flappy' && <FlappyGame />}
            {game === 'clicker' && <ClickerGame />}
            {game === 'mgb' && <MgbGame />}
          </motion.div>
        </AnimatePresence>

        {game !== 'casino' && (
          <div className="mt-6">
            <Leaderboard game={game === 'flappy' ? 'flappy' : game === 'clicker' ? 'clicker' : 'mgb'} />
          </div>
        )}

        <Card className="mt-6 flex flex-wrap items-center gap-4 p-5">
          <div className="grid size-11 shrink-0 place-items-center rounded-md border border-brass/50 bg-brass/12 text-brass-hi">
            <Trophy size={19} />
          </div>
          <div className="min-w-[200px] flex-1">
            <div className="font-display text-[.92rem] font-extrabold">Все награды переехали в Профиль</div>
            <p className="mt-1 text-[.82rem] text-muted">
              Достижения со всего сайта, титулы, темы и секретные рецепты — в одном месте.
            </p>
          </div>
          <Button onClick={() => navigate('/profile')}>Открыть профиль <ArrowRight size={15} /></Button>
        </Card>
      </section>
    </div>
  )
}