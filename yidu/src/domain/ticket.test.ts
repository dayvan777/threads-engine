import * as fc from 'fast-check';
import { toDay, toISO } from '@/lib/dates';
import * as sample from '@/testing/tickets';
import { belongs, draftOf, halvesOf, type Leg, readTicket } from './ticket';

/** «Сьогодні» в усіх прикладах: п'ятниця, 25 грудня 2026. */
const TODAY = toDay('2026-12-25');

const clock = (min?: number) =>
  min === undefined ? '' : ` ${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const end = (place: Leg['from'], day?: number, min?: number) =>
  `${place?.town ?? place?.land ?? '?'}${day === undefined ? '' : ` ${toISO(day).slice(5)}`}${clock(min)}`;
/** Ланка одним рядком: «Київ 01-05 06:25 > Перемишль 01-05 13:40». */
const legs = (...texts: (string | string[])[]) =>
  readTicket(texts, TODAY)?.legs.map((l) => `${end(l.from, l.depart, l.leaves)} > ${end(l.to, l.arrive, l.lands)}`);

describe('перевізники', () => {
  test('Укрзалізниця: день, ніч і друк на одному аркуші', () => {
    expect(legs(sample.UZ_DAY)).toEqual(['Київ 01-05 06:25 > Перемишль 01-05 13:40']);
    expect(readTicket([sample.UZ_DAY], TODAY)).toMatchObject({ carrier: 'Укрзалізниця', transport: 'train' });
    expect(legs(sample.UZ_NIGHT)).toEqual(['Київ 01-05 21:10 > Відень 01-06 20:38']);
  });

  test('FlixBus: напрямок автобуса і контора в Мюнхені це не зупинки', () => {
    expect(legs(sample.FLIX_PDF)).toEqual(['Київ 01-05 18:30 > Краків 01-06 08:15']);
    expect(readTicket([sample.FLIX_PDF], TODAY)).toMatchObject({ carrier: 'FlixBus', transport: 'bus' });
  });

  test('FlixBus з пересадкою', () =>
    expect(legs(sample.FLIX_MAIL)).toEqual(['Київ 01-05 18:30 > Варшава 01-06 07:20', 'Варшава 01-06 09:00 > Берлін 01-06 17:45']));

  test('Ecolines російською: дата народження й продажу поруч не заважають', () =>
    expect(legs(sample.ECOLINES)).toEqual(['Київ 01-05 12:00 > Рига 01-06 14:35']));

  test('INFOBUS: підписи заголовком, значення під ними', () =>
    expect(legs(sample.INFOBUS)).toEqual(['Одеса 01-05 09:00 > Прага 01-06 15:30']));

  test('Ryanair туди й назад', () => {
    expect(legs(sample.RYANAIR)).toEqual(['Краків 01-05 06:25 > Дублін 01-05 08:20', 'Дублін 01-12 20:10 > Краків 01-12 23:55']);
    expect(readTicket([sample.RYANAIR], TODAY)).toMatchObject({ carrier: 'Ryanair', transport: 'plane' });
  });

  test('Wizz Air туди й назад, посадка після півночі', () =>
    expect(legs(sample.WIZZ)).toEqual(['Будапешт 01-05 06:25 > Барселона 01-05 09:05', 'Барселона 01-12 21:55 > Будапешт 01-13 00:20']));

  test('LOT: електронний квиток із пересадкою', () =>
    expect(legs(sample.LOT)).toEqual(['Кишинів 01-05 06:25 > Варшава 01-05 07:10', 'Варшава 01-05 08:05 > Лондон 01-05 09:50']));

  test('easyJet: дати без року', () =>
    expect(legs(sample.EASYJET)).toEqual(['Краків 01-05 06:25 > Лондон 01-05 08:00', 'Лондон 01-12 19:40 > Краків 01-12 23:05']));

  test('посадковий талон зі знімка: година посадки це не виліт', () =>
    expect(legs(sample.BOARDING_PASS)).toEqual(['Краків 01-05 06:25 > Дублін']));

  test('залізниці сусідів', () => {
    expect(legs(sample.MAV)).toEqual(['Захонь 01-05 06:25 > Будапешт 01-05 10:37']);
    expect(legs(sample.CFR)).toEqual(['Кишинів 01-05 17:30 > Бухарест 01-06 06:45']);
    expect(legs(sample.CD)).toEqual(['Перемишль 01-05 19:36 > Прага 01-06 05:56']);
    expect(legs(sample.PKP)).toEqual(['Перемишль 01-05 06:25 > Краків 01-05 10:05']);
  });

  test('німецькою туди й назад', () =>
    expect(legs(sample.GERMAN)).toEqual(['Львів 01-05 18:30 > Берлін 01-06 11:45', 'Берлін 01-12 10:00 > Львів 01-13 06:15']));

  test('авіаквиток рядками: назва летовища з двох міст це одне місце', () => {
    expect(legs(sample.LUFTHANSA)).toEqual([
      'Краків 01-05 06:25 > Франкфурт',
      'Франкфурт 01-05 10:55 > Мадрид',
      'Мадрид 01-12 13:05 > Франкфурт',
      'Франкфурт 01-12 21:15 > Краків',
    ]);
    expect(legs(sample.FLYONE)).toEqual(['Кишинів 01-05 06:25 > Бергамо 01-05 08:15', 'Бергамо 01-12 09:00 > Кишинів 01-12 12:45']);
  });

  test('картка з Гаманця: дата одна й унизу', () => expect(legs(sample.WALLET)).toEqual(['Київ 01-05 21:10 > Відень 01-06 20:38']));

  test('через Новий рік', () => expect(legs(sample.NEW_YEAR)).toEqual(['Львів 12-28 22:30 > Краків', 'Краків 01-03 09:00 > Львів']));

  test('додому', () => expect(legs(sample.HOME)).toEqual(['Краків 12-27 21:00 > Київ 12-28 10:30']));
});

describe('житло', () => {
  const stay = (...texts: (string | string[])[]) => {
    const found = readTicket(texts, TODAY)?.stay;
    return found && [found.place?.town ?? found.place?.land, toISO(found.from), found.to && toISO(found.to)];
  };
  test('Booking.com англійською й українською', () => {
    expect(stay(sample.BOOKING_EN)).toEqual(['Рим', '2027-01-05', '2027-01-12']);
    expect(stay(sample.BOOKING_UK)).toEqual(['Краків', '2027-01-05', '2027-01-12']);
  });
  test('PDF Booking.com: з двох порядків читання беремо той, що має зміст', () =>
    expect(stay([sample.BOOKING_PDF_ROWS, sample.BOOKING_PDF_COLUMNS])).toEqual(['Рим', '2027-01-05', '2027-01-12']));
  test('Airbnb: контора в Дубліні це не житло', () => expect(stay(sample.AIRBNB)).toEqual(['Краків', '2027-01-05', '2027-01-12']));
});

/** Чернетка поїздки одним рядком: «PL 01-05..? there train». */
const draft = (...texts: (string | string[])[]) => {
  const ticket = readTicket(texts, TODAY);
  if (!ticket) return null;
  const d = draftOf(ticket);
  const day = (n: number | null) => (n === null ? '?' : toISO(n).slice(5));
  return [
    d.country ?? '?',
    `${day(d.start)}..${day(d.end)}`,
    d.way,
    d.transport,
    d.via.length && `через ${d.via}`,
    d.from && `з ${d.from.land}`,
  ]
    .filter(Boolean)
    .join(' ');
};
const nights = (text: string) => {
  const { nightIn, nightOut } = draftOf(readTicket([text], TODAY)!);
  return [nightIn, nightOut].map((n) => n?.map((d) => toISO(d).slice(5)).join('/'));
};

describe('з квитка в поїздку', () => {
  test('квиток туди: кінець невідомий, і ми його не вигадуємо', () => expect(draft(sample.UZ_DAY)).toBe('PL 01-05..? there train'));

  test('нічна дорога: рахуємо з раннього дня і кажемо про обидва', () => {
    expect(draft(sample.UZ_NIGHT)).toBe('AT 01-05..? there train');
    expect(nights(sample.UZ_NIGHT)).toEqual(['01-05/01-06', undefined]);
  });

  test('туди й назад автобусом: день виїзду пізніший, бо кордон уже після півночі', () => {
    expect(draft(sample.GERMAN)).toBe('DE 01-05..01-13 both bus');
    expect(nights(sample.GERMAN)).toEqual(['01-05/01-06', '01-12/01-13']);
  });

  test('пересадка не стає метою', () => {
    expect(draft(sample.FLIX_MAIL)).toBe('DE 01-05..? there bus через PL');
    expect(draft(sample.LOT)).toBe('GB 01-05..? there plane через PL з MD');
  });

  test("літак: в'їзд у день посадки, виїзд у день вильоту", () => {
    expect(draft(sample.RYANAIR)).toBe('IE 01-05..01-12 both plane з PL');
    expect(draft(sample.WIZZ)).toBe('ES 01-05..01-12 both plane з HU');
    expect(draft('Flight LO 1\nChisinau (RMO) - Warsaw (WAW)\n05.01.2027 23:30 - 06.01.2027 00:20')).toBe('PL 01-06..? there plane з MD');
  });

  test('квиток додому: звідки й коли виїзд', () => {
    expect(draft(sample.HOME)).toBe('PL ?..12-28 home bus з PL');
    expect(nights(sample.HOME)).toEqual([undefined, '12-27/12-28']);
  });

  test('житло: заїзд і виїзд', () => {
    expect(draft(sample.BOOKING_EN)).toBe('IT 01-05..01-12 stay');
    expect(draft(sample.AIRBNB)).toBe('PL 01-05..01-12 stay');
  });

  test('два документи складаються в одну дорогу', () => {
    const bus = 'Автобус Київ - Варшава\n05.01.2027 08:00 - 05.01.2027 22:30';
    const plane = 'Flight\nWarsaw (WAW) - Barcelona (BCN)\n06.01.2027 10:00 - 06.01.2027 13:10';
    const back = 'Flight\nBarcelona (BCN) - Warsaw (WAW)\n14.01.2027 14:00 - 14.01.2027 17:00';
    const home = 'Автобус Варшава - Київ\n14.01.2027 21:00 - 15.01.2027 11:30';
    expect(draft(bus, plane, back, home)).toBe('ES 01-05..01-15 both bus через PL');
    expect(draft(home, back, plane, bus)).toBe('ES 01-05..01-15 both bus через PL');
    expect(draft(bus, sample.BOOKING_UK.replace('Краків', 'Варшава').replace('Kraków', 'Warszawa'))).toBe('PL 01-05..01-12 there bus');
  });

  test('квитки двох пасажирів це одна дорога', () => {
    expect(legs(sample.UZ_DAY, sample.UZ_DAY.replace('015', '016'))).toEqual(['Київ 01-05 06:25 > Перемишль 01-05 13:40']);
    expect(legs(sample.UZ_DAY + sample.UZ_DAY)).toEqual(['Київ 01-05 06:25 > Перемишль 01-05 13:40']);
  });

  test('приїхали в одну країну, поїхали з іншої', () =>
    expect(draft('Автобус Київ - Краків 05.01.2027 08:00\nАвтобус Прага - Київ 12.01.2027 08:00')).toBe('PL 01-05..01-12 both bus'));

  test('поїздка Україною: не за кордон', () =>
    expect(draft('Укрзалізниця\nПоїзд 743 Київ - Львів\n05.01.2027 06:25 - 05.01.2027 11:50')).toBe('? 01-05..? inside train'));

  test('частина: є дата, країни не видно; є дорога, дати не видно', () => {
    expect(draft('Ryanair FR1234\nDEPARTS 06:25\n05JAN27  12A')).toBe('? 01-05..? there plane');
    expect(draft('FlixBus Київ - Прага')).toBe('CZ ?..? there bus');
  });

  test('дві країни одним квитком: країна та, де довше, а дні всі', () => {
    const d = draftOf(
      readTicket(
        ['Автобус Львів - Відень 05.01.2027 08:00\nАвтобус Відень - Рим 09.01.2027 08:00\nАвтобус Рим - Львів 17.01.2027 08:00'],
        TODAY,
      )!,
    );
    expect(d).toMatchObject({ country: 'IT', start: toDay('2027-01-05'), end: toDay('2027-01-17'), also: ['AT'], via: [] });
  });

  test('лише дві дати й місто', () => expect(draft('Рим, 5-12 січня 2027')).toBe('IT 01-05..01-12 stay'));
});

describe('дві половини квитка', () => {
  const halves = (...texts: string[]) => {
    const { there, back } = halvesOf(readTicket(texts, TODAY)!);
    return [there, back].map((half) => half.map((l) => `${l.from?.town ?? l.from?.land} > ${l.to?.town ?? l.to?.land}`));
  };

  test('туди, назад і обидва боки', () => {
    expect(halves(sample.UZ_DAY)).toEqual([['Київ > Перемишль'], []]);
    expect(halves(sample.HOME)).toEqual([[], ['Краків > Київ']]);
    expect(halves(sample.RYANAIR).map((half) => half.length)).toEqual([1, 1]);
    expect(halves(sample.BOOKING_EN)).toEqual([[], []]);
  });

  test('пересадки лишаються у своїй половині', () => {
    const bus = 'Автобус Київ - Варшава\n05.01.2027 08:00 - 05.01.2027 22:30';
    const plane = 'Flight\nWarsaw (WAW) - Barcelona (BCN)\n06.01.2027 10:00 - 06.01.2027 13:10';
    const back = 'Flight\nBarcelona (BCN) - Warsaw (WAW)\n14.01.2027 14:00 - 14.01.2027 17:00';
    const home = 'Автобус Варшава - Київ\n14.01.2027 21:00 - 15.01.2027 11:30';
    expect(halves(bus, plane, back, home)).toEqual([
      ['Київ > Варшава', 'Варшава > Барселона'],
      ['Барселона > Варшава', 'Варшава > Київ'],
    ]);
  });
});

describe('два файли: одна дорога чи дві', () => {
  const one = (a: string, b: string) => {
    const [first, more] = [a, b].map((text) => draftOf(readTicket([text], TODAY)!));
    return belongs(first, more);
  };
  const there = 'Автобус Київ - Краків 20.12.2026 08:00';
  const stay = 'Booking.com\nКраків, Польща\nЗаїзд 21.12.2026\nВиїзд 28.12.2026';

  test('туди й назад, у будь-якому порядку', () => {
    expect(one(there, sample.HOME)).toBe(true);
    expect(one(sample.HOME, there)).toBe(true);
  });
  test('дорога і житло на ті самі дні', () => {
    expect(one(there, stay)).toBe(true);
    expect(one(stay, there)).toBe(true);
    expect(one(there.replace('20.12.2026', '20.01.2027'), stay)).toBe(false);
    expect(one(there.replace('Краків', 'Рим'), stay)).toBe(false);
  });
  test('інша поїздка замінює попередню', () => {
    expect(one(there, sample.GERMAN)).toBe(false);
    expect(one(sample.GERMAN, sample.HOME)).toBe(false);
    expect(one(there.replace('20.12.2026', '20.01.2027'), sample.HOME)).toBe(false);
    expect(one(there, there)).toBe(false);
  });
});

describe('це не квиток', () => {
  test.each([
    ['чек', 'ТОВ «Продукти»\nм. Київ, вул. Хрещатик 1\nХліб 25.50\nМолоко 2 x 12.05\nСума 49.60 грн\n20.12.2026 15:32'],
    [
      'лист із трьома датами',
      'Запрошуємо на співбесіду 05.01.2027 о 10:00 або 07.01.2027 о 12:00 у Варшаві. Відповідь чекаємо до 02.01.2027.',
    ],
    ['покупки карткою', '20.12.2026 12:30 ROSSMANN WARSZAWA -45.20 PLN\n21.12.2026 10:05 BIEDRONKA KRAKOW -80.10 PLN'],
    ['доставка', 'iPhone 12 Pro\nДоставка 05.01.2027, Нова пошта, Київ, відділення 5'],
    ['посилка', 'Посилка з Варшави до Києва\nВідправлено 20.12.2026, прибуття 05.01.2027'],
    ['візовий центр', 'Ваш запис підтверджено: 05.01.2027, 10:30\nВізовий центр Польщі, м. Львів, вул. Зелена 1'],
    ['концерт', 'Квиток на концерт\nКиїв, Палац «Україна»\n05.01.2027 19:00\nРяд 5, місце 12'],
    ['графік роботи', 'Склад Варшава\nПн 04.01 08:00-16:00\nВт 05.01 08:00-16:00\nСр 06.01 14:00-22:00'],
    ['рахунок', 'Rechnung Nr. 2027-01\nMuster GmbH, Berliner Str. 5, 10115 Berlin\nRechnungsdatum 20.12.2026\nZahlbar bis 05.01.2027'],
    ['просто слова', 'Привіт! Як справи? Передай, будь ласка, ключі сусідці.'],
    ['порожньо', ''],
  ])('%s', (_, text) => expect(readTicket([text], TODAY)).toBeNull());
});

describe('каверзні тексти', () => {
  test('дата народження й паспорт стоять перед датою рейсу', () =>
    expect(
      draft('KOVALENKO OLENA\nDate of birth 12 MAR 1990\nPassport expires 05 NOV 2027\nFlight FR1234\nKRK - DUB\n05 JAN 2027 06:25'),
    ).toBe('IE 01-05..? there plane з PL'));

  test('повідомлення своїми словами', () =>
    expect(draft('Привіт! Їдемо 5 січня з Києва до Праги автобусом, назад 12 січня. Мама приїде 20 січня.')).toBe(
      'CZ 01-05..01-12 both bus',
    ));

  test('повідомлення з короткими датами', () => {
    expect(draft('їду 5.01 в польщу, повертаюсь 20.01')).toBe('PL 01-05..01-20 stay');
    expect(draft('Едем в Польшу 5 января, обратно 20 января')).toBe('PL 01-05..01-20 stay');
  });

  test('«туди й назад» у назві квитка це не підпис дати', () =>
    expect(legs('Квиток туди й назад, автобус\nЛьвів - Краків\n05.01.2027 08:00\n12.01.2027 21:00')).toEqual([
      'Львів 01-05 08:00 > Краків',
      'Краків 01-12 21:00 > Львів',
    ]));

  test('рейс перенесли: беремо дату біля маршруту', () =>
    expect(draft('Your flight has changed.\nOld departure: 05 JAN 2027 06:25\nNew departure: 06 JAN 2027 07:10\nKRK - DUB')).toBe(
      'IE 01-06..? there plane з PL',
    ));

  test('знімок екрана з годинником і зарядом угорі', () =>
    expect(legs('14:20        5G  87%\nKRK → DUB\nTue 5 Jan\n18:25 – 20:20\nSeat 12A, Gate 5')).toEqual([
      'Краків 01-05 18:25 > Дублін 01-05 20:20',
    ]));

  test('тур на три країни: дні повні, країна одна з них', () => {
    const d = draftOf(
      readTicket(['Автобусний тур Прага - Відень - Будапешт\nВиїзд 05.01.2027 зі Львова\nПовернення 09.01.2027 до Львова'], TODAY)!,
    );
    expect([d.start, d.end].map((n) => n && toISO(n))).toEqual(['2027-01-05', '2027-01-09']);
    expect(['CZ', 'AT', 'HU']).toContain(d.country);
  });

  test('тривалість у дорозі це не година', () =>
    expect(legs('Київ - Прага, автобус\n05.01.2027 08:00\nУ дорозі 22:30')).toEqual(['Київ 01-05 08:00 > Прага']));

  test('зупинки по дорозі: важать перша й остання', () =>
    expect(draft('Автобус 05.01.2027\nКиїв 08:00\nЖитомир 10:10\nРівне 12:40\nЛьвів 15:30\nКраків 23:50')).toBe('PL 01-05..? there bus'));

  test('житло іншими мовами', () => {
    expect(
      draft('Hotel Przykład, 2 noce\nZameldowanie: wt., 5 sty 2027 od 15:00\nWymeldowanie: czw., 7 sty 2027 do 11:00\nWiedeń, Austria'),
    ).toBe('AT 01-05..01-07 stay');
    expect(draft('Отель «Пример», 7 ночей\nЗаезд: вторник, 5 января 2027\nОтъезд: вторник, 12 января 2027\nВена, Австрия')).toBe(
      'AT 01-05..01-12 stay',
    );
    expect(draft('Hotel Ukázka, 2 noci\nPříjezd: úterý 5. ledna 2027\nOdjezd: čtvrtek 7. ledna 2027\nPraha, Česko')).toBe(
      'CZ 01-05..01-07 stay',
    );
    expect(draft('Hotel Beispiel\nAnreise Di., 5. Januar 2027\nAbreise Di., 12. Januar 2027\nBerlin, Deutschland')).toBe(
      'DE 01-05..01-12 stay',
    );
  });

  test('американські дати видно з того, що інакше вийшло б пів року', () =>
    expect(draft('Hotel Example, Rome\nCheck-in 01/05/2027\nCheck-out 01/12/2027')).toBe('IT 01-05..01-12 stay'));

  test('автомобіль напрокат: перший і останній день у тій самій країні', () =>
    expect(draft('Car rental confirmation\nPick-up: 05.01.2027 10:00 Warsaw Airport\nDrop-off: 12.01.2027 10:00 Warsaw Airport')).toMatch(
      /^PL 01-05\.\.01-12/,
    ));

  test('квиток, яким уже їздили', () =>
    expect(draft('FlixBus\n05.10.2026 18:30 Київ - Краків\n12.10.2026 20:00 Краків - Київ')).toBe('PL 10-05..10-12 both bus'));
});

test('будь-який текст читається швидко й без помилок', () => {
  const words = [
    'Київ',
    'Краків',
    'DUB',
    'KRK',
    '05.01.2027',
    '5 січня',
    '06:25',
    '-',
    '->',
    'назад',
    'Departure',
    'Прибуття',
    'Check-in',
    'до',
    'з',
    '\n',
    'Nice',
    '(',
    ')',
    '12/01',
  ];
  fc.assert(
    fc.property(fc.array(fc.oneof(fc.constantFrom(...words), fc.string()), { maxLength: 60 }), (parts) => {
      const ticket = readTicket([parts.join(' ')], TODAY);
      if (!ticket) return;
      const { start, end } = draftOf(ticket);
      expect(start === null || end === null || end >= start).toBe(true);
    }),
  );
  const long = Array.from({ length: 1500 }, (_, i) => words[(i * 7) % words.length]).join(' ');
  const began = performance.now();
  readTicket([long], TODAY);
  expect(performance.now() - began).toBeLessThan(1500);
});
