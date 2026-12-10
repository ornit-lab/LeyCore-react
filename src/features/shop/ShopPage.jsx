import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  Coins, ScrollText, Crown, Palette, Check, Lock, Flame, Wind,
  Swords, UtensilsCrossed, ArrowRight, Sparkles,
} from 'lucide-react'
import { useArcade } from '@/store/useArcade'
import { useTheme, ownedThemeIds } from '@/store/useTheme'
import { SHOP_RECIPES, SHOP_TITLES, SHOP_THEMES } from '@/data/shop'
import { dishArt } from '@/lib/dishArt'
import { sfxArcade } from '@/lib/arcadeAudio'
import { Button, Card, Chip, SectionHead } from '@/components/ui'
import { cn, sfx } from '@/lib/utils'
import '@/features/arcade/arcade.css'
import './shop.css'

const TITLE_ICONS = { Flame, Wind, Coins, Crown, Swords }
const TABS = [
  { id: 'recipes', label: 'Рецепты', icon: ScrollText, count: SHOP_RECIPES.length },
  { id: 'titles', label: 'Титулы', icon: Crown, count: SHOP_TITLES.length },
  { id: 'themes', label: 'Темы', icon: Palette, count: SHOP_THEMES.length },
]

const RecipeArt = memo(function RecipeArt({ recipe, owned }) {
  const [src, setSrc] = useState(recipe.image || dishArt(recipe))
  useEffect(() => { setSrc(recipe.image || dishArt(recipe)) }, [recipe.id, recipe.image])
  return (
    <img
      src={src}
      alt={owned ? recipe.title : 'Запечатанный рецепт'}
      loading="lazy"
      decoding="async"
      onError={() => setSrc(dishArt(recipe))}
    />
  )
})

const RecipeTile = memo(function RecipeTile({ recipe, owned, chips, index, fresh, onBuy, onOpen }) {
  const shortfall = Math.max(0, recipe.price - chips)
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 8) * 0.05, duration: .4 }}
    >
      <div className={cn('shop-card', !owned && 'is-sealed', fresh && 'shop-reveal')}>
        <div className="shop-art">
          <RecipeArt recipe={recipe} owned={owned} />
          {owned ? (
            <span className="shop-owned-tag"><Check size={10} /> куплено</span>
          ) : (
            <>
              <span className="shop-sealed-tag"><Lock size={10} /> запечатано</span>
              <div className="shop-seal">
                <span className="shop-seal-glow" />
                <span className="shop-seal-ring" />
                <span className="shop-seal-ring inner" />
                <span className="shop-seal-core"><Lock size={20} /></span>
              </div>
            </>
          )}
        </div>

        {owned ? (
          <>
            <div className="flex flex-1 flex-col p-4">
              <div className="flex items-center justify-between gap-2">
                <Chip className="border-crimson/45 text-crimson-hi"><Flame size={11} />{recipe.kcal} ккал</Chip>
                <span className="font-mono text-[.64rem] text-faint">{recipe.protein} г белка</span>
              </div>
              <h3 className="mt-3 font-display text-[1rem] leading-snug font-extrabold">{recipe.title}</h3>
              <p className="mt-2 flex-1 text-[.8rem] leading-relaxed text-muted">{recipe.laykor}</p>
            </div>
            <div className="shop-price-plate">
              <span className="flex items-center gap-1.5 font-mono text-[.66rem] text-ok">
                <Check size={12} /> в твоём меню
              </span>
              <Button variant="ghost" className="!py-2 !text-[.72rem]" onClick={onOpen}>
                <UtensilsCrossed size={13} /> Открыть
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="shop-price-plate">
              <span className="shop-price">{recipe.price}<small>фишек</small></span>
              <Button variant="brass" className="!py-2 !text-[.72rem]" disabled={shortfall > 0} onClick={onBuy}>
                <Coins size={13} /> Купить
              </Button>
            </div>
            {shortfall > 0 && <div className="shop-shortfall">не хватает {shortfall} фишек</div>}
          </>
        )}
      </div>
    </motion.div>
  )
})

export default function ShopPage() {
  const arc = useArcade()
  const theme = useTheme()
  const navigate = useNavigate()
  const [tab, setTab] = useState('recipes')
  const [fresh, setFresh] = useState('')
  const freshTimer = useRef(null)
  const owned = ownedThemeIds()

  useEffect(() => () => clearTimeout(freshTimer.current), [])

  const buy = useCallback((cost, grant, label) => {
    if (!useArcade.getState().spend(cost)) {
      sfxArcade.lose()
      toast.error('Не хватает фишек', { description: `Нужно ${cost}. Крути казино или играй в аркады.` })
      return
    }
    grant()
    sfxArcade.jackpot()
    toast.success(label, { description: `−${cost} фишек. Уже в профиле.` })
  }, [])

  const buyRecipe = useCallback((r) => {
    if (!useArcade.getState().spend(r.price)) {
      sfxArcade.lose()
      toast.error('Не хватает фишек', { description: `Нужно ${r.price}. Крути казино или играй в аркады.` })
      return
    }
    useArcade.getState().grantRecipe(r.id)
    setFresh(r.id)
    clearTimeout(freshTimer.current)
    freshTimer.current = setTimeout(() => setFresh(''), 900)
    sfxArcade.jackpot()
    toast.success(`Рецепт «${r.title}» открыт`, {
      description: `−${r.price} фишек. Состав, приготовление и история теперь в Меню Василича.`,
    })
  }, [])

  const openInMenu = useCallback(() => { sfx('open'); navigate('/menu') }, [navigate])
  const ownedRecipes = SHOP_RECIPES.filter((r) => arc.recipes.includes(r.id)).length

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-24 sm:px-6">
      <section className="py-10">
        <SectionHead
          eyebrow="магазин василича"
          title="Трать фишки на то, что останется"
          sub="Рецепты запечатаны до покупки — на витрине только фото и цена. Титулы уходят в профиль, темы перекрашивают весь сайт."
          right={
            <div className="arc-chip-hud">
              <Coins size={22} className="text-brass-hi" />
              <div>
                <div className="font-display text-xl leading-none font-extrabold text-brass-hi">{arc.chips}</div>
                <div className="font-mono text-[.6rem] tracking-wider text-faint uppercase">фишек</div>
              </div>
            </div>
          }
        />

        <Card className="mb-5 flex flex-wrap items-center gap-3 p-3">
          <Sparkles size={16} className="text-brass-hi" />
          <p className="min-w-[200px] flex-1 text-[.82rem] text-muted">
            Фишки не покупаются за деньги — только выигрываются в аркаде и за достижения.
          </p>
          <Button variant="ghost" className="!py-2 !text-[.74rem]" onClick={() => navigate('/arcade')}>
            Заработать фишки <ArrowRight size={13} />
          </Button>
        </Card>

        <div className="mb-5 grid grid-cols-3 gap-2.5">
          {TABS.map((t) => {
            const on = tab === t.id
            return (
              <button key={t.id} onClick={() => { setTab(t.id); sfx('tap') }} className={cn('arc-tab', on && 'is-on')}>
                <span className={cn('grid size-9 shrink-0 place-items-center rounded-md border',
                  on ? 'border-brass/55 bg-brass/12 text-brass-hi' : 'border-line bg-raised text-faint')}>
                  <t.icon size={16} />
                </span>
                <span className="min-w-0">
                  <span className={cn('block truncate font-display text-[.8rem] font-extrabold', on ? 'text-brass-hi' : 'text-text')}>{t.label}</span>
                  <span className="mt-0.5 block font-mono text-[.6rem] text-faint">{t.count} позиций</span>
                </span>
              </button>
            )
          })}
        </div>

        {tab === 'recipes' && (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-ink/40 px-4 py-3">
              <Lock size={15} className="shrink-0 text-brass-hi" />
              <p className="min-w-[200px] flex-1 text-[.8rem] leading-relaxed text-muted">
                Состав, приготовление, лэйкор и история открываются только после покупки — и живут в Меню Василича.
              </p>
              <Chip className="border-ok/45 text-ok">
                <Check size={11} />{ownedRecipes} / {SHOP_RECIPES.length} открыто
              </Chip>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SHOP_RECIPES.map((r, i) => (
                <RecipeTile
                  key={r.id}
                  recipe={r}
                  index={i}
                  owned={arc.recipes.includes(r.id)}
                  chips={arc.chips}
                  fresh={fresh === r.id}
                  onBuy={() => buyRecipe(r)}
                  onOpen={openInMenu}
                />
              ))}
            </div>
          </>
        )}

        {tab === 'titles' && (
          <div className="grid gap-4 sm:grid-cols-2">
            {SHOP_TITLES.map((t, i) => {
              const has = arc.titles.includes(t.id)
              const active = arc.activeTitle === t.id
              const Icon = TITLE_ICONS[t.icon] || Crown
              return (
                <motion.div key={t.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card className="flex items-center gap-4 p-4">
                    <span className={cn('grid size-12 shrink-0 place-items-center rounded-lg border',
                      has ? 'border-brass/50 bg-brass/12 text-brass-hi' : 'border-line bg-raised text-faint')}>
                      <Icon size={20} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-[.9rem] font-extrabold">{t.id}</div>
                      <div className="mt-1 text-[.76rem] text-faint">{t.desc}</div>
                    </div>
                    {has ? (
                      <Button variant={active ? 'ghost' : 'brass'} className="!py-2 !text-[.72rem]" disabled={active}
                        onClick={() => { arc.setActiveTitle(t.id); sfxArcade.tick(); toast(`Титул «${t.id}» активен`) }}>
                        {active ? 'Активен' : 'Надеть'}
                      </Button>
                    ) : (
                      <Button variant="brass" className="!py-2 !text-[.72rem]" disabled={arc.chips < t.price}
                        onClick={() => buy(t.price, () => {
                          useArcade.getState().grantTitle(t.id)
                          useArcade.getState().setActiveTitle(t.id)
                        }, `Титул «${t.id}» куплен`)}>
                        <Coins size={13} /> {t.price}
                      </Button>
                    )}
                  </Card>
                </motion.div>
              )
            })}
          </div>
        )}

        {tab === 'themes' && (
          <div className="grid gap-4 sm:grid-cols-2">
            {SHOP_THEMES.map((t, i) => {
              const has = owned.has(t.id)
              const active = theme.active === t.id
              return (
                <motion.div key={t.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card className={cn('p-4', active && 'border-brass/60')}>
                    <div className="theme-swatch-row">
                      {t.swatch.map((c) => <span key={c} className="theme-swatch" style={{ background: c }} />)}
                    </div>
                    <div className="mt-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-display text-[.95rem] font-extrabold">{t.name}</div>
                        <div className="mt-1 text-[.78rem] leading-snug text-muted">{t.desc}</div>
                      </div>
                      {active && <Check size={17} className="shrink-0 text-brass-hi" />}
                    </div>
                    <p className="mt-3 text-[.72rem] leading-snug text-faint">
                      Меняет фон, поверхности, границы, все кнопки, акценты и полосу прогресса на всём сайте.
                    </p>
                    {has ? (
                      <Button variant={active ? 'ghost' : 'brass'} className="mt-3 w-full !py-2 !text-[.74rem]" disabled={active}
                        onClick={() => { if (theme.setActive(t.id)) { sfxArcade.coin(); toast.success(`Тема «${t.name}» применена`) } }}>
                        {active ? 'Применена' : 'Применить'}
                      </Button>
                    ) : (
                      <Button variant="brass" className="mt-3 w-full !py-2 !text-[.74rem]" disabled={arc.chips < t.price}
                        onClick={() => buy(t.price, () => {
                          useArcade.getState().grantTheme(t.id)
                          setTimeout(() => useTheme.getState().setActive(t.id), 40)
                        }, `Тема «${t.name}» куплена и применена`)}>
                        <Coins size={14} /> {t.price} фишек
                      </Button>
                    )}
                  </Card>
                </motion.div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}