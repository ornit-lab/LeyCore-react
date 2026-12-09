import { ACHIEVEMENTS as ARCADE_ACH } from '@/data/arcade'
import { DEFINITIONS } from '@/data/leycore'
import { DISHES } from '@/data/dishes'
import { TALES } from '@/data/tales'
import { TERMS } from '@/data/dictionary'
import { TRACKS } from '@/data/tracks'

export const CROSS_ACHIEVEMENTS = [
  { id: 'defs_first', cat: 'Познание', title: 'Первый взгляд', desc: 'Раскрой первое определение Лэйкора', reward: 5, icon: 'Eye' },
  { id: 'defs_all', cat: 'Познание', title: 'Познание Лэйкора', desc: `Раскрой все ${DEFINITIONS.length} определений`, reward: 30, icon: 'Sparkles' },
  { id: 'menu_first', cat: 'Кухня', title: 'Первый укус', desc: 'Открой первый рецепт Василича', reward: 5, icon: 'UtensilsCrossed' },
  { id: 'menu_fav', cat: 'Кухня', title: 'Гурман', desc: 'Добавь 5 блюд в избранное', reward: 10, icon: 'Heart' },
  { id: 'menu_all', cat: 'Кухня', title: 'Кулинар', desc: `Изучи все ${DISHES.length} базовых рецептов`, reward: 40, icon: 'ChefHat' },
  { id: 'vault_gate', cat: 'Хранилище', title: 'Взломщик сейфа', desc: 'Реши уравнение стражей', reward: 10, icon: 'Lock' },
  { id: 'vault_first', cat: 'Хранилище', title: 'Первая сказка', desc: 'Прочитай первый текст хранилища', reward: 5, icon: 'BookOpen' },
  { id: 'vault_all', cat: 'Хранилище', title: 'Хранитель', desc: `Прочитай все ${TALES.length} текстов`, reward: 40, icon: 'Library' },
  { id: 'dict_first', cat: 'Словарь', title: 'Первая дешифровка', desc: 'Раскрой первый термин', reward: 5, icon: 'Hash' },
  { id: 'dict_25', cat: 'Словарь', title: 'Лексикон 25', desc: 'Раскрой 25 терминов', reward: 15, icon: 'Layers' },
  { id: 'dict_all', cat: 'Словарь', title: 'Лексикограф', desc: `Раскрой все ${TERMS.length} терминов`, reward: 50, icon: 'Trophy' },
  { id: 'lz_first', cat: 'Лейкостаз', title: 'Первая частота', desc: 'Запусти первый трек', reward: 5, icon: 'Music4' },
  { id: 'lz_fav', cat: 'Лейкостаз', title: 'Пять на репите', desc: 'Добавь 5 треков в избранное', reward: 10, icon: 'Heart' },
  { id: 'lz_moods', cat: 'Лейкостаз', title: 'Три настроения', desc: 'Послушай грусть, спокойствие и эйфорию', reward: 15, icon: 'Waves' },
  { id: 'lz_all', cat: 'Лейкостаз', title: 'Полный поток', desc: `Запусти все ${TRACKS.length} треков`, reward: 30, icon: 'ListMusic' },
  { id: 'themes_3', cat: 'Коллекция', title: 'Коллекционер палитр', desc: 'Собери 3 темы оформления', reward: 20, icon: 'Palette' },
  { id: 'titles_3', cat: 'Коллекция', title: 'Титулованный', desc: 'Собери 3 титула', reward: 20, icon: 'Crown' },
  { id: 'recipes_extra', cat: 'Коллекция', title: 'Тайная кухня', desc: 'Открой 3 секретных рецепта', reward: 25, icon: 'ScrollText' },
  { id: 'chips_250', cat: 'Коллекция', title: 'Казначей', desc: 'Накопи 250 фишек на балансе', reward: 0, icon: 'Coins' },
]

export const ALL_ACHIEVEMENTS = [
  ...CROSS_ACHIEVEMENTS,
  ...ARCADE_ACH.map((a) => ({ ...a, cat: 'Аркада' })),
]

export const ACH_BY_ID = Object.fromEntries(ALL_ACHIEVEMENTS.map((a) => [a.id, a]))
export const ACH_CATS = ['Познание', 'Кухня', 'Хранилище', 'Словарь', 'Лейкостаз', 'Аркада', 'Коллекция']

export function computeCross(s) {
  const out = []
  const push = (id, cond) => { if (cond) out.push(id) }
  push('defs_first', s.defs >= 1)
  push('defs_all', s.defs >= DEFINITIONS.length)
  push('menu_first', s.menuRead >= 1)
  push('menu_fav', s.menuFav >= 5)
  push('menu_all', s.menuRead >= DISHES.length)
  push('vault_gate', s.vaultUnlocked)
  push('vault_first', s.vaultRead >= 1)
  push('vault_all', s.vaultRead >= TALES.length)
  push('dict_first', s.dictSeen >= 1)
  push('dict_25', s.dictSeen >= 25)
  push('dict_all', s.dictSeen >= TERMS.length)
  push('lz_first', s.played >= 1)
  push('lz_fav', s.lzFav >= 5)
  push('lz_moods', s.moods >= 3)
  push('lz_all', s.played >= TRACKS.length)
  push('themes_3', s.themes >= 3)
  push('titles_3', s.titles >= 3)
  push('recipes_extra', s.recipes >= 3)
  push('chips_250', s.chips >= 250)
  return out
}