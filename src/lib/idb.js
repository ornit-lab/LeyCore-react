const DB = 'leycore-media'
const STORE = 'blobs'
let dbp = null

function open() {
  if (dbp) return dbp
  dbp = new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('no idb'))
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE) }
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
  return dbp
}

export async function idbPut(key, val) {
  try {
    const d = await open()
    await new Promise((res, rej) => {
      const tx = d.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).put(val, key)
      tx.oncomplete = res; tx.onerror = () => rej(tx.error)
    })
    return true
  } catch { return false }
}

export async function idbGet(key) {
  try {
    const d = await open()
    return await new Promise((res) => {
      const tx = d.transaction(STORE, 'readonly')
      const rq = tx.objectStore(STORE).get(key)
      rq.onsuccess = () => res(rq.result || null)
      rq.onerror = () => res(null)
    })
  } catch { return null }
}

export async function idbDel(key) {
  try {
    const d = await open()
    d.transaction(STORE, 'readwrite').objectStore(STORE).delete(key)
  } catch { /* noop */ }
}