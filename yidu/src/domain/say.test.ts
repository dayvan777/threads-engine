import { toDay, toISO } from '@/lib/dates';
import { sayAnswer, sayForecast, sayPerson, sayPlan, sayRoom, sayShort, sayTea, sayPacking } from './say';
import { checkPlan, type Overview, type Room, type Traveler, type Trip } from './travel';

const TODAY = toDay('2026-12-25');
const base: Overview = {
  state: 'go',
  days: 55,
  until: TODAY + 54,
  used: 35,
  inside: false,
  over: 0,
  leaveBy: null,
  opensOn: null,
  why: 'days',
};

it('вдома: скільки можна і до якого дня', () => {
  expect(sayAnswer(base, TODAY, TODAY)).toEqual({
    headline: 'Можна бути ще',
    number: 55,
    line: 'днів поспіль, до 17 лютого',
  });
});

it('під час поїздки: скільки ще можна лишатись', () => {
  expect(sayAnswer({ ...base, inside: true, days: 21, until: TODAY + 21 }, TODAY, TODAY)).toEqual({
    headline: 'Можна лишатись ще',
    number: 21,
    line: 'день, до 15 січня',
  });
});

it('останній день називає останнім', () => {
  const last: Overview = { ...base, state: 'warn', inside: true, days: 0, until: TODAY };
  expect(sayAnswer(last, TODAY, TODAY)).toEqual({ headline: 'Можна лишатись ще', number: 0, line: 'днів. Сьогодні останній день' });
  expect(sayShort(last)).toBe('останній день');
});

it('інший день посеред поїздки: теж «лишатись»', () => {
  const inside: Overview = { ...base, inside: true, days: 21 };
  expect(sayAnswer({ ...inside, until: TODAY + 31 }, TODAY + 10, TODAY)).toEqual({
    headline: '4 січня можна лишатись ще',
    number: 21,
    line: 'день, до 25 січня',
  });
  expect(sayAnswer({ ...inside, until: TODAY + 11 }, TODAY - 10, TODAY).headline).toBe('15 грудня можна було лишатись ще');
  expect(sayAnswer({ ...inside, days: 0, until: TODAY + 10 }, TODAY + 10, TODAY).line).toBe('днів. 4 січня останній день');
});

it('мало днів: каже «тільки»', () => {
  expect(sayAnswer({ ...base, state: 'warn', days: 3, until: TODAY + 2 }, TODAY, TODAY)).toMatchObject({
    headline: 'Можна бути тільки',
    line: 'дні поспіль, до 27 грудня',
  });
});

it("в'їхати не можна: рахує дні до в'їзду", () => {
  const closed: Overview = { ...base, state: 'stop', days: 0, until: null, used: 90, opensOn: TODAY + 12 };
  expect(sayAnswer(closed, TODAY, TODAY)).toEqual({
    headline: "В'їзд закрито ще",
    number: 12,
    line: 'днів, відкриється 6 січня',
  });
});

it('перевищення', () => {
  const over: Overview = { ...base, state: 'stop', days: 0, until: null, inside: true, used: 93, over: 3, opensOn: TODAY + 90 };
  expect(sayAnswer(over, TODAY, TODAY)).toEqual({
    headline: 'Понад ліміт уже',
    number: 3,
    line: 'дні. Плануй виїзд якнайшвидше',
  });
});

it('перевищення на шкалі попереду: коли це станеться і коли треба виїхати', () => {
  const over: Overview = { ...base, state: 'stop', days: 0, until: null, inside: true, used: 95, over: 5, leaveBy: TODAY + 20 };
  expect(sayAnswer(over, TODAY + 25, TODAY)).toEqual({
    headline: '19 січня буде понад ліміт',
    number: 5,
    line: 'днів. Виїхати треба до 14 січня',
  });
  // Ліміт перевищено вже сьогодні: доброго дня попереду немає.
  expect(sayAnswer({ ...over, leaveBy: null }, TODAY + 25, TODAY).line).toBe('днів. Плануй виїзд якнайшвидше');
  expect(sayAnswer({ ...over, leaveBy: null }, TODAY - 5, TODAY)).toEqual({
    headline: '20 грудня було понад ліміт',
    number: 5,
    line: 'днів',
  });
});

describe('коли тримає паспорт, а не дні', () => {
  it('каже це поруч із датою', () => {
    expect(sayAnswer({ ...base, state: 'warn', days: 7, until: TODAY + 6, why: 'passport' }, TODAY, TODAY)).toEqual({
      headline: 'Можна бути тільки',
      number: 7,
      line: 'днів, до 31 грудня через паспорт',
    });
  });
  it("в'їхати вже не можна: чекати нема чого, потрібен новий", () => {
    const closed: Overview = { ...base, state: 'stop', days: 0, until: null, why: 'passport' };
    expect(sayAnswer(closed, TODAY, TODAY)).toEqual({
      headline: 'З цим паспортом можна бути',
      number: 0,
      line: 'днів. Потрібен новий паспорт',
    });
    expect(sayShort(closed)).toBe('потрібен новий паспорт');
  });
});

it('інший день: дата стоїть у заголовку', () => {
  expect(sayAnswer({ ...base, until: TODAY + 80 }, TODAY + 30, TODAY).headline).toBe('З 24 січня можна бути');
  expect(sayAnswer({ ...base, until: TODAY + 40 }, TODAY - 10, TODAY).headline).toBe('15 грудня можна було бути');
});

it('коротка відповідь для списків і віджета', () => {
  expect(sayShort(base)).toBe('55 днів, до 17 лютого');
  expect(sayShort({ ...base, state: 'stop', days: 0, until: null, opensOn: TODAY + 12 })).toBe("в'їзд з 6 січня");
  expect(sayShort({ ...base, state: 'stop', days: 0, until: null, over: 3, inside: true })).toBe('понад ліміт на 3 дні');
});

describe('план словами', () => {
  const person = (id: string, name: string, extra: Partial<Traveler> = {}): Traveler => ({
    id,
    name,
    child: false,
    status: { kind: 'visaFree' },
    passport: {},
    ...extra,
  });
  const olena = person('olena', 'Олена');
  const sofiika = person('sofiika', 'Софійка', { passport: { expires: '2027-03-31' } });
  const been = (id: string, from: number, to: number): Trip => ({
    id: `${id}${from}`,
    travelerIds: [id],
    country: 'PL',
    start: toISO(TODAY + from),
    end: toISO(TODAY + to),
  });
  const plan = (travelers: Traveler[], trips: Trip[] = [], from = 9, to = 16) =>
    checkPlan({ trips, travelers, country: 'AT', start: TODAY + from, end: TODAY + to, today: TODAY });

  it('можна їхати', () => {
    expect(sayPlan(plan([olena]))).toEqual({ title: 'Можна їхати', line: 'Днів вистачає' });
    expect(sayPerson(plan([olena]).people[0])).toEqual(['лишиться 82 дні']);
  });

  it('паспорт не пустить: спершу каже, чий', () => {
    const check = plan([olena, sofiika]);
    expect(sayPlan(check)).toEqual({ title: 'Паспорт не підходить', line: 'Софійка: паспорт не підходить' });
    expect(sayPerson(check.people[1])).toEqual(['паспорт діє до 31 березня 2027, а треба ще 3 місяці після виїзду']);
  });

  it('коротша поїздка ще вміщається в паспорт', () => {
    const check = plan([sofiika], [], 1, 16);
    expect(sayPerson(check.people[0])).toEqual(['паспорт діє до 31 березня 2027, тому повернутись треба до 31 грудня']);
  });

  it('паспорту понад десять років', () => {
    const check = plan([person('a', 'Андрій', { passport: { issued: '2016-01-01' } })]);
    expect(sayPerson(check.people[0])).toEqual(['паспорт виданий понад 10 років тому, з ним не пустять']);
  });

  it('із захистом паспорт це порада, а не заборона', () => {
    const holder = person('a', 'Андрій', { status: { kind: 'protection', country: 'DE' }, passport: { expires: '2027-03-31' } });
    const check = plan([holder]);
    expect(sayPlan(check)).toEqual({ title: 'Можна, але перевір паспорт', line: 'Андрій: перевір паспорт' });
    expect(sayPerson(check.people[0])).toEqual(['лишиться 82 дні', 'паспорт діє до 31 березня 2027, може бути замало']);
  });

  it('не вистачає днів', () => {
    const check = plan([olena], [been('olena', -90, -6)]);
    expect(sayPlan(check)).toMatchObject({ title: 'Не вистачає днів', line: 'Олена: бракує 3 днів' });
    expect(sayPerson(check.people[0])).toEqual(['зайві 3 дні, можна до 7 січня']);
  });

  it('заважає і паспорт, якого не виправити датами: заголовок про нього, а дні лишаються в рядку людини', () => {
    const check = plan([olena, sofiika], [been('olena', -90, -6)]);
    expect(sayPlan(check)).toMatchObject({ title: 'Паспорт не підходить', line: 'Софійка: паспорт не підходить' });
    expect(sayPerson(check.people[0])).toEqual(['зайві 3 дні, можна до 7 січня']);
  });

  it("в'їхати не можна взагалі", () => {
    const check = plan([olena], [been('olena', -100, -11)]);
    expect(sayPlan(check).line).toBe("Олена: в'їхати ще не можна");
    expect(sayPerson(check.people[0])).toEqual(["цього дня в'їхати ще не можна"]);
  });

  it('поїздка вміщається, але забирає дні у наступної', () => {
    const check = plan([olena], [been('olena', -80, -11), been('olena', 40, 60)], 9, 20);
    expect(sayPlan(check).line).toBe('Олена: не вистачить на поїздку 3 лютого');
    expect(sayPerson(check.people[0])).toEqual(['на поїздку 3 лютого днів уже не вистачить']);
  });

  it('зайві дні рахує разом із пізнішою поїздкою і каже чому', () => {
    const check = plan([olena], [been('olena', -100, -31), been('olena', 30, 44)], 0, 24);
    expect(sayPlan(check).line).toBe('Олена: бракує 20 днів');
    expect(sayPerson(check.people[0])).toEqual(['зайві 20 днів, можна до 29 грудня, щоб вистачило на поїздку 24 січня']);
  });

  describe('людина ще в іншій поїздці', () => {
    const there = (who: string[], from: number, country: Trip['country'] = 'PL'): Trip => ({
      id: `here${who}`,
      travelerIds: who,
      country,
      start: toISO(TODAY + from),
      end: null,
    });
    const andrii = person('andrii', 'Андрій');

    it('можна, якщо виїхати вчасно', () => {
      const check = plan([olena], [there(['olena'], -39)], 40, 69);
      expect(sayPlan(check)).toEqual({ title: 'Можна, якщо виїхати з Польщі до 14 січня', line: 'Олена: виїхати з Польщі до 14 січня' });
      expect(sayPerson(check.people[0])).toEqual(['лишиться 0 днів', 'якщо виїхати з Польщі до 14 січня']);
    });

    it('останній такий день це сьогодні', () => {
      const check = plan([olena], [there(['olena'], -39, 'SK')], 40, 89);
      expect(sayPlan(check).title).toBe('Можна, якщо виїхати зі Словаччини сьогодні');
    });

    it('кілька людей в одній поїздці: виїзд спільний', () => {
      const check = plan([olena, andrii], [there(['olena', 'andrii'], -39)], 40, 69);
      expect(sayPlan(check).line).toBe('Олена та Андрій: виїхати з Польщі до 14 січня');
    });

    it('у різних країнах: називає найраніший день, а подробиці в кожного свої', () => {
      const check = plan([olena, andrii], [there(['olena'], -39), there(['andrii'], -29, 'DE')], 40, 69);
      expect(sayPlan(check)).toEqual({ title: 'Можна, якщо виїхати до 14 січня', line: 'Олена та Андрій: виїхати до 14 січня' });
      expect(check.people.map((p) => sayPerson(p)[1])).toEqual([
        'якщо виїхати з Польщі до 14 січня',
        'якщо виїхати з Німеччини до 24 січня',
      ]);
    });

    it('не вистачає навіть тоді', () => {
      const check = plan([olena], [there(['olena'], -69)], 20, 49);
      expect(sayPlan(check).line).toBe('Олена: бракує 10 днів');
      expect(sayPerson(check.people[0])).toEqual(['зайві 10 днів, можна до 2 лютого', 'навіть якщо виїхати з Польщі сьогодні']);
    });
  });

  it('кількох людей перелічує', () => {
    const many = [olena, person('a', 'Андрій'), person('m', 'Марта')];
    const trips = many.map((p) => been(p.id, -100, -11));
    expect(sayPlan(plan(many, trips)).line).toBe('Олена, Андрій та Марта: не вистачає днів');
  });
});

describe('підказка до чисел під датами', () => {
  const who = (name: string): Traveler => ({ id: name, name, child: false, status: { kind: 'visaFree' }, passport: {} });
  const room = (days: number, name = 'Андрій', why: Room['why'] = 'days'): Room => ({ days, who: who(name), why });

  it('пояснює, що це за число і хто тримає всіх', () => {
    expect(sayRoom([room(8), room(22)], TODAY, 2)).toBe('Під датою: скільки днів можна. Найменше має Андрій');
    expect(sayRoom([room(75)], TODAY, 1)).toBe('Під датою: скільки днів можна бути');
    expect(sayRoom([room(90), room(90)], TODAY, 2)).toBe('Під датою: скільки днів можна бути разом');
  });

  it('хто ще в поїздці, для того числа мають умову', () => {
    expect(sayRoom([room(50)], TODAY, 1, ['PL'])).toBe('Під датою: скільки днів можна бути, якщо виїхати з Польщі сьогодні');
    expect(sayRoom([room(8), room(22)], TODAY, 2, ['PL'])).toBe(
      'Під датою: скільки днів можна, якщо виїхати з Польщі сьогодні. Найменше має Андрій',
    );
  });

  it('хто де, а виїхати треба всім: країн не перелічує', () => {
    expect(sayRoom([room(50)], TODAY, 1, ['PL', 'DE'])).toBe('Під датою: скільки днів можна бути, якщо виїхати сьогодні');
  });

  it('посвідка знімає межу: числа шукати нема чого', () => {
    const permit = (kind: 'protection' | 'residence') => ({
      ...room(Infinity),
      who: { ...who('Андрій'), status: { kind, country: 'PL' as const } },
    });
    expect(sayRoom([permit('residence')], TODAY, 1)).toBe('Обмеження немає, поки діє посвідка');
    expect(sayRoom([permit('protection')], TODAY, 1, ['DE'])).toBe('Обмеження немає, поки діє захист');
    // Далі числа вже є: строк посвідки закінчиться.
    expect(sayRoom([permit('residence'), room(400)], TODAY, 2)).toBe('Під датою: скільки днів можна бути разом');
  });

  it('паспорт називає окремо, бо чекати тут нема чого', () => {
    expect(sayRoom([room(7, 'Софійка', 'passport')], TODAY, 3)).toBe('Через паспорт Софійка має повернутись до 31 грудня');
    expect(sayRoom([room(7, 'Софійка', 'passport')], TODAY, 1)).toBe('Через паспорт повернутись треба до 31 грудня');
    expect(sayRoom([room(0, 'Софійка', 'passport')], TODAY, 3)).toBe('Софійка: потрібен новий паспорт');
    expect(sayRoom([room(0, 'Софійка', 'passport')], TODAY, 1)).toBe('Потрібен новий паспорт');
  });
});

describe('коли краще їхати', () => {
  const H = 3_600_000;
  const from = new Date(2026, 11, 25, 14).getTime();
  const points = (...minutes: (number | null)[]) => minutes.map((m, i) => ({ at: from + i * H, minutes: m }));

  it('називає годину і скільки це заощадить', () => {
    expect(sayForecast(points(160, 120, 85, 100))).toEqual({ title: 'Краще о 16:00', line: 'на 1 год 15 хв менше, ніж зараз' });
  });
  it('краще вже не буде', () => {
    expect(sayForecast(points(40, 60, 90))).toEqual({ title: 'Найкраще зараз', line: 'далі черга лише росте' });
  });
  it('різниця мізерна: не змушує чекати', () => {
    expect(sayForecast(points(40, 35, 60))).toEqual({ title: 'Можна їхати зараз', line: 'протягом доби суттєво менше не буде' });
  });
  it('зараз зачинено', () => {
    expect(sayForecast(points(null, null, 30, 45))).toEqual({ title: 'Краще о 16:00', line: 'зараз пункт зачинений' });
  });
  it('даних немає', () => expect(sayForecast(points(null, null))).toBeNull());
});

describe('чергу міряємо чаєм', () => {
  it('перші двадцять хвилин чай ще гарячий', () => {
    expect(sayTea(0)).toEqual({ cups: 0, line: 'Перший чай ще гарячий' });
    expect(sayTea(19.9).cups).toBe(0);
  });
  it('далі рахує склянки з правильним закінченням', () => {
    expect(sayTea(20)).toEqual({ cups: 1, line: 'Це вже 1 чай' });
    expect(sayTea(65).line).toBe('Це вже 3 чаї');
    expect(sayTea(100).line).toBe('Це вже 5 чаїв');
    expect(sayTea(21 * 20).line).toBe('Це вже 21 чай');
  });
  it('годинник назад не рахує', () => expect(sayTea(-3).cups).toBe(0));
});

describe('що каже Клек біля торби', () => {
  const at = (done: string[], over: Partial<Parameters<typeof sayPacking>[0]> = {}) => sayPacking({ done, total: 12, left: 9, ...over });

  it('порожня торба: з чого почати', () => expect(at([])).toBe('Документи, зарядка, ключі. Решту докупиш'));
  it('відповідає на останню річ, яку поклали', () => {
    expect(at(['stay', 'passport'])).toBe('Паспорт на місці. Перевірено всьоме');
    expect(at(['passport', 'food'])).toBe('Торбу з їжею не обговорюємо. Її беремо');
  });
  it('про звичайну річ мовчить про неї, а каже про торбу', () =>
    expect(at(['passport', 'money'])).toBe('Картата сумка бачила більше країн, ніж паспорт'));
  it('усе зібрано', () =>
    expect(at(Array.from({ length: 12 }, (_, i) => `x${i}`))).toBe('Торба закрилась. Не питай як. Просто не відкривай'));
  it('у день виїзду кличе присісти', () => expect(at(['passport'], { left: 0 })).toBe('Посидьмо хвилинку. Паспорт? Вода? Їдьмо'));
  it('напередодні нагадує про ранок', () =>
    expect(at(['money'], { left: 1 })).toBe('Виїзд о п’ятій. Підйом о четвертій. Сон — як вийде'.replace('’', "'")));
});
