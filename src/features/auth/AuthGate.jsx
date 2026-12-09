import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Mail, KeyRound, AtSign, ArrowRight, Loader2, Check, X, Sparkles } from 'lucide-react'
import Portal from '@/components/Portal'
import { useAuth } from '@/store/useAuth'
import { Button } from '@/components/ui'
import { sfx } from '@/lib/utils'
import './auth.css'

const MODES = [['login', 'Вход'], ['register', 'Регистрация'], ['magic', 'Magic Link']]

function NicknameStep() {
  const claim = useAuth((s) => s.claimNickname)
  const check = useAuth((s) => s.checkNick)
  const error = useAuth((s) => s.error)
  const email = useAuth((s) => s.user?.email || '')
  const [nick, setNick] = useState('')
  const [state, setState] = useState('idle')
  const [busy, setBusy] = useState(false)
  const timer = useRef(null)

  useEffect(() => {
    clearTimeout(timer.current)
    const clean = nick.trim()
    if (clean.length < 3) { setState('idle'); return }
    setState('checking')
    timer.current = setTimeout(async () => {
      const taken = await check(clean)
      setState(taken ? 'taken' : 'free')
    }, 380)
    return () => clearTimeout(timer.current)
  }, [nick, check])

  const submit = async () => {
    setBusy(true); sfx('tap')
    const ok = await claim(nick)
    setBusy(false)
    if (ok) sfx('chime')
  }

  return (
    <>
      <div className="auth-top">
        <div className="auth-mark">LEYCORE</div>
        <p className="auth-sub">
          Почта <b className="text-text">{email}</b> подтверждена.<br />
          Выбери никнейм — он будет виден в чатах, каналах и лидербордах.
        </p>
      </div>
      <div className="auth-body">
        <div>
          <label className="auth-label">Уникальный никнейм</label>
          <input
            className="auth-input mt-1.5" autoFocus value={nick} maxLength={20}
            placeholder="Например: Пожиратель Галактик"
            onChange={(e) => setNick(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && state === 'free' && submit()}
          />
          <div className="auth-nick-state mt-2">
            {state === 'checking' && <><Loader2 size={12} className="animate-spin text-faint" /><span className="text-faint">проверяем занятость…</span></>}
            {state === 'free' && <><Check size={12} className="text-ok" /><span className="text-ok">свободен</span></>}
            {state === 'taken' && <><X size={12} className="text-crimson-hi" /><span className="text-crimson-hi">уже занят</span></>}
            {state === 'idle' && <span className="text-faint">от 3 символов, буквы и цифры</span>}
          </div>
        </div>
        {error && <div className="auth-msg err">{error}</div>}
        <Button className="w-full" disabled={state !== 'free' || busy} onClick={submit}>
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />} Войти в Лэйкор
        </Button>
        <button className="auth-hint text-left hover:text-text" onClick={() => useAuth.getState().signOut()}>
          Выйти и использовать другую почту
        </button>
      </div>
    </>
  )
}

export default function AuthGate() {
  const status = useAuth((s) => s.status)
  const open = useAuth((s) => s.gateOpen)
  const mode = useAuth((s) => s.gateMode)
  const error = useAuth((s) => s.error)
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { void useAuth.getState().boot() }, [])

  const run = useCallback(async () => {
    if (!email.trim()) return
    setBusy(true); sfx('tap')
    const st = useAuth.getState()
    if (mode === 'login') await st.signIn(email.trim(), pass)
    else if (mode === 'register') await st.signUp(email.trim(), pass)
    else await st.magic(email.trim())
    setBusy(false)
  }, [email, pass, mode])

  const visible = open && status !== 'ready' && status !== 'loading'

  return (
    <Portal>
      <AnimatePresence>
        {visible && (
          <motion.div className="auth-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div
              className="auth-card"
              initial={{ opacity: 0, y: 26, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: .97 }}
              transition={{ type: 'spring', stiffness: 250, damping: 26 }}
            >
              {status === 'nickname' ? <NicknameStep /> : (
                <>
                  <div className="auth-top">
                    <div className="auth-mark">LEYCORE</div>
                    <p className="auth-sub">
                      Один аккаунт на весь Лэйкор: чаты, каналы, лидерборды, фишки и титулы.
                      Никнейм можно менять в профиле — прогресс останется.
                    </p>
                  </div>
                  <div className="auth-tabs">
                    {MODES.map(([k, l]) => (
                      <button key={k} className={`auth-tab${mode === k ? ' on' : ''}`}
                        onClick={() => { useAuth.setState({ gateMode: k, error: '' }); sfx('tap') }}>{l}</button>
                    ))}
                  </div>
                  <div className="auth-body">
                    <div>
                      <label className="auth-label">Почта</label>
                      <div className="relative mt-1.5">
                        <AtSign size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                        <input className="auth-input !pl-9" type="email" autoComplete="email" value={email}
                          placeholder="you@leycore.dev" onChange={(e) => setEmail(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && run()} />
                      </div>
                    </div>
                    {mode !== 'magic' && (
                      <div>
                        <label className="auth-label">Пароль</label>
                        <div className="relative mt-1.5">
                          <KeyRound size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                          <input className="auth-input !pl-9" type="password" value={pass}
                            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                            placeholder="минимум 6 символов" onChange={(e) => setPass(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && run()} />
                        </div>
                      </div>
                    )}
                    {error && <div className={`auth-msg ${error.includes('отправлен') || error.includes('улетела') ? 'ok' : 'err'}`}>{error}</div>}
                    <Button className="w-full" disabled={busy || !email.trim() || (mode !== 'magic' && pass.length < 6)} onClick={run}>
                      {busy ? <Loader2 size={15} className="animate-spin" /> : mode === 'magic' ? <Mail size={15} /> : <ArrowRight size={15} />}
                      {mode === 'login' ? 'Войти' : mode === 'register' ? 'Создать аккаунт' : 'Прислать ссылку'}
                    </Button>
                    <p className="auth-hint">
                      {mode === 'magic'
                        ? 'Одноразовая ссылка придёт на почту — пароль не нужен.'
                        : 'Пароль хранит Supabase Auth. Никнейм выбирается отдельно и меняется в любой момент.'}
                    </p>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  )
}