const timers = new Map()
const pending = new Map()
const WAIT = 500

export const debouncedStorage = {
  getItem: (name) => {
    try { return localStorage.getItem(name) } catch { return null }
  },
  setItem: (name, value) => {
    pending.set(name, value)
    clearTimeout(timers.get(name))
    timers.set(name, setTimeout(() => {
      timers.delete(name)
      const v = pending.get(name)
      pending.delete(name)
      try { localStorage.setItem(name, v) } catch { /* квота */ }
    }, WAIT))
  },
  removeItem: (name) => {
    clearTimeout(timers.get(name))
    timers.delete(name)
    pending.delete(name)
    try { localStorage.removeItem(name) } catch { /* noop */ }
  },
}

export function flushPersist() {
  for (const t of timers.values()) clearTimeout(t)
  timers.clear()
  for (const [name, v] of pending) {
    try { localStorage.setItem(name, v) } catch { /* noop */ }
  }
  pending.clear()
}