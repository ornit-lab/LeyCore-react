import { EXTRA_RECIPES } from '@/data/extraRecipes'
import { THEMES } from '@/data/themes'

export const SHOP_RECIPE_IDS = ['cannibal-gravy', 'gladiator-dinner', 'ambrosia-pump', 'vegan-tears', 'vasilich-secret']
export const SHOP_RECIPES = SHOP_RECIPE_IDS.map((id) => ({ ...EXTRA_RECIPES[id], price: 50 }))

export const SHOP_TITLES = [
  { id: 'Мастер лавовой стихии', price: 100, icon: 'Flame', desc: 'Титул для тех, кто жарит без страха.' },
  { id: 'Навонял в лидерборде', price: 100, icon: 'Wind', desc: 'Пахнет победой. Или нет.' },
  { id: 'Удачно депнул', price: 100, icon: 'Coins', desc: 'Казино помнит твоё везение.' },
  { id: 'Покоритель лидерборда', price: 100, icon: 'Crown', desc: 'Вершина, с которой видно всех.' },
  { id: 'Рассекатель нубов', price: 100, icon: 'Swords', desc: 'Острый язык, острее реакция.' },
]

export const SHOP_THEMES = THEMES.filter((t) => t.source === 'shop')