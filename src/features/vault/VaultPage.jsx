import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import {
  Library, ScrollText, Sparkles, Search, X, ArrowUpDown, Heart, BookOpen,
  Clock3, ChevronDown, ArrowRight, ArrowLeft, Trophy, Lock, Eye, Quote,
  TrendingUp, RefreshCw, Type, Check,
} from 'lucide-react'
import { TALES, VAULT_KINDS, countByKind, readMinutes } from '@/data/tales'
import { DICTIONARY } from '@/data/leycore'
import { taleArt } from '@/lib/taleArt'
import { useVault } from '@/store/useVault'
import { useLeycore } from '@/store/useLeycore'
import { Button, Card, Chip, SectionHead, Ring } from '@/components/ui'
import Portal from '@/components/Portal'
import { cn, sfx, dayKey, hashStr } from '@/lib/utils'
import './vault.css'

const CYR = /[А-ЯЁ]/i
const firstLetter = (s) => { const m = String(s).match(CYR); return m ? m[0].toUpperCase() : '' }
const lastLetter = (s) => { const all = String(s).match(/[А-ЯЁ]/gi); return all ? all[all.length - 1].toUpperCase() : '' }

function acrosticMode(tale) {
  if (!tale.acrostic) return null
  const firsts = tale.content.map(firstLetter)
  if (firsts.join('') === tale.acrostic) return 'first'
  const mixed = firsts.slice(0, -1).join('') + lastLetter(tale.content[tale.content.length - 1])
  if (mixed === tale.acrostic) return 'mixed'
  return null
}

function Cover({ tale, className }) {
  const [src, setSrc] = useState(tale.banner)
  useEffect(() => setSrc(tale.banner), [tale.id, tale.banner])
  return <img src={src} alt={tale.title} loading="lazy" className={className} onError={() => setSrc(taleArt(tale))} />
}

function Gate({ onUnlock }) {
  const [val, setVal] = useState('')
  const [err, setErr] = useState('')
  const submit = () => {
    if (val.trim() === '109') { sfx('chime'); onUnlock() }
    else { setErr('Ошибка. Ты ещё не знаешь правила умножения.'); sfx('close') }
  }
  return (
    <Portal>
    <div className="fixed inset-0 z-[90] grid place-items-center px-4">
      <div className="absolute inset-0 bg-ink/94" />
      <motion.div initial={{ opacity: 0, y: 24, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 26 }}
        className="relative w-full max-w-[460px]">
        <Card className="p-7 text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-lg border border-brass/50 bg-brass/12 text-brass-hi">
            <Lock size={24} />
          </div>
          <h3 className="mt-5 font-display text-xl font-extrabold">Стражи Лэйкора</h3>
          <p className="mt-3 text-[.88rem] leading-relaxed text-muted">
            Хранилище содержит суровые сказки, трансгрессивный хоррор и лексику 18+.
            Для входа реши уравнение.
          </p>
          <div className="mt-5 rounded-md border border-line bg-ink/50 px-4 py-4">
            <span className="vault-gate-num">10 × 10 − 10 ÷ 10 + 10 = ?</span>
          </div>
          <input
            value={val}
            onChange={(e) => { setVal(e.target.value); setErr('') }}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            inputMode="numeric" autoFocus placeholder="Введи число..."
            className="mt-4 w-full rounded-md border border-line bg-ink/50 px-4 py-3 text-center font-mono text-[.95rem] outline-none transition focus:border-plum placeholder:text-faint"
          />
          {err && <p className="mt-3 text-[.78rem] text-crimson-hi">{err}</p>}
          <Button className="mt-5 w-full" onClick={submit}>Взломать <ArrowRight size={15} /></Button>
          <p className="mt-4 font-mono text-[.64rem] leading-relaxed text-faint">
            Код сохраняется локально — второй раз спрашивать не будем.
          </p>
        </Card>
      </motion.div>
    </div>
    </Portal>
  )
}

function Reader({ tale, list, onClose, onNavigate }) {
  const v = useVault()
  const [decodeOpen, setDecodeOpen] = useState(false)
  const [acro, setAcro] = useState(false)
  const mode = acrosticMode(tale)
  const accent = VAULT_KINDS[tale.kind].hex
  const idx = list.findIndex((t) => t.id === tale.id)
  const isFav = v.favorites.includes(tale.id)

  useEffect(() => { setDecodeOpen(false); setAcro(false) }, [tale.id])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight' && idx < list.length - 1) onNavigate(list[idx + 1])
      if (e.key === 'ArrowLeft' && idx > 0) onNavigate(list[idx - 1])
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [idx, list, onClose, onNavigate])

  const renderPara = (text, i) => {
    if (!acro || !mode) return text
    const m = text.match(CYR)
    if (m && (mode === 'first' || i < tale.content.length - 1)) {
      const at = text.indexOf(m[0])
      return (<>{text.slice(0, at)}<span className="vault-acro-letter">{text[at]}</span>{text.slice(at + 1)}</>)
    }
    const all = [...text.matchAll(/[А-ЯЁ]/gi)]
    if (all.length) {
      const last = all[all.length - 1]
      const at = last.index
      return (<>{text.slice(0, at)}<span className="vault-acro-letter">{text[at]}</span>{text.slice(at + 1)}</>)
    }
    return text
  }

  return (
    <Portal>
    <div className="fixed inset-0 z-[88]" style={{ '--vault-accent': accent }}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose} className="absolute inset-0 bg-ink/92" />
      <motion.div
        initial={{ opacity: 0, y: 34 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }}
        transition={{ type: 'spring', stiffness: 250, damping: 28 }}
        className="absolute inset-x-0 bottom-0 top-4 mx-auto flex w-full max-w-[820px] flex-col overflow-hidden rounded-t-xl border border-line bg-base sm:inset-y-6 sm:rounded-xl"
      >
        <div className="relative h-40 shrink-0 sm:h-52">
          <Cover tale={tale} className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-base via-base/50 to-transparent" />
          <div className="absolute top-3 right-3 flex gap-2">
            <button onClick={() => { const added = v.toggleFav(tale.id); sfx('tap'); toast(added ? 'В избранном' : 'Убрано из избранного') }}
              aria-label="В избранное"
              className={cn('grid size-9 place-items-center rounded-md border backdrop-blur-md transition',
                isFav ? 'border-rose/60 bg-rose/20 text-rose-hi' : 'border-line bg-ink/70 text-muted hover:text-text')}>
              <Heart size={16} fill={isFav ? 'currentColor' : 'none'} />
            </button>
            <button onClick={onClose} aria-label="Закрыть"
              className="grid size-9 place-items-center rounded-md border border-line bg-ink/70 text-muted backdrop-blur-md transition hover:border-crimson hover:text-text">
              <X size={16} />
            </button>
          </div>
          <div className="absolute bottom-4 left-5 right-5">
            <div className="flex flex-wrap items-center gap-2">
              <Chip className="border-plum/45 text-plum-hi">{VAULT_KINDS[tale.kind].label}</Chip>
              <Chip className="border-line text-muted">{tale.genre}</Chip>
              <Chip className="border-brass/45 text-brass-hi"><Clock3 size={11} />{readMinutes(tale)} мин</Chip>
            </div>
            <h3 className="mt-2.5 font-display text-lg leading-tight font-extrabold sm:text-2xl">{tale.title}</h3>
            {tale.subtitle && <p className="mt-1 text-[.85rem] text-muted italic">{tale.subtitle}</p>}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
          {mode && (
            <button onClick={() => { setAcro(!acro); sfx(acro ? 'close' : 'open') }}
              className={cn('mb-5 flex w-full items-center gap-3 rounded-md border px-4 py-3 text-left transition',
                acro ? 'border-brass/55 bg-brass/12' : 'border-line bg-ink/40 hover:border-brass/40')}>
              <Type size={16} className={acro ? 'text-brass-hi' : 'text-faint'} />
              <span className="flex-1">
                <span className="block font-display text-[.82rem] font-extrabold">Акростих в тексте</span>
                <span className="mt-0.5 block font-mono text-[.66rem] text-faint">
                  {acro ? `Скрытое слово: ${tale.acrostic}` : 'Первые буквы абзацев складываются в слово'}
                </span>
              </span>
              <span className={cn('font-mono text-[.66rem]', acro ? 'text-brass-hi' : 'text-faint')}>
                {acro ? 'СКРЫТЬ' : 'ПОКАЗАТЬ'}
              </span>
            </button>
          )}

          <div className={cn('vault-reader-body', !acro && 'dropcap')}>
            {tale.content.map((p, i) => <p key={i}>{renderPara(p, i)}</p>)}
          </div>

          <div className="mt-7 overflow-hidden rounded-md border border-line bg-ink/40">
            <button onClick={() => { setDecodeOpen(!decodeOpen); sfx(decodeOpen ? 'close' : 'open') }}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
              <Eye size={15} className="text-plum-hi" />
              <span className="flex-1 font-display text-[.85rem] font-extrabold">Расшифровать смысл</span>
              <ChevronDown size={17} className={cn('text-faint transition-transform', decodeOpen && 'rotate-180 text-plum-hi')} />
            </button>
            <motion.div initial={false} animate={{ height: decodeOpen ? 'auto' : 0, opacity: decodeOpen ? 1 : 0 }}
              transition={{ duration: .34, ease: [.16, 1, .3, 1] }} className="overflow-hidden">
              <p className="border-t border-line-soft px-4 py-4 text-[.92rem] leading-relaxed text-text/90 italic">
                {tale.decode}
              </p>
            </motion.div>
          </div>

          {tale.flag && (
            <div className="mt-4 flex items-center gap-2 font-mono text-[.68rem] text-faint">
              <Quote size={12} /> {tale.flag}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 border-t border-line px-5 py-3.5 sm:px-8">
          <Button variant="ghost" className="!px-3" onClick={() => idx > 0 && onNavigate(list[idx - 1])}
            disabled={idx <= 0}><ArrowLeft size={15} /></Button>
          <div className="flex-1 text-center font-mono text-[.68rem] text-faint">
            {idx + 1} / {list.length} · ← → листать
          </div>
          <Button variant="ghost" className="!px-3" onClick={() => idx < list.length - 1 && onNavigate(list[idx + 1])}
            disabled={idx >= list.length - 1}><ArrowRight size={15} /></Button>
          <Button variant="ghost" onClick={onClose}>В хранилище</Button>
        </div>
      </motion.div>
    </div>
    </Portal>
  )
}

export default function VaultPage() {
  const v = useVault()
  const pushRecent = useLeycore((s) => s.pushRecent)
  const rerollTerm = useLeycore((s) => s.termSalt)
  const termSalt = useLeycore((s) => s.termSalt)
  const [query, setQuery] = useState('')
  const [reader, setReader] = useState(null)

  const term = useMemo(() => DICTIONARY[(hashStr(dayKey()) + termSalt * 7) % DICTIONARY.length], [termSalt])

  const visible = useMemo(() => {
    let list = TALES.filter((t) => t.kind === v.kind)
    if (v.favOnly) list = list.filter((t) => v.favorites.includes(t.id))
    const q = query.trim().toLowerCase()
    if (q) list = TALES.filter((t) =>
      t.title.toLowerCase().includes(q) || (t.subtitle || '').toLowerCase().includes(q) ||
      t.genre.toLowerCase().includes(q) || t.decode.toLowerCase().includes(q) ||
      t.content.join(' ').toLowerCase().includes(q))
    if (v.sort === 'title') list = [...list].sort((a, b) => a.title.localeCompare(b.title, 'ru'))
    if (v.sort === 'long') list = [...list].sort((a, b) => readMinutes(b) - readMinutes(a))
    if (v.sort === 'short') list = [...list].sort((a, b) => readMinutes(a) - readMinutes(b))
    return list
  }, [v.kind, v.favOnly, v.favorites, v.sort, query])

  const recent = useMemo(
    () => v.read.map((id) => TALES.find((t) => t.id === id)).filter(Boolean).reverse().slice(0, 4),
    [v.read]
  )

  const openTale = (tale) => {
    sfx('open')
    const got = v.markRead(tale.id)
    pushRecent({
      id: `tale-${tale.id}`, kind: 'tale', title: tale.title,
      meta: `${tale.genre} · ${readMinutes(tale)} мин`,
      excerpt: tale.decode.slice(0, 110),
      body: `${tale.content.slice(0, 2).join('\n\n')}\n\nРАСШИФРОВКА\n${tale.decode}`,
      at: Date.now(),
    })
    setReader(tale)
    if (got) {
      sfx('chime')
      toast.success('Ачивка «Хранитель»', { description: `Все ${TALES.length} текстов хранилища прочитаны.` })
    }
  }

  const readPct = Math.round((v.read.length / TALES.length) * 100)

  if (!v.unlocked) return <Gate onUnlock={v.unlock} />

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-24 sm:px-6">
      <section className="py-10">
        <SectionHead
          eyebrow="хранилище"
          title="Сказки и апостериори"
          sub="Восемнадцать текстов: притчи, абсурд, хоррор и опыт, разобранный по буквам. У многих внутри спрятан акростих."
          right={
            <div className="flex flex-wrap gap-2">
              <Chip className="border-plum/45 text-plum-hi"><Library size={11} />{TALES.length} текстов</Chip>
              <Chip className="border-brass/45 text-brass-hi"><ScrollText size={11} />18+</Chip>
            </div>
          }
        />

        {/* герой-баннер */}
        <Card className="mb-6 overflow-hidden">
          <div className="grid lg:grid-cols-[1.15fr_1fr]">
            <div className="p-6 sm:p-7">
              <Chip className="border-brass/50 text-brass-hi"><Sparkles size={11} />рекомендуем</Chip>
              <h3 className="mt-4 font-display text-2xl leading-tight font-extrabold sm:text-[1.9rem]">
                Легенды<br />
                <span className="bg-gradient-to-r from-plum-hi via-rose-hi to-brass-hi bg-clip-text text-transparent">Лэйкора</span>
              </h3>
              <p className="mt-4 max-w-lg text-[.92rem] leading-relaxed text-muted">
                «В этой библиотеке ты найдёшь не ответы, а вопросы, от которых твой мозг начнёт эволюционировать.»
              </p>
              <Button className="mt-6" onClick={() => openTale(TALES[0])}>
                Открыть подборку <ArrowRight size={15} />
              </Button>
            </div>
            <div className="relative min-h-[200px] border-t border-line lg:border-t-0 lg:border-l">
              <Cover tale={TALES[0]} className="absolute inset-0 size-full object-cover" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-panel via-panel/30 to-transparent lg:from-panel/90" />

            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div>
            {/* табы */}
            <div className="mb-4 grid grid-cols-2 gap-3">
              {Object.values(VAULT_KINDS).map((k) => {
                const on = v.kind === k.id
                const Icon = k.id === 'tales' ? Sparkles : ScrollText
                return (
                  <button key={k.id} onClick={() => { v.setKind(k.id); sfx('tap') }}
                    className={cn('surface rounded-lg p-3.5 text-left transition',
                      on ? 'border-plum/50 bg-plum/12' : 'hover:border-plum/40')}>
                    <Icon size={18} className={on ? 'text-plum-hi' : 'text-faint'} />
                    <div className={cn('mt-2.5 font-display text-[.85rem] font-extrabold', on ? 'text-plum-hi' : 'text-text')}>{k.label}</div>
                    <div className="mt-0.5 font-mono text-[.6rem] text-faint">{countByKind(k.id)} · {k.sub}</div>
                  </button>
                )
              })}
            </div>

            {/* тулбар */}
            <Card className="mb-5 flex flex-wrap items-center gap-3 p-3">
              <div className="flex min-w-[180px] flex-1 items-center gap-2 rounded-md border border-line bg-ink/50 px-3">
                <Search size={15} className="shrink-0 text-faint" />
                <input value={query} onChange={(e) => setQuery(e.target.value)}
                  placeholder="Поиск по текстам, жанрам, расшифровкам..."
                  className="w-full bg-transparent py-2.5 text-[.85rem] outline-none placeholder:text-faint" />
                {query && <button onClick={() => setQuery('')} aria-label="Очистить" className="text-faint hover:text-text"><X size={14} /></button>}
              </div>
              <div className="flex items-center gap-2 rounded-md border border-line bg-ink/50 px-2.5">
                <ArrowUpDown size={14} className="text-faint" />
                <select value={v.sort} onChange={(e) => v.setSort(e.target.value)}
                  className="bg-transparent py-2.5 text-[.8rem] outline-none [&>option]:bg-panel">
                  <option value="default">По подборке</option>
                  <option value="title">По названию</option>
                  <option value="long">Сначала длинные</option>
                  <option value="short">Сначала короткие</option>
                </select>
              </div>
              <button onClick={() => { v.toggleFavOnly(); sfx('tap') }}
                className={cn('flex items-center gap-2 rounded-md border px-3 py-2.5 text-[.78rem] transition',
                  v.favOnly ? 'border-rose/60 bg-rose/14 text-rose-hi' : 'border-line bg-raised text-muted hover:text-text')}>
                <Heart size={14} fill={v.favOnly ? 'currentColor' : 'none'} />
                Избранное · {v.favorites.length}
              </button>
            </Card>

            <div className="mb-4 font-mono text-[.66rem] tracking-wider text-faint uppercase">
              {visible.length} текстов в выдаче{query && ' · поиск по всему хранилищу'}
            </div>

            {visible.length === 0 ? (
              <Card className="p-10 text-center">
                <p className="text-[.9rem] text-muted">Ничего не нашлось.</p>
                <Button variant="ghost" className="mt-4"
                  onClick={() => { setQuery(''); if (v.favOnly) v.toggleFavOnly() }}>Сбросить фильтры</Button>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {visible.map((t, i) => {
                  const isRead = v.read.includes(t.id)
                  const isFav = v.favorites.includes(t.id)
                  return (
                    <motion.div key={t.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(i, 8) * 0.04, duration: .4 }}>
                      <Card className="vault-card group h-full overflow-hidden transition hover:border-plum/55">
                        <button onClick={() => openTale(t)} className="block w-full text-left">
                          <div className="vault-card-cover">
                            <Cover tale={t} />
                            <div className="absolute top-2.5 left-2.5 z-10">
                              <Chip className="border-plum/50 bg-ink/60 text-plum-hi backdrop-blur-md">{t.genre}</Chip>
                            </div>
                            {isRead && (
                              <div className="absolute top-2.5 right-2.5 z-10 grid size-7 place-items-center rounded-md border border-ok/50 bg-ink/60 text-ok backdrop-blur-md">
                                <Check size={13} />
                              </div>
                            )}
                            <div className="absolute bottom-2.5 left-3 right-3 z-10 flex items-center gap-2 font-mono text-[.62rem] text-muted">
                              <BookOpen size={11} /> Лэйкор
                              <span className="ml-auto flex items-center gap-1"><Clock3 size={11} />{readMinutes(t)} мин</span>
                            </div>
                          </div>
                          <div className="p-4">
                            <h3 className="font-display text-[.92rem] leading-snug font-extrabold">{t.title}</h3>
                            {t.subtitle && <p className="mt-1 text-[.76rem] text-faint italic">{t.subtitle}</p>}
                            <p className="mt-2.5 line-clamp-2 text-[.8rem] leading-relaxed text-muted">{t.decode}</p>
                          </div>
                        </button>
                        <div className="flex items-center gap-2 border-t border-line-soft px-4 py-3">
                          <button onClick={() => openTale(t)}
                            className="flex flex-1 items-center gap-1.5 font-mono text-[.68rem] text-plum-hi transition hover:gap-2.5">
                            прочитать <ArrowRight size={13} />
                          </button>
                          {t.acrostic && <Chip className="border-brass/40 text-brass">акростих</Chip>}
                          <button onClick={() => { v.toggleFav(t.id); sfx('tap') }} aria-label="В избранное"
                            className={cn('grid size-7 place-items-center rounded-md transition',
                              isFav ? 'text-rose-hi' : 'text-faint hover:text-rose-hi')}>
                            <Heart size={14} fill={isFav ? 'currentColor' : 'none'} />
                          </button>
                        </div>
                      </Card>
                    </motion.div>
                  )
                })}
              </div>
            )}
          </div>

          {/* сайдбар */}
          <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
            <Card className="p-5">
              <div className="flex items-center gap-4">
                <Ring value={readPct} size={78} stroke={7} />
                <div className="min-w-0">
                  <div className="font-display text-[.85rem] font-extrabold">Познание хранилища</div>
                  <p className="mt-1 text-[.78rem] leading-snug text-muted">{v.read.length} из {TALES.length} текстов</p>
                  {readPct === 100 && (
                    <div className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-[.64rem] text-brass-hi">
                      <Trophy size={11} /> хранитель
                    </div>
                  )}
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <div className="mb-3 flex items-center gap-2 font-mono text-[.66rem] tracking-wider text-faint uppercase">
                <Clock3 size={12} /> недавно прочитанные
              </div>
              {recent.length === 0 ? (
                <p className="text-[.8rem] text-faint">Пока пусто. Открой любой текст — он появится здесь.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {recent.map((t) => (
                    <button key={t.id} onClick={() => openTale(t)}
                      className="flex items-center gap-3 rounded-md border border-line-soft bg-ink/40 p-2 text-left transition hover:border-plum/45">
                      <Cover tale={t} className="size-10 shrink-0 rounded-md border border-line object-cover" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[.8rem] font-medium">{t.title}</span>
                        <span className="mt-0.5 block font-mono text-[.62rem] text-faint">{readMinutes(t)} мин · {VAULT_KINDS[t.kind].label}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </Card>

            <Card className="relative overflow-hidden p-5">
              <div className="pointer-events-none absolute -top-14 -right-14 size-40 rounded-full bg-plum/18 blur-3xl" />
              <div className="relative">
                <div className="mb-3 flex items-center justify-between">
                  <Chip className="border-info/45 text-info"><TrendingUp size={11} />термин дня</Chip>
                  <button onClick={() => { rerollTerm(); sfx('tap') }} aria-label="Другой термин"
                    className="grid size-7 place-items-center rounded-md border border-line bg-raised text-muted transition hover:border-plum hover:text-text">
                    <RefreshCw size={12} />
                  </button>
                </div>
                <h4 className="font-display text-lg leading-tight font-extrabold text-brass-hi">{term.w}</h4>
                <div className="mt-1 font-mono text-[.62rem] tracking-wider text-faint uppercase">{term.c}</div>
                <p className="mt-3 text-[.83rem] leading-relaxed text-muted">{term.d}</p>
              </div>
            </Card>
          </aside>
        </div>
      </section>

      <AnimatePresence>
        {reader && (
          <Reader tale={reader} list={visible.length ? visible : TALES}
            onClose={() => { setReader(null); sfx('close') }}
            onNavigate={(t) => openTale(t)} />
        )}
      </AnimatePresence>
    </div>
  )
}