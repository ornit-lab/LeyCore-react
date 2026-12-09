import { useState } from 'react'
import { MGB_ITEM_SRC, MGB_BURGER_SRC, failedMgbArt, mgbItemArt, mgbBurgerArt } from './mgbArtData'

/* Спрайт ингредиента: пробуем png из public/mgb/, при 404 — процедурный SVG-резерв */
export function MgbSprite({ kind, size = 48, alt = '', className, style }) {
  const fallback = mgbItemArt(kind)
  const src = MGB_ITEM_SRC[kind]
  const [badSrc, setBadSrc] = useState(null)
  const show = !src || badSrc === src || failedMgbArt.has(src) ? fallback : src

  return (
    <img
      src={show}
      alt={alt}
      width={size}
      height={size}
      draggable={false}
      className={className}
      style={style}
      onError={() => {
        if (src) failedMgbArt.add(src)
        setBadSrc(src)
      }}
    />
  )
}

/* Бургер в центре арены */
export function MgbBurger({ size = 64, alt = 'Бургер', className, style }) {
  const fallback = mgbBurgerArt()
  const [bad, setBad] = useState(() => failedMgbArt.has(MGB_BURGER_SRC))
  const show = bad || failedMgbArt.has(MGB_BURGER_SRC) ? fallback : MGB_BURGER_SRC

  return (
    <img
      src={show}
      alt={alt}
      width={size}
      height={size}
      draggable={false}
      className={className}
      style={style}
      onError={() => {
        failedMgbArt.add(MGB_BURGER_SRC)
        setBad(true)
      }}
    />
  )
}
