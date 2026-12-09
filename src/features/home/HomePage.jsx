import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  Eye, Users, Compass, Sparkles, Code2, Flame, Brain, ShieldCheck, Globe,
  MessageSquare, ChevronDown, ArrowRight, RefreshCw, BookOpen, UtensilsCrossed,
  Music4, Clock3, TrendingUp, Quote, Check,
} from 'lucide-react'
import { DEFINITIONS, DICTIONARY, BOBNIT_LINES, KIND_LABEL } from '@/data/leycore'
import { useLeycore, selectProgress } from '@/store/useLeycore'
import { Button, Card, Chip, SectionHead, Ring, Drawer } from '@/components/ui'
import { cn, sfx, dayKey, hashStr, relTime } from '@/lib/utils'
import Grimoire from '@/features/grimoire/Grimoire'

const ICONS = { eye: Eye, users: Users, compass: Compass, spark: Sparkles, code: Code2, flame: Flame, brain: Brain, shield: ShieldCheck, globe: Globe, message: MessageSquare }
const ACCENT = {
  plum: ['text-plum-hi', 'border-plum/45', 'bg-plum/12'],
  rose: ['text-rose-hi', 'border-rose/45', 'bg-rose/12'],
  crimson: ['text-crimson-hi', 'border-crimson/45', 'bg-crimson/12'],
  brass: ['text-brass-hi', 'border-brass/45', 'bg-brass/12'],
  ok: ['text-ok', 'border-ok/45', 'bg-ok/12'],
  info: ['text-info', 'border-info/45', 'bg-info/12'],
}
const KIND_ICON = { dish: UtensilsCrossed, dessert: UtensilsCrossed, tale: BookOpen, track: Music4, term: BookOpen }

const rise = {
  hidden: { opacity: 0, y: 22 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.06, duration: .5, ease: [.16, 1, .3, 1] } }),
}

export default function HomePage() {
  const { opened, toggleDef, openAll, resetDefs, markCelebrated, celebrated } = useLeycore()
  const recent = useLeycore((s) => s.recent)
  const touchRecent = useLeycore((s) => s.touchRecent)
  const termSalt = useLeycore((s) => s.termSalt)
  const rerollTerm = useLeycore((s) => s.rerollTerm)
  const progress = useLeycore(selectProgress)

  const [detail, setDetail] = useState(null)
  const [openComp, setOpenComp] = useState(null)
  const [lineIdx, setLineIdx] = useState(() => hashStr(dayKey()) % BOBNIT_LINES.length)

  const term = useMemo(
    () => DICTIONARY[(hashStr(dayKey()) + termSalt * 7) % DICTIONARY.length],
    [termSalt]
  )
  const sorted = useMemo(() => [...recent].sort((a, b) => b.at - a.at), [recent])

  const onToggle = (id) => {
    const done = toggleDef(id)
    sfx(opened.includes(id) ? 'close' : 'open')
    if (done) {
      markCelebrated()
      sfx('chime')
      toast.success('Колба заполнена', { description: 'Все 10 определений раскрыты. Познание Лэйкора — 100%.' })
    }
  }

  const openDetail = (item) => { sfx('open'); touchRecent(item.id); setDetail(item) }

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-24 sm:px-6">
      {/* ——— МАСTHED: ФИРМЕННЫЙ ЗАГОЛОВОК + ГРИМУАР СПРАВА ——— */}
      <div className="masthead">
        <div className="masthead-glow" />
        <div className="masthead-inner">
          <span className="masthead-badge">LEYCORE // V130.25.2 // SOCIAL</span>
          <div className="masthead-row">
            <h1 className="masthead-word">LEYCORE</h1>
            <Grimoire inline />
          </div>
          <p className="masthead-sub">
            Карта восприятия, творчества и скрытых связей между человеком и миром
          </p>
          <div className="masthead-rule" />
        </div>
      </div>

      {/* ——— HERO ——— */}
      <section className="grid items-center gap-8 py-10 lg:grid-cols-[1.35fr_1fr] lg:py-14">
        <motion.div variants={rise} initial="hidden" animate="show" custom={0}>
          <Chip className="border-brass/45 text-brass-hi">льющийся в сердце</Chip>
          <h1 className="mt-5 font-display text-[2.1rem] leading-[1.08] font-extrabold tracking-tight sm:text-[3rem]">
            Вынырни<br />
            <span className="bg-gradient-to-r from-plum-hi via-rose-hi to-brass-hi bg-clip-text text-transparent">из автопилота</span>
          </h1>
          <p className="mt-5 max-w-xl text-[.98rem] leading-relaxed text-muted">
            <b className="text-text">LEYCORE</b> — от англ. <i>core</i>, сердцевина, и рус. <i>лей</i>.
            Не закрытый клуб для избранных, а открытое пространство для живого творчества,
            странных идей и честных мыслей.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button onClick={() => document.getElementById('defs')?.scrollIntoView({ behavior: 'smooth' })}>
              Войти в поток <ArrowRight size={15} />
            </Button>
            <Button variant="ghost" onClick={() => document.getElementById('recent')?.scrollIntoView({ behavior: 'smooth' })}>
              Продолжить чтение
            </Button>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-7 gap-y-3 font-mono text-[.7rem] text-faint">
            <span><b className="text-text">{DEFINITIONS.length}</b> определений</span>
            <span><b className="text-text">{DICTIONARY.length}</b> терминов</span>
            <span><b className="text-text">{recent.length}</b> материалов в истории</span>
          </div>
        </motion.div>

        <motion.div variants={rise} initial="hidden" animate="show" custom={2}>
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <Chip className="border-ok/45 text-ok">
                <span className="size-1.5 rounded-full bg-ok" style={{ animation: 'pulseDot 2.4s infinite' }} />
                пульс
              </Chip>
              <span className="font-mono text-[.66rem] text-faint">
                {new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
              </span>
            </div>
            <div className="mt-6 flex items-center gap-5">
              <Ring value={progress} />
              <div className="min-w-0">
                <div className="font-display text-sm font-extrabold">Колба познания</div>
                <p className="mt-1.5 text-[.82rem] leading-snug text-muted">
                  Раскрыто {opened.length} из {DEFINITIONS.length} определений Лэйкора.
                </p>
                {progress === 100 && (
                  <div className="mt-2 inline-flex items-center gap-1.5 font-mono text-[.66rem] text-brass-hi">
                    <Check size={12} /> познание завершено
                  </div>
                )}
              </div>
            </div>
            <div className="hair my-5" />
            <div className="flex gap-2">
              <Button variant="ghost" className="flex-1 !px-2 !text-[.72rem]"
                onClick={() => {
                  openAll(); sfx('chime')
                  if (!celebrated) { markCelebrated(); toast.success('Колба заполнена', { description: 'Все определения раскрыты.' }) }
                }}>
                Раскрыть всё
              </Button>
              <Button variant="ghost" className="flex-1 !px-2 !text-[.72rem]"
                onClick={() => { resetDefs(); toast('Прогресс сброшен', { description: 'Колба снова пуста.' }) }}>
                Сбросить
              </Button>
            </div>
          </Card>
        </motion.div>
      </section>

      <section id="recent" className="scroll-mt-24 py-10">
        <SectionHead eyebrow="продолжить" title="Недавно просмотренное"
          sub="Рецепты, сказки и треки, к которым ты возвращался. Открой — и материал поднимется наверх." />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.slice(0, 3).map((item, i) => {
            const Icon = KIND_ICON[item.kind] || BookOpen
            return (
              <motion.button key={item.id} variants={rise} initial="hidden" whileInView="show"
                viewport={{ once: true, amount: .3 }} custom={i}
                onClick={() => openDetail(item)}
                className="surface group rounded-lg p-5 text-left transition hover:border-plum/60">
                <div className="flex items-center justify-between">
                  <Chip className="border-plum/40 text-plum-hi"><Icon size={11} />{KIND_LABEL[item.kind]}</Chip>
                  <span className="font-mono text-[.62rem] text-faint">{relTime(item.at)}</span>
                </div>
                <h3 className="mt-4 font-display text-[1.02rem] leading-snug font-extrabold">{item.title}</h3>
                <div className="mt-1.5 font-mono text-[.66rem] text-brass">{item.meta}</div>
                <p className="mt-3 line-clamp-2 text-[.85rem] leading-relaxed text-muted">{item.excerpt}</p>
                <div className="mt-4 flex items-center gap-1.5 font-mono text-[.68rem] text-plum-hi transition group-hover:gap-2.5">
                  открыть <ArrowRight size={13} />
                </div>
              </motion.button>
            )
          })}
        </div>

        <Card className="mt-4 divide-y divide-line-soft">
          {sorted.slice(3).map((item) => {
            const Icon = KIND_ICON[item.kind] || BookOpen
            return (
              <button key={item.id} onClick={() => openDetail(item)}
                className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition hover:bg-raised">
                <Icon size={15} className="shrink-0 text-faint" />
                <span className="min-w-0 flex-1 truncate text-[.9rem]">{item.title}</span>
                <span className="hidden font-mono text-[.64rem] text-faint sm:block">{KIND_LABEL[item.kind]}</span>
                <span className="shrink-0 font-mono text-[.64rem] text-faint">{relTime(item.at)}</span>
              </button>
            )
          })}
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-4 py-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card className="relative overflow-hidden p-6">
          <div className="pointer-events-none absolute -top-16 -right-16 size-52 rounded-full bg-plum/20 blur-3xl" />
          <div className="relative">
            <div className="flex items-center justify-between gap-3">
              <Chip className="border-info/45 text-info"><TrendingUp size={11} />термин дня</Chip>
              <Button variant="ghost" className="!px-2.5 !py-1.5 !text-[.68rem]"
                onClick={() => { rerollTerm(); sfx('tap') }}>
                <RefreshCw size={12} /> другой
              </Button>
            </div>
            <h3 className="mt-5 font-display text-2xl leading-tight font-extrabold text-brass-hi sm:text-[1.9rem]">{term.w}</h3>
            <div className="mt-2 font-mono text-[.66rem] tracking-wider text-faint uppercase">{term.c}</div>
            <p className="mt-4 text-[.95rem] leading-relaxed text-text/90">{term.d}</p>
          </div>
        </Card>

        <Card className="flex flex-col p-6">
          <div className="flex items-center justify-between">
            <Chip className="border-crimson/45 text-crimson-hi"><Quote size={11} />бобнит</Chip>
            <button onClick={() => { setLineIdx((i) => (i + 1) % BOBNIT_LINES.length); sfx('tap') }}
              className="grid size-8 place-items-center rounded-md border border-line bg-raised text-muted transition hover:border-crimson hover:text-text"
              aria-label="Другая реплика">
              <RefreshCw size={13} />
            </button>
          </div>
          <p className="mt-5 flex-1 text-[.92rem] leading-relaxed text-text/90 italic">«{BOBNIT_LINES[lineIdx]}»</p>
          <div className="mt-5 flex items-center gap-3 border-t border-line-soft pt-4">
            <div className="grid size-9 place-items-center rounded-full border border-brass/50 bg-brass/12 font-display text-xs font-extrabold text-brass-hi">Б</div>
            <div className="font-mono text-[.66rem] leading-tight text-faint">
              надзиратель лэйкора<br /><span className="text-ok">на связи</span>
            </div>
          </div>
        </Card>
      </section>

      <section id="defs" className="scroll-mt-24 py-10">
        <SectionHead eyebrow="фундамент" title="Что такое LEYCORE"
          sub="Десять определений. Раскрывай по одному — колба познания наполняется."
          right={<Chip className="border-brass/45 text-brass-hi"><Clock3 size={11} />{opened.length}/{DEFINITIONS.length}</Chip>} />

        <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-raised">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-plum via-rose to-brass"
            initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ type: 'spring', stiffness: 80, damping: 20 }} />
        </div>

        <div className="flex flex-col gap-3">
          {DEFINITIONS.map((d, i) => {
            const Icon = ICONS[d.icon] || Eye
            const [txt, brd, bg] = ACCENT[d.accent] || ACCENT.plum
            const isOpen = opened.includes(d.id)
            return (
              <motion.div key={d.id} variants={rise} initial="hidden" whileInView="show"
                viewport={{ once: true, amount: .2 }} custom={Math.min(i, 5)}>
                <Card className={cn('overflow-hidden transition', isOpen && 'border-plum/50')}>
                  <button onClick={() => onToggle(d.id)} aria-expanded={isOpen}
                    className="flex w-full items-center gap-4 px-5 py-4 text-left">
                    <span className={cn('grid size-10 shrink-0 place-items-center rounded-md border', brd, bg, txt)}>
                      <Icon size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-mono text-[.6rem] tracking-[.16em] text-faint uppercase">
                        определение {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="mt-1 block font-display text-[.98rem] leading-snug font-extrabold">{d.title}</span>
                    </span>
                    {isOpen && <Check size={15} className="hidden shrink-0 text-ok sm:block" />}
                    <ChevronDown size={18} className={cn('shrink-0 text-faint transition-transform duration-300', isOpen && 'rotate-180 text-plum-hi')} />
                  </button>

                  <motion.div initial={false} animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}
                    transition={{ duration: .34, ease: [.16, 1, .3, 1] }} className="overflow-hidden">
                    <div className="border-t border-line-soft px-5 py-5">
                      <p className="text-[.93rem] leading-relaxed text-text/90">{d.body}</p>

                      {d.dull && (
                        <div className="mt-5 grid gap-3 sm:grid-cols-2">
                          <div className="rounded-md border border-line bg-ink/50 p-4">
                            <div className="font-mono text-[.64rem] tracking-wider text-faint uppercase">на автопилоте</div>
                            <p className="mt-2 text-[.86rem] leading-relaxed text-faint">{d.dull}</p>
                          </div>
                          <div className="rounded-md border border-plum/40 bg-plum/10 p-4">
                            <div className="font-mono text-[.64rem] tracking-wider text-plum-hi uppercase">когда смотришь по сторонам</div>
                            <ul className="mt-2 flex flex-col gap-2">
                              {d.awake.map(([k, v]) => (
                                <li key={k} className="text-[.86rem] leading-relaxed text-muted">
                                  <b className="text-text">{k}</b> {v}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}

                      {d.compliments && (
                        <div className="mt-5 flex flex-col gap-2.5">
                          {d.compliments.map((c, ci) => {
                            const key = `${d.id}-${ci}`
                            const on = openComp === key
                            return (
                              <div key={key} className="rounded-md border border-line bg-ink/40">
                                <button onClick={() => { setOpenComp(on ? null : key); sfx(on ? 'close' : 'open') }}
                                  className="flex w-full items-start gap-3 px-4 py-3 text-left">
                                  <span className="flex-1 text-[.85rem] leading-relaxed text-muted italic">{c.q}</span>
                                  <span className="shrink-0 font-mono text-[.6rem] text-brass-hi">{on ? 'СКРЫТЬ' : 'РАСКРЫТЬ'}</span>
                                </button>
                                <motion.div initial={false} animate={{ height: on ? 'auto' : 0, opacity: on ? 1 : 0 }}
                                  transition={{ duration: .3 }} className="overflow-hidden">
                                  <p className="border-t border-line-soft px-4 py-3 text-[.88rem] leading-relaxed text-text/90">{c.a}</p>
                                </motion.div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  </motion.div>
                </Card>
              </motion.div>
            )
          })}
        </div>
      </section>

      <Drawer open={!!detail} onClose={() => { setDetail(null); sfx('close') }}
        eyebrow={detail ? KIND_LABEL[detail.kind] : ''} title={detail?.title || ''}>
        {detail?.body}
      </Drawer>
    </div>
  )
}