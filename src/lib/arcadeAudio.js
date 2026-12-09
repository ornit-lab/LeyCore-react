import { useLeycore } from '@/store/useLeycore'

let ctx = null, master = null, on = true

function ac() {
  if (!on) return null
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  if (!ctx) {
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = 0.85
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

export function setArcadeSound(v) {
  on = Boolean(v)
  if (master) master.gain.value = on ? 0.85 : 0
}
setArcadeSound(useLeycore.getState().sound)
useLeycore.subscribe((s) => setArcadeSound(s.sound))

function blip({ f = 440, to = null, t = 'sine', d = 0.12, g = 0.14, at = 0 }) {
  const c = ac(); if (!c) return
  const now = c.currentTime + at
  const o = c.createOscillator(), gain = c.createGain()
  o.type = t
  o.frequency.setValueAtTime(f, now)
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), now + d)
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(g, now + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + d)
  o.connect(gain).connect(master)
  o.start(now); o.stop(now + d + 0.03)
}

function noise({ d = 0.14, f = 900, q = 1, g = 0.16, at = 0, type = 'bandpass' }) {
  const c = ac(); if (!c) return
  const now = c.currentTime + at
  const len = Math.max(1, Math.floor(c.sampleRate * d))
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35))
  const src = c.createBufferSource(); src.buffer = buf
  const flt = c.createBiquadFilter(); flt.type = type; flt.frequency.value = f; flt.Q.value = q
  const gain = c.createGain()
  gain.gain.setValueAtTime(g, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + d)
  src.connect(flt).connect(gain).connect(master)
  src.start(now)
}

export const sfxArcade = {
  reelTick: () => blip({ f: 150, to: 70, t: 'triangle', d: 0.045, g: 0.07 }),
  reelStop: () => { blip({ f: 240, to: 90, t: 'square', d: 0.09, g: 0.13 }); noise({ d: 0.07, f: 1600, g: 0.07 }) },
  lever: () => { blip({ f: 180, to: 60, t: 'sawtooth', d: 0.22, g: 0.12 }); noise({ d: 0.2, f: 500, g: 0.1 }) },
  coin: () => { blip({ f: 880, t: 'sine', d: 0.09, g: 0.12 }); blip({ f: 1320, t: 'sine', d: 0.14, g: 0.09, at: 0.06 }) },
  win: () => [523, 659, 784, 1046].forEach((f, i) => blip({ f, t: 'sine', d: 0.4, g: 0.11, at: i * 0.085 })),
  jackpot: () => {
    [523, 659, 784, 1046, 1318].forEach((f, i) => blip({ f, t: 'triangle', d: 0.55, g: 0.12, at: i * 0.075 }))
    noise({ d: 0.5, f: 3200, g: 0.06, at: 0.1 })
  },
  lose: () => { blip({ f: 300, to: 90, t: 'triangle', d: 0.34, g: 0.12 }); noise({ d: 0.24, f: 320, g: 0.09 }) },
  flap: () => { noise({ d: 0.09, f: 1200, q: 0.8, g: 0.1 }); blip({ f: 420, to: 620, t: 'sine', d: 0.08, g: 0.06 }) },
  fart: () => { blip({ f: 150, to: 62, t: 'sawtooth', d: 0.2, g: 0.1 }); noise({ d: 0.18, f: 380, q: 3, g: 0.08 }) },
  crash: () => { blip({ f: 220, to: 45, t: 'square', d: 0.4, g: 0.15 }); noise({ d: 0.34, f: 260, g: 0.14 }) },
  chomp: () => { noise({ d: 0.1, f: 700, q: 2, g: 0.13 }); blip({ f: 190, to: 110, t: 'triangle', d: 0.09, g: 0.08 }) },
  slice: () => noise({ d: 0.11, f: 2600, q: 1.4, g: 0.13 }),
  pop: () => blip({ f: 660, to: 1180, t: 'sine', d: 0.1, g: 0.11 }),
  thud: () => { blip({ f: 120, to: 50, t: 'triangle', d: 0.18, g: 0.12 }); noise({ d: 0.12, f: 420, g: 0.08 }) },
  tick: () => blip({ f: 520, t: 'square', d: 0.05, g: 0.07 }),
  stageUp: () => [392, 523, 659, 880].forEach((f, i) => blip({ f, t: 'triangle', d: 0.5, g: 0.11, at: i * 0.1 })),
  defeat: () => [440, 349, 262].forEach((f, i) => blip({ f, t: 'triangle', d: 0.36, g: 0.12, at: i * 0.13 })),
}