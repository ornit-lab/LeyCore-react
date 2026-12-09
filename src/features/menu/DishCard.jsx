import { useRef, useState, useEffect } from 'react'
import { CATEGORIES } from '@/data/dishes'
import { dishArt } from '@/lib/dishArt'

export default function DishCard({ dish, onOpen, onStory }) {
  const ref = useRef(null)
  const cat = CATEGORIES[dish.category]
  const [src, setSrc] = useState(dish.image || dishArt(dish))
  const tiltOk = useRef(false)

  useEffect(() => {
    setSrc(dish.image || dishArt(dish))
  }, [dish.id, dish.image])

  useEffect(() => {
    tiltOk.current =
      window.matchMedia('(hover: hover)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [])

  const move = (e) => {
    if (!tiltOk.current || !ref.current) return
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

  return (
    <div className="dish-perspective">
      <div
        ref={ref}
        className="dish-card"
        style={{ '--dish-accent': cat.hex }}
        onPointerMove={move}
        onPointerLeave={leave}
        onClick={() => onOpen(dish)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(dish) } }}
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
          <div className="dish-orb" title={`${dish.protein} г белка`}>{dish.protein}</div>
        </div>

        <div className="dish-content">
          <span className="dish-rarity">{cat.label} · {cat.sub}</span>
          <div className="dish-ability">Лэйкор</div>
          <div className="dish-desc">{dish.laykor}</div>

          <div className="dish-extra">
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
  )
}