/**
 * Кадри для сторінки в App Store, зліва направо. Разом це одна дорога: вранці з дому, увечері кордон,
 * уночі в автобусі, зранку в Європі. Порядок важливий: перші три видно ще в пошуку.
 *
 *   sky     колір неба: go день, warn вечір, stop захід, night ніч
 *   title   рядки заголовка на iPhone; wide те саме для iPad
 *   open    адреса екрана в застосунку і кроки до нього (див. scripts/build-shots.cjs)
 *   queue   скільки хвилин людина вже стоїть у черзі
 *   past    записаних поїздок ще немає: їх знаходить сам застосунок
 *   sun     сонце: з якого боку кадру і наскільки високо, 1 угорі
 *   cloud   де хмара: відстань від лівого краю й від верху, у частках кадру
 *   klek    де лелека і який; x від 0 до 1 за шириною кадру
 *   ride    що їде дорогою
 *   pop     шматок екрана, який важливо роздивитись, у точках екрана: [ліворуч, згори, праворуч, знизу]
 */
module.exports = [
  {
    id: 'days',
    sky: 'go',
    title: ['Скільки ще', 'можна бути', 'в Європі?'],
    wide: ['Скільки ще можна', 'бути в Європі?'],
    open: ['/'],
    sun: { side: 'right', up: 0.95 },
    cloud: [0.8, 0.028],
    klek: { x: 0.84, size: 430, mood: 'ok', held: 'bag', flip: true },
    ride: { kind: 'car', x: 0.24 },
  },
  {
    id: 'plan',
    sky: 'go',
    title: ['Чи вистачить', 'днів на', 'поїздку?'],
    wide: ['Чи вистачить днів', 'на поїздку?'],
    open: ['/plan', 'label:19 березня', 'label:21 березня'],
    sun: { side: 'left', up: 0.95 },
    cloud: [0.68, 0.118],
    pop: { iphone: [16, 685, 424, 849], ipad: [348, 1184, 908, 1347] },
    ride: { kind: 'bus', x: 0.62 },
  },
  {
    id: 'queue',
    sky: 'warn',
    title: ['Засічи чергу', 'й підкажи', 'своїм'],
    wide: ['Засічи чергу', 'й підкажи своїм'],
    open: ['/queue'],
    queue: 47,
    sun: { side: 'right', up: 0.4 },
    cloud: [0.7, 0.122],
    klek: { x: 0.17, size: 400, mood: 'wow' },
    ride: { kind: 'gate', x: 0.78 },
  },
  {
    id: 'stamp',
    sky: 'stop',
    title: ['Кордон позаду?', 'Штамп одним', 'дотиком'],
    wide: ['Кордон позаду?', 'Штамп одним дотиком'],
    size: 116,
    open: ['/stamp?kind=in&crossing=krakivets-korczowa'],
    sun: { side: 'left', up: 0.4 },
    ride: { kind: 'bus', x: 0.3 },
  },
  {
    id: 'family',
    sky: 'night',
    title: ['У кожного', 'в родині', 'свої дні'],
    wide: ['У кожного в родині', 'свої дні'],
    open: ['/', 'tab:Андрій'],
    sun: { side: 'right', up: 0.95 },
    cloud: [0.7, 0.088],
    klek: { x: 0.82, size: 400, mood: 'sleep', flip: true },
  },
  {
    id: 'cloth',
    sky: 'night',
    title: ['Поїздки', 'стають', 'рушником'],
    wide: ['Поїздки стають', 'рушником'],
    open: ['/passport'],
    sun: { side: 'left', up: 0.95 },
    cloud: [0.74, 0.03],
    ride: { kind: 'bus', x: 0.5 },
  },
  {
    id: 'found',
    sky: 'go',
    title: ['Минулі', 'поїздки', 'знайдуться'],
    wide: ['Минулі поїздки', 'знайдуться'],
    past: true,
    open: ['/timeline', 'timeline:Вибрати файл'],
    sun: { side: 'right', up: 0.55 },
    cloud: [0.72, 0.03],
    ride: { kind: 'bus', x: 0.3 },
  },
  {
    id: 'ticket',
    sky: 'go',
    title: ['Квиток', 'сам скаже', 'дати'],
    wide: ['Квиток сам', 'скаже дати'],
    open: ['/ticket', 'ticket:Вставити текст'],
    sun: { side: 'left', up: 0.95 },
    cloud: [0.72, 0.1],
    klek: { x: 0.82, size: 420, mood: 'ok', held: 'ticket', flip: true },
  },
  {
    id: 'share',
    sky: 'go',
    title: ['Картка', 'для сторіс', 'готова'],
    wide: ['Картка для сторіс', 'готова'],
    open: ['/share?what=cloth'],
    sun: { side: 'right', up: 0.55 },
    cloud: [0.78, 0.03],
    klek: { x: 0.16, size: 420, mood: 'happy', held: 'tea' },
    ride: { kind: 'car', x: 0.72 },
  },
  {
    id: 'widgets',
    sky: 'go',
    title: ['Дні видно', 'й на екрані', 'блокування'],
    wide: ['Дні видно й на', 'екрані блокування'],
    open: ['/widgets', 'radio:Заблокований'],
    sun: { side: 'left', up: 0.55 },
    cloud: [0.76, 0.03],
    klek: { x: 0.84, size: 420, mood: 'happy', flip: true },
  },
];
