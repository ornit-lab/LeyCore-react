/**
 * Пути к статике из public/ должны учитывать base сборки.
 * На GitHub Pages проект живёт в подпапке (/LeyCore-react/), поэтому
 * абсолютный путь '/cover1.webp' там превращается в 404.
 * asset('/cover1.webp') -> '/LeyCore-react/cover1.webp' в проде и '/cover1.webp' в dev.
 */
const BASE = import.meta.env.BASE_URL || '/'

export function asset(path) {
  if (!path) return path
  if (/^(https?:|data:|blob:)/i.test(path)) return path
  return `${BASE.replace(/\/+$/, '')}/${String(path).replace(/^\/+/, '')}`
}
