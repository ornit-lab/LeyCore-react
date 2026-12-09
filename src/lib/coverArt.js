import { MOODS } from '@/data/tracks'

const cache = new Map()

function hash(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

export function coverArt(track) {
  if (cache.has(track.id)) return cache.get(track.id)
  const m = MOODS[track.cat] || MOODS.all
  const h = hash(track.title)
  const a = (h % 360)
  const bars = Array.from({ length: 26 }, (_, i) => {
    const v = ((h >> (i % 12)) % 97) / 97
    return 8 + Math.round(v * 74)
  })
  const barsSvg = bars
    .map((v, i) => `<rect x="${28 + i * 10}" y="${268 - v}" width="5" height="${v}" rx="2.5" fill="${i % 3 === 0 ? m.hex2 : m.hex}" opacity="${0.45 + (v / 74) * 0.5}"/>`)
    .join('')

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
<defs>
<radialGradient id="a" cx="26%" cy="22%" r="72%">
<stop offset="0%" stop-color="${m.hex}" stop-opacity="0.85"/><stop offset="100%" stop-color="${m.hex}" stop-opacity="0"/>
</radialGradient>
<radialGradient id="b" cx="82%" cy="72%" r="66%">
<stop offset="0%" stop-color="${m.hex2}" stop-opacity="0.75"/><stop offset="100%" stop-color="${m.hex2}" stop-opacity="0"/>
</radialGradient>
<linearGradient id="s" x1="0" y1="0" x2="1" y2="1">
<stop offset="0%" stop-color="#ffffff" stop-opacity="0.10"/><stop offset="55%" stop-color="#ffffff" stop-opacity="0"/>
</linearGradient>
</defs>
<rect width="320" height="320" fill="#120C1A"/>
<rect width="320" height="320" fill="url(#a)"/>
<rect width="320" height="320" fill="url(#b)"/>
<g transform="rotate(${a} 160 160)"><rect x="-60" y="120" width="440" height="26" fill="url(#s)"/></g>
<circle cx="160" cy="132" r="52" fill="none" stroke="${m.hex2}" stroke-opacity="0.35" stroke-width="1.5"/>
<circle cx="160" cy="132" r="26" fill="none" stroke="#ECE6F2" stroke-opacity="0.22" stroke-width="1"/>
<circle cx="160" cy="132" r="5" fill="${m.hex2}" fill-opacity="0.9"/>
<path d="M0 200 H320" stroke="#ECE6F2" stroke-opacity="0.08"/>
${barsSvg}
<rect x="0.75" y="0.75" width="318.5" height="318.5" fill="none" stroke="#ffffff" stroke-opacity="0.07"/>
</svg>`

  const url = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
  cache.set(track.id, url)
  return url
}