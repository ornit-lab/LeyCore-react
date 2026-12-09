import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '@/store/useAuth'
import { compressPhoto, uploadMedia, fmtBytes } from '@/lib/media'
import { nicknameTaken } from '@/lib/socialApi'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  UserRound, Trophy, Palette, Backpack, Coins, Trash2, Recycle, Eye, Sparkles,
  UtensilsCrossed, Heart, ChefHat, Lock, BookOpen, Library, Hash, Layers, Music4,
  Waves, ListMusic, Crown, ScrollText, Check, ArrowRight, Gamepad2, ShoppingBag,
  Flame, Wind, Dices, Gem, FlaskConical, Beef, Swords, Zap, Gauge, ImageIcon, Loader2,
  Cloud, CloudOff, RefreshCw,
} from 'lucide-react'
import { useLeycore } from '@/store/useLeycore'
import { useMenu } from '@/store/useMenu'
import { useVault } from '@/store/useVault'
import { useDictionary } from '@/store/useDictionary'
import { usePlayer } from '@/store/usePlayer'
import { useArcade } from '@/store/useArcade'
import { useTheme, ownedThemeIds } from '@/store/useTheme'
import { THEMES } from '@/data/themes'
import { ALL_ACHIEVEMENTS, ACH_CATS, CROSS_ACHIEVEMENTS, computeCross } from '@/data/achievements'
import { EXTRA_RECIPES } from '@/data/extraRecipes'
import { DEFINITIONS } from '@/data/leycore'
import { DISHES } from '@/data/dishes'
import { TALES } from '@/data/tales'
import { TERMS } from '@/data/dictionary'
import { TRACKS } from '@/data/tracks'
import { sfxArcade } from '@/lib/arcadeAudio'
import { useSyncStatus, syncNow } from '@/lib/progressSync'
import { Button, Card, Chip, SectionHead, Ring, Drawer } from '@/components/ui'
import { cn, sfx, relTime } from '@/lib/utils'
import '@/features/arcade/arcade.css'

const ICONS = {
  Eye, Sparkles, UtensilsCrossed, Heart, ChefHat, Lock, BookOpen, Library, Hash, Layers,
  Music4, Waves, ListMusic, Crown, ScrollText, Coins, Wind, Flame, Dices, Gem,
  FlaskConical, Beef, Trophy, Palette, Swords,
}

const TABS = [
  { id: 'overview', label: 'Обзор', icon: Gauge },
  { id: 'ach', label: 'Достижения', icon: Trophy },
  { id: 'inv', label: 'Инвентарь', icon: Backpack },
  { id: 'themes', label: 'Темы', icon: Palette },
]

function StatTile({ icon: Icon, label, value, sub, pct, accent = 'plum' }) {
  const map = {
    plum: 'text-plum-hi', rose: 'text-rose-hi', brass: 'text-brass-hi',
    ok: 'text-ok', info: 'text-info', crimson: 'text-crimson-hi',
  }
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3">
        <Icon size={17} className={map[accent]} />
        <span className="font-mono text-[.6rem] tracking-wider text-faint uppercase">{label}</span>
      </div>
      <div className="mt-3 font-display text-2xl leading-none font-extrabold">{value}</div>
      {sub && <div className="mt-1.5 text-[.74rem] text-faint">{sub}</div>}
      {pct !== undefined && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-raised">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-plum via-rose to-brass"
            initial={{ width: 0 }} animate={{ width: `${Math.min(100, pct)}%` }}
            transition={{ type: 'spring', stiffness: 80, damping: 20 }} />
        </div>
      )}
    </Card>
  )
}

function IdentityCard() {
  const profile = useAuth((s) => s.profile)
  const update = useAuth((s) => s.updateProfile)
  const [nick, setNick] = useState(profile?.nickname || '')
  const [state, setState] = useState('idle')
  const [avatar, setAvatar] = useState(profile?.avatar_url || '')
  const [busy, setBusy] = useState(false)
  const timer = useRef(null)

  useEffect(() => { setNick(profile?.nickname || ''); setAvatar(profile?.avatar_url || '') }, [profile?.nickname, profile?.avatar_url])
  useEffect(() => {
    clearTimeout(timer.current)
    const clean = nick.trim()
    if (!clean || clean === profile?.nickname) { setState('idle'); return }
    if (clean.length < 3) { setState('short'); return }
    setState('checking')
    timer.current = setTimeout(async () => setState(await nicknameTaken(clean) ? 'taken' : 'free'), 380)
    return () => clearTimeout(timer.current)
  }, [nick, profile?.nickname])

  const pick = useCallback(async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    setBusy(true)
    try {
      const c = await compressPhoto(f, 400, 90 * 1024)
      const { url } = await uploadMedia(c.blob, profile.id, 'avatars')
      await update({ avatar_url: url })
      setAvatar(url)
      toast.success('Аватар обновлён', { description: `${fmtBytes(c.before)} → ${fmtBytes(c.after)}` })
    } catch (err) { toast.error(err.message) }
    finally { setBusy(false) }
  }, [profile?.id, update])

  const saveNick = useCallback(async () => {
    setBusy(true)
    try { await update({ nickname: nick.trim() }); setState('idle'); toast.success('Никнейм обновлён — лидерборды подхватят его') }
    catch (e) { toast.error(e.message) }
    finally { setBusy(false) }
  }, [nick, update])

  if (!profile) return null
  return (
    <Card className="mb-5 p-5">
      <div className="flex flex-wrap items-center gap-5">
        <label className="relative cursor-pointer">
          <span className="msgr-av" style={{ width: 84, height: 84, borderRadius: 24, fontSize: 30 }}>
            {avatar ? <img src={avatar} alt="" /> : (profile.nickname?.[0] || '?').toUpperCase()}
          </span>
          <span className="absolute -bottom-1 -right-1 grid size-7 place-items-center rounded-full border border-brass/60 bg-brass text-ink">
            {busy ? <Loader2 size={13} className="animate-spin" /> : <ImageIcon size={13} />}
          </span>
          <input type="file" accept="image/*" hidden onChange={pick} />
        </label>
        <div className="min-w-[220px] flex-1">
          <div className="font-mono text-[.6rem] uppercase tracking-wider text-faint">Никнейм · виден в чатах и топах</div>
          <div className="mt-1.5 flex gap-2">
            <input className="wx-select flex-1" value={nick} maxLength={20} onChange={(e) => setNick(e.target.value)} />
            <Button variant="brass" className="!py-2 !text-[.72rem]" disabled={state !== 'free' || busy} onClick={saveNick}>Сохранить</Button>
          </div>
          <div className="mt-1.5 font-mono text-[.66rem]">
            {state === 'checking' && <span className="text-faint">проверяем…</span>}
            {state === 'free' && <span className="text-ok">свободен</span>}
            {state === 'taken' && <span className="text-crimson-hi">занят</span>}
            {state === 'short' && <span className="text-faint">минимум 3 символа</span>}
            {state === 'idle' && <span className="text-faint">ник можно менять в любой момент</span>}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[.62rem] text-faint">
            <span className="truncate">{profile.email}</span>
            <span>·</span>
            <span title="ID аккаунта — на всех устройствах должен совпадать">id {profile.id.slice(0, 8)}</span>
          </div>
        </div>
      </div>
    </Card>
  )
}

const SYNC_LABEL = {
  idle: 'ожидание',
  syncing: 'синхронизация…',
  ok: 'всё синхронизировано',
  error: 'нет связи с сервером',
}

function SyncCard() {
  const status = useSyncStatus((s) => s.status)
  const at = useSyncStatus((s) => s.at)
  const error = useSyncStatus((s) => s.error)
  const profile = useAuth((s) => s.profile)
  const [busy, setBusy] = useState(false)

  const run = useCallback(async () => {
    setBusy(true); sfx('tap')
    const res = await syncNow()
    setBusy(false)
    if (!res?.ok) {
      toast.error('Синхронизация не удалась', { description: res?.error || 'проверь сеть' })
      return
    }
    const gained = res.gained || 0
    toast.success('Прогресс синхронизирован', {
      description: gained > 0
        ? `Подтянуто с сервера: ${gained} ед. прогресса`
        : 'На всех устройствах одинаковые цифры',
    })
  }, [])

  const fail = status === 'error'
  const spin = busy || status === 'syncing'
  const Icon = fail ? CloudOff : Cloud

  return (
    <Card className="mb-5 flex flex-wrap items-center gap-4 p-4">
      <div className={cn('grid size-11 shrink-0 place-items-center rounded-lg border',
        fail ? 'border-crimson/50 bg-crimson/12 text-crimson-hi' : 'border-ok/45 bg-ok/10 text-ok')}>
        {spin ? <Loader2 size={18} className="animate-spin" /> : <Icon size={18} />}
      </div>
      <div className="min-w-[190px] flex-1">
        <div className="font-mono text-[.62rem] tracking-wider text-faint uppercase">синхронизация аккаунта</div>
        <div className={cn('mt-1 font-display text-[.92rem] font-extrabold',
          fail ? 'text-crimson-hi' : status === 'ok' ? 'text-ok' : 'text-brass-hi')}>
          {SYNC_LABEL[status] || SYNC_LABEL.idle}
        </div>
        <div className="mt-1 text-[.76rem] leading-snug text-muted">
          {fail
            ? `Сервер недоступен${error ? `: ${error}` : ''}. Прогресс сохранён на устройстве и уйдёт при восстановлении связи.`
            : at
              ? `Последняя сверка: ${relTime(at)} · id ${profile?.id?.slice(0, 8) || '—'}`
              : `Один аккаунт — одна статистика: вход с любого устройства подтягивает её. id ${profile?.id?.slice(0, 8) || '—'}`}
        </div>
      </div>
      <Button variant="ghost" className="!py-2 !text-[.72rem]" disabled={spin} onClick={run}>
        <RefreshCw size={13} className={cn(spin && 'animate-spin')} /> Синхронизировать
      </Button>
    </Card>
  )
}

export default function ProfilePage() {
  const navigate = useNavigate()
  const lc = useLeycore()
  const menu = useMenu()
  const vault = useVault()
  const dict = useDictionary()
  const pl = usePlayer()
  const arc = useArcade()
  const theme = useTheme()
  const [tab, setTab] = useState('overview')
  const [recipeDetail, setRecipeDetail] = useState(null)

  const owned = useMemo(() => ownedThemeIds(), [arc.themes])
  const ownedRecipes = arc.recipes.map((id) => EXTRA_RECIPES[id]).filter(Boolean)

  const snap = {
    defs: lc.opened.length, menuRead: menu.read.length, menuFav: menu.favorites.length,
    vaultRead: vault.read.length, vaultUnlocked: vault.unlocked,
    dictSeen: dict.seen.length, played: pl.played.length, lzFav: pl.favorites.length,
    moods: pl.moodsHeard.length, themes: owned.size, titles: arc.titles.length,
    recipes: arc.recipes.length, chips: arc.chips,
  }

  const crossUnlocked = useMemo(() => computeCross(snap), [JSON.stringify(snap)])
  const unlockedSet = useMemo(
    () => new Set([...crossUnlocked, ...arc.achievements]),
    [crossUnlocked.join(','), arc.achievements.join(',')]
  )

  useEffect(() => {
    crossUnlocked.forEach((id) => {
      const def = CROSS_ACHIEVEMENTS.find((a) => a.id === id)
      if (!def) return
      if (useArcade.getState().claimCross(id, def.reward)) {
        sfxArcade.stageUp()
        toast.success(`Достижение: ${def.title}`, {
          description: def.reward > 0 ? `${def.desc} · +${def.reward} фишек` : def.desc,
        })
      }
    })
  }, [crossUnlocked.join(',')])

  const totalAch = ALL_ACHIEVEMENTS.length
  const gotAch = ALL_ACHIEVEMENTS.filter((a) => unlockedSet.has(a.id)).length
  const achPct = Math.round((gotAch / totalAch) * 100)

  const totalProgress =
    snap.defs + snap.menuRead + snap.vaultRead + snap.dictSeen + snap.played +
    arc.spins + arc.clickerCount + arc.flappyBest + arc.mgbCooked + gotAch

  const isEmpty = totalProgress === 0 && arc.chips <= 25

  const applyTheme = (id) => {
    if (theme.setActive(id)) {
      sfxArcade.coin()
      toast.success(`Тема «${THEMES.find((t) => t.id === id)?.name}» применена`, {
        description: 'Палитра, кнопки и фон обновились по всему сайту.',
      })
    } else {
      toast.error('Тема ещё не разблокирована')
    }
  }

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-24 sm:px-6">
      <section className="py-10">
        <SectionHead
          eyebrow="профиль"
          title="Всё, что ты собрал на Лэйкоре"
          sub="Статистика по каждому разделу, достижения, титулы, секретные рецепты и палитры сайта."
          right={
            <div className="flex flex-wrap items-center gap-2">
              <div className="arc-chip-hud">
                <Coins size={22} className="text-brass-hi" />
                <div>
                  <div className="font-display text-xl leading-none font-extrabold text-brass-hi">{arc.chips}</div>
                  <div className="font-mono text-[.6rem] tracking-wider text-faint uppercase">фишек</div>
                </div>
              </div>
              <Chip className="border-brass/45 text-brass-hi"><Trophy size={11} />{gotAch}/{totalAch}</Chip>
            </div>
          }
        />

        <IdentityCard />
        <SyncCard />

        <Card className="mb-5 flex flex-wrap items-center gap-4 p-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-lg border border-brass/50 bg-brass/12 text-brass-hi">
            <UserRound size={24} />
          </div>
          <div className="min-w-[180px] flex-1">
            <div className="font-mono text-[.62rem] tracking-wider text-faint uppercase">активный титул</div>
            <div className="mt-1 font-display text-lg font-extrabold text-brass-hi">{arc.activeTitle}</div>
            <div className="mt-1 text-[.76rem] text-muted">
              Тема: <b className="text-text">{THEMES.find((t) => t.id === theme.active)?.name}</b>
              {' · '}титулов {arc.titles.length} · тем {owned.size} · рецептов {ownedRecipes.length}
            </div>
          </div>
          <Ring value={achPct} size={72} stroke={7} />
        </Card>

        <div className="mb-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {TABS.map((t) => {
            const on = tab === t.id
            return (
              <button key={t.id} onClick={() => { setTab(t.id); sfx('tap') }} className={cn('arc-tab', on && 'is-on')}>
                <span className={cn('grid size-9 shrink-0 place-items-center rounded-md border',
                  on ? 'border-brass/55 bg-brass/12 text-brass-hi' : 'border-line bg-raised text-faint')}>
                  <t.icon size={16} />
                </span>
                <span className={cn('font-display text-[.8rem] font-extrabold', on ? 'text-brass-hi' : 'text-text')}>{t.label}</span>
              </button>
            )
          })}
        </div>

        {isEmpty && tab === 'overview' ? (
          <Card className="p-8 text-center sm:p-12">
            <div className="mx-auto grid size-16 place-items-center rounded-xl border border-brass/45 bg-brass/10 text-brass-hi">
              <Sparkles size={28} />
            </div>
            <h3 className="mt-5 font-display text-xl font-extrabold sm:text-2xl">Пока пусто — и это нормально</h3>
            <p className="mx-auto mt-3 max-w-lg text-[.92rem] leading-relaxed text-muted">
              Играй в аркады, рассматривай сайт, раскрывай определения и термины — награды сами тебя найдут.
              Каждый раздел приносит фишки, титулы, темы и секретные рецепты.
            </p>
            <div className="mx-auto mt-7 grid max-w-2xl gap-2.5 sm:grid-cols-2">
              {[
                { to: '/arcade', icon: Gamepad2, t: 'Крути казино', s: 'Фишки, титулы и палитры' },
                { to: '/menu', icon: UtensilsCrossed, t: 'Изучай меню', s: '21 рецепт и ачивка «Кулинар»' },
                { to: '/vault', icon: Library, t: 'Читай хранилище', s: '18 текстов со скрытыми акростихами' },
                { to: '/dictionary', icon: BookOpen, t: 'Раскрывай словарь', s: '86 терминов до «Лексикографа»' },
              ].map((x) => (
                <button key={x.to} onClick={() => navigate(x.to)}
                  className="flex items-center gap-3 rounded-lg border border-line bg-raised p-3.5 text-left transition hover:border-brass/50">
                  <x.icon size={18} className="shrink-0 text-brass-hi" />
                  <span className="min-w-0">
                    <span className="block font-display text-[.82rem] font-bold">{x.t}</span>
                    <span className="mt-0.5 block text-[.72rem] text-faint">{x.s}</span>
                  </span>
                  <ArrowRight size={14} className="ml-auto shrink-0 text-faint" />
                </button>
              ))}
            </div>
          </Card>
        ) : tab === 'overview' ? (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatTile icon={Eye} label="познание" value={`${snap.defs}/${DEFINITIONS.length}`}
                sub="определений раскрыто" pct={(snap.defs / DEFINITIONS.length) * 100} accent="plum" />
              <StatTile icon={ChefHat} label="кухня" value={`${snap.menuRead}/${DISHES.length}`}
                sub={`избранное: ${snap.menuFav}`} pct={(snap.menuRead / DISHES.length) * 100} accent="crimson" />
              <StatTile icon={Library} label="хранилище" value={`${snap.vaultRead}/${TALES.length}`}
                sub={vault.unlocked ? 'сейф взломан' : 'сейф закрыт'} pct={(snap.vaultRead / TALES.length) * 100} accent="rose" />
              <StatTile icon={Hash} label="словарь" value={`${snap.dictSeen}/${TERMS.length}`}
                sub={`закладок: ${dict.favorites.length}`} pct={(snap.dictSeen / TERMS.length) * 100} accent="info" />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatTile icon={Music4} label="лейкостаз" value={`${snap.played}/${TRACKS.length}`}
                sub={`настроений: ${snap.moods}/3 · избранное ${snap.lzFav}`} pct={(snap.played / TRACKS.length) * 100} accent="ok" />
              <StatTile icon={Dices} label="казино" value={arc.spins} sub={`мусор на складе: ${arc.junk}`} accent="brass" />
              <StatTile icon={Wind} label="царевна" value={arc.flappyBest} sub="рекорд колонн" accent="rose" />
              <StatTile icon={Beef} label="кликер" value={arc.clickerCount.toLocaleString('ru-RU')} sub="бургеров собрано" accent="crimson" />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatTile icon={ChefHat} label="мгб" value={arc.mgbCooked} sub="бургеров собрано" accent="plum" />
              <StatTile icon={Crown} label="титулы" value={arc.titles.length} sub={`активен: ${arc.activeTitle}`} accent="brass" />
              <StatTile icon={Palette} label="темы" value={owned.size} sub={`из ${THEMES.length} доступных`} pct={(owned.size / THEMES.length) * 100} accent="rose" />
              <StatTile icon={ScrollText} label="секретные" value={ownedRecipes.length} sub="рецептов открыто" accent="ok" />
            </div>

            <Card className="p-5">
              <div className="mb-4 flex items-center gap-2 font-display text-[.92rem] font-extrabold">
                <Zap size={15} className="text-brass-hi" /> Активность по разделам
              </div>
              <div className="flex flex-col gap-3">
                {[
                  ['Главная · определения', snap.defs, DEFINITIONS.length],
                  ['Меню Василича', snap.menuRead, DISHES.length],
                  ['Хранилище', snap.vaultRead, TALES.length],
                  ['Словарь', snap.dictSeen, TERMS.length],
                  ['Лейкостаз', snap.played, TRACKS.length],
                  ['Достижения', gotAch, totalAch],
                ].map(([label, v, max]) => (
                  <div key={label}>
                    <div className="mb-1 flex items-center justify-between font-mono text-[.68rem]">
                      <span className="text-muted">{label}</span>
                      <span className="text-faint">{v}/{max}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-raised">
                      <motion.div className="h-full rounded-full"
                        style={{ background: 'linear-gradient(90deg, var(--color-plum), var(--color-rose) 55%, var(--color-brass))' }}
                        initial={{ width: 0 }} animate={{ width: `${Math.min(100, (v / max) * 100)}%` }}
                        transition={{ type: 'spring', stiffness: 70, damping: 20 }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        ) : null}

        {tab === 'ach' && (
          <div className="flex flex-col gap-5">
            {ACH_CATS.map((cat) => {
              const items = ALL_ACHIEVEMENTS.filter((a) => a.cat === cat)
              if (!items.length) return null
              const got = items.filter((a) => unlockedSet.has(a.id)).length
              return (
                <Card key={cat} className="p-5">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="font-display text-[.92rem] font-extrabold">{cat}</div>
                    <span className="font-mono text-[.68rem] text-faint">{got}/{items.length}</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {items.map((a) => {
                      const has = unlockedSet.has(a.id)
                      const Icon = ICONS[a.icon] || Trophy
                      return (
                        <div key={a.id} className={cn('arc-ach-row', has && 'is-got')}>
                          <span className={cn('grid size-9 shrink-0 place-items-center rounded-md border',
                            has ? 'border-brass/50 bg-brass/14 text-brass-hi' : 'border-line bg-raised text-faint')}>
                            {has ? <Icon size={15} /> : <Lock size={14} />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className={cn('truncate font-display text-[.76rem] font-bold', has ? 'text-brass-hi' : 'text-text')}>{a.title}</div>
                            <div className="mt-0.5 text-[.68rem] leading-snug text-faint">{a.desc}</div>
                          </div>
                          {a.reward > 0 && <span className="shrink-0 font-mono text-[.64rem] text-brass">+{a.reward}</span>}
                        </div>
                      )
                    })}
                  </div>
                </Card>
              )
            })}
          </div>
        )}

        {tab === 'inv' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="flex flex-col gap-5">
              <Card className="p-5">
                <div className="mb-3 flex items-center gap-2 font-display text-[.92rem] font-extrabold">
                  <Crown size={15} className="text-brass-hi" /> Титулы
                </div>
                <div className="flex flex-wrap gap-2">
                  {arc.titles.map((t) => (
                    <button key={t} onClick={() => { arc.setActiveTitle(t); sfxArcade.tick(); toast(`Титул «${t}» активен`) }}
                      className={cn('rounded-md border px-3 py-2 font-display text-[.72rem] font-bold transition',
                        arc.activeTitle === t ? 'border-brass/60 bg-brass/16 text-brass-hi' : 'border-line bg-raised text-muted hover:text-text')}>
                      {t}
                    </button>
                  ))}
                </div>
                <Button variant="ghost" className="mt-4 !py-2 !text-[.72rem]" onClick={() => navigate('/shop')}>
                  <ShoppingBag size={13} /> Купить ещё титулы
                </Button>
              </Card>

              <Card className="p-5">
                <div className="mb-3 flex items-center gap-2 font-display text-[.92rem] font-extrabold">
                  <ScrollText size={15} className="text-plum-hi" /> Секретные рецепты ({ownedRecipes.length})
                </div>
                {ownedRecipes.length === 0 ? (
                  <p className="text-[.82rem] text-faint">
                    Пока пусто. Рецепты падают в казино, кликере и продаются в магазине.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {ownedRecipes.map((r) => (
                      <button key={r.id} onClick={() => { sfx('open'); setRecipeDetail(r) }}
                        className="rounded-md border border-line-soft bg-ink/40 p-3 text-left transition hover:border-plum/50">
                        <div className="flex items-center justify-between gap-2">
                          <span className="min-w-0 truncate font-display text-[.78rem] font-bold">{r.title}</span>
                          <span className="shrink-0 font-mono text-[.62rem] text-brass">{r.kcal}</span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[.7rem] leading-snug text-faint">{r.laykor}</p>
                      </button>
                    ))}
                  </div>
                )}
                <Button variant="ghost" className="mt-4 !py-2 !text-[.72rem]" onClick={() => navigate('/menu')}>
                  <UtensilsCrossed size={13} /> Открыть в меню
                </Button>
              </Card>
            </div>

            <Card className="h-fit p-5">
              <div className="mb-3 flex items-center gap-2 font-display text-[.92rem] font-extrabold">
                <Trash2 size={15} className="text-faint" /> Склад мусора
              </div>
              <div className="font-display text-3xl font-extrabold text-brass-hi">{arc.junk}</div>
              <p className="mt-2 text-[.78rem] leading-relaxed text-muted">
                10 единиц мусора перерабатываются в 5 фишек. Мусор падает при проигрыше в казино.
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-raised">
                <div className="h-full rounded-full bg-gradient-to-r from-plum to-brass" style={{ width: `${Math.min(100, (arc.junk / 10) * 100)}%` }} />
              </div>
              <Button variant="brass" className="mt-4 w-full !py-2 !text-[.74rem]" disabled={arc.junk < 10}
                onClick={() => { if (useArcade.getState().recycle()) { sfxArcade.coin(); toast.success('10 мусора → 5 фишек') } }}>
                <Recycle size={14} /> Переработать
              </Button>
            </Card>
          </div>
        )}

        {tab === 'themes' && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {THEMES.map((t) => {
              const has = owned.has(t.id)
              const isActive = theme.active === t.id
              return (
                <Card key={t.id} className={cn('overflow-hidden p-4 transition', isActive && 'border-brass/60')}>
                  <div className="theme-swatch-row">
                    {t.swatch.map((c) => <span key={c} className="theme-swatch" style={{ background: c }} />)}
                  </div>
                  <div className="mt-3 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display text-[.9rem] font-extrabold">{t.name}</div>
                      <div className="mt-1 text-[.74rem] leading-snug text-faint">{t.desc}</div>
                    </div>
                    {isActive && <Check size={16} className="shrink-0 text-brass-hi" />}
                  </div>
                  <div className="mt-3 font-mono text-[.62rem] tracking-wider text-faint uppercase">
                    {t.source === 'free' ? 'базовая' : t.source === 'casino' ? 'казино' : t.source === 'clicker' ? 'кликер-пасс' : `магазин · ${t.price} фишек`}
                  </div>
                  {has ? (
                    <Button variant={isActive ? 'ghost' : 'brass'} className="mt-3 w-full !py-2 !text-[.74rem]"
                      disabled={isActive} onClick={() => applyTheme(t.id)}>
                      {isActive ? 'Применена' : 'Применить тему'}
                    </Button>
                  ) : (
                    <Button variant="ghost" className="mt-3 w-full !py-2 !text-[.74rem]"
                      onClick={() => navigate(t.source === 'shop' ? '/shop' : '/arcade')}>
                      <Lock size={13} /> {t.source === 'shop' ? 'Купить в магазине' : 'Выбить в аркаде'}
                    </Button>
                  )}
                </Card>
              )
            })}
          </div>
        )}
      </section>

      <Drawer open={!!recipeDetail} onClose={() => { setRecipeDetail(null); sfx('close') }}
        eyebrow="Секретный рецепт" title={recipeDetail?.title || ''}>
        {recipeDetail
          ? `СОСТАВ\n${recipeDetail.composition}\n\nПРИГОТОВЛЕНИЕ\n${recipeDetail.cooking}\n\nЛЭЙКОР\n${recipeDetail.laykor}\n\nИСТОРИЯ\n${recipeDetail.story}`
          : ''}
      </Drawer>
    </div>
  )
}