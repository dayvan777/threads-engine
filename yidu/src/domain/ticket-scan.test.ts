import { toDay, toISO } from '@/lib/dates';
import { findDates } from './ticket-dates';
import { prepare, scan } from './ticket-scan';

/** «Сьогодні» в усіх прикладах: п'ятниця, 25 грудня 2026. */
const TODAY = toDay('2026-12-25');
const dates = (text: string) => findDates(prepare(text), TODAY).map((d) => toISO(d.day));

describe('дати, якими їх пишуть на квитках', () => {
  test.each([
    ['05.01.2027'],
    ['05/01/2027'],
    ['05-01-2027'],
    ['5.1.2027'],
    ['5. 1. 2027'],
    ['05.01.27'],
    ['2027-01-05'],
    ['2027-01-05T06:25'],
    ['2027.01.05.'],
    ['2027. január 5.'],
    ['2027. jan. 5., kedd'],
    ['5 січня 2027'],
    ['5 січня 2027 р.'],
    ['вівторок, 5 січня 2027 р.'],
    ['Вт, 5 січ. 2027'],
    ['5 января 2027 г.'],
    ['05 янв 2027'],
    ['5 stycznia 2027'],
    ['wt., 5 sty 2027'],
    ['Tue, 05 Jan 27'],
    ['Tuesday, January 5, 2027'],
    ['Jan 5th, 2027'],
    ['5th of January 2027'],
    ['05JAN27'],
    ['05 JAN 2027'],
    ['05-Jan-2027'],
    ['Di., 5. Januar 2027'],
    ['5. Jänner 2027'],
    ['úterý 5. ledna 2027'],
    ['utorok 5. januára 2027'],
    ['marți, 5 ianuarie 2027'],
    ['5 gennaio 2027'],
    ['5 de enero de 2027'],
    ['5 janvier 2027'],
  ])('%s', (text) => expect(dates(text)).toEqual(['2027-01-05']));

  test('коротка дата біля години, навіть коли в тексті є й повна', () => {
    expect(dates('Praha hl.n. 05.01. 19:36, platba 20.12.2026')).toEqual(['2027-01-05', '2026-12-20']);
    expect(dates('06:25 05.01, ціна 12.05')).toEqual(['2027-01-05']);
  });

  test("усі місяці читаються дев'ятьма мовами", () => {
    const months: Record<string, string> = {
      uk: 'січня лютого березня квітня травня червня липня серпня вересня жовтня листопада грудня',
      ru: 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря',
      pl: 'stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia',
      en: 'January February March April May June July August September October November December',
      de: 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember',
      cs: 'ledna února března dubna května června července srpna září října listopadu prosince',
      sk: 'januára februára marca apríla mája júna júla augusta septembra októbra novembra decembra',
      hu: 'január február március április május június július augusztus szeptember október november december',
      ro: 'ianuarie februarie martie aprilie mai iunie iulie august septembrie octombrie noiembrie decembrie',
    };
    for (const [lang, names] of Object.entries(months)) {
      const got = names.split(' ').map((m) => dates(`12 ${m} 2027`)[0]?.slice(5, 7));
      expect([lang, ...got]).toEqual([lang, '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']);
    }
  });

  test('скорочення теж', () => {
    const short = 'січ лют бер квіт трав черв лип серп вер жовт лист груд';
    expect(
      short
        .split(' ')
        .map((m) => dates(`12 ${m}. 2027`)[0]?.slice(5, 7))
        .join(' '),
    ).toBe('01 02 03 04 05 06 07 08 09 10 11 12');
    const pl = 'sty lut mar kwi maj cze lip sie wrz paź lis gru';
    expect(
      pl
        .split(' ')
        .map((m) => dates(`12 ${m} 2027`)[0]?.slice(5, 7))
        .join(' '),
    ).toBe('01 02 03 04 05 06 07 08 09 10 11 12');
  });
});

describe('рік, якого на квитку немає', () => {
  test('найближча майбутня дата', () => {
    expect(dates('5 січня')).toEqual(['2027-01-05']);
    expect(dates('Вт 05.01')).toEqual(['2027-01-05']);
    expect(dates('27 Dec')).toEqual(['2026-12-27']);
    expect(dates('25 грудня')).toEqual(['2026-12-25']);
  });

  test('день тижня підказує рік: 12 грудня в суботу це вже минуле', () => {
    expect(dates('сб, 12 грудня')).toEqual(['2026-12-12']);
    expect(dates('Sun, 12 Dec')).toEqual(['2027-12-12']);
  });

  test('минуле на тижні назад імовірніше за майбутнє через рік', () => {
    expect(dates('12 грудня')).toEqual(['2026-12-12']);
    expect(dates('5 жовтня')).toEqual(['2027-10-05']);
  });

  test('поруч є дата з роком: беремо найближчий до неї рік', () => {
    expect(dates('28 Dec - 5 Jan 2027')).toEqual(['2026-12-28', '2027-01-05']);
    expect(dates('5 січ - 12 січ 2027')).toEqual(['2027-01-05', '2027-01-12']);
  });

  test('проміжок з одним місяцем це дві дати', () => {
    expect(dates('5-12 січня 2027')).toEqual(['2027-01-05', '2027-01-12']);
    expect(dates('5 – 12 Jan')).toEqual(['2027-01-05', '2027-01-12']);
    expect(dates('Jan 5 – 12, 2027')).toEqual(['2027-01-05', '2027-01-12']);
    expect(dates('Dec 28 – Jan 5')).toEqual(['2026-12-28', '2027-01-05']);
  });
});

describe('день і місяць місцями', () => {
  test('якщо інакше не виходить, це американський запис', () => expect(dates('01/25/2027')).toEqual(['2027-01-25']));
  test('одна така дата пояснює решту', () => expect(dates('01/05/2027 - 01/25/2027')).toEqual(['2027-01-05', '2027-01-25']));
  test('день тижня теж пояснює', () => expect(dates('Tue 01/05/2027')).toEqual(['2027-01-05']));
  test('без підказок спершу день', () => {
    expect(dates('01/05/2027')).toEqual(['2027-05-01']);
    expect(dates('05/01/2027 - 05/02/2027')).toEqual(['2027-01-05', '2027-02-05']);
  });
  test('поїздка на пів року малоймовірна, а на тиждень звичайна', () =>
    expect(dates('01/05/2027 - 01/12/2027')).toEqual(['2027-01-05', '2027-01-12']));
});

describe('що не є датою', () => {
  test.each([
    ['31.02.2027'],
    ['Ціна 12.05 EUR'],
    ['о 06.25'],
    ['тел. +380 44 503-01-05'],
    ['версія 2.10.3'],
    ['Seat 12A, coach 05'],
    ['Gate 12 DUB'],
    ['IBAN UA05 2027 0105 0000'],
    ['192.168.01.05'],
    ['Місце 15 Марія Коваленко'],
    ['iPhone 12 Pro'],
  ])('%s', (text) => expect(dates(text)).toEqual([]));

  test('рік, яким не їздять, лишається поза квитком', () => {
    expect(dates('Дата народження 12.03.1990')).toEqual([]);
    expect(dates('паспорт дійсний до 01.02.2034')).toEqual([]);
  });
});

/** Токени коротко: «Київ», «06:25», «2027-01-05», «[виїзд]». */
const brief = (text: string) =>
  scan(text, TODAY).tokens.map((t) => {
    if (t.kind === 'place') return t.town?.name ?? t.land;
    if (t.kind === 'date') return toISO(t.day);
    if (t.kind === 'time')
      return `${String(Math.floor(t.min / 60)).padStart(2, '0')}:${String(t.min % 60).padStart(2, '0')}${t.plus ? `+${t.plus}` : ''}`;
    return `[${t.role}]`;
  });

describe('місця', () => {
  test('вокзал з уточненням, адреса й код летовища зводяться до міста', () => {
    expect(brief('Krakow MDA Bus Station')).toEqual(['Краків']);
    expect(brief('Київ-Пасажирський → Перемишль Гол.')).toEqual(['Київ', 'Перемишль']);
    expect(brief('Dublin (DUB)')).toEqual(['Дублін']);
    expect(brief('KRK → DUB')).toEqual(['Краків', 'Дублін']);
  });

  test('літери двох абеток в одному слові', () => {
    // «i» тут латинська, як на квитках Укрзалізниці.
    expect(brief('Вiдправлення: Київ, Чернiвцi')).toEqual(['[dep]', 'Київ', 'Чернівці']);
  });

  test('відмінки в листі', () => {
    expect(brief('їдемо з Києва до Праги')).toEqual(['Київ', 'Прага']);
    expect(brief('автобус до Варшави')).toEqual(['Варшава']);
    expect(brief('готель у Відні')).toEqual(['Відень']);
    expect(brief('из Одессы в Кишинев')).toEqual(['Одеса', 'Кишинів']);
  });

  test('звичайне слово, схоже на місто, саме нічого не означає', () => {
    expect(brief('Have a Nice trip')).toEqual([]);
    expect(brief('Сума: 1200 грн')).toEqual([]);
    expect(brief('Пасажир: Софія Коваленко')).toEqual([]);
    expect(brief('MRS OLENA KOVALENKO')).toEqual([]);
    expect(brief('FLIXBUS BUS 1234')).toEqual([]);
    expect(brief('Київська 12')).toEqual([]);
  });

  test('а з кодом, країною чи парою поруч означає', () => {
    expect(brief('Nice (NCE)')).toEqual(['Ніцца']);
    expect(brief('Split, Croatia')).toEqual(['Спліт']);
    expect(brief('Київ - Софія')).toEqual(['Київ', 'Софія']);
    expect(brief('Софія, Болгарія')).toEqual(['Софія']);
  });

  test('країна без міста теж місце', () => expect(brief('Bibione, Italy')).toEqual(['IT']));
});

describe('години', () => {
  test('звичайні, з наступним днем і по-американськи', () => {
    expect(brief('06:25 - 13:40')).toEqual(['06:25', '13:40']);
    expect(brief('08:30 (+1)')).toEqual(['08:30+1']);
    expect(brief('08:30 +1 day')).toEqual(['08:30+1']);
    expect(brief('6:25 PM')).toEqual(['18:25']);
    expect(brief('12:05 AM')).toEqual(['00:05']);
  });

  test('часовий пояс це не година рейсу', () => expect(brief('06:25 (UTC+02:00)')).toEqual(['06:25']));
});

test('перевізник підказує, чим їдуть', () => {
  const by = (text: string) => {
    const { carrier, transport, stay } = scan(text, TODAY);
    return [carrier, transport, stay];
  };
  expect(by('Дякуємо, що обираєте FlixBus')).toEqual(['FlixBus', 'bus', false]);
  expect(by('АТ «Укрзалізниця» Посадковий документ')).toEqual(['Укрзалізниця', 'train', false]);
  expect(by('Ryanair DAC')).toEqual(['Ryanair', 'plane', false]);
  expect(by('Wizz Air Hungary')).toEqual(['Wizz Air', 'plane', false]);
  expect(by('Booking.com confirmation')).toEqual(['Booking.com', undefined, true]);
  expect(by('Поїзд 715 Вагон 3')).toEqual([undefined, 'train', false]);
  expect(by('Автобус, платформа 4')).toEqual([undefined, 'bus', false]);
  expect(by('Boarding pass, flight LO 752')).toEqual([undefined, 'plane', false]);
});
