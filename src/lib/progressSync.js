import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import { patchProfile, syncLeaderboard } from '@/lib/socialApi'
import { flushPersist } from '@/lib/persistStorage'
import { useArcade } from '@/store/useArcade'
import { useLeycore } from '@/store/useLeycore'
import { useMenu } from '@/store/useMenu'
import { useVault } from '@/store/useVault'
import { useDictionary } from '@/store/useDictionary'
import { useTerraCore } from '@/store/useTerraCore'
import { usePlayer } from '@/store/usePlayer'

/**
 * Синхронизация прогресса между устройствами одного аккаунта.
 *
 * Сервер: public.user_progress (user_id, data jsonb, updated_at) + RLS.
 * Клиент: снимок сторов → merge с серверным снимком → apply обратно в сторы → upsert.
 *
 * Правила слияния:
 *  · списки/множества (раскрытое, избранное, достижения, титулы, темы, рецепты) — union;
 *  · рекорды и счётчики (кликер, флаппи, МГБ, крутки, квесты) — max;
 *  · валюта и косметика (фишки, мусор, активный титул, комфорт) — last-write-wins по штампу;
 *  · флаги-праздники и «сейф взломан» — OR;
 *  · настройки устройства (звук, сложность, фильтры, громкость, погода, лампа) — не синхронизируются.
 */

const TABLE = 'user_progress'
const UID_KEY = 'leycore-sync-uid'
const STAMP_KEY = 'leycore-sync-stamps'
const PUSH_WAIT = 1800
const REFRESH_GAP = 15000

/** Статус для UI: idle | syncing | ok | error */
export const useSyncStatus = create(() => ({ status: 'idle', at: 0, error: '' }))

const setSync = (patch) => useSyncStatus.setState(patch)

/* ───────── утилиты ───────── */
const arr = (v) => (Array.isArray(v) ? v : [])
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d)
const str = (v, d = '') => (typeof v === 'string' ? v : d)
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
/** Стабильный порядок: одинаковая подпись на всех устройствах (важно для сравнения снимков). */
const sortVals = (list) => list.slice().sort((x, y) =>
  (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))))
const uniq = (a, b) => sortVals([...new Set([...arr(a), ...arr(b)])])
const hi = (a, b) => Math.max(num(a), num(b))
const any = (a, b) => Boolean(a || b)

/**
 * Клики — тратящаяся валюта (бустеры), поэтому нельзя сливать баланс через max:
 * иначе сервер вернёт потраченное. Храним две монотонные величины:
 *   clickerSpent — сколько всего потрачено;
 *   earned = clickerCount + clickerSpent — сколько всего заработано (идёт в лидерборд).
 * Баланс после слияния = max(earned) - max(spent).
 */
const clickerEarned = (a) => {
  const arc = obj(a)
  return num(arc.clickerCount) + num(arc.clickerSpent)
}

const BOOSTER_DEFAULTS = { membrane: 0, enzyme: 0, crit: 0, parasite: false }

/** Уровни бустеров — покупка за клики, поэтому не откатываем их к нулю на новом устройстве. */
function mergeBoosters(a, b) {
  const x = { ...BOOSTER_DEFAULTS, ...obj(a) }
  const y = { ...BOOSTER_DEFAULTS, ...obj(b) }
  return {
    membrane: Math.max(num(x.membrane), num(y.membrane)),
    enzyme: Math.max(num(x.enzyme), num(y.enzyme)),
    crit: Math.max(num(x.crit), num(y.crit)),
    parasite: x.parasite === true || y.parasite === true,
  }
}

/**
 * Переход во второе измерение сбрасывает бустеры, поэтому при расхождении флага
 * доверяем «продвинутой» стороне: иначе max-слияние вернуло бы сброшенные уровни.
 */
function mergeBoosterLevels(la, ra) {
  const lSecond = Boolean(la.secondDimensionUnlocked)
  const rSecond = Boolean(ra.secondDimensionUnlocked)
  if (lSecond && !rSecond) return { ...BOOSTER_DEFAULTS, ...obj(la.boosterLevels) }
  if (rSecond && !lSecond) return { ...BOOSTER_DEFAULTS, ...obj(ra.boosterLevels) }
  return mergeBoosters(la.boosterLevels, ra.boosterLevels)
}

/** Каноническая подпись: jsonb в Postgres не сохраняет порядок ключей, поэтому ключи сортируем. */
function canon(v) {
  if (Array.isArray(v)) return `[${v.map(canon).join(',')}]`
  if (v && typeof v === 'object') {
    return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}`
  }
  return JSON.stringify(v)
}
const sig = (p) => canon(p)
const same = (a, b) => sig(a) === sig(b)

/** last-write-wins для чисел: по штампу, при равенстве штампов — max (первичный bootstrap). */
function lwwNum(lv, rv, lt, rt) {
  if (num(lt) > num(rt)) return num(lv)
  if (num(rt) > num(lt)) return num(rv)
  return hi(lv, rv)
}
/** Активный титул: при равных штампах выбираем осмысленный, а не дефолтный. */
function pickTitle(lv, rv, lt, rt) {
  const DEFAULT_TITLE = 'Гость Царства'
  const a = str(lv), b = str(rv)
  if (num(lt) > num(rt)) return a || b
  if (num(rt) > num(lt)) return b || a
  if (a && a !== DEFAULT_TITLE) return a
  if (b && b !== DEFAULT_TITLE) return b
  return a || b || DEFAULT_TITLE
}

/* ───────── штампы изменений «валютных» полей ───────── */
const STAMP_FIELDS = {
  chips: () => useArcade.getState().chips,
  junk: () => useArcade.getState().junk,
  activeTitle: () => useArcade.getState().activeTitle,
  comfort: () => useTerraCore.getState().comfort,
}

function loadStamps() {
  try {
    const raw = JSON.parse(localStorage.getItem(STAMP_KEY) || '{}')
    return obj(raw)
  } catch { return {} }
}

let stamps = loadStamps()
const stampPrev = {}

function saveStamps() {
  try { localStorage.setItem(STAMP_KEY, JSON.stringify(stamps)) } catch { /* квота */ }
}

function checkStamps(keys) {
  let dirty = false
  for (const k of keys) {
    const v = STAMP_FIELDS[k]()
    if (v !== stampPrev[k]) { stampPrev[k] = v; stamps[k] = Date.now(); dirty = true }
  }
  if (dirty) saveStamps()
}

function watchStamps() {
  for (const k of Object.keys(STAMP_FIELDS)) stampPrev[k] = STAMP_FIELDS[k]()
  const offA = useArcade.subscribe(() => checkStamps(['chips', 'junk', 'activeTitle']))
  const offT = useTerraCore.subscribe(() => checkStamps(['comfort']))
  return () => { offA(); offT() }
}

/* ───────── пустой снимок (для входа в другой аккаунт на том же устройстве) ───────── */
const BLANK = {
  v: 1,
  at: 0,
  ts: {},
  blank: true,
  arcade: {
    chips: 25, junk: 0, spins: 0, lastClaimAt: 0, achievements: [], crossClaimed: [],
    titles: ['Гость Царства'], activeTitle: 'Гость Царства', themes: [], recipes: [],
    history: [], clickerCount: 0, clickerClaimed: [], clickerSpent: 0, flappyBest: 0, mgbCooked: 0, mgbCooldownUntil: 0,
    secondDimensionUnlocked: false,
    secondDimIntroSeen: false,
boosterLevels: { membrane: 0, enzyme: 0, crit: 0, parasite: false },
streak: 0,
lastClickTime: 0,
lastOnlineAt: 0,
  },
  leykostaz: { opened: [], celebrated: false, recent: [] },
  menu: { favorites: [], votes: {}, read: [], chefCelebrated: false },
  vault: { unlocked: false, read: [], favorites: [], keeperCelebrated: false },
  dict: { seen: [], favorites: [], lexicCelebrated: false },
  terracore: { unlocked: false, places: {}, pp: [], quests: 0, echo: 0, comfort: 5 },
  player: { favorites: [], played: [], moodsHeard: [] },
}

/* ═════════ СНИМОК ЛОКАЛЬНОГО ПРОГРЕССА ═════════ */
export function snapshot() {
  const a = useArcade.getState()
  const l = useLeycore.getState()
  const m = useMenu.getState()
  const v = useVault.getState()
  const d = useDictionary.getState()
  const t = useTerraCore.getState()
  const p = usePlayer.getState()

  return {
    v: 1,
    at: Date.now(),
    ts: { ...stamps },
    arcade: {
      chips: num(a.chips), junk: num(a.junk), spins: num(a.spins),
      lastClaimAt: num(a.lastClaimAt),
      achievements: arr(a.achievements), crossClaimed: arr(a.crossClaimed),
      titles: arr(a.titles), activeTitle: str(a.activeTitle, 'Гость Царства'),
      themes: arr(a.themes), recipes: arr(a.recipes),
      history: arr(a.history).slice(0, 10),
      clickerCount: num(a.clickerCount), clickerClaimed: arr(a.clickerClaimed),
      clickerSpent: num(a.clickerSpent),
      flappyBest: num(a.flappyBest), mgbCooked: num(a.mgbCooked),
      mgbCooldownUntil: num(a.mgbCooldownUntil),
      secondDimensionUnlocked: Boolean(a.secondDimensionUnlocked),
      secondDimIntroSeen: Boolean(a.secondDimIntroSeen),
boosterLevels: obj(a.boosterLevels),
streak: num(a.streak),
lastClickTime: num(a.lastClickTime),
lastOnlineAt: num(a.lastOnlineAt),
    },
    leykostaz: {
      opened: arr(l.opened), celebrated: Boolean(l.celebrated),
      recent: arr(l.recent).slice(0, 12),
    },
    menu: {
      favorites: arr(m.favorites), votes: obj(m.votes),
      read: arr(m.read), chefCelebrated: Boolean(m.chefCelebrated),
    },
    vault: {
      unlocked: Boolean(v.unlocked), read: arr(v.read),
      favorites: arr(v.favorites), keeperCelebrated: Boolean(v.keeperCelebrated),
    },
    dict: {
      seen: arr(d.seen), favorites: arr(d.favorites), lexicCelebrated: Boolean(d.lexicCelebrated),
    },
    terracore: {
      unlocked: Boolean(t.unlocked), places: obj(t.places), pp: arr(t.pp),
      quests: num(t.quests), echo: num(t.echo), comfort: num(t.comfort, 5),
    },
    player: {
      favorites: arr(p.favorites), played: arr(p.played), moodsHeard: arr(p.moodsHeard),
    },
  }
}

/* ═════════ ПРАВИЛА СЛИЯНИЯ ═════════ */
function mergePlaces(a, b) {
  const out = {}
  for (const k of new Set([...Object.keys(obj(a)), ...Object.keys(obj(b))])) out[k] = uniq(obj(a)[k], obj(b)[k])
  return out
}

function mergeRecent(a, b) {
  const map = new Map()
  for (const it of [...arr(a), ...arr(b)]) {
    if (!it || !it.id) continue
    const cur = map.get(it.id)
    if (!cur || num(it.at) > num(cur.at)) map.set(it.id, it)
  }
  return [...map.values()].sort((x, y) => num(y.at) - num(x.at)).slice(0, 12)
}

function mergeHistory(a, b) {
  const map = new Map()
  for (const it of [...arr(a), ...arr(b)]) {
    if (!it) continue
    const key = `${num(it.at)}:${str(it.kind)}:${it.win ? 1 : 0}`
    if (!map.has(key)) map.set(key, it)
  }
  return [...map.values()].sort((x, y) => num(y.at) - num(x.at)).slice(0, 10)
}

/** Слияние локального и серверного снимка. Ничего не теряет, рекорды только растут. */
export function merge(local, remote) {
  if (!remote || remote.v !== 1) return local
  const lt = obj(local.ts)
  const rt = obj(remote.ts)
  const ts = {}
  for (const k of new Set([...Object.keys(lt), ...Object.keys(rt)])) ts[k] = Math.max(num(lt[k]), num(rt[k]))

  const la = obj(local.arcade), ra = obj(remote.arcade)
  const ll = obj(local.leykostaz), rl = obj(remote.leykostaz)
  const lm = obj(local.menu), rm = obj(remote.menu)
  const lv = obj(local.vault), rv = obj(remote.vault)
  const ld = obj(local.dict), rd = obj(remote.dict)
  const ltc = obj(local.terracore), rtc = obj(remote.terracore)
  const lp = obj(local.player), rp = obj(remote.player)

  const titles = uniq(la.titles, ra.titles)
  const activeTitle = pickTitle(la.activeTitle, ra.activeTitle, lt.activeTitle, rt.activeTitle)

  return {
    v: 1,
    at: Math.max(num(local.at), num(remote.at)),
    ts,
    arcade: {
      chips: lwwNum(la.chips, ra.chips, lt.chips, rt.chips),
      junk: lwwNum(la.junk, ra.junk, lt.junk, rt.junk),
      spins: hi(la.spins, ra.spins),
      lastClaimAt: hi(la.lastClaimAt, ra.lastClaimAt),
      achievements: uniq(la.achievements, ra.achievements),
      crossClaimed: uniq(la.crossClaimed, ra.crossClaimed),
      titles: titles.length ? titles : ['Гость Царства'],
      activeTitle: titles.includes(activeTitle) ? activeTitle : (titles[0] || 'Гость Царства'),
      themes: uniq(la.themes, ra.themes),
      recipes: uniq(la.recipes, ra.recipes),
      history: mergeHistory(la.history, ra.history),
      clickerCount: Math.max(0, hi(clickerEarned(la), clickerEarned(ra)) - hi(la.clickerSpent, ra.clickerSpent)),
      clickerSpent: hi(la.clickerSpent, ra.clickerSpent),
      clickerClaimed: uniq(la.clickerClaimed, ra.clickerClaimed),
      secondDimensionUnlocked: any(la.secondDimensionUnlocked, ra.secondDimensionUnlocked),
      secondDimIntroSeen: any(la.secondDimIntroSeen, ra.secondDimIntroSeen),
boosterLevels: mergeBoosterLevels(la, ra),
streak: hi(la.streak, ra.streak),
lastClickTime: hi(la.lastClickTime, ra.lastClickTime),
lastOnlineAt: hi(la.lastOnlineAt, ra.lastOnlineAt),
      flappyBest: hi(la.flappyBest, ra.flappyBest),
      mgbCooked: hi(la.mgbCooked, ra.mgbCooked),
      mgbCooldownUntil: hi(la.mgbCooldownUntil, ra.mgbCooldownUntil),
    },
    leykostaz: {
      opened: uniq(ll.opened, rl.opened),
      celebrated: any(ll.celebrated, rl.celebrated),
      recent: mergeRecent(ll.recent, rl.recent),
    },
    menu: {
      favorites: uniq(lm.favorites, rm.favorites),
      votes: { ...obj(rm.votes), ...obj(lm.votes) },
      read: uniq(lm.read, rm.read),
      chefCelebrated: any(lm.chefCelebrated, rm.chefCelebrated),
    },
    vault: {
      unlocked: any(lv.unlocked, rv.unlocked),
      read: uniq(lv.read, rv.read),
      favorites: uniq(lv.favorites, rv.favorites),
      keeperCelebrated: any(lv.keeperCelebrated, rv.keeperCelebrated),
    },
    dict: {
      seen: uniq(ld.seen, rd.seen),
      favorites: uniq(ld.favorites, rd.favorites),
      lexicCelebrated: any(ld.lexicCelebrated, rd.lexicCelebrated),
    },
    terracore: {
      unlocked: any(ltc.unlocked, rtc.unlocked),
      places: mergePlaces(ltc.places, rtc.places),
      pp: uniq(ltc.pp, rtc.pp),
      quests: hi(ltc.quests, rtc.quests),
      echo: hi(ltc.echo, rtc.echo),
      comfort: lwwNum(ltc.comfort, rtc.comfort, lt.comfort, rt.comfort),
    },
    player: {
      favorites: uniq(lp.favorites, rp.favorites),
      played: uniq(lp.played, rp.played),
      moodsHeard: uniq(lp.moodsHeard, rp.moodsHeard),
    },
  }
}

/* ═════════ РАСКЛАДКА СЛИЯНИЯ В СТОРЫ ═════════ */
export function apply(p) {
  if (!p || p.v !== 1) return
  const a = obj(p.arcade), l = obj(p.leykostaz), m = obj(p.menu)
  const v = obj(p.vault), d = obj(p.dict), t = obj(p.terracore), pl = obj(p.player)

  const curA = useArcade.getState()
  useArcade.setState({
    chips: num(a.chips, curA.chips),
    junk: num(a.junk, curA.junk),
    spins: num(a.spins, curA.spins),
    lastClaimAt: num(a.lastClaimAt, curA.lastClaimAt),
    achievements: arr(a.achievements),
    crossClaimed: arr(a.crossClaimed),
    titles: arr(a.titles).length ? arr(a.titles) : curA.titles,
    activeTitle: str(a.activeTitle) || curA.activeTitle,
    themes: arr(a.themes),
    recipes: arr(a.recipes),
    history: arr(a.history),
    clickerCount: num(a.clickerCount, curA.clickerCount),
    clickerClaimed: arr(a.clickerClaimed),
    clickerSpent: num(a.clickerSpent, curA.clickerSpent),
    secondDimensionUnlocked: Boolean(a.secondDimensionUnlocked),
    secondDimIntroSeen: Boolean(a.secondDimIntroSeen) || Boolean(curA.secondDimIntroSeen),
boosterLevels: { ...curA.boosterLevels, ...obj(a.boosterLevels) },
streak: num(a.streak, curA.streak),
lastClickTime: num(a.lastClickTime, curA.lastClickTime),
lastOnlineAt: num(a.lastOnlineAt, curA.lastOnlineAt),
    flappyBest: num(a.flappyBest, curA.flappyBest),
    mgbCooked: num(a.mgbCooked, curA.mgbCooked),
    mgbCooldownUntil: num(a.mgbCooldownUntil, curA.mgbCooldownUntil),
  })

  const curL = useLeycore.getState()
  useLeycore.setState({
    opened: arr(l.opened),
    celebrated: Boolean(l.celebrated),
    recent: arr(l.recent).length || p.blank ? arr(l.recent) : curL.recent,
  })

  const curM = useMenu.getState()
  useMenu.setState({
    favorites: arr(m.favorites),
    votes: Object.keys(obj(m.votes)).length || p.blank ? obj(m.votes) : curM.votes,
    read: arr(m.read),
    chefCelebrated: Boolean(m.chefCelebrated),
  })

  useVault.setState({
    unlocked: Boolean(v.unlocked),
    read: arr(v.read),
    favorites: arr(v.favorites),
    keeperCelebrated: Boolean(v.keeperCelebrated),
  })

  useDictionary.setState({
    seen: arr(d.seen),
    favorites: arr(d.favorites),
    lexicCelebrated: Boolean(d.lexicCelebrated),
  })

  const curT = useTerraCore.getState()
  useTerraCore.setState({
    unlocked: Boolean(t.unlocked),
    places: obj(t.places),
    pp: arr(t.pp),
    quests: num(t.quests, curT.quests),
    echo: num(t.echo, curT.echo),
    comfort: num(t.comfort, curT.comfort),
  })

  const curP = usePlayer.getState()
  usePlayer.setState({
    favorites: arr(pl.favorites).length || p.blank ? arr(pl.favorites) : curP.favorites,
    played: arr(pl.played),
    moodsHeard: arr(pl.moodsHeard),
  })
}

/** Сводка для profiles.stats и лидербордов (тот же формат, что и раньше). */
export function summaryOf(p) {
  const a = obj(p.arcade), l = obj(p.leykostaz), m = obj(p.menu)
  const v = obj(p.vault), d = obj(p.dict)
  return {
    defs: arr(l.opened).length,
    menuRead: arr(m.read).length,
    vaultRead: arr(v.read).length,
    dictSeen: arr(d.seen).length,
    clicker: clickerEarned(a),
    flappy: num(a.flappyBest),
    mgb: num(a.mgbCooked),
    chips: num(a.chips),
    achievements: arr(a.achievements).length + arr(a.crossClaimed).length,
    titles: arr(a.titles).length,
    themes: arr(a.themes).length,
    recipes: arr(a.recipes).length,
  }
}

/** Первичный bootstrap: старые сводки из profiles.stats не должны обнулять прогресс. */
function withStatsFloor(local, stats) {
  if (!stats || typeof stats !== 'object') return local
  const out = { ...local, arcade: { ...local.arcade } }
  out.arcade.chips = hi(out.arcade.chips, stats.chips)
  // stats.clicker — это «заработано за всё время», поэтому поднимаем earned, а не баланс
  out.arcade.clickerCount = Math.max(0, hi(clickerEarned(out.arcade), stats.clicker) - num(out.arcade.clickerSpent))
  out.arcade.flappyBest = hi(out.arcade.flappyBest, stats.flappy)
  out.arcade.mgbCooked = hi(out.arcade.mgbCooked, stats.mgb)
  return out
}

/* ═════════ СЕРВЕР ═════════ */
const LOCAL_KEYS = [
  'leycore-arcade-v1', 'leycore-v2', 'leycore-menu-v1', 'leycore-vault-v1',
  'leycore-dict-v1', 'leycore-terracore-v1', 'leycore-player-v1',
]

function readUid() {
  try { return localStorage.getItem(UID_KEY) || '' } catch { return '' }
}
function writeUid(uid) {
  try { localStorage.setItem(UID_KEY, uid) } catch { /* noop */ }
}

/** Копия локального прогресса перед входом в другой аккаунт на этом устройстве. */
function backupLocal(uid) {
  if (!uid) return
  try {
    const dump = {}
    for (const k of LOCAL_KEYS) dump[k] = localStorage.getItem(k)
    localStorage.setItem(`leycore-backup:${uid}`, JSON.stringify(dump))
    console.warn(`[sync] локальный прогресс предыдущего аккаунта сохранён: leycore-backup:${uid}`)
  } catch { /* квота */ }
}

async function pullRemote(uid) {
  const { data, error } = await supabase.from(TABLE).select('data').eq('user_id', uid).maybeSingle()
  if (error) throw new Error(error.message)
  return data?.data || null
}

async function pushRemote(uid, payload) {
  const { error } = await supabase.from(TABLE)
    .upsert({ user_id: uid, data: payload, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
  if (error) throw new Error(error.message)
}

/** Сводка для профиля и лидербордов. Не роняет основную синхронизацию при ошибке. */
async function pushSummary(uid, payload, profile) {
  if (!profile?.nickname) return
  const s = summaryOf(payload)
  try {
    await syncLeaderboard({
      user_id: uid, nickname: profile.nickname, title: profile.title, avatar_url: profile.avatar_url,
      clicker: s.clicker, flappy: s.flappy, mgb: s.mgb, chips: s.chips,
      updated_at: new Date().toISOString(),
    })
  } catch (e) { console.warn('[sync] leaderboard:', e?.message) }
  try {
    await patchProfile(uid, { stats: s })
  } catch (e) { console.warn('[sync] profiles.stats:', e?.message) }
}

/* ═════════ СЕССИЯ СИНХРОНИЗАЦИИ ═════════ */
let session = null

function schedule(s, wait = PUSH_WAIT) {
  if (!s || s.stopped) return
  clearTimeout(s.timer)
  s.timer = setTimeout(() => { s.timer = null; void pushNow(s) }, wait)
}

function gainedOf(before, after) {
  const b = summaryOf(before)
  const a = summaryOf(after)
  let n = 0
  for (const k of Object.keys(a)) n += Math.max(0, num(a[k]) - num(b[k]))
  return n
}

/** Отправка: сначала сливаем со свежим серверным снимком, чтобы не перетереть чужое устройство. */
async function pushNow(s) {
  if (!s || s.stopped || s.busy || !supabase) return
  s.busy = true
  setSync({ status: 'syncing' })
  try {
    // Раз в ~10 секунд подтягиваем актуальную серверную версию перед записью.
    if (Date.now() - s.pulledAt > 10000) {
      try {
        const remote = await pullRemote(s.uid)
        s.pulledAt = Date.now()
        if (remote) s.remote = remote
      } catch { /* офлайн — запишем то, что есть */ }
    }
    const local = snapshot()
    const merged = s.remote ? merge(local, s.remote) : local
    if (s.remote && !same(merged, local)) apply(merged)
    const key = sig(merged)
    if (key === s.lastPushed) { setSync({ status: 'ok', at: Date.now() }); return }
    await pushRemote(s.uid, merged)
    s.remote = merged
    s.lastPushed = key
    await pushSummary(s.uid, merged, s.profile?.())
    setSync({ status: 'ok', at: Date.now(), error: '' })
  } catch (e) {
    setSync({ status: 'error', error: e?.message || 'нет связи' })
    console.warn('[sync] push:', e?.message)
  } finally { s.busy = false }
}

/** Мягкое обновление (фокус вкладки / возврат на страницу). */
async function refresh(s) {
  if (!s || s.stopped || s.busy) return
  if (Date.now() - s.askedAt < REFRESH_GAP) return
  s.askedAt = Date.now()
  try {
    const remote = await pullRemote(s.uid)
    s.pulledAt = Date.now()
    if (!remote || sig(remote) === s.lastPushed) return
    s.remote = remote
    apply(merge(snapshot(), remote))
    schedule(s, 600)
  } catch (e) { console.warn('[sync] refresh:', e?.message) }
}

/** Изменение пришло с другого устройства через realtime. */
function onRemote(s, data) {
  if (!s || s.stopped || !data || data.v !== 1) return
  if (sig(data) === s.lastPushed) return
  s.remote = data
  s.pulledAt = Date.now()
  apply(merge(snapshot(), data))
  schedule(s, 600)
}

/** Вход в аккаунт: тянем серверный снимок, сливаем, раскладываем, отправляем обратно. */
async function bootstrap(s) {
  if (!s || s.stopped || !supabase) return { ok: false, error: 'нет связи' }
  if (s.busy) return { ok: false, error: 'идёт синхронизация' }
  s.busy = true
  setSync({ status: 'syncing', error: '' })
  try {
    const before = snapshot()
    const prevUid = readUid()
    const foreign = Boolean(prevUid) && prevUid !== s.uid
    const remote = await pullRemote(s.uid)
    s.pulledAt = Date.now()

    if (foreign) backupLocal(prevUid)
    if (foreign) apply(BLANK)

    const local = withStatsFloor(snapshot(), s.profile?.()?.stats)
    const merged = remote ? merge(local, remote) : local
    if (s.stopped) return { ok: false, error: 'сессия закрыта' }
    apply(merged)
    s.remote = merged

    const key = sig(merged)
    if (key !== s.lastPushed) {
      await pushRemote(s.uid, merged)
      s.lastPushed = key
      await pushSummary(s.uid, merged, s.profile?.())
    }
    writeUid(s.uid)
    setSync({ status: 'ok', at: Date.now(), error: '' })
    return { ok: true, gained: gainedOf(before, merged), foreign }
  } catch (e) {
    setSync({ status: 'error', error: e?.message || 'нет связи' })
    console.warn('[sync] bootstrap:', e?.message)
    return { ok: false, error: e?.message || 'нет связи' }
  } finally { s.busy = false }
}

function stopSession(s, { flush = true } = {}) {
  if (!s || s.stopped) return Promise.resolve()
  s.stopped = true
  if (s.timer) { clearTimeout(s.timer); s.timer = null }
  for (const off of s.offs) { try { off() } catch { /* noop */ } }
  s.offs = []
  if (s.channel) { try { supabase.removeChannel(s.channel) } catch { /* noop */ } s.channel = null }
  if (session === s) session = null
  if (!flush || !supabase) return Promise.resolve()
  return (async () => {
    try {
      let remote = s.remote
      try { remote = (await pullRemote(s.uid)) || remote } catch { /* офлайн — отправим локальное */ }
      const merged = remote ? merge(snapshot(), remote) : snapshot()
      const key = sig(merged)
      if (key === s.lastPushed) return
      await pushRemote(s.uid, merged)
      s.lastPushed = key
      await pushSummary(s.uid, merged, s.profile?.())
      setSync({ status: 'ok', at: Date.now(), error: '' })
    } catch (e) { console.warn('[sync] flush:', e?.message) }
  })()
}

/**
 * Запустить синхронизацию для аккаунта. Возвращает cleanup.
 * @param {string} uid
 * @param {() => object|null} profileFn — геттер профиля (ник/титул/аватар для сводки)
 */
export function startSync(uid, profileFn) {
  if (!supabase || !uid) return () => {}
  if (session?.uid === uid) { session.profile = profileFn; return session.stop }
  void session?.stop()

  const s = {
    uid, profile: profileFn, remote: null, lastPushed: '', busy: false,
    timer: null, offs: [], channel: null, askedAt: 0, pulledAt: 0, stopped: false,
  }
  s.stop = (opts) => stopSession(s, opts)
  session = s

  s.offs.push(watchStamps())
  const kick = () => schedule(s)
  s.offs.push(
    useArcade.subscribe(kick), useLeycore.subscribe(kick), useMenu.subscribe(kick),
    useVault.subscribe(kick), useDictionary.subscribe(kick), useTerraCore.subscribe(kick),
    usePlayer.subscribe(kick),
  )

  const onVis = () => {
    if (document.hidden) { flushPersist(); schedule(s, 0) } else void refresh(s)
  }
  const onFocus = () => void refresh(s)
  document.addEventListener('visibilitychange', onVis)
  window.addEventListener('focus', onFocus)
  s.offs.push(() => document.removeEventListener('visibilitychange', onVis))
  s.offs.push(() => window.removeEventListener('focus', onFocus))

  try {
    s.channel = supabase.channel(`progress:${uid}`)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: TABLE, filter: `user_id=eq.${uid}` },
        (p) => onRemote(s, p.new?.data))
      .subscribe()
  } catch (e) { console.warn('[sync] realtime:', e?.message) }

  void bootstrap(s)
  return s.stop
}

/** Финальная отправка перед выходом из аккаунта. */
export async function flushSync(profileFn) {
  const s = session
  if (!s) return
  if (profileFn) s.profile = profileFn
  flushPersist()
  await s.stop({ flush: true })
}

/** Ручная синхронизация (кнопка в профиле). */
export async function syncNow() {
  const s = session
  if (!s) return { ok: false, error: 'синхронизация не подключена' }
  const res = await bootstrap(s)
  if (res.ok) await pushNow(s)
  return res
}

