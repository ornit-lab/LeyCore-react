import { useEffect, useState } from 'react'
import { asset } from '@/lib/asset'

/* ТВОИ КАРТИНКИ. Клади в public/ ровно с этими именами. */
export const CLICKER_SRC = [
  asset('/bobnit_stage0.webp'),
  asset('/bobnit_stage1.webp'),
  asset('/bobnit_stage2.webp'),
  asset('/bobnit_stage3.webp'),
  asset('/bobnit_stage4.webp'),
  asset('/bobnit_stage5.webp'),
  asset('/bobnit_stage6.webp'),
  asset('/bobnit_stage7.webp'),
  asset('/bobnit_stage8.webp'),
  asset('/bobnit_stage9.webp'),
  asset('/bobnit_stage10.webp'),
  asset('/bobnit_stage11.webp'),
  asset('/bobnit_stage12.webp'),
  asset('/bobnit_stage13.webp'),
  asset('/bobnit_stage14.webp'),
  asset('/bobnit_stage15.webp'),
  asset('/bobnit_stage16.webp'),
  asset('/bobnit_stage17.webp'),
  asset('/bobnit_stage18.webp'),
  asset('/bobnit_stage19.webp'),
  asset('/bobnit_stage20.webp'),
  asset('/bobnit_stage21.webp'),
  asset('/bobnit_stage22.webp'),
  asset('/bobnit_stage23.webp'),
  asset('/bobnit_stage24.webp'),
]

export const MGB_SRC = {
  hungry: asset('/bobnit_hungry.png'),
  scheming: asset('/bobnit_scheming.png'),
  sleep: asset('/bobnit_sleep.png'),
  angry: asset('/bobnit_angry.png'),
  sad: asset('/bobnit_sad.png'),
  thanos: asset('/bobnit_casino.png'),
}

export const MGB_FALLBACK_STAGE = { hungry: 0, scheming: 3, sleep: 3, angry: 4, sad: 1, thanos: 4 }

const cache = new Map()
const SKIN = ['#C9B79A', '#D8B99A', '#E0B48C', '#E8B98A', '#D9A97A', '#B79AD8', '#8E6FB8']

/* Процедурный резерв — работает, пока картинок нет в public/ */
export function bobnitArt(stage = 0, size = 260) {
  const key = `${stage}:${size}`
  if (cache.has(key)) return cache.get(key)
  const s = Math.max(0, Math.min(6, stage))
  const skin = SKIN[s]
  const bulk = [0.42, 0.56, 0.78, 1.0, 1.06, 1.12, 1.2][s]
  const bodyW = 92 * bulk
  const bodyH = 104 * bulk
  const cx = 130, cy = 150

  const galaxy = s >= 5 ? `<g opacity=".85">${Array.from({ length: 34 }, (_, i) => {
    const a = (i * 137.5) * Math.PI / 180
    const r = 30 + (i % 7) * 12
    return `<circle cx="${(cx + Math.cos(a) * r).toFixed(1)}" cy="${(cy + Math.sin(a) * r * .8).toFixed(1)}" r="${1 + (i % 3) * .7}" fill="${i % 3 ? '#D9A94F' : '#C8628A'}" opacity="${.35 + (i % 4) * .16}"/>`
  }).join('')}</g>` : ''

  const ribs = s === 0 ? `<g stroke="#8A7A66" stroke-width="3" stroke-linecap="round" opacity=".8">${[0,1,2,3].map(i => `<path d="M${cx-22} ${cy-16+i*13} q22 8 44 0"/>`).join('')}</g>` : ''
  const veins = s >= 2 ? `<g stroke="#8E2A38" stroke-opacity=".5" stroke-width="2" fill="none"><path d="M${cx-bodyW*.5} ${cy-10} q18 14 6 34"/><path d="M${cx+bodyW*.5} ${cy-6} q-18 16 -4 36"/></g>` : ''
  const fat = s >= 3 ? `<g fill="#C99A6A" fill-opacity=".45"><ellipse cx="${cx-bodyW*.34}" cy="${cy+22}" rx="${16*bulk}" ry="${11*bulk}"/><ellipse cx="${cx+bodyW*.3}" cy="${cy+34}" rx="${18*bulk}" ry="${12*bulk}"/></g>` : ''
  const gauntlet = s === 4 ? `<g><rect x="${cx+bodyW*.52}" y="${cy+6}" width="34" height="42" rx="9" fill="#C1913F" stroke="#8A6524" stroke-width="2"/></g>` : ''

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 260" width="${size}" height="${size}">
<defs><radialGradient id="bg" cx="50%" cy="32%" r="70%"><stop offset="0%" stop-color="${s>=5?'#3A2352':'#2A1E3A'}"/><stop offset="100%" stop-color="#0E0A15"/></radialGradient>
<linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${skin}"/><stop offset="100%" stop-color="#7A5F45"/></linearGradient></defs>
<rect width="260" height="260" fill="url(#bg)"/>${galaxy}
<ellipse cx="${cx}" cy="238" rx="${bodyW*.9}" ry="12" fill="#0A0710" opacity=".7"/>
<ellipse cx="${cx}" cy="${cy+14}" rx="${bodyW}" ry="${bodyH}" fill="url(#body)"/>
${ribs}${veins}${fat}
<ellipse cx="${cx}" cy="${cy-bodyH*.78}" rx="${44*Math.min(1.1,bulk+.2)}" ry="${40*Math.min(1.1,bulk+.2)}" fill="${skin}"/>
<g fill="#2A1A22"><ellipse cx="${cx-15}" cy="${cy-bodyH*.82}" rx="4.6" ry="${s===0?6:4.2}"/><ellipse cx="${cx+15}" cy="${cy-bodyH*.82}" rx="4.6" ry="${s===0?6:4.2}"/></g>
<path d="M${cx-16} ${cy-bodyH*.62} q16 ${s>=3?14:8} 32 0" stroke="#7A3A3A" stroke-width="3" fill="none" stroke-linecap="round"/>
${gauntlet}
<rect x="0.5" y="0.5" width="259" height="259" fill="none" stroke="#ffffff" stroke-opacity=".06"/>
</svg>`
  const url = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
  cache.set(key, url)
  return url
}

export function BobnitImg({ src, stage = 0, className, alt = 'Бобнит', style }) {
  const [cur, setCur] = useState(src || bobnitArt(stage))
  useEffect(() => { setCur(src || bobnitArt(stage)) }, [src, stage])
  return (
    <img
      src={cur}
      alt={alt}
      className={className}
      style={style}
      draggable={false}
      onError={() => setCur(bobnitArt(stage))}
    />
  )
}