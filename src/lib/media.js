import { supabase } from '@/lib/supabase'

export const BARS = 32

export function fmtBytes(n) {
  if (n < 1024) return `${n} Б`
  if (n < 1048576) return `${Math.round(n / 1024)} КБ`
  return `${(n / 1048576).toFixed(1)} МБ`
}

export function fmtDur(sec) {
  const s = Math.max(0, Math.round(sec || 0))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function normalizePeaks(raw, len = BARS) {
  if (!Array.isArray(raw) || !raw.length) return Array.from({ length: len }, () => 14)
  const out = []
  const step = raw.length / len
  for (let i = 0; i < len; i++) {
    const a = Math.floor(i * step)
    const b = Math.max(a + 1, Math.floor((i + 1) * step))
    let max = 0
    for (let j = a; j < b && j < raw.length; j++) if (raw[j] > max) max = raw[j]
    out.push(Math.max(10, Math.min(100, Math.round(max))))
  }
  return out
}

/** Сжатие фото: webp, длинная сторона ≤ maxSide, вес ≤ targetBytes. */
export async function compressPhoto(file, maxSide = 1280, targetBytes = 220 * 1024) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image()
      i.onload = () => res(i)
      i.onerror = () => rej(new Error('Не удалось прочитать изображение'))
      i.src = url
    })
    let w = img.naturalWidth || img.width
    let h = img.naturalHeight || img.height
    if (w > maxSide || h > maxSide) {
      if (w >= h) { h = Math.round(h * maxSide / w); w = maxSide }
      else { w = Math.round(w * maxSide / h); h = maxSide }
    }
    const cv = document.createElement('canvas')
    const ctx = cv.getContext('2d')
    const draw = (cw, ch, mime, q) => new Promise((res) => {
      cv.width = cw; cv.height = ch
      ctx.clearRect(0, 0, cw, ch)
      ctx.drawImage(img, 0, 0, cw, ch)
      cv.toBlob((b) => res(b), mime, q)
    })
    let mime = 'image/webp'
    let q = 0.82
    let blob = await draw(w, h, mime, q)
    if (!blob || blob.type !== 'image/webp') { mime = 'image/jpeg'; blob = await draw(w, h, mime, q) }
    while (blob && blob.size > targetBytes && q > 0.42) { q -= 0.1; blob = await draw(w, h, mime, q) }
    if (blob && blob.size > targetBytes) {
      w = Math.round(w * 0.72); h = Math.round(h * 0.72)
      blob = await draw(w, h, mime, 0.6)
    }
    return { blob, width: w, height: h, before: file.size, after: blob.size, mime }
  } finally { URL.revokeObjectURL(url) }
}

/** Загрузка в Supabase Storage в личную папку uid. */
export async function uploadMedia(blob, uid, folder = 'photos') {
  const mime = (blob.type || 'application/octet-stream').split(';')[0].trim()
  const ext = mime.includes('webp') ? 'webp'
    : mime.includes('jpeg') ? 'jpg'
    : mime.includes('png') ? 'png'
    : mime.includes('mp4') ? 'm4a'
    : mime.includes('ogg') ? 'ogg' : 'webm'
  const clean = new Blob([blob], { type: mime })
  const path = `${uid}/${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage.from('leycore-media')
    .upload(path, clean, { contentType: mime, upsert: false, cacheControl: '31536000' })
  if (error) throw new Error(error.message)
  const { data } = supabase.storage.from('leycore-media').getPublicUrl(path)
  return { url: data.publicUrl, path }
}

export async function removeMedia(path) {
  if (!path) return
  try { await supabase.storage.from('leycore-media').remove([path]) } catch { /* не критично */ }
}

/** Запись голоса + живая волна. Возвращает контроллер. */
export async function startVoiceCapture({ onLevel, onTick }) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Микрофон недоступен (нужен HTTPS или localhost)')
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  })
  let mime = ''
  if (window.MediaRecorder?.isTypeSupported) {
    if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) mime = 'audio/webm;codecs=opus'
    else if (MediaRecorder.isTypeSupported('audio/webm')) mime = 'audio/webm'
    else if (MediaRecorder.isTypeSupported('audio/mp4')) mime = 'audio/mp4'
  }
  const rec = mime
    ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 32000 })
    : new MediaRecorder(stream)
  const finalMime = (rec.mimeType || mime || 'audio/webm').split(';')[0]
  const chunks = []
  const samples = []
  let seconds = 0
  let raf = null, ctx = null, timer = null, stopped = false

  rec.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data) }

  try {
    const AC = window.AudioContext || window.webkitAudioContext
    ctx = new AC()
    const src = ctx.createMediaStreamSource(stream)
    const an = ctx.createAnalyser()
    an.fftSize = 256
    src.connect(an)
    const buf = new Uint8Array(an.fftSize)
    let last = 0
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      if (now - last < 60) return
      last = now
      an.getByteTimeDomainData(buf)
      let sum = 0
      for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v }
      const rms = Math.sqrt(sum / buf.length)
      const pct = Math.round(10 + Math.pow(Math.min(1, Math.max(0, (rms - 0.006) / 0.22)), 0.72) * 90)
      samples.push(pct)
      onLevel?.(pct)
    }
    raf = requestAnimationFrame(loop)
  } catch { /* волна необязательна */ }

  const cleanup = () => {
    stopped = true
    if (raf) cancelAnimationFrame(raf)
    if (timer) clearInterval(timer)
    try { ctx?.close() } catch { /* noop */ }
    stream.getTracks().forEach((t) => t.stop())
  }

  rec.start(200)
  timer = setInterval(() => { seconds += 1; onTick?.(seconds) }, 1000)

  return {
    get seconds() { return seconds },
    cancel() {
      return new Promise((res) => {
        rec.onstop = () => { cleanup(); res(null) }
        try { rec.stop() } catch { cleanup(); res(null) }
      })
    },
    stop() {
      return new Promise((res) => {
        rec.onstop = () => {
          cleanup()
          if (stopped && !chunks.length) return res(null)
          const blob = new Blob(chunks, { type: finalMime })
          if (blob.size < 400) return res(null)
          res({ blob, seconds: Math.max(1, seconds), peaks: normalizePeaks(samples) })
        }
        try { rec.requestData?.(); rec.stop() } catch { cleanup(); res(null) }
      })
    },
  }
}