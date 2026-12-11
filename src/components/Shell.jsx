import { useEffect, useState, lazy, Suspense } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Zap, Music4, UtensilsCrossed, BookOpen, Library, Gamepad2, UserRound, ShoppingBag,
  Volume2, VolumeX, Lock, Menu, X, Sparkles, Settings2, LogOut, RefreshCw,
} from 'lucide-react'
import { useLeycore } from '@/store/useLeycore'
import { useArcade } from '@/store/useArcade'
import { useTerraCore } from '@/store/useTerraCore'
import { useAuth } from '@/store/useAuth'
import { usePlayerTrackId } from '@/lib/player'
import { useWeather } from '@/hooks/useWeather'
import { useSnowCap } from '@/hooks/useSnowCap'
import { useSocialSync } from '@/lib/useSocialSync'
import { cn, sfx } from '@/lib/utils'
import NowPlayingBar from '@/components/NowPlayingBar'
import MessengerLauncher from '@/components/MessengerLauncher'
import Lamp, { LampScrim } from '@/components/Lamp'
import WeatherChip from '@/features/weather/WeatherChip'
import '@/features/auth/auth.css'

const Messenger = lazy(() => import('@/features/messenger/Messenger'))
const AuthGate = lazy(() => import('@/features/auth/AuthGate'))
const TerraCoreGate = lazy(() => import('@/features/terracore/TerraCoreGate'))
const WeatherOverlay = lazy(() => import('@/features/weather/WeatherOverlay'))
const WeatherBobnit = lazy(() => import('@/features/weather/WeatherBobnit'))

const CORE = [
  { to: '/', label: 'Главная', icon: Zap },
  { to: '/leykostaz', label: 'Лейкостаз', icon: Music4 },
  { to: '/menu', label: 'Меню Василича', icon: UtensilsCrossed },
  { to: '/vault', label: 'Хранилище', icon: Library },
  { to: '/dictionary', label: 'Словарь', icon: BookOpen },
]
const ARCADE_NAV = [
  { to: '/profile', label: 'Профиль', icon: UserRound },
  { to: '/arcade', label: 'Аркада', icon: Gamepad2 },
  { to: '/shop', label: 'Магазин', icon: ShoppingBag },
]

function CoreLinks({ onPick }) {
  const unlocked = useTerraCore((s) => s.unlocked)
  return (
    <nav className="flex flex-col gap-1.5">
      {CORE.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} onClick={() => { sfx('tap'); onPick?.() }}
          className={({ isActive }) => cn('flex items-center gap-3 rounded-md border px-3 py-2.5 text-sm transition',
            isActive ? 'border-plum/60 bg-plum/14 text-text' : 'border-transparent text-muted hover:border-line hover:bg-raised hover:text-text')}>
          <Icon size={17} className="text-plum-hi" /><span className="font-medium">{label}</span>
        </NavLink>
      ))}
      {unlocked && (
        <NavLink to="/terracore" onClick={() => { sfx('tap'); onPick?.() }}
          className={({ isActive }) => cn('flex items-center gap-3 rounded-md border px-3 py-2.5 text-sm transition',
            isActive ? 'border-brass/60 bg-brass/14 text-brass-hi' : 'border-brass/25 text-brass/80 hover:border-brass/50 hover:text-brass-hi')}>
          <Lock size={17} /><span className="font-medium">TerraCore</span>
        </NavLink>
      )}
      <NavLink to="/settings" onClick={() => { sfx('tap'); onPick?.() }}
        className={({ isActive }) => cn('flex items-center gap-3 rounded-md border px-3 py-2.5 text-sm transition',
          isActive ? 'border-plum/60 bg-plum/14 text-text' : 'border-transparent text-muted hover:border-line hover:bg-raised hover:text-text')}>
        <Settings2 size={17} className="text-plum-hi" /><span className="font-medium">Настройки</span>
      </NavLink>
    </nav>
  )
}

function ArcadeCluster({ onPick, compact }) {
  const on = useLeycore((s) => s.arcadeMode)
  const toggle = useLeycore((s) => s.toggleArcadeMode)
  const chips = useArcade((s) => s.chips)
  return (
    <div className={cn('nav-arcade-cluster', on && 'is-live')}>
      <div className="mb-2 flex items-center gap-2 px-1">
        <Sparkles size={13} className={on ? 'text-brass-hi' : 'text-faint'} />
        <span className={cn('font-mono text-[.6rem] tracking-[.16em] uppercase', on ? 'text-brass-hi' : 'text-faint')}>аркадный режим</span>
        {on && <span className="ml-auto font-mono text-[.62rem] text-brass">{chips} 🪙</span>}
      </div>
      <AnimatePresence initial={false}>
        {on && (
          <motion.nav initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: .28, ease: [.16, 1, .3, 1] }} className="overflow-hidden">
            <div className="flex flex-col gap-1 pb-2">
              {ARCADE_NAV.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} onClick={() => { sfx('tap'); onPick?.() }}
                  className={({ isActive }) => cn('nav-arcade-link', isActive && 'is-active')}>
                  <Icon size={16} /><span className="font-medium">{label}</span>
                </NavLink>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
      <button onClick={() => { const v = toggle(); sfx(v ? 'open' : 'close') }} aria-pressed={on}
        className="flex w-full items-center gap-3 rounded-md border border-line bg-raised px-3 py-2.5 text-left transition hover:border-brass/50">
        <span className={cn('arc-switch', on && 'is-on')}><span className="arc-switch-knob" /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[.74rem] font-bold">{on ? 'Включён' : 'Выключен'}</span>
          {!compact && <span className="mt-0.5 block text-[.66rem] leading-snug text-faint">{on ? 'Профиль, аркада и магазин активны' : 'Только чтение и музыка'}</span>}
        </span>
      </button>
    </div>
  )
}

function SoundToggle({ className }) {
  const sound = useLeycore((s) => s.sound)
  const toggle = useLeycore((s) => s.toggleSound)
  return (
    <button onClick={() => { const v = toggle(); if (v) sfx('open') }} aria-pressed={sound}
      className={cn('flex items-center justify-center gap-2 rounded-md border px-2.5 py-2 font-mono text-[.66rem] tracking-wider uppercase transition',
        sound ? 'border-ok/50 bg-ok/12 text-ok' : 'border-line bg-raised text-faint', className)}>
      {sound ? <Volume2 size={15} /> : <VolumeX size={15} />}
      <span className="hidden xl:inline">{sound ? 'звук вкл' : 'звук выкл'}</span>
    </button>
  )
}

/* bar — компактные иконки в шапке; drawer — полноразмерные кнопки в бургер-меню */
function AccountControls({ variant = 'bar', onPick }) {
  const status = useAuth((s) => s.status)
  const profile = useAuth((s) => s.profile)
  const navigate = useNavigate()
  const door = variant === 'drawer'
    ? 'auth-door hdr-door-drawer w-full justify-center'
    : 'auth-door hdr-door'
  const swap = variant === 'drawer'
    ? 'auth-swap hdr-swap-drawer w-full gap-2 px-3'
    : 'auth-swap hdr-swap'
  const pick = () => onPick?.()

  if (status !== 'ready') {
    return (
      <button className={variant === 'drawer' ? 'auth-door hdr-door-drawer w-full justify-center' : 'auth-door hdr-door-entry'}
        onClick={() => { pick(); useAuth.getState().openGate('login') }}>
        <LogOut size={15} className="rotate-180" /><span>Войти</span>
      </button>
    )
  }
  return (
    <>
      <button className={variant === 'drawer' ? 'auth-chip w-full justify-start' : 'auth-chip'}
        onClick={() => { pick(); navigate('/profile') }} title={`${profile?.nickname} · ${profile?.title}`}>
        {profile?.avatar_url
          ? <img src={profile.avatar_url} alt="" />
          : <span className="fb">{(profile?.nickname?.[0] || '?').toUpperCase()}</span>}
        <span className={cn('nm truncate font-display text-[.72rem] font-bold',
          variant === 'drawer' ? 'hdr-nm-drawer block max-w-none' : 'hidden max-w-[110px] lg:block')}>
          {profile?.nickname}
        </span>
      </button>
      <button className={swap} title="Сменить аккаунт"
        onClick={() => { pick(); sfx('tap'); useAuth.getState().switchAccount() }}>
        <RefreshCw size={15} />{variant === 'drawer' && <span className="font-mono text-[.66rem] tracking-wider uppercase">сменить аккаунт</span>}
      </button>
      <button className={door} title="Выйти"
        onClick={() => { pick(); sfx('close'); useAuth.getState().signOut() }}>
        <LogOut size={15} /><span>Выйти</span>
      </button>
    </>
  )
}

export default function Shell({ children }) {
  const [open, setOpen] = useState(false)
  const [gate, setGate] = useState(false)
  const [clock, setClock] = useState(() => new Date())
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const trackId = usePlayerTrackId()
  const unlocked = useTerraCore((s) => s.unlocked)
  const authStatus = useAuth((s) => s.status)
  useWeather()
  useSnowCap()
  useSocialSync()

  const barVisible = Boolean(trackId) && pathname !== '/leykostaz'
  const onTerra = pathname === '/terracore'

  useEffect(() => { const t = setInterval(() => setClock(new Date()), 30000); return () => clearInterval(t) }, [])
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'auto' }); setOpen(false) }, [pathname])
  useEffect(() => { void useAuth.getState().boot() }, [])

  const openSafe = () => {
    if (unlocked) { navigate('/terracore'); sfx('open') } else { setGate(true); sfx('tap') }
  }

  return (
    <div className="relative min-h-screen">
      <div className="aurora" /><div className="grain" />

      <header className="glass fixed inset-x-0 top-0 z-50 h-16">
        <div className="mx-auto flex h-full max-w-[1440px] items-center gap-1.5 px-2.5 sm:gap-3 sm:px-6">
          <button onClick={() => { sfx('tap'); setOpen(true) }}
            className="grid size-9 shrink-0 place-items-center rounded-md border border-line bg-raised text-muted lg:hidden" aria-label="Меню">
            <Menu size={17} />
          </button>
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="grid size-8 shrink-0 place-items-center rounded-md border border-plum-deep bg-gradient-to-b from-plum-hi to-plum sm:size-9"><Zap size={16} /></div>
            <div className="min-w-0">
              <div className="hdr-word truncate font-display text-[.88rem] leading-none font-extrabold tracking-tight sm:text-[.95rem]">LEYCORE</div>
              <div className="mt-1 hidden truncate font-mono text-[.6rem] tracking-[.18em] text-faint uppercase md:block">карта восприятия</div>
            </div>
          </div>
          <Lamp />
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="hidden items-center gap-2 font-mono text-[.7rem] text-muted 2xl:flex">
              <span className="size-1.5 rounded-full bg-ok" style={{ animation: 'pulseDot 2.4s infinite' }} />
              {clock.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
            </div>
            <WeatherChip />
            <button onClick={openSafe}
              className={cn('flex items-center gap-2 rounded-md border px-2.5 py-2 font-mono text-[.66rem] tracking-wider uppercase transition',
                unlocked ? 'border-brass/60 bg-brass/14 text-brass-hi' : 'border-line bg-raised text-muted hover:border-brass/50 hover:text-brass-hi')}
              title="Секретный сейф TerraCore">
              <Lock size={15} /><span className="hidden xl:inline">{unlocked ? 'TerraCore' : 'Сейф'}</span>
            </button>
            <SoundToggle className="hdr-sound" />
            <AccountControls />
          </div>
        </div>
      </header>

      <aside className="fixed top-16 bottom-0 left-0 z-40 hidden w-[264px] flex-col overflow-y-auto border-r border-line bg-base/70 px-4 py-6 lg:flex">
        <div className="chip mb-4 self-start border-line-soft">навигация</div>
        <CoreLinks />
        <div className="hair my-5" />
        <ArcadeCluster />
        <div className="mt-auto pt-6 font-mono text-[.62rem] tracking-wider text-faint/70 uppercase">leycore · social</div>
      </aside>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[70] lg:hidden">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setOpen(false)} className="absolute inset-0 bg-ink/80 backdrop-blur-sm" />
            <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 280, damping: 30 }}
              className="absolute top-0 left-0 flex h-full w-[min(290px,86vw)] flex-col overflow-y-auto border-r border-line bg-base px-4 py-5">
              <div className="mb-5 flex items-center justify-between">
                <span className="font-display text-sm font-extrabold">LEYCORE</span>
                <button onClick={() => setOpen(false)} className="grid size-8 place-items-center rounded-md border border-line bg-raised text-muted" aria-label="Закрыть"><X size={15} /></button>
              </div>
              <CoreLinks onPick={() => setOpen(false)} />
              <div className="hair my-5" />
              <ArcadeCluster onPick={() => setOpen(false)} compact />
              {/* звук и аккаунт: на узких экранах уезжают из шапки сюда */}
              <div className="hair my-5" />
              <div className="flex flex-col gap-2">
                <div className="px-1 font-mono text-[.6rem] tracking-[.16em] text-faint uppercase">звук и аккаунт</div>
                <SoundToggle className="hdr-drawer-sound w-full" />
                <AccountControls variant="drawer" onPick={() => setOpen(false)} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <main className={cn('relative z-10 pt-16 lg:pl-[264px]', barVisible && 'pb-20')}>{children}</main>

      {!onTerra && (
        <footer className={cn('relative z-10 border-t border-line px-6 py-8 lg:pl-[290px]', barVisible && 'pb-28')}>
          <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-[.68rem] text-faint">
            <span>© 2026 LEYCORE</span>
          </div>
        </footer>
      )}

      <NowPlayingBar />
      {authStatus === 'ready' && <MessengerLauncher />}
      <LampScrim />

      <Suspense fallback={null}>
        <AuthGate />
        <Messenger />
        <WeatherBobnit />
        <WeatherOverlay />
        {gate && <TerraCoreGate onClose={() => setGate(false)} onEnter={() => { setGate(false); navigate('/terracore') }} />}
      </Suspense>
    </div>
  )
}