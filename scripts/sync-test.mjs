/* Офлайн-проверка логики слияния прогресса (Node, без браузера). */

const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { mem.set(k, String(v)) },
  removeItem: (k) => { mem.delete(k) },
  clear: () => mem.clear(),
}

const { snapshot, merge, apply, summaryOf } = await import('./.sync-bundle.mjs')

const ok = []
const bad = []
const eq = (name, a, b) => {
  const A = JSON.stringify(a), B = JSON.stringify(b)
  if (A === B) ok.push(name)
  else { bad.push(`${name}: получено ${A}, ожидалось ${B}`) }
}

/* 1. слияние двух устройств */
const A = {
  v: 1, at: 1000, ts: { chips: 5000 },
  arcade: {
    chips: 500, junk: 3, spins: 7, lastClaimAt: 111, achievements: ['a1'], crossClaimed: [],
    titles: ['Гость Царства', 'Титан'], activeTitle: 'Титан', themes: ['t1'], recipes: [],
    history: [{ kind: 'k', win: true, at: 90 }], clickerCount: 1234, clickerClaimed: [],
    flappyBest: 42, mgbCooked: 5, mgbCooldownUntil: 0,
  },
  leykostaz: { opened: ['d1', 'd2'], celebrated: false, recent: [] },
  menu: { favorites: ['m1'], votes: { m1: 'like' }, read: ['m1'], chefCelebrated: false },
  vault: { unlocked: true, read: ['v1'], favorites: [], keeperCelebrated: false },
  dict: { seen: ['слово'], favorites: [], lexicCelebrated: false },
  terracore: { unlocked: true, places: { d1: [0, 1] }, pp: [1], quests: 2, echo: 4, comfort: 4 },
  player: { favorites: ['t06'], played: ['t01'], moodsHeard: ['night'] },
}
const B = {
  v: 1, at: 2000, ts: { chips: 1000 },
  arcade: {
    chips: 25, junk: 0, spins: 2, lastClaimAt: 50, achievements: ['a2'], crossClaimed: ['c1'],
    titles: ['Гость Царства'], activeTitle: 'Гость Царства', themes: [], recipes: ['r1'],
    history: [{ kind: 'k2', win: false, at: 95 }], clickerCount: 10, clickerClaimed: [50],
    flappyBest: 3, mgbCooked: 0, mgbCooldownUntil: 0,
  },
  leykostaz: { opened: ['d2', 'd3'], celebrated: true, recent: [] },
  menu: { favorites: ['m2'], votes: { m2: 'dislike' }, read: ['m2'], chefCelebrated: true },
  vault: { unlocked: false, read: ['v2'], favorites: ['v2'], keeperCelebrated: false },
  dict: { seen: ['слово', 'ещё'], favorites: ['ещё'], lexicCelebrated: true },
  terracore: { unlocked: false, places: { d1: [2], d2: [0] }, pp: [3], quests: 1, echo: 9, comfort: 5 },
  player: { favorites: [], played: ['t02'], moodsHeard: ['day'] },
}

const M = merge(B, A)
eq('фишки: побеждает более свежий штамп A (500), а не max', M.arcade.chips, 500)
eq('мусор: LWW', M.arcade.junk, 3)
eq('кликер: max', M.arcade.clickerCount, 1234)
eq('флаппи: max', M.arcade.flappyBest, 42)
eq('МГБ: max', M.arcade.mgbCooked, 5)
eq('крутки: max', M.arcade.spins, 7)
eq('достижения: union', M.arcade.achievements, ['a1', 'a2'])
eq('кросс-ачивки: union', M.arcade.crossClaimed, ['c1'])
eq('титулы: union', M.arcade.titles, ['Гость Царства', 'Титан'])
eq('активный титул: LWW (A)', M.arcade.activeTitle, 'Титан')
eq('темы: union', M.arcade.themes, ['t1'])
eq('рецепты: union', M.arcade.recipes, ['r1'])
eq('история: обе крутки, новые сверху', M.arcade.history.map((h) => h.at), [95, 90])
eq('раскрытые определения: union', M.leykostaz.opened, ['d1', 'd2', 'd3'])
eq('праздник определений: OR', M.leykostaz.celebrated, true)
eq('меню: избранное union', M.menu.favorites, ['m1', 'm2'])
eq('меню: голоса объединены', M.menu.votes, { m1: 'like', m2: 'dislike' })
eq('хранилище: сейф взломан (OR)', M.vault.unlocked, true)
eq('хранилище: прочитано union', M.vault.read, ['v1', 'v2'])
eq('словарь: union', M.dict.seen, ['ещё', 'слово'])
eq('terracore: места по районам union', M.terracore.places, { d1: [0, 1, 2], d2: [0] })
eq('terracore: эхо max', M.terracore.echo, 9)
eq('terracore: комфорт LWW (B свежее по at? штампов нет → max)', M.terracore.comfort, 5)
eq('плеер: прослушано union', M.player.played, ['t01', 't02'])
eq('плеер: настроения union', M.player.moodsHeard, ['day', 'night'])

/* 1б. порядок аргументов не влияет на результат (одинаковая подпись на всех устройствах) */
const R = merge(A, B)
eq('union стабилен при обратном порядке', [R.arcade.achievements, R.leykostaz.opened, R.menu.favorites, R.player.moodsHeard, R.terracore.places],
  [M.arcade.achievements, M.leykostaz.opened, M.menu.favorites, M.player.moodsHeard, M.terracore.places])
eq('активный титул стабилен при обратном порядке', R.arcade.activeTitle, M.arcade.activeTitle)

/* 1в. кликер — тратящаяся валюта: покупка бустеров не откатывается слиянием */
{
  // 1234 заработано, 734 из них потрачено на бустеры → на балансе 500
  const bought = { ...A, arcade: { ...A.arcade, clickerCount: 500, clickerSpent: 734 } }
  const BM = merge(bought, A)
  eq('кликер: потраченное не воскрешает баланс', BM.arcade.clickerCount, 500)
  eq('кликер: счётчик трат сохраняется', BM.arcade.clickerSpent, 734)
  eq('кликер: в сводке — «заработано за всё время»', summaryOf(BM).clicker, 1234)

  // другое устройство заработало больше: баланс = max(earned) − max(spent)
  const richer = { ...A, arcade: { ...A.arcade, clickerCount: 2000, clickerSpent: 0 } }
  eq('кликер: новый заработок учитывает прошлые траты', merge(richer, bought).arcade.clickerCount, 2000 - 734)
  // обратный порядок аргументов даёт тот же результат
  eq('кликер: слияние симметрично', merge(bought, richer).arcade.clickerCount, 2000 - 734)
}

/* 1г. бустеры: купленные уровни не теряются на новом устройстве и не воскресают после сброса */
{
  const leveled = {
    ...A,
    arcade: { ...A.arcade, boosterLevels: { membrane: 2, enzyme: 1, crit: 0, parasite: true } },
  }
  eq('бустеры: уровни по максимуму', merge(leveled, B).arcade.boosterLevels,
    { membrane: 2, enzyme: 1, crit: 0, parasite: true })

  // устройство уже перешло во второе измерение → бустеры сброшены
  const advanced = {
    ...A,
    arcade: {
      ...A.arcade, secondDimensionUnlocked: true,
      boosterLevels: { membrane: 0, enzyme: 0, crit: 0, parasite: false },
    },
  }
  eq('бустеры: сброс после перехода не воскресает', merge(advanced, leveled).arcade.boosterLevels,
    { membrane: 0, enzyme: 0, crit: 0, parasite: false })
  eq('бустеры: сброс не зависит от порядка аргументов', merge(leveled, advanced).arcade.boosterLevels,
    { membrane: 0, enzyme: 0, crit: 0, parasite: false })
}

/* 1д. вступление во второе измерение показываем один раз (OR по устройствам) */
{
  const introSeen = { ...A, arcade: { ...A.arcade, secondDimIntroSeen: true } }
  eq('интро 2-го измерения: OR', merge(B, introSeen).arcade.secondDimIntroSeen, true)
  eq('интро 2-го измерения: по умолчанию false', merge(A, B).arcade.secondDimIntroSeen, false)
}

/* 2. повторное слияние идемпотентно */
eq('merge идемпотентен', merge(M, A).arcade.chips, M.arcade.chips)
eq('merge с пустым remote возвращает local', merge(B, null), B)

/* 3. нет штампа ни с одной стороны → max (bootstrap старой статистики) */
const chipsTie = merge(
  { ...B, ts: {}, arcade: { ...B.arcade, chips: 25 } },
  { ...A, ts: {}, arcade: { ...A.arcade, chips: 500 } },
)
eq('фишки без штампов: max', chipsTie.arcade.chips, 500)

/* 4. сводка совместима с profiles.stats */
eq('сводка: формат', Object.keys(summaryOf(M)).sort(), [
  'achievements', 'chips', 'clicker', 'defs', 'dictSeen', 'flappy',
  'menuRead', 'mgb', 'recipes', 'themes', 'titles', 'vaultRead',
])
eq('сводка: значения', [summaryOf(M).defs, summaryOf(M).chips, summaryOf(M).clicker], [3, 500, 1234])

/* 5. apply() раскладывает слияние в сторы, snapshot() читает обратно */
apply(M)
const S = snapshot()
eq('apply: фишки', S.arcade.chips, 500)
eq('apply: определения', S.leykostaz.opened, ['d1', 'd2', 'd3'])
eq('apply: словарь', S.dict.seen, ['ещё', 'слово'])
eq('apply: terracore места', S.terracore.places, { d1: [0, 1, 2], d2: [0] })
eq('apply: активный титул', S.arcade.activeTitle, 'Титан')
eq('apply: потраченные клики', S.arcade.clickerSpent, 0)
eq('apply: интро 2-го измерения', S.arcade.secondDimIntroSeen, false)
eq('apply: сводка совпадает с merged', summaryOf(S), summaryOf(M))

/* 6. «пустой» снимок для чужого аккаунта действительно обнуляет прогресс */
apply({ ...M, blank: true, arcade: { ...M.arcade, chips: 25, achievements: [], titles: ['Гость Царства'], activeTitle: 'Гость Царства', clickerCount: 0 }, leykostaz: { opened: [], celebrated: false, recent: [] }, dict: { seen: [], favorites: [], lexicCelebrated: false } })
const Z = snapshot()
eq('blank: фишки сброшены', Z.arcade.chips, 25)
eq('blank: достижения пусты', Z.arcade.achievements, [])
eq('blank: определения пусты', Z.leykostaz.opened, [])
eq('blank: словарь пуст', Z.dict.seen, [])

console.log(ok.length + ' проверок прошло')
if (bad.length) { console.log('ПРОВАЛЫ:'); bad.forEach((b) => console.log(' · ' + b)); process.exit(1) }
console.log('все проверки пройдены')
