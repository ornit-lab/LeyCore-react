import { useSyncExternalStore } from 'react'
import { usePlayer } from '@/store/usePlayer'
import { TRACKS } from '@/data/tracks'

const audio = new Audio()
audio.preload = 'metadata'

let state = {
  trackId: null, playing: false, current: 0, duration: 0,
  loading: false, error: null, sleepLeft: 0,
}
const listeners = new Set()
const set = (patch) => { state = { ...state, ...patch }; listeners.forEach((l) => l()) }

let queue = TRACKS.map((t) => t.id)
let opts = { volume: 0.8, muted: false, repeat: 'off', shuffle: false }
let ctx = null, analyser = null, freq = null
let progressTimer = null, sleepTimer = null, sleepDeadline = 0

function ensureGraph() {
  if (ctx) return
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  try {
    ctx = new AC()
    const src = ctx.createMediaElementSource(audio)
    analyser = ctx.createAnalyser()
    analyser.fftSize = 128
    analyser.smoothingTimeConstant = 0.76
    freq = new Uint8Array(analyser.frequencyBinCount)
    src.connect(analyser)
    analyser.connect(ctx.destination)
  } catch { ctx = null; analyser = null; freq = null }
}

/* Прогресс тянем событиями аудио (timeupdate ≈4 раза в секунду) + страховочный интервал.
   Раньше тут крутилась rAF-петля 60 fps, которая держала main thread в напряжении всю песню. */
function emitProgress() {
  if (Math.abs(state.current - audio.currentTime) > 0.05) set({ current: audio.currentTime })
}
const startTicking = () => {
  if (progressTimer) return
  emitProgress()
  progressTimer = setInterval(emitProgress, 400)
}
const stopTicking = () => { if (progressTimer) { clearInterval(progressTimer); progressTimer = null } }

const byId = (id) => TRACKS.find((t) => t.id === id) || null

function step(dir) {
  const list = queue.length ? queue : TRACKS.map((t) => t.id)
  if (!list.length) return
  const i = list.indexOf(state.trackId)
  if (opts.shuffle && list.length > 1) {
    let r = i
    while (r === i) r = Math.floor(Math.random() * list.length)
    return load(byId(list[r]), true)
  }
  let n = i + dir
  if (n >= list.length) {
    if (opts.repeat === 'all') n = 0
    else { audio.pause(); set({ playing: false }); stopTicking(); return }
  }
  if (n < 0) n = opts.repeat === 'all' ? list.length - 1 : 0
  load(byId(list[n]), true)
}

audio.addEventListener('loadedmetadata', () => {
  set({ duration: Number.isFinite(audio.duration) ? audio.duration : (byId(state.trackId)?.seconds || 0), loading: false, error: null })
})
audio.addEventListener('canplay', () => set({ loading: false }))
audio.addEventListener('timeupdate', emitProgress)
audio.addEventListener('play', () => { set({ playing: true }); startTicking() })
audio.addEventListener('pause', () => { set({ playing: false }); stopTicking() })
audio.addEventListener('error', () => {
  if (!audio.getAttribute('src')) return
  set({ playing: false, loading: false, error: 'Файл не загрузился' })
  stopTicking()
})
audio.addEventListener('ended', () => {
  if (opts.repeat === 'one') { audio.currentTime = 0; audio.play().catch(() => {}); return }
  step(1)
})

export function load(track, autoplay = true) {
  if (!track) return
  if (state.trackId !== track.id || !audio.getAttribute('src')) {
    audio.src = track.file
    audio.load()
    set({ trackId: track.id, current: 0, duration: track.seconds, error: null, loading: true })
    usePlayer.getState().setLast(track.id)
  }
  if (autoplay) play()
}

export function play() {
  ensureGraph()
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {})
  audio.play().catch(() => set({ playing: false, loading: false, error: 'Файл не загрузился' }))
}

export const engine = {
  subscribe: (l) => { listeners.add(l); return () => listeners.delete(l) },
  getSnapshot: () => state,
  getTrack: () => byId(state.trackId),
  getLevels: () => {
    if (!analyser || !state.playing) return null
    analyser.getByteFrequencyData(freq)
    return freq
  },
  load,
  play,
  toggle() {
    if (!state.trackId) { load(byId(usePlayer.getState().lastTrackId) || TRACKS[0], true); return }
    if (state.playing) audio.pause()
    else play()
  },
  seek(sec) {
    const d = state.duration || 0
    const v = Math.min(d, Math.max(0, sec))
    if (Number.isFinite(v)) { audio.currentTime = v; set({ current: v }) }
  },
  seekBy(delta) { engine.seek(state.current + delta) },
  next: () => step(1),
  prev() {
    if (state.current > 3) { engine.seek(0); return }
    step(-1)
  },
  stop() {
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    stopTicking()
    set({ trackId: null, playing: false, current: 0, duration: 0, error: null, loading: false })
  },
  setQueue(ids) { if (Array.isArray(ids) && ids.length) queue = ids },
  setOptions(o) {
    opts = { ...opts, ...o }
    audio.volume = opts.muted ? 0 : opts.volume
  },
  setSleep(minutes) {
    if (sleepTimer) { clearInterval(sleepTimer); sleepTimer = null }
    if (!minutes) { sleepDeadline = 0; set({ sleepLeft: 0 }); return }
    sleepDeadline = Date.now() + minutes * 60000
    set({ sleepLeft: minutes * 60 })
    sleepTimer = setInterval(() => {
      const left = Math.max(0, Math.round((sleepDeadline - Date.now()) / 1000))
      set({ sleepLeft: left })
      if (left <= 0) {
        clearInterval(sleepTimer); sleepTimer = null; sleepDeadline = 0
        audio.pause()
      }
    }, 1000)
  },
}

const s0 = usePlayer.getState()
engine.setOptions({ volume: s0.volume, muted: s0.muted, repeat: s0.repeat, shuffle: s0.shuffle })
usePlayer.subscribe((s) => engine.setOptions({ volume: s.volume, muted: s.muted, repeat: s.repeat, shuffle: s.shuffle }))

export function usePlayerState() {
  return useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot)
}

export function usePlayerTrackId() {
  return useSyncExternalStore(engine.subscribe, () => state.trackId, () => state.trackId)
}