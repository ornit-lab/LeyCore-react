import { asset } from '@/lib/asset'

export const MOODS = {
  all:      { id: 'all',      label: 'Все',         sub: 'Полный поток',        accent: 'plum',  hex: '#8257BE', hex2: '#B24C74' },
  sad:      { id: 'sad',      label: 'Грусть',      sub: 'Lo-Fi / Melancholy',  accent: 'info',  hex: '#3C6E9F', hex2: '#6C3FA3' },
  calm:     { id: 'calm',     label: 'Спокойствие', sub: 'Ambient / Chill',     accent: 'ok',    hex: '#3E8F6B', hex2: '#3C6E9F' },
  cheerful: { id: 'cheerful', label: 'Эйфория',     sub: 'Upbeat / Cyber',      accent: 'brass', hex: '#C1913F', hex2: '#B24C74' },
}

export const TRACKS = [
  { id: 't01', cat: 'sad', title: 'Midnight Rain',   file: asset('/saD.mp3'),    cover: asset('/cover1.webp'),  duration: '3:45', seconds: 225, note: 'Дождь по стеклу и лента фар в лужах. Ставить, когда день закончился, а голова — нет.' },
  { id: 't02', cat: 'sad', title: 'Dark Echoes',     file: asset('/sad2.mp3'),   cover: asset('/cover2.webp'),  duration: '4:12', seconds: 252, note: 'Приглушённый бас в пустом коридоре. Эхо возвращается раньше, чем ты успеваешь договорить мысль.' },
  { id: 't03', cat: 'sad', title: 'Lonely Vibes',    file: asset('/sad3.mp3'),   cover: asset('/cover3.webp'),  duration: '3:18', seconds: 198, note: 'Одиночество без давления. Тот случай, когда пустая комната звучит как союзник.' },
  { id: 't04', cat: 'sad', title: 'Lost Script',     file: asset('/sad4.mp3'),   cover: asset('/cover4.webp'),  duration: '5:02', seconds: 302, note: 'Сценарий диалога, который вылетел из головы. Пять минут на то, чтобы собрать мысли заново.' },
  { id: 't05', cat: 'sad', title: 'Cold Memory',     file: asset('/sad5.mp3'),   cover: asset('/cover5.webp'),  duration: '3:50', seconds: 230, note: 'Холодная память без обиды. Просто фактура прошлого, которую можно потрогать и отпустить.' },

  { id: 't06', cat: 'calm', title: 'Distant Galaxy', file: asset('/relax5.mp3'), cover: asset('/cover6.webp'),  duration: '6:20', seconds: 380, note: 'Шесть минут разреженного воздуха. Кронтар работает на холостых, шум города уходит за горизонт.' },
  { id: 't07', cat: 'calm', title: 'Soft Fog',       file: asset('/relax4.mp3'), cover: asset('/cover7.webp'),  duration: '4:45', seconds: 285, note: 'Мягкий туман сглаживает углы. Ничего не требует, ничего не доказывает.' },
  { id: 't08', cat: 'calm', title: 'Night Ether',    file: asset('/relax3.mp3'), cover: asset('/cover8.webp'),  duration: '5:10', seconds: 310, note: 'Ночной эфир между станциями. Идеальный фон для кода и долгих разговоров с собой.' },
  { id: 't09', cat: 'calm', title: 'Ocean Whisper',  file: asset('/relax2.mp3'), cover: asset('/cover9.webp'),  duration: '4:30', seconds: 270, note: 'Речной шёпот вместо прибоя. Размеренный шум, который вымывает бытовой мусор из головы.' },
  { id: 't10', cat: 'calm', title: 'Dreaming',       file: asset('/relax.mp3'),  cover: asset('/cover10.webp'), duration: '3:55', seconds: 235, note: 'Полудрёма на границе сна. Последнее, что стоит слушать перед тем, как закрыть ноутбук.' },

  { id: 't11', cat: 'cheerful', title: 'Cyber Pulse',     file: asset('/happy.mp3'),  cover: asset('/cover11.webp'), duration: '3:30', seconds: 210, note: 'Пульс на 128 ударов. Ноги сами идут быстрее, а задачи перестают казаться тяжёлыми.' },
  { id: 't12', cat: 'cheerful', title: 'Kronthar Rhythm', file: asset('/happy2.mp3'), cover: asset('/cover12.webp'), duration: '3:15', seconds: 195, note: 'Стальной насос реальность держит ритм. Трек для разгона перед рывком.' },
  { id: 't13', cat: 'cheerful', title: 'Neon Sunset',     file: asset('/Happy3.mp3'), cover: asset('/cover13.webp'), duration: '4:05', seconds: 245, note: 'Закат, переплавленный в дофамин. Тот самый огненный коллапс на выходе из района.' },
  { id: 't14', cat: 'cheerful', title: 'Exudate Energy',  file: asset('/happ4.mp3'),  cover: asset('/cover14.webp'), duration: '3:40', seconds: 220, note: 'Чистая энергия без примесей. Василич одобряет, Бобнит завидует.' },
  { id: 't15', cat: 'cheerful', title: 'Matrix Breach',   file: asset('/happy5.mp3'), cover: asset('/cover15.webp'), duration: '3:25', seconds: 205, note: 'Пролом в матрице. Три минуты, за которые серые коробки снова становятся архитектурой.' },
]

export const BOBNIT_PLAYER_LINES = [
  'Выкручивай колонки, путник. Этот лоу-фай бас заряжает бургеры чистой энергией космоса.',
  'Лейкостаз — это когда Лэйкор останавливается, а голова наконец перезагружается.',
  'Я бы поставил Distant Galaxy и лёг на склад между коробками. Но у меня смена.',
  'Грусть — это не баг. Это фича квантовой симуляции, просто слушай дальше.',
  'Кто ставит Эйфорию на повторе — тот уже наполовину выиграл казино.',
]

export const totalSeconds = TRACKS.reduce((s, t) => s + t.seconds, 0)
export const fmtTime = (s) => {
  if (!Number.isFinite(s) || s < 0) s = 0
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  return `${m}:${String(sec).padStart(2, '0')}`
}