import { useRef, useState, useEffect } from 'react'
import { ChevronDown } from 'lucide-react'
import { CATEGORIES } from '@/data/dishes'
import { dishArt } from '@/lib/dishArt'
import { cn, sfx } from '@/lib/utils'

const hoverFine = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches
const calmMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function DishCard({ dish, onOpen, onStory, open = false, onToggle }) {
  const ref = useRef(null)
  const cat = CATEGORIES[dish.category]
  const [src, setSrc] = useState(dish.image || dishArt(dish))
  /* null = ещё не смотрели; решается один раз при первом наведении */
  const tiltOk = useRef(null)
  /* на телефоне карточка раскрывается тапом, на ПК — наведением мыши */
  const [tapMode, setTapMode] = useState(() => !hoverFine())

  useEffect(() => {
    setSrc(dish.image || dishArt(dish))
  }, [dish.id, dish.image])

  useEffect(() => {
    const hover = window.matchMedia('(hover: hover) and (pointer: fine)')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      tiltOk.current = hover.matches && !still.matches
      setTapMode(!hover.matches)
    }
    hover.addEventListener?.('change', sync)
    still.addEventListener?.('change', sync)
    return () => {
      hover.removeEventListener?.('change', sync)
      still.removeEventListener?.('change', sync)
    }
  }, [])

  const move = (e) => {
    if (!ref.current) return
    if (tiltOk.current === null) tiltOk.current = hoverFine() && !calmMotion()
    if (!tiltOk.current) return
    const el = ref.current
    const r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    el.style.setProperty('--ry', `${(px - 0.5) * 15}deg`)
    el.style.setProperty('--rx', `${(0.5 - py) * 15}deg`)
    el.style.setProperty('--mx', `${px * 100}%`)
    el.style.setProperty('--my', `${py * 100}%`)
  }
  const leave = () => {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }

  /* Тач: первый тап раскрывает карточку (статы + кнопки), повторный — сворачивает.
     «История» и «Рецепт» открываются кнопками внутри, они гасят всплытие клика.
     ПК: клик по карточке сразу открывает рецепт, как раньше. */
  const activate = () => {
    if (tapMode) {
      if (!open) sfx('tap')
      onToggle?.(dish.id)
      return
    }
    onOpen(dish)
  }

  return (
    <div className="dish-perspective">
      <div
        ref={ref}
        className={cn('dish-card', open && 'is-open')}
        style={{ '--dish-accent': cat.hex }}
        onPointerMove={move}
        onPointerLeave={leave}
        onClick={activate}
        role="button"
        tabIndex={0}
        aria-expanded={open}
        aria-label={`${dish.title}. ${open ? 'Свернуть карточку' : 'Раскрыть карточку'}`}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate() } }}
      >
        <div className="dish-mica" />
        <div className="dish-noise" />
        <div className="dish-holo" />
        <div className="dish-sweep" />

        <div className="dish-art">
          <div className="dish-art-glow" />
          <img src={src} alt={dish.title} loading="lazy" onError={() => setSrc(dishArt(dish))} />
          <div className="dish-art-scrim" />
        </div>

        <div className="dish-head">
          <div className="dish-title">{dish.title}</div>
          <span className="dish-more" aria-hidden="true"><ChevronDown size={11} /></span>
          <div className="dish-orb" title={`${dish.protein} г белка`}>{dish.protein}</div>
        </div>

        <div className="dish-content">
          <span className="dish-rarity">{cat.label} · {cat.sub}</span>
          <div className="dish-ability">Лэйкор</div>
          <div className="dish-desc">{dish.laykor}</div>

          {/* inert только на тач-экранах: на ПК кнопки доступны при наведении */}
          <div className="dish-extra" inert={(tapMode && !open) || undefined}>
            <div className="dish-extra-in">
              <div className="dish-stats">
                <div className="dish-stat"><span className="dish-stat-l">ккал</span><span className="dish-stat-v">{dish.kcal}</span></div>
                <div className="dish-stat"><span className="dish-stat-l">белок</span><span className="dish-stat-v">{dish.protein}</span></div>
                <div className="dish-stat"><span className="dish-stat-l">время</span><span className="dish-stat-v">{dish.time}м</span></div>
              </div>
              <div className="dish-acts">
                <button type="button" className="dish-act" onClick={(e) => { e.stopPropagation(); onStory(dish) }}>
                  История
                </button>
                <button type="button" className="dish-act primary" onClick={(e) => { e.stopPropagation(); onOpen(dish) }}>
                  Рецепт →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
