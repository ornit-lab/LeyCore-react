import { CATEGORIES } from '@/data/dishes'

const cache = new Map()
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return Math.abs(h) }

export function dishArt(dish, variant = 'plate') {
  const key = dish.id + variant
  if (cache.has(key)) return cache.get(key)
  const c = CATEGORIES[dish.category] || CATEGORIES.all
  const h = hash(key)
  const blobs = Array.from({ length: 6 }, (_, i) => {
    const a = ((h >> (i * 3)) % 360) * Math.PI / 180
    const r = 26 + ((h >> (i + 2)) % 34)
    return {
      cx: 160 + Math.cos(a) * r,
      cy: 132 + Math.sin(a) * r * 0.62,
      rx: 20 + ((h >> (i * 2)) % 22),
      ry: 13 + ((h >> (i + 5)) % 14),
      o: 0.5 + ((h >> i) % 40) / 100,
    }
  })
  const blobsSvg = blobs.map((b, i) =>
    `<ellipse cx="${b.cx.toFixed(1)}" cy="${b.cy.toFixed(1)}" rx="${b.rx}" ry="${b.ry}" fill="${i % 2 ? c.hex : '#C1913F'}" opacity="${b.o.toFixed(2)}"/>`
  ).join('')
  const steam = [0, 1, 2].map(i => {
    const x = 128 + i * 32
    return `<path d="M${x} 74 C${x - 12} 58 ${x + 12} 46 ${x} 30" stroke="#ECE6F2" stroke-opacity="0.16" stroke-width="2.5" fill="none" stroke-linecap="round"/>`
  }).join('')

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220">
<defs>
<radialGradient id="g" cx="50%" cy="42%" r="62%">
<stop offset="0%" stop-color="${c.hex}" stop-opacity="0.55"/><stop offset="100%" stop-color="${c.hex}" stop-opacity="0"/>
</radialGradient>
<linearGradient id="p" x1="0" y1="0" x2="0" y2="1">
<stop offset="0%" stop-color="#2A2033"/><stop offset="100%" stop-color="#150F1E"/>
</linearGradient>
</defs>
<rect width="320" height="220" fill="#120C1A"/>
<rect width="320" height="220" fill="url(#g)"/>
${steam}
<ellipse cx="160" cy="146" rx="104" ry="56" fill="url(#p)"/>
<ellipse cx="160" cy="142" rx="104" ry="56" fill="none" stroke="${c.hex}" stroke-opacity="0.4" stroke-width="1.5"/>
<ellipse cx="160" cy="140" rx="84" ry="43" fill="#0E0A14"/>
${blobsSvg}
<ellipse cx="160" cy="140" rx="84" ry="43" fill="none" stroke="#ECE6F2" stroke-opacity="0.09"/>
<path d="M0 196 H320" stroke="#ECE6F2" stroke-opacity="0.07"/>
</svg>`
  const url = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
  cache.set(key, url)
  return url
}

export function chefArt() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300">
<defs>
<radialGradient id="a" cx="30%" cy="26%" r="70%"><stop offset="0%" stop-color="#93273A" stop-opacity="0.7"/><stop offset="100%" stop-color="#93273A" stop-opacity="0"/></radialGradient>
<radialGradient id="b" cx="78%" cy="76%" r="66%"><stop offset="0%" stop-color="#C1913F" stop-opacity="0.55"/><stop offset="100%" stop-color="#C1913F" stop-opacity="0"/></radialGradient>
</defs>
<rect width="480" height="300" fill="#120C1A"/>
<rect width="480" height="300" fill="url(#a)"/><rect width="480" height="300" fill="url(#b)"/>
<g stroke="#ECE6F2" stroke-opacity="0.14" stroke-width="2" fill="none">
<path d="M150 214 h180 a10 10 0 0 0 10-10 v-52 H140 v52 a10 10 0 0 0 10 10z"/>
<path d="M340 166 h34 a16 16 0 0 1 0 32 h-34"/>
<path d="M186 132 c-14-18 12-28 0-46"/><path d="M240 126 c-14-20 12-30 0-50"/><path d="M294 132 c-14-18 12-28 0-46"/>
</g>
<circle cx="240" cy="196" r="30" fill="#C1913F" fill-opacity="0.28"/>
<circle cx="240" cy="196" r="14" fill="#C8628A" fill-opacity="0.5"/>
<path d="M0 262 H480" stroke="#ECE6F2" stroke-opacity="0.08"/>
</svg>`
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
}