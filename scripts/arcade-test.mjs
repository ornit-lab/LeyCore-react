/* Офлайн-проверка экономики кликера Бобнита (Node, без браузера). */

const mem = new Map()
const storage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { mem.set(k, String(v)) },
  removeItem: (k) => { mem.delete(k) },
  clear: () => mem.clear(),
}
globalThis.localStorage = storage
// zustand persist по умолчанию обращается к window.localStorage
globalThis.window = { localStorage: storage }

const {
  useArcade, clickPowerOf, streakMultOf, ENZYME_BONUS, CRIT_BONUS, STREAK_MAX,
} = await import('./.arcade-bundle.mjs')

const ok = []
const bad = []
const eq = (name, a, b) => {
  const A = JSON.stringify(a), B = JSON.stringify(b)
  if (A === B) ok.push(name)
  else bad.push(`${name}: получено ${A}, ожидалось ${B}`)
}

const api = () => useArcade.getState()

/* 1. покупка бустера списывает клики и фиксирует траты */
api().setClickerCount(25000)
eq('покупка: успех', api().buyBooster('membrane', 10000), true)
eq('покупка: баланс уменьшен', api().clickerCount, 15000)
eq('покупка: траты учтены', api().clickerSpent, 10000)
eq('покупка: уровень вырос', api().boosterLevels.membrane, 1)

/* 2. без баланса / с мусорной ценой покупки нет */
eq('покупка: не хватает кликов', api().buyBooster('parasite', 50000), false)
eq('покупка: баланс не тронут', api().clickerCount, 15000)
eq('покупка: NaN-цена отклонена', api().buyBooster('crit', NaN), false)
eq('покупка: нулевая цена отклонена', api().buyBooster('crit', 0), false)
eq('покупка: undefined-цена отклонена', api().buyBooster('crit', undefined), false)

/* 3. кликер-пасс: награду нельзя получить до порога и нельзя дважды */
api().setClickerCount(500)
eq('пасс: порог не пройден', api().claimMilestone(1000), false)
eq('пасс: до порога ничего не выдано', api().clickerClaimed.length, 0)

const chipsBefore = api().chips
api().setClickerCount(1500)
eq('пасс: награда выдана', Boolean(api().claimMilestone(1000)), true)
eq('пасс: фишки начислены', api().chips, chipsBefore + 10)
eq('пасс: порог помечен', api().clickerClaimed, [1000])
eq('пасс: повторно не выдаётся', api().claimMilestone(1000), false)
eq('пасс: фишки не задвоены', api().chips, chipsBefore + 10)

/* 4. баланс из локального счётчика UI (стор отстаёт на ~100 мс) тоже проходит порог */
eq('пасс: доверяем переданному балансу', Boolean(api().claimMilestone(3000, 5000)), true)
eq('пасс: тема выдана', api().themes.includes('mono'), true)

/* 5. достижения кликера выдаются один раз */
eq('ачивка: первый раз true, второй false', [api().unlock('click5000'), api().unlock('click5000')], [true, false])

/* 6. математика клика — одна реализация на стор и UI */
eq('серия 0 → x0', streakMultOf(0), 0)
eq('серия 300 → x0.7', Number(streakMultOf(300).toFixed(2)), 0.7)
eq(`серия ${STREAK_MAX} → x1`, streakMultOf(STREAK_MAX), 1)
eq('второе измерение: mid-множитель ниже', Number(streakMultOf(300, true).toFixed(2)), 0.6)
eq('база без бустеров', clickPowerOf({}), 0.5)
eq('фермент 2 уровня', Number(clickPowerOf({ enzyme: 2 }).toFixed(2)), 1)
eq('второе измерение базовый клик', clickPowerOf({ isSecondDim: true }), 1.4)
eq('временный бустер x3', Number(clickPowerOf({ isSecondDim: true, factor: 3 }).toFixed(2)), 4.2)
eq('ферменты: 5 уровней', ENZYME_BONUS.length, 5)
eq('криты: 4 уровня', CRIT_BONUS.length, 4)
eq('сила клика из стора совпадает с формулой', api().calculateClickValue(), clickPowerOf({
  isSecondDim: api().secondDimensionUnlocked,
  enzyme: api().boosterLevels.enzyme,
  streak: api().streak,
  factor: api().boostFactor(),
}))

/* 7. второе измерение: интро-флаг, сброс бустеров, клики и фишки сохраняются */
api().setClickerCount(30000)
const chipsKept = api().chips
api().unlockSecondDimension()
eq('измерение: открыто', api().secondDimensionUnlocked, true)
eq('измерение: интро ещё не просмотрено', api().secondDimIntroSeen, false)
eq('измерение: бустеры сброшены', api().boosterLevels, { membrane: 0, enzyme: 0, crit: 0, parasite: false })
eq('измерение: клики сохранены', api().clickerCount, 30000)
eq('измерение: фишки не тронуты', api().chips, chipsKept)
api().markSecondDimIntroSeen()
eq('измерение: интро отмечено', api().secondDimIntroSeen, true)

/* 8. серия: автоклик её не двигает, выше STREAK_MAX не растёт */
useArcade.setState({ streak: 0, lastClickTime: 0 })
const streakBefore = api().streak
api().setClickerCount(40000)
eq('автоклик не двигает серию', api().streak, streakBefore)

useArcade.setState({ streak: 799, lastClickTime: Date.now() })
api().updateStreak()
eq('серия растёт до максимума', api().streak, 800)
useArcade.setState({ lastClickTime: Date.now() })
api().updateStreak()
eq('серия не превышает максимум', api().streak, 800)
useArcade.setState({ streak: 5, lastClickTime: Date.now() - 6000 })
api().updateStreak()
eq('серия начинается заново после паузы 5 с', api().streak, 1)

console.log(ok.length + ' проверок прошло')
if (bad.length) { console.log('ПРОВАЛЫ:'); bad.forEach((b) => console.log(' · ' + b)); process.exit(1) }
console.log('все проверки пройдены')
