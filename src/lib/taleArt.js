import { VAULT_KINDS } from '@/data/tales'

const cache = new Map()
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return Math.abs(h) }

export function taleArt(tale) {
  if (cache.has(tale.id)) return cache.get(tale.id)
  const hex = VAULT_KINDS[tale.kind]?.hex || '#8257BE'
  const h = hash(tale.id + tale.title)
  const shards = Array.from({ length: 9 }, (_, i) => {
    const x = 30 + ((h >> (i * 2)) % 260)
    const y = 30 + ((h >> (i + 3)) % 260)
    const s = 12 + ((h >> i) % 46)
    const rot = (h >> (i + 1)) % 360
    return `<rect x="${x}" y="${y}" width="${s}" height="${s * 0.42}" rx="3" fill="${i % 3 ? hex : '#C1913F'}" opacity="${(0.14 + ((h >> i) % 30) / 100).toFixed(2)}" transform="rotate(${rot} ${x} ${y})"/>`
  }).join('')
  const rings = [72, 50, 28].map((r, i) =>
    `<circle cx="160" cy="160" r="${r}" fill="none" stroke="${i === 1 ? '#C8628A' : hex}" stroke-opacity="${0.3 - i * 0.06}" stroke-width="1.4"/>`
  ).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
<defs>
<radialGradient id="a" cx="28%" cy="24%" r="72%"><stop offset="0%" stop-color="${hex}" stop-opacity="0.55"/><stop offset="100%" stop-color="${hex}" stop-opacity="0"/></radialGradient>
<radialGradient id="b" cx="76%" cy="80%" r="66%"><stop offset="0%" stop-color="#93273A" stop-opacity="0.4"/><stop offset="100%" stop-color="#93273A" stop-opacity="0"/></radialGradient>
</defs>
<rect width="320" height="320" fill="#100B16"/>
<rect width="320" height="320" fill="url(#a)"/><rect width="320" height="320" fill="url(#b)"/>
${shards}${rings}
<circle cx="160" cy="160" r="6" fill="${hex}" fill-opacity="0.85"/>
<path d="M0 268 H320" stroke="#ECE6F2" stroke-opacity="0.07"/>
<rect x="0.75" y="0.75" width="318.5" height="318.5" fill="none" stroke="#ffffff" stroke-opacity="0.06"/>
</svg>`
  const url = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
  cache.set(tale.id, url)
  return url
}