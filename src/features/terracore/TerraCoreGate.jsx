import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Lock, X, KeyRound, Loader2, ShieldAlert } from 'lucide-react'
import { db } from '@/lib/supabase'
import { useTerraCore } from '@/store/useTerraCore'
import { sfxArcade } from '@/lib/arcadeAudio'
import Portal from '@/components/Portal'

export default function TerraCoreGate({ onClose, onEnter }) {
  const unlock = useTerraCore((s) => s.unlock)
  const [val, setVal] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const submit = async () => {
    const code = val.trim()
    if (!code) { setErr('Введи код доступа.'); return }
    const client = db()
    if (!client) { setErr('Нет связи с базой. Обнови страницу.'); return }
    setBusy(true); setErr('')
    try {
      const { data: granted, error } = await client.rpc('check_vault_code', { input: code })
      if (error) throw error
      if (granted === true) {
        unlock()
        sfxArcade.jackpot()
        setBusy(false)
        onEnter()
      } else {
        setErr('Неверный код доступа сейфа.')
        sfxArcade.lose()
        setVal('')
        setBusy(false)
      }
    } catch (e) {
      setErr('Ошибка связи: ' + (e?.message || 'неизвестно'))
      setBusy(false)
    }
  }

  return (
    <Portal>
    <div className="fixed inset-0 z-[340] grid place-items-center px-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose} className="absolute inset-0 bg-ink/92 backdrop-blur-[8px]" />
      <motion.div initial={{ opacity: 0, y: 26, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 18, scale: .97 }} transition={{ type: 'spring', stiffness: 250, damping: 26 }}
        className="surface relative w-full max-w-[440px] rounded-xl p-7 text-center">
        <button onClick={onClose} className="absolute right-3 top-3 grid size-8 place-items-center rounded-md border border-line bg-raised text-faint hover:text-text" aria-label="Закрыть">
          <X size={14} />
        </button>
        <div className="mx-auto grid size-16 place-items-center rounded-xl border border-brass/50 bg-brass/12 text-brass-hi">
          <Lock size={27} />
        </div>
        <h3 className="mt-5 font-display text-xl font-extrabold">СЕКРЕТНЫЙ СЕЙФ</h3>
        <p className="mt-2 text-[.84rem] leading-relaxed text-muted">
          TerraCore — закрытый слой Лэйкора. Код доступа хранится в базе и известен только хранителю.
        </p>
        <div className="mt-5 flex items-center gap-2 rounded-md border border-line bg-ink/50 px-3">
          <KeyRound size={16} className="shrink-0 text-faint" />
          <input
            type="password" value={val} autoFocus
            onChange={(e) => { setVal(e.target.value); setErr('') }}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            placeholder="Код доступа…"
            className="w-full bg-transparent py-3 font-mono text-[.9rem] tracking-widest outline-none placeholder:tracking-normal placeholder:text-faint"
          />
        </div>
        {err && (
          <div className="mt-3 flex items-start gap-2 rounded-md border border-crimson/50 bg-crimson/12 p-2.5 text-left text-[.76rem] text-crimson-hi">
            <ShieldAlert size={14} className="mt-0.5 shrink-0" /> {err}
          </div>
        )}
        <button className="arc-lever mt-5" onClick={submit} disabled={busy}>
          {busy ? <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> ПРОВЕРКА…</span> : 'ОТКРЫТЬ СЕЙФ'}
        </button>
        <p className="mt-4 font-mono text-[.62rem] leading-relaxed text-faint">
          Доступ сохраняется на этом устройстве после первого успешного входа.
        </p>
      </motion.div>
    </div>
    </Portal>
  )
}