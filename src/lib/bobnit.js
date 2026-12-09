import { BOBNIT_SYSTEM_PROMPT } from '@/data/messenger'

const PROXY = 'https://leycore-proxy.ornitexe.workers.dev'
const MODEL = 'deepseek/deepseek-v3.1'

export function parseSticker(text) {
  const m = String(text || '').match(/\[STICKER:([a-z0-9_]+)\]/i)
  return {
    clean: String(text || '').replace(/\[STICKER:[a-z0-9_]+\]/gi, '').trim(),
    sticker: m ? m[1].toLowerCase() : null,
  }
}

/** Только живой API. Никаких заготовленных реплик. */
export async function askBobnit(userText, history = [], persona = '') {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 20000)
  try {
    const res = await fetch(PROXY, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.85,
        max_tokens: 1100,
        messages: [
          { role: 'system', content: persona ? `${BOBNIT_SYSTEM_PROMPT}\n\nСОБЕСЕДНИК: ${persona}` : BOBNIT_SYSTEM_PROMPT },
          ...history.slice(-10).map((m) => ({
            role: m.from === 'me' ? 'user' : 'assistant',
            content: m.sticker ? `[USER_STICKER:${m.sticker}]` : m.text,
          })),
          { role: 'user', content: userText },
        ],
      }),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    const out = data?.choices?.[0]?.message?.content?.trim()
    if (!out) throw new Error('Пустой ответ модели')
    return { ok: true, ...parseSticker(out) }
  } catch (e) {
    return { ok: false, error: e?.name === 'AbortError' ? 'Бобнит задумался дольше 20 секунд' : (e?.message || 'Связь оборвалась') }
  } finally { clearTimeout(timer) }
}