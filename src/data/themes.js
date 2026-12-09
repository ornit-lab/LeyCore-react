export const THEME_ALIAS = {
  sunset: 'crimson', 'theme-crimson': 'crimson', 'theme-orange': 'amber',
  'theme-rainbow': 'prism', 'theme-bw': 'mono', 'theme-azure': 'azure',
  'theme-cosmic': 'void',
}

const T = (o) => ({
  '--color-ink': o[0], '--color-base': o[1], '--color-panel': o[2], '--color-raised': o[3],
  '--color-line': o[4], '--color-line-soft': o[5], '--color-text': o[6], '--color-muted': o[7],
  '--color-faint': o[8], '--color-plum': o[9], '--color-plum-hi': o[10], '--color-plum-deep': o[11],
  '--color-rose': o[12], '--color-rose-hi': o[13], '--color-crimson': o[14], '--color-crimson-hi': o[15],
  '--color-brass': o[16], '--color-brass-hi': o[17], '--color-ok': o[18], '--color-warn': o[19],
  '--color-info': o[20],
})

export const THEMES = [
  {
    id: 'default', name: 'Лэйкор', desc: 'Базовая слива. Сердцевина проекта.', source: 'free', price: 0,
    swatch: ['#6C3FA3', '#B24C74', '#C1913F'],
    tokens: T(['#0A0710','#100B16','#17101F','#1F1729','#2C2238','#221A2D','#ECE6F2','#A296B0','#6E6480','#6C3FA3','#8257BE','#4A2A73','#B24C74','#C8628A','#93273A','#B03A4C','#C1913F','#D9A94F','#3E8F6B','#B5822E','#3C6E9F']),
  },
  {
    id: 'crimson', name: 'Красный закат', desc: 'Вино, угли и остывающее солнце над крышами.', source: 'casino', price: 0,
    swatch: ['#A32B36', '#D4643C', '#E0A03C'],
    tokens: T(['#0D0507','#150A0C','#1E0F12','#271519','#3A2026','#2C171B','#F5E8E6','#BFA09C','#8A6A68','#A32B36','#C4404A','#6E1A22','#D4643C','#E8825A','#8E1F28','#B03040','#E0A03C','#F2BE5C','#4E8F5B','#C07A2A','#7A6A9F']),
  },
  {
    id: 'amber', name: 'Оранжевый кибер', desc: 'Ржавый металл и раскалённая медь.', source: 'casino', price: 0,
    swatch: ['#B5651D', '#C1443C', '#E8B44A'],
    tokens: T(['#0C0704','#140D06','#1D1409','#261B0E','#3A2A16','#2C1F11','#F6EEE2','#C0A98C','#8A7659','#B5651D','#D98A2B','#7A4212','#C1443C','#DC6459','#93273A','#B03A4C','#E8B44A','#F5CB6E','#5C8F4A','#C08A2A','#6E8FA8']),
  },
  {
    id: 'prism', name: 'Радужная призма', desc: 'Пурпур и бирюза, преломлённые через стекло.', source: 'casino', price: 0,
    swatch: ['#9B3FB0', '#E0559B', '#56B8C9'],
    tokens: T(['#08060F','#0F0B1A','#161022','#1E162E','#2E2340','#241B33','#F0E8F8','#AC9CC4','#7A6C92','#9B3FB0','#B85FCC','#6A2478','#E0559B','#F07AB4','#C0304F','#DC4A68','#56B8C9','#7FD4E2','#3FA88F','#C99A3C','#4F8FD4']),
  },
  {
    id: 'mono', name: 'Ч/Б стиль', desc: 'Ноль цвета. Только форма, свет и характер.', source: 'clicker', price: 0,
    swatch: ['#5A5A64', '#8A8A94', '#C8C8D0'],
    tokens: T(['#08080A','#101012','#17171A','#1F1F23','#2E2E34','#24242A','#F2F2F4','#A8A8B0','#74747E','#5A5A64','#7E7E8A','#3C3C44','#8A8A94','#A8A8B2','#8E3A42','#AC4E58','#C8C8D0','#E4E4EA','#5E8F72','#A8905A','#6E7E96']),
  },
  {
    id: 'azure', name: 'Бирюза лазурь', desc: 'Прохладная вода и глубокий эфир.', source: 'clicker', price: 0,
    swatch: ['#1F7A8C', '#4FA8A0', '#C9A227'],
    tokens: T(['#04090C','#0A1216','#0F1A20','#15242C','#223640','#1A2A32','#E4F2F6','#94B4BE','#64848E','#1F7A8C','#2E9FB5','#12525E','#4FA8A0','#6FC4BB','#A33A44','#C25058','#C9A227','#E0BC48','#3E9F7A','#B58A2E','#3C8FC9']),
  },
  {
    id: 'emerald', name: 'Изумрудный реактор', desc: 'Зелёный анабиоз и мох на бетоне.', source: 'shop', price: 120,
    swatch: ['#2F7D4F', '#7FA83C', '#C9B037'],
    tokens: T(['#050A07','#0A120C','#0F1A12','#152418','#223628','#1A2A1E','#E6F4E9','#96BAA0','#66866E','#2F7D4F','#45A36B','#1C5233','#7FA83C','#9DC45A','#A33A3A','#C25050','#C9B037','#E0C858','#3E9F6B','#B5922E','#3C8F9F']),
  },
  {
    id: 'cobalt', name: 'Кобальтовый эфир', desc: 'Электрический синий и холодный разряд.', source: 'shop', price: 150,
    swatch: ['#2A5FB0', '#5A8FD8', '#C9A227'],
    tokens: T(['#04070E','#0A0F1A','#0F1624','#152030','#223046','#1A2636','#E4ECF8','#94A8C4','#647892','#2A5FB0','#3E7FD4','#1A3E78','#5A8FD8','#7AABE8','#A33A5A','#C25078','#C9A227','#E0BC48','#3E9F8F','#B58A2E','#3C9FD4']),
  },
  {
    id: 'void', name: 'Обсидиановый разлом', desc: 'Почти чёрный камень и горячая розовая трещина.', source: 'shop', price: 200,
    swatch: ['#4A3F7E', '#B03A6E', '#A8A0C4'],
    tokens: T(['#050408','#0B0910','#120F1A','#1A1626','#282236','#1E1A2A','#EDE8F4','#9E96B4','#6C6484','#4A3F7E','#6B5CA8','#2E2652','#B03A6E','#CC5488','#9E2A4A','#BC4064','#A8A0C4','#C4BCE0','#4E8F7A','#A88A5A','#5A7EA8']),
  },
  {
    id: 'solar', name: 'Солнечная корона', desc: 'Расплавленное золото. Самая дорогая палитра.', source: 'shop', price: 250,
    swatch: ['#B8862B', '#D4643C', '#F0C860'],
    tokens: T(['#0C0803','#141006','#1D1809','#26200E','#3A3216','#2C2611','#F8F2E0','#C4B48C','#8E8059','#B8862B','#D9A63C','#7E5A18','#D4643C','#E8825A','#A33A2A','#C25040','#F0C860','#FFE08A','#6E9F4A','#C9A22E','#7A9FB0']),
  },
]

export const THEME_BY_ID = Object.fromEntries(THEMES.map((t) => [t.id, t]))
export const DEFAULT_THEME = THEMES[0]