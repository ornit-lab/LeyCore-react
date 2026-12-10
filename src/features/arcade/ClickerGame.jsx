import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { 
  Beef, Zap, Flame, Trophy, Coins, Check, Lock, 
  BookOpen, X, ShoppingCart
} from 'lucide-react'
import {
  useArcade, fmtMs, clickPowerOf, CRIT_BONUS, STREAK_MAX,
} from '@/store/useArcade'
import { CLICKER_STAGES, CLICKER_MILESTONES } from '@/data/arcade'
import { sfxArcade } from '@/lib/arcadeAudio'
import { asset } from '@/lib/asset'
import { BobnitImg, CLICKER_SRC } from './bobnitArt'
import { Button, Chip } from '@/components/ui'
import { cn } from '@/lib/utils'
import './arcade.css'

// === ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ===
const stageOf = (n) => {
  let s = 0
  CLICKER_STAGES.forEach((st, i) => { if (n >= st.at) s = i })
  return s
}

/* === НАГРАДЫ КЛИКЕР-ПАССА ===
   Пороги CLICKER_MILESTONES + достижения кликера. Функция вызывается на клике,
   по таймеру (автокликер/оффлайн-докрутка) и при монтировании, поэтому награду
   нельзя «потерять». Повторная выдача защищена в сторе (clickerClaimed/recipes/titles). */
const PASS_FIRST_AT = CLICKER_MILESTONES[0]?.at ?? 1000

const claimPassRewards = (balance) => {
  if (!(balance >= PASS_FIRST_AT)) return []
  const st = useArcade.getState()
  const rewards = []

  CLICKER_MILESTONES.forEach((m) => {
    if (balance < m.at) return
    const got = st.claimMilestone(m.at, balance)
    if (got) rewards.push(got.label)
  })

  // Достижения кликера + рецепт «Сопли динозавра» (раньше жили здесь же)
  if (balance >= 5000 && st.grantRecipe('dino-snot')) rewards.push('рецепт «Сопли динозавра»')
  if (balance >= 5000 && st.unlock('click5000')) rewards.push('«Секретный рецепт» (+50 фишек)')
  if (balance >= 10000 && st.unlock('click10k')) rewards.push('«10.000 кликов»')
  if (balance >= 50000 && st.unlock('click50k')) rewards.push('«50.000 кликов» (+50 фишек)')

  return rewards
}

const grantPassRewards = (balance) => {
  const rewards = claimPassRewards(balance)
  if (!rewards.length) return rewards
  sfxArcade.stageUp()
  if (rewards.length === 1) {
    toast.success('Кликер-пасс: награда!', { description: rewards[0] })
  } else {
    // Компенсация старых сейвов: не спамим пачкой тостов
    toast.success(`Кликер-пасс: +${rewards.length} наград`, { description: rewards.join(' · ') })
  }
  return rewards
}

// Форматирование больших чисел (чтобы не ломались)
const fmtNum = (n) => {
  if (!Number.isFinite(n)) return '—'
  if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1) + 'B'
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(2) + 'M'
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K'
  return Math.floor(n).toLocaleString('ru-RU')
}

const BOOSTER_PRICES = {
  membrane: [10000, 20000],
  enzyme: [100, 200, 1000, 2000],
  crit: [10000, 20000, 40000], // цены растут с уровнем (было 10000 → 5000 → 10000)
  parasite: 50000,
}

const BOOSTER_ICONS = {
  membrane: asset('/icons/membrane.png'),
  enzyme: asset('/icons/enzyme.png'),
  crit: asset('/icons/crit.png'),
  parasite: asset('/icons/parasite.png'),
}

// Страница комикса: если файла нет в public/ — не показываем «битую» картинку
const ComicPage = ({ index }) => {
  const [broken, setBroken] = useState(false)
  const [loaded, setLoaded] = useState(false)
  if (broken) {
    return (
      <div className="w-full max-w-[400px] aspect-[3/4] grid place-items-center rounded-xl border border-dashed border-line bg-raised px-6 text-center">
        <p className="font-mono text-[.7rem] leading-relaxed text-faint">
          Страница {index} не загрузилась.<br />Положи файл в public/comix{index}.webp
        </p>
      </div>
    )
  }
  return (
    <img
      src={asset(`/comix${index}.webp`)}
      alt={`Комикс страница ${index}`}
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setBroken(true)}
      className={cn(
        'w-full max-w-[400px] rounded-xl border border-line shadow-2xl transition-opacity duration-300',
        loaded ? 'opacity-100' : 'opacity-0',
      )}
    />
  )
}

const COMIC_PAGES = 3

export default function ClickerGame() {
  const a = useArcade()
  const [count, setCount] = useState(() => useArcade.getState().clickerCount)
  const [fx, setFx] = useState([])
  const [boostLeft, setBoostLeft] = useState(0)
  const [stageUp, setStageUp] = useState(null)
  const [showShop, setShowShop] = useState(false)
  const [showTransition, setShowTransition] = useState(false)
  const [showComic, setShowComic] = useState(false)
  const [comicPage, setComicPage] = useState(0)
  const [comicIntro, setComicIntro] = useState(false) // комикс как часть перехода: нельзя закрыть, только «Принять форму»
  const [videoOk, setVideoOk] = useState(true)
  const [streakDisplay, setStreakDisplay] = useState(() => useArcade.getState().streak)
  
  const countRef = useRef(count)
  const stageRef = useRef(stageOf(count))
  const lastClick = useRef(0)
  const warns = useRef(0)
  const areaRef = useRef(null)
  const fxId = useRef(0)
  const alive = useRef(true)
  const clickCountRef = useRef(0)
  const blockedRef = useRef(false)  // идёт интро-цепочка: видео/комикс — клики не считаются
  const pauseRef = useRef(false)    // пауза серии: оверлеи/скрытая вкладка
  const boostUiAt = useRef(0)       // троттлинг обновления остатка временного бустера

  const stage = stageOf(count)
  const isSecondDim = a.secondDimensionUnlocked
  const factor = boostLeft > 0 ? (a.boostKind === 3 ? 3 : 2) : 1

  // Конец видео (или «Пропустить») — открываем комикс. Мир ещё НЕ открыт:
  // клики/автокликер заблокированы, пока игрок не нажмёт «Принять новую форму».
  const finishTransition = useCallback(() => {
    setShowTransition(false)
    setComicPage(0)
    setComicIntro(true)
    setShowComic(true)
  }, [])

  const closeComic = useCallback(() => {
    setShowComic(false)
    setComicIntro(false)
    setComicPage(0)
  }, [])

  // «Принять новую форму» — открывает второе измерение и запускает набор на новых стадиях
  const acceptNewForm = useCallback(() => {
    const st = useArcade.getState()
    const firstTime = !st.secondDimensionUnlocked
    closeComic()
    if (!firstTime) return
    st.unlockSecondDimension()
    st.markSecondDimIntroSeen()
    sfxArcade.stageUp()
    toast.success('🌌 ДОБРО ПОЖАЛОВАТЬ ВО ВТОРОЕ ИЗМЕРЕНИЕ!', {
      description: 'Бустеры сброшены, клики сохранены. Базовый клик 1.4 — вперёд!',
    })
  }, [closeComic])

  // Интро-цепочка (видео → комикс) блокирует набор кликов
  useEffect(() => { blockedRef.current = showTransition || showComic }, [showTransition, showComic])
  // Пока открыт оверлей/магазин — серию не сбрасываем, иначе шкала «падает» сама
  useEffect(() => { pauseRef.current = showTransition || showComic || showShop }, [showTransition, showComic, showShop])
  // Предзагрузка страниц комикса: листание без белых вспышек
  useEffect(() => {
    if (!showTransition) return undefined
    for (let i = 1; i <= COMIC_PAGES; i += 1) {
      const img = new Image()
      img.src = asset(`/comix${i}.webp`)
    }
    return undefined
  }, [showTransition])

  // === ЭФФЕКТЫ ===
  useEffect(() => {
    alive.current = true
    
    const offlineClicks = useArcade.getState().calculateOfflineProgress()
    if (offlineClicks > 0) {
      const next = countRef.current + offlineClicks
      countRef.current = next
      setCount(next)
      toast.success(`Бобнит жрал пока тебя не было! 🍔`, { description: `+${offlineClicks.toLocaleString('ru-RU')} кликов` })
    }
    useArcade.setState({ lastOnlineAt: Date.now() })

    // Компенсация: добираем награды пасса за клики, набранные до фикса/оффлайн
    grantPassRewards(countRef.current)

    const commit = setInterval(() => {
      const state = useArcade.getState()
      // Пишем в стор только при реальном изменении: не дёргаем persist/синк 10 раз в секунду
      if (state.clickerCount !== Math.round(countRef.current)) state.setClickerCount(countRef.current)

      const now = Date.now()
      // Остаток временного бустера обновляем 2 раза в секунду: меньше ре-рендеров — шкала не дрожит
      if (now - boostUiAt.current >= 500) {
        boostUiAt.current = now
        setBoostLeft(Math.max(0, state.boostUntil - now))
      }
      if (state.boostUntil <= now && state.boostKind) state.clearBoost()

      // Серию сбрасываем только когда игрок реально «остыл»: оверлеи и скрытая вкладка её не ломают
      if (!pauseRef.current && !document.hidden && now - state.lastClickTime > 5000 && state.streak > 0) {
        state.resetStreak()
      }

      // Автокликер тоже двигает прогресс — проверяем пороги пасса (во время интро не начисляем)
      if (!blockedRef.current) grantPassRewards(countRef.current)
    }, 100)

    const autoClick = setInterval(() => {
      if (blockedRef.current) return // идёт видео/комикс — мембрана ждёт
      const state = useArcade.getState()
      if (state.boosterLevels.membrane > 0) {
        const isLevel2 = state.boosterLevels.membrane === 2
        const gain = isLevel2 ? 1 : 0.5
        countRef.current += gain
        setCount(countRef.current)
      }
    }, 1000)

    return () => {
      alive.current = false
      clearInterval(commit)
      clearInterval(autoClick)
      useArcade.getState().setClickerCount(countRef.current)
      useArcade.setState({ lastOnlineAt: Date.now() })
    }
  }, [])

  // Подписка: серия для шкалы (только при реальном изменении) + подхват внешних
  // изменений баланса (покупка/синхронизация). Автоклик сюда не «долетает».
  useEffect(() => {
    let lastStreak = useArcade.getState().streak
    const unsubscribe = useArcade.subscribe((state) => {
      if (state.streak !== lastStreak) {
        lastStreak = state.streak
        setStreakDisplay(state.streak)
      }
      // countRef — быстрый локальный аккумулятор; расхождение больше 1 клика
      // означает, что баланс изменили извне (покупка / синхронизация).
      if (Math.abs(state.clickerCount - countRef.current) > 1) {
        countRef.current = state.clickerCount
        setCount(state.clickerCount)
        stageRef.current = stageOf(state.clickerCount)
      }
    })
    return () => unsubscribe()
  }, [])

  // Страховка: если видео нет/не поддержано — не держим игрока в оверлее
  // (при рабочем видео переход завершится по onEnded, длительность может быть любой)
  useEffect(() => {
    if (!showTransition || videoOk) return undefined
    const t = setTimeout(finishTransition, 6000)
    return () => clearTimeout(t)
  }, [showTransition, videoOk, finishTransition])

  // Листание комикса с клавиатуры (←/→) и Esc для режима просмотра
  useEffect(() => {
    if (!showComic) return undefined
    const onKey = (e) => {
      if (e.key === 'ArrowRight') setComicPage((p) => Math.min(COMIC_PAGES - 1, p + 1))
      else if (e.key === 'ArrowLeft') setComicPage((p) => Math.max(0, p - 1))
      else if (e.key === 'Escape' && !comicIntro) closeComic()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showComic, comicIntro, closeComic])

  // === ОБРАБОТКА КЛИКА ===
  const onClick = (e) => {
    if (blockedRef.current) return // идёт интро (видео/комикс) — набор ещё не начался
    const now = Date.now()
    if (now - lastClick.current < 70) {
      warns.current++
      if (warns.current === 14) toast.error('Бобнит щёлкает перчаткой', { description: 'Слишком быстрые клики не считаются.' })
      if (warns.current > 14) return
    } else warns.current = 0
    lastClick.current = now

    const state = useArcade.getState()
    // Множитель берём из свежего состояния: бустер мог истечь между рендерами
    const liveFactor = state.boostUntil > now ? (state.boostKind === 3 ? 3 : 2) : 1
    let clickValue = clickPowerOf({
      isSecondDim: state.secondDimensionUnlocked,
      enzyme: state.boosterLevels.enzyme,
      streak: state.streak,
      factor: liveFactor,
    })

    clickCountRef.current += 1
    let isCrit = false
    if (state.boosterLevels.crit > 0 && clickCountRef.current % 10 === 0) {
      const critBonus = CRIT_BONUS[state.boosterLevels.crit] || 0
      clickValue += critBonus
      isCrit = true
    }

    // Паразитический симбиоз: +1% к каждому клику
    if (state.boosterLevels.parasite) {
      clickValue += clickValue * 0.01
    }

    clickValue = Math.max(0.1, clickValue)

    state.updateStreak()
    // state — снимок, снятый до updateStreak(), поэтому серию читаем заново
    setStreakDisplay(useArcade.getState().streak)
    const next = countRef.current + clickValue
    countRef.current = next
    setCount(next)
    sfxArcade.chomp()

    // Награды кликер-пасса выдаём сразу при пересечении порога
    grantPassRewards(next)

    const rect = areaRef.current?.getBoundingClientRect()
    if (rect) {
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      const id = ++fxId.current
      const sparks = Array.from({ length: 6 }, (_, i) => ({
        id: `${id}s${i}`, x, y,
        dx: (Math.random() - .5) * 90, dy: -20 - Math.random() * 60,
        color: isCrit ? '#FF0055' : ['#D9A94F', '#C8628A', '#B03A4C'][i % 3],
      }))
      setFx((p) => [...p.slice(-24), { id, kind: 'num', x, y, val: `+${clickValue.toFixed(1)}`, isCrit }, ...sparks.map(s => ({ ...s, kind: 'spark' }))])
      setTimeout(() => { if (alive.current) setFx((p) => p.filter((f) => f.id !== id && !String(f.id).startsWith(`${id}s`))) }, 900)
    }

    const ns = stageOf(next)
    if (ns !== stageRef.current) {
      stageRef.current = ns
      sfxArcade.stageUp()
      setStageUp(CLICKER_STAGES[ns])
      setTimeout(() => { if (alive.current) setStageUp(null) }, 2600)
    }

    if (next >= 30000 && !useArcade.getState().secondDimensionUnlocked && !showTransition && !showComic) {
      setShowTransition(true)
    }
  }

  const buyBoosterHandler = (type, cost) => {
    const st = useArcade.getState()
    const price = Math.round(Number(cost))
    if (!Number.isFinite(price) || price <= 0) return

    // 1) Фиксируем накопленные клики в сторе — иначе коммит через 100 мс вернёт старый баланс
    st.setClickerCount(countRef.current)

    if (!st.buyBooster(type, price)) {
      toast.error('Не хватает бургеров!', { description: `Нужно ${price.toLocaleString('ru-RU')} бургеров.` })
      return
    }

    // 2) Баланс уже списан в сторе — переносим его в локальный счётчик,
    // иначе следующая коммит-запись «вернёт» потраченное.
    const next = useArcade.getState().clickerCount
    countRef.current = next
    setCount(next)
    stageRef.current = stageOf(next) // чтобы не всплыло ложное «эволюция» после отката стадии
    sfxArcade.coin()
    toast.success('Бустер куплен!', { description: 'Бобнит стал ещё сильнее.' })
  }

  const buyTempBoost = (kind, cost, sec) => {
    if (useArcade.getState().buyBoost(kind, cost, sec * 1000)) {
      sfxArcade.coin()
      setBoostLeft(sec * 1000)
      toast.success(`Множитель x${kind} активен`, { description: `${sec} секунд мясного угара.` })
    } else toast.error('Не хватает фишек', { description: `Нужно ${cost} фишек.` })
  }

  // === РЕНДЕР МАГАЗИНА (МОДАЛКА) ===
  const renderShopModal = () => {
    // Берём реактивные значения из подписки, а не разовый getState()
    const bl = a.boosterLevels
    const balance = a.clickerCount
    
    const BoosterRow = ({ iconSrc, name, desc, level, maxLevel, price, onClick }) => {
      const isMax = level >= maxLevel
      // Проверяем баланс бургеров (кликов)
      const canAfford = Number.isFinite(price) && balance >= price
      
      return (
        <button 
          onClick={onClick} 
          disabled={isMax || !canAfford}
          className={cn('w-full flex items-center gap-3 p-3 rounded-lg border transition text-left', 
            isMax || !canAfford ? 'border-line bg-raised opacity-50 cursor-not-allowed' : 'border-line bg-raised hover:border-brass/50')}
        >
          <img src={iconSrc} alt={name} className="w-12 h-12 object-contain shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="font-display text-sm font-bold truncate">{name} <span className="text-faint font-normal">Ур. {level}/{maxLevel}</span></div>
            <div className="text-xs text-faint mt-0.5 line-clamp-2">{isMax ? 'МАКСИМУМ' : desc}</div>
          </div>
          {!isMax && (
            <div className="font-mono text-sm text-crimson-hi font-semibold shrink-0 flex items-center gap-1">
              {fmtNum(price)} 🍔
            </div>
          )}
        </button>
      )
    }

    return (
      <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 backdrop-blur-sm p-4" onClick={() => setShowShop(false)}>
        <div className="bg-ink border border-line rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-display text-2xl font-extrabold">Магазин мутаций</h2>
            <button onClick={() => setShowShop(false)} className="text-faint hover:text-text p-2">
              <X size={24} />
            </button>
          </div>
          
          {/* Подсказка про валюту */}
          <div className="mb-6 p-3 rounded-lg bg-crimson/10 border border-crimson/30 flex items-start gap-2">
             <Beef size={16} className="text-crimson-hi shrink-0 mt-0.5" />
             <div className="text-xs text-crimson-hi">
               <strong>Валюта:</strong> Бургеры (клики). Покупая бустеры, ты тратишь прогресс эволюции, но ускоряешь развитие!
             </div>
          </div>

          <div className="space-y-3">
            <BoosterRow 
              iconSrc={BOOSTER_ICONS.membrane} name="Мембрана всасывания" desc="Автокликер (работает оффлайн до 100к)" 
              level={bl.membrane} maxLevel={2} price={BOOSTER_PRICES.membrane[bl.membrane]} 
              onClick={() => buyBoosterHandler('membrane', BOOSTER_PRICES.membrane[bl.membrane])} 
            />
            <BoosterRow 
              iconSrc={BOOSTER_ICONS.enzyme} name="Кислотный фермент" desc="Базовый клик +0.2 / +0.5 / +1.0 / +2.0" 
              level={bl.enzyme} maxLevel={4} price={BOOSTER_PRICES.enzyme[bl.enzyme]} 
              onClick={() => buyBoosterHandler('enzyme', BOOSTER_PRICES.enzyme[bl.enzyme])} 
            />
            <BoosterRow 
              iconSrc={BOOSTER_ICONS.crit} name="Критический укус" desc="Каждый 10-й клик даёт бонус" 
              level={bl.crit} maxLevel={3} price={BOOSTER_PRICES.crit[bl.crit]} 
              onClick={() => buyBoosterHandler('crit', BOOSTER_PRICES.crit[bl.crit])} 
            />
            <BoosterRow 
              iconSrc={BOOSTER_ICONS.parasite} name="Паразитический симбиоз" desc="+1% к силе каждого твоего клика" 
              level={bl.parasite ? 1 : 0} maxLevel={1} price={BOOSTER_PRICES.parasite} 
              onClick={() => buyBoosterHandler('parasite', BOOSTER_PRICES.parasite)} 
            />
          </div>

          {/* Временные бустеры остаются за ФИШКИ, как в ТЗ */}
          <div className="mt-8">
            <div className="font-display text-lg font-bold mb-3 text-brass-hi">Временные бустеры (за фишки)</div>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => buyTempBoost(2, 5, 30)} disabled={boostLeft > 0 || a.chips < 5} 
                className={cn('flex flex-col items-center gap-2 p-4 rounded-lg border transition',
                  boostLeft > 0 || a.chips < 5 ? 'border-line bg-raised opacity-50 cursor-not-allowed' : 'border-line bg-raised hover:border-brass/50')}>
                <Zap size={32} className="text-brass-hi" />
                <div className="font-display font-bold">x2 Бустер</div>
                <div className="text-xs text-faint">30 секунд</div>
                <div className="font-mono text-sm text-brass-hi">5 фишек</div>
              </button>
              <button onClick={() => buyTempBoost(3, 7, 20)} disabled={boostLeft > 0 || a.chips < 7}
                className={cn('flex flex-col items-center gap-2 p-4 rounded-lg border transition',
                  boostLeft > 0 || a.chips < 7 ? 'border-line bg-raised opacity-50 cursor-not-allowed' : 'border-line bg-raised hover:border-brass/50')}>
                <Flame size={32} className="text-rose-hi" />
                <div className="font-display font-bold">x3 Бустер</div>
                <div className="text-xs text-faint">20 секунд</div>
                <div className="font-mono text-sm text-brass-hi">7 фишек</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // === РЕНДЕР КОМИКСА (с листанием страниц) ===
  const renderComic = () => {
    const last = COMIC_PAGES - 1
    const atEnd = comicPage >= last
    return (
      <div
        className="fixed inset-0 z-50 grid place-items-center bg-black/90 backdrop-blur-md p-4"
        onClick={() => { if (!comicIntro) closeComic() }}
      >
        <div
          className="bg-ink border border-line rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-hidden flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-2 px-5 pt-4">
            <h2 className="font-display text-lg font-extrabold sm:text-2xl">История Пожирателя</h2>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[.66rem] text-faint">{comicPage + 1} / {COMIC_PAGES}</span>
              {!comicIntro && (
                <button onClick={closeComic} className="text-faint hover:text-text p-2" aria-label="Закрыть комикс">
                  <X size={22} />
                </button>
              )}
            </div>
          </div>

          <div className="overflow-y-auto px-5 py-3">
            <p className="mb-3 text-center text-sm text-muted">Как Бобнит сожрал своё измерение и стал тем, кто он есть.</p>
            <div className="flex justify-center">
              <ComicPage key={comicPage} index={comicPage + 1} />
            </div>
          </div>

          {/* Точки-индикаторы страниц */}
          <div className="flex items-center justify-center gap-1.5 pb-3">
            {Array.from({ length: COMIC_PAGES }, (_, i) => (
              <button
                key={i}
                onClick={() => setComicPage(i)}
                aria-label={`Страница ${i + 1}`}
                className={cn('h-1.5 rounded-full transition-all', i === comicPage ? 'w-6 bg-brass' : 'w-1.5 bg-line hover:bg-brass/50')}
              />
            ))}
          </div>

          <div className="flex items-center gap-2 border-t border-line px-5 py-4">
            <Button
              variant="ghost"
              className="!py-2 !text-[.74rem]"
              disabled={comicPage === 0}
              onClick={() => setComicPage((p) => Math.max(0, p - 1))}
            >
              ← Назад
            </Button>
            {atEnd ? (
              comicIntro
                ? <Button variant="brass" className="ml-auto" onClick={acceptNewForm}>Принять новую форму</Button>
                : <Button variant="brass" className="ml-auto" onClick={closeComic}>Закрыть комикс</Button>
            ) : (
              <Button
                variant="brass"
                className="ml-auto !py-2 !text-[.74rem]"
                onClick={() => setComicPage((p) => Math.min(last, p + 1))}
              >
                Далее →
              </Button>
            )}
          </div>
        </div>
      </div>
    )
  }

  const seg = (() => {
    const idx = CLICKER_MILESTONES.findIndex((m) => count < m.at)
    if (idx === -1) return { pct: 100, label: 'МАКС', next: null }
    const prev = idx === 0 ? 0 : CLICKER_MILESTONES[idx - 1].at
    const m = CLICKER_MILESTONES[idx]
    return { pct: ((count - prev) / (m.at - prev)) * 100, label: fmtNum(m.at), next: m }
  })()

  // Округляем до 0.1%: иначе стрелка «дрожит» от микроколебаний серии
  const hungerPercent = Math.min(100, Math.round((streakDisplay / STREAK_MAX) * 1000) / 10)
  // Сила клика с учётом серии и активного временного бустера
  const clickPowerNow = clickPowerOf({
    isSecondDim,
    enzyme: a.boosterLevels.enzyme,
    streak: streakDisplay,
    factor,
  })

  return (
    <div className="arc-cabinet">
      <div className="arc-trim" />
      
      <div className="p-5 sm:p-6">
        {/* ЗАГОЛОВОК */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Chip className={cn("border-crimson/50", isSecondDim && "!border-plum/50 !text-plum-hi")}>
              <Beef size={11} /> {isSecondDim ? 'ВТОРОЕ ИЗМЕРЕНИЕ' : 'кликер бобнита'}
            </Chip>
            <h3 className="mt-2.5 font-display text-xl font-extrabold sm:text-2xl">
              {isSecondDim ? 'Пожри эту реальность' : 'Накачай Бобнита бургерами'}
            </h3>
          </div>
          <div className="flex items-center gap-3">
            <div className="arc-chip-hud">
              <Coins size={18} className="text-brass-hi" />
              <span className="font-display text-base font-extrabold text-brass-hi">{a.chips}</span>
            </div>
            {/* КНОПКА КОМИКСА (только после 30к) */}
            {isSecondDim && (
              <button 
                onClick={() => { setComicPage(0); setComicIntro(false); setShowComic(true) }}
                className="w-11 h-11 grid place-items-center rounded-lg border border-line bg-raised hover:border-plum/50 transition"
                title="Комикс"
              >
                <BookOpen size={18} className="text-plum-hi" />
              </button>
            )}
          </div>
        </div>

        {/* ГЛАВНЫЙ LAYOUT: БОБНИТ + САЙДБАР */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5">
          {/* ЛЕВАЯ ЧАСТЬ: БОБНИТ */}
          <div>
            <div ref={areaRef} className="arc-clicker-stage relative" onPointerDown={onClick}>
              {/* ШКАЛА ОБЖОРСТВА (КАПСУЛА С ГРАДИЕНТОМ) */}
<div className={cn(
  "arc-hunger-meter",
  streakDisplay > 300 && "is-hot",
  streakDisplay >= 800 && "is-max"
)}>
  {/* Градиентный фон */}
  <div className="arc-hunger-gradient" />
  
  {/* Засечки */}
  <div className="arc-hunger-tick" style={{ bottom: '0%' }} />
  <div className="arc-hunger-tick" style={{ bottom: '37.5%' }} />
  <div className="arc-hunger-tick" style={{ bottom: '100%' }} />
  
  {/* Стрелка-указатель */}
  <div 
    className={cn(
      "arc-hunger-needle",
      hungerPercent < 37.5 && "in-green",
      hungerPercent >= 37.5 && hungerPercent < 100 && "in-yellow",
      hungerPercent >= 100 && "in-red"
    )} 
    style={{ bottom: `${hungerPercent}%` }}
  >
    <div className="arc-hunger-arrow" />
    {/* Шлейф движения */}
    <div className="arc-hunger-trail" />
  </div>
</div>

              <BobnitImg 
                src={CLICKER_SRC[stage]} 
                stage={stage} 
                alt={CLICKER_STAGES[stage].name}
                className="block w-full h-auto select-none pointer-events-none" 
              />
              
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/80 to-transparent p-4 pt-12">
                <div className="font-mono text-[.62rem] tracking-wider text-brass uppercase">
                  стадия {stage + 1} / {CLICKER_STAGES.length} {isSecondDim && '🌌'}
                </div>
                <div className="font-display text-base font-extrabold text-brass-hi">{CLICKER_STAGES[stage].name}</div>
                <div className="mt-1 font-display text-2xl font-extrabold">
                  {Math.floor(count).toLocaleString('ru-RU')} 
                  <span className="text-sm text-muted"> {isSecondDim ? 'душ' : 'бургеров'}</span>
                </div>
                <div className="mt-1 font-mono text-[.7rem] text-faint">
                  Серия: {Math.round(streakDisplay)} 🔥 (ручные клики) | Сила клика: {clickPowerNow.toFixed(1)}
                </div>
              </div>

              {/* FX */}
              {fx.map((f) => f.kind === 'num' ? (
                <span key={f.id} className={cn("arc-float-num text-lg", f.isCrit && "!text-rose-hi !text-2xl")} style={{ left: f.x, top: f.y }}>{f.val}{f.isCrit && ' КРИТ!'}</span>
              ) : (
                <i key={f.id} className="arc-spark" style={{
                  left: f.x, top: f.y, width: 6, height: 6, background: f.color,
                  '--dx': `${f.dx}px`, '--dy': `${f.dy}px`,
                }} />
              ))}

              {/* ЭВОЛЮЦИЯ */}
              <AnimatePresence>
                {stageUp && (
                  <motion.div initial={{ opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                    className="pointer-events-none absolute inset-0 grid place-items-center bg-ink/70 backdrop-blur-sm">
                    <div className="text-center">
                      <div className="font-mono text-[.66rem] tracking-[.2em] text-brass uppercase">эволюция</div>
                      <div className="mt-2 font-display text-2xl font-extrabold text-brass-hi">{stageUp.name}</div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* ОПИСАНИЕ СТАДИИ */}
            <p className="mt-3 text-[.85rem] leading-relaxed text-muted italic">{CLICKER_STAGES[stage].story}</p>

        {/* КНОПКА МАГАЗИНА (КОМПАКТНАЯ) */}
<button 
  onClick={() => setShowShop(true)}
  className="mt-4 w-full flex items-center gap-3 rounded-xl border border-line bg-raised hover:border-crimson/50 transition px-4 py-3 group"
>
  <div className="w-9 h-9 grid place-items-center rounded-lg bg-crimson/15 group-hover:bg-crimson/25 transition shrink-0">
    <ShoppingCart size={18} className="text-crimson-hi" />
  </div>
  <div className="text-left min-w-0 flex-1">
    <div className="font-display text-sm font-bold truncate">Магазин мутаций</div>
  </div>
  <div className="flex items-center gap-1.5 shrink-0 bg-ink/50 px-2 py-1 rounded-md border border-line">
    <Beef size={14} className="text-crimson-hi" />
    <span className="font-mono text-sm font-bold text-crimson-hi">{fmtNum(a.clickerCount)}</span>
  </div>
</button>

            {/* АКТИВНЫЙ БУСТЕР (если есть) */}
            {boostLeft > 0 && (
              <div className="mt-3 flex items-center gap-2 rounded-md border border-brass/50 bg-brass/12 px-3 py-2 font-mono text-[.72rem] text-brass-hi">
                <Flame size={13} /> Активен x{factor} · осталось {fmtMs(boostLeft)}
              </div>
            )}
          </div>

          {/* ПРАВАЯ ЧАСТЬ: САЙДБАР */}
          <div className="flex flex-col gap-4">
            {/* КЛИКЕР-ПАСС */}
            <div className="rounded-xl border border-rose/30 bg-rose/5 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-2 font-display text-[.8rem] font-extrabold text-rose-hi">
                  <Trophy size={13} /> Кликер-пасс
                </span>
                <span className="font-mono text-[.66rem] text-faint">до {seg.label}</span>
              </div>
              <div className="arc-pass-rail"><div className="arc-pass-fill" style={{ width: `${seg.pct}%` }} /></div>
              <div className="mt-1.5 font-mono text-[.6rem] text-faint">награды выдаются автоматически</div>
              <div className="mt-3 flex flex-col gap-1.5">
                {CLICKER_MILESTONES.map((m) => {
                  const got = a.clickerClaimed.includes(m.at)
                  const ready = !got && count >= m.at
                  return (
                    <div key={m.at} className={cn('flex items-center gap-2 rounded-md border px-2.5 py-1.5',
                      got ? 'border-ok/40 bg-ok/8' : ready ? 'border-brass/50 bg-brass/10' : 'border-line-soft bg-ink/40')}>
                      {got ? <Check size={12} className="shrink-0 text-ok" />
                        : ready ? <Trophy size={12} className="shrink-0 text-brass-hi" />
                          : <Lock size={12} className="shrink-0 text-faint" />}
                      <span className="w-16 shrink-0 font-mono text-[.64rem] text-faint whitespace-nowrap">{fmtNum(m.at)}</span>
                      <span className={cn('min-w-0 flex-1 truncate text-[.72rem]', got ? 'text-ok' : ready ? 'text-brass-hi' : 'text-muted')}>{m.label}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* ВСЕ СТАДИИ (без спойлеров) */}
            <div className="rounded-xl border border-line bg-ink/40 p-4">
              <div className="mb-2 font-mono text-[.66rem] tracking-wider text-faint uppercase">прогресс эволюции</div>
              <div className="flex flex-col gap-1.5 max-h-[400px] overflow-y-auto pr-1">
                {CLICKER_STAGES.map((s, i) => {
                  const isUnlocked = i <= stage
                  const isNext = i === stage + 1
                  const isFuture = i > stage + 1
                  
                  if (isFuture) return null // Скрываем будущие стадии
                  
                  return (
                    <div key={s.name} className={cn(
                      'flex items-center gap-2 text-[.76rem] rounded-md px-2 py-1',
                      i === stage ? 'bg-brass/10 text-brass-hi' : 
                      isNext ? 'text-muted border border-dashed border-line' : 
                      'text-faint'
                    )}>
                      <span className="w-14 shrink-0 font-mono text-[.62rem] whitespace-nowrap">{fmtNum(s.at)}</span>
                      <span className="truncate flex-1">
                        {isUnlocked ? s.name : (isNext ? '??? следующая цель' : '???')}
                      </span>
                      {i === stage && <span className="ml-auto font-mono text-[.6rem] text-brass-hi">сейчас</span>}
                      {isNext && <span className="ml-auto font-mono text-[.6rem] text-faint">след.</span>}
                      {isUnlocked && i !== stage && <Check size={10} className="shrink-0 text-ok ml-auto" />}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* МОДАЛКА МАГАЗИНА */}
      {showShop && renderShopModal()}

      {/* МОДАЛКА КОМИКСА */}
      {showComic && renderComic()}

      {/* ОВЕРЛЕЙ ПЕРЕХОДА ВО ВТОРОЕ ИЗМЕРЕНИЕ */}
      <AnimatePresence>
        {showTransition && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-black/90 backdrop-blur-md p-4"
          >
            <div className="relative max-w-[500px] w-full aspect-square bg-ink rounded-2xl border border-plum/50 overflow-hidden flex flex-col items-center justify-center">
              {videoOk ? (
                <video
                  autoPlay
                  muted
                  playsInline
                  className="absolute inset-0 w-full h-full object-cover"
                  src={asset('/transition_video.mp4')}
                  onEnded={finishTransition}
                  onError={() => setVideoOk(false)}
                />
              ) : (
                <BobnitImg
                  src={CLICKER_SRC[CLICKER_SRC.length - 1]}
                  stage={CLICKER_STAGES.length - 1}
                  alt="Пожиратель измерений"
                  className="absolute inset-0 w-full h-full object-cover opacity-50"
                />
              )}
              <div className="relative z-10 text-center p-6 bg-black/60 rounded-xl">
                <h2 className="font-display text-3xl font-extrabold text-plum-hi mb-2">ИЗМЕРЕНИЕ РАЗОРВАНО</h2>
                <p className="text-muted mb-6">Бобнит поглощает реальность. Обратной дороги нет.</p>
                <Button variant="brass" onClick={finishTransition}>Дальше →</Button>
                <div className="mt-2 font-mono text-[.6rem] tracking-wider text-faint uppercase">после видео — история Пожирателя</div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}