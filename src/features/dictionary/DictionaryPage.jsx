import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  Search, X, BookOpen, ArrowRight, Star, Copy, Check, ChevronDown, ChevronUp, Trophy,
  Clock3, Shuffle, ArrowUpDown, Library, Layers, Box, Atom, Hexagon, Network,
  Sparkles, Shield, Globe, Triangle, Orbit, KeyRound, Hash,
} from 'lucide-react'
import {
  TERMS, DICT_CATEGORIES, ALPHABET, TERMS_COUNT, countByCat, letterOf, USED_LETTERS,
} from '@/data/dictionary'
import { useDictionary } from '@/store/useDictionary'
import { useLeycore } from '@/store/useLeycore'
import { Button, Card, Chip, SectionHead, Ring } from '@/components/ui'
import { cn, sfx } from '@/lib/utils'
import { asset } from '@/lib/asset'

const CAT_ICON = { philosophy: Sparkles, biology: Atom, physics: Orbit, cyber: Network }
const ACCENT = {
  plum: ['text-plum-hi', 'border-plum/50', 'bg-plum/12'],
  ok: ['text-ok', 'border-ok/50', 'bg-ok/12'],
  info: ['text-info', 'border-info/50', 'bg-info/12'],
  brass: ['text-brass-hi', 'border-brass/50', 'bg-brass/12'],
}
const ROW_ICONS = [Box, Atom, Hexagon, Network, Sparkles, Shield, Globe, Triangle, Orbit, KeyRound]

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function Highlight({ text, query }) {
  const q = query.trim()
  if (!q) return text
  const parts = String(text).split(new RegExp(`(${escapeRe(q)})`, 'gi'))
  return parts.map((p, i) =>
    p.toLowerCase() === q.toLowerCase()
      ? <mark key={i} className="rounded bg-brass/25 px-0.5 text-brass-hi">{p}</mark>
      : <span key={i}>{p}</span>
  )
}

function bannerArt() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
<defs>
<radialGradient id="a" cx="24%" cy="26%" r="72%"><stop offset="0%" stop-color="#6C3FA3" stop-opacity="0.62"/><stop offset="100%" stop-color="#6C3FA3" stop-opacity="0"/></radialGradient>
<radialGradient id="b" cx="80%" cy="78%" r="66%"><stop offset="0%" stop-color="#C1913F" stop-opacity="0.45"/><stop offset="100%" stop-color="#C1913F" stop-opacity="0"/></radialGradient>
</defs>
<rect width="640" height="360" fill="#100B16"/>
<rect width="640" height="360" fill="url(#a)"/><rect width="640" height="360" fill="url(#b)"/>
<g stroke="#ECE6F2" stroke-opacity="0.16" stroke-width="2" fill="none">
<path d="M180 120h120a24 24 0 0 1 24 24v140a20 20 0 0 0-20-20H180z"/>
<path d="M460 120H340a24 24 0 0 0-24 24v140a20 20 0 0 1 20-20h124z"/>
<path d="M320 144v140"/>
</g>
<g fill="#C1913F" fill-opacity="0.5" font-family="monospace" font-size="26">
<text x="212" y="180">А</text><text x="252" y="216">Ω</text><text x="380" y="180">Я</text><text x="416" y="216">∑</text>
</g>
<path d="M0 320 H640" stroke="#ECE6F2" stroke-opacity="0.08"/>
</svg>`
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
}

function Banner({ onExamples }) {
  const [src, setSrc] = useState(asset('/dict_1.webp'))
  return (
    <Card className="mb-6 overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_1.1fr]">
        <div className="p-6 sm:p-7">
          <Chip className="border-brass/50 text-brass-hi"><BookOpen size={11} />прокачка речи</Chip>
          <h3 className="mt-4 font-display text-2xl leading-tight font-extrabold sm:text-[1.9rem]">
            Словарь<br />
            <span className="bg-gradient-to-r from-plum-hi via-info to-brass-hi bg-clip-text text-transparent">Лэйкора</span>
          </h3>
          <p className="mt-4 max-w-lg text-[.92rem] leading-relaxed text-muted">
            Восемьдесят шесть терминов из философии, биологии, физики и кибернетики.
            Раскрывай дешифровку — и слово уходит в твой личный лексикон.
          </p>
          <Button className="mt-6" onClick={onExamples}>
            Примеры использования <ArrowRight size={15} />
          </Button>
        </div>
        <div className="relative min-h-[200px] border-t border-line lg:border-t-0 lg:border-l">
          <img src={src} onError={() => setSrc(bannerArt())} alt="Словарь Лэйкора"
            className="absolute inset-0 size-full object-cover" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-panel via-panel/30 to-transparent lg:from-panel/90" />
        </div>
      </div>
    </Card>
  )
}

export default function DictionaryPage() {
  const d = useDictionary()
  const pushRecent = useLeycore((s) => s.pushRecent)
  const navigate = useNavigate()
  const searchRef = useRef(null)

  const [query, setQuery] = useState('')
  const [cat, setCat] = useState('all')
  const [letter, setLetter] = useState('ALL')
  const [expanded, setExpanded] = useState([])
  const [copied, setCopied] = useState('')
  const [randomTerm, setRandomTerm] = useState(() => TERMS[Math.floor(Math.random() * TERMS.length)])

  const visible = useMemo(() => {
    let list = TERMS.filter((t) => cat === 'all' || t.cat === cat)
    if (letter !== 'ALL') list = list.filter((t) => letterOf(t.w) === letter)
    if (d.favOnly) list = list.filter((t) => d.favorites.includes(t.w))
    const q = query.trim().toLowerCase()
    if (q) list = list.filter((t) => t.w.toLowerCase().includes(q) || t.d.toLowerCase().includes(q))
    return [...list].sort((a, b) => a.w.localeCompare(b.w, 'ru'))
  }, [cat, letter, d.favOnly, d.favorites, query])

  const groups = useMemo(() => {
    if (d.sort === 'alpha') {
      const map = new Map()
      visible.forEach((t) => {
        const L = letterOf(t.w)
        if (!map.has(L)) map.set(L, { key: L, label: L, type: 'letter', items: [] })
        map.get(L).items.push(t)
      })
      return [...map.values()]
    }
    return Object.values(DICT_CATEGORIES)
      .map((c) => ({ key: c.id, label: c.label, type: 'category', cat: c.id, items: visible.filter((t) => t.cat === c.id) }))
      .filter((g) => g.items.length > 0)
  }, [visible, d.sort])

  const celebrate = (justDone) => {
    if (!justDone) return
    sfx('chime')
    toast.success('Ачивка «Лексикограф»', { description: `Все ${TERMS_COUNT} терминов раскрыты. Словарь освоен.` })
  }

  const toggleTerm = (t) => {
    const isOpen = expanded.includes(t.w)
    sfx(isOpen ? 'close' : 'open')
    setExpanded(isOpen ? expanded.filter((w) => w !== t.w) : [...expanded, t.w])
    if (isOpen) return
    celebrate(d.markSeen(t.w))
    pushRecent({
      id: `term-${t.w}`, kind: 'term', title: t.w,
      meta: DICT_CATEGORIES[t.cat].short,
      excerpt: t.d.slice(0, 110),
      body: `${t.w}\n\n${t.d}\n\nКатегория: ${DICT_CATEGORIES[t.cat].label}`,
      at: Date.now(),
    })
  }

  const expandAll = () => {
    sfx('open')
    setExpanded(visible.map((t) => t.w))
    celebrate(d.markSeenMany(visible.map((t) => t.w)))
  }
  const collapseAll = () => { sfx('close'); setExpanded([]) }

  const copyTerm = async (t) => {
    const text = `${t.w} — ${t.d}`
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text)
      else {
        const ta = document.createElement('textarea')
        ta.value = text; document.body.appendChild(ta); ta.select()
        document.execCommand('copy'); ta.remove()
      }
      setCopied(t.w); sfx('tap')
      toast('Скопировано в буфер')
      setTimeout(() => setCopied(''), 1600)
    } catch { toast('Не удалось скопировать') }
  }

  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Escape') { setQuery(''); e.target.blur() }
        return
      }
      if (e.key === '/') { e.preventDefault(); searchRef.current?.focus() }
      if (e.key === 'Escape') { setQuery(''); setLetter('ALL') }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const seenPct = Math.round((d.seen.length / TERMS_COUNT) * 100)
  const recent = useMemo(
    () => d.seen.slice(-4).reverse().map((w) => TERMS.find((t) => t.w === w)).filter(Boolean),
    [d.seen]
  )

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-24 sm:px-6">
      <section className="py-10">
        <SectionHead
          eyebrow="словарь"
          title="Термины, которые собирают голову"
          sub="Философия, биология, физика и кибернетика в одном архиве. Поиск, алфавит, закладки и прогресс освоения."
          right={
            <div className="flex flex-wrap gap-2">
              <Chip className="border-brass/45 text-brass-hi"><Hash size={11} />{TERMS_COUNT} терминов</Chip>
              <Chip className="border-plum/45 text-plum-hi"><Layers size={11} />4 категории</Chip>
            </div>
          }
        />

        <Banner onExamples={() => navigate('/vault')} />

        {/* прогресс лексикографа */}
        <Card className="mb-5 flex flex-wrap items-center gap-4 p-4">
          <div className={cn('grid size-10 shrink-0 place-items-center rounded-md border',
            seenPct === 100 ? 'border-brass/60 bg-brass/14 text-brass-hi' : 'border-line bg-raised text-faint')}>
            <Trophy size={18} />
          </div>
          <div className="min-w-[180px] flex-1">
            <div className="flex items-center justify-between font-mono text-[.68rem] tracking-wider text-faint uppercase">
              <span>лексикон</span>
              <span className={seenPct === 100 ? 'text-brass-hi' : ''}>{d.seen.length}/{TERMS_COUNT}</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-raised">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-plum via-info to-brass"
                initial={{ width: 0 }} animate={{ width: `${seenPct}%` }}
                transition={{ type: 'spring', stiffness: 80, damping: 20 }} />
            </div>
          </div>
          <span className="text-[.78rem] text-muted">
            {seenPct === 100 ? 'Ачивка «Лексикограф» получена' : 'Раскрой каждый термин, чтобы получить «Лексикографа»'}
          </span>
        </Card>

        {/* категории */}
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <button onClick={() => { setCat('all'); sfx('tap') }}
            className={cn('surface rounded-lg p-3.5 text-left transition',
              cat === 'all' ? 'border-brass/50 bg-brass/12' : 'hover:border-plum/40')}>
            <Library size={18} className={cat === 'all' ? 'text-brass-hi' : 'text-faint'} />
            <div className={cn('mt-2.5 font-display text-[.82rem] font-extrabold', cat === 'all' ? 'text-brass-hi' : 'text-text')}>Все</div>
            <div className="mt-0.5 font-mono text-[.6rem] text-faint">{TERMS_COUNT} · весь архив</div>
          </button>
          {Object.values(DICT_CATEGORIES).map((c) => {
            const Icon = CAT_ICON[c.id]
            const [t, b, g] = ACCENT[c.accent]
            const on = cat === c.id
            return (
              <button key={c.id} onClick={() => { setCat(c.id); sfx('tap') }}
                className={cn('surface rounded-lg p-3.5 text-left transition', on ? cn(b, g) : 'hover:border-plum/40')}>
                <Icon size={18} className={on ? t : 'text-faint'} />
                <div className={cn('mt-2.5 font-display text-[.82rem] font-extrabold', on ? t : 'text-text')}>{c.short}</div>
                <div className="mt-0.5 font-mono text-[.6rem] text-faint">{countByCat(c.id)} терминов</div>
              </button>
            )
          })}
        </div>

        {/* тулбар */}
        <Card className="mb-3 flex flex-wrap items-center gap-3 p-3">
          <div className="flex min-w-[190px] flex-1 items-center gap-2 rounded-md border border-line bg-ink/50 px-3">
            <Search size={15} className="shrink-0 text-faint" />
            <input ref={searchRef} value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="Найти термин или определение...   ( / )"
              className="w-full bg-transparent py-2.5 text-[.85rem] outline-none placeholder:text-faint" />
            {query && <button onClick={() => setQuery('')} aria-label="Очистить" className="text-faint hover:text-text"><X size={14} /></button>}
          </div>
          <div className="flex items-center gap-2 rounded-md border border-line bg-ink/50 px-2.5">
            <ArrowUpDown size={14} className="text-faint" />
            <select value={d.sort} onChange={(e) => d.setSort(e.target.value)}
              className="bg-transparent py-2.5 text-[.8rem] outline-none [&>option]:bg-panel">
              <option value="category">По категориям</option>
              <option value="alpha">По алфавиту</option>
            </select>
          </div>
          <button onClick={() => { d.toggleFavOnly(); sfx('tap') }}
            className={cn('flex items-center gap-2 rounded-md border px-3 py-2.5 text-[.78rem] transition',
              d.favOnly ? 'border-brass/60 bg-brass/14 text-brass-hi' : 'border-line bg-raised text-muted hover:text-text')}>
            <Star size={14} fill={d.favOnly ? 'currentColor' : 'none'} />
            Закладки · {d.favorites.length}
          </button>
          <Button variant="ghost" className="!px-3 !py-2 !text-[.72rem]" onClick={expandAll}>Раскрыть всё</Button>
          <Button variant="ghost" className="!px-3 !py-2 !text-[.72rem]" onClick={collapseAll}>Свернуть</Button>
        </Card>

        {/* алфавит */}
        <Card className="mb-5 p-3">
                    <div className="dict-alpha-strip flex flex-wrap gap-1.5">
            <button onClick={() => { setLetter('ALL'); sfx('tap') }}
              className={cn('rounded-md border px-2.5 py-1.5 font-mono text-[.68rem] transition',
                letter === 'ALL' ? 'border-plum/60 bg-plum/16 text-plum-hi' : 'border-line bg-raised text-muted hover:text-text')}>
              ВСЕ
            </button>
            {ALPHABET.map((L) => {
              const has = USED_LETTERS.has(L)
              const on = letter === L
              return (
                <button key={L} disabled={!has}
                  onClick={() => { setLetter(on ? 'ALL' : L); sfx('tap') }}
                  className={cn('size-8 rounded-md border font-mono text-[.72rem] transition',
                    !has ? 'cursor-not-allowed border-line-soft bg-ink/40 text-faint/40'
                      : on ? 'border-plum/60 bg-plum/16 text-plum-hi'
                        : 'border-line bg-raised text-muted hover:border-plum/40 hover:text-text')}>
                  {L}
                </button>
              )
            })}
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_290px]">
          <div>
            <div className="mb-3 flex items-center justify-between font-mono text-[.66rem] tracking-wider text-faint uppercase">
              <span>{visible.length} терминов в выдаче</span>
              {letter !== 'ALL' && <span className="text-plum-hi">буква {letter}</span>}
            </div>

            {visible.length === 0 ? (
              <Card className="p-10 text-center">
                <p className="text-[.9rem] text-muted">Термины не найдены в архивах Лэйкора.</p>
                <Button variant="ghost" className="mt-4"
                  onClick={() => { setQuery(''); setCat('all'); setLetter('ALL'); if (d.favOnly) d.toggleFavOnly() }}>
                  Сбросить фильтры
                </Button>
              </Card>
            ) : (
              <div className="flex flex-col gap-5">
                {groups.map((g) => {
                  const c = g.type === 'category' ? DICT_CATEGORIES[g.cat] : null
                  const [gt, gb] = c ? ACCENT[c.accent] : ['text-plum-hi', 'border-plum/40']
                  return (
                    <div key={g.key}>
                      <div className={cn('mb-2.5 flex items-center gap-2 border-b pb-2 font-display text-[.8rem] font-extrabold', gb, gt)}>
                        {c ? (() => { const I = CAT_ICON[c.id]; return <I size={14} /> })() : <Hash size={14} />}
                        {g.label}
                        <span className="ml-auto font-mono text-[.64rem] text-faint">{g.items.length}</span>
                      </div>
                      <div className="flex flex-col gap-2">
                        {g.items.map((t, i) => {
                          const Icon = ROW_ICONS[i % ROW_ICONS.length]
                          const cc = DICT_CATEGORIES[t.cat]
                          const [ct, cb, cg] = ACCENT[cc.accent]
                          const isOpen = expanded.includes(t.w)
                          const isSeen = d.seen.includes(t.w)
                          const isFav = d.favorites.includes(t.w)
                          return (
                            <Card key={t.w} className={cn('overflow-hidden transition', isOpen && 'border-plum/45')}>
                              <div className="flex items-center gap-2 px-2.5 py-3 sm:gap-3 sm:px-4">
                                <button onClick={() => toggleTerm(t)} aria-expanded={isOpen}
                                  className="flex min-w-0 flex-1 items-center gap-3 text-left">
                                  <span className={cn('grid size-9 shrink-0 place-items-center rounded-md border', cb, cg, ct)}>
                                    <Icon size={16} />
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="flex min-w-0 items-center gap-2">
                                      <span className="min-w-0 truncate font-display text-[.86rem] font-extrabold">
                                        <Highlight text={t.w} query={query} />
                                      </span>
                                      {isSeen && <Check size={12} className="shrink-0 text-ok" />}
                                    </span>
                                    {!isOpen && (
                                      <span className="mt-0.5 block max-w-full truncate text-[.75rem] text-faint">
                                        <Highlight text={t.d} query={query} />
                                      </span>
                                    )}
                                  </span>
                                </button>
                                <span className={cn('hidden shrink-0 font-mono text-[.6rem] sm:block', ct)}>{cc.short}</span>
                                <button onClick={() => { d.toggleFav(t.w); sfx('tap') }} aria-label="В закладки"
                                  className={cn('grid size-8 shrink-0 place-items-center rounded-md transition',
                                    isFav ? 'text-brass-hi' : 'text-faint hover:text-brass-hi')}>
                                  <Star size={14} fill={isFav ? 'currentColor' : 'none'} />
                                </button>
                                <button onClick={() => toggleTerm(t)} aria-label={isOpen ? 'Скрыть дешифровку' : 'Дешифровка'}
                                  className={cn('grid size-8 shrink-0 place-items-center rounded-md border font-mono text-[.6rem] transition sm:h-auto sm:w-auto sm:px-2.5 sm:py-1.5',
                                    isOpen ? 'border-plum/55 bg-plum/14 text-plum-hi' : 'border-line bg-raised text-muted hover:text-text')}>
                                  <span className="hidden sm:inline">{isOpen ? 'СКРЫТЬ' : 'ДЕШИФРОВКА'}</span>
                                  {isOpen
                                    ? <ChevronUp size={14} className="sm:hidden" />
                                    : <ChevronDown size={14} className="sm:hidden" />}
                                </button>
                              </div>
                              <motion.div initial={false}
                                animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}
                                transition={{ duration: .3, ease: [.16, 1, .3, 1] }} className="overflow-hidden">
                                <div className="border-t border-line-soft px-4 py-4">
                                  <p className="text-[.9rem] leading-relaxed text-text/90">
                                    <Highlight text={t.d} query={query} />
                                  </p>
                                  <div className="mt-3 flex items-center gap-2">
                                    <button onClick={() => copyTerm(t)}
                                      className="flex items-center gap-1.5 rounded-md border border-line bg-raised px-2.5 py-1.5 font-mono text-[.64rem] text-muted transition hover:border-plum hover:text-text">
                                      {copied === t.w ? <Check size={12} /> : <Copy size={12} />}
                                      {copied === t.w ? 'скопировано' : 'копировать'}
                                    </button>
                                    <Chip className={cn(cb, ct)}>{cc.label}</Chip>
                                  </div>
                                </div>
                              </motion.div>
                            </Card>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* сайдбар */}
          <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
            <Card className="p-5">
              <div className="flex items-center gap-4">
                <Ring value={seenPct} size={78} stroke={7} />
                <div className="min-w-0">
                  <div className="font-display text-[.85rem] font-extrabold">Освоение словаря</div>
                  <p className="mt-1 text-[.78rem] leading-snug text-muted">{d.seen.length} из {TERMS_COUNT} терминов</p>
                  {seenPct === 100 && (
                    <div className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-[.64rem] text-brass-hi">
                      <Trophy size={11} /> лексикограф
                    </div>
                  )}
                </div>
              </div>
              {d.seen.length > 0 && (
                <Button variant="ghost" className="mt-4 w-full !py-2 !text-[.7rem]"
                  onClick={() => { d.resetSeen(); setExpanded([]); toast('Прогресс словаря сброшен') }}>
                  Сбросить прогресс
                </Button>
              )}
            </Card>

            <Card className="relative overflow-hidden p-5">
              <div className="pointer-events-none absolute -top-14 -right-14 size-40 rounded-full bg-info/18 blur-3xl" />
              <div className="relative">
                <div className="mb-3 flex items-center justify-between">
                  <Chip className="border-info/45 text-info"><Shuffle size={11} />случайный термин</Chip>
                  <button onClick={() => { setRandomTerm(TERMS[Math.floor(Math.random() * TERMS.length)]); sfx('tap') }}
                    aria-label="Другой термин"
                    className="grid size-7 place-items-center rounded-md border border-line bg-raised text-muted transition hover:border-plum hover:text-text">
                    <Shuffle size={12} />
                  </button>
                </div>
                <h4 className="font-display text-lg leading-tight font-extrabold text-brass-hi">{randomTerm.w}</h4>
                <div className="mt-1 font-mono text-[.62rem] tracking-wider text-faint uppercase">
                  {DICT_CATEGORIES[randomTerm.cat].short}
                </div>
                <p className="mt-3 text-[.83rem] leading-relaxed text-muted">{randomTerm.d}</p>
              </div>
            </Card>

            <Card className="p-5">
              <div className="mb-3 flex items-center gap-2 font-mono text-[.66rem] tracking-wider text-faint uppercase">
                <Clock3 size={12} /> недавно раскрытые
              </div>
              {recent.length === 0 ? (
                <p className="text-[.8rem] text-faint">Пока пусто. Раскрой любой термин — он появится здесь.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {recent.map((t) => (
                    <button key={t.w}
                      onClick={() => { setCat('all'); setLetter('ALL'); setQuery(''); if (!expanded.includes(t.w)) toggleTerm(t) }}
                      className="rounded-md border border-line-soft bg-ink/40 p-2.5 text-left transition hover:border-plum/45">
                      <div className="truncate font-display text-[.78rem] font-extrabold">{t.w}</div>
                      <div className="mt-0.5 font-mono text-[.62rem] text-faint">{DICT_CATEGORIES[t.cat].short}</div>
                    </button>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-5">
              <div className="mb-2 font-display text-[.85rem] font-extrabold">Живые примеры</div>
              <p className="text-[.8rem] leading-relaxed text-muted">
                Эти слова работают в текстах Хранилища — там их можно увидеть в бою.
              </p>
              <Button variant="ghost" className="mt-4 w-full !py-2 !text-[.72rem]" onClick={() => navigate('/vault')}>
                В Хранилище <ArrowRight size={13} />
              </Button>
            </Card>
          </aside>
        </div>
      </section>
    </div>
  )
}