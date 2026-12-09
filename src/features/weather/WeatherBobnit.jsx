import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Portal from '@/components/Portal'
import { useWeatherStore, selectKind, selectActive } from '@/store/useWeather'
import { bobnitArt } from '@/features/arcade/bobnitArt'
import {
  MASCOT_SRC, MASCOT_LINES, MASCOT_WINDOW,
  timeMascotKind, resolveMascotKind, isTimeMascot, mascotArt,
} from '@/data/weatherMascots'
import { sfx } from '@/lib/utils'
import './weather.css'
import { asset } from '@/lib/asset'

const SRC = {
  snow: asset('/bobnit_weather_winter.webp'),
  rain: asset('/bobnit_weather_rain.webp'),
  summer: asset('/bobnit_weather_summer.webp'),
  autumn: asset('/bobnit_weather_autumn.webp'),
  spring: asset('/bobnit_weather_spring.webp'),
  ...MASCOT_SRC,
}
const STAGE = { snow: 3, rain: 1, summer: 2, autumn: 3, spring: 1, morning: 2, night: 3 }

const LINES = {
  snow: [
    'Бр-р-р. Снег. У меня котлеты замерзли, а это уже преступление',
    'Сугробы по колено. Иду греться двойным чизбургером. Это не обжорство, это выживание',
    'Шапка на мне, сыр внутри меня. Баланс вселенной восстановлен, можно не волноваться',
    'Снежинки падают как соль на мою картошку. Кулинарный бог сегодня на моей стороне',
    'На улице -20, а в моем бургере +100. Кто тут еще не согрелся?',
    'Зима близко. Но мой аппетит ещё ближе. Прячьтесь',
    'Снег скрипит, зубы стучат, но бургер в руке не дрожит. Профессионализм',
    'Этот снегопад - идеальная погода, чтобы сожрать 3000 калорий и сказать, что это для терморегуляции',
  ],
rain: [
    'Дождь. Самое время для бургера и пледа. Или бургера без пледа. Главное — бургер',
    'Лужи по колено, аппетит по горло. Классика жанра',
    'Капает с неба. У меня капает соус. Мы с небом на одной волне, но у меня вкуснее',
    'Зонт не взял, зато взял двойную котлету. Приоритеты расставлены правильно',
    'Дождь смывает грехи. И пыль с моих кроссовок. А бургер смывает грусть',
    'Сыро, холодно, мерзко. Идеальная погода, чтобы заказать доставку и не выходить из дома',
    'Пасмурно. Настроение - меланхолия. Лечение - чизбургер с беконом. Проверено',
    'Капли стучат по подоконнику, а я стучу по клавиатуре. Всё как надо',
  ],
  summer: [
    'Жара. Плавлюсь, но очки держат образ. И жир не течёт. Пока что',
    'Солнце шпарит как моя сковорода. Уважаю коллегу, но конкуренцию не приветствую',
    'Пылинки в луче - это космос на минималках. Смотри и кайфуй, пока я ем мороженое',
    'Лето. Гриль работает, я работаю, все работают. Даже этот ленивый кот, кажется, работает',
    'Готов жарить не только котлеты, но и воздух вокруг',
    'Солнце печёт, асфальт плавится, и я вместе с ним. Спасает только мороженое',
    'Летний зной. Даже мухи летают медленно. А я - ещё медленнее, но с бургером',
    'Кто-то едет на море, а я просто включаю вентилятор и жарю котлеты. Отдых удался',
  ],
  autumn: [
    'Листья летят, а я иду есть. Ветер не помеха, если у тебя есть бургер',
    'Осень. Всё падает, кроме моего аппетита. Он стабилен, как скала',
    'Шарф надет, бургер в руке. Сезон официально открыт, можно не стесняться',
    'Ветер сдувает листья и последние оправдания не поесть. Ура',
    'Пахнет дождём, листьями и жареным мясом',
    'Осень - время собирать листья. Или котлеты. Кто как понимает',
    'Листва шуршит под ногами, а у меня шуршит фольга от бургера. Гармония',
    'Холодает. Значит, нужно больше слоёв одежды и больше слоёв в бургере',
  ],
  spring: [
    'Капли на кнопках, свежесть в воздухе. Оттепель в душе. И в животе',
    'Весна. Всё блестит, даже я. Немного. Ладно, просто лосьон',
    'Дымка, зелень, первая зелень. Ладно, просто зелень и бургер. Главное - бургер',
    'Растаяло. Пора выкатывать гриль на улицу и звать всех на шашлыки',
    'Птички поют, солнце светит, а я думаю о том, где взять свежие овощи для бургера',
    'Весенняя аллергия? Не слышал. У меня аллергия только на пустой холодильник',
    'Всё цветёт. Даже моя лень начинает цвести и превращаться в желание поесть',
    'Оттепель. Снег тает, ручьи бегут. А я бегу за бургером. Приоритеты',
  ],
  ...MASCOT_LINES,
}

function Figure({ kind }) {
  const timed = isTimeMascot(kind)
  const fallback = timed ? mascotArt(kind, 208) : bobnitArt(STAGE[kind] ?? 2, 208)
  const [src, setSrc] = useState(SRC[kind] || SRC.summer)
  const [failed, setFailed] = useState(false)

  useEffect(() => { setSrc(SRC[kind] || SRC.summer); setFailed(false) }, [kind])

  return (
    <div className={`wx-bobnit-fig${timed ? ` is-${kind}` : ''}`}>
      <img src={failed ? fallback : src} alt="Бобнит" onError={() => setFailed(true)} />
      {kind === 'night' && <span className="wx-bobnit-zzz">z<span>z</span><span>z</span></span>}
      {kind === 'morning' && <span className="wx-bobnit-steam" />}
    </div>
  )
}

export default function WeatherBobnit() {
  const weatherKind = useWeatherStore(selectKind)
  const active = useWeatherStore(selectActive)
  const on = useWeatherStore((s) => s.bobnitEnabled)
  const every = useWeatherStore((s) => s.bobnitEvery)
  const mode = useWeatherStore((s) => s.mascotMode)
  const ping = useWeatherStore((s) => s.bobnitPing)

  const [timeKind, setTimeKind] = useState(() => timeMascotKind())
  const [show, setShow] = useState(false)
  const [line, setLine] = useState('')
  const hideT = useRef(null)
  const nextT = useRef(null)
  const lastKind = useRef(null)
  const lastPing = useRef(ping)
  const busy = useRef(false)

  const kind = useMemo(
    () => resolveMascotKind(mode, timeKind, weatherKind),
    [mode, timeKind, weatherKind]
  )
  const live = on && kind !== 'none'

  useEffect(() => {
    const check = () => {
      const k = timeMascotKind()
      setTimeKind((prev) => (prev === k ? prev : k))
    }
    const t = setInterval(check, 30000)
    const onVis = () => { if (!document.hidden) check() }
    document.addEventListener('visibilitychange', onVis)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVis) }
  }, [])

  const fire = (k) => {
    if (busy.current || !k || k === 'none') return
    const pool = LINES[k] || LINES.summer
    setLine(pool[Math.floor(Math.random() * pool.length)].replace('first ', ''))
    setShow(true)
    busy.current = true
    useWeatherStore.getState().markBobnit()
    sfx(k === 'night' ? 'close' : 'open')
    clearTimeout(hideT.current)
    hideT.current = setTimeout(() => {
      setShow(false)
      sfx('close')
      setTimeout(() => { busy.current = false }, 700)
    }, 4000)
  }

  useEffect(() => {
    if (!live) { lastKind.current = kind; return }
    if (lastKind.current !== kind) {
      lastKind.current = kind
      const gap = Date.now() - useWeatherStore.getState().lastBobnitAt
      const t = setTimeout(() => fire(kind), Math.max(1200, 60000 - gap))
      return () => clearTimeout(t)
    }
  }, [kind, live])

  useEffect(() => {
    if (ping !== lastPing.current) {
      lastPing.current = ping
      fire(kind)
    }
  }, [ping])

  useEffect(() => {
    clearTimeout(nextT.current)
    if (!live) return
    const schedule = () => {
      const minutes = Math.max(5, Math.min(30, every))
      const ms = minutes * 60000 * (0.75 + Math.random() * 0.5)
      nextT.current = setTimeout(() => {
        const st = useWeatherStore.getState()
        const now = resolveMascotKind(st.mascotMode, timeMascotKind(), selectKind(st))
        if (!document.hidden) fire(now)
        schedule()
      }, ms)
    }
    schedule()
    return () => clearTimeout(nextT.current)
  }, [live, kind, every])

  useEffect(() => () => { clearTimeout(hideT.current); clearTimeout(nextT.current) }, [])

  const win = MASCOT_WINDOW[kind]

  return (
    <Portal>
      <AnimatePresence>
        {show && live && (
          <motion.div
            className={`wx-bobnit${isTimeMascot(kind) ? ` is-${kind}` : ''}`}
            initial={{ x: 340, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 340, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 240, damping: 26 }}
          >
            <motion.div
              className="wx-bobnit-say"
              initial={{ opacity: 0, y: 10, scale: .94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: .95 }}
              transition={{ delay: .18, duration: .26 }}
            >
              <span className="wx-bobnit-name">
                {win ? `${win.title} · ${win.label}` : 'Бобнит · прогноз'}
              </span>
              {line}
            </motion.div>
            <motion.div
              animate={kind === 'night' ? { y: [0, -2, 0] } : { y: [0, -5, 0] }}
              transition={{ duration: kind === 'night' ? 3.6 : 2.4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <Figure kind={kind} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  )
}