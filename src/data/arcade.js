export const SYMBOLS = {
  meat:    { id: 'meat',    icon: 'Beef',      hex: '#B03A4C', label: 'Артефакт' },
  gem:     { id: 'gem',     icon: 'Gem',       hex: '#8257BE', label: 'Реликт' },
  palette: { id: 'palette', icon: 'Palette',   hex: '#C8628A', label: 'Лаурс' },
  bolt:    { id: 'bolt',    icon: 'Zap',       hex: '#D9A94F', label: 'Именит' },
  cake:    { id: 'cake',    icon: 'CakeSlice', hex: '#C8628A', label: 'Блаженство' },
  junk:    { id: 'junk',    icon: 'Trash2',    hex: '#6E6480', label: 'Мусор' },
  cookie:  { id: 'cookie',  icon: 'Cookie',    hex: '#C1913F', label: 'Крошка' },
}
export const SYMBOL_POOL = ['meat', 'gem', 'palette', 'bolt', 'cake', 'junk', 'cookie']
export const JUNK_POOL = ['meat', 'gem', 'palette', 'bolt', 'cake', 'junk', 'cookie']

export const PAYTABLE = [
  { key: 'artefact', sym: 'meat',    name: 'Артефакт', chance: '2%',  reward: 'Секретный рецепт в Меню' },
  { key: 'relic',    sym: 'gem',     name: 'Реликт',   chance: '3%',  reward: 'Титул для чата и профиля' },
  { key: 'theme',    sym: 'palette', name: 'Лаурс',    chance: '5%',  reward: 'Тема оформления сайта' },
  { key: 'emenit',   sym: 'bolt',    name: 'Именит',   chance: '7%',  reward: '+5 фишек на баланс' },
  { key: 'junk',     sym: 'junk',    name: 'Мусор',    chance: '83%', reward: '+1 мусор на склад' },
]

export const CASINO_RECIPES = [
  { id: 'spicy-titanic',   title: 'Пряный титаник',      kcal: 1650, note: 'Тягучая лава из фарша и сыра. Желудок испытывает тектонический сдвиг.' },
  { id: 'oil-burst',       title: 'Взрыв нефтепровода',  kcal: 1480, note: 'Смолистый чернеющий соус терияки, заливающий пищевод вязким нефтяным соком.' },
  { id: 'fog-mist',        title: 'Туман поноса',        kcal: 510,  note: 'Легчайший диетический мусс, восстанавливающий клетки печени.' },
  { id: 'bird-sky',        title: 'Поднебесье пернатых', kcal: 590,  note: 'Изумрудная протеиновая пена без грамма лишнего жира.' },
  { id: 'choco-laugh',     title: 'Смех шоколадки',      kcal: 1120, note: 'Густая нуга, наглухо склеивающая зубы и отправляющая рецепторы в космос.' },
]

export const CASINO_TITLES = [
  'Повелитель соусов', 'Сквозящий пердун', 'Слюнявчик в кармане',
  'Пожиратель бургеров', 'Томящий пердун',
]

export const CASINO_THEMES = [
  { id: 'amber',  name: 'Оранжевый кибер', hex: '#C1913F' },
{ id: 'crimson', name: 'Красный закат',   hex: '#A32B36' },
  { id: 'prism',  name: 'Радужная призма', hex: '#C8628A' },
]

export const SHOP_TITLES = [
  'Мастер лавовой стихии', 'Навонял в лидерборде', 'Удачно депнул',
  'Покоритель лидерборда', 'Рассекатель нубов',
]

export const BOBNIT_LOSE = [
  'Ты выиграл абсолютное ничего. Иди поплачь у куста с сельдереем.',
  'Василич лично забирает твои фишки на очередной бургер. Спасибо за спонсорство.',
  'Минус фишка. Твой коэффициент удачи только что упал ещё на пять пунктов.',
  'Василич смотрел на твоё вращение и судорожно вздыхал от твоего позора.',
  'Даже Царевна после трёхсот грамм манки пукает грациознее, чем ты крутишь барабан.',
  'Абсолютная аплазия удачи. Подумай над своим поведением.',
  'Фишка сгорела, как твой последний шанс стать суверенным творцом.',
  'Матрица забрала твою монетку и купила на неё бургер для меня. Спасибо за донат.',
  'Я наступил на твою удачу сорок девятым размером. Сорри, не заметил.',
  'Твой баланс худеет быстрее, чем я на кефирной диете. Шучу, я всё ещё вешу тонну.',
]

export const BOBNIT_WIN = [
  'Ладно-ладно, в этот раз тебе повезло, шельма. Но фишки я всё равно отработаю.',
  'ЧЁ?! Казино сломалось?! Василич, пересчитай бургеры, нас обчистили!',
  'Ты забрал мои фишки?! Да я за них на складе три смены без обеда пахал.',
  'Фортуна улыбнулась тебе… или просто чихнула в твою сторону. Посмотрим дальше.',
  'Наслаждайся выигрышем, сударь. Но помни: бургеры сгорают, а Бобнит остаётся.',
]

export const CLICKER_STAGES = [
  { at: 0,     name: 'Скелет',              story: 'Он не знает, что такое еда. Помоги ему набрать вес и восстановить структуру Кронтара.' },
  { at: 300,   name: 'Дрищ с опытом',       story: 'Первые бургеры пошли в дело. Текстура кожи начинает оживать.' },
  { at: 1000,  name: 'Венозный атлет',      story: 'Чистый анаболизм. Золотая сила Лэйкора течёт прямо по его венам.' },
  { at: 3000,  name: 'Жировой замес',       story: 'Масса заплывает жиром. Висцеральный экссудат обволакивает изнутри — подготовка к скачку.' },
  { at: 5000,  name: 'Бобнит-Танос',        story: 'Перчатка Продуктов обретена. Один щелчок — и половина серого голода во вселенной уничтожена.' },
  { at: 10000, name: 'Владыка галактики',   story: 'Бобнита разорвало на целую галактику. Величие вышло за пределы физической оболочки.' },
  { at: 30000, name: 'Пожиратель галактик', story: 'Кажется, он съел слишком много бургеров. Теперь он ест сами галактики.' },
]

export const CLICKER_MILESTONES = [
  { at: 1000,   kind: 'chips',  val: 10,  label: '+10 фишек' },
  { at: 3000,   kind: 'theme',  val: 'mono',   label: 'Тема «Ч/Б стиль»' },
  { at: 6000,   kind: 'theme',  val: 'azure',  label: 'Тема «Бирюза лазурь»' },
  { at: 10000,  kind: 'chips',  val: 40,  label: '+40 фишек' },
  { at: 20000,  kind: 'recipe', val: 'grandpa-tumor', label: 'Рецепт «Опухоль деда»' },
  { at: 40000,  kind: 'chips',  val: 100, label: '+100 фишек' },
  { at: 100000, kind: 'mega',   val: 500, label: '+500 фишек и «Толстый колдун»' },
  { at: 200000, kind: 'title',  val: 'Унизил кликер', label: 'Титул «Унизил кликер»' },
]

export const PASS_RECIPES = {
  'grandpa-tumor': { title: 'Опухоль деда', kcal: 2100, note: 'Коллагеново-жировая инъекция прямо в синапсы мозга.' },
  'fat-wizard':    { title: 'Толстый колдун', kcal: 2650, note: 'Плотность белкового заряда превышает нормы экосистемы.' },
  'dino-snot':     { title: 'Сопли динозавра', kcal: 1800, note: 'Пульсирующая зелёная масса, свисающая с ложки. Слизь тираннозавра.' },
}

export const ACHIEVEMENTS = [
  { id: 'flappy30',  title: 'Попукивания разблокированы', desc: 'Набери 30 очков в Полёте Царевны', reward: 0,  icon: 'Wind' },
  { id: 'flappy100', title: 'Опытный пердежист',          desc: 'Достигни 100 очков в Полёте Царевны', reward: 20, icon: 'Flame' },
  { id: 'casino30',  title: 'Лудоман',                    desc: 'Сыграй в казино 30 раз', reward: 30, icon: 'Dices' },
  { id: 'jackpot',   title: 'Три совпадения',             desc: 'Выбей любой джекпот в казино', reward: 15, icon: 'Gem' },
  { id: 'click5000', title: 'Секретный рецепт',           desc: 'Собери 5 000 кликов — открой Сопли динозавра', reward: 50, icon: 'FlaskConical' },
  { id: 'click10k',  title: '10.000 кликов',              desc: 'Набери 10 000 бургеров', reward: 0, icon: 'Beef' },
  { id: 'click50k',  title: '50.000 кликов',              desc: 'Элитный кликер — 50 000 бургеров', reward: 50, icon: 'Crown' },
  { id: 'mgb1',      title: 'Шеф-повар',                  desc: 'Собери первый бургер в МГБ', reward: 10, icon: 'ChefHat' },
  { id: 'mgb10',     title: 'Мастер кухни',               desc: 'Собери 10 бургеров в МГБ', reward: 40, icon: 'Trophy' },
  { id: 'rich100',   title: 'Сотка в кармане',            desc: 'Накопи 100 фишек на балансе', reward: 0, icon: 'Coins' },
]

export const MGB_TYPES = {
  patty:    { kind: 'patty',    label: 'Котлета',  hint: 'Зажми и тащи в бургер', speed: 1.5, size: 54 },
  cabbage:  { kind: 'cabbage',  label: 'Капуста',  hint: 'Зажми и проведи — 1 разрез', speed: 1.7, size: 50 },
  cucumber: { kind: 'cucumber', label: 'Огурец',   hint: 'Зажми и проведи — 2 разреза', speed: 1.8, size: 50 },
  sauce:    { kind: 'sauce',    label: 'Соус',     hint: 'Двойной клик', speed: 1.6, size: 46 },
  trash:    { kind: 'trash',    label: 'Мусор',    hint: 'Выброси за край арены', speed: 1.5, size: 48 },
  sock:     { kind: 'sock',     label: 'Носок',    hint: 'Выброси за край арены', speed: 1.4, size: 46 },
  boot:     { kind: 'boot',     label: 'Ботинок',  hint: 'Выброси за край арены', speed: 1.3, size: 50 },
  hand:     { kind: 'hand',     label: 'Рука-вор', hint: 'Тапни 3 раза', speed: 0.85, size: 52 },
}
export const MGB_SPAWN = ['patty', 'patty', 'cabbage', 'cucumber', 'sauce', 'trash', 'sock', 'boot', 'hand']
export const MGB_BAD = new Set(['trash', 'sock', 'boot', 'hand'])

export const DIFFICULTY = {
  easy:   { id: 'easy',   label: 'Легко',  gap: 178, dist: 250, speed: 2.0, spawn: 1250, mgbSpeed: 0.8, time: 80 },
  normal: { id: 'normal', label: 'Норма',  gap: 152, dist: 220, speed: 2.5, spawn: 1000, mgbSpeed: 1.0, time: 65 },
  hard:   { id: 'hard',   label: 'Жесть',  gap: 130, dist: 196, speed: 3.1, spawn: 780,  mgbSpeed: 1.3, time: 52 },
}