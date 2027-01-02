import { toDay } from '@/lib/dates';
import type { Traveler, Trip } from './travel';
import { queueActivity, whoseDays, widgetFit, widgetTimeline } from './widget';

const now = toDay('2027-02-10');
const me: Traveler = { id: 'a', name: 'Олена', child: false, status: { kind: 'visaFree' }, passport: {} };
const kid: Traveler = { ...me, id: 'b', name: 'Софійка' };
const trip = (id: string, start: string, end: string | null, country: Trip['country'] = 'PL'): Trip => ({
  id,
  travelerIds: ['a'],
  country,
  start,
  end,
});
type Ask = Partial<Parameters<typeof widgetTimeline>[0]>;
/** Перша людина на віджеті день за днем. */
const faces = (ask: Ask, count = 1) =>
  widgetTimeline({ trips: [], travelers: [me], activeId: 'a', ...ask }, now, count).map((e) => e.props.people[0]);

describe('стрічка віджета', () => {
  test('без поїздок у запасі всі 90 днів', () => {
    const [entry] = widgetTimeline({ trips: [], travelers: [me], activeId: 'a' }, now, 3);
    expect(entry.day).toBe(now);
    expect(entry.props.people).toHaveLength(1);
    expect(entry.props.people[0]).toMatchObject({
      state: 'go',
      headline: 'Можна бути ще',
      number: '90',
      unit: 'днів',
      line: 'днів, до 10 травня',
      brief: 'до 10 тра',
      used: 0,
      left: 90,
    });
    expect(entry.props.people[0]).not.toHaveProperty('next');
    // На заблокованому екрані й над годинником заголовка нема, тож рядки мають бути зрозумілі самі.
    expect(entry.props.people[0]).toMatchObject({ lock: 'до 10 травня', short: '90 днів, до 10 травня' });
  });

  test('поки людина там, число щодня меншає без відкриття застосунку', () => {
    const list = faces({ trips: [trip('t', '2027-02-01', null)] }, 3);
    expect(list.slice(0, 3).map((f) => f.number)).toEqual(['80', '79', '78']);
    expect(list[0]).toMatchObject({ headline: 'Можна лишатись ще', line: 'днів, до 1 травня', used: 10, left: 80 });
  });

  test('після ліміту показує, на скільки днів перебрано', () => {
    const list = widgetTimeline({ trips: [trip('t', '2026-11-15', null)], travelers: [me], activeId: 'a' }, now, 6);
    const over = list.find((e) => e.day === toDay('2027-02-14'))!;
    expect(over.props.people[0]).toMatchObject({
      state: 'stop',
      headline: 'Понад ліміт уже',
      number: '2',
      unit: 'дні',
      line: 'дні, час виїжджати',
      lock: 'понад ліміт',
      brief: 'понад ліміт',
      short: 'понад ліміт на 2 дні',
      used: 92,
      left: 0,
    });
  });

  test('захист скінчився, а людина ще там: число йде вниз саме з наступного дня', () => {
    const anna: Traveler = { ...me, status: { kind: 'protection', country: 'DE', until: '2027-02-11' } };
    const list = faces({ trips: [trip('t', '2026-06-01', null, 'DE')], travelers: [anna] }, 4);
    expect(list.slice(0, 4).map((f) => [f.number, f.used])).toEqual([
      ['90', 0],
      ['90', 0],
      ['89', 1],
      ['88', 2],
    ]);
  });

  test("коли в'їзд закрито, рахує дні до відкриття", () => {
    expect(faces({ trips: [trip('t', '2026-11-10', '2027-02-07')] })[0]).toMatchObject({
      state: 'stop',
      headline: "В'їзд закрито ще",
      number: '88',
      line: 'днів, до 9 травня',
      lock: "в'їзд закрито",
      brief: "в'їзд з 9 тра",
      short: "в'їзд з 9 травня",
    });
  });

  test('паспорт спливає: віджет показує стільки ж, скільки застосунок, і не обіцяє зайвого', () => {
    const ask = (expires: string) => faces({ travelers: [{ ...me, passport: { expires } }] })[0];
    expect(ask('2027-05-20')).toMatchObject({ state: 'warn', number: '11', line: 'днів, до 20 лютого' });
    expect(ask('2027-04-01')).toMatchObject({
      state: 'stop',
      number: '0',
      headline: 'З цим паспортом',
      line: 'днів, потрібен новий',
      lock: 'потрібен новий паспорт',
      brief: 'новий паспорт',
      short: 'потрібен новий паспорт',
    });
  });

  test('у кожного в родині свій рахунок, а перший на віджеті той, кого вибрано в застосунку', () => {
    const { people, active } = widgetTimeline({ trips: [trip('t', '2027-02-01', null)], travelers: [me, kid], activeId: 'b' }, now, 1)[0]
      .props;
    expect(people.map((f) => [f.name, f.number])).toEqual([
      ['Олена', '80'],
      ['Софійка', '90'],
    ]);
    expect(active).toBe(1);
  });

  test("ім'я потрібне лише тоді, коли людей кілька", () => {
    expect(faces({})[0].name).toBe('');
    expect(faces({ travelers: [me, kid] })[0].name).toBe('Олена');
  });

  test('приклад так і підписаний прикладом, і родини в ньому немає', () => {
    const list = widgetTimeline({ trips: [], travelers: [me, kid], activeId: 'b' }, now, 1, true);
    expect(list.map((e) => [e.props.people.map((f) => f.name), e.props.active])).toEqual([
      [['Приклад'], 0],
      [['Приклад'], 0],
    ]);
  });

  test('наступна поїздка наближається разом зі стрічкою', () => {
    const list = faces({ trips: [trip('t', '2027-02-12', '2027-02-20', 'AT')] }, 3);
    expect(list.slice(0, 3).map((f) => f.next)).toEqual([
      { title: 'Австрія', line: 'через 2 дні' },
      { title: 'Австрія', line: 'завтра' },
      undefined,
    ]);
  });

  test('останній запис чесно каже, що дані застаріли', () => {
    const list = widgetTimeline({ trips: [], travelers: [me, kid], activeId: 'a' }, now, 5);
    expect(list).toHaveLength(6);
    expect(list[5].day).toBe(now + 5);
    expect(list[5].props.people.map((f) => f.name)).toEqual(['Олена', 'Софійка']);
    expect(list[5].props.people[0]).toMatchObject({
      state: 'neutral',
      headline: 'Давно не оновлювалось',
      number: '',
      line: 'Відкрий Їду',
      lock: 'Відкрий Їду',
      short: 'Відкрий Їду',
    });
  });

  test('без людей показувати нічого', () => {
    expect(widgetTimeline({ trips: [], travelers: [], activeId: '' }, now, 5)).toEqual([]);
  });

  test('родина з шести людей на два місяці вміщається у спільну пам’ять віджета', () => {
    const travelers = Array.from({ length: 6 }, (_, i) => ({ ...me, id: String(i), name: `Олександра ${i}` }));
    expect(JSON.stringify(widgetTimeline({ trips: [], travelers, activeId: '0' }, now, 60)).length).toBeLessThan(200_000);
  });
});

describe('«Чиї дні» в налаштуванні віджета', () => {
  test('кожен із родини, усі разом і той, кого вибрано в застосунку', () => {
    expect(whoseDays([me, kid])).toEqual([
      // Рядок налаштування показує саме значення, тому це слова, а не ключі.
      { value: 'Як у застосунку', name: 'Як у застосунку', subtitle: 'Той, кого там вибрано' },
      { value: 'Уся родина', name: 'Уся родина' },
      { value: 'Олена', name: 'Олена' },
      { value: 'Софійка', name: 'Софійка' },
    ]);
  });
  test('одній людині вибирати ні з кого', () => {
    expect(whoseDays([me])).toEqual([{ value: 'Мої дні', name: 'Мої дні' }]);
    expect(whoseDays([])).toEqual([{ value: 'Мої дні', name: 'Мої дні' }]);
  });
  test('двох тезок видно окремо, і на віджеті вони підписані так само', () => {
    const twin = { ...me, id: 'c' };
    expect(
      whoseDays([me, twin])
        .slice(2)
        .map((o) => o.value),
    ).toEqual(['Олена', 'Олена (2)']);
    expect(widgetTimeline({ trips: [], travelers: [me, twin], activeId: 'a' }, now, 1)[0].props.people.map((f) => f.name)).toEqual([
      'Олена',
      'Олена (2)',
    ]);
  });
});

describe('розмір віджета на цьому екрані', () => {
  // Розміри малого й круглого з таблиці Apple. Більшим за справжній малюнок бути не може: його обріже.
  test.each([
    [440, 956, 170, 76],
    [430, 932, 170, 76],
    [414, 896, 169, 76],
    [402, 874, 158, 72],
    [393, 852, 158, 72],
    [390, 844, 158, 72],
    [375, 812, 155, 72],
    [360, 780, 155, 72],
    [414, 736, 157, 76],
    [375, 667, 148, 68],
    [320, 568, 141, 68],
    [1024, 1366, 170, 76],
    [834, 1194, 155, 76],
    [820, 1180, 155, 76],
    [810, 1080, 146, 76],
    [768, 1024, 141, 76],
    [744, 1133, 141, 76],
  ])('%d на %d: малий %d, круглий %d', (width, height, small, circle) => {
    const { k, lock } = widgetFit({ width, height });
    expect(k * 170).toBeLessThanOrEqual(small + 0.01);
    expect(k * 170).toBeGreaterThan(small * 0.95);
    expect(lock).toBeLessThanOrEqual(circle);
    expect(lock).toBeGreaterThanOrEqual(circle - 4);
    // Як телефон повернуто, не важливо.
    expect(widgetFit({ width: height, height: width })).toEqual({ k, lock });
  });
});

describe('таймер на заблокованому екрані', () => {
  const at = new Date(2027, 1, 10, 14, 5).getTime();
  const queue = { crossingId: 'shehyni-medyka', mode: 'bus', direction: 'out', startedAt: at } as const;
  const MIN = 60_000;

  test('називає дорогу, час початку і чим людина їде', () => {
    expect(queueActivity(queue, at).props).toMatchObject({
      title: 'Шегині – Медика',
      place: 'Шегині',
      since: 'з 14:05',
      until: '',
      mode: 'bus',
      startedAt: at,
    });
  });

  test('колір росте разом із чергою, а межу система перейде сама', () => {
    expect(queueActivity(queue, at + 10 * MIN)).toMatchObject({ props: { level: 'go', then: 'warn' }, staleAt: at + 60 * MIN });
    expect(queueActivity(queue, at + 90 * MIN)).toMatchObject({ props: { level: 'warn', then: 'stop' }, staleAt: at + 180 * MIN });
    expect(queueActivity(queue, at + 200 * MIN)).toMatchObject({ props: { level: 'stop', then: 'stop' }, staleAt: undefined });
  });

  test('знає, коли приблизно підійде черга, і не зеленіє на «червоному» пункті', () => {
    expect(queueActivity({ ...queue, expected: 200 }, at)).toMatchObject({
      props: { level: 'stop', endsAt: at + 200 * MIN, until: 'орієнтовно о 17:25' },
    });
    expect(queueActivity(queue, at).props.endsAt).toBeNull();
    // Уже довше, ніж показувала черга: смуга, що давно заповнена, лише дратує.
    expect(queueActivity({ ...queue, expected: 30 }, at + 40 * MIN).props).toMatchObject({
      endsAt: null,
      until: 'довше, ніж показувала черга',
    });
  });

  test('у бік України дорога розвертається', () => {
    expect(queueActivity({ ...queue, direction: 'in' }, at).props).toMatchObject({ title: 'Медика – Шегині', place: 'Шегині' });
  });

  test('невідомий пункт не ламає таймер', () => {
    expect(queueActivity({ ...queue, crossingId: 'nema' }, at).props).toMatchObject({
      title: 'Черга на кордоні',
      place: 'Черга на кордоні',
    });
  });
});
