import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import {
  UtensilsCrossed, Flame, Cloud, CakeSlice, Sparkles, Search, X, ArrowUpDown,
  Heart, ChefHat, Clock3, Zap, List, Eye, BookOpen, Star, ThumbsUp, ThumbsDown,
  ChevronDown, ChevronLeft, ChevronRight, Trophy, ArrowRight,
} from 'lucide-react'
import { DISHES, CATEGORIES, TOTAL_KCAL } from '@/data/dishes'
import { EXTRA_RECIPES } from '@/data/extraRecipes'
import { useArcade } from '@/store/useArcade'
import { dishArt, chefArt } from '@/lib/dishArt'
import { useMenu } from '@/store/useMenu'
import { useLeycore } from '@/store/useLeycore'
import { Button, Card, Chip, SectionHead } from '@/components/ui'
import { cn, sfx } from '@/lib/utils'
import { reducedMotion } from '@/lib/perf'
import { asset } from '@/lib/asset'
import Portal from '@/components/Portal'
import DishCard from './DishCard'
import './menu.css'

const CAT_ICON = { all: Sparkles, heavy: Flame, cloud: Cloud, dessert: CakeSlice }
const ACCENT = {
  brass: ['text-brass-hi', 'border-brass/50', 'bg-brass/12'],
  crimson: ['text-crimson-hi', 'border-crimson/50', 'bg-crimson/12'],
  plum: ['text-plum-hi', 'border-plum/50', 'bg-plum/12'],
  rose: ['text-rose-hi', 'border-rose/50', 'bg-rose/12'],
}

function DishImage({ dish, variant = 'plate', className, lazy = true }) {
  const raw = (variant === 'story' ? dish.storyImage : dish.image) || dishArt(dish, variant)
  const [failed, setFailed] = useState(false)
  return (
    <img src={failed ? dishArt(dish, variant) : raw} alt={dish.title} className={className}
      loading={lazy ? 'lazy' : 'eager'} decoding="async"
      onError={() => setFailed(true)} />
  )
}

function Block({ icon: Icon, title, tone, italic, children }) {
  return (
    <div className="rounded-md border border-line bg-ink/40 p-4">
      <div className={cn('mb-2 flex items-center gap-2 font-mono text-[.66rem] tracking-wider uppercase', tone)}>
        <Icon size={13} /> {title}
      </div>
      <div className={cn('text-[.9rem] leading-relaxed text-text/90 whitespace-pre-wrap', italic && 'italic')}>{children}</div>
    </div>
  )
}

const STORY_PAGE_CHARS = 320

/* история режется по предложениям, чтобы страница не рвалась посреди фразы */
function splitStory(text = '', limit = STORY_PAGE_CHARS) {
  const clean = text.trim()
  if (!clean) return ['']
  if (clean.length <= limit) return [clean]
  const sentences = clean.split(/(?<=[.!?…])\s+/).filter(Boolean)
  const pages = []
  let cur = ''
  for (const s of sentences) {
    if (cur && cur.length + s.length + 1 > limit) { pages.push(cur); cur = s }
    else cur = cur ? `${cur} ${s}` : s
  }
  if (cur) pages.push(cur)
  return pages.length ? pages : [clean]
}

function StoryPager({ dish, active = true }) {
  const pages = useMemo(() => splitStory(dish.story || ''), [dish.story])
  const [page, setPage] = useState(0)
  const last = pages.length - 1
  const index = Math.min(page, last)   // сбрасывается через key={dish.id} в Detail

  const go = (n) => {
    if (n < 0 || n > last || n === index) return
    setPage(n)
    sfx('tap')
  }

  const navBtn = 'grid size-7 shrink-0 place-items-center rounded-md border border-line bg-raised text-muted transition enabled:hover:border-brass/50 enabled:hover:text-brass-hi disabled:opacity-35'

  return (
    <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-4 sm:grid-cols-[168px_minmax(0,1fr)]">
      {/* левый контейнер — квадратная картинка истории, без обрезки */}
      <div className="relative aspect-square w-full self-start overflow-hidden rounded-md border border-line bg-ink/60">
        {active
          ? <DishImage dish={dish} variant="story" className="absolute inset-0 size-full object-contain" />
          : <span className="absolute inset-0 grid place-items-center text-faint/70"><BookOpen size={18} /></span>}
      </div>

      {/* правый контейнер — текст истории с переключением страниц */}
      <div className="flex min-w-0 flex-col">
        <div className="min-h-[150px] flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={index}
              initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}
              transition={{ duration: .22, ease: [.16, 1, .3, 1] }}
              className="text-[.9rem] leading-relaxed text-text/90 whitespace-pre-wrap">
              {pages[index]}
            </motion.p>
          </AnimatePresence>
        </div>

        {pages.length > 1 && (
          <div className="mt-3 flex items-center gap-2 border-t border-line-soft pt-2.5">
            <button disabled={index === 0} onClick={() => go(index - 1)} aria-label="Предыдущая страница" className={navBtn}>
              <ChevronLeft size={14} />
            </button>
            <div className="flex flex-1 items-center justify-center gap-1.5">
              {pages.map((_, i) => (
                <button key={i} onClick={() => go(i)} aria-label={`Страница ${i + 1}`}
                  className={cn('h-1.5 rounded-full transition-all',
                    i === index ? 'w-4 bg-brass-hi' : 'w-1.5 bg-line hover:bg-faint')} />
              ))}
            </div>
            <span className="font-mono text-[.62rem] tracking-wider text-faint">{index + 1}/{pages.length}</span>
            <button disabled={index === last} onClick={() => go(index + 1)} aria-label="Следующая страница" className={navBtn}>
              <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function Banner({ onOpen }) {
  const [videoOk, setVideoOk] = useState(true)
  const videoRef = useRef(null)
  const still = useMemo(() => reducedMotion(), [])
  const poster = useMemo(() => chefArt(), [])

  /* Видео декодируется непрерывно, пока играет. Играем только когда баннер виден
     и вкладка активна; при «меньше движения» вообще не грузим видео. */
  useEffect(() => {
    const el = videoRef.current
    if (!el || !videoOk || still) return
    let visible = true
    const sync = () => {
      if (visible && !document.hidden) el.play().catch(() => {})
      else el.pause()
    }
    let io = null
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() }, { threshold: 0 })
      io.observe(el)
    }
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => { io?.disconnect(); document.removeEventListener('visibilitychange', sync) }
  }, [videoOk, still])
  return (
    <Card className="mb-6 overflow-hidden">
      <div className="grid grid-cols-1 gap-0 lg:grid-cols-[1.15fr_minmax(0,1fr)]">
        <div className="p-6 sm:p-7">
          <Chip className="border-brass/50 text-brass-hi"><ChefHat size={11} />легендарное меню</Chip>
          <h3 className="mt-4 font-display text-2xl leading-tight font-extrabold sm:text-[1.9rem]">
            Кулинарный драйв<br />
            <span className="bg-gradient-to-r from-crimson-hi via-rose-hi to-brass-hi bg-clip-text text-transparent">от Василича</span>
          </h3>
          <p className="mt-4 max-w-lg text-[.92rem] leading-relaxed text-muted">
            Это не просто еда. Это чистая энергия и суверенный Лэйкор: густо, сытно,
            с сокрушительным характером. Заряжает мышцы и выжигает сомнения.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Chip className="border-crimson/45 text-crimson-hi"><Flame size={11} />~1200 ккал</Chip>
            <Chip className="border-plum/45 text-plum-hi"><Clock3 size={11} />~30 мин</Chip>
            <Chip className="border-brass/45 text-brass-hi"><Zap size={11} />база Василича</Chip>
          </div>
          <Button className="mt-6" onClick={() => onOpen(DISHES[0])}>
            Смотреть рецепт <ArrowRight size={15} />
          </Button>
        </div>
        <div className="relative min-h-[220px] border-t border-line lg:border-t-0 lg:border-l">
          {videoOk && !still ? (
            <video
              ref={videoRef}
              className="absolute inset-0 size-full object-cover"
              loop muted playsInline preload="metadata"
              poster={poster}
              onError={() => setVideoOk(false)}
            >
              <source src={asset('/vasilich_cooking.mp4')} type="video/mp4" />
            </video>
          ) : (
            <img src={poster} alt="Василич" className="absolute inset-0 size-full object-cover" loading="lazy" decoding="async" />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-panel via-panel/25 to-transparent lg:from-panel/90" />
        </div>
      </div>
    </Card>
  )
}

function Detail({ dish, onClose, onFav, isFav }) {
  const votes = useMenu((s) => s.votes)
  const vote = useMenu((s) => s.vote)
  const [storyOpen, setStoryOpen] = useState(false)
  const cat = CATEGORIES[dish.category]
  const [txt, brd] = ACCENT[cat.accent]
  const my = votes[dish.id]

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [onClose])

  const doVote = (type) => {
    if (vote(dish.id, type)) { sfx('chime'); toast(type === 'like' ? 'Голос учтён: за' : 'Голос учтён: против') }
    else toast('Твой голос уже учтён')
  }

  return (
    <Portal>
    <div className="fixed inset-0 z-[85]">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose} className="absolute inset-0 bg-ink/92" />
      <motion.div
        initial={{ opacity: 0, y: 30, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: .98 }}
        transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        className="absolute inset-x-0 bottom-0 top-6 mx-auto flex w-full max-w-[780px] flex-col overflow-hidden rounded-t-xl border border-line bg-base sm:inset-y-8 sm:rounded-xl"
      >
        <div className="relative h-44 shrink-0 sm:h-56">
          <DishImage key={dish.id} dish={dish} className="absolute inset-0 size-full object-cover" lazy={false} />
          <div className="absolute inset-0 bg-gradient-to-t from-base via-base/45 to-transparent" />
          <button onClick={onClose} aria-label="Закрыть"
            className="absolute top-3 right-3 grid size-9 place-items-center rounded-md border border-line bg-ink/70 text-muted backdrop-blur-md transition hover:border-crimson hover:text-text">
            <X size={16} />
          </button>
          <button onClick={() => { onFav(dish.id) }} aria-label="В избранное"
            className={cn('absolute top-3 right-14 grid size-9 place-items-center rounded-md border backdrop-blur-md transition',
              isFav ? 'border-rose/60 bg-rose/20 text-rose-hi' : 'border-line bg-ink/70 text-muted hover:text-text')}>
            <Heart size={16} fill={isFav ? 'currentColor' : 'none'} />
          </button>
          <div className="absolute bottom-4 left-5 right-5">
            <span className={cn('chip', brd, txt)}>{cat.label} · {cat.sub}</span>
            <h3 className="mt-2 font-display text-xl leading-tight font-extrabold sm:text-2xl">{dish.title}</h3>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="mb-4 flex flex-wrap gap-2">
            <Chip className="border-crimson/45 text-crimson-hi"><Flame size={11} />{dish.kcal} ккал</Chip>
            <Chip className="border-ok/45 text-ok"><Zap size={11} />{dish.protein} г белка</Chip>
            <Chip className="border-plum/45 text-plum-hi"><Clock3 size={11} />{dish.time} мин</Chip>
          </div>

          <div className="flex flex-col gap-3">
            <Block icon={List} title="Состав" tone={txt}>{dish.composition}</Block>
            <Block icon={ChefHat} title="Приготовление" tone={txt}>{dish.cooking}</Block>
            <Block icon={Eye} title="Лэйкор" tone={txt} italic>{dish.laykor}</Block>

            <div className="overflow-hidden rounded-md border border-line bg-ink/40">
              <button onClick={() => { setStoryOpen(!storyOpen); sfx(storyOpen ? 'close' : 'open') }}
                className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
                <BookOpen size={15} className="text-brass-hi" />
                <span className="flex-1 font-display text-[.85rem] font-extrabold">История от Василича</span>
                <ChevronDown size={17} className={cn('text-faint transition-transform', storyOpen && 'rotate-180 text-brass-hi')} />
              </button>
              <motion.div initial={false} animate={{ height: storyOpen ? 'auto' : 0, opacity: storyOpen ? 1 : 0 }}
                transition={{ duration: .35, ease: [.16, 1, .3, 1] }} className="overflow-hidden">
                <div className="border-t border-line-soft p-4">
                  <StoryPager key={dish.id} dish={dish} active={storyOpen} />
                </div>
              </motion.div>
            </div>

            <div className="rounded-md border border-line bg-ink/40 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono text-[.66rem] tracking-wider text-faint uppercase">Отзывы · {dish.comments.length}</span>
                <div className="flex gap-2">
                  <button onClick={() => doVote('like')}
                    className={cn('flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-[.68rem] transition',
                      my === 'like' ? 'border-ok/60 bg-ok/14 text-ok' : 'border-line bg-raised text-muted hover:text-text')}>
                    <ThumbsUp size={12} /> {my === 'like' ? 1 : 0}
                  </button>
                  <button onClick={() => doVote('dislike')}
                    className={cn('flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-[.68rem] transition',
                      my === 'dislike' ? 'border-crimson/60 bg-crimson/14 text-crimson-hi' : 'border-line bg-raised text-muted hover:text-text')}>
                    <ThumbsDown size={12} /> {my === 'dislike' ? 1 : 0}
                  </button>
                </div>
              </div>
              <div className="flex flex-col gap-2.5">
                {dish.comments.map((c, i) => (
                  <div key={i} className="rounded-md border border-line-soft bg-panel/60 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className={cn('font-display text-[.78rem] font-extrabold', c.user === 'Бобнит' ? 'text-brass-hi' : 'text-text')}>
                        {c.user}
                      </span>
                      <span className="flex gap-0.5">
                        {Array.from({ length: 5 }, (_, k) => (
                          <Star key={k} size={11} className={k < c.rating ? 'text-brass' : 'text-line'} fill={k < c.rating ? 'currentColor' : 'none'} />
                        ))}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[.84rem] leading-relaxed text-muted">{c.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-line px-5 py-3.5 sm:px-6">
          <Button variant="ghost" className="w-full" onClick={onClose}>← Назад к меню</Button>
        </div>
      </motion.div>
    </div>
    </Portal>
  )
}

export default function MenuPage() {
  const m = useMenu()
  const ownedExtra = useArcade((s) => s.recipes)
  const pushRecent = useLeycore((s) => s.pushRecent)
  const ALL = useMemo(
    () => [...DISHES, ...ownedExtra.map((id) => EXTRA_RECIPES[id]).filter(Boolean)],
    [ownedExtra]
  )
  const [cat, setCat] = useState('all')
  const [query, setQuery] = useState('')
  const [detail, setDetail] = useState(null)
  /* раскрытая карточка: на телефоне открыта максимум одна (тап = раскрыть/свернуть) */
  const [openCard, setOpenCard] = useState(null)
  /* смена фильтров сворачивает раскрытую карточку */
  const resetOpen = () => setOpenCard(null)

  const visible = useMemo(() => {
    let list = ALL.filter((d) => cat === 'all' || d.category === cat)
    if (m.favOnly) list = list.filter((d) => m.favorites.includes(d.id))
    const q = query.trim().toLowerCase()
    if (q) list = list.filter((d) =>
      d.title.toLowerCase().includes(q) || d.composition.toLowerCase().includes(q) || d.laykor.toLowerCase().includes(q))
    if (m.sort === 'title') list = [...list].sort((a, b) => a.title.localeCompare(b.title, 'ru'))
    if (m.sort === 'kcal') list = [...list].sort((a, b) => b.kcal - a.kcal)
    if (m.sort === 'protein') list = [...list].sort((a, b) => b.protein - a.protein)
    if (m.sort === 'fast') list = [...list].sort((a, b) => a.time - b.time)
    return list
  }, [ALL, cat, query, m.favOnly, m.favorites, m.sort])

  const openDish = (dish, storyFirst = false) => {
    sfx('open')
    const got = m.markRead(dish.id)
    pushRecent({
      id: `dish-${dish.id}`,
      kind: dish.category === 'dessert' ? 'dessert' : 'dish',
      title: dish.title,
      meta: `${dish.kcal} ккал · ${dish.protein} г белка`,
      excerpt: dish.laykor.slice(0, 110),
      body: `СОСТАВ\n${dish.composition}\n\nПРИГОТОВЛЕНИЕ\n${dish.cooking}\n\nЛЭЙКОР\n${dish.laykor}`,
      at: Date.now(),
    })
    setDetail(dish)
    if (storyFirst) sfx('chime')
    if (got) {
      sfx('chime')
      toast.success('Ачивка «Кулинар»', { description: `Все ${DISHES.length} базовых рецептов изучены. Василич доволен.` })
    }
  }

  const readPct = Math.round((m.read.length / DISHES.length) * 100)
  const toggleCard = (id) => setOpenCard((prev) => (prev === id ? null : id))

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-24 sm:px-6">
      <section className="py-10">
        <SectionHead
          eyebrow="меню василича"
          title="Рецепты, которые делают тебя сильнее"
          sub="Двадцать одно блюдо с составом, приготовлением, лэйкором и историей. Наведи на карточку — она раскроется, на телефоне — нажми на неё."
          right={
            <div className="flex flex-wrap gap-2">
              <Chip className="border-crimson/45 text-crimson-hi"><Flame size={11} />{TOTAL_KCAL.toLocaleString('ru-RU')} ккал всего</Chip>
                           <Chip className="border-brass/45 text-brass-hi"><UtensilsCrossed size={11} />{ALL.length} блюд</Chip>
            </div>
          }
        />

        <Banner onOpen={openDish} />

        {/* прогресс кулинара */}
        <Card className="mb-5 flex flex-wrap items-center gap-4 p-4">
          <div className={cn('grid size-10 shrink-0 place-items-center rounded-md border',
            readPct === 100 ? 'border-brass/60 bg-brass/14 text-brass-hi' : 'border-line bg-raised text-faint')}>
            <Trophy size={18} />
          </div>
          <div className="min-w-[180px] flex-1">
            <div className="flex items-center justify-between font-mono text-[.68rem] tracking-wider text-faint uppercase">
              <span>познание кухни</span>
              <span className={readPct === 100 ? 'text-brass-hi' : ''}>{m.read.length}/{DISHES.length}</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-raised">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-crimson via-rose to-brass"
                initial={{ width: 0 }} animate={{ width: `${readPct}%` }} transition={{ type: 'spring', stiffness: 80, damping: 20 }} />
            </div>
          </div>
          <span className="text-[.78rem] text-muted">
            {readPct === 100 ? 'Ачивка «Кулинар» получена' : 'Открой каждый рецепт, чтобы получить «Кулинара»'}
          </span>
        </Card>

        {/* категории */}
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Object.values(CATEGORIES).map((c) => {
            const Icon = CAT_ICON[c.id]
            const [t, b, g] = ACCENT[c.accent]
            const on = cat === c.id
                     const count = c.id === 'all' ? ALL.length : ALL.filter((d) => d.category === c.id).length
            return (
              <button key={c.id} onClick={() => { setCat(c.id); resetOpen(); sfx('tap') }}
                className={cn('surface rounded-lg p-3.5 text-left transition', on ? cn(b, g) : 'hover:border-plum/40')}>
                <Icon size={18} className={on ? t : 'text-faint'} />
                <div className={cn('mt-2.5 font-display text-[.82rem] font-extrabold', on ? t : 'text-text')}>{c.label}</div>
                <div className="mt-0.5 font-mono text-[.6rem] text-faint">{count} · {c.sub}</div>
              </button>
            )
          })}
        </div>

        {/* тулбар */}
        <Card className="mb-5 flex flex-wrap items-center gap-3 p-3">
          <div className="flex min-w-[190px] flex-1 items-center gap-2 rounded-md border border-line bg-ink/50 px-3">
            <Search size={15} className="shrink-0 text-faint" />
            <input value={query} onChange={(e) => { setQuery(e.target.value); resetOpen() }}
              placeholder="Поиск по названию, составу, лэйкору..."
              className="w-full bg-transparent py-2.5 text-[.85rem] outline-none placeholder:text-faint" />
            {query && <button onClick={() => { setQuery(''); resetOpen() }} aria-label="Очистить" className="text-faint hover:text-text"><X size={14} /></button>}
          </div>
          <div className="flex items-center gap-2 rounded-md border border-line bg-ink/50 px-2.5">
            <ArrowUpDown size={14} className="text-faint" />
            <select value={m.sort} onChange={(e) => { m.setSort(e.target.value); resetOpen() }}
              className="bg-transparent py-2.5 text-[.8rem] outline-none [&>option]:bg-panel">
              <option value="default">По подборке</option>
              <option value="title">По названию</option>
              <option value="kcal">Сначала калорийные</option>
              <option value="protein">Сначала белковые</option>
              <option value="fast">Сначала быстрые</option>
            </select>
          </div>
          <button onClick={() => { m.toggleFavOnly(); resetOpen(); sfx('tap') }}
            className={cn('flex items-center gap-2 rounded-md border px-3 py-2.5 text-[.78rem] transition',
              m.favOnly ? 'border-rose/60 bg-rose/14 text-rose-hi' : 'border-line bg-raised text-muted hover:text-text')}>
            <Heart size={14} fill={m.favOnly ? 'currentColor' : 'none'} />
            Избранное · {m.favorites.length}
          </button>
        </Card>

        <div className="mb-4 font-mono text-[.66rem] tracking-wider text-faint uppercase">
          {visible.length} блюд в выдаче
        </div>

        {visible.length === 0 ? (
          <Card className="p-10 text-center">
            <p className="text-[.9rem] text-muted">Ничего не нашлось.</p>
            <Button variant="ghost" className="mt-4" onClick={() => { setQuery(''); setCat('all'); resetOpen(); if (m.favOnly) m.toggleFavOnly() }}>
              Сбросить фильтры
            </Button>
          </Card>
        ) : (
          <div className="dish-grid">
            {visible.map((d, i) => (
              <motion.div key={d.id}
                initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i, 10) * 0.035, duration: .4 }}>
                <DishCard dish={d} onOpen={openDish} onStory={(x) => openDish(x, true)}
                  open={openCard === d.id} onToggle={toggleCard} />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      <AnimatePresence>
        {detail && (
          <Detail
            dish={detail}
            isFav={m.favorites.includes(detail.id)}
            onFav={(id) => { const added = m.toggleFav(id); sfx('tap'); toast(added ? 'Добавлено в избранное' : 'Убрано из избранного') }}
            onClose={() => { setDetail(null); sfx('close') }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}